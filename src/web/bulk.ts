/**
 * Units of thousands of bricks. All bricks of one kind are drawn at once like in pieces.ts, but
 * - the places and looks are packed into 24 bytes for each brick, made once and shared by all units that show the build,
 * - moving a unit moves one matrix, not each brick, and what the camera does not see is not drawn,
 * - bricks that are surrounded by others are left out,
 * - far away the bricks have neither studs nor bevels, see PieceSet.chooseDetail().
 */
import * as THREE from 'three';
import { EFFECTS, LAYER_HEIGHT, SEEN, seenBricks, type CompactBuild, type Effect, type Vec3 } from '../engine/index.js';
import { brickGeometry, type StudDetail } from './geometry.js';
import { brickMaterial, lightOf, MARKS, type Style } from './pieces.js';

type Visit = (at: Vec3, light: Vec3, width: number, depth: number, height: number) => void;

/** All bricks of one kind, near and far. */
interface Batch {
  near: THREE.InstancedBufferGeometry;
  far: THREE.InstancedBufferGeometry;
  /** For each instance the brick. Only for bricks with looks of their own. */
  bricks: Uint32Array | null;
}

/** Some bricks together, for the light on the ground: place in the coordinates of the unit, and extent in cells. */
interface Lamp {
  at: Vec3;
  light: Vec3;
  /** If all of it glowed. */
  full: Vec3;
  width: number;
  depth: number;
}

/** The bricks of a build on the GPU. */
export class Bulk {
  readonly batches: Batch[] = [];
  readonly sphere: THREE.Sphere;
  /** Corners to draw with studs. */
  vertices = 0;
  /** Units that show it. */
  users = 0;

  /** `own`: with places and looks for single bricks, and nothing left out. */
  constructor(
    readonly build: CompactBuild,
    readonly own: boolean,
  ) {
    const { count, defs, def, pos, rot, origin, size } = build;
    const seen = seenOf(build);
    const far = (a: 0 | 1 | 2) => origin[a] + size[a];
    this.sphere = new THREE.Box3(
      new THREE.Vector3(origin[0], origin[2] * LAYER_HEIGHT, -far(1)),
      // Room for studs, and for pieces that come down.
      new THREE.Vector3(far(0), (far(2) + (own ? 16 : 1)) * LAYER_HEIGHT, -origin[1]),
    ).getBoundingSphere(new THREE.Sphere());

    // Sorted by kind, and by whether the studs can be seen.
    const groupOf = (i: number) => def[i] * 2 + (own || seen[i] === SEEN.all ? 0 : 1);
    const sizes = new Uint32Array(defs.length * 2);
    for (let i = 0; i < count; i++) if (own || seen[i] !== SEEN.nothing) sizes[groupOf(i)]++;
    const lists = Array.from(sizes, (n) => new Uint32Array(n));
    sizes.fill(0);
    for (let i = 0; i < count; i++) {
      if (!own && seen[i] === SEEN.nothing) continue;
      const g = groupOf(i);
      lists[g][sizes[g]++] = i;
    }

    lists.forEach((bricks, g) => {
      const n = bricks.length;
      if (!n) return;
      const brick = defs[g >> 1];
      const place = new Int16Array(n * 4);
      const paint = new Uint8Array(n * 4);
      const second = new Uint8Array(n * 4);
      const lamp = new Uint8Array(n * 4);
      const rgb = (to: Uint8Array, k: number, color: number, a: number) => {
        to[k] = color >> 16;
        to[k + 1] = (color >> 8) & 255;
        to[k + 2] = color & 255;
        to[k + 3] = a;
      };
      for (let j = 0; j < n; j++) {
        const i = bricks[j];
        const odd = rot[i] % 2;
        const k = j * 4;
        // The middle of the underside, in half cells and layers.
        place[k] = 2 * pos[i * 3] + brick.size[odd];
        place[k + 1] = pos[i * 3 + 2];
        place[k + 2] = -(2 * pos[i * 3 + 1] + brick.size[1 - odd]);
        place[k + 3] = rot[i];
        rgb(paint, k, build.color[i], build.glow[i]);
        rgb(second, k, build.accent[i], build.phase[i]);
        const lit = build.glowColor[i] >= 0;
        rgb(lamp, k, lit ? build.glowColor[i] : 0, build.effect[i] + (lit ? 8 : 0));
      }
      const attributes: Record<string, THREE.InstancedBufferAttribute> = {
        iPlace: new THREE.InstancedBufferAttribute(place, 4),
        iPaint: new THREE.InstancedBufferAttribute(paint, 4, true),
        iSecond: new THREE.InstancedBufferAttribute(second, 4, true),
        iLamp: new THREE.InstancedBufferAttribute(lamp, 4, true),
      };
      if (own) {
        attributes.iStyle = new THREE.InstancedBufferAttribute(new Uint8Array(n * 4), 4, true).setUsage(THREE.DynamicDrawUsage);
        attributes.iLift = new THREE.InstancedBufferAttribute(new Float32Array(n), 1).setUsage(THREE.DynamicDrawUsage);
      }
      const make = (detail: StudDetail) => {
        const { index, attributes: shape } = brickGeometry(brick, detail);
        const geometry = new THREE.InstancedBufferGeometry();
        geometry.setIndex(index);
        for (const [name, attribute] of [...Object.entries(shape), ...Object.entries(attributes)]) geometry.setAttribute(name, attribute);
        geometry.instanceCount = n;
        geometry.boundingSphere = this.sphere;
        return geometry;
      };
      const near = make(g % 2 ? 'none' : 'low');
      this.vertices += near.getAttribute('position').count * n;
      this.batches.push({ near, far: make('coarse'), bricks: own ? bricks : null });
    });
  }

  dispose(): void {
    for (const { near, far } of this.batches) {
      near.dispose();
      far.dispose();
    }
  }

  static unit(build: CompactBuild): BulkUnit {
    return new BulkUnit(build);
  }
}

const seens = new WeakMap<CompactBuild, Uint8Array>();
function seenOf(build: CompactBuild): Uint8Array {
  let seen = seens.get(build);
  if (!seen) seens.set(build, (seen = seenBricks(build)));
  return seen;
}

/** What several units share, and what is kept for a while because the next scene may show it again. */
class Shelf {
  private readonly shared = new Map<CompactBuild, Bulk>();
  /** So many bricks are kept that nobody shows. */
  private readonly kept = 1_000_000;

  take(build: CompactBuild): Bulk {
    let bulk = this.shared.get(build);
    // Again as the last one, which is thrown away last.
    if (bulk) this.shared.delete(build);
    else bulk = new Bulk(build, false);
    this.shared.set(build, bulk);
    bulk.users++;
    return bulk;
  }

  tidy(): void {
    const idle = [...this.shared.values()].filter((b) => !b.users);
    let bricks = idle.reduce((sum, b) => sum + b.build.count, 0);
    for (const bulk of idle) {
      if (bricks <= this.kept) break;
      bricks -= bulk.build.count;
      bulk.dispose();
      this.shared.delete(bulk.build);
    }
  }
}
export const idleBulks = new Shelf();

const isPlain = ({ mark = 'none', fade = 0, hidden = false }: Style): boolean => mark === 'none' && !fade && !hidden;

/** One such build in the scene. */
export class BulkUnit {
  readonly group = new THREE.Group();
  /** Changed by PieceSet.chooseDetail(). */
  private near = false;
  private bulk: Bulk;
  private material: THREE.Material;
  private readonly unit = { value: new THREE.Vector4(0, -1, 0, 0) };
  private readonly centre = new THREE.Vector3();
  private glow = 0;
  private effect: Effect | undefined;
  private scale = 1;
  private styled = false;
  private lifted: Float32Array | null = null;

  constructor(readonly build: CompactBuild) {
    this.group.matrixAutoUpdate = false;
    this.bulk = idleBulks.take(build);
    this.material = brickMaterial(false, { own: false, unit: this.unit });
    this.fill();
  }

  private fill(): void {
    this.group.clear();
    for (const { near, far } of this.bulk.batches) {
      const mesh = new THREE.Mesh<THREE.BufferGeometry, THREE.Material>(this.near ? near : far, this.material);
      mesh.matrixAutoUpdate = false;
      this.group.add(mesh);
    }
  }

  /** Changes between the bricks that all units share, and some of its own where each brick can look different. */
  private change(own: boolean): void {
    if (this.bulk.own === own) return;
    this.free();
    this.bulk = own ? new Bulk(this.build, true) : idleBulks.take(this.build);
    this.material = brickMaterial(false, { own, unit: this.unit });
    this.fill();
  }

  private free(): void {
    this.material.dispose();
    if (this.bulk.own) this.bulk.dispose();
    else this.bulk.users--;
  }

  release(): void {
    this.free();
    this.group.clear();
  }

  /** As it was when it was new, but in the same place. */
  reset(): void {
    this.lift(null);
    this.styleOwn(() => ({}));
    this.styleUnit({});
  }

  get vertices(): number {
    return this.bulk.vertices;
  }

  get detailed(): boolean {
    return this.near;
  }
  set detailed(near: boolean) {
    if (near === this.near) return;
    this.near = near;
    this.bulk.batches.forEach((batch, i) => ((this.group.children[i] as THREE.Mesh).geometry = near ? batch.near : batch.far));
  }

  get animated(): boolean {
    const { build, glow, effect } = this;
    if (effect !== undefined && effect !== 'steady') return true;
    if (effect === 'steady') return false;
    const shines = build.defs.map((d) => d.parts.some((p) => p.glow));
    return build.effect.some((e, i) => e > 0 && (glow > 0 || build.glow[i] > 0 || shines[build.def[i]]));
  }

  /** How many pixels a cell has at least in the nearest corner. `pixels`: at the distance 1. */
  cellPixels(eye: THREE.Vector3, pixels: number): number {
    if (!this.group.visible) return 0;
    const distance = this.centre.distanceTo(eye) - this.bulk.sphere.radius * this.scale;
    return (this.scale * pixels) / Math.max(1, distance);
  }

  place(matrix: THREE.Matrix4): boolean {
    const { group } = this;
    if (group.matrix.equals(matrix)) return false;
    group.matrix.copy(matrix);
    group.matrixWorldNeedsUpdate = true;
    this.scale = matrix.getMaxScaleOnAxis();
    group.visible = this.scale > 0;
    this.moved();
    return true;
  }

  private moved(): void {
    this.centre.copy(this.bulk.sphere.center).applyMatrix4(this.group.matrix);
  }

  lift(lift: Float32Array | null): boolean {
    if (!lift && !this.lifted) return false;
    this.lifted = lift;
    this.change(lift !== null || this.styled);
    this.moved();
    for (const { near, bricks } of this.bulk.batches) {
      if (!bricks) continue;
      const attribute = near.getAttribute('iLift') as THREE.InstancedBufferAttribute;
      for (let j = 0; j < bricks.length; j++) attribute.array[j] = lift ? lift[bricks[j]] : 0;
      attribute.needsUpdate = true;
    }
    return true;
  }

  shine(glow: number, effect: Effect | undefined): boolean {
    if (glow === this.glow && effect === this.effect) return false;
    this.glow = glow;
    this.effect = effect;
    this.unit.value.x = glow;
    this.unit.value.y = effect === undefined ? -1 : EFFECTS.indexOf(effect);
    return true;
  }

  styleUnit({ mark = 'none', fade = 0 }: Style): void {
    this.unit.value.z = MARKS[mark];
    this.unit.value.w = fade;
  }

  styleOwn(style: (own: string) => Style): boolean {
    const styles = this.build.ids.map(style);
    const styled = styles.some((s) => !isPlain(s));
    if (!styled && !this.styled) return false;
    this.styled = styled;
    this.change(styled || this.lifted !== null);
    const { own } = this.build;
    for (const { near, bricks } of this.bulk.batches) {
      if (!bricks) continue;
      const attribute = near.getAttribute('iStyle') as THREE.InstancedBufferAttribute;
      for (let j = 0; j < bricks.length; j++) {
        const { mark = 'none', fade = 0, hidden = false } = styles[own[bricks[j]]];
        attribute.array[j * 4] = MARKS[mark];
        attribute.array[j * 4 + 1] = fade * 255;
        attribute.array[j * 4 + 2] = hidden ? 255 : 0;
      }
      attribute.needsUpdate = true;
    }
    return true;
  }

  /** For the light and the shadow on the ground. */
  forEachLight(visit: Visit): void {
    if (!this.group.visible) return;
    const { matrix } = this.group;
    const at: Vec3 = [0, 0, 0];
    const light: Vec3 = [0, 0, 0];
    for (const lamp of lampsOf(this.build)) {
      point.set(...lamp.at).applyMatrix4(matrix).toArray(at);
      for (let c = 0; c < 3; c++) light[c] = lamp.light[c] + (lamp.full[c] - lamp.light[c]) * this.glow;
      visit(at, light, lamp.width * this.scale, lamp.depth * this.scale, LAYER_HEIGHT * this.scale);
    }
  }
}
const point = new THREE.Vector3();

/** Columns of this many cells are lit and shaded as one, in slices of this many layers. */
const COLUMN = 4;
const SLICE = 16;

const lamps = new WeakMap<CompactBuild, Lamp[]>();
function lampsOf(build: CompactBuild): Lamp[] {
  let found = lamps.get(build);
  if (!found) lamps.set(build, (found = makeLamps(build)));
  return found;
}

function makeLamps({ count, defs, def, pos, rot, color, accent, glow, glowColor, origin }: CompactBuild): Lamp[] {
  const slices = new Map<number, { low: Vec3; high: Vec3; light: Vec3; full: Vec3 }>();
  const shines = defs.map((d) => d.parts.some((p) => p.glow));
  const hex = (rgb: number) => `#${rgb.toString(16).padStart(6, '0')}`;
  const one: Vec3 = [0, 0, 0];
  // Most bricks have one of a few looks.
  const known = new Map<string, readonly [Vec3, Vec3]>();
  const lightsOf = (i: number): readonly [Vec3, Vec3] => {
    const key = `${def[i]} ${color[i]} ${accent[i]} ${glow[i]} ${glowColor[i]}`;
    let lights = known.get(key);
    if (!lights) {
      const look = { color: hex(color[i]), accent: hex(accent[i]), glow: glow[i] / 255, ...(glowColor[i] < 0 ? {} : { glowColor: hex(glowColor[i]) }) };
      lightOf(defs[def[i]], look, 0, one);
      const light: Vec3 = [...one];
      lightOf(defs[def[i]], look, 1, one);
      known.set(key, (lights = [glow[i] > 0 || shines[def[i]] ? light : [0, 0, 0], [...one]]));
    }
    return lights;
  };
  for (let i = 0; i < count; i++) {
    const [x, y, z] = [pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]];
    const key = Math.floor((x - origin[0]) / COLUMN) + 2048 * (Math.floor((y - origin[1]) / COLUMN) + 2048 * Math.floor((z - origin[2]) / SLICE));
    const { size } = defs[def[i]];
    const odd = rot[i] % 2;
    const [right, back] = [x + size[odd], y + size[1 - odd]];
    let slice = slices.get(key);
    if (!slice) slices.set(key, (slice = { low: [x, y, z], high: [right, back, z], light: [0, 0, 0], full: [0, 0, 0] }));
    const { low, high } = slice;
    if (x < low[0]) low[0] = x;
    if (y < low[1]) low[1] = y;
    if (z < low[2]) low[2] = z;
    if (right > high[0]) high[0] = right;
    if (back > high[1]) high[1] = back;
    const [light, full] = lightsOf(i);
    for (let c = 0; c < 3; c++) {
      slice.light[c] += light[c];
      slice.full[c] += full[c];
    }
  }
  return [...slices.values()].map(({ low, high, light, full }) => ({
    at: [(low[0] + high[0]) / 2, low[2] * LAYER_HEIGHT, -(low[1] + high[1]) / 2],
    light, full, width: high[0] - low[0], depth: high[1] - low[1],
  }));
}
