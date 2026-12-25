/**
 * Units of thousands of bricks. All bricks of one kind are drawn at once like in pieces.ts, but
 * - the places and looks are packed into 24 bytes for each brick, made once and shared by all units that show the build,
 * - moving a unit moves one matrix, not each brick, and what the camera does not see is not drawn,
 * - bricks that are surrounded by others are left out,
 * - far away the bricks have neither studs nor bevels, and where there are too many, those close together are merged
 *   into cubes, see PieceSet.chooseDetail(). The largest builds are divided into tiles, each with a detail of its own.
 */
import * as THREE from 'three';
import { compileBrick, EFFECTS, LAYER_HEIGHT, occupiedCells, SEEN, seenBricks, turnBrick, type BrickDef, type CompactBuild, type Effect, type Vec3 } from '../engine/index.js';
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

export type Detail = 'near' | 'far' | 'merged';

/** A part of a build that is drawn as a whole. */
interface Tile {
  batches: Batch[];
  /** In the coordinates of the unit. */
  sphere: THREE.Sphere;
  /** Corners to draw with studs. */
  vertices: number;
  /** Bricks to draw. */
  count: number;
}

/** From this many bricks on, a build is divided into tiles of so many cells, cells and layers. */
const TILED = 200_000;
const TILE: Readonly<Vec3> = [64, 64, 64];

type Fill = (j: number, place: Int16Array, paint: Uint8Array, second: Uint8Array, lamp: Uint8Array) => void;

/** The packed places and looks of `n` instances, see BULK_NORMAL in pieces.ts. */
function attributesOf(n: number, fill: Fill): Record<string, THREE.InstancedBufferAttribute> {
  const place = new Int16Array(n * 4);
  const [paint, second, lamp] = [new Uint8Array(n * 4), new Uint8Array(n * 4), new Uint8Array(n * 4)];
  for (let j = 0; j < n; j++) fill(j, place, paint, second, lamp);
  return {
    iPlace: new THREE.InstancedBufferAttribute(place, 4),
    iPaint: new THREE.InstancedBufferAttribute(paint, 4, true),
    iSecond: new THREE.InstancedBufferAttribute(second, 4, true),
    iLamp: new THREE.InstancedBufferAttribute(lamp, 4, true),
  };
}

const rgb = (to: Uint8Array, k: number, color: number, a: number) => {
  to[k] = color >> 16;
  to[k + 1] = (color >> 8) & 255;
  to[k + 2] = color & 255;
  to[k + 3] = a;
};

function instances(brick: BrickDef, detail: StudDetail, attributes: Record<string, THREE.InstancedBufferAttribute>, n: number, sphere: THREE.Sphere) {
  const { index, attributes: shape } = brickGeometry(brick, detail);
  const geometry = new THREE.InstancedBufferGeometry();
  geometry.setIndex(index);
  for (const [name, attribute] of [...Object.entries(shape), ...Object.entries(attributes)]) geometry.setAttribute(name, attribute);
  geometry.instanceCount = n;
  geometry.boundingSphere = sphere;
  return geometry;
}

/** The bricks of a build on the GPU. */
export class Bulk {
  readonly tiles: Tile[] = [];
  /** Units that show it. */
  users = 0;
  /** Which bricks each tile has. */
  private readonly bricks: Uint32Array[] = [];
  private merged: THREE.InstancedBufferGeometry[][] | null = null;

  /** `own`: with places and looks for single bricks, and nothing left out. */
  constructor(
    readonly build: CompactBuild,
    readonly own: boolean,
  ) {
    const { count, pos, origin, size } = build;
    const seen = seenOf(build);
    const shown = (i: number) => own || seen[i] !== SEEN.nothing;
    const grid = !own && count >= TILED ? size.map((s, a) => Math.max(1, Math.ceil(s / TILE[a]))) : [1, 1, 1];
    const single = grid.every((n) => n === 1);
    const tileOf = (i: number) => single ? 0
      : Math.floor((pos[i * 3] - origin[0]) / TILE[0]) + grid[0] * (Math.floor((pos[i * 3 + 1] - origin[1]) / TILE[1]) + grid[1] * Math.floor((pos[i * 3 + 2] - origin[2]) / TILE[2]));
    const sizes = new Uint32Array(grid[0] * grid[1] * grid[2]);
    for (let i = 0; i < count; i++) if (shown(i)) sizes[tileOf(i)]++;
    const lists = Array.from(sizes, (n) => new Uint32Array(n));
    sizes.fill(0);
    for (let i = 0; i < count; i++) {
      if (!shown(i)) continue;
      const t = tileOf(i);
      lists[t][sizes[t]++] = i;
    }
    for (const list of lists) if (list.length) this.addTile(list, seen);
  }

  private addTile(list: Uint32Array, seen: Uint8Array): void {
    const { own, build } = this;
    const { defs, def, pos, rot } = build;
    const low: Vec3 = [Infinity, Infinity, Infinity];
    const high: Vec3 = [-Infinity, -Infinity, -Infinity];
    // Sorted by kind, and by whether the studs can be seen.
    const groupOf = (i: number) => def[i] * 2 + (own || seen[i] === SEEN.all ? 0 : 1);
    const sizes = new Uint32Array(defs.length * 2);
    for (const i of list) {
      sizes[groupOf(i)]++;
      const { size } = defs[def[i]];
      for (let a = 0; a < 3; a++) {
        const from = pos[i * 3 + a];
        const to = from + size[a < 2 && rot[i] % 2 ? 1 - a : a];
        if (from < low[a]) low[a] = from;
        if (to > high[a]) high[a] = to;
      }
    }
    const lists = Array.from(sizes, (n) => new Uint32Array(n));
    sizes.fill(0);
    for (const i of list) {
      const g = groupOf(i);
      lists[g][sizes[g]++] = i;
    }
    const sphere = new THREE.Box3(
      new THREE.Vector3(low[0], low[2] * LAYER_HEIGHT, -high[1]),
      // Room for studs, and for pieces that come down.
      new THREE.Vector3(high[0], (high[2] + (own ? 16 : 1)) * LAYER_HEIGHT, -low[1]),
    ).getBoundingSphere(new THREE.Sphere());
    const tile: Tile = { batches: [], sphere, vertices: 0, count: list.length };

    lists.forEach((bricks, g) => {
      const n = bricks.length;
      if (!n) return;
      const brick = defs[g >> 1];
      const attributes = this.attributes(bricks);
      if (own) {
        attributes.iStyle = new THREE.InstancedBufferAttribute(new Uint8Array(n * 4), 4, true).setUsage(THREE.DynamicDrawUsage);
        attributes.iLift = new THREE.InstancedBufferAttribute(new Float32Array(n), 1).setUsage(THREE.DynamicDrawUsage);
      }
      const near = instances(brick, g % 2 ? 'none' : 'low', attributes, n, sphere);
      tile.vertices += near.getAttribute('position').count * n;
      tile.batches.push({ near, far: instances(brick, 'coarse', attributes, n, sphere), bricks: own ? bricks : null });
    });
    this.tiles.push(tile);
    this.bricks.push(own ? new Uint32Array(0) : list);
  }

  private attributes(bricks: ArrayLike<number>): Record<string, THREE.InstancedBufferAttribute> {
    const { build } = this;
    const { defs, def, pos, rot } = build;
    return attributesOf(bricks.length, (j, place, paint, second, lamp) => {
      const i = bricks[j];
      const { size } = defs[def[i]];
      const odd = rot[i] % 2;
      const k = j * 4;
      // The middle of the underside, in half cells and layers.
      place[k] = 2 * pos[i * 3] + size[odd];
      place[k + 1] = pos[i * 3 + 2];
      place[k + 2] = -(2 * pos[i * 3 + 1] + size[1 - odd]);
      place[k + 3] = rot[i];
      rgb(paint, k, build.color[i], build.glow[i]);
      rgb(second, k, build.accent[i], build.phase[i]);
      const lit = build.glowColor[i] >= 0;
      rgb(lamp, k, lit ? build.glowColor[i] : 0, build.effect[i] + (lit ? 8 : 0));
    });
  }

  /** What to draw of a tile instead of its bricks. */
  mergedOf(tile: number): THREE.InstancedBufferGeometry[] {
    return (this.merged ??= this.merge())[tile];
  }

  /**
   * Puts together what is in each cube of 2 x 2 cells and 4 layers, in the mean colour, and leaves out the cubes that
   * nobody sees. A cube is only as large as what is in it, so that thin things stay thin; where that has large gaps, the
   * bricks stay as they are, and so do large ones, which would become several cubes.
   */
  private merge(): THREE.InstancedBufferGeometry[][] {
    const { count, defs, def, pos, rot, origin, size, color, accent, glow, glowColor, effect, phase } = this.build;
    const seen = seenOf(this.build);
    const [w, d, h] = [Math.ceil(size[0] / 2) + 2, Math.ceil(size[1] / 2) + 2, Math.ceil(size[2] / 4) + 2];
    /** A bit for each of the 16 cells of a cube: whatever is there, and only of small bricks. */
    const filled = new Uint16Array(w * d * h);
    const small = new Uint16Array(w * d * h);
    const isSmall = defs.map(({ size: s }) => s[0] * s[1] * s[2] < LARGE_BRICK);
    const forms = defs.map((brick) => ([0, 1, 2, 3] as const).map((r) => Int16Array.from(occupiedCells(turnBrick(compileBrick(brick), r)).flat())));
    const main = defs.map((brick) => brick.parts.some((p) => p.color === 'main'));
    const shines = defs.map((brick) => Math.max(0, ...brick.parts.map((p) => p.glow ?? 0)) * 255);
    const each = (i: number, visit: (cube: number, cell: number) => void) => {
      const cells = forms[def[i]][rot[i]];
      const [x, y, z] = [pos[i * 3] - origin[0], pos[i * 3 + 1] - origin[1], pos[i * 3 + 2] - origin[2]];
      for (let c = 0; c < cells.length; c += 3) {
        const [cx, cy, cz] = [x + cells[c], y + cells[c + 1], z + cells[c + 2]];
        visit((cx >> 1) + 1 + w * ((cy >> 1) + 1 + d * ((cz >> 2) + 1)), (cx & 1) | ((cy & 1) << 1) | ((cz & 3) << 2));
      }
    };
    for (let i = 0; i < count; i++) {
      const little = isSmall[def[i]];
      each(i, (cube, cell) => {
        filled[cube] |= 1 << cell;
        if (little) small[cube] |= 1 << cell;
      });
    }
    const dense = (cube: number) => boxIn(filled[cube]).cells >= DENSE;
    const layer = w * d;
    const steps = [1, -1, w, -w, layer, -layer];
    /** Of bricks on the border of two tiles only one draws the cube. */
    const taken = new Set<number>();

    return this.bricks.map((list, t) => {
      const { sphere } = this.tiles[t];
      const cubes = new Map<number, number>();
      const single: number[][] = defs.map(() => []);
      for (const i of list) {
        let alone = false;
        each(i, (cube) => {
          if (steps.every((by) => dense(cube + by))) return;
          if (!isSmall[def[i]] || boxIn(small[cube]).gaps) alone = true;
          else if (!cubes.has(cube) && !taken.has(cube)) cubes.set(cube, cubes.size);
        });
        if (alone) single[def[i]].push(i);
      }
      for (const cube of cubes.keys()) taken.add(cube);
      // Red, green and blue of paint and of lamp, glow, and how many cells: only of bricks that can be seen.
      const sums = new Float32Array(cubes.size * 8);
      const brightest = new Int32Array(cubes.size).fill(-1);
      for (const i of list) {
        if (seen[i] === SEEN.nothing || !isSmall[def[i]]) continue;
        const paint = main[def[i]] ? color[i] : accent[i];
        const light = glowColor[i] < 0 ? paint : glowColor[i];
        const level = Math.max(glow[i], shines[def[i]]);
        each(i, (cube) => {
          const n = cubes.get(cube);
          if (n === undefined) return;
          for (let c = 0; c < 3; c++) {
            sums[n * 8 + c] += (paint >> (16 - 8 * c)) & 255;
            sums[n * 8 + 3 + c] += ((light >> (16 - 8 * c)) & 255) * level;
          }
          sums[n * 8 + 6] += level;
          sums[n * 8 + 7]++;
          if (level > 0 && (brightest[n] < 0 || level > glow[brightest[n]])) brightest[n] = i;
        });
      }
      const shapes = new Map<BrickDef, number[]>();
      for (const [cube, n] of cubes) {
        const { shape } = boxIn(small[cube]);
        const same = shapes.get(shape);
        if (same) same.push(cube, n);
        else shapes.set(shape, [cube, n]);
      }
      const mean = (n: number, from: number, by: number) => [0, 1, 2].reduce((sum, c) => (sum << 8) | Math.round(sums[n * 8 + from + c] / by), 0);
      const out: THREE.InstancedBufferGeometry[] = [];
      for (const [shape, places] of shapes) {
        const count = places.length / 2;
        const attributes = attributesOf(count, (j, place, paint, second, lamp) => {
          const [cube, n] = [places[j * 2], places[j * 2 + 1]];
          const { low } = boxIn(small[cube]);
          const k = j * 4;
          place[k] = 2 * (origin[0] + 2 * ((cube % w) - 1) + low[0]) + shape.size[0];
          place[k + 1] = origin[2] + 4 * (Math.floor(cube / layer) - 1) + low[2];
          place[k + 2] = -(2 * (origin[1] + 2 * ((Math.floor(cube / w) % d) - 1) + low[1]) + shape.size[1]);
          const [level, cells] = [sums[n * 8 + 6], sums[n * 8 + 7]];
          const lit = brightest[n];
          rgb(paint, k, mean(n, 0, cells), Math.round(level / cells));
          rgb(second, k, 0, lit < 0 ? 0 : phase[lit]);
          rgb(lamp, k, lit < 0 ? 0 : mean(n, 3, level), lit < 0 ? 0 : effect[lit] + 8);
        });
        out.push(instances(shape, 'coarse', attributes, count, sphere));
      }
      single.forEach((bricks, kind) => {
        if (bricks.length) out.push(instances(defs[kind], 'coarse', this.attributes(bricks), bricks.length, sphere));
      });
      return out;
    });
  }

  dispose(): void {
    for (const { batches } of this.tiles) {
      for (const { near, far } of batches) {
        near.dispose();
        far.dispose();
      }
    }
    this.merged?.flat().forEach((geometry) => geometry.dispose());
  }

  static unit(build: CompactBuild, ghost: boolean): BulkUnit {
    return new BulkUnit(build, ghost);
  }
}

/** With so many of the 16 cells of a cube taken, one does not look past it. */
const DENSE = 8;
/** A brick with so many cells is never merged with others. */
const LARGE_BRICK = 8;

interface Inside {
  /** How many cells are taken. */
  cells: number;
  /** The box around them, from its lowest corner in the cube. */
  low: Vec3;
  shape: BrickDef;
  /** More than half of the box is empty. */
  gaps: boolean;
}
const insides: (Inside | undefined)[] = [];
const boxes = new Map<string, BrickDef>();
/** What is in a cube, by the bits of its cells. */
function boxIn(bits: number): Inside {
  return (insides[bits] ??= measureBits(bits));
}

function measureBits(bits: number): Inside {
  const low: Vec3 = [2, 2, 4];
  const high: Vec3 = [0, 0, 0];
  let cells = 0;
  for (let cell = 0; cell < 16; cell++) {
    if (!(bits & (1 << cell))) continue;
    cells++;
    [cell & 1, (cell >> 1) & 1, cell >> 2].forEach((v, a) => {
      low[a] = Math.min(low[a], v);
      high[a] = Math.max(high[a], v + 1);
    });
  }
  const size = high.map((v, a) => Math.max(1, v - low[a])) as Vec3;
  const id = `box ${size.join(' ')}`;
  let shape = boxes.get(id);
  if (!shape) {
    const parts: BrickDef['parts'] = [{ id: 'body', kind: 'box', pos: [0, 0, 0], size: [size[0] * 2, size[1] * 2, size[2]], color: 'main' }];
    boxes.set(id, (shape = { id, name: id, size, color: '#ffffff', accent: '#ffffff', parts }));
  }
  return { cells, low, shape, gaps: cells * 2 < size[0] * size[1] * size[2] };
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
  /** Of each tile. Changed by PieceSet.chooseDetail(). */
  private details: Detail[] = [];
  private readonly spheres: THREE.Sphere[] = [];
  private bulk: Bulk;
  private material: THREE.Material;
  private readonly unit = { value: new THREE.Vector4(0, -1, 0, 0) };
  private glow = 0;
  private effect: Effect | undefined;
  private scale = 1;
  private styled = false;
  private lifted: Float32Array | null = null;

  constructor(
    readonly build: CompactBuild,
    private readonly ghost = false,
  ) {
    this.group.matrixAutoUpdate = false;
    this.bulk = idleBulks.take(build);
    this.material = brickMaterial(ghost, { own: false, unit: this.unit });
    this.fill();
  }

  private fill(): void {
    this.group.clear();
    this.details = this.bulk.tiles.map(() => 'far');
    this.bulk.tiles.forEach((_, i) => {
      const part = new THREE.Group();
      part.matrixAutoUpdate = false;
      this.group.add(part);
      this.fillTile(i);
    });
    this.moved();
  }

  private fillTile(tile: number): void {
    const detail = this.details[tile];
    const part = this.group.children[tile];
    part.clear();
    for (const geometry of detail === 'merged' ? this.bulk.mergedOf(tile) : this.bulk.tiles[tile].batches.map((b) => b[detail])) {
      const mesh = new THREE.Mesh<THREE.BufferGeometry, THREE.Material>(geometry, this.material);
      mesh.matrixAutoUpdate = false;
      mesh.matrixWorld.copy(this.group.matrixWorld);
      part.add(mesh);
    }
    this.group.matrixWorldNeedsUpdate = true;
  }

  /** Changes between the bricks that all units share, and some of its own where each brick can look different. */
  private change(own: boolean): void {
    if (this.bulk.own === own) return;
    this.free();
    this.bulk = own ? new Bulk(this.build, true) : idleBulks.take(this.build);
    this.material = brickMaterial(this.ghost, { own, unit: this.unit });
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

  tile(tile: number): Pick<Tile, 'vertices' | 'count'> {
    return this.bulk.tiles[tile];
  }

  /** How many pieces it has when it is merged. */
  mergedCount(tile: number): number {
    const { bulk } = this;
    return bulk.own ? bulk.tiles[tile].count : bulk.mergedOf(tile).reduce((n, g) => n + g.instanceCount, 0);
  }

  detailOf(tile: number): Detail {
    return this.details[tile];
  }

  setDetail(tile: number, detail: Detail): void {
    // Bricks with looks of their own cannot be merged.
    if (detail === 'merged' && this.bulk.own) detail = 'far';
    if (detail === this.details[tile]) return;
    this.details[tile] = detail;
    this.fillTile(tile);
  }

  get animated(): boolean {
    const { build, glow, effect } = this;
    if (effect !== undefined && effect !== 'steady') return true;
    if (effect === 'steady') return false;
    const shines = build.defs.map((d) => d.parts.some((p) => p.glow));
    return build.effect.some((e, i) => e > 0 && (glow > 0 || build.glow[i] > 0 || shines[build.def[i]]));
  }

  /** The tiles that can be seen, and how many pixels a cell has at least in the nearest corner. `pixels`: at the distance 1. */
  look(eye: THREE.Vector3, pixels: number, view: THREE.Frustum): { unit: BulkUnit; tile: number; pixels: number }[] {
    if (!this.group.visible) return [];
    return this.spheres.flatMap((sphere, tile) => {
      if (!view.intersectsSphere(sphere)) return [];
      return [{ unit: this, tile, pixels: (this.scale * pixels) / Math.max(1, sphere.center.distanceTo(eye) - sphere.radius) }];
    });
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
    this.spheres.length = 0;
    for (const { sphere } of this.bulk.tiles) this.spheres.push(sphere.clone().applyMatrix4(this.group.matrix));
  }

  lift(lift: Float32Array | null): boolean {
    if (!lift && !this.lifted) return false;
    this.lifted = lift;
    this.change(lift !== null || this.styled);
    this.moved();
    for (const { near, bricks } of this.bulk.tiles.flatMap((t) => t.batches)) {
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
    return this.styleBricks(this.build.ids.map(style), this.build.own);
  }

  /** `chosen`: for each brick the place of its style in `styles`. */
  styleBricks(styles: readonly Style[], chosen: ArrayLike<number>): boolean {
    const styled = styles.some((s) => !isPlain(s));
    if (!styled && !this.styled) return false;
    this.styled = styled;
    this.change(styled || this.lifted !== null);
    for (const { near, bricks } of this.bulk.tiles.flatMap((t) => t.batches)) {
      if (!bricks) continue;
      const attribute = near.getAttribute('iStyle') as THREE.InstancedBufferAttribute;
      for (let j = 0; j < bricks.length; j++) {
        const { mark = 'none', fade = 0, hidden = false } = styles[chosen[bricks[j]]];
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
