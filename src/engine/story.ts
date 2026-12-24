import { clamp, lerp } from './color.js';
import { LAYER_HEIGHT } from './grid.js';
import { turnSize } from './parts.js';
import { brickOf, buildBox, resolveBuild, type Library } from './resolve.js';
import { ownId, stepsOf } from './steps.js';
import type { Action, Actor, BrickDef, BuildDef, Camera, Color, Effect, Scene, Vec3 } from './types.js';

// Everything that moves in a story is a pure function of the scene and the time, so that all pages show
// the same picture. Positions are in cells, cells and layers, like those of builds, but need not be whole.

// ---------------------------------------------------------------------------------------------
// Time
// ---------------------------------------------------------------------------------------------

/** Seconds that it takes to read a text aloud, roughly. */
export function reading(text: string): number {
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  return clamp(1.2 + 0.42 * words, 2, 25);
}

const HOP_SECONDS = 0.6;

/** How long an action takes. Without `dur` it depends on the kind; show and hide then happen at once. */
export function actionSeconds(action: Action): number {
  if (action.do === 'say') return Math.max(action.dur ?? 0, reading(action.text));
  if (action.dur !== undefined) return action.dur;
  switch (action.do) {
    case 'move':
      return 2;
    case 'hop':
      return HOP_SECONDS * (action.times ?? 1);
    case 'spin':
      return Math.max(1, Math.abs(action.turns ?? 1));
    case 'build':
      return 5;
    case 'show':
    case 'hide':
      return 0;
    default:
      return 1;
  }
}

/** Length of a scene: its duration, or longer if the actions or the texts need it, and at least 3 seconds. */
export function sceneSeconds(scene: Pick<Scene, 'duration' | 'caption' | 'actions'>): number {
  return Math.max(scene.duration ?? 0, 3, reading(scene.caption), ...scene.actions.map((a) => a.at + actionSeconds(a)));
}

// ---------------------------------------------------------------------------------------------
// The picture at a moment
// ---------------------------------------------------------------------------------------------

/**
 * An actor at a moment. To draw it, move the middle of the underside of its box to the origin, scale it,
 * lean it to the right by `tilt`, turn it counter-clockwise by `turn` and move it to `at`; see actorPoint().
 */
export interface ActorPose {
  id: string;
  brick?: string;
  build?: string;
  /** Of the brick or build before scaling: cells, cells, layers. */
  size: Vec3;
  /** Where the middle of its underside is. */
  at: Vec3;
  /** Degrees. */
  turn: number;
  tilt: number;
  scale: number;
  hidden: boolean;
  /** Of a brick, where it does not have its own. */
  color?: Color;
  accent?: Color;
  /** Like the glow and effect of a piece that is a build: on top of its own. undefined = its own only. */
  glow?: number;
  effect?: Effect;
  /** What it is saying. */
  say?: string;
  /**
   * Only while it is being built: for each brick, in the order of resolveBuild().pieces, how many layers it
   * is above its place, or -1 if it is not there yet.
   */
  lift?: Float32Array;
}
export type CameraPose = Pick<Camera, 'target' | 'yaw' | 'pitch' | 'distance'>;
export interface SceneFrame {
  /** Seconds, limited to the length of the scene. */
  time: number;
  actors: ActorPose[];
  camera: CameraPose;
}

const smooth = (k: number): number => k * k * (3 - 2 * k);
/** Progress of an action, 0 to 1. */
const progress = (action: Action, t: number): number => {
  const dur = actionSeconds(action);
  return t < action.at ? 0 : t >= action.at + dur ? 1 : (t - action.at) / dur;
};

type Of<K extends Action['do']> = Extract<Action, { do: K }>;
type Kinds = { [K in Action['do']]: Of<K>[] };
const noActions = (): Kinds => ({
  move: [], turn: [], hop: [], wobble: [], spin: [], scale: [], show: [], hide: [], glow: [], build: [], say: [],
});

interface Track {
  actor: Actor;
  size: Vec3;
  /** Sorted by time. */
  kinds: Kinds;
  /** show, hide and build in one list. */
  visibility: (Of<'show'> | Of<'hide'> | Of<'build'>)[];
  /** For each resolved brick its place in the order of building, and the number of places. */
  order?: { rank: Int32Array; count: number };
}

function track(actor: Actor, actions: readonly Action[], lib: Library): Track {
  const mine = actions.filter((a) => a.actor === actor.id).sort((a, b) => a.at - b.at);
  const kinds = noActions();
  for (const action of mine) (kinds[action.do] as Action[]).push(action);
  const build = actor.build === undefined ? undefined : lib.build(actor.build);
  const size = build ? buildBox(build, lib).size : turnSize(brickOf(lib, actor.brick ?? '').size, 0);
  return {
    actor,
    size,
    kinds,
    visibility: mine.filter((a) => a.do === 'show' || a.do === 'hide' || a.do === 'build'),
    ...(kinds.build.length ? { order: buildOrder(build, lib) } : {}),
  };
}

/** Pieces fly in one after the other in step order, a child build as one piece. */
function buildOrder(build: BuildDef | undefined, lib: Library): { rank: Int32Array; count: number } {
  if (!build) return { rank: new Int32Array(1), count: 1 };
  const ranks = new Map(stepsOf(build).flatMap((s) => s.pieces).map((id, i) => [id, i]));
  const { pieces } = resolveBuild(build, lib);
  return { rank: Int32Array.from(pieces, (p) => ranks.get(ownId(p.path)) ?? 0), count: Math.max(1, ranks.size) };
}

/** The value of something that each action takes from wherever it is to a new value. */
function follow<A extends Action>(actions: readonly A[], t: number, start: number, to: (a: A) => number, arc?: (a: A) => number): number {
  let value = start;
  for (let i = 0; i < actions.length && actions[i].at <= t; i++) {
    const action = actions[i];
    // The next one takes over even if this one has not finished.
    const end = i + 1 < actions.length ? Math.min(t, actions[i + 1].at) : t;
    const k = progress(action, end);
    const e = smooth(k);
    value = lerp(value, to(action), e) + (arc ? arc(action) * 4 * e * (1 - e) : 0);
  }
  return value;
}

/** Whether an actor can be seen, and how far a slow show or hide has got. */
function visibility({ actor, visibility: actions }: Track, t: number): { hidden: boolean; size: number; build?: Of<'build'> } {
  // What is going to be built is not there before.
  let visible = !actor.hidden && actions[0]?.do !== 'build';
  let size = 1;
  let build: Of<'build'> | undefined;
  for (let i = 0; i < actions.length && actions[i].at <= t; i++) {
    const action = actions[i];
    const k = progress(action, i + 1 < actions.length ? Math.min(t, actions[i + 1].at) : t);
    build = undefined;
    if (action.do === 'hide') {
      size = visible ? 1 - smooth(k) : 0;
      if (k >= 1) visible = false;
    } else {
      size = action.do === 'show' && !visible ? smooth(k) : 1;
      visible = true;
      if (action.do === 'build' && k < 1) build = action;
    }
  }
  return { hidden: !visible || size <= 0, size, build };
}

const LIFT_LAYERS = 16;
/** Share of the time of `build` that each piece is in the air. */
const FLIGHT = 0.25;

function lifts({ rank, count }: { rank: Int32Array; count: number }, k: number): Float32Array {
  // The same for all bricks of a child build, so that it is worked out once per piece.
  const byRank = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    const start = count > 1 ? ((1 - FLIGHT) * i) / (count - 1) : 0;
    const left = 1 - clamp((k - start) / FLIGHT);
    byRank[i] = k < start ? -1 : LIFT_LAYERS * left * left;
  }
  return Float32Array.from(rank, (r) => byRank[r]);
}

function pose(track: Track, t: number): { pose: ActorPose; ground: Vec3 } {
  const { actor, kinds, size, order } = track;
  const axis = (a: 0 | 1 | 2) =>
    follow(kinds.move, t, actor.at[a], (m) => m.to[a], a === 2 ? (m) => m.arc ?? 0 : undefined);
  const ground: Vec3 = [axis(0), axis(1), axis(2)];

  let turn = actor.turn ?? 0;
  for (const a of kinds.turn) turn += a.by * smooth(progress(a, t));
  for (const a of kinds.spin) turn += (a.turns ?? 1) * 360 * smooth(progress(a, t));
  let hop = 0;
  for (const a of kinds.hop) {
    const jumps = progress(a, t) * (a.times ?? 1);
    const u = jumps - Math.floor(jumps);
    hop += (a.height ?? 4) * 4 * u * (1 - u);
  }
  let tilt = 0;
  for (const a of kinds.wobble) {
    const k = progress(a, t);
    if (k > 0 && k < 1) tilt += 12 * Math.sin(k * Math.PI * 6) * (1 - k);
  }

  const seen = visibility(track, t);
  const glowing = kinds.glow.length > 0 && kinds.glow[0].at <= t;
  const glow = glowing ? follow(kinds.glow, t, actor.glow ?? 0, (a) => a.to) : actor.glow;
  let effect = actor.effect;
  for (const a of kinds.glow) if (a.at <= t && a.effect !== undefined) effect = a.effect;
  let say: string | undefined;
  for (const a of kinds.say) if (a.at <= t && t < a.at + actionSeconds(a)) say = a.text;

  const out: ActorPose = {
    id: actor.id,
    ...(actor.build === undefined ? { brick: actor.brick } : { build: actor.build }),
    size,
    at: [ground[0], ground[1], ground[2] + hop],
    turn,
    tilt,
    scale: follow(kinds.scale, t, actor.scale ?? 1, (a) => a.to) * (seen.hidden ? 1 : seen.size),
    hidden: seen.hidden,
  };
  if (actor.color !== undefined) out.color = actor.color;
  if (actor.accent !== undefined) out.accent = actor.accent;
  if (glow !== undefined) out.glow = glow;
  if (effect !== undefined) out.effect = effect;
  if (say !== undefined) out.say = say;
  if (seen.build && order) out.lift = lifts(order, progress(seen.build, t));
  return { pose: out, ground };
}

// ---------------------------------------------------------------------------------------------
// Scenes. What does not depend on the time is worked out once.
// ---------------------------------------------------------------------------------------------

interface Prepared {
  lib: Library;
  /** Every definition that was used, to notice when one has been replaced. */
  bricks: Map<string, BrickDef | undefined>;
  builds: Map<string, BuildDef | undefined>;
  seconds: number;
  tracks: Track[];
}
const prepared = new WeakMap<Scene, Prepared>();

function prepare(scene: Scene, lib: Library): Prepared {
  const known = prepared.get(scene);
  if (known && known.lib === lib && isCurrent(known)) return known;
  const bricks = new Map<string, BrickDef | undefined>();
  const builds = new Map<string, BuildDef | undefined>();
  const visit = ({ brick, build }: Pick<Actor, 'brick' | 'build'>) => {
    if (brick !== undefined) bricks.set(brick, lib.brick(brick));
    if (build === undefined || builds.has(build)) return;
    const def = lib.build(build);
    builds.set(build, def);
    def?.pieces.forEach(visit);
  };
  scene.actors.forEach(visit);
  const tracks = scene.actors.map((actor) => track(actor, scene.actions, lib));
  const fresh: Prepared = { lib, bricks, builds, seconds: sceneSeconds(scene), tracks };
  prepared.set(scene, fresh);
  return fresh;
}

function isCurrent({ lib, bricks, builds }: Prepared): boolean {
  for (const [id, def] of bricks) if (lib.brick(id) !== def) return false;
  for (const [id, def] of builds) if (lib.build(id) !== def) return false;
  return true;
}

/** What a scene looks like after `seconds`. Before its start and after its end it stands still. */
export function sceneAt(scene: Scene, seconds: number, lib: Library): SceneFrame {
  const ready = prepare(scene, lib);
  const time = clamp(seconds, 0, ready.seconds);
  const poses = ready.tracks.map((track) => pose(track, time));

  const { camera } = scene;
  const k = smooth(time / ready.seconds);
  const between = (a: number, b: number | undefined) => (b === undefined ? a : lerp(a, b, k));
  const { to = {} } = camera;
  const target = camera.target.map((v, a) => between(v, to.target?.[a])) as Vec3;
  const i = camera.follow === undefined ? -1 : scene.actors.findIndex((a) => a.id === camera.follow);
  // It goes along with the actor, but not with each hop.
  if (i >= 0) scene.actors[i].at.forEach((v, a) => (target[a] += poses[i].ground[a] - v));
  return {
    time,
    actors: poses.map((p) => p.pose),
    camera: {
      target,
      yaw: between(camera.yaw, to.yaw),
      pitch: between(camera.pitch, to.pitch),
      distance: between(camera.distance, to.distance),
    },
  };
}

const RAD = Math.PI / 180;

/** Where a point of an actor is in the scene. `p` counts from the lowest corner of its brick or build. */
export function actorPoint({ at, size, turn, tilt, scale }: ActorPose, p: Readonly<Vec3>): Vec3 {
  const x = (p[0] - size[0] / 2) * scale;
  const y = (p[1] - size[1] / 2) * scale;
  const h = p[2] * LAYER_HEIGHT * scale;
  const lean = tilt * RAD;
  const right = x * Math.cos(lean) + h * Math.sin(lean);
  const up = h * Math.cos(lean) - x * Math.sin(lean);
  const [c, s] = [Math.cos(turn * RAD), Math.sin(turn * RAD)];
  return [at[0] + right * c - y * s, at[1] + right * s + y * c, at[2] + up / LAYER_HEIGHT];
}

/**
 * Where the camera stands, in cells and layers. Yaw 0 looks from the front, 90 from the right; the pitch
 * says how far it looks down. The distance is in cells.
 */
export function cameraEye({ target, yaw, pitch, distance }: CameraPose): Vec3 {
  const flat = distance * Math.cos(pitch * RAD);
  return [
    target[0] + flat * Math.sin(yaw * RAD),
    target[1] - flat * Math.cos(yaw * RAD),
    target[2] + (distance * Math.sin(pitch * RAD)) / LAYER_HEIGHT,
  ];
}

const round = (v: number): number => Math.round(v * 1000) / 1000 || 0;
const roundVec = (v: Readonly<Vec3>): Vec3 => [round(v[0]), round(v[1]), round(v[2])];

/** The actors and the camera as they are at the end of a scene, to go on from there in the next one. */
export function sceneEnd(scene: Scene, lib: Library): Pick<Scene, 'actors' | 'camera'> {
  const { actors, camera } = sceneAt(scene, Infinity, lib);
  const { target, yaw, pitch, distance } = camera;
  return {
    actors: actors.map(({ id, brick, build, at, turn, scale, hidden, color, accent, glow, effect }): Actor => {
      const angle = round(turn % 360);
      return {
        id,
        ...(build === undefined ? { brick } : { build }),
        at: roundVec(at),
        ...(angle ? { turn: angle } : {}),
        ...(round(scale) === 1 ? {} : { scale: Math.max(0.001, round(scale)) }),
        ...(hidden ? { hidden } : {}),
        ...(color === undefined ? {} : { color }),
        ...(accent === undefined ? {} : { accent }),
        ...(glow === undefined ? {} : { glow: round(glow) }),
        ...(effect === undefined ? {} : { effect }),
      };
    }),
    camera: {
      target: roundVec(target),
      yaw: round(yaw),
      pitch: round(pitch),
      distance: round(distance),
      ...(scene.camera.follow === undefined ? {} : { follow: scene.camera.follow }),
    },
  };
}

export const newScene = (): Scene => ({
  backdrop: 'night',
  lights: 0.4,
  caption: '',
  camera: { target: [0, 0, 6], yaw: 25, pitch: 20, distance: 30 },
  actors: [],
  actions: [],
});
