import { cellIndex, occupiedCells, turnBrick, type CompiledBrick } from './brick.js';
import type { Turn, Vec3 } from './types.js';

/** Height of a layer; a cell is 1 wide. */
export const LAYER_HEIGHT = 0.5;
/** Build coordinates (x right, y back, z up in layers) to those of the 3D scene (y up, z towards the viewer). */
export const toScene = ([x, y, z]: Readonly<Vec3>): Vec3 => [x, z * LAYER_HEIGHT, 0 - y];
export const fromScene = ([x, y, z]: Readonly<Vec3>): Vec3 => [x, 0 - z, y / LAYER_HEIGHT];

/** A brick in the grid. `path` is any unique name; resolved builds use FlatPiece.path. */
export interface Placed {
  path: string;
  brick: CompiledBrick;
  /** Lowest corner after turning. */
  pos: Vec3;
  rot: Turn;
}

/** Two bricks in one place, with the first cell that they share. */
export interface Overlap {
  a: string;
  b: string;
  cell: Vec3;
}

export interface RayHit {
  /** null = the ground. */
  path: string | null;
  /** The cell that was hit; for the ground the cell above it. */
  cell: Vec3;
  /** Outward direction of the face, e.g. [0, 0, 1] for the top. */
  face: Vec3;
  /** In multiples of the length of the direction. */
  distance: number;
}

interface Entry {
  path: string;
  /** Turned already. */
  brick: CompiledBrick;
  pos: Vec3;
  cells: Vec3[];
  /** 1 where a stud is, indexed like brick.cells. */
  studs: Uint8Array;
}

const cellsOf = new WeakMap<CompiledBrick, { cells: Vec3[]; studs: Uint8Array }>();
function lists(brick: CompiledBrick) {
  let found = cellsOf.get(brick);
  if (!found) {
    const studs = new Uint8Array(brick.cells.length);
    for (const s of brick.studs) studs[cellIndex(brick.size, ...s)] = 1;
    cellsOf.set(brick, (found = { cells: occupiedCells(brick), studs }));
  }
  return found;
}

/** Chunks of 16 x 16 x 16 cells, so that a model may lie anywhere, also at negative x and y. */
const chunkKey = (x: number, y: number, z: number): number => ((z >> 4) + 4096) * 2 ** 32 + ((y >> 4) + 32768) * 65536 + ((x >> 4) + 32768);
const inChunk = (x: number, y: number, z: number): number => (x & 15) | ((y & 15) << 4) | ((z & 15) << 8);

/**
 * Which brick is in which cell. Overlapping bricks can be added, since a model whose child build has
 * changed must still be shown; a shared cell then belongs to the brick that was added first.
 */
export class Grid {
  private readonly chunks = new Map<number, Int32Array>();
  /** Cells hold the number of the entry; 0 is empty. */
  private readonly entries: (Entry | undefined)[] = [undefined];
  private readonly numbers = new Map<string, number>();
  private box: { min: Vec3; max: Vec3 } | null | undefined;
  private clashes = false;

  constructor(items: Iterable<Placed> = []) {
    for (const item of items) this.add(item);
  }

  get size(): number {
    return this.numbers.size;
  }

  paths(): IterableIterator<string> {
    return this.numbers.keys();
  }

  has(path: string): boolean {
    return this.numbers.has(path);
  }

  /** The chunk that was used last: most neighbours are in the same one. */
  private lastKey = -1;
  private lastChunk: Int32Array | undefined;

  private read(x: number, y: number, z: number): number {
    const key = chunkKey(x, y, z);
    if (key !== this.lastKey) {
      this.lastKey = key;
      this.lastChunk = this.chunks.get(key);
    }
    return this.lastChunk === undefined ? 0 : this.lastChunk[inChunk(x, y, z)];
  }

  private write(x: number, y: number, z: number, value: number): void {
    const key = chunkKey(x, y, z);
    let chunk = this.chunks.get(key);
    if (!chunk) {
      this.chunks.set(key, (chunk = new Int32Array(4096)));
      this.lastKey = -1;
    }
    chunk[inChunk(x, y, z)] = value;
  }

  /** The brick in a cell. */
  at(x: number, y: number, z: number): string | undefined {
    return this.entries[this.read(x, y, z)]?.path;
  }

  /** The bricks that `item` would overlap, each with one shared cell. */
  collisions(item: Placed, ignore?: ReadonlySet<string>): Overlap[] {
    let found: Map<string, Overlap> | undefined;
    const [px, py, pz] = item.pos;
    for (const [x, y, z] of lists(turnBrick(item.brick, item.rot)).cells) {
      const number = this.read(px + x, py + y, pz + z);
      if (!number) continue;
      const other = this.entries[number]!.path;
      if (other === item.path || found?.has(other) || ignore?.has(other)) continue;
      (found ??= new Map()).set(other, { a: other, b: item.path, cell: [px + x, py + y, pz + z] });
    }
    return found ? [...found.values()] : [];
  }

  /** Adds a brick and returns the bricks that it overlaps. */
  add(item: Placed): Overlap[] {
    if (this.numbers.has(item.path)) throw new Error(`"${item.path}" is in the grid already`);
    const overlaps = this.collisions(item);
    if (overlaps.length) this.clashes = true;
    const brick = turnBrick(item.brick, item.rot);
    const entry: Entry = { path: item.path, brick, pos: [...item.pos], ...lists(brick) };
    this.numbers.set(item.path, this.entries.length);
    this.entries.push(entry);
    this.claim(entry, this.entries.length - 1);
    this.box = undefined;
    return overlaps;
  }

  private claim({ cells, pos }: Entry, number: number): void {
    for (const [x, y, z] of cells) {
      if (!this.read(pos[0] + x, pos[1] + y, pos[2] + z)) this.write(pos[0] + x, pos[1] + y, pos[2] + z, number);
    }
  }

  remove(path: string): boolean {
    const number = this.numbers.get(path);
    if (number === undefined) return false;
    const { cells, pos } = this.entries[number]!;
    for (const [x, y, z] of cells) {
      if (this.read(pos[0] + x, pos[1] + y, pos[2] + z) === number) this.write(pos[0] + x, pos[1] + y, pos[2] + z, 0);
    }
    this.entries[number] = undefined;
    this.numbers.delete(path);
    this.box = undefined;
    // The freed cells may be part of another brick that was added later.
    if (this.clashes) this.numbers.forEach((n) => this.claim(this.entries[n]!, n));
    return true;
  }

  /** Lowest and highest cell of the space that the bricks take, `max` not included, or null if there are none. */
  bounds(): { min: Vec3; max: Vec3 } | null {
    if (this.box !== undefined) return this.box;
    let box: { min: Vec3; max: Vec3 } | null = null;
    for (const entry of this.entries) {
      if (!entry) continue;
      const { pos, brick } = entry;
      box ??= { min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity] };
      for (let a = 0; a < 3; a++) {
        box.min[a] = Math.min(box.min[a], pos[a]);
        box.max[a] = Math.max(box.max[a], pos[a] + brick.size[a]);
      }
    }
    return (this.box = box);
  }

  /** The numbers of the bricks whose studs hold the given one from below, and whether it stands on the ground. */
  private below({ brick, pos }: Entry, visit: (number: number, x: number, y: number, z: number) => void): boolean {
    let grounded = false;
    for (const socket of brick.sockets) {
      const x = pos[0] + socket[0];
      const y = pos[1] + socket[1];
      const z = pos[2] + socket[2];
      if (z === 0) grounded = true;
      else if (this.studAt(x, y, z - 1)) visit(this.read(x, y, z - 1), x, y, z);
    }
    return grounded;
  }

  /** Whether there is a stud on top of this cell. */
  studAt(x: number, y: number, z: number): boolean {
    const entry = this.entries[this.read(x, y, z)];
    if (!entry) return false;
    const { brick, pos, studs } = entry;
    return studs[cellIndex(brick.size, x - pos[0], y - pos[1], z - pos[2])] === 1;
  }

  /** For each brick the ones it is connected to, above and below, and the bricks that stand on the ground. */
  connections(): { links: Map<string, Set<string>>; grounded: Set<string> } {
    const links = new Map<string, Set<string>>();
    const grounded = new Set<string>();
    for (const path of this.numbers.keys()) links.set(path, new Set());
    this.numbers.forEach((n, path) => {
      const onGround = this.below(this.entries[n]!, (number) => {
        if (number === n) return;
        const other = this.entries[number]!.path;
        links.get(path)!.add(other);
        links.get(other)!.add(path);
      });
      if (onGround) grounded.add(path);
    });
    return { links, grounded };
  }

  /** The bricks that no chain of connections holds to the ground, in the order in which they were added. */
  loose(): string[] {
    // Everything that is connected gets the same root; 0 is the ground.
    const roots = Int32Array.from(this.entries, (_, n) => n);
    const root = (n: number): number => {
      while (roots[n] !== n) n = roots[n] = roots[roots[n]];
      return n;
    };
    const join = (a: number, b: number) => {
      const [x, y] = [root(a), root(b)];
      // The ground always stays a root.
      if (x < y) roots[y] = x;
      else roots[x] = y;
    };
    this.numbers.forEach((n) => {
      if (this.below(this.entries[n]!, (other) => join(n, other))) join(n, 0);
    });
    const out: string[] = [];
    this.numbers.forEach((n, path) => {
      if (root(n) !== 0) out.push(path);
    });
    return out;
  }

  /** The bricks with studs of which each one is in a socket: nobody can see them. */
  coveredStuds(): Set<string> {
    const left = Int32Array.from(this.entries, (entry) => entry?.brick.studs.length ?? 0);
    const covered = new Set<string>();
    this.numbers.forEach((n) => {
      this.below(this.entries[n]!, (other, x, y, z) => {
        // Of overlapping bricks only one counts, or a stud would be covered twice.
        if (other === n || this.read(x, y, z) !== n) return;
        if (--left[other] === 0) covered.add(this.entries[other]!.path);
      });
    });
    return covered;
  }
}

/**
 * Lets bricks fall from above, as a group, and returns by how many layers to raise them so that they rest
 * on the first thing below, or on the ground. Their own z counts from the lowest layer of the group.
 */
export function dropLayer(grid: Grid, items: readonly Placed[], ignore?: ReadonlySet<string>): number {
  let z = Math.max(0, grid.bounds()?.max[2] ?? 0);
  const fits = (layer: number) =>
    items.every(({ pos: [x, y, own], ...rest }) => !grid.collisions({ ...rest, pos: [x, y, own + layer] }, ignore).length);
  while (z > 0 && fits(z - 1)) z--;
  return z;
}

/**
 * The first brick, or else the ground, that a ray meets. Origin and direction are in build coordinates
 * (fromScene converts both). The ground counts only from above.
 */
export function raycast(grid: Grid, origin: Readonly<Vec3>, dir: Readonly<Vec3>): RayHit | null {
  return castAtBricks(grid, origin, dir) ?? castAtGround(origin, dir);
}

function castAtGround(origin: Readonly<Vec3>, dir: Readonly<Vec3>): RayHit | null {
  if (!(origin[2] > 0 && dir[2] < 0)) return null;
  const distance = -origin[2] / dir[2];
  const cell: Vec3 = [Math.floor(origin[0] + dir[0] * distance), Math.floor(origin[1] + dir[1] * distance), 0];
  return { path: null, cell, face: [0, 0, 1], distance };
}

function castAtBricks(grid: Grid, origin: Readonly<Vec3>, dir: Readonly<Vec3>): RayHit | null {
  const box = grid.bounds();
  if (!box || !(dir[0] || dir[1] || dir[2])) return null;

  // Where the ray enters and leaves the box around all bricks, and through which side it enters.
  let distance = 0;
  let end = Infinity;
  let axis = -1;
  for (let a = 0; a < 3; a++) {
    if (dir[a] === 0) {
      if (origin[a] < box.min[a] || origin[a] >= box.max[a]) return null;
      continue;
    }
    const t1 = (box.min[a] - origin[a]) / dir[a];
    const t2 = (box.max[a] - origin[a]) / dir[a];
    if (Math.min(t1, t2) > distance) {
      distance = Math.min(t1, t2);
      axis = a;
    }
    end = Math.min(end, Math.max(t1, t2));
  }
  if (distance > end) return null;
  // The origin is inside the box: if it is even inside a brick, the side it looks through counts.
  if (axis < 0) axis = [0, 1, 2].reduce((a, b) => (Math.abs(dir[b]) > Math.abs(dir[a]) ? b : a));

  const step = dir.map(Math.sign);
  const cell = [0, 1, 2].map((a) => {
    const c = Math.floor(origin[a] + dir[a] * distance);
    return Math.min(box.max[a] - 1, Math.max(box.min[a], c));
  }) as Vec3;
  // Distance at which the ray enters the next cell on each axis.
  const next = [0, 1, 2].map((a) => (step[a] ? (cell[a] + (step[a] > 0 ? 1 : 0) - origin[a]) / dir[a] : Infinity));

  for (;;) {
    const path = grid.at(...cell);
    if (path !== undefined) {
      const face: Vec3 = [0, 0, 0];
      face[axis] = -step[axis];
      return { path, cell, face, distance };
    }
    axis = next[0] <= next[1] && next[0] <= next[2] ? 0 : next[1] <= next[2] ? 1 : 2;
    cell[axis] += step[axis];
    if (cell[axis] < box.min[axis] || cell[axis] >= box.max[axis]) return null;
    distance = next[axis];
    next[axis] += Math.abs(1 / dir[axis]);
  }
}
