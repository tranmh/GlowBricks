import { LIMITS } from './limits.js';
import { codeFor, defined, given, idProblem, isOwn, newProblems, noteDirect, OpError, setVerb, Tally, withFields, type Applied } from './ops-common.js';
import { findHead, measurer, type Library } from './resolve.js';
import { newScene, sceneEnd } from './story.js';
import type { Actor, BrickDef, BuildDef, Scene, StoryDef, StoryOp } from './types.js';
import { nameProblems, validateStory } from './validate.js';

const without = <T>(items: readonly T[], index: number): T[] => items.filter((_, i) => i !== index);
const insert = <T>(items: readonly T[], index: number, item: T): T[] => [...items.slice(0, index), item, ...items.slice(index)];

const EMPTY: BuildDef = { id: 'empty', name: 'Empty', pieces: [] };

/** Applies all ops in order, or throws an OpError and changes nothing. Scenes and actions count from 0. */
export function applyStoryOps(def: StoryDef, ops: readonly StoryOp[], lib: Library): Applied<StoryDef, StoryOp> {
  if (ops.length > LIMITS.opsPerCall) throw new Error(`At most ${LIMITS.opsPerCall} ops are possible at once`);
  const tally = new Tally();
  const created = new Set<string>();
  let item = def;

  // Counting the bricks of a build takes a while, so that it is done once for each.
  const light: Library = { brick: (id) => lib.brick(id), build: (id) => findHead(lib, id) && EMPTY };
  const measure = measurer(lib);
  const counts = new Map<string, number>();
  const bricksIn = ({ build }: Actor): number => {
    const child = build === undefined ? undefined : findHead(lib, build);
    if (!child) return 1;
    let n = counts.get(child.id);
    if (n === undefined) counts.set(child.id, (n = measure(child).count));
    return n;
  };
  const checkScene = (scene: Scene): string[] => {
    const out = validateStory({ id: 'x', name: 'x', scenes: [scene] }, light).map((p) => p.replace(/^Scene 1: /, ''));
    const max = LIMITS.resolvedPiecesPerScene;
    if (scene.actors.reduce((sum, a) => sum + bricksIn(a), 0) > max) out.push(`more than ${max} bricks in all`);
    return out;
  };

  const done = ops.map((op, i): StoryOp => {
    const fail = (reason: string): never => {
      throw new OpError(i + 1, op.op, reason);
    };
    let known: Set<number> | undefined;
    /** Whether an actor of the story has this direct colour already. */
    const isKnown = (color: number) => (known ??= noteDirect(item.scenes.flatMap((s) => s.actors), new Set())).has(color);
    /** `own`: the brick of the actor, whose colours can be named as they are. */
    const code = <A extends Partial<Actor>>(actor: A, own?: BrickDef): A => {
      const out = { ...actor };
      for (const key of ['color', 'accent'] as const) {
        if (out[key] !== undefined) out[key] = codeFor(out[key], key, fail, (color) => isKnown(color) || isOwn(color, own?.[key]));
      }
      return out;
    };
    /** The fields of a scene that are given. With a whole list of actors come those that were there before. */
    const sceneFields = (given: Partial<Scene>): Partial<Scene> => {
      const set = defined(given);
      return set.actors ? { ...set, actors: set.actors.map((a) => code(a)) } : set;
    };
    const count = item.scenes.length;
    const sceneOf = (n: number): Scene =>
      item.scenes[n] ?? fail(count ? `there is no scene ${n}: use 0 to ${count - 1}` : 'there are no scenes yet');
    const refuse = (problems: string[]) => {
      if (problems.length) fail(problems.slice(0, 3).join('; '));
    };
    const change = (n: number, set: Partial<Scene>) => {
      const before = sceneOf(n);
      const scene: Scene = { ...before, ...set };
      for (const key of ['title', 'duration'] as const) if (!scene[key]) delete scene[key];
      refuse(newProblems(checkScene(before), checkScene(scene)));
      item = { ...item, scenes: item.scenes.map((s, k) => (k === n ? scene : s)) };
    };
    const actorOf = (n: number, id: string): Actor => {
      const { actors } = sceneOf(n);
      return actors.find((a) => a.id === id) ?? fail(`there is no actor "${id}" in scene ${n}; the actors are: ${actors.map((a) => a.id).join(', ') || 'none'}`);
    };
    const checkId = (n: number, id: string) => {
      const problem = idProblem(id, sceneOf(n).actors.some((a) => a.id === id));
      if (problem) fail(problem);
    };
    const checkAction = (n: number, index: number) => {
      const { length } = sceneOf(n).actions;
      if (!Number.isInteger(index) || index < 0 || index >= length) {
        fail(length ? `there is no action ${index} in scene ${n}: use 0 to ${length - 1}` : `scene ${n} has no actions`);
      }
    };

    switch (op.op) {
      case 'add_scene': {
        const at = op.at ?? count;
        if (!Number.isInteger(at) || at < 0 || at > count) fail(`at must be from 0 to ${count}`);
        if (count >= LIMITS.scenesPerStory) fail(`a story can have at most ${LIMITS.scenesPerStory} scenes`);
        let base = newScene();
        if (op.continue) {
          if (!at) fail('the first scene has none before it to continue from');
          const before = sceneOf(at - 1);
          base = { ...base, backdrop: before.backdrop, lights: before.lights, ...sceneEnd(before, lib) };
        }
        const scene: Scene = { ...base, ...sceneFields(op.scene ?? {}) };
        for (const key of ['title', 'duration'] as const) if (!scene[key]) delete scene[key];
        refuse(checkScene(scene));
        item = { ...item, scenes: insert(item.scenes, at, scene) };
        tally.add('added', 1, 'scene');
        return { op: 'add_scene', at, scene };
      }
      case 'set_scene': {
        const set = sceneFields(op.set);
        change(op.scene, set);
        tally.add('changed', 1, 'scene');
        return { ...op, set };
      }
      case 'remove_scene':
        sceneOf(op.scene);
        item = { ...item, scenes: without(item.scenes, op.scene) };
        tally.add('removed', 1, 'scene');
        return op;
      case 'move_scene': {
        const scene = sceneOf(op.from);
        sceneOf(op.to);
        item = { ...item, scenes: insert(without(item.scenes, op.from), op.to, scene) };
        tally.add('moved', 1, 'scene');
        return op;
      }
      case 'add_actor': {
        const actor = code(op.actor);
        checkId(op.scene, actor.id);
        change(op.scene, { actors: [...sceneOf(op.scene).actors, actor] });
        created.add(actor.id);
        tally.add('added', 1, 'actor');
        return { ...op, actor };
      }
      case 'set_actor': {
        const from = actorOf(op.scene, op.id);
        const given = defined(op.set);
        const brick = given.brick ?? (given.build === undefined ? from.brick : undefined);
        const own = brick === undefined ? undefined : lib.brick(brick);
        const fields = code(given, own);
        const actor: Actor = { ...from, ...fields };
        // It becomes the one or the other. A build keeps its own colours.
        if (fields.brick !== undefined && fields.build === undefined) delete actor.build;
        if (fields.build !== undefined && fields.brick === undefined) {
          delete actor.brick;
          for (const key of ['color', 'accent'] as const) if (fields[key] === undefined) delete actor[key];
        }
        // The colour that the brick has anyway is left out.
        for (const key of ['color', 'accent'] as const) if (isOwn(fields[key], own?.[key])) delete actor[key];
        const { actors, actions, camera } = sceneOf(op.scene);
        const set: Partial<Scene> = { actors: actors.map((a) => (a === from ? actor : a)) };
        if (actor.id !== from.id) {
          checkId(op.scene, actor.id);
          set.actions = actions.map((a) => (a.actor === from.id ? { ...a, actor: actor.id } : a));
          if (camera.follow === from.id) set.camera = { ...camera, follow: actor.id };
          if (created.delete(from.id)) created.add(actor.id);
        }
        change(op.scene, set);
        tally.add('changed', 1, 'actor');
        return { ...op, set: fields };
      }
      case 'remove_actor': {
        const gone = actorOf(op.scene, op.id);
        const { actors, actions, camera } = sceneOf(op.scene);
        const { follow, ...rest } = camera;
        change(op.scene, {
          actors: actors.filter((a) => a !== gone),
          actions: actions.filter((a) => a.actor !== gone.id),
          camera: follow === gone.id ? rest : camera,
        });
        created.delete(gone.id);
        tally.add('removed', 1, 'actor');
        return op;
      }
      case 'add_action':
        change(op.scene, { actions: [...sceneOf(op.scene).actions, op.action] });
        tally.add('added', 1, 'action');
        return op;
      case 'set_action':
        checkAction(op.scene, op.index);
        change(op.scene, { actions: sceneOf(op.scene).actions.map((a, k) => (k === op.index ? op.action : a)) });
        tally.add('changed', 1, 'action');
        return op;
      case 'remove_action':
        checkAction(op.scene, op.index);
        change(op.scene, { actions: without(sceneOf(op.scene).actions, op.index) });
        tally.add('removed', 1, 'action');
        return op;
      case 'set': {
        const { op: _, ...fields } = op;
        const set = given(fields);
        if (!Object.keys(set).length) fail('give a name or a description');
        const next = withFields(item, set);
        refuse(newProblems(nameProblems(item), nameProblems(next)));
        item = next;
        tally.add(setVerb('story', set), 1, '');
        return { op: 'set', ...set };
      }
      default:
        return fail('there is no such op');
    }
  });
  return { item, ops: done, created: [...created], summary: tally.text(), warnings: validateStory(item, lib, true) };
}
