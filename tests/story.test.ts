import { describe, expect, it } from 'vitest';
import {
  actionSeconds,
  actorPoint,
  applyStoryOps,
  BUILTIN,
  colorCode,
  LAYER_HEIGHT,
  cameraEye,
  createCatalog,
  docDigest,
  reading,
  renderStory,
  sceneAt,
  sceneEnd,
  sceneSeconds,
  type Action,
  type Actor,
  type ActorPose,
  type BuildDef,
  type Scene,
  type StoryDef,
  type StoryOp,
  type Vec3,
} from '../src/engine/index.js';
import { withLimits } from './limits.js';

// Ids that no built-in build will ever have: those win over a saved one.
const tower: BuildDef = {
  id: 'test-tower',
  name: 'Tower',
  pieces: [
    { id: 'roof', brick: 'cone-1x1', pos: [0, 0, 2], color: '#ff0000' },
    { id: 'base', brick: 'block-1x2', pos: [0, 0, 0], color: '#0000ff' },
  ],
};
const twin: BuildDef = {
  id: 'test-twin',
  name: 'Twin',
  pieces: [{ id: 'l', build: 'test-tower', pos: [0, 0, 0] }, { id: 'r', build: 'test-tower', pos: [3, 0, 0] }, { id: 'x', brick: 'tile-1x1', pos: [1, 0, 0] }],
  steps: [{ pieces: ['r'] }, { pieces: ['x', 'l'] }],
};
const lib = createCatalog({ builds: [tower, twin] }, BUILTIN);

const actor = (more: Partial<Actor> = {}): Actor => ({ id: 'a', build: 'test-tower', at: [0, 0, 0], ...more });
const scene = (actions: Action[] = [], more: Partial<Scene> = {}): Scene => ({
  backdrop: 'day', lights: 1, caption: '', camera: { target: [0, 0, 0], yaw: 0, pitch: 0, distance: 10 }, actors: [actor()], actions, ...more,
});
const story = (...scenes: Scene[]): StoryDef => ({ id: 's', name: 'S', scenes });
/** The first actor after t seconds. */
const at = (s: Scene, t: number) => sceneAt(s, t, lib).actors[0];
const near = (v: readonly number[], expected: number[]) => expected.forEach((e, i) => expect(v[i]).toBeCloseTo(e, 5));

describe('time', () => {
  it('to read a text depends on the number of words', () => {
    expect(reading('')).toBe(2);
    expect(reading('one')).toBe(2);
    expect(reading('one two  three\nfour five')).toBeCloseTo(3.3);
    expect(reading('word '.repeat(100))).toBe(25);
  });

  it('of a scene is that of its longest part, at least 3 seconds', () => {
    expect(sceneSeconds(scene())).toBe(3);
    expect(sceneSeconds(scene([], { duration: 7 }))).toBe(7);
    expect(sceneSeconds(scene([], { caption: 'word '.repeat(10) }))).toBeCloseTo(5.4);
    expect(sceneSeconds(scene([{ actor: 'a', do: 'wobble', at: 4, dur: 2.5 }], { duration: 5 }))).toBe(6.5);
    expect(sceneSeconds(scene([{ actor: 'a', do: 'say', at: 4, text: 'one two three four five' }]))).toBeCloseTo(7.3);
    // A short dur does not cut a text off.
    expect(actionSeconds({ actor: 'a', do: 'say', at: 0, dur: 1, text: 'word '.repeat(10) })).toBeCloseTo(5.4);
    expect(actionSeconds({ actor: 'a', do: 'hide', at: 0 })).toBe(0);
  });
});

describe('a scene at a moment', () => {
  it('moves actors, slowly at first and at the end, with an arc', () => {
    const s = scene([{ actor: 'a', do: 'move', at: 1, dur: 2, to: [8, -4, 2], arc: 6 }]);
    near(at(s, 0.5).at, [0, 0, 0]);
    // A quarter of the time: 0.25² x (3 - 0.5) = 0.15625 of the way.
    near(at(s, 1.5).at, [1.25, -0.625, 0.3125 + 6 * 4 * 0.15625 * 0.84375]);
    near(at(s, 2).at, [4, -2, 1 + 6]);
    near(at(s, 3).at, [8, -4, 2]);
    near(at(s, 99).at, [8, -4, 2]);
  });

  it('lets a new move start from where the actor is', () => {
    const s = scene([{ actor: 'a', do: 'move', at: 1, dur: 2, to: [0, 6, 0] }, { actor: 'a', do: 'move', at: 0, dur: 2, to: [8, 0, 0] }]);
    near(at(s, 1).at, [4, 0, 0]);
    near(at(s, 2).at, [2, 3, 0]);
    near(at(s, 3).at, [0, 6, 0]);
  });

  it('turns, spins, hops, wobbles and scales', () => {
    const s = scene(
      [
        { actor: 'a', do: 'turn', at: 0, dur: 2, by: 90 },
        { actor: 'a', do: 'spin', at: 0, dur: 2, turns: -1 },
        { actor: 'a', do: 'hop', at: 0, dur: 2, times: 2, height: 3 },
        { actor: 'a', do: 'scale', at: 0, dur: 2, to: 3 },
      ],
      { actors: [actor({ turn: 10 })] },
    );
    expect(at(s, 1).turn).toBeCloseTo(10 + 45 - 180);
    expect(at(s, 2).turn).toBeCloseTo(100 - 360);
    expect(at(s, 0.5).at[2]).toBeCloseTo(3);
    expect(at(s, 1).at[2]).toBeCloseTo(0);
    expect(at(s, 1).scale).toBeCloseTo(2);
    const w = scene([{ actor: 'a', do: 'wobble', at: 1, dur: 1 }]);
    expect(at(w, 1).tilt).toBe(0);
    expect(at(w, 1.1).tilt).toBeGreaterThan(5);
    expect(at(w, 2).tilt).toBe(0);
  });

  it('shows, hides, lights up and speaks', () => {
    const s = scene(
      [
        { actor: 'a', do: 'show', at: 1 },
        { actor: 'a', do: 'glow', at: 1, dur: 2, to: 1, effect: 'pulse' },
        { actor: 'a', do: 'say', at: 2, text: 'Hello' },
        { actor: 'a', do: 'hide', at: 5, dur: 2 },
      ],
      { actors: [actor({ hidden: true })] },
    );
    expect(at(s, 0.9)).toMatchObject({ hidden: true });
    expect(at(s, 0.9).glow).toBeUndefined();
    expect(at(s, 2)).toMatchObject({ hidden: false, glow: 0.5, effect: 'pulse', say: 'Hello', scale: 1 });
    expect(at(s, 4.1).say).toBeUndefined();
    expect(at(s, 6)).toMatchObject({ hidden: false, scale: 0.5 });
    expect(at(s, 7)).toMatchObject({ hidden: true, scale: 1, glow: 1 });
  });

  it('builds an actor piece by piece in step order, a child build as one piece', () => {
    const s = scene([{ actor: 'a', do: 'build', at: 1, dur: 4 }], { actors: [actor({ build: 'test-twin' })] });
    expect(at(s, 0.5).hidden).toBe(true);
    // Bricks: l/roof l/base r/roof r/base x. The order is r, x, l; each flies for a quarter of the time.
    // At 1.5 r is half way down: 16 x 0.5² = 4.
    expect([...at(s, 1.5).lift!]).toEqual([-1, -1, 4, 4, -1]);
    // x starts at 1 + 0.375 x 4 = 2.5 and is there at 3.5, l starts at 4.
    expect([...at(s, 3)!.lift!]).toEqual([-1, -1, 0, 0, 4]);
    expect([...at(s, 4.5)!.lift!]).toEqual([4, 4, 0, 0, 0]);
    expect(at(s, 5).lift).toBeUndefined();
    expect(at(s, 5).hidden).toBe(false);
  });

  it('moves the camera to its end, and along with an actor but not with its hops', () => {
    const s = scene(
      [{ actor: 'a', do: 'move', at: 0, dur: 4, to: [8, 0, 0] }, { actor: 'a', do: 'hop', at: 0, dur: 4 }],
      { actors: [actor({ at: [2, 0, 0] })], camera: { target: [1, 1, 1], yaw: 0, pitch: 10, distance: 10, to: { yaw: 90, distance: 20 }, follow: 'a' } },
    );
    const half = sceneAt(s, 2, lib).camera;
    near(half.target, [4, 1, 1]);
    expect(half).toMatchObject({ yaw: 45, pitch: 10, distance: 15 });
    near(sceneAt(s, 9, lib).camera.target, [7, 1, 1]);
  });

  it('is the same whatever was asked before, and notices a changed build', () => {
    const s = scene([{ actor: 'a', do: 'move', at: 0, to: [5, 5, 5], arc: 2 }]);
    const first = sceneAt(s, 1.3, lib);
    sceneAt(s, 2.9, lib);
    expect(sceneAt(s, 1.3, lib)).toEqual(first);
    let current = tower;
    const live = { brick: lib.brick, build: () => current };
    expect(at(s, 0).size).toEqual([1, 2, 4]);
    expect(sceneAt(s, 0, live).actors[0].size).toEqual([1, 2, 4]);
    current = { ...tower, pieces: [tower.pieces[1]] };
    expect(sceneAt(s, 0, live).actors[0].size).toEqual([1, 2, 2]);
  });

  it('is quick for large actors', () => {
    const big: BuildDef = { id: 'big', name: 'Big', pieces: Array.from({ length: 2000 }, (_, i) => ({ id: `p${i}`, brick: 'plate-1x1', pos: [i % 50, Math.floor(i / 50), 0] as Vec3 })) };
    const l = createCatalog({ builds: [big] }, BUILTIN);
    const s = scene([{ actor: 'a', do: 'move', at: 0, dur: 60, to: [9, 9, 9] }], { actors: ['a', 'b', 'c'].map((id) => actor({ id, build: 'big' })) });
    sceneAt(s, 0, l);
    const start = performance.now();
    for (let i = 0; i < 600; i++) sceneAt(s, i / 10, l);
    // Ten seconds of frames.
    expect(performance.now() - start).toBeLessThan(500);
  });
});

describe('places', () => {
  const pose: ActorPose = { id: 'a', size: [2, 4, 6], at: [10, 20, 1], turn: 0, tilt: 0, scale: 1, hidden: false };
  it('of points of an actor, which stands on the middle of its underside', () => {
    near(actorPoint(pose, [1, 2, 0]), [10, 20, 1]);
    near(actorPoint(pose, [0, 0, 0]), [9, 18, 1]);
    // Counter-clockwise: what was in front comes to the right.
    near(actorPoint({ ...pose, turn: 90 }, [1, 0, 0]), [12, 20, 1]);
    near(actorPoint({ ...pose, scale: 2 }, [2, 2, 6]), [12, 20, 13]);
    // It leans to the right; five layers are two cells.
    near(actorPoint({ ...pose, tilt: 90 }, [1, 2, 5]), [12, 20, 1]);
  });

  it('of the camera', () => {
    const camera = { target: [1, 2, 4] as Vec3, yaw: 0, pitch: 0, distance: 10 };
    near(cameraEye(camera), [1, -8, 4]);
    near(cameraEye({ ...camera, yaw: 90 }), [11, 2, 4]);
    near(cameraEye({ ...camera, pitch: 90 }), [1, 2, 4 + 10 / LAYER_HEIGHT]);
  });
});

describe('story ops', () => {
  const edit = (def: StoryDef, ...ops: StoryOp[]) => {
    const copy = JSON.stringify(def);
    const result = applyStoryOps(def, ops, lib);
    expect(JSON.stringify(def)).toBe(copy);
    const again = applyStoryOps(def, JSON.parse(JSON.stringify(result.ops)) as StoryOp[], lib).item;
    expect(again).toStrictEqual(result.item);
    expect(docDigest(again)).toBe(docDigest(result.item));
    return result;
  };
  const refusal = (def: StoryDef, ...ops: StoryOp[]): string => {
    try {
      applyStoryOps(def, ops, lib);
    } catch (error) {
      return (error as Error).message;
    }
    return 'not refused';
  };

  it('tell a story', () => {
    const { item, created, summary, warnings, ops } = edit(
      story(),
      { op: 'add_scene', scene: { title: 'One', caption: 'Once', backdrop: 'space' } },
      { op: 'add_actor', scene: 0, actor: actor() },
      { op: 'add_action', scene: 0, action: { actor: 'a', do: 'wobble', at: 0 } },
      { op: 'set_action', scene: 0, index: 0, action: { actor: 'a', do: 'move', at: 0, to: [4, 0, 2] } },
      { op: 'set_scene', scene: 0, set: { lights: 0.1 } },
      { op: 'set', name: 'Trip' },
    );
    expect(item).toMatchObject({ name: 'Trip', scenes: [{ title: 'One', lights: 0.1, actors: [{ id: 'a' }], actions: [{ do: 'move' }] }] });
    expect(ops[0]).toMatchObject({ at: 0, scene: { backdrop: 'space', actors: [] } });
    expect(created).toEqual(['a']);
    expect(summary).toBe('added 1 scene, added 1 actor and more');
    expect(warnings).toEqual([]);
  });

  it('take a field that is undefined as not given', () => {
    const start = story(scene([], { title: 'One', caption: 'Once' }));
    const { item, ops } = edit(
      start,
      { op: 'set', name: undefined, description: 'New' },
      { op: 'set_scene', scene: 0, set: { title: undefined, caption: undefined, actors: undefined, lights: 0.5 } },
      { op: 'set_actor', scene: 0, id: 'a', set: { id: undefined, at: undefined, build: undefined, brick: 'block-1x1' } },
      { op: 'add_scene', scene: { caption: undefined, camera: undefined, title: 'Two' } },
    );
    expect(item).toMatchObject({ name: 'S', description: 'New', scenes: [{ title: 'One', caption: 'Once', lights: 0.5 }, { title: 'Two', caption: '' }] });
    expect(item.scenes[0].actors).toStrictEqual([{ id: 'a', brick: 'block-1x1', at: [0, 0, 0] }]);
    expect(ops.slice(0, 3)).toStrictEqual([
      { op: 'set', description: 'New' },
      { op: 'set_scene', scene: 0, set: { lights: 0.5 } },
      { op: 'set_actor', scene: 0, id: 'a', set: { brick: 'block-1x1' } },
    ]);
  });

  it('continue with every actor as it was at the end', () => {
    const first = scene(
      [
        { actor: 'a', do: 'move', at: 0, dur: 1, to: [4, 0, 2] },
        { actor: 'a', do: 'turn', at: 0, by: 400 },
        { actor: 'a', do: 'scale', at: 0, to: 2 },
        { actor: 'a', do: 'glow', at: 0, to: 0.7, effect: 'blink' },
        { actor: 'b', do: 'hide', at: 1, dur: 3 },
        { actor: 'b', do: 'hop', at: 0 },
      ],
      { backdrop: 'cave', lights: 0.2, caption: 'Hi', actors: [actor(), actor({ id: 'b', build: undefined, brick: 'block-1x1', at: [1, 1, 1] })], camera: { target: [0, 0, 0], yaw: 0, pitch: 0, distance: 10, to: { yaw: 30 }, follow: 'a' } },
    );
    const { item, ops } = edit(story(first), { op: 'add_scene', continue: true, scene: { caption: 'Then' } });
    expect(ops[0]).not.toHaveProperty('continue');
    expect(item.scenes[1]).toStrictEqual({
      backdrop: 'cave',
      lights: 0.2,
      caption: 'Then',
      camera: { target: [4, 0, 2], yaw: 30, pitch: 0, distance: 10, follow: 'a' },
      actors: [
        { id: 'a', build: 'test-tower', at: [4, 0, 2], turn: 40, scale: 2, glow: 0.7, effect: 'blink' },
        { id: 'b', brick: 'block-1x1', at: [1, 1, 1], hidden: true },
      ],
      actions: [],
    });
    expect(sceneEnd(item.scenes[1], lib).actors).toEqual(item.scenes[1].actors);
    expect(refusal(story(first), { op: 'add_scene', at: 0, continue: true })).toContain('none before it');
  });

  it('colour a brick, but not a build', () => {
    const brick = (more: Partial<Actor> = {}): Actor => ({ id: 'a', brick: 'block-1x1', at: [0, 0, 0], ...more });
    const own = lib.brick('block-1x1')!;
    const s = story(scene([], { actors: [brick()] }));
    const set = (def: StoryDef, change: Partial<Actor>) => edit(def, { op: 'set_actor', scene: 0, id: 'a', set: change });

    const blue = set(s, { color: 'Blue', accent: '#ABCDEF' });
    expect(blue.item.scenes[0].actors[0]).toMatchObject({ color: 1, accent: colorCode('#abcdef') });
    // The next scene goes on with it, the picture and the text views show it.
    const [first, next] = edit(blue.item, { op: 'add_scene', continue: true }).item.scenes;
    expect(next.actors[0]).toMatchObject({ color: 1, accent: colorCode('#abcdef') });
    expect(at(first, 1)).toMatchObject({ color: 1, accent: colorCode('#abcdef') });
    expect(renderStory(blue.item, lib)).toMatch(/\bb\b[^]*- a \(block-1x1\).*color 1 \(Blue\), accent \d+ \(/);

    // Its own colour, and a build in its place, take the fields away.
    expect(set(blue.item, { color: own.color }).item.scenes[0].actors[0]).not.toHaveProperty('color');
    expect(set(blue.item, { accent: own.accent }).item.scenes[0].actors[0]).not.toHaveProperty('accent');
    expect(set(blue.item, { build: 'test-tower' }).item.scenes[0].actors[0]).toStrictEqual({ id: 'a', build: 'test-tower', at: [0, 0, 0] });
    expect(set(blue.item, { brick: 'cone-1x1' }).item.scenes[0].actors[0]).toMatchObject({ brick: 'cone-1x1', color: 1 });

    // Wherever actors come from, colours are stored in the same way.
    expect(edit(s, { op: 'add_actor', scene: 0, actor: brick({ id: 'b', color: 'gold' }) }).item.scenes[0].actors[1].color).toBe(191);
    expect(edit(s, { op: 'add_scene', scene: { actors: [brick({ color: 'gold' })] } }).item.scenes[1].actors[0].color).toBe(191);
    expect(edit(s, { op: 'set_scene', scene: 0, set: { actors: [brick({ accent: 'gold' })] } }).item.scenes[0].actors[0].accent).toBe(191);

    // A colour that some actor has already is no new one, also a direct one of an old story.
    const old = story(scene([], { actors: [brick({ color: '#123456' })] }), scene());
    const copied = edit(old, { op: 'add_actor', scene: 1, actor: brick({ id: 'b', color: '#123456', accent: '#123457' }) });
    expect(copied.item.scenes[1].actors.at(-1)).toMatchObject({ color: 0x2123456, accent: 272 });
    expect(edit(old, ...copied.ops).item).toEqual(copied.item);
    // Only the very colour of the brick is its own; the code that is near to it is stored.
    expect(set(s, { color: colorCode(own.color) }).item.scenes[0].actors[0]).toMatchObject({ color: 4 });

    const why = 'a build keeps its own colours; only glow and effect can be set';
    expect(refusal(story(scene()), { op: 'set_actor', scene: 0, id: 'a', set: { color: 'red' } })).toContain(why);
    expect(refusal(blue.item, { op: 'set_actor', scene: 0, id: 'a', set: { build: 'test-tower', color: 'red' } })).toContain(why);
    expect(refusal(s, { op: 'add_actor', scene: 0, actor: actor({ id: 'b', accent: 'red' }) })).toContain(why);
    expect(refusal(s, { op: 'set_actor', scene: 0, id: 'a', set: { color: 'reddish' } })).toContain('invalid color: "reddish" is no colour: use an LDraw code');
  });

  it('rename and remove actors together with what refers to them', () => {
    const s = story(scene([{ actor: 'a', do: 'hop', at: 0 }], { camera: { target: [0, 0, 0], yaw: 0, pitch: 0, distance: 9, follow: 'a' } }));
    const renamed = edit(s, { op: 'set_actor', scene: 0, id: 'a', set: { id: 'z', brick: 'cone-1x1' } }).item.scenes[0];
    expect(renamed.actors).toEqual([{ id: 'z', brick: 'cone-1x1', at: [0, 0, 0] }]);
    expect(renamed.actions[0].actor).toBe('z');
    expect(renamed.camera.follow).toBe('z');
    const gone = edit(s, { op: 'remove_actor', scene: 0, id: 'a' }).item.scenes[0];
    expect(gone).toMatchObject({ actors: [], actions: [] });
    expect(gone.camera).not.toHaveProperty('follow');
  });

  it('move and remove scenes and actions', () => {
    const s = story(...['a', 'b', 'c'].map((caption) => scene([{ actor: 'a', do: 'hop', at: 0 }, { actor: 'a', do: 'wobble', at: 0 }], { caption })));
    const order = (...ops: StoryOp[]) => edit(s, ...ops).item.scenes.map((x) => x.caption).join('');
    expect(order({ op: 'move_scene', from: 0, to: 2 })).toBe('bca');
    expect(order({ op: 'move_scene', from: 2, to: 0 })).toBe('cab');
    expect(order({ op: 'remove_scene', scene: 1 })).toBe('ac');
    expect(edit(s, { op: 'add_scene', at: 1 }).item.scenes.map((x) => x.caption)).toEqual(['a', '', 'b', 'c']);
    expect(edit(s, { op: 'remove_action', scene: 1, index: 0 }).item.scenes[1].actions.map((a) => a.do)).toEqual(['wobble']);
  });

  it('are refused with a reason', () => {
    const s = story(scene());
    expect(refusal(s, { op: 'set', name: 'x' }, { op: 'add_actor', scene: 0, actor: actor() })).toBe('Op 2 (add_actor): the id "a" is taken already');
    expect(refusal(s, { op: 'set_scene', scene: 1, set: {} })).toContain('there is no scene 1: use 0 to 0');
    expect(refusal(s, { op: 'add_action', scene: 0, action: { actor: 'q', do: 'hop', at: 0 } })).toContain('no actor "q"');
    expect(refusal(s, { op: 'add_actor', scene: 0, actor: actor({ id: 'b', build: 'gone' }) })).toContain('no build "gone"');
    expect(refusal(s, { op: 'remove_action', scene: 0, index: 0 })).toContain('has no actions');
    expect(refusal(s, { op: 'set', name: '' })).toContain('name');
    expect(refusal(s, { op: 'set_scene', scene: 0, set: { lights: 3 } })).toContain('lights');
  });

  it('count the bricks of all actors, and leave a story with a missing build editable', async () => {
    const big: BuildDef = { id: 'big', name: 'Big', pieces: Array.from({ length: 2000 }, (_, i) => ({ id: `p${i}`, brick: 'plate-1x1', pos: [i % 50, Math.floor(i / 50), 0] as Vec3 })) };
    const l = createCatalog({ builds: [big] }, BUILTIN);
    const many = Array.from({ length: 13 }, (_, i): StoryOp => ({ op: 'add_actor', scene: 0, actor: actor({ id: `a${i}`, build: 'big' }) }));
    expect(() => applyStoryOps(story(scene([], { actors: [] })), many, l)).not.toThrow();
    await withLimits({ resolvedPiecesPerScene: 24000 }, () => {
      expect(() => applyStoryOps(story(scene([], { actors: [] })), many, l)).toThrow(/^Op 13 .*more than 24000 bricks/);
    });
    const broken = story(scene([], { actors: [actor({ build: 'gone' })] }));
    const { item, warnings } = edit(broken, { op: 'set_scene', scene: 0, set: { caption: 'Hi' } });
    expect(item.scenes[0].caption).toBe('Hi');
    expect(warnings.join()).toContain('no build "gone"');
  });
});

describe('text view of a scene', () => {
  const s = story(
    scene([{ actor: 'a', do: 'move', at: 0, dur: 2, to: [6.4, 1, 0] }, { actor: 'a', do: 'say', at: 0, text: 'Hop' }, { actor: 'c', do: 'build', at: 1, dur: 4 }], {
      title: 'Go',
      actors: [actor({ at: [0.5, 1, 0] }), actor({ id: 'b', at: [3, 0.5, 0], turn: 100, glow: 1 }), actor({ id: 'c', at: [-4.5, 1, 0] }), actor({ id: 'far', at: [900, 0, 0] })],
    }),
  );

  it('draws the actors in whole cells and quarter turns', () => {
    const front = renderStory(s, lib, { angle: 'front' }).split('\n');
    expect(front[0]).toBe('Scene 0 (0 to 0) "Go"');
    // a covers the cell 0, b lies along x from 2 to 3 and glows; its roof has come from the front to the right.
    expect(front.slice(7, 12)).toEqual(['    0123 x', 'z=3 r..R', 'z=2 r..R', 'z=1 b.BB', 'z=0 b.BB']);
    const text = front.join('\n');
    expect(text).toContain('- b (test-tower) at (3, 0.5, 0), turned 100 degrees, glow 1');
    expect(text).toContain('- a (test-tower) at (0.5, 1, 0), says "Hop"');
    expect(text).toContain('- c (test-tower) at (-4.5, 1, 0), hidden');
  });

  it('draws only what has landed, at the given time', () => {
    const text = renderStory(s, lib, { angle: 'front', time: 3 });
    // a is at 6.4 and covers the cell 6. Of c, at -5, the base is there and the roof not yet.
    expect(text).toContain('z=2 ........R..r');
    expect(text).toContain('z=0 b......BB..b');
    expect(text).toContain('being built');
    expect(() => renderStory(s, lib, { scene: 3 })).toThrow('no scene 3');
    expect(renderStory(story(), lib)).toBe('There are no scenes.');
  });
});
