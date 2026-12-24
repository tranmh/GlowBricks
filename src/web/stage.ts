/**
 * The 3D view that all four tabs share. There is one stage; the tab that is open owns it.
 *
 * CONTRACT FOR THE TABS
 *
 * Coordinates are always those of the engine (cells, cells, layers), never those of three.js. A `Ray` is
 * in the same coordinates. Definitions must never be changed in place: a new object is a new version.
 *
 * Coming and going
 *   enter():  stage.mount(slot)       the canvas moves into this element and fills it (give it a size in CSS)
 *             stage.reset()           nothing shown, no input, no ghost, no marks, free camera, room 'studio'
 *             stage.input = {...}     see StageInput
 *   leave():  nothing to do; the next tab calls reset()
 *
 * Showing. Each call replaces what was there; only what differs costs time, so call them on every change.
 *   showBrick(def, options?)          one brick at (0, 0, 0). `part` puts a frame and six handles on a part (balls
 *                                     beside it, tied to its faces, so that a press on the part itself is a 'part' hit),
 *                                     `below` looks at the sockets from below, `room` shows the box of the brick
 *   showBuild(build, options?)        a build, live while it is edited; `layer` shows only the layers up to it
 *   showStep(build, frame, options?)  a StepFrame of playbackSteps(). It does all the highlighting: new pieces fly in and
 *                                     shine, earlier ones are dimmed (not in the last step, where the whole build is
 *                                     to be seen), later ones are hidden. mark() and hide() do nothing here
 *   showScene(scene, seconds)         one moment of a scene, to edit it. The camera stays free
 *   playScene(scene, clock, onFrame?) asks clock() for the seconds before each frame and moves the camera as
 *                                     the scene says, until something else is shown
 *   showNothing()
 *   fit(angle?)                       brings everything into view, keeping the angle or going to the given one.
 *                                     showBrick/Build/Step do it when something else than before is shown
 *   setRoom({ backdrop, lights, grid })  for bricks and builds; scenes bring their own backdrop and lights
 *   libraryChanged()                  is called by main.ts; the tab then shows its things again
 *
 * Marks (own piece ids of the build, or actor ids of the scene; stay until the next mark())
 *   mark({ selected, loose, hover })  selected: blue with a frame, loose: orange stripes, hover: a light rim
 *   problems(build)                   { loose, overlapping, warnings } of a build, to mark and to list. Costs nothing
 *                                     for the build that is shown. Ask again after 'doc' and 'library'
 *   outline({ from, to } | null)      a free frame around cells, both corners included, as in the op fill and in a
 *                                     selection by box. Stays until null, or until something else is shown
 *   hide(ids)                         e.g. the pieces that are being dragged, while the ghost shows them
 *
 * The ghost: transparent bricks, red where they do not fit
 *   aim(ray, pieces, options?)        where pieces land that are held at the pointer: next to or on top of what
 *                                     it points at, and down until they rest. For something new pass one piece
 *                                     { id: 'new', brick: 'block-2x4', pos: [0, 0, 0], rot, color, ... }
 *                                     `without`: ids that are being moved and are therefore not in the way
 *   ghost(pieces | null, fits?)       shows them. Usually: const spot = stage.aim(...); stage.ghost(spot?.pieces, spot?.fits)
 *
 * Pointer. `stage.input` gets a StageHit: what was hit (piece, part, actor, handle, ground or nothing) and the ray.
 *   down(hit)   return a Drag to take the gesture, or nothing to leave it to the camera. A second finger
 *               cancels the drag, and both fingers move the camera
 *   tap(hit)    pressed and released without moving, if down() did not take it
 *   hover(hit)  the mouse moves with no button pressed
 *   hitAt(clientX, clientY, touch?), rayAt(...)  for drags that start in a palette outside of the canvas (null = not over it)
 * Helpers for drags:
 *   onPlane(ray, z)                   the point on a horizontal plane, for actors and for dragging on the ground
 *   alongAxis(ray, through, axis)     how far along an axis, e.g. to lift something with a handle
 *   handleSteps(handle, start, now)   lattice steps that a handle was pulled outwards (negative: inwards)
 *
 * Camera
 *   camera        the pose now, as in a Scene (target, yaw, pitch, distance). Set it to go there at once
 *   flyTo(pose)   goes there smoothly
 *   Fingers: one turns, two move and zoom. Mouse: drag turns, right drag moves, wheel zooms. Keys, when
 *   the canvas has the focus: arrows turn, + and - zoom, Home fits.
 *
 * On top of the picture (speech bubbles, labels)
 *   onFrame = () => {...}             after each frame in which something moved; reset() clears it
 *   project(point)                    pixels from the top left corner of the canvas, or null if behind the camera
 *   actorTop(id)                      the same for the point just above an actor, null if hidden
 *
 * Pictures
 *   picture(request, width?, height?) ImageData for a ShotRequest, drawn off screen (used for `shot` and thumbnails)
 *   shot(request)                     PNG of 1024 x 768, a 2 x 2 sheet unless the request has an angle
 */
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import {
  cameraEye,
  compileBrick,
  fromScene,
  Grid,
  ownId,
  raycast,
  toScene,
  type BrickDef,
  type BuildDef,
  type CameraPose,
  type Look,
  type Piece,
  type Scene,
  type SceneFrame,
  type ShotAngle,
  type ShotRequest,
  type StepFrame,
  type Vec3,
} from '../engine/index.js';
import type { Surroundings } from './backdrop.js';
import { STUD_WIDTH } from './geometry.js';
import { alongAxis, handleSpots, landing, onPlane, partGrid, placedOf, problemsOf, type Problems, type Ray, type Spot, type SpotOptions } from './placing.js';
import { Renderer, setDepth, World } from './renderer.js';
import { ACTOR, ANGLES, boxOf, MODEL, Show, type Box } from './show.js';
import { Studio, type Shelf } from './studio.js';
import type { Mark } from './pieces.js';

export type { Problems, Ray, Spot } from './placing.js';
export type { Surroundings } from './backdrop.js';

export interface Handle {
  axis: 0 | 1 | 2;
  /** Which end of the axis: 0 the low one, 1 the high one. */
  side: 0 | 1;
}

export interface StageHit {
  kind: 'piece' | 'part' | 'actor' | 'handle' | 'ground' | 'none';
  /** The own piece of the build, the part or the actor. */
  id: string | null;
  /** FlatPiece path, for pieces of child builds. */
  path: string | null;
  handle: Handle | null;
  /** The cell that was hit (for parts: the lattice step), and for the ground the one on it. */
  cell: Vec3 | null;
  /** Outward direction of the face that was hit. */
  face: Vec3 | null;
  /** The exact point, always in cells and layers. */
  point: Vec3 | null;
  ray: Ray;
}

export interface Drag {
  move(ray: Ray, event: PointerEvent): void;
  /** `cancelled`: put everything back. */
  end(ray: Ray, event: PointerEvent, cancelled: boolean): void;
}

export interface StageInput {
  down?(hit: StageHit, event: PointerEvent): Drag | null | undefined | void;
  tap?(hit: StageHit, event: PointerEvent): void;
  hover?(hit: StageHit | null, event: PointerEvent): void;
}

export interface Marks {
  selected?: Iterable<string>;
  loose?: Iterable<string>;
  hover?: string | null;
}

export interface Room {
  backdrop?: Surroundings;
  /** 0-1. */
  lights?: number;
  /** The cells on the ground. */
  grid?: boolean;
}

export interface BrickOptions {
  look?: Look;
  /** Id of the part with the frame and the handles. */
  part?: string | null;
  below?: boolean;
  /** Shows the space that the brick may take. */
  room?: boolean;
}

/** A press that moves less than this, in pixels, is a tap. */
const TAP_PIXELS = 7;
const TAP_MS = 600;
/** Radius of the ball of a handle. A press counts for it only inside of the ball. */
const KNOB_PIXELS = 13;
/** For fingers a ball is larger than it looks. */
const TOUCH_PIXELS = 22;
/** From the middle of a ball to the part that it belongs to. More than the ones above, so that it never covers the part. */
const HANDLE_PIXELS = 26;
const FLIGHT_SECONDS = 0.45;
/** Width to height of the narrowest picture that shows a scene as its camera is set. */
const SCENE_ASPECT = 1.2;
const AXIS_COLORS = [0xff5d6c, 0x4ee07f, 0x58a6ff] as const;
const DEFAULT_ANGLE = { yaw: 32, pitch: 26 };

export class Stage {
  /** What the pointer does; null = it only moves the camera. */
  input: StageInput | null = null;
  onFrame: (() => void) | null = null;
  readonly canvas: HTMLCanvasElement;
  private readonly world = new World();
  private readonly show: Show;
  private readonly renderer: Renderer;
  private readonly controls: OrbitControls;
  private readonly studio: Studio;
  private readonly holder = document.createElement('div');
  private readonly tools = new Tools();

  private room: Required<Room> = { backdrop: 'studio', lights: 0.8, grid: false };
  /** What is shown, to notice when it is something else than before. */
  private subject = '';
  private marks: { selected: Set<string>; loose: Set<string>; hover: string | null } = { selected: new Set(), loose: new Set(), hover: null };
  private hidden: ReadonlySet<string> = new Set();
  private brick: BrickDef | null = null;
  private brickOptions: BrickOptions = {};
  private parts: Grid | null = null;
  private playing: { scene: Scene; clock: () => number; onFrame?: (frame: SceneFrame) => void } | null = null;
  private flying: { from: CameraPose; to: CameraPose; seconds: number } | null = null;
  /** The moment that showScene() shows. */
  private still: { scene: Scene; seconds: number } | null = null;
  private fitted = 0;
  private reduced: { grid: Grid; from: Grid; key: string } | null = null;
  private press: { x: number; y: number; time: number; hit: StageHit } | null = null;
  private drag: { drag: Drag; pointer: number } | null = null;
  /** The last event of the finger that drags, to hand it over to the camera. */
  private finger: PointerEvent | null = null;
  private pointers = 0;

  /** Throws if WebGL is not available. */
  constructor(private readonly shelf: Shelf) {
    this.holder.className = 'stage-canvas';
    this.renderer = new Renderer(this.holder, this.world);
    this.show = new Show(this.world, shelf.lib);
    this.studio = new Studio(this.renderer, shelf);
    this.world.overlay.add(this.tools.group);
    this.canvas = this.renderer.canvas;
    this.canvas.tabIndex = 0;
    this.canvas.setAttribute('role', 'application');
    this.canvas.setAttribute('aria-label', '3D view. Arrow keys turn it, plus and minus zoom, Home shows everything.');

    // Before OrbitControls gets to see the event.
    this.holder.addEventListener('pointerdown', (e) => this.pointerDown(e), true);
    this.holder.addEventListener('pointermove', (e) => this.pointerMove(e));
    this.holder.addEventListener('pointerleave', (e) => this.pointers === 0 && this.input?.hover?.(null, e));
    for (const type of ['pointerup', 'pointercancel'] as const) window.addEventListener(type, (e) => this.pointerUp(e));

    this.controls = new OrbitControls(this.world.camera, this.canvas);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.12;
    this.controls.zoomToCursor = true;
    this.controls.addEventListener('start', () => (this.flying = null));
    this.canvas.addEventListener('keydown', (e) => this.key(e));
    this.renderer.onFrame = (dt) => this.frame(dt);
    this.renderer.onResize = () => this.resized();
    this.reset();
  }

  // -------------------------------------------------------------------------------------------
  // Coming and going
  // -------------------------------------------------------------------------------------------

  mount(slot: HTMLElement): void {
    if (this.holder.parentElement !== slot) slot.append(this.holder);
    this.renderer.resize();
  }

  reset(): void {
    if (this.drag) this.finishDrag(new PointerEvent('pointercancel'), true);
    this.input = null;
    this.onFrame = null;
    this.press = null;
    this.marks = { selected: new Set(), loose: new Set(), hover: null };
    this.hidden = new Set();
    this.outline(null);
    this.room = { backdrop: 'studio', lights: 0.8, grid: false };
    this.showNothing();
  }

  /** Parts of a large scene are still being made. */
  get loading(): boolean {
    return this.show.loading;
  }

  libraryChanged(): void {
    this.show.libraryChanged();
    this.reduced = null;
    this.renderer.invalidate();
  }

  // -------------------------------------------------------------------------------------------
  // Showing
  // -------------------------------------------------------------------------------------------

  setRoom(room: Room): void {
    Object.assign(this.room, room);
    if (!this.show.frame) this.applyRoom();
    this.world.grid = this.room.grid;
    this.renderer.invalidate();
  }

  private applyRoom(): void {
    this.world.setSurroundings(this.room.backdrop, this.room.lights);
    this.world.grid = this.room.grid;
    this.world.clock = 0;
  }

  /** Before something is shown; `subject` tells whether it is the same thing as before. */
  private begin(subject: string, scene = false): boolean {
    const other = this.subject !== subject;
    this.subject = subject;
    this.playing = null;
    this.still = null;
    this.brick = null;
    this.parts = null;
    this.controls.enabled = true;
    this.controls.maxPolarAngle = Math.PI * 0.497;
    this.world.groundVisible = true;
    this.tools.clear();
    if (other) {
      this.ghost(null);
      this.outline(null);
    }
    if (!scene) this.applyRoom();
    this.renderer.invalidate();
    return other;
  }

  showNothing(): void {
    this.begin('');
    this.show.clear();
    this.show.box = { min: [-5, -5, 0], max: [5, 5, 10] };
    this.fit(DEFAULT_ANGLE, false);
  }

  showBrick(def: BrickDef, options: BrickOptions = {}): void {
    const wasBelow = this.brickOptions.below ?? false;
    const other = this.begin(`brick ${def.id}`);
    this.show.brick(def, options.look);
    this.brick = def;
    this.brickOptions = options;
    this.parts = partGrid(def);
    const { below = false, room = false, part } = options;
    if (room) this.tools.box([0, 0, 0], def.size, 0x6f78b8);
    const chosen = def.parts.find((p) => p.id === part);
    if (chosen) this.tools.handles(chosen.pos, chosen.size);
    this.world.groundVisible = !below;
    if (below) {
      this.controls.maxPolarAngle = Math.PI;
      this.tools.sockets(compileBrick(def).sockets);
    }
    if (other || below !== wasBelow) this.fit(below ? { yaw: 28, pitch: -35 } : DEFAULT_ANGLE, !other);
  }

  showBuild(build: BuildDef, { layer }: { layer?: number } = {}): void {
    const other = this.begin(`build ${build.id}`);
    this.show.build(build, layer === undefined ? undefined : ({ pos }) => pos[2] <= layer);
    this.restyle();
    if (other) this.fit(DEFAULT_ANGLE, false);
  }

  /** `fly` lets the new pieces come down; default true. */
  showStep(build: BuildDef, frame: StepFrame, { fly = true }: { fly?: boolean } = {}): void {
    const inside = frame.mode === 'main' ? '' : `${frame.path.join('/')} ${frame.repeat ?? 0}`;
    const kept = this.subject;
    const other = this.begin(`steps ${build.id} ${inside}`);
    this.show.step(build, frame, fly ? performance.now() / 1000 : undefined);
    // Steps before: the camera goes on to what is built now.
    if (other) this.fit(kept.startsWith(`steps ${build.id} `) ? undefined : DEFAULT_ANGLE, kept.startsWith('steps '));
  }

  showScene(scene: Scene, seconds: number): SceneFrame {
    const other = this.begin('scene', true);
    const frame = this.show.scene(scene, seconds);
    this.still = { scene, seconds };
    this.world.grid = this.room.grid;
    this.restyle();
    if (other) this.camera = frame.camera;
    return frame;
  }

  playScene(scene: Scene, clock: () => number, onFrame?: (frame: SceneFrame) => void): void {
    this.begin('scene', true);
    this.world.grid = false;
    this.marks = { selected: new Set(), loose: new Set(), hover: null };
    this.playing = { scene, clock, ...(onFrame ? { onFrame } : {}) };
    this.controls.enabled = false;
    this.flying = null;
  }

  // -------------------------------------------------------------------------------------------
  // Marks and the ghost
  // -------------------------------------------------------------------------------------------

  mark({ selected = [], loose = [], hover = null }: Marks): void {
    this.marks = { selected: new Set(selected), loose: new Set(loose), hover };
    this.restyle();
  }

  hide(ids: Iterable<string>): void {
    this.hidden = new Set(ids);
    this.restyle();
  }

  problems(build: BuildDef): Problems {
    return problemsOf(this.show.analyse(build));
  }

  outline(box: { from: Vec3; to: Vec3 } | null): void {
    this.tools.outline(
      box && {
        min: box.from.map((v, a) => Math.min(v, box.to[a])) as Vec3,
        max: box.from.map((v, a) => Math.max(v, box.to[a]) + 1) as Vec3,
      },
    );
    this.renderer.invalidate();
  }

  private restyle(): void {
    const { selected, loose, hover } = this.marks;
    const markOf = (id: string): Mark => (selected.has(id) ? 'selected' : loose.has(id) ? 'loose' : hover === id ? 'hover' : 'none');
    const { pieces } = this.world;
    this.tools.clearBoxes();
    if (this.show.frame) {
      for (const { id, at, size, scale, hidden } of this.show.frame.actors) {
        const mark = markOf(id);
        pieces.styleUnit(ACTOR + id, { mark });
        if (mark !== 'selected') continue;
        const reach = (Math.max(size[0], size[1]) / 2) * (hidden ? 1 : scale) + 0.4;
        this.tools.circle(at, reach);
      }
    } else if (this.show.analysis && !this.subject.startsWith('steps')) {
      pieces.styleOwn(MODEL, (id) => ({ mark: markOf(id), hidden: this.hidden.has(id) }));
      if (selected.size) {
        const boxes = new Map<string, Box>();
        for (const piece of this.show.pieces) {
          const id = ownId(piece.path);
          if (!selected.has(id) || this.hidden.has(id)) continue;
          const box = boxOf([piece], this.shelf.lib)!;
          const known = boxes.get(id);
          if (!known) boxes.set(id, box);
          else {
            for (let a = 0; a < 3; a++) {
              known.min[a] = Math.min(known.min[a], box.min[a]);
              known.max[a] = Math.max(known.max[a], box.max[a]);
            }
          }
        }
        this.tools.boxes(boxes.values());
      }
    }
    this.renderer.invalidate();
  }

  /** The bricks that are there for the pointer, without some pieces. */
  private gridWithout(ids: readonly string[]): Grid {
    const from = this.show.grid;
    if (!ids.length) return from;
    const key = ids.join(' ');
    if (this.reduced?.from !== from || this.reduced.key !== key) {
      const gone = new Set(ids);
      const rest = (this.show.analysis?.pieces ?? []).filter((p) => !gone.has(ownId(p.path)));
      this.reduced = { from, key, grid: new Grid(placedOf(rest, this.shelf.lib)) };
    }
    return this.reduced.grid;
  }

  aim(ray: Ray, pieces: readonly Piece[], { without = [], ...options }: SpotOptions & { without?: Iterable<string> } = {}): Spot | null {
    return landing(this.gridWithout([...without]), pieces, this.shelf.lib, ray, options);
  }

  ghost(pieces: readonly Piece[] | null | undefined, fits = true): void {
    const { ghost } = this.world;
    if (pieces?.length) {
      const { pieces: flat } = this.show.analyse({ id: 'ghost', name: '', pieces: [...pieces] });
      ghost.set(MODEL, flat, this.shelf.lib, { allStuds: true });
    } else ghost.clear();
    this.world.ghostFits = fits;
    this.renderer.invalidate();
  }

  // -------------------------------------------------------------------------------------------
  // Pointer
  // -------------------------------------------------------------------------------------------

  rayAt(clientX: number, clientY: number): Ray | null {
    const box = this.canvas.getBoundingClientRect();
    const x = ((clientX - box.left) / box.width) * 2 - 1;
    const y = 1 - ((clientY - box.top) / box.height) * 2;
    if (!(Math.abs(x) <= 1 && Math.abs(y) <= 1)) return null;
    return this.rayThrough(x, y);
  }

  private rayThrough(x: number, y: number): Ray {
    const { camera } = this.world;
    camera.updateMatrixWorld();
    const to = new THREE.Vector3(x, y, 0.5).unproject(camera).sub(camera.position).normalize();
    return { origin: fromScene(camera.position.toArray()), dir: fromScene(to.toArray()) };
  }

  hitAt(clientX: number, clientY: number, touch = false): StageHit | null {
    const ray = this.rayAt(clientX, clientY);
    if (!ray) return null;
    const none = { id: null, path: null, handle: null, cell: null, face: null, point: null, ray } as const;
    const handle = this.handleAt(clientX, clientY, touch);
    if (handle) return { ...none, kind: 'handle', id: this.brickOptions.part ?? null, handle };

    const pointAt = (distance: number): Vec3 => ray.origin.map((v, a) => v + ray.dir[a] * distance) as Vec3;
    if (this.show.frame) return this.hitActor(ray, none, pointAt);
    if (this.parts) {
      // The cells of this grid are lattice steps: two in each cell.
      const hit = raycast(this.parts, [ray.origin[0] * 2, ray.origin[1] * 2, ray.origin[2]], [ray.dir[0] * 2, ray.dir[1] * 2, ray.dir[2]]);
      if (!hit) return { ...none, kind: 'none' };
      const { path: id, cell, face, distance } = hit;
      return { ...none, kind: id === null ? 'ground' : 'part', id, cell, face, point: pointAt(distance) };
    }
    const hit = raycast(this.gridWithout([...this.hidden]), ray.origin, ray.dir);
    if (!hit) return { ...none, kind: 'none' };
    const { path, cell, face, distance } = hit;
    return { ...none, kind: path === null ? 'ground' : 'piece', id: path === null ? null : ownId(path), path, cell, face, point: pointAt(distance) };
  }

  private hitActor(ray: Ray, none: Omit<StageHit, 'kind'>, pointAt: (distance: number) => Vec3): StageHit {
    let best: { id: string; path: string | null; distance: number } | null = null;
    const origin = new THREE.Vector3(...toScene(ray.origin));
    const dir = new THREE.Vector3(...toScene(ray.dir));
    for (const pose of this.show.frame!.actors) {
      if (pose.hidden) continue;
      const inverse = this.show.matrixOf(pose).invert();
      const from = fromScene(origin.clone().applyMatrix4(inverse).toArray());
      const to = fromScene(origin.clone().add(dir).applyMatrix4(inverse).toArray());
      const towards: Vec3 = [to[0] - from[0], to[1] - from[1], to[2] - from[2]];
      const { origin: corner } = this.show.actor(pose);
      // The grid of a large actor takes a while, so that it is made only for one that is pointed at.
      if (!meetsBox(from, towards, corner, pose.size)) continue;
      const hit = raycast(this.show.actor(pose).grid, from, towards);
      if (hit && hit.path !== null && (!best || hit.distance < best.distance)) best = { id: pose.id, path: hit.path, distance: hit.distance };
    }
    if (best) return { ...none, kind: 'actor', id: best.id, path: best.path, point: pointAt(best.distance) };
    const ground = onPlane(ray, 0);
    if (!ground) return { ...none, kind: 'none' };
    return { ...none, kind: 'ground', cell: [Math.floor(ground[0]), Math.floor(ground[1]), 0], face: [0, 0, 1], point: ground };
  }

  private handleAt(clientX: number, clientY: number, touch: boolean): Handle | null {
    this.placeHandles();
    const box = this.canvas.getBoundingClientRect();
    let best: Handle | null = null;
    let nearest = touch ? TOUCH_PIXELS : KNOB_PIXELS;
    for (const { handle, at, shown } of this.tools.handlePlaces) {
      const p = shown && this.project(at);
      if (!p) continue;
      const d = Math.hypot(p.x - (clientX - box.left), p.y - (clientY - box.top));
      if (d < nearest) {
        nearest = d;
        best = handle;
      }
    }
    return best;
  }

  /** Puts the balls where they belong for the camera as it is now. */
  private placeHandles(): boolean {
    return this.tools.placeHandles(this.world.camera, this.canvas.clientHeight, (p) => this.project(p));
  }

  onPlane(ray: Ray, z: number): Vec3 | null {
    return onPlane(ray, z);
  }

  alongAxis(ray: Ray, through: Vec3, axis: 0 | 1 | 2): number {
    return alongAxis(ray, through, axis);
  }

  handleSteps({ axis, side }: Handle, start: Ray, now: Ray): number {
    const place = this.tools.handlePlaces.find((h) => h.handle.axis === axis && h.handle.side === side);
    if (!place) return 0;
    const moved = alongAxis(now, place.at, axis) - alongAxis(start, place.at, axis);
    return Math.round(moved * (axis === 2 ? 1 : 2) * (side ? 1 : -1)) || 0;
  }

  private pointerDown(event: PointerEvent): void {
    // The first finger, handed over to the camera below.
    if (!event.isTrusted && event === this.finger) return;
    this.pointers++;
    if (this.playing) return;
    if (this.drag) {
      // A second finger means that the camera is meant: the drag never happened, and both fingers go to the camera.
      if (event.pointerType !== 'touch' || !this.finger || event.pointerId === this.drag.pointer) return;
      const { pointerId, pointerType, clientX, clientY } = this.finger;
      this.finishDrag(this.finger, true);
      this.finger = new PointerEvent('pointerdown', { pointerId, pointerType, clientX, clientY, isPrimary: true, bubbles: true, buttons: 1 });
      this.canvas.dispatchEvent(this.finger);
      this.finger = null;
      return;
    }
    // A second finger means that the camera is meant.
    if (this.pointers > 1) this.press = null;
    if (this.pointers > 1 || event.button !== 0 || !this.input) return;
    const hit = this.hitAt(event.clientX, event.clientY, event.pointerType === 'touch');
    if (!hit) return;
    const drag = this.input.down?.(hit, event);
    if (drag) {
      this.controls.enabled = false;
      this.drag = { drag, pointer: event.pointerId };
      this.finger = event.pointerType === 'touch' ? event : null;
      this.holder.setPointerCapture(event.pointerId);
      event.preventDefault();
      this.canvas.focus({ preventScroll: true });
      return;
    }
    this.press = { x: event.clientX, y: event.clientY, time: event.timeStamp, hit };
  }

  private pointerMove(event: PointerEvent): void {
    if (this.drag) {
      if (event.pointerId !== this.drag.pointer) return;
      if (this.finger) this.finger = event;
      this.drag.drag.move(this.rayOf(event), event);
      return;
    }
    if (this.pointers === 0 && event.pointerType !== 'touch' && !this.playing) {
      this.input?.hover?.(this.hitAt(event.clientX, event.clientY), event);
    }
  }

  private pointerUp(event: PointerEvent): void {
    this.pointers = Math.max(0, this.pointers - 1);
    if (this.drag?.pointer === event.pointerId) return this.finishDrag(event, event.type === 'pointercancel');
    const { press } = this;
    this.press = null;
    if (!press || event.type === 'pointercancel') return;
    if (Math.hypot(event.clientX - press.x, event.clientY - press.y) > TAP_PIXELS || event.timeStamp - press.time > TAP_MS) return;
    this.input?.tap?.(press.hit, event);
  }

  private finishDrag(event: PointerEvent, cancelled: boolean): void {
    const { drag } = this.drag!;
    this.drag = null;
    this.controls.enabled = !this.playing;
    drag.end(this.rayOf(event), event, cancelled);
  }

  /** Also outside of the canvas, while something is being dragged. */
  private rayOf({ clientX, clientY }: PointerEvent): Ray {
    const box = this.canvas.getBoundingClientRect();
    return this.rayThrough(((clientX - box.left) / (box.width || 1)) * 2 - 1, 1 - ((clientY - box.top) / (box.height || 1)) * 2);
  }

  // -------------------------------------------------------------------------------------------
  // Camera
  // -------------------------------------------------------------------------------------------

  get camera(): CameraPose {
    const { camera } = this.world;
    if (this.playing && this.show.frame) return this.show.frame.camera;
    const v = camera.position.clone().sub(this.controls.target);
    const distance = v.length() || 1;
    const deg = THREE.MathUtils.radToDeg;
    return {
      target: fromScene(this.controls.target.toArray()),
      yaw: deg(Math.atan2(v.x, v.z)),
      pitch: deg(Math.asin(THREE.MathUtils.clamp(v.y / distance, -1, 1))),
      distance,
    };
  }

  set camera(pose: CameraPose) {
    this.flying = null;
    this.goTo(pose);
  }

  private goTo(pose: CameraPose): void {
    // OrbitControls cannot look straight down with a fixed "up".
    const pitch = THREE.MathUtils.clamp(pose.pitch, -89.5, 89.5);
    this.controls.target.set(...toScene(pose.target));
    this.world.camera.up.set(0, 1, 0);
    this.world.camera.position.set(...toScene(cameraEye({ ...pose, pitch })));
    this.world.camera.lookAt(this.controls.target);
    setDepth(this.world.camera, pose.distance);
    this.renderer.invalidate();
  }

  flyTo(pose: CameraPose): void {
    const from = this.camera;
    // The short way around.
    const yaw = from.yaw + ((((pose.yaw - from.yaw) % 360) + 540) % 360) - 180;
    this.flying = { from, to: { ...pose, yaw }, seconds: 0 };
    this.renderer.invalidate();
  }

  fit(angle?: Exclude<ShotAngle, 'camera'> | { yaw: number; pitch: number }, smooth = true): void {
    const pose = this.show.fit(typeof angle === 'string' ? ANGLES[angle] : (angle ?? this.camera));
    this.fitted = pose.distance;
    this.controls.minDistance = Math.min(2, pose.distance * 0.3);
    this.controls.maxDistance = pose.distance * 6 + 40;
    if (smooth) this.flyTo(pose);
    else this.camera = pose;
  }

  /** Keeps things as large as before, relative to the shorter side. */
  private resized(): void {
    if (!this.controls || this.playing || this.subject === 'scene' || !this.fitted) return;
    const { distance } = this.show.fit({ yaw: 0, pitch: 0 });
    if (Math.abs(distance - this.fitted) < 1e-6) return;
    const pose = this.camera;
    this.goTo({ ...pose, distance: (pose.distance * distance) / this.fitted });
    this.fitted = distance;
  }

  private key(event: KeyboardEvent): void {
    if (event.ctrlKey || event.metaKey || event.altKey || this.playing) return;
    const pose = this.camera;
    switch (event.key) {
      case 'ArrowLeft':
        pose.yaw -= 15;
        break;
      case 'ArrowRight':
        pose.yaw += 15;
        break;
      case 'ArrowUp':
        pose.pitch = Math.min(89, pose.pitch + 10);
        break;
      case 'ArrowDown':
        pose.pitch = Math.max(this.brickOptions.below && this.brick ? -89 : 1, pose.pitch - 10);
        break;
      case '+':
      case '=':
        pose.distance = Math.max(this.controls.minDistance, pose.distance / 1.2);
        break;
      case '-':
        pose.distance = Math.min(this.controls.maxDistance, pose.distance * 1.2);
        break;
      case 'Home':
        this.fit();
        event.preventDefault();
        return;
      default:
        return;
    }
    // A tab that has claimed the key for something else has stopped the event before.
    event.preventDefault();
    this.flyTo(pose);
  }

  // -------------------------------------------------------------------------------------------
  // Frames
  // -------------------------------------------------------------------------------------------

  private frame(dt: number): boolean {
    let changed = false;
    if (this.playing) {
      const frame = this.show.scene(this.playing.scene, this.playing.clock());
      // Scenes are made for a wide picture. On a phone held upright the camera steps back, so that nobody is cut off.
      const { distance } = frame.camera;
      this.goTo({ ...frame.camera, distance: distance * Math.max(1, SCENE_ASPECT / this.world.camera.aspect) });
      this.playing.onFrame?.(frame);
      changed = true;
    } else if (this.flying) {
      const { from, to } = this.flying;
      const seconds = (this.flying.seconds += dt);
      const k = Math.min(1, seconds / FLIGHT_SECONDS);
      const e = 1 - (1 - k) ** 3;
      const mix = (a: number, b: number) => a + (b - a) * e;
      this.goTo({
        target: [mix(from.target[0], to.target[0]), mix(from.target[1], to.target[1]), mix(from.target[2], to.target[2])],
        yaw: mix(from.yaw, to.yaw),
        pitch: mix(from.pitch, to.pitch),
        distance: mix(from.distance, to.distance),
      });
      if (k >= 1) this.flying = null;
      changed = true;
    } else if (this.controls.enabled && this.controls.update(dt)) {
      setDepth(this.world.camera, this.controls.getDistance());
      changed = true;
    }
    if (!this.playing && this.show.loading && this.still) {
      this.show.scene(this.still.scene, this.still.seconds);
      this.restyle();
      changed = true;
    }
    if (this.show.fly(performance.now() / 1000)) changed = true;
    if (this.placeHandles()) changed = true;
    if (changed) this.onFrame?.();
    return changed || this.world.pieces.animated || this.world.ghost.animated;
  }

  project(point: Vec3): { x: number; y: number } | null {
    const { camera } = this.world;
    camera.updateMatrixWorld();
    const p = this.projected.set(...toScene(point)).applyMatrix4(camera.matrixWorldInverse);
    if (p.z > -camera.near) return null;
    p.applyMatrix4(camera.projectionMatrix);
    return { x: ((p.x + 1) / 2) * this.canvas.clientWidth, y: ((1 - p.y) / 2) * this.canvas.clientHeight };
  }
  private readonly projected = new THREE.Vector3();

  actorTop(id: string): { x: number; y: number } | null {
    const pose = this.show.frame?.actors.find((a) => a.id === id);
    if (!pose || pose.hidden) return null;
    return this.project([pose.at[0], pose.at[1], pose.at[2] + pose.size[2] * pose.scale + 0.8]);
  }

  // -------------------------------------------------------------------------------------------
  // Pictures
  // -------------------------------------------------------------------------------------------

  picture(request: ShotRequest, width = 512, height = 384): ImageData | null {
    return this.studio.picture(request, width, height);
  }

  shot(request: ShotRequest): Promise<Blob> {
    return this.studio.shot(request);
  }

  /** A brick that is not in the library, such as one that is being made. */
  brickPicture(def: BrickDef, width: number, height: number, look?: Look): ImageData {
    return this.studio.brick(def, width, height, look);
  }
}

// ---------------------------------------------------------------------------------------------
// Things that are not bricks
// ---------------------------------------------------------------------------------------------

/** Frames, handles, rings and socket marks. */
class Tools {
  readonly group = new THREE.Group();
  handlePlaces: { handle: Handle; at: Vec3; shown: boolean }[] = [];
  private readonly boxMaterial = new THREE.LineBasicMaterial({ color: new THREE.Color(0.35, 0.8, 1), depthTest: false, transparent: true, opacity: 0.95 });
  private readonly ringMaterial = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.25, 0.75, 1), side: THREE.DoubleSide, transparent: true, depthWrite: false });
  private readonly socketMaterial = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.1, 0.85, 0.75), side: THREE.DoubleSide });
  private readonly handleMaterials = AXIS_COLORS.map((color) => new THREE.MeshBasicMaterial({ color, depthTest: false, transparent: true }));
  private readonly knob = new THREE.SphereGeometry(1, 20, 14);
  private readonly selection = new THREE.Group();
  private readonly fixed = new THREE.Group();
  private readonly knobs = new THREE.Group();
  /** Not cleared with the others: it belongs to a drag, during which the build may change. */
  private readonly free = new THREE.Group();
  /** The box that has the handles, and the lines from its faces to them. */
  private held: { min: Vec3; max: Vec3; ties: THREE.LineSegments } | null = null;
  /** The camera and the height of the picture that the handles have been placed for. */
  private readonly placedFor = { view: new THREE.Matrix4(), lens: new THREE.Matrix4(), height: 0 };

  constructor() {
    this.group.add(this.selection, this.fixed, this.knobs, this.free);
  }

  clear(): void {
    this.handlePlaces = [];
    this.held = null;
    empty(this.selection);
    empty(this.fixed);
    // The knobs share their geometry.
    this.knobs.clear();
  }

  clearBoxes(): void {
    empty(this.selection);
  }

  boxes(boxes: Iterable<Box>): void {
    const points: number[] = [];
    for (const { min, max } of boxes) edges(points, min, max, 0.03);
    this.selection.add(this.lines(points, this.boxMaterial));
  }

  outline(box: Box | null): void {
    empty(this.free);
    if (!box) return;
    const points: number[] = [];
    edges(points, box.min, box.max, 0.03);
    this.free.add(this.lines(points, this.boxMaterial));
  }

  box(min: Vec3, size: Vec3, color: number): void {
    const points: number[] = [];
    edges(points, min, [min[0] + size[0], min[1] + size[1], min[2] + size[2]], 0.01);
    this.fixed.add(this.lines(points, new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.55 })));
  }

  private lines(points: number[], material: THREE.Material): THREE.LineSegments {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
    const lines = new THREE.LineSegments(geometry, material);
    lines.renderOrder = 8;
    lines.frustumCulled = false;
    return lines;
  }

  /** The frame and the six handles of a part; position and size in lattice steps. */
  handles(pos: Vec3, size: Vec3): void {
    const min: Vec3 = [pos[0] / 2, pos[1] / 2, pos[2]];
    const max: Vec3 = [min[0] + size[0] / 2, min[1] + size[1] / 2, min[2] + size[2]];
    const points: number[] = [];
    edges(points, min, max, 0.02);
    this.fixed.add(this.lines(points, this.boxMaterial));
    const ties = this.lines(new Array<number>(6 * 6).fill(0), this.boxMaterial);
    this.fixed.add(ties);
    for (let i = 0; i < 6; i++) {
      const knob = new THREE.Mesh(this.knob, this.handleMaterials[i >> 1]);
      knob.renderOrder = 9;
      this.knobs.add(knob);
    }
    this.held = { min, max, ties };
    this.placedFor.height = 0;
  }

  /** From everywhere the balls have the same size on the screen, and are beside the part. True if something has moved. */
  placeHandles(camera: THREE.PerspectiveCamera, height: number, project: (p: Vec3) => { x: number; y: number } | null): boolean {
    if (!this.held || !height) return false;
    const { placedFor } = this;
    camera.updateMatrixWorld();
    if (placedFor.height === height && placedFor.view.equals(camera.matrixWorld) && placedFor.lens.equals(camera.projectionMatrix)) return false;
    placedFor.height = height;
    placedFor.view.copy(camera.matrixWorld);
    placedFor.lens.copy(camera.projectionMatrix);

    const { min, max, ties } = this.held;
    const line = ties.geometry.getAttribute('position') as THREE.BufferAttribute;
    const pixel = (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))) / height;
    const spots = handleSpots(min, max, project, HANDLE_PIXELS);
    this.handlePlaces = spots.map(({ axis, side, at, shown }) => ({ handle: { axis, side }, at, shown }));
    spots.forEach(({ foot, at, shown }, i) => {
      const knob = this.knobs.children[i];
      knob.position.set(...toScene(at));
      knob.visible = shown;
      const depth = -knob.position.clone().applyMatrix4(camera.matrixWorldInverse).z;
      knob.scale.setScalar(Math.max(0, depth) * pixel * KNOB_PIXELS);
      line.setXYZ(i * 2, ...toScene(shown ? foot : at));
      line.setXYZ(i * 2 + 1, ...toScene(at));
    });
    line.needsUpdate = true;
    return true;
  }

  /** Under an actor. */
  circle(at: Vec3, radius: number): void {
    const ring = new THREE.Mesh(new THREE.RingGeometry(radius, radius + 0.14 + radius * 0.03, 48).rotateX(-Math.PI / 2), this.ringMaterial);
    ring.position.set(...toScene([at[0], at[1], Math.max(0, at[2]) + 0.04]));
    ring.renderOrder = 3;
    this.selection.add(ring);
  }

  sockets(sockets: readonly Vec3[]): void {
    const shape = new THREE.RingGeometry(STUD_WIDTH * 0.36, STUD_WIDTH * 0.577, 6).rotateX(-Math.PI / 2);
    const mesh = new THREE.InstancedMesh(shape, this.socketMaterial, Math.max(1, sockets.length));
    mesh.count = sockets.length;
    const m = new THREE.Matrix4();
    sockets.forEach(([x, y, z], i) => {
      const [px, py, pz] = toScene([x + 0.5, y + 0.5, z]);
      mesh.setMatrixAt(i, m.makeTranslation(px, py - 0.012, pz));
    });
    mesh.frustumCulled = false;
    this.fixed.add(mesh);
  }
}

/** Whether a ray meets a box, in any coordinates. */
function meetsBox(origin: Vec3, dir: Vec3, min: Vec3, size: Vec3): boolean {
  let [near, far] = [0, Infinity];
  for (let a = 0; a < 3; a++) {
    if (dir[a] === 0) {
      if (origin[a] < min[a] || origin[a] > min[a] + size[a]) return false;
      continue;
    }
    const [t, u] = [(min[a] - origin[a]) / dir[a], (min[a] + size[a] - origin[a]) / dir[a]];
    near = Math.max(near, Math.min(t, u));
    far = Math.min(far, Math.max(t, u));
  }
  return near <= far;
}

function empty(group: THREE.Group): void {
  for (const child of group.children) {
    (child as THREE.Mesh).geometry.dispose();
    if (child instanceof THREE.InstancedMesh) child.dispose();
  }
  group.clear();
}

/** The twelve edges of a box in build coordinates, a little outside of it. */
function edges(out: number[], min: Vec3, max: Vec3, by: number): void {
  const [x0, y0, z0] = toScene([min[0] - by, max[1] + by, min[2] - by]);
  const [x1, y1, z1] = toScene([max[0] + by, min[1] - by, max[2] + by]);
  for (const y of [y0, y1]) out.push(x0, y, z0, x1, y, z0, x0, y, z1, x1, y, z1, x0, y, z0, x0, y, z1, x1, y, z0, x1, y, z1);
  for (const x of [x0, x1]) out.push(x, y0, z0, x, y1, z0, x, y0, z1, x, y1, z1);
}
