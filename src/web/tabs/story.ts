/**
 * The Story tab: the working copy of the story, scene by scene. Every change is an op of edit_story, so that it can be
 * undone and is seen by everybody at once. What is chosen, the time and the view belong to this page, and so
 * does trying out a scene; the player of all pages only starts with "Watch from here".
 */
import {
  BACKDROPS,
  LIMITS,
  newScene,
  sceneAt,
  sceneEnd,
  sceneSeconds,
  type Action,
  type Actor,
  type BackdropId,
  type Camera,
  type CameraPose,
  type Look,
  type Scene,
  type SceneFrame,
  type StoryOp,
  type Vec3,
} from '../../engine/index.js';
import type { App, Tab } from '../app.js';
import { LOOKS } from '../backdrop.js';
import type { Drag, StageHit } from '../stage.js';
import { button, choices, colorPicker, effectPicker, el, glowSlider, icon, iconButton, slider, textField, toast, toggle, type Control } from '../ui.js';
import { ACTION_LABELS, actionForm, DOINGS, goTo, moveBefore, newAction, round, seconds, type Doing } from './story-actions.js';
import { storyFiles } from './story-files.js';
import { actorPalette, type Pick } from './story-pick.js';
import { Timeline } from './story-timeline.js';
import { entry, menu } from './play-open.js';
import { SceneWords } from './play-words.js';
import './play.css';
import './story.css';

const BACKDROP_LABELS: Readonly<Record<BackdropId, string>> = {
  night: 'Night', space: 'Space', day: 'Day', sunset: 'Sunset', underwater: 'Sea', cave: 'Cave', snow: 'Snow', meadow: 'Meadow',
};
/** Actors are placed on quarters of a cell. */
const GRID = 0.25;
const REACH = LIMITS.coordinate;
/** Far enough away for two or three builds next to each other. */
const FIRST_VIEW: Camera = { target: [0, 0, 9], yaw: 20, pitch: 14, distance: 52 };

export function create(app: App): Tab {
  const { client, stage, thumbs } = app;
  const files = storyFiles(app);
  let open = false;

  // What this page looks at
  let index = 0;
  let time = 0;
  let actor: string | null = null;
  let action: number | null = null;
  let panel: 'scene' | 'actors' = 'scene';
  /** The next one that is picked takes the place of the chosen actor. */
  let swapping = false;
  /** The objects that were chosen, to find them again when somebody else has moved them. */
  let lastScene: Scene | undefined;
  let lastAction: Action | undefined;
  let trying: { from: number; since: number; view: CameraPose } | null = null;
  let frame: SceneFrame | null = null;
  /** The camera goes to a scene when it is opened, and is free after that. */
  let arrived: Scene | 'none' | null = null;

  const story = () => client.doc('story').item;
  const scene = (): Scene | undefined => story().scenes[index];
  const edit = (...ops: StoryOp[]) => client.edit('story', ops);
  const setScene = (set: Partial<Scene>) => edit({ op: 'set_scene', scene: index, set });
  const setActor = (set: Partial<Actor>) => (actor === null ? null : edit({ op: 'set_actor', scene: index, id: actor, set }));

  // -------------------------------------------------------------------------------------------
  // The page
  // -------------------------------------------------------------------------------------------

  const name = textField('Name of the story', { max: LIMITS.nameLength, onChange: (v) => (v.trim() ? void edit({ op: 'set', name: v.trim() }) : name.set(story().name, true)) });
  const undo = iconButton('undo', 'Undo', () => travel('undo'));
  const redo = iconButton('redo', 'Redo', () => travel('redo'));
  const unsaved = el('span', { className: 'unsaved', textContent: 'not saved' });
  const extra = menu(
    iconButton('more', 'More', () => {}),
    entry('Save as a new story', () => (extra.close(), void files.save(true)), { icon: 'copy' }),
    entry('Save to a file', () => (extra.close(), void files.toFile()), { icon: 'export' }),
    entry('Open a file', () => (extra.close(), void files.fromFile()), { icon: 'open' }),
  );
  const bar = el(
    'div',
    { className: 'story-bar' },
    name.node, unsaved, undo, redo, el('span', { className: 'gap' }),
    button('New', () => void files.fresh(), { icon: 'plus' }),
    button('Open', () => void files.choose(), { icon: 'open' }),
    button('Save', () => void files.save(), { icon: 'save', kind: 'primary' }),
    extra.node,
  );

  const slot = el('div', { className: 'stage-slot' });
  const words = new SceneWords(stage);
  const empty = el(
    'div',
    { className: 'no-scenes' },
    el('h2', { textContent: 'Tell a story with your builds' }),
    el('p', { textContent: 'A story is made of scenes. In each scene actors stand on a stage, move, glow and talk.' }),
    button('Make the first scene', () => void addScene(false), { icon: 'plus', kind: 'primary' }),
    button('Open a story', () => void files.choose(), { icon: 'open' }),
  );
  slot.append(
    words.node,
    el(
      'div',
      { className: 'floating top-right' },
      iconButton('camera', 'Look through the camera of the story', () => throughCamera()),
      iconButton('fit', 'See everything', () => stage.fit('iso')),
    ),
    empty,
  );

  const side = el('aside', { className: 'side story-side' });
  const kinds = choices<'scene' | 'actors'>('What to change', [{ value: 'scene', label: 'Scene', icon: 'story' }, { value: 'actors', label: 'Actors', icon: 'build' }], (v) => {
    panel = v;
    if (v === 'scene') pickActor(null);
    render();
  });
  kinds.node.classList.add('kinds');
  const body = el('div', { className: 'side-body' });
  side.append(kinds.node, body);

  const tryIt = button('Try it', () => (trying ? stopTrying() : startTrying()), { icon: 'play', title: 'Plays this scene, only here' });
  const toStart = iconButton('restart', 'To the start of the scene', () => seek(0));
  const clock = el('output', { className: 'clock' });
  const watch = button('Watch from here', () => void watchFromHere(), { icon: 'play', kind: 'primary', title: 'Plays the story from this scene in the Play tab' });
  const timeline = new Timeline({
    seek,
    pickActor: (id) => pickActor(id === actor && action === null ? null : id),
    pickAction,
    changeAction: (i, next, before) => void changeAction(i, next, before),
    removeAction: (i) => void removeAction(i),
  });
  const film = el('div', { className: 'film' }, el('div', { className: 'film-bar' }, tryIt, toStart, clock, watch), timeline.node);

  const strip = el('ol', { className: 'play-strip' });
  const go = button('Go on from here', () => void addScene(true), { icon: 'next', title: 'A new scene that begins where this one ends' });
  const earlier = iconButton('back', 'Move the scene to the left', () => moveScene(-1));
  const later = iconButton('next', 'Move the scene to the right', () => moveScene(1));
  const copy = iconButton('copy', 'Copy the scene', () => void copyScene());
  const remove = iconButton('trash', 'Delete the scene', () => void removeScene());
  const scenes = el(
    'div',
    { className: 'scenes' },
    strip,
    el('div', { className: 'scene-add' }, button('New scene', () => void addScene(false), { icon: 'plus' }), go),
    el('div', { className: 'scene-tools' }, earlier, later, copy, remove),
  );
  const root = el('section', { className: 'tab-panel story-tab' }, bar, el('div', { className: 'story-middle' }, side, el('div', { className: 'story-stage' }, slot, film)), scenes);

  // -------------------------------------------------------------------------------------------
  // Showing
  // -------------------------------------------------------------------------------------------

  /** Finds what was chosen in the story as it is now. */
  function follow(): void {
    const { scenes: all } = story();
    if (lastScene && all[index] !== lastScene) {
      const moved = all.indexOf(lastScene);
      if (moved >= 0) index = moved;
    }
    index = Math.max(0, Math.min(index, all.length - 1));
    const now = all[index];
    if (actor !== null && !now?.actors.some((a) => a.id === actor)) actor = action = null;
    if (action !== null && now) {
      if (lastAction && now.actions[action] !== lastAction) {
        const moved = now.actions.indexOf(lastAction);
        if (moved >= 0) action = moved;
      }
      if (now.actions[action]?.actor !== actor) action = null;
    }
    lastScene = now;
    lastAction = action === null ? undefined : now?.actions[action];
  }

  function render(): void {
    if (!open) return;
    follow();
    const now = scene();
    const doc = client.doc('story');
    name.set(doc.item.name);
    unsaved.hidden = !doc.dirty;
    undo.disabled = !doc.canUndo;
    redo.disabled = !doc.canRedo;
    undo.title = doc.undoLabel ? `Undo: ${doc.undoLabel}` : 'Undo';
    empty.hidden = now !== undefined;
    root.classList.toggle('empty', !now);
    showStrip();
    if (!now) {
      trying = null;
      words.clear();
      stage.showNothing();
      arrived = 'none';
      return;
    }
    time = Math.min(time, sceneSeconds(now));
    if (trying) playHere(now);
    else show(now);
    if (arrived === 'none' || arrived === null) throughCamera(false);
    arrived = now;
    timeline.show(now, actor, action);
    if (!trying) showTime(time);
    showPanel(now);
  }

  /** The scene at the chosen time; also one that is only a try, while something is dragged. */
  function show(now: Scene): void {
    frame = stage.showScene(now, time);
    stage.mark({ selected: actor === null ? [] : [actor] });
    words.show(now.caption, frame);
  }

  const showTime = (t: number) => {
    const now = scene();
    timeline.setTime(t);
    if (now) clock.value = `${seconds(t)} of ${seconds(sceneSeconds(now))}`;
  };

  function throughCamera(smooth = true): void {
    const now = scene();
    if (!now) return;
    const { camera } = sceneAt(now, time, client.lib);
    if (smooth) stage.flyTo(camera);
    else stage.camera = camera;
  }

  function seek(t: number): void {
    const now = scene();
    if (!now) return;
    if (trying) stopTrying();
    time = Math.max(0, Math.min(sceneSeconds(now), t));
    show(now);
    showTime(time);
  }

  // --- Trying a scene, which other pages do not see

  function startTrying(): void {
    const now = scene();
    if (!now) return;
    const from = time >= sceneSeconds(now) - 0.05 ? 0 : time;
    trying = { from, since: performance.now(), view: stage.camera };
    playHere(now);
    showTry();
  }

  function playHere(now: Scene): void {
    const mine = trying!;
    const total = sceneSeconds(now);
    const at = () => mine.from + (performance.now() - mine.since) / 1000;
    stage.playScene(now, at, (f) => {
      frame = f;
      words.show(now.caption, f);
      showTime(f.time);
      if (at() >= total && trying === mine) setTimeout(() => trying === mine && stopTrying());
    });
  }

  function stopTrying(): void {
    if (!trying) return;
    const { view, from } = trying;
    trying = null;
    time = from;
    showTry();
    if (!open) return;
    render();
    stage.camera = view;
  }

  function showTry(): void {
    tryIt.querySelector('span')!.textContent = trying ? 'Stop' : 'Try it';
    tryIt.querySelector('.icon')!.replaceWith(icon(trying ? 'stop' : 'play'));
  }

  async function watchFromHere(): Promise<void> {
    stopTrying();
    if (await client.run('play', { kind: 'story', scene: index })) app.open('play');
  }

  // -------------------------------------------------------------------------------------------
  // Scenes
  // -------------------------------------------------------------------------------------------

  function choose(i: number): void {
    stopTrying();
    index = i;
    time = 0;
    actor = action = null;
    lastScene = undefined;
    lastAction = undefined;
    arrived = null;
    render();
  }

  async function addScene(goOn: boolean): Promise<void> {
    const at = story().scenes.length ? index + 1 : 0;
    const done = await (goOn ? edit({ op: 'add_scene', at, continue: true }) : edit({ op: 'add_scene', at, scene: { ...newScene(), backdrop: 'meadow', lights: 0.8, camera: FIRST_VIEW } }));
    if (!done) return;
    choose(at);
    if (!goOn) {
      panel = 'actors';
      render();
    }
  }

  async function copyScene(): Promise<void> {
    const now = scene();
    if (now && (await edit({ op: 'add_scene', at: index + 1, scene: now }))) choose(index + 1);
  }

  async function removeScene(): Promise<void> {
    if (!scene()) return;
    if (!(await edit({ op: 'remove_scene', scene: index }))) return;
    choose(Math.max(0, Math.min(index, story().scenes.length - 1)));
    toast('The scene is deleted.', { label: 'Bring it back', run: () => travel('undo') });
  }

  function moveScene(by: number, from = index): void {
    const to = from + by;
    if (to < 0 || to >= story().scenes.length || !by) return;
    void edit({ op: 'move_scene', from, to });
  }

  let stripKey = '';
  function showStrip(): void {
    const all = story().scenes;
    const key = JSON.stringify(all.map((s) => s.title ?? ''));
    if (key !== stripKey) {
      stripKey = key;
      strip.replaceChildren(
        ...all.map((s, i) => {
          const label = s.title || `Scene ${i + 1}`;
          const node = el('button', { type: 'button', className: 'card', title: label }, thumbs.scene(null, i), el('span', { textContent: label }));
          node.addEventListener('click', () => choose(i));
          dragScene(node, i);
          return el('li', {}, node);
        }),
      );
    }
    [...strip.children].forEach((li, i) => {
      const node = li.firstElementChild!;
      if (i === index && node.getAttribute('aria-current') !== 'true') {
        const { offsetLeft, offsetWidth } = li as HTMLElement;
        strip.scrollTo({ left: offsetLeft - strip.clientWidth / 2 + offsetWidth / 2 });
      }
      node.setAttribute('aria-current', String(i === index));
    });
    earlier.disabled = index === 0 || !all.length;
    later.disabled = index >= all.length - 1;
    copy.disabled = remove.disabled = go.disabled = !all.length;
  }

  /** With the mouse, scenes can be dragged to another place. Fingers scroll the strip and use the arrows. */
  function dragScene(node: HTMLElement, from: number): void {
    node.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 || e.pointerType === 'touch') return;
      let moved = false;
      let to = from;
      const move = (m: PointerEvent) => {
        if (!moved && Math.abs(m.clientX - e.clientX) < 9) return;
        moved = true;
        const li = node.parentElement!;
        const boxes = [...strip.children].map((c) => c as HTMLElement);
        const x = m.clientX - strip.getBoundingClientRect().left + strip.scrollLeft;
        to = Math.max(0, Math.min(boxes.length - 1, boxes.filter((b) => b.offsetLeft + b.offsetWidth / 2 < x && b !== li).length));
        li.classList.add('moving');
        li.style.transform = `translateX(${m.clientX - e.clientX}px)`;
        boxes.forEach((b, i) => {
          if (b !== li) b.style.transform = i > from && i <= to ? 'translateX(-96px)' : i < from && i >= to ? 'translateX(96px)' : '';
        });
      };
      const up = () => {
        window.removeEventListener('pointermove', move);
        window.removeEventListener('pointerup', up);
        window.removeEventListener('pointercancel', up);
        for (const li of strip.children) (li as HTMLElement).style.transform = '';
        node.parentElement?.classList.remove('moving');
        if (!moved) return;
        // The click that follows does not choose the scene that is now below the mouse.
        node.addEventListener('click', (c) => c.stopImmediatePropagation(), { capture: true, once: true });
        setTimeout(() => (stripKey = ''));
        if (to !== from) moveScene(to - from, from);
      };
      window.addEventListener('pointermove', move);
      window.addEventListener('pointerup', up);
      window.addEventListener('pointercancel', up);
    });
  }

  // -------------------------------------------------------------------------------------------
  // Actors and what they do
  // -------------------------------------------------------------------------------------------

  function pickActor(id: string | null): void {
    if (trying) stopTrying();
    actor = id;
    action = null;
    lastAction = undefined;
    swapping = false;
    if (id !== null) panel = 'actors';
    render();
  }

  function pickAction(i: number): void {
    const now = scene();
    const picked = now?.actions[i];
    if (!now || !picked) return render();
    if (trying) stopTrying();
    actor = picked.actor;
    action = i;
    lastAction = undefined;
    panel = 'actors';
    swapping = false;
    // A move is changed at its end, everything else is best seen when it begins.
    time = picked.do === 'move' ? endOf(now, i) : picked.at;
    render();
  }

  const endOf = (now: Scene, i: number): number => {
    const { at, dur } = now.actions[i];
    return Math.min(sceneSeconds(now), at + (dur ?? 2));
  };

  /** A free id like "rocket" or "rocket-2". */
  function freeId(from: string, all: readonly Actor[]): string {
    const base = from.replace(/^custom-/, '').replace(/[^\w-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'actor';
    let id = base;
    for (let n = 2; all.some((a) => a.id === id); n++) id = `${base}-${n}`;
    return id;
  }

  const sizeOf = (what: Pick): Vec3 =>
    ('build' in what ? client.builds.find((b) => b.id === what.build)?.size : client.bricks.find((b) => b.id === what.brick)?.size) ?? [4, 4, 4];

  /** In the middle of the view, or beside the others. */
  function freeSpot(now: Scene, what: Pick): Vec3 {
    const { target, yaw } = stage.camera;
    const right = [Math.cos((yaw * Math.PI) / 180), Math.sin((yaw * Math.PI) / 180)];
    const radius = (s: Readonly<Vec3>, scale = 1) => (Math.max(s[0], s[1]) / 2) * scale;
    const mine = radius(sizeOf(what));
    const others = sceneAt(now, time, client.lib).actors;
    for (let k = 0; k < 60; k++) {
      const by = (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 2;
      const at: Vec3 = [round(target[0] + right[0] * by, 0.5), round(target[1] + right[1] * by, 0.5), 0];
      if (others.every((o) => Math.hypot(o.at[0] - at[0], o.at[1] - at[1]) > mine + radius(o.size, o.scale) + 0.5)) return at;
    }
    return [round(target[0], 0.5), round(target[1], 0.5), 0];
  }

  async function addActor(what: Pick, at?: Vec3): Promise<void> {
    const now = scene();
    if (!now) return;
    if (trying) stopTrying();
    if (swapping && actor !== null && !at) {
      swapping = false;
      await setActor(what);
      return render();
    }
    const id = freeId('build' in what ? what.build : what.brick, now.actors);
    if (await edit({ op: 'add_actor', scene: index, actor: { id, ...what, at: at ?? freeSpot(now, what) } })) pickActor(id);
  }

  async function copyActor(): Promise<void> {
    const now = scene();
    const from = now?.actors.find((a) => a.id === actor);
    if (!now || !from) return;
    const id = freeId(from.id.replace(/-\d+$/, ''), now.actors);
    const what: Pick = from.build === undefined ? { brick: from.brick ?? '' } : { build: from.build };
    const [x, y] = freeSpot(now, what);
    if (await edit({ op: 'add_actor', scene: index, actor: { ...from, id, at: [x, y, from.at[2]] } })) pickActor(id);
  }

  function removeActor(): void {
    if (actor === null) return;
    const gone = actor;
    actor = action = null;
    void edit({ op: 'remove_actor', scene: index, id: gone });
  }

  async function addAction(doing: Doing): Promise<void> {
    const now = scene();
    if (!now || actor === null) return;
    if (trying) stopTrying();
    const made = newAction(doing, now, actor, time, client.lib);
    if (!(await edit({ op: 'add_action', scene: index, action: made }))) return;
    pickAction((scene()?.actions.length ?? 1) - 1);
    if (doing === 'say') body.querySelector('textarea')?.select();
  }

  async function changeAction(i: number, next: Action, before?: Action): Promise<void> {
    const now = scene();
    if (!now) return;
    // Somebody else may have added or removed others in the meantime.
    const at = before ? now.actions.indexOf(before) : i;
    if (at < 0) return render();
    if (await edit({ op: 'set_action', scene: index, index: at, action: next })) pickAction(at);
  }

  async function removeAction(i: number): Promise<void> {
    action = null;
    lastAction = undefined;
    await edit({ op: 'remove_action', scene: index, index: i });
    render();
  }

  const draftActor = (set: Partial<Actor>): void => {
    const now = scene();
    if (now) show({ ...now, actors: now.actors.map((a) => (a.id === actor ? { ...a, ...set } : a)) });
  };
  const draftAction = (next: Action): void => {
    const now = scene();
    if (now) show({ ...now, actions: now.actions.map((a, i) => (i === action ? next : a)) });
  };

  /**
   * Puts an actor somewhere else, as it is seen now: the end of the move that has brought it here, or else the place
   * where it stands at the start.
   */
  function placing(now: Scene, id: string): { from: Vec3; op(at: Vec3): StoryOp; draft(at: Vec3): Scene } {
    const chosen = action === null ? undefined : now.actions[action];
    const i = chosen?.do === 'move' && chosen.actor === id ? action! : moveBefore(now, id, time);
    const move = now.actions[i];
    if (move?.do !== 'move') {
      const from = now.actors.find((a) => a.id === id)!.at;
      return {
        from,
        op: (at) => ({ op: 'set_actor', scene: index, id, set: { at } }),
        draft: (at) => ({ ...now, actors: now.actors.map((a) => (a.id === id ? { ...a, at } : a)) }),
      };
    }
    // Where it goes to is seen at the end of the move.
    if (time < endOf(now, i)) seek(endOf(now, i));
    return {
      from: move.to,
      op: (to) => ({ op: 'set_action', scene: index, index: i, action: { ...move, to } }),
      draft: (to) => ({ ...now, actions: now.actions.map((a, k) => (k === i ? { ...move, to } : a)) }),
    };
  }

  const within = (v: number) => Math.max(-REACH, Math.min(REACH, round(v, GRID)));

  function grab(hit: StageHit, event: PointerEvent): Drag | void {
    const now = scene();
    if (hit.kind !== 'actor' || hit.id === null || !hit.point || !now) return;
    const { id, point, ray } = hit;
    if (actor !== id) pickActor(id);
    const start = stage.onPlane(ray, point[2]) ?? point;
    let spot: ReturnType<typeof placing> | null = null;
    let at: Vec3 | null = null;
    return {
      move(r, e) {
        if (!spot && Math.hypot(e.clientX - event.clientX, e.clientY - event.clientY) < 6) return;
        spot ??= placing(now, id);
        const p = stage.onPlane(r, point[2]);
        // Towards the horizon it would run away.
        if (!p || Math.hypot(p[0] - start[0], p[1] - start[1]) > 150) return;
        at = [within(spot.from[0] + p[0] - start[0]), within(spot.from[1] + p[1] - start[1]), spot.from[2]];
        show(spot.draft(at));
      },
      end(_r, _e, cancelled) {
        if (spot && at && !cancelled) void edit(spot.op(at));
        else render();
      },
    };
  }

  /** The same with buttons, a cell at a time, as seen from the front. */
  function nudge(by: Vec3): void {
    const now = scene();
    if (!now || actor === null) return;
    const spot = placing(now, actor);
    void edit(spot.op(spot.from.map((v, a) => within(v + by[a])) as Vec3));
  }

  // -------------------------------------------------------------------------------------------
  // Panels
  // -------------------------------------------------------------------------------------------

  const palette = actorPalette(app, {
    pick: (what) => void addActor(what),
    drag(what, x, y) {
      const now = scene();
      if (!now || trying) return;
      const at = groundAt(x, y);
      show(at ? { ...now, actors: [...now.actors, { id: 'new actor', ...what, at }] } : now);
    },
    drop(what, x, y, cancelled) {
      const at = cancelled ? null : groundAt(x, y);
      if (at) {
        swapping = false;
        void addActor(what, at);
      } else render();
    },
  });

  function groundAt(x: number, y: number): Vec3 | null {
    const ray = stage.rayAt(x, y);
    const p = ray && stage.onPlane(ray, 0);
    const { target } = stage.camera;
    if (!p || Math.hypot(p[0] - target[0], p[1] - target[1]) > 150) return null;
    return [within(p[0]), within(p[1]), 0];
  }

  let panelKey = '';
  let syncs: ((now: Scene) => void)[] = [];
  const put = <T>(control: Control<T>, get: (now: Scene) => T): HTMLElement => {
    control.set(get(scene()!), true);
    syncs.push((now) => control.set(get(now)));
    return control.node;
  };
  const heading = (text: string) => el('h2', { textContent: text });
  const hint = (textContent: string) => el('p', { className: 'soft', textContent });

  /** Built again only when it is about something else, so that nothing is lost while somebody types. */
  function showPanel(now: Scene): void {
    kinds.set(panel, true);
    const who = now.actors.find((a) => a.id === actor);
    const what = action === null ? undefined : now.actions[action];
    const key = panel === 'scene' ? `scene ${index}` : who && !swapping ? `actor ${index} ${actor} ${what ? `${action} ${what.do}` : ''}` : `palette ${swapping ? actor : ''}`;
    if (key !== panelKey) {
      // Leaving a text field sends what is in it, which must happen before the field is gone.
      if (body.contains(document.activeElement)) (document.activeElement as HTMLElement).blur();
      panelKey = key;
      syncs = [];
      body.replaceChildren(...(panel === 'scene' ? scenePanel() : who && !swapping ? actorPanel(who, what) : palettePanel()));
      body.scrollTop = 0;
    } else for (const sync of syncs) sync(now);
    palette.refresh();
  }

  function palettePanel(): HTMLElement[] {
    const cancel = button('Keep it as it is', () => {
      swapping = false;
      render();
    }, { icon: 'back' });
    return [
      heading(swapping ? `Who takes the place of ${actor}?` : 'Who is in the scene?'),
      swapping ? cancel : hint('Press one, or drag it into the picture. Press an actor in the picture to change it.'),
      palette.node,
    ];
  }

  function scenePanel(): HTMLElement[] {
    const backdrop = choices<BackdropId>('Where it is', BACKDROPS.map((b) => ({ value: b, label: BACKDROP_LABELS[b], className: 'backdrop' })), (v) => void setScene(goTo(scene()!, v)));
    backdrop.node.querySelectorAll<HTMLElement>('.choice').forEach((node, i) => {
      const { top, horizon, ground } = LOOKS[BACKDROPS[i]];
      node.style.backgroundImage = `linear-gradient(${top}, ${horizon} 60%, ${ground[1]} 60%, ${ground[0]})`;
    });
    const lights = slider('Light', {
      min: 0, max: 1, step: 0.05, format: (v) => `${Math.round(v * 100)}%`,
      onInput: (v) => show({ ...scene()!, lights: v }), onChange: (v) => void setScene({ lights: v }),
    });
    const follower = el('select', {});
    follower.setAttribute('aria-label', 'The camera goes along with');
    follower.addEventListener('change', () => {
      const { follow: _, ...rest } = scene()!.camera;
      void setScene({ camera: follower.value ? { ...rest, follow: follower.value } : rest });
    });
    const syncFollower = (now: Scene) => {
      follower.replaceChildren(el('option', { value: '', textContent: 'Nobody' }), ...now.actors.map((a) => el('option', { value: a.id, textContent: a.id })));
      follower.value = now.camera.follow ?? '';
    };
    syncFollower(scene()!);
    const still = button('Keep it still', () => {
      const { to: _, ...rest } = scene()!.camera;
      void setScene({ camera: rest });
    });
    const syncStill = (now: Scene) => (still.hidden = now.camera.to === undefined);
    syncStill(scene()!);
    syncs.push(syncFollower, syncStill);
    return [
      put(textField('What is told', { max: LIMITS.textLength, long: true, placeholder: 'Once upon a time…', onChange: (caption) => void setScene({ caption: caption.trim() }) }), (s) => s.caption),
      put(backdrop, (s) => s.backdrop),
      put(lights, (s) => s.lights),
      el(
        'fieldset',
        { className: 'field camera-views' },
        el('legend', { textContent: 'Camera' }),
        hint('Turn the picture until you like it, then:'),
        button('Start with this view', () => useView('start'), { icon: 'camera' }),
        button('End with this view', () => useView('end'), { icon: 'camera' }),
        still,
      ),
      el('div', { className: 'field' }, el('label', { textContent: 'The camera goes along with' }), follower),
      put(slider('Lasts at least', { min: 0, max: LIMITS.sceneSeconds, step: 1, format: (v) => (v ? `${v} s` : 'as long as needed'), onChange: (duration) => void setScene({ duration }) }), (s) => s.duration ?? 0),
      put(textField('Name of the scene', { max: LIMITS.nameLength, onChange: (title) => void setScene({ title: title.trim() }) }), (s) => s.title ?? ''),
      put(textField('What the whole story is about', { max: LIMITS.textLength, long: true, onChange: (description) => void edit({ op: 'set', description: description.trim() }) }), () => story().description ?? ''),
    ];
  }

  function useView(when: 'start' | 'end'): void {
    const now = scene();
    if (!now) return;
    if (trying) stopTrying();
    const { target, yaw, pitch, distance } = stage.camera;
    const view = { target: target.map((v) => within(v)) as Vec3, yaw: round(yaw, 0.1), pitch: round(pitch, 0.1), distance: Math.min(REACH, round(distance, 0.1)) };
    const { camera } = now;
    // Always the short way around.
    const near = (y: number, to: number) => round(to + ((((y - to) % 360) + 540) % 360) - 180, 0.1);
    let next: Camera;
    if (when === 'start') {
      const { to } = camera;
      next = { ...camera, ...view, ...(to ? { to: { ...to, ...(to.yaw === undefined ? {} : { yaw: near(to.yaw, view.yaw) }) } } : {}) };
    } else {
      // A camera that goes along with somebody has moved by then.
      const i = now.actors.findIndex((a) => a.id === camera.follow);
      const gone = i < 0 ? [0, 0, 0] : sceneEnd(now, client.lib).actors[i].at.map((v, a) => v - now.actors[i].at[a]);
      next = { ...camera, to: { ...view, target: view.target.map((v, a) => within(v - gone[a])) as Vec3, yaw: near(view.yaw, camera.yaw) } };
    }
    void setScene({ camera: next }).then((done) => done && toast(when === 'start' ? 'The scene starts with this view.' : 'The camera moves until it has this view at the end.'));
  }

  function actorPanel(who: Actor, what: Action | undefined): HTMLElement[] {
    const id = who.id;
    const kind = who.build === undefined ? 'brick' : 'build';
    const mine = (now: Scene) => now.actors.find((a) => a.id === id) ?? who;
    const lookOf = ({ color, accent }: Actor): Look | undefined => (color === undefined && accent === undefined ? undefined : { color, accent });
    const picture = thumbs.canvas(kind, who.build ?? who.brick ?? '', lookOf(who));
    let painted = JSON.stringify(lookOf(who));
    syncs.push((now) => {
      const look = lookOf(mine(now));
      if (JSON.stringify(look) !== painted) thumbs.setLook(picture, look);
      painted = JSON.stringify(look);
    });
    const top = el(
      'div',
      { className: 'actor-top' },
      picture,
      el('strong', { textContent: id }),
      iconButton('close', 'Done with this actor', () => pickActor(null), { kind: 'quiet' }),
    );
    const add = el(
      'div',
      { className: 'doings' },
      ...DOINGS.filter((d) => d !== 'build' || kind === 'build').map((d) => {
        const node = button(ACTION_LABELS[d], () => void addAction(d));
        node.classList.add('doing', `do-${d}`);
        return node;
      }),
    );
    const adding = [heading('What can it do?'), hint('It starts at the time that is chosen below the picture.'), add];
    if (what) {
      const i = action!;
      const form = actionForm(what, draftAction, (next) => void changeAction(action ?? i, next));
      syncs.push((now) => now.actions[action ?? i] && form.sync(now.actions[action ?? i]));
      return [
        top,
        el(
          'section',
          { className: `action-form do-${what.do}` },
          el('div', { className: 'form-top' }, heading(ACTION_LABELS[what.do]), iconButton('trash', 'Delete this', () => void removeAction(action ?? i)), iconButton('check', 'Done', () => pickActor(id))),
          ...form.nodes,
        ),
        el('section', {}, ...adding),
      ];
    }
    const pad = (label: string, text: string, by: Vec3, area: string) => {
      const node = el('button', { type: 'button', className: 'button square', title: label, textContent: text });
      node.style.gridArea = area;
      node.setAttribute('aria-label', label);
      node.addEventListener('click', () => nudge(by));
      return node;
    };
    const change = (set: Partial<Actor>) => void setActor(set);
    // Its own colour takes the field away again.
    const paint = (label: string, key: 'color' | 'accent') =>
      put(
        colorPicker(label, (v) => change({ [key]: v === 'own' ? client.lib.brick(mine(scene()!).brick ?? '')?.[key] : v }), { extra: [{ value: 'own', label: 'As it is' }] }),
        (now) => mine(now)[key] ?? 'own',
      );
    return [
      top,
      el('div', { className: 'pair' }, button('Swap', () => {
        swapping = true;
        render();
      }, { icon: 'turn', title: 'Somebody else takes its place' }), button('Copy', () => void copyActor(), { icon: 'copy' }), iconButton('trash', 'Take it out of the scene', removeActor)),
      el('section', {}, ...adding),
      el(
        'section',
        {},
        heading('How it stands there'),
        el(
          'div',
          { className: 'nudges' },
          pad('To the left', '←', [-1, 0, 0], 'l'), pad('To the right', '→', [1, 0, 0], 'r'),
          pad('To the back', '↑', [0, 1, 0], 'b'), pad('To the front', '↓', [0, -1, 0], 'f'),
          pad('Higher', '⤒', [0, 0, 1], 'u'), pad('Lower', '⤓', [0, 0, -1], 'd'),
        ),
        put(slider('Turned', { min: -180, max: 180, step: 5, format: (v) => `${v}°`, onInput: (turn) => draftActor({ turn }), onChange: (turn) => change({ turn }) }), (now) => ((((mine(now).turn ?? 0) % 360) + 540) % 360) - 180),
        put(slider('Size', { min: 0.2, max: 5, step: 0.1, format: (v) => `${v} x`, onInput: (scale) => draftActor({ scale }), onChange: (scale) => change({ scale }) }), (now) => mine(now).scale ?? 1),
        ...(kind === 'brick' ? [paint('Colour', 'color'), paint('Second colour', 'accent')] : []),
        put(glowSlider({ onInput: (glow) => draftActor({ glow }), onChange: (glow) => change({ glow }) }), (now) => mine(now).glow ?? 0),
        put(effectPicker((effect) => change({ effect })), (now) => mine(now).effect ?? null),
        put(toggle('Not there at the start', (hidden) => change({ hidden })), (now) => mine(now).hidden ?? false),
        put(textField('Its name', { max: 40, onChange: (v) => void rename(v) }), () => id),
      ),
    ];
  }

  async function rename(to: string): Promise<void> {
    const now = scene();
    if (!now || actor === null) return;
    const id = freeId(to.trim(), now.actors.filter((a) => a.id !== actor));
    if (id === actor) return void (panelKey = ''), render();
    const from = actor;
    if ((await edit({ op: 'set_actor', scene: index, id: from, set: { id } })) && actor === null) pickActor(id);
  }

  // -------------------------------------------------------------------------------------------

  function travel(verb: 'undo' | 'redo'): void {
    if (trying) stopTrying();
    void (verb === 'undo' ? client.run('undo', { kind: 'story' }) : client.run('redo', { kind: 'story' }));
  }

  document.addEventListener('keydown', (event) => {
    if (!open || event.defaultPrevented || (event.target as HTMLElement).closest('input:not([type=range], [type=radio], [type=checkbox]), textarea, select, dialog')) return;
    const key = event.key.toLowerCase();
    if ((event.ctrlKey || event.metaKey) && (key === 'z' || key === 'y')) travel(key === 'y' || event.shiftKey ? 'redo' : 'undo');
    else if (key === 'escape' && trying) stopTrying();
    else if (key === 'escape' && actor !== null) pickActor(null);
    else if ((key === 'delete' || key === 'backspace') && action !== null) void removeAction(action);
    else if ((key === 'delete' || key === 'backspace') && actor !== null) removeActor();
    else return;
    event.preventDefault();
  });

  client.on('doc', (kind) => kind === 'story' && render());
  client.on('library', render);

  return {
    id: 'story',
    label: 'Story',
    icon: 'story',
    root,
    enter() {
      open = true;
      arrived = null;
      stage.mount(slot);
      stage.input = {
        down: grab,
        tap: (hit) => hit.kind !== 'actor' && actor !== null && pickActor(null),
      };
      stage.onFrame = () => {
        const now = scene();
        if (now && frame && !trying) words.show(now.caption, frame);
      };
      render();
    },
    leave() {
      (document.activeElement as HTMLElement | null)?.blur();
      open = false;
      trying = null;
      showTry();
      words.clear();
    },
  };
}
