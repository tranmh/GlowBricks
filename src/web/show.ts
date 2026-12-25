/** Puts bricks, builds, building steps and scenes into a World. Used for the screen, for pictures and for thumbnails. */
import * as THREE from 'three';
import {
  analyseBuild,
  areCurrent,
  boxOfBricks,
  brickOf,
  cameraEye,
  compactBuild,
  compileBrick,
  countPieces,
  Grid,
  inSpans,
  partsOf,
  playbackSteps,
  resolveBuild,
  sceneAt,
  selectBricks,
  toScene,
  type Actor,
  LAYER_HEIGHT,
  type ActorPose,
  type BrickDef,
  type BuildAnalysis,
  type BuildDef,
  type CameraPose,
  type CompactBuild,
  type FlatPiece,
  type Library,
  type Look,
  type Parts,
  type Piece,
  type Scene,
  type SceneFrame,
  type ShotAngle,
  type StepFrame,
  type Vec3,
} from '../engine/index.js';
import type { Surroundings } from './backdrop.js';
import { actorMatrix, flight, type Flight } from './placing.js';
import type { PieceSet, Style } from './pieces.js';
import { aim, World } from './renderer.js';

/** The unit that holds a brick or a build; the actors of a scene are units called ACTOR + id. */
export const MODEL = 'model';
export const ACTOR = 'actor ';

export interface Box {
  min: Vec3;
  max: Vec3;
}

export const boxCentre = ({ min, max }: Box): Vec3 => [(min[0] + max[0]) / 2, (min[1] + max[1]) / 2, (min[2] + max[2]) / 2];
/** Half the diagonal in cells. */
const boxRadius = ({ min, max }: Box): number => Math.hypot(max[0] - min[0], max[1] - min[1], (max[2] - min[2]) * LAYER_HEIGHT) / 2;

/** The angles of `shot` that do not depend on what is shown: yaw and pitch in degrees. */
export const ANGLES: Readonly<Record<Exclude<ShotAngle, 'camera'>, { yaw: number; pitch: number }>> = {
  iso: { yaw: 32, pitch: 28 },
  front: { yaw: 0, pitch: 0 },
  side: { yaw: 90, pitch: 0 },
  top: { yaw: 0, pitch: 90 },
};

export function flatBrick({ id, color, accent }: BrickDef, look: Look = {}): FlatPiece {
  return {
    path: 'brick', brickId: id, pos: [0, 0, 0], rot: 0,
    color: look.color ?? color, accent: look.accent ?? accent, glow: look.glow ?? 0,
    ...(look.glowColor !== undefined && look.glowColor !== null ? { glowColor: look.glowColor } : {}),
    effect: look.effect ?? 'steady', studsHidden: false,
  };
}

/** From this many bricks on, a build is drawn as a whole: see bulk.ts. An actor is never edited brick by brick. */
const LARGE_MODEL = 3000;
const LARGE_ACTOR = 400;
/** For so many milliseconds in each frame, the large actors of a new scene are made. */
const LOAD_MS = 24;

const compacts = new WeakMap<BuildDef, { lib: Library; build: CompactBuild }>();
/** Shared by the stage and the studio, and made again when something inside the build has been replaced. */
function compactOf(def: BuildDef, lib: Library): CompactBuild {
  const known = compacts.get(def);
  if (known?.lib === lib && areCurrent(known.build.parts, lib)) return known.build;
  const build = compactBuild(def, lib);
  compacts.set(def, { lib, build });
  return build;
}

/** Says which bricks are shown, by the layer of the underside and the kind. */
export type Only = (layer: number, brick: BrickDef) => boolean;
const choose = ({ pos, def, defs }: CompactBuild, only: Only) => (i: number): boolean => only(pos[i * 3 + 2], defs[def[i]]);

export class Show {
  /** Makes everything at once instead of a part in each frame: for pictures. */
  eager = false;
  private modelGrid: () => Grid = () => new Grid();
  private modelPieces: () => readonly FlatPiece[] = () => [];
  private hasModel = false;
  /** Large actors of the scene that are not there yet. */
  private waiting: Actor[] = [];
  /** What the camera should see. */
  box: Box = { min: [-4, -4, 0], max: [4, 4, 8] };
  /** Of the build, where one is shown. */
  analysis: BuildAnalysis | null = null;
  /** Of the scene. */
  frame: SceneFrame | null = null;
  /** New pieces that are still in the air. */
  private flight: { plan: Flight; since: number; lift: Float32Array } | null = null;
  /** Resolved builds, with what they were made from. `checked`: the version of the library for which that is still right. */
  private readonly resolved = new WeakMap<BuildDef, { analysis: BuildAnalysis; parts: Parts; checked: number }>();
  private version = 0;
  private areaOf: Scene | null = null;
  private readonly matrix = new THREE.Matrix4();

  constructor(
    readonly world: World,
    private readonly lib: Library,
  ) {}

  /** The bricks of the model, for picking. Worked out when somebody asks for them. */
  get grid(): Grid {
    return this.modelGrid();
  }

  get pieces(): readonly FlatPiece[] {
    return this.modelPieces();
  }

  libraryChanged(): void {
    this.version++;
    this.areaOf = null;
  }

  analyse(build: BuildDef): BuildAnalysis {
    const known = this.resolved.get(build);
    if (known && (known.checked === this.version || areCurrent(known.parts, this.lib))) {
      known.checked = this.version;
      return known.analysis;
    }
    const analysis = analyseBuild(build, this.lib);
    this.resolved.set(build, { analysis, parts: partsOf(build.pieces, this.lib), checked: this.version });
    return analysis;
  }

  private setModel(pieces: () => readonly FlatPiece[], grid: () => Grid): void {
    this.modelPieces = pieces;
    this.modelGrid = grid;
    this.hasModel = true;
  }

  private dropModel(): void {
    this.modelPieces = () => [];
    const grid = new Grid();
    this.modelGrid = () => grid;
    this.hasModel = false;
  }

  clear(): void {
    this.world.pieces.clear();
    this.dropModel();
    this.waiting = [];
    this.analysis = this.frame = this.flight = this.areaOf = null;
  }

  private dropActors(): void {
    for (const name of this.world.pieces.names()) if (name.startsWith(ACTOR)) this.world.pieces.remove(name);
    this.waiting = [];
    this.world.pieces.tidy();
    this.frame = this.areaOf = null;
  }

  brick(def: BrickDef, look?: Look): void {
    this.dropActors();
    this.flight = this.analysis = null;
    const lib: Library = { brick: (id) => (id === def.id ? def : this.lib.brick(id)), build: (id) => this.lib.build(id) };
    const pieces = [flatBrick(def, look)];
    const grid = new Grid([{ path: 'brick', brick: compileBrick(def), pos: [0, 0, 0], rot: 0 }]);
    this.setModel(() => pieces, () => grid);
    this.box = { min: [0, 0, 0], max: [...def.size] };
    this.world.pieces.set(MODEL, pieces, lib);
    this.world.pieces.style(MODEL, () => PLAIN);
    this.light(this.box);
  }

  /** `only` shows a part of the build. */
  build(build: BuildDef, only?: Only): void {
    this.dropActors();
    this.flight = null;
    const analysis = (this.analysis = this.analyse(build));
    const { origin, size } = analysis;
    this.box = build.pieces.length
      ? { min: [...origin], max: [origin[0] + size[0], origin[1] + size[1], origin[2] + size[2]] }
      : { min: [-4, -4, 0], max: [4, 4, 8] };
    if (analysis.count >= LARGE_MODEL) {
      this.setModel(() => analysis.pieces, () => analysis.grid);
      const bricks = compactOf(build, this.lib);
      this.world.pieces.setBulk(MODEL, only ? selectBricks(bricks, choose(bricks, only)) : bricks);
      this.world.pieces.tidy();
    } else {
      const pieces = only ? analysis.pieces.filter((p) => only(p.pos[2], brickOf(this.lib, p.brickId))) : analysis.pieces;
      this.setModel(() => pieces, () => analysis.grid);
      this.world.pieces.set(MODEL, pieces, this.lib, { allStuds: only !== undefined });
      this.world.pieces.style(MODEL, () => PLAIN);
    }
    this.light(this.box);
  }

  /**
   * The build as it is in a step. `now` in seconds starts the new pieces' flight, undefined shows them in place, and then
   * `only` can leave some out.
   */
  step(build: BuildDef, frame: StepFrame, now?: number, only?: Only): void {
    this.dropActors();
    this.analysis = this.analyse(build);
    const { analysis } = this;
    this.setModel(() => analysis.pieces, () => analysis.grid);
    const bricks = compactOf(build, this.lib);
    const { count } = bricks;
    const all = frame.shownSpans.reduce((n, [from, to]) => n + to - from, 0) === count;
    const main = frame.mode === 'main';
    const fresh = inSpans(frame.newSpans, count);
    const styles: readonly Style[] = [{ fade: all && main ? 0 : 1 }, { mark: 'fresh' }];
    if (count >= LARGE_MODEL) {
      this.world.pieces.setBulk(MODEL, bricks);
      this.world.pieces.styleBulk(MODEL, styles, fresh);
      this.world.pieces.tidy();
    } else {
      this.world.pieces.set(MODEL, analysis.pieces, this.lib, { allStuds: !all || now !== undefined || only !== undefined });
      let i = 0;
      this.world.pieces.style(MODEL, () => styles[fresh[i++]]);
    }
    const plan = flight({ length: count }, frame);
    const lift = new Float32Array(count);
    plan.at(now === undefined ? Infinity : 0, lift);
    if (only) {
      const keep = choose(bricks, only);
      for (let i = 0; i < count; i++) if (!keep(i)) lift[i] = -1;
    }
    this.world.pieces.lift(MODEL, lift);
    this.flight = now === undefined ? null : { plan, since: now, lift };
    // The same box for all steps of a build, so that the camera stands still. A child is built where it will be.
    const boxes = (frame.repeat === undefined ? [frame.inside] : frame.newSpans).map((span) => boxOfBricks(bricks, span));
    const box: Box = { min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity] };
    for (const { origin, size } of boxes) {
      for (let a = 0; a < 3; a++) {
        box.min[a] = Math.min(box.min[a], origin[a]);
        box.max[a] = Math.max(box.max[a], origin[a] + size[a]);
      }
    }
    if (count) this.box = box;
    const { origin, size } = analysis;
    this.light(count ? { min: origin, max: [origin[0] + size[0], origin[1] + size[1], origin[2] + size[2]] } : this.box);
  }

  /** Moves the flying pieces. True while there are any. */
  fly(now: number): boolean {
    const { flight: f } = this;
    if (!f) return false;
    const seconds = now - f.since;
    f.plan.at(seconds, f.lift);
    this.world.pieces.lift(MODEL, f.lift);
    if (seconds >= f.plan.seconds) this.flight = null;
    return true;
  }

  /** A scene at a moment. Cheap to call for each frame. */
  scene(scene: Scene, seconds: number): SceneFrame {
    const { pieces } = this.world;
    if (this.hasModel) {
      pieces.remove(MODEL);
      this.dropModel();
      this.analysis = this.flight = null;
    }
    const frame = sceneAt(scene, seconds, this.lib);
    if (this.areaOf !== scene) this.prepareScene(scene, frame);
    this.frame = frame;
    this.load();
    for (const pose of frame.actors) {
      const name = ACTOR + pose.id;
      const { origin } = this.actor(pose);
      pieces.lift(name, pose.lift ?? null);
      pieces.place(name, pose.hidden ? HIDDEN : actorMatrix(pose, origin, this.matrix));
      pieces.shine(name, pose.glow, pose.effect);
    }
    this.world.setSurroundings(scene.backdrop as Surroundings, scene.lights);
    this.world.clock = seconds;
    return frame;
  }

  /** Whether large actors are still missing. They come with the next calls of scene(). */
  get loading(): boolean {
    return this.waiting.length > 0;
  }

  private load(): void {
    const end = performance.now() + LOAD_MS;
    while (this.waiting.length && (this.eager || performance.now() < end)) {
      const { id, build } = this.waiting.shift()!;
      const def = this.lib.build(build!);
      if (def) this.world.pieces.setBulk(ACTOR + id, compactOf(def, this.lib));
      // Not before all are there: the next scene mostly shows the same builds.
      if (!this.waiting.length) this.world.pieces.tidy();
    }
  }

  /** The bricks of an actor, in the coordinates of its build. */
  actor({ build, brick, color, accent }: Pick<Actor, 'build' | 'brick' | 'color' | 'accent'>): BuildAnalysis {
    const def = build === undefined ? undefined : this.lib.build(build);
    if (def) return this.analyse(def);
    const id = brick ?? build ?? '';
    const brickDef = brickOf(this.lib, id);
    let looks = singles.get(brickDef);
    if (!looks) singles.set(brickDef, (looks = new Map()));
    const look = `${color ?? ''} ${accent ?? ''}`;
    let single = looks.get(look);
    if (!single) looks.set(look, (single = { id: 'single', name: '', pieces: [{ id: 'brick', brick: id, pos: [0, 0, 0], color, accent }] }));
    return this.analyse(single);
  }

  /** Where an actor is, as a new matrix. */
  matrixOf(pose: ActorPose): THREE.Matrix4 {
    return actorMatrix(pose, this.actor(pose).origin);
  }

  private prepareScene(scene: Scene, frame: SceneFrame): void {
    this.areaOf = scene;
    const names = new Set(scene.actors.map((a) => ACTOR + a.id));
    for (const name of this.world.pieces.names()) if (!names.has(name)) this.world.pieces.remove(name);
    const box: Box = { min: [Infinity, Infinity, 0], max: [-Infinity, -Infinity, 8] };
    this.waiting = [];
    scene.actors.forEach((actor, i) => {
      const { size } = frame.actors[i];
      const moves = scene.actions.flatMap((a) => (a.actor === actor.id && a.do === 'move' ? [a.to] : []));
      const scales = scene.actions.flatMap((a) => (a.actor === actor.id && a.do === 'scale' ? [a.to] : []));
      const builds = scene.actions.some((a) => a.actor === actor.id && a.do === 'build');
      const def = actor.build === undefined ? undefined : this.lib.build(actor.build);
      if (def && countPieces(def, this.lib) >= LARGE_ACTOR) this.waiting.push(actor);
      else this.world.pieces.set(ACTOR + actor.id, this.actor(actor).pieces, this.lib, { allStuds: builds });
      const reach = (Math.hypot(size[0], size[1]) / 2) * Math.max(actor.scale ?? 1, ...scales);
      for (const at of [actor.at, ...moves]) {
        for (const a of [0, 1]) {
          box.min[a] = Math.min(box.min[a], at[a] - reach);
          box.max[a] = Math.max(box.max[a], at[a] + reach);
        }
        box.max[2] = Math.max(box.max[2], at[2] + size[2] * (actor.scale ?? 1));
      }
    });
    this.box = box.min[0] < Infinity ? box : { min: [-6, -6, 0], max: [6, 6, 12] };
    this.light(this.box);
  }

  /** Where the light on the ground is worked out: around the box. */
  private light({ min, max }: Box): void {
    const size = Math.min(192, Math.max(24, Math.ceil((Math.max(max[0] - min[0], max[1] - min[1]) + 16) / 8) * 8));
    const middle = (a: number) => Math.round((min[a] + max[a]) / 2);
    this.world.setArea(middle(0) - size / 2, -middle(1) - size / 2, size);
  }

  /** The camera that sees the whole box from an angle. */
  fit({ yaw, pitch }: { yaw: number; pitch: number }, margin = 1.06): CameraPose {
    const { camera } = this.world;
    const half = THREE.MathUtils.degToRad(camera.fov / 2);
    const narrow = Math.min(half, Math.atan(Math.tan(half) * camera.aspect));
    return { target: boxCentre(this.box), yaw, pitch, distance: (Math.max(0.8, boxRadius(this.box)) / Math.sin(narrow)) * margin };
  }

  look(pose: CameraPose): void {
    aim(this.world.camera, toScene(cameraEye(pose)), toScene(pose.target));
  }
}

/** Pieces that are held at the pointer. They move with it all the time, so that large ones are made only once. */
export class Ghost {
  private known: { pieces: readonly Piece[]; bricks: CompactBuild } | null = null;
  private readonly matrix = new THREE.Matrix4();

  constructor(
    private readonly set: PieceSet,
    private readonly lib: Library,
  ) {}

  clear(): void {
    if (this.set.names().length) this.set.clear();
    if (!this.known) return;
    this.known = null;
    this.set.tidy();
  }

  show(pieces: readonly Piece[]): void {
    const build: BuildDef = { id: 'ghost', name: '', pieces: [...pieces] };
    if (countPieces(build, this.lib) < LARGE_MODEL) {
      this.known = null;
      this.set.set(MODEL, resolveBuild(build, this.lib).pieces, this.lib, { allStuds: true });
      this.set.place(MODEL, this.matrix.identity());
      return;
    }
    const by = this.known && movedBy(this.known.pieces, pieces);
    if (!by || !areCurrent(this.known!.bricks.parts, this.lib)) this.known = { pieces: build.pieces, bricks: compactBuild(build, this.lib) };
    this.set.setBulk(MODEL, this.known!.bricks);
    this.set.place(MODEL, this.matrix.makeTranslation(...toScene(by ?? [0, 0, 0])));
  }
}

/** How far the same pieces have moved as a whole, or null if they are not the same. */
function movedBy(before: readonly Piece[], now: readonly Piece[]): Vec3 | null {
  if (before.length !== now.length) return null;
  const by = now[0].pos.map((v, a) => v - before[0].pos[a]) as Vec3;
  const same = before.every((p, i) => {
    const { pos, ...rest } = now[i];
    const { pos: was, ...look } = p;
    return pos.every((v, a) => v - was[a] === by[a]) && JSON.stringify(rest) === JSON.stringify(look);
  });
  return same ? by : null;
}

const PLAIN = {};
const HIDDEN = new THREE.Matrix4().makeScale(0, 0, 0);
/** A build of one brick for each brick that is an actor, by its colours. */
const singles = new WeakMap<BrickDef, Map<string, BuildDef>>();

/** The build as it is after a step, for pictures. Steps count from 0. */
export function afterStep(build: BuildDef, step: number, lib: Library): StepFrame | undefined {
  const frames = playbackSteps(build, lib);
  return frames[Math.min(step, frames.length - 1)];
}
