/**
 * Draws many bricks at once: one InstancedMesh per brick and stud detail, one shared material. Colour
 * slots, glow and effects are worked out in the shader, so that a model that only glows costs nothing here.
 *
 * The bricks come in units: a build, a single brick or an actor of a story. A unit moves as a whole.
 */
import * as THREE from 'three';
import { brickOf, type CompactBuild, EFFECTS, LAYER_HEIGHT, ownId, type BrickDef, type Color, type Effect, type FlatPiece, type Library, type Vec3 } from '../engine/index.js';
import { Bulk, idleBulks, type BulkUnit } from './bulk.js';
import { brickGeometry, toLinear, type StudDetail } from './geometry.js';

/** How a brick is marked, on top of its own look. The numbers are used in the shader. */
export const MARKS = { none: 0, selected: 1, loose: 2, fresh: 3, hover: 4 } as const;
export type Mark = keyof typeof MARKS;

/** Shared by all brick materials; set from the world that is drawn. */
export const uniforms = {
  uTime: { value: 0 },
  /** 1: effects are at their brightest. */
  uLit: { value: 0 },
  uLights: { value: 1 },
  /** The ghost only: 1 where it fits, 0 where not. */
  uFits: { value: 1 },
};

const VERTEX_HEAD = /* glsl */ `
  attribute vec4 aPart;
  attribute vec2 aLight;
  attribute vec3 iColor;
  attribute vec3 iAccent;
  attribute vec4 iGlow;
  attribute vec4 iFx;
  uniform float uTime;
  uniform float uLit;
  uniform float uLights;
  varying vec3 vTint;
  varying vec4 vGlow;
  varying vec2 vMark;
  varying vec3 vAt;
  float hash1(float n) { return fract(sin(n * 127.1) * 43758.5453); }
  vec3 hue(float h) { return clamp(abs(mod(h * 6.0 + vec3(0.0, 4.0, 2.0), 6.0) - 3.0) - 1.0, 0.0, 1.0); }
  float effect(float kind, float phase) {
    // steady, pulse, blink, flicker, rainbow: the order of EFFECTS.
    if (kind < 0.5 || uLit > 0.5) return 1.0;
    if (kind < 1.5) return 0.6 + 0.4 * sin(uTime * 2.6 + phase * 6.2832);
    if (kind < 2.5) return mix(0.06, 1.0, smoothstep(0.42, 0.5, abs(fract(uTime * 0.7 + phase) - 0.5) * 2.0));
    if (kind < 3.5) {
      float t = uTime * 9.0 + phase * 100.0;
      float k = fract(t);
      return 0.55 + 0.45 * mix(hash1(floor(t)), hash1(floor(t) + 1.0), k * k * (3.0 - 2.0 * k));
    }
    return 1.0;
  }`;

const VERTEX_BODY = /* glsl */ `
  #include <begin_vertex>
  vTint = aPart.w < 0.5 ? iColor : aPart.w < 1.5 ? iAccent : aPart.rgb;
  float level = max(aLight.x, iGlow.a);
  vec3 lamp = iGlow.r < 0.0 ? vTint : iGlow.rgb;
  if (iFx.x > 3.5) lamp = hue(uTime * 0.12 + iFx.y);
  // A dark colour still has to shine.
  lamp /= max(0.3, max(lamp.r, max(lamp.g, lamp.b)));
  // Bright light looks paler than paint, which is made up for here.
  lamp = max(mix(vec3(dot(lamp, vec3(0.3, 0.55, 0.15))), lamp, 1.16), 0.0);
  // The ring of a stud is the brightest part of a glowing brick, and a lighter tint of any other.
  vTint = mix(vTint, vec3(1.0), 0.3 * aLight.y * (1.0 - level));
  vGlow = vec4(lamp * (1.0 + 0.45 * aLight.y), level * effect(iFx.x, iFx.y));
  // By the setting and not by what the effect makes of it, or a blinking brick would look the same when it is off.
  vTint *= 1.0 - 0.75 * level;
  vMark = iFx.zw;
  vAt = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).xyz;`;

/**
 * For the bricks of a Bulk, which bring their looks and places packed into few bytes. They are unpacked before anything
 * else, into variables with the names that the attributes have otherwise.
 */
const BULK_HEAD = VERTEX_HEAD.replace(/attribute vec\d i\w+;/g, '') + /* glsl */ `
  attribute vec4 iPlace;
  attribute vec4 iPaint;
  attribute vec4 iSecond;
  attribute vec4 iLamp;
  /** Glow and effect (or -1), mark and fade of the whole unit. */
  uniform vec4 uUnit;
  vec3 iColor;
  vec3 iAccent;
  vec4 iGlow;
  vec4 iFx;
  float there;
  vec2 quarter;
  // Very close to the exact curve, whose powers would take a large part of the time for millions of bricks.
  vec3 linearRgb(vec3 c) { return c * (c * (c * 0.305306011 + 0.682171111) + 0.012522878); }
  vec3 turned(vec3 v) { return vec3(quarter.x * v.x + quarter.y * v.z, v.y, quarter.x * v.z - quarter.y * v.x); }
  #ifdef BULK_OWN
    attribute vec4 iStyle;
    attribute float iLift;
  #endif`;
const BULK_NORMAL = /* glsl */ `
  #include <beginnormal_vertex>
  iColor = linearRgb(iPaint.rgb);
  iAccent = linearRgb(iSecond.rgb);
  float code = floor(iLamp.a * 255.0 + 0.5);
  iGlow = vec4(code > 7.5 ? linearRgb(iLamp.rgb) : vec3(-1.0), max(iPaint.a, uUnit.x));
  iFx = vec4(uUnit.y < 0.0 ? mod(code, 8.0) : uUnit.y, iSecond.a, uUnit.w, uUnit.z);
  quarter = iPlace.w < 0.5 ? vec2(1.0, 0.0) : iPlace.w < 1.5 ? vec2(0.0, 1.0) : iPlace.w < 2.5 ? vec2(-1.0, 0.0) : vec2(0.0, -1.0);
  there = 1.0;
  float up = 0.0;
  #ifdef BULK_OWN
    iFx.zw = max(iFx.zw, vec2(iStyle.y, floor(iStyle.x * 255.0 + 0.5)));
    there = iStyle.z > 0.5 || iLift < 0.0 ? 0.0 : 1.0;
    up = iLift;
  #endif
  objectNormal = turned(objectNormal);`;
const BULK_BODY = VERTEX_BODY.replace('#include <begin_vertex>', `#include <begin_vertex>
  transformed = (turned(transformed) + vec3(iPlace.x * 0.5, (iPlace.y + up) * ${LAYER_HEIGHT.toFixed(2)}, iPlace.z * 0.5)) * there;`)
  .replace('instanceMatrix * ', '');

const FRAGMENT_HEAD = /* glsl */ `
  uniform float uLights;
  uniform float uFits;
  varying vec3 vTint;
  varying vec4 vGlow;
  varying vec2 vMark;
  varying vec3 vAt;`;

const FRAGMENT_OUT = /* glsl */ `
  float facing = saturate(dot(normal, normalize(vViewPosition)));
  float rim = pow(1.0 - facing, 2.0);
  // Below what blooms, so that only light shines.
  vec3 plain = min(totalDiffuse + totalSpecular, vec3(0.86));
  // The edges are a little darker, which keeps the shape visible.
  vec3 shine = vGlow.rgb * vGlow.a * mix(1.0, 0.6, uLights) * (0.55 + 0.45 * facing) * 1.45;
  vec3 outgoingLight = plain + shine;
  // Dimmed: grey and dark, but the colour can still be told.
  float grey = dot(outgoingLight, vec3(0.3, 0.6, 0.1));
  outgoingLight = mix(outgoingLight, mix(vec3(grey), outgoingLight, 0.4) * 0.35 + 0.015, vMark.x);
  if (vMark.y > 3.5) outgoingLight += vec3(0.35, 0.4, 0.5) * (0.12 + 0.6 * rim);
  else if (vMark.y > 2.5) outgoingLight += vec3(0.6, 0.6, 0.45) * (0.02 + 0.6 * rim);
  else if (vMark.y > 1.5) {
    float stripe = smoothstep(0.35, 0.42, abs(fract((vAt.x + vAt.y + vAt.z) * 1.6) - 0.5) * 2.0);
    outgoingLight = mix(vec3(1.0, 0.16, 0.02), outgoingLight, stripe * 0.75 + 0.1);
  } else if (vMark.y > 0.5) outgoingLight = mix(outgoingLight, vec3(0.25, 0.8, 1.0), 0.14 + 0.6 * rim);
  #ifdef GHOST
    outgoingLight = uFits > 0.5 ? outgoingLight + vec3(0.02, 0.05, 0.08) + rim * 0.4 : mix(outgoingLight, vec3(1.0, 0.03, 0.03), 0.8) + rim * vec3(0.6, 0.0, 0.0);
  #endif`;

export interface BulkLook {
  /** With looks and places for single bricks. */
  own: boolean;
  unit: { value: THREE.Vector4 };
}

export function brickMaterial(ghost = false, bulk?: BulkLook): THREE.MeshStandardMaterial {
  const material = new THREE.MeshStandardMaterial({
    roughness: 0.42,
    metalness: 0,
    ...(ghost ? { transparent: true, opacity: 0.62, defines: { STANDARD: '', GHOST: '' } } : {}),
  });
  if (bulk) material.defines = { ...material.defines, STANDARD: '', BULK: '', ...(bulk.own ? { BULK_OWN: '' } : {}) };
  // The function below looks the same for both kinds, which is what programs are shared by.
  material.customProgramCacheKey = () => (bulk ? 'bulk' : 'single');
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms, bulk ? { uUnit: bulk.unit } : {});
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\n${bulk ? BULK_HEAD : VERTEX_HEAD}`)
      .replace('#include <begin_vertex>', bulk ? BULK_BODY : VERTEX_BODY);
    if (bulk) shader.vertexShader = shader.vertexShader.replace('#include <beginnormal_vertex>', BULK_NORMAL);
    const swap = (from: string, to: string) => {
      if (!shader.fragmentShader.includes(from)) throw new Error(`The shader of this three.js version has no "${from}"`);
      shader.fragmentShader = shader.fragmentShader.replace(from, to);
    };
    swap('#include <common>', `#include <common>\n${FRAGMENT_HEAD}`);
    swap('#include <color_fragment>', 'diffuseColor.rgb = vTint;');
    swap('vec3 outgoingLight = totalDiffuse + totalSpecular + totalEmissiveRadiance;', FRAGMENT_OUT);
  };
  return material;
}

// ---------------------------------------------------------------------------------------------
// Pools
// ---------------------------------------------------------------------------------------------

/** One brick on the screen. */
interface Slot {
  pool: Pool;
  index: number;
  unit: Unit;
  /** Place in the list of the unit. */
  order: number;
  piece: FlatPiece;
  def: BrickDef;
  fade: number;
  mark: number;
  hidden: boolean;
  /** Light that it gives, linear rgb, and the middle of its underside in the scene. */
  light: Vec3;
  at: Vec3;
}

interface Unit {
  slots: Slot[];
  byPath: Map<string, Slot>;
  /** null = where the build says. */
  matrix: THREE.Matrix4 | null;
  /** Layers above its place for each brick, -1 = not there. */
  lift: Float32Array | null;
  glow: number;
  effect: Effect | undefined;
  /** Shows covered studs, too, because the brick on top may not be there. */
  allStuds: boolean;
}

/** All instances of one brick with one stud detail. */
class Pool {
  readonly slots: Slot[] = [];
  mesh!: THREE.InstancedMesh;
  private capacity = 0;
  private placed!: THREE.InstancedBufferAttribute;
  private looks!: THREE.InstancedBufferAttribute[];
  /** Instances that have changed since the last flush, for matrices and looks. */
  private readonly from = [Infinity, Infinity];
  private readonly to = [-1, -1];

  constructor(
    readonly def: BrickDef,
    readonly detail: StudDetail,
    private readonly material: THREE.Material,
    private readonly group: THREE.Group,
  ) {
    this.grow(8);
  }

  private grow(capacity: number): void {
    const old = this.mesh as THREE.InstancedMesh | undefined;
    const geometry = brickGeometry(this.def, this.detail);
    const names = ['iColor', 'iAccent', 'iGlow', 'iFx'];
    const looks = names.map((name, i) => {
      const size = i < 2 ? 3 : 4;
      const attribute = new THREE.InstancedBufferAttribute(new Float32Array(capacity * size), size);
      if (old) attribute.array.set(this.looks[i].array);
      attribute.setUsage(THREE.DynamicDrawUsage);
      geometry.setAttribute(name, attribute);
      return attribute;
    });
    const mesh = new THREE.InstancedMesh(geometry, this.material, capacity);
    if (old) mesh.instanceMatrix.array.set(old.instanceMatrix.array);
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    mesh.frustumCulled = false;
    mesh.count = this.slots.length;
    this.mesh = mesh;
    this.looks = looks;
    this.placed = mesh.instanceMatrix;
    this.capacity = capacity;
    this.group.add(mesh);
    if (old) this.free(old);
  }

  private free(mesh: THREE.InstancedMesh): void {
    this.group.remove(mesh);
    mesh.geometry.dispose();
    mesh.dispose();
  }

  add(slot: Slot): void {
    if (this.slots.length === this.capacity) this.grow(this.capacity * 2);
    slot.pool = this;
    slot.index = this.slots.push(slot) - 1;
    this.mesh.count = this.slots.length;
  }

  /** The last instance takes the free place. */
  remove(slot: Slot): void {
    const last = this.slots.pop()!;
    this.mesh.count = this.slots.length;
    if (last === slot) return;
    this.slots[slot.index] = last;
    this.placed.array.copyWithin(slot.index * 16, last.index * 16, last.index * 16 + 16);
    for (const look of this.looks) {
      const n = look.itemSize;
      look.array.copyWithin(slot.index * n, last.index * n, last.index * n + n);
    }
    last.index = slot.index;
    this.touch(0, slot.index);
    this.touch(1, slot.index);
  }

  matrixAt(slot: Slot, matrix: THREE.Matrix4): void {
    matrix.toArray(this.placed.array, slot.index * 16);
    this.touch(0, slot.index);
  }

  look(slot: Slot): void {
    const { piece, unit, index } = slot;
    const [color, accent, glow, fx] = this.looks;
    const level = Math.max(piece.glow, unit.glow);
    color.array.set(linearOf(piece.color), index * 3);
    accent.array.set(linearOf(piece.accent), index * 3);
    glow.array.set(piece.glowColor === undefined ? OWN_COLOR : linearOf(piece.glowColor), index * 4);
    glow.array[index * 4 + 3] = level;
    fx.array[index * 4] = EFFECTS.indexOf(unit.effect ?? piece.effect);
    fx.array[index * 4 + 1] = phaseOf(piece.path);
    fx.array[index * 4 + 2] = slot.fade;
    fx.array[index * 4 + 3] = slot.mark;
    this.touch(1, index);
  }

  private touch(what: 0 | 1, index: number): void {
    this.from[what] = Math.min(this.from[what], index);
    this.to[what] = Math.max(this.to[what], index);
  }

  /** Sends only the range that has changed to the GPU. */
  flush(): void {
    if (this.to[0] >= 0) send(this.placed, this.from[0], this.to[0]);
    if (this.to[1] >= 0) for (const look of this.looks) send(look, this.from[1], this.to[1]);
    this.from.fill(Infinity);
    this.to.fill(-1);
  }

  dispose(): void {
    this.free(this.mesh);
  }
}

function send(attribute: THREE.InstancedBufferAttribute, from: number, to: number): void {
  attribute.addUpdateRange(from * attribute.itemSize, (to - from + 1) * attribute.itemSize);
  attribute.needsUpdate = true;
}

const OWN_COLOR: Vec3 = [-1, -1, -1];
const linears = new Map<Color, Vec3>();
export function linearOf(color: Color): Vec3 {
  let rgb = linears.get(color);
  if (!rgb) {
    if (linears.size > 4096) linears.clear();
    linears.set(color, (rgb = toLinear(color)));
  }
  return rgb;
}

/** 0-1 from the id, so that the same piece is in step on all pages. */
export function phaseOf(id: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < id.length; i++) hash = Math.imul(hash ^ id.charCodeAt(i), 0x01000193);
  return (hash >>> 0) / 2 ** 32;
}

/** Adds up the light of all parts of a brick: linear rgb times the cells of its footprint. */
export function lightOf({ parts, size }: BrickDef, piece: Pick<FlatPiece, 'color' | 'accent' | 'glow' | 'glowColor'>, extra: number, out: Vec3): void {
  out[0] = out[1] = out[2] = 0;
  let volume = 0;
  for (const part of parts) {
    const share = part.size[0] * part.size[1] * part.size[2];
    volume += share;
    const glow = Math.max(part.glow ?? 0, piece.glow, extra);
    if (glow <= 0) continue;
    const slot = part.color === 'main' ? piece.color : part.color === 'accent' ? piece.accent : part.color;
    const rgb = linearOf(piece.glowColor ?? slot);
    for (let c = 0; c < 3; c++) out[c] += rgb[c] * glow * share;
  }
  const scale = volume ? (size[0] * size[1]) / volume : 0;
  for (let c = 0; c < 3; c++) out[c] *= scale;
}

// ---------------------------------------------------------------------------------------------
// The set
// ---------------------------------------------------------------------------------------------

/** From this many bricks on, the studs are plain prisms. */
const PLAIN_STUDS = 1500;

/** Corners of all studs and bevels that may be drawn at once for the units that are near, and for a slow GPU. */
const NEAR_VERTICES = 3_000_000;
const NEAR_VERTICES_PLAIN = 500_000;
/** From this size on, in pixels for a cell, the studs of a large unit are drawn. */
const NEAR_PIXELS = 8;
/** So many bricks of large units are drawn one by one; what is further away is merged. */
const FAR_BRICKS = 1_000_000;
const FAR_BRICKS_PLAIN = 600_000;
/** From this size on, in pixels for a cell, one would see that bricks are merged. */
const MERGE_PIXELS = 14;

export interface Style {
  mark?: Mark;
  fade?: number;
  hidden?: boolean;
}

export interface UnitOptions {
  /** Draws studs that are covered in the finished build, because not all of it is shown. */
  allStuds?: boolean;
}

export class PieceSet {
  readonly group = new THREE.Group();
  private readonly pools = new Map<BrickDef, Partial<Record<StudDetail, Pool>>>();
  private readonly units = new Map<string, Unit>();
  /** The units that are too large to handle each brick. */
  private readonly bulks = new Map<string, BulkUnit>();
  private moving: boolean | undefined;
  private count = 0;
  /** Lower quality: plain studs whatever the number of bricks. */
  private plain = false;
  private low = false;
  /** Set when bricks, places or glow have changed, for the light on the ground. */
  lightChanged = true;

  constructor(
    private readonly material: THREE.Material,
    private readonly ghost = false,
  ) {}

  get size(): number {
    return this.count;
  }

  /** Whether anything glows with an effect that changes over time. */
  get animated(): boolean {
    return (this.moving ??= this.hasEffects());
  }

  private hasEffects(): boolean {
    for (const bulk of this.bulks.values()) if (bulk.animated) return true;
    for (const unit of this.units.values()) {
      for (const { piece, def } of unit.slots) {
        if ((unit.effect ?? piece.effect) === 'steady') continue;
        if (piece.glow > 0 || unit.glow > 0 || def.parts.some((p) => p.glow)) return true;
      }
    }
    return false;
  }

  /** Shows a unit, or changes it: only what differs is touched. The unit keeps its place. */
  set(name: string, pieces: readonly FlatPiece[], lib: Library, { allStuds = false }: UnitOptions = {}): void {
    this.dropBulk(name);
    this.moving = undefined;
    let unit = this.units.get(name);
    if (!unit) {
      unit = { slots: [], byPath: new Map(), matrix: null, lift: null, glow: 0, effect: undefined, allStuds };
      this.units.set(name, unit);
    }
    unit.allStuds = allStuds;
    const lifted = unit.lift !== null;
    unit.lift = null;
    this.count += pieces.length - unit.slots.length;
    this.checkDetail(unit);

    const before = unit.byPath;
    unit.byPath = new Map();
    unit.slots = pieces.map((piece, order) => {
      const def = brickOf(lib, piece.brickId);
      const known = before.get(piece.path);
      if (known) before.delete(piece.path);
      const detail = this.detail(unit, piece);
      let slot: Slot;
      if (known && known.pool.def === def && known.pool.detail === detail) {
        slot = known;
        const moved = lifted || known.hidden || piece.rot !== known.piece.rot || piece.pos.some((v, a) => v !== known.piece.pos[a]);
        const other = !sameLook(piece, known.piece);
        slot.piece = piece;
        slot.order = order;
        slot.hidden = false;
        if (moved) this.write(slot);
        if (other) this.paint(slot);
      } else {
        slot = {
          pool: this.pool(def, detail), index: 0, unit, order, piece, def,
          fade: known?.fade ?? 0, mark: known?.mark ?? 0, hidden: false, light: [0, 0, 0], at: [0, 0, 0],
        };
        if (known) known.pool.remove(known);
        slot.pool.add(slot);
        this.write(slot);
        this.paint(slot);
      }
      unit.byPath.set(piece.path, slot);
      return slot;
    });
    for (const gone of before.values()) gone.pool.remove(gone);
    this.dropEmpty();
    this.lightChanged = true;
  }

  /** Shows a large build as a unit. Its bricks can only be marked by their own pieces, see styleOwn(). */
  setBulk(name: string, build: CompactBuild): void {
    const known = this.bulks.get(name);
    if (known?.build === build) return known.reset();
    this.remove(name);
    const bulk = Bulk.unit(build, this.ghost);
    this.bulks.set(name, bulk);
    this.group.add(bulk.group);
    this.moving = undefined;
    this.lightChanged = true;
  }

  private dropBulk(name: string): void {
    const bulk = this.bulks.get(name);
    if (!bulk) return;
    this.group.remove(bulk.group);
    bulk.release();
    this.bulks.delete(name);
    this.moving = undefined;
    this.lightChanged = true;
  }

  /** Frees what is kept of units that are no longer shown. */
  tidy(): void {
    idleBulks.tidy();
  }

  remove(name: string): void {
    this.dropBulk(name);
    this.moving = undefined;
    const unit = this.units.get(name);
    if (!unit) return;
    for (const slot of unit.slots) slot.pool.remove(slot);
    this.count -= unit.slots.length;
    this.units.delete(name);
    this.dropEmpty();
    this.checkDetail();
    this.lightChanged = true;
  }

  clear(): void {
    for (const name of [...this.names()]) this.remove(name);
  }

  names(): string[] {
    return [...this.units.keys(), ...this.bulks.keys()];
  }

  /** Moves, turns and scales a whole unit, in scene coordinates. */
  place(name: string, matrix: THREE.Matrix4): void {
    if (this.bulks.get(name)?.place(matrix)) this.lightChanged = true;
    const unit = this.units.get(name);
    if (!unit) return;
    if (unit.matrix?.equals(matrix)) return;
    unit.matrix ??= new THREE.Matrix4();
    unit.matrix.copy(matrix);
    for (const slot of unit.slots) this.write(slot);
    this.lightChanged = true;
  }

  /** How many layers each brick is above its place, in the order given to set(); -1 hides it, null ends it. */
  lift(name: string, lift: Float32Array | null): void {
    if (this.bulks.get(name)?.lift(lift)) this.lightChanged = true;
    const unit = this.units.get(name);
    if (!unit || (!lift && !unit.lift)) return;
    unit.lift = lift;
    for (const slot of unit.slots) this.write(slot);
    this.lightChanged = true;
  }

  /** Glow and effect of a whole unit, on top of those of its bricks. */
  shine(name: string, glow = 0, effect?: Effect): void {
    if (this.bulks.get(name)?.shine(glow, effect)) {
      this.lightChanged = true;
      this.moving = undefined;
    }
    const unit = this.units.get(name);
    if (!unit || (unit.glow === glow && unit.effect === effect)) return;
    unit.glow = glow;
    unit.effect = effect;
    this.moving = undefined;
    for (const slot of unit.slots) this.paint(slot);
    this.lightChanged = true;
  }

  /** Marks and dims bricks. `fade` 1 is fully dimmed. */
  style(name: string, style: (piece: FlatPiece) => Style): void {
    for (const slot of this.units.get(name)?.slots ?? []) {
      const { mark = 'none', fade = 0, hidden = false } = style(slot.piece);
      if (slot.mark !== MARKS[mark] || slot.fade !== fade) {
        slot.mark = MARKS[mark];
        slot.fade = fade;
        slot.pool.look(slot);
      }
      if (slot.hidden !== hidden) {
        slot.hidden = hidden;
        this.write(slot);
        this.lightChanged = true;
      }
    }
  }

  /** The same for all bricks of an own piece of the build. */
  styleOwn(name: string, style: (own: string) => Style): void {
    const bulk = this.bulks.get(name);
    if (!bulk) return this.style(name, ({ path }) => style(ownId(path)));
    if (bulk.styleOwn(style)) this.lightChanged = true;
  }

  /** For a large unit: `chosen` has for each brick the place of its style in `styles`. */
  styleBulk(name: string, styles: readonly Style[], chosen: ArrayLike<number>): void {
    if (this.bulks.get(name)?.styleBricks(styles, chosen)) this.lightChanged = true;
  }

  /** The same for a whole unit. */
  styleUnit(name: string, style: Style): void {
    this.bulks.get(name)?.styleUnit(style);
    this.style(name, () => style);
  }

  /**
   * Draws the parts of the large units that are near with their studs, and those far away with merged bricks if there are
   * too many. `height` is that of the picture in pixels, `exact` merges nothing.
   */
  chooseDetail(camera: THREE.PerspectiveCamera, height: number, exact = false): void {
    if (!this.bulks.size) return;
    const pixels = height / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)));
    camera.updateMatrixWorld();
    view.setFromProjectionMatrix(viewMatrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    const tiles = [...this.bulks.values()].flatMap((bulk) => bulk.look(camera.position, pixels, view)).sort((a, b) => b.pixels - a.pixels);
    let corners = this.plain ? NEAR_VERTICES_PLAIN : NEAR_VERTICES;
    const far: typeof tiles = [];
    let bricks = this.plain ? FAR_BRICKS_PLAIN : FAR_BRICKS;
    let total = 0;
    for (const seen of tiles) {
      const { unit, tile, pixels: size } = seen;
      const { vertices, count } = unit.tile(tile);
      // One that has them keeps them a little longer, so that they do not flicker.
      if (size > NEAR_PIXELS * (unit.detailOf(tile) === 'near' ? 0.85 : 1) && vertices <= corners) {
        corners -= vertices;
        bricks -= count;
        unit.setDetail(tile, 'near');
      } else {
        far.push(seen);
        total += count;
      }
    }
    if (exact || total <= bricks) {
      for (const { unit, tile } of far) unit.setDetail(tile, 'far');
      return;
    }
    // All are merged, and as many as possible of the nearest ones are not.
    for (const { unit, tile } of far) bricks -= unit.mergedCount(tile);
    for (const { unit, tile, pixels: size } of far) {
      const more = unit.tile(tile).count - unit.mergedCount(tile);
      const single = more <= 0 || size > MERGE_PIXELS || more * (unit.detailOf(tile) === 'merged' ? 1.15 : 1) <= bricks;
      if (single) bricks -= more;
      unit.setDetail(tile, single ? 'far' : 'merged');
    }
  }

  setPlainStuds(plain: boolean): void {
    this.plain = plain;
    this.checkDetail();
  }

  /** Before drawing. */
  flush(): void {
    for (const details of this.pools.values()) for (const pool of Object.values(details)) pool.flush();
  }

  /** Every brick that can be seen, for the light on the ground. */
  forEachSlot(visit: (at: Vec3, light: Vec3, width: number, depth: number, height: number) => void): void {
    for (const bulk of this.bulks.values()) bulk.forEachLight(visit);
    for (const unit of this.units.values()) {
      const scale = unit.matrix ? unit.matrix.getMaxScaleOnAxis() : 1;
      for (const { hidden, order, piece, def, light, at } of unit.slots) {
        if (hidden || (unit.lift && unit.lift[order] < 0)) continue;
        const odd = piece.rot % 2;
        visit(at, light, def.size[odd] * scale, def.size[1 - odd] * scale, def.size[2] * LAYER_HEIGHT * scale);
      }
    }
  }

  dispose(): void {
    this.clear();
  }

  // -------------------------------------------------------------------------------------------

  private detail(unit: Unit, piece: FlatPiece): StudDetail {
    return piece.studsHidden && !unit.allStuds ? 'none' : this.low ? 'low' : 'full';
  }

  /** Changes the studs of everything but `skip` when the number of bricks asks for it. */
  private checkDetail(skip?: Unit): void {
    const low = this.plain || this.count > PLAIN_STUDS;
    if (low === this.low) return;
    this.low = low;
    for (const unit of this.units.values()) {
      if (unit === skip) continue;
      for (const slot of unit.slots) {
        const detail = this.detail(unit, slot.piece);
        if (detail === slot.pool.detail) continue;
        slot.pool.remove(slot);
        this.pool(slot.def, detail).add(slot);
        this.write(slot);
        this.paint(slot);
      }
    }
    this.dropEmpty();
  }

  private pool(def: BrickDef, detail: StudDetail): Pool {
    let details = this.pools.get(def);
    if (!details) this.pools.set(def, (details = {}));
    return (details[detail] ??= new Pool(def, detail, this.material, this.group));
  }

  private dropEmpty(): void {
    this.pools.forEach((details, def) => {
      for (const detail of Object.keys(details) as StudDetail[]) {
        if (details[detail]!.slots.length) continue;
        details[detail]!.dispose();
        delete details[detail];
      }
      if (!Object.keys(details).length) this.pools.delete(def);
    });
  }

  private paint(slot: Slot): void {
    slot.pool.look(slot);
    lightOf(slot.def, slot.piece, slot.unit.glow, slot.light);
  }

  /** Works out where the brick is and tells the pool. Allocates nothing. */
  private write(slot: Slot): void {
    const { piece, def, unit } = slot;
    const lift = unit.lift ? unit.lift[slot.order] : 0;
    if (slot.hidden || lift < 0) {
      slot.pool.matrixAt(slot, NOWHERE);
      return;
    }
    const odd = piece.rot % 2;
    const [c, s] = [COS[piece.rot], SIN[piece.rot]];
    const x = piece.pos[0] + def.size[odd] / 2;
    const y = (piece.pos[2] + lift) * LAYER_HEIGHT;
    const z = -(piece.pos[1] + def.size[1 - odd] / 2);
    scratch.set(c, 0, s, x, 0, 1, 0, y, -s, 0, c, z, 0, 0, 0, 1);
    if (unit.matrix) scratch.premultiply(unit.matrix);
    slot.at[0] = scratch.elements[12];
    slot.at[1] = scratch.elements[13];
    slot.at[2] = scratch.elements[14];
    slot.pool.matrixAt(slot, scratch);
  }
}

const view = new THREE.Frustum();
const viewMatrix = new THREE.Matrix4();
const COS = [1, 0, -1, 0];
const SIN = [0, 1, 0, -1];
const NOWHERE = new THREE.Matrix4().makeScale(0, 0, 0);
const scratch = new THREE.Matrix4();

const sameLook = (a: FlatPiece, b: FlatPiece): boolean =>
  a.color === b.color && a.accent === b.accent && a.glow === b.glow && a.glowColor === b.glowColor && a.effect === b.effect;
