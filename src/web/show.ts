/** Puts bricks, builds, building steps and scenes into a World. Used for the screen, for pictures and for thumbnails. */
import * as THREE from 'three';
import {
  analyseBuild,
  brickOf,
  cameraEye,
  compileBrick,
  Grid,
  playbackSteps,
  sceneAt,
  toScene,
  type Actor,
  type ActorPose,
  type BrickDef,
  type BuildAnalysis,
  type BuildDef,
  type CameraPose,
  type FlatPiece,
  type Library,
  type Look,
  type Scene,
  type SceneFrame,
  type ShotAngle,
  type StepFrame,
  type Vec3,
} from '../engine/index.js';
import type { Surroundings } from './backdrop.js';
import { actorMatrix, flight, pathStart, type Flight } from './placing.js';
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
const boxRadius = ({ min, max }: Box): number => Math.hypot(max[0] - min[0], max[1] - min[1], (max[2] - min[2]) / 2) / 2;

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
    ...(look.glowColor ? { glowColor: look.glowColor } : {}),
    effect: look.effect ?? 'steady', studsHidden: false,
  };
}

/** Box around the bricks, or null if there are none. */
export function boxOf(pieces: readonly FlatPiece[], lib: Library): Box | null {
  if (!pieces.length) return null;
  const box: Box = { min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity] };
  for (const { brickId, pos, rot } of pieces) {
    const { size } = brickOf(lib, brickId);
    for (let a = 0; a < 3; a++) {
      box.min[a] = Math.min(box.min[a], pos[a]);
      box.max[a] = Math.max(box.max[a], pos[a] + size[a < 2 && rot % 2 ? 1 - a : a]);
    }
  }
  return box;
}

export class Show {
  /** The bricks of the model, for picking. */
  grid = new Grid();
  pieces: readonly FlatPiece[] = [];
  /** What the camera should see. */
  box: Box = { min: [-4, -4, 0], max: [4, 4, 8] };
  /** Of the build, where one is shown. */
  analysis: BuildAnalysis | null = null;
  /** Of the scene. */
  frame: SceneFrame | null = null;
  /** New pieces that are still in the air. */
  private flight: { plan: Flight; since: number; lift: Float32Array } | null = null;
  /** Resolved child builds. Emptied when the library changes. */
  private resolved = new WeakMap<BuildDef, BuildAnalysis>();
  private areaOf: Scene | null = null;
  private readonly matrix = new THREE.Matrix4();

  constructor(
    readonly world: World,
    private readonly lib: Library,
  ) {}

  libraryChanged(): void {
    this.resolved = new WeakMap();
    this.areaOf = null;
  }

  analyse(build: BuildDef): BuildAnalysis {
    let found = this.resolved.get(build);
    if (!found) this.resolved.set(build, (found = analyseBuild(build, this.lib)));
    return found;
  }

  clear(): void {
    this.world.pieces.clear();
    this.grid = new Grid();
    this.pieces = [];
    this.analysis = this.frame = this.flight = this.areaOf = null;
  }

  private dropActors(): void {
    for (const name of [...this.world.pieces.names()]) if (name.startsWith(ACTOR)) this.world.pieces.remove(name);
    this.frame = this.areaOf = null;
  }

  brick(def: BrickDef, look?: Look): void {
    this.dropActors();
    this.flight = this.analysis = null;
    const lib: Library = { brick: (id) => (id === def.id ? def : this.lib.brick(id)), build: (id) => this.lib.build(id) };
    this.pieces = [flatBrick(def, look)];
    this.grid = new Grid([{ path: 'brick', brick: compileBrick(def), pos: [0, 0, 0], rot: 0 }]);
    this.box = { min: [0, 0, 0], max: [...def.size] };
    this.world.pieces.set(MODEL, this.pieces, lib);
    this.world.pieces.style(MODEL, () => PLAIN);
    this.light(this.box);
  }

  /** `only` shows a part of the build. */
  build(build: BuildDef, only?: (piece: FlatPiece) => boolean): void {
    this.dropActors();
    this.flight = null;
    this.analysis = this.analyse(build);
    const { pieces, grid, origin, size } = this.analysis;
    this.pieces = only ? pieces.filter(only) : pieces;
    this.grid = grid;
    this.box = pieces.length
      ? { min: [...origin], max: [origin[0] + size[0], origin[1] + size[1], origin[2] + size[2]] }
      : { min: [-4, -4, 0], max: [4, 4, 8] };
    this.world.pieces.set(MODEL, this.pieces, this.lib, { allStuds: only !== undefined });
    this.world.pieces.style(MODEL, () => PLAIN);
    this.light(this.box);
  }

  /**
   * The build as it is in a step. `now` in seconds starts the new pieces' flight, undefined shows them in place, and then
   * `only` can leave some out.
   */
  step(build: BuildDef, frame: StepFrame, now?: number, only?: (piece: FlatPiece) => boolean): void {
    this.dropActors();
    this.analysis = this.analyse(build);
    const { pieces, grid } = this.analysis;
    this.pieces = pieces;
    this.grid = grid;
    const all = frame.shown.length === pieces.length;
    this.world.pieces.set(MODEL, pieces, this.lib, { allStuds: !all || now !== undefined || only !== undefined });
    const fresh = new Set(frame.newPieces);
    const main = frame.mode === 'main';
    this.world.pieces.style(MODEL, ({ path }) => (fresh.has(path) ? { mark: 'fresh' } : { fade: all && main ? 0 : 1 }));
    const plan = flight(pieces, frame);
    const lift = new Float32Array(pieces.length);
    plan.at(now === undefined ? Infinity : 0, lift);
    if (only) pieces.forEach((piece, i) => only(piece) || (lift[i] = -1));
    this.world.pieces.lift(MODEL, lift);
    this.flight = now === undefined ? null : { plan, since: now, lift };
    // The same box for all steps of a build, so that the camera stands still. A child is built where it will be.
    const inside = main ? '' : `${pathStart(frame.newPieces[0] ?? '', frame.path.length - 1)}/`;
    const box = boxOf(frame.repeat === undefined ? pieces.filter((p) => p.path.startsWith(inside)) : pieces.filter((p) => fresh.has(p.path)), this.lib);
    if (box) this.box = box;
    this.light(boxOf(pieces, this.lib) ?? this.box);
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
    if (this.pieces.length) {
      pieces.remove(MODEL);
      this.pieces = [];
      this.grid = new Grid();
      this.analysis = this.flight = null;
    }
    const frame = sceneAt(scene, seconds, this.lib);
    if (this.areaOf !== scene) this.prepareScene(scene);
    this.frame = frame;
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

  private prepareScene(scene: Scene): void {
    this.areaOf = scene;
    const names = new Set(scene.actors.map((a) => ACTOR + a.id));
    for (const name of [...this.world.pieces.names()]) if (!names.has(name)) this.world.pieces.remove(name);
    const box: Box = { min: [Infinity, Infinity, 0], max: [-Infinity, -Infinity, 8] };
    for (const actor of scene.actors) {
      const { pieces, size } = this.actor(actor);
      const moves = scene.actions.flatMap((a) => (a.actor === actor.id && a.do === 'move' ? [a.to] : []));
      const scales = scene.actions.flatMap((a) => (a.actor === actor.id && a.do === 'scale' ? [a.to] : []));
      const builds = scene.actions.some((a) => a.actor === actor.id && a.do === 'build');
      this.world.pieces.set(ACTOR + actor.id, pieces, this.lib, { allStuds: builds });
      const reach = (Math.hypot(size[0], size[1]) / 2) * Math.max(actor.scale ?? 1, ...scales);
      for (const at of [actor.at, ...moves]) {
        for (const a of [0, 1]) {
          box.min[a] = Math.min(box.min[a], at[a] - reach);
          box.max[a] = Math.max(box.max[a], at[a] + reach);
        }
        box.max[2] = Math.max(box.max[2], at[2] + size[2] * (actor.scale ?? 1));
      }
    }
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

const PLAIN = {};
const HIDDEN = new THREE.Matrix4().makeScale(0, 0, 0);
/** A build of one brick for each brick that is an actor, by its colours. */
const singles = new WeakMap<BrickDef, Map<string, BuildDef>>();

/** The build as it is after a step, for pictures. Steps count from 0. */
export function afterStep(build: BuildDef, step: number, lib: Library): StepFrame | undefined {
  const frames = playbackSteps(build, lib);
  return frames[Math.min(step, frames.length - 1)];
}
