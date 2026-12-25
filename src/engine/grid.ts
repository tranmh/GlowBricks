import { cellIndex, occupiedCells, turnBrick, type CompiledBrick } from './brick.js';
import type { Turn, Vec3 } from './types.js';

/** Height of a layer; a cell is 1 wide. As with real bricks: a plate is 8 LDraw units high, and a stud takes 20 x 20. */
export const LAYER_HEIGHT = 0.4;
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

/** A kind of brick at some turn, with its cells in the forms that are quick to go through. */
interface Kind {
  brick: CompiledBrick;
  /** x, y and z of each occupied cell, one after the other. */
  cells: Int16Array;
  sockets: Int16Array;
  /** 1 where a stud is, indexed like brick.cells. */
  studs: Uint8Array;
}

const kinds = new WeakMap<CompiledBrick, Kind>();
/** `brick` is turned already. */
function kindOf(brick: CompiledBrick): Kind {
  let kind = kinds.get(brick);
  if (!kind) {
    const studs = new Uint8Array(brick.cells.length);
    for (const s of brick.studs) studs[cellIndex(brick.size, ...s)] = 1;
    kinds.set(brick, (kind = { brick, cells: Int16Array.from(occupiedCells(brick).flat()), sockets: Int16Array.from(brick.sockets.flat()), studs }));
  }
  return kind;
}

/**
 * Many bricks as lists of numbers, such as a build with everything inside. They can be put into a grid without an
 * object and a name for each, which for millions of them would take gigabytes.
 */
export interface Mass {
  count: number;
  /** All kinds at all turns that occur, and for each brick its place in that list. */
  bricks: readonly CompiledBrick[];
  brick: ArrayLike<number>;
  /** Three numbers for each brick: its lowest corner. */
  pos: ArrayLike<number>;
  /** What follows the name of the group in the path of a brick: '' or '/p3/p7'. */
  tail(i: number): string;
}

const NO_TAIL = () => '';
export function massOf(items: readonly Placed[]): Mass {
  const bricks: CompiledBrick[] = [];
  const places = new Map<CompiledBrick, number>();
  const brick = items.map((item) => {
    const turned = turnBrick(item.brick, item.rot);
    let place = places.get(turned);
    if (place === undefined) places.set(turned, (place = bricks.push(turned) - 1));
    return place;
  });
  return { count: items.length, bricks, brick, pos: items.flatMap((item) => item.pos), tail: NO_TAIL };
}

/** What was added at once and can be removed again: a brick, or an own piece of a build with all bricks inside. */
interface Group {
  name: string;
  /** The number of its first brick; the others follow. */
  first: number;
  count: number;
  tail(i: number): string;
  min: Vec3;
  /** Not included. */
  max: Vec3;
}

/** Chunks of 16 x 16 x 16 cells, so that a model may lie anywhere, also at negative x and y. */
const chunkKey = (x: number, y: number, z: number): number => ((z >> 4) + 4096) * 2 ** 32 + ((y >> 4) + 32768) * 65536 + ((x >> 4) + 32768);
const inChunk = (x: number, y: number, z: number): number => (x & 15) | ((y & 15) << 4) | ((z & 15) << 8);
const EMPTY_CHUNK = new Int32Array(4096);

/** So many overlaps are told apart. A build with more is broken beyond repair, and a list of millions would not help. */
const MAX_OVERLAPS = 100_000;

/**
 * Which brick is in which cell. Overlapping bricks can be added, since a model whose child build has
 * changed must still be shown; a shared cell then belongs to the brick that was added first.
 *
 * Bricks have numbers from 1 on in the order in which they were added. Their paths are put together when somebody asks.
 */
export class Grid {
  /** Cells hold the number of the brick; 0 is empty. */
  private readonly chunks = new Map<number, Int32Array>();
  private readonly kinds: Kind[] = [];
  private readonly places = new Map<CompiledBrick, number>();
  /** For each number the place in `kinds`, and the lowest corner. */
  private kind = new Uint32Array(16);
  private pos = new Int16Array(48);
  /** The next number. */
  private next = 1;
  private count = 0;
  /** In the order of their numbers, removed ones included. */
  private readonly list: Group[] = [];
  private readonly groups = new Map<string, Group>();
  private box: { min: Vec3; max: Vec3 } | null | undefined;
  private clashes = false;

  constructor(items: Iterable<Placed> = []) {
    for (const item of items) this.add(item);
  }

  /** Number of bricks. */
  get size(): number {
    return this.count;
  }

  /** Whether something was added under this name. */
  has(name: string): boolean {
    return this.groups.has(name);
  }

  /** The chunk that was used last: most neighbours are in the same one. */
  private lastKey = -1;
  private lastChunk: Int32Array = EMPTY_CHUNK;

  private read(x: number, y: number, z: number): number {
    const key = chunkKey(x, y, z);
    if (key !== this.lastKey) {
      this.lastKey = key;
      this.lastChunk = this.chunks.get(key) ?? EMPTY_CHUNK;
    }
    return this.lastChunk[inChunk(x, y, z)];
  }

  private write(x: number, y: number, z: number, value: number): void {
    const key = chunkKey(x, y, z);
    if (key !== this.lastKey || this.lastChunk === EMPTY_CHUNK) {
      let chunk = this.chunks.get(key);
      if (!chunk) this.chunks.set(key, (chunk = new Int32Array(4096)));
      this.lastKey = key;
      this.lastChunk = chunk;
    }
    this.lastChunk[inChunk(x, y, z)] = value;
  }

  /** The number of the brick in a cell, or 0. */
  numberAt(x: number, y: number, z: number): number {
    return this.read(x, y, z);
  }

  private groupOf(number: number): Group {
    let [low, high] = [0, this.list.length - 1];
    while (low < high) {
      const middle = (low + high + 1) >> 1;
      if (this.list[middle].first <= number) low = middle;
      else high = middle - 1;
    }
    return this.list[low];
  }

  pathOf(number: number): string {
    const group = this.groupOf(number);
    return group.name + group.tail(number - group.first);
  }

  /** The brick in a cell. */
  at(x: number, y: number, z: number): string | undefined {
    const number = this.read(x, y, z);
    return number ? this.pathOf(number) : undefined;
  }

  /** The bricks that `item` would overlap, each with one shared cell. */
  collisions(item: Placed, ignore?: ReadonlySet<string>): Overlap[] {
    const found = new Map<string, Overlap>();
    const { cells } = kindOf(turnBrick(item.brick, item.rot));
    for (let c = 0; c < cells.length; c += 3) {
      const cell: Vec3 = [item.pos[0] + cells[c], item.pos[1] + cells[c + 1], item.pos[2] + cells[c + 2]];
      const other = this.at(...cell);
      if (other === undefined || other === item.path || found.has(other) || ignore?.has(other)) continue;
      found.set(other, { a: other, b: item.path, cell });
    }
    return [...found.values()];
  }

  /** Whether all of it would be in empty cells. */
  fits({ count, bricks, brick, pos }: Mass, [dx, dy, dz]: Readonly<Vec3>): boolean {
    const forms = bricks.map(kindOf);
    for (let i = 0; i < count; i++) {
      const { cells } = forms[brick[i]];
      const [x, y, z] = [pos[i * 3] + dx, pos[i * 3 + 1] + dy, pos[i * 3 + 2] + dz];
      for (let c = 0; c < cells.length; c += 3) if (this.read(x + cells[c], y + cells[c + 1], z + cells[c + 2])) return false;
    }
    return true;
  }

  /** Adds a brick and returns the bricks that it overlaps. */
  add(item: Placed): Overlap[] {
    return this.addMass(item.path, massOf([item]));
  }

  /**
   * Adds bricks under one name, all of them or those from `from` up to `to`, moved by `by`. Returns which of them
   * overlap others or each other.
   */
  addMass(name: string, mass: Mass, by: Readonly<Vec3> = [0, 0, 0], from = 0, to = mass.count): Overlap[] {
    if (this.groups.has(name)) throw new Error(`"${name}" is in the grid already`);
    const { bricks, brick, pos } = mass;
    const first = this.next;
    const count = to - from;
    this.reserve(first + count);
    const places = bricks.map((b) => {
      let place = this.places.get(b);
      if (place === undefined) this.places.set(b, (place = this.kinds.push(kindOf(b)) - 1));
      return place;
    });
    const group: Group = {
      name, first, count,
      tail: from ? (i) => mass.tail(from + i) : mass.tail,
      min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity],
    };
    this.list.push(group);
    this.groups.set(name, group);
    this.next += count;
    this.count += count;
    this.box = undefined;

    const overlaps: Overlap[] = [];
    const { min, max } = group;
    /** What the current brick overlaps. */
    const others: number[] = [];
    for (let i = from, number = first; i < to; i++, number++) {
      const place = places[brick[i]];
      const { cells, brick: { size } } = this.kinds[place];
      const [x, y, z] = [pos[i * 3] + by[0], pos[i * 3 + 1] + by[1], pos[i * 3 + 2] + by[2]];
      this.kind[number] = place;
      this.pos[number * 3] = x;
      this.pos[number * 3 + 1] = y;
      this.pos[number * 3 + 2] = z;
      if (x < min[0]) min[0] = x;
      if (y < min[1]) min[1] = y;
      if (z < min[2]) min[2] = z;
      if (x + size[0] > max[0]) max[0] = x + size[0];
      if (y + size[1] > max[1]) max[1] = y + size[1];
      if (z + size[2] > max[2]) max[2] = z + size[2];
      if (others.length) others.length = 0;
      for (let c = 0; c < cells.length; c += 3) {
        const [cx, cy, cz] = [x + cells[c], y + cells[c + 1], z + cells[c + 2]];
        const other = this.read(cx, cy, cz);
        if (!other) this.write(cx, cy, cz, number);
        else if (!others.includes(other)) {
          others.push(other);
          this.clashes = true;
          if (overlaps.length < MAX_OVERLAPS) overlaps.push({ a: this.pathOf(other), b: this.pathOf(number), cell: [cx, cy, cz] });
        }
      }
    }
    return overlaps;
  }

  private reserve(size: number): void {
    if (size <= this.kind.length) return;
    const room = Math.max(size, Math.min(this.kind.length * 2, this.kind.length + 1_000_000));
    const { kind, pos } = this;
    this.kind = new Uint32Array(room);
    this.kind.set(kind);
    this.pos = new Int16Array(room * 3);
    this.pos.set(pos);
  }

  /** Takes the empty ones of its cells. */
  private claim({ first, count }: Group): void {
    for (let n = first; n < first + count; n++) {
      const { cells } = this.kinds[this.kind[n]];
      const [x, y, z] = [this.pos[n * 3], this.pos[n * 3 + 1], this.pos[n * 3 + 2]];
      for (let c = 0; c < cells.length; c += 3) {
        if (!this.read(x + cells[c], y + cells[c + 1], z + cells[c + 2])) this.write(x + cells[c], y + cells[c + 1], z + cells[c + 2], n);
      }
    }
  }

  /** Removes what was added under this name. */
  remove(name: string): boolean {
    const group = this.groups.get(name);
    if (!group) return false;
    const { first, count } = group;
    for (let n = first; n < first + count; n++) {
      const { cells } = this.kinds[this.kind[n]];
      const [x, y, z] = [this.pos[n * 3], this.pos[n * 3 + 1], this.pos[n * 3 + 2]];
      for (let c = 0; c < cells.length; c += 3) {
        if (this.read(x + cells[c], y + cells[c + 1], z + cells[c + 2]) === n) this.write(x + cells[c], y + cells[c + 1], z + cells[c + 2], 0);
      }
    }
    this.groups.delete(name);
    this.count -= count;
    this.box = undefined;
    // The freed cells may be part of another brick that was added later.
    if (this.clashes) for (const other of this.groups.values()) this.claim(other);
    return true;
  }

  /** The same without some of the names. */
  without(names: ReadonlySet<string>): Grid {
    const out = new Grid();
    out.reserve(this.next);
    for (const { name, first, count, tail } of this.groups.values()) {
      if (names.has(name)) continue;
      const bricks = this.kinds.map((k) => k.brick);
      out.addMass(name, { count, bricks, brick: this.kind.subarray(first, first + count), pos: this.pos.subarray(first * 3, (first + count) * 3), tail });
    }
    return out;
  }

  /** Lowest and highest cell of the space that the bricks take, `max` not included, or null if there are none. */
  bounds(): { min: Vec3; max: Vec3 } | null {
    if (this.box !== undefined) return this.box;
    let box: { min: Vec3; max: Vec3 } | null = null;
    for (const { count, min, max } of this.groups.values()) {
      if (!count) continue;
      box ??= { min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity] };
      for (let a = 0; a < 3; a++) {
        box.min[a] = Math.min(box.min[a], min[a]);
        box.max[a] = Math.max(box.max[a], max[a]);
      }
    }
    return (this.box = box);
  }

  /** The numbers of the bricks whose studs hold the given one from below, and whether it stands on the ground. */
  private below(n: number, visit: (number: number, x: number, y: number, z: number) => void): boolean {
    let grounded = false;
    const { sockets } = this.kinds[this.kind[n]];
    for (let s = 0; s < sockets.length; s += 3) {
      const x = this.pos[n * 3] + sockets[s];
      const y = this.pos[n * 3 + 1] + sockets[s + 1];
      const z = this.pos[n * 3 + 2] + sockets[s + 2];
      if (z === 0) grounded = true;
      else if (this.studAt(x, y, z - 1)) visit(this.read(x, y, z - 1), x, y, z);
    }
    return grounded;
  }

  /** Whether there is a stud on top of this cell. */
  studAt(x: number, y: number, z: number): boolean {
    const n = this.read(x, y, z);
    if (!n) return false;
    const { brick, studs } = this.kinds[this.kind[n]];
    return studs[cellIndex(brick.size, x - this.pos[n * 3], y - this.pos[n * 3 + 1], z - this.pos[n * 3 + 2])] === 1;
  }

  /** For each name the ones that it is connected to, above and below, and those that stand on the ground. */
  connections(): { links: Map<string, Set<string>>; grounded: Set<string> } {
    const links = new Map<string, Set<string>>();
    const grounded = new Set<string>();
    const groupOf = new Uint32Array(this.next);
    this.list.forEach(({ first, count }, g) => groupOf.fill(g, first, first + count));
    for (const name of this.groups.keys()) links.set(name, new Set());
    for (const { name, first, count } of this.groups.values()) {
      const mine = groupOf[first];
      const own = links.get(name)!;
      let last = mine;
      const visit = (number: number) => {
        const group = groupOf[number];
        if (group === mine || group === last) return;
        last = group;
        const other = this.list[group].name;
        own.add(other);
        links.get(other)!.add(name);
      };
      for (let n = first; n < first + count; n++) if (this.below(n, visit)) grounded.add(name);
    }
    return { links, grounded };
  }

  /** The bricks that no chain of connections holds to the ground, in the order in which they were added. */
  loose(): string[] {
    // Everything that is connected gets the same root; 0 is the ground.
    const roots = new Int32Array(this.next);
    for (let n = 0; n < roots.length; n++) roots[n] = n;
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
    let current = 0;
    const visit = (other: number) => join(current, other);
    for (const { first, count } of this.groups.values()) {
      for (current = first; current < first + count; current++) if (this.below(current, visit)) join(current, 0);
    }
    const out: string[] = [];
    for (const { name, first, count, tail } of this.groups.values()) {
      for (let i = 0; i < count; i++) if (root(first + i) !== 0) out.push(name + tail(i));
    }
    return out;
  }

  /** For each number 1 if the brick has studs and each one is in a socket: nobody can see them. */
  covered(): Uint8Array {
    const left = new Int32Array(this.next);
    const out = new Uint8Array(this.next);
    for (const { first, count } of this.groups.values()) for (let n = first; n < first + count; n++) left[n] = this.kinds[this.kind[n]].brick.studs.length;
    let current = 0;
    const visit = (other: number, x: number, y: number, z: number) => {
      // Of overlapping bricks only one counts, or a stud would be covered twice.
      if (other === current || this.read(x, y, z) !== current) return;
      if (--left[other] === 0) out[other] = 1;
    };
    for (const { first, count } of this.groups.values()) for (current = first; current < first + count; current++) this.below(current, visit);
    return out;
  }

  /** The paths of the bricks for which covered() is 1. */
  coveredStuds(): Set<string> {
    const out = new Set<string>();
    this.covered().forEach((on, n) => on && out.add(this.pathOf(n)));
    return out;
  }
}

/** Lets bricks fall from above, as a group: see dropMass(). */
export const dropLayer = (grid: Grid, items: readonly Placed[], ignore?: ReadonlySet<string>): number => dropMass(grid, massOf(items), [0, 0], ignore);

/**
 * Lets bricks fall from above, as a group, and returns by how many layers to raise them so that they rest
 * on the first thing below, or on the ground. Their own z counts from the lowest layer of the group.
 */
export function dropMass(grid: Grid, { count, bricks, brick, pos }: Mass, [dx, dy]: readonly [number, number], ignore?: ReadonlySet<string>): number {
  const box = grid.bounds();
  if (!box || box.max[2] <= 0) return 0;
  // What a column hits first is its lowest cell, on the highest one of the grid.
  const lowest = new Map<number, number>();
  const forms = bricks.map(kindOf);
  for (let i = 0; i < count; i++) {
    const { cells } = forms[brick[i]];
    for (let c = 0; c < cells.length; c += 3) {
      const [x, y, z] = [pos[i * 3] + cells[c] + dx, pos[i * 3 + 1] + cells[c + 1] + dy, pos[i * 3 + 2] + cells[c + 2]];
      if (x < box.min[0] || y < box.min[1] || x >= box.max[0] || y >= box.max[1]) continue;
      const key = (x - box.min[0]) * 65536 + (y - box.min[1]);
      if (!(lowest.get(key)! <= z)) lowest.set(key, z);
    }
  }
  let layer = 0;
  for (const [key, low] of lowest) {
    const x = Math.floor(key / 65536) + box.min[0];
    const y = (key % 65536) + box.min[1];
    // Only what would raise it further.
    for (let z = box.max[2] - 1; z >= low + layer; z--) {
      const n = grid.numberAt(x, y, z);
      if (!n || ignore?.has(grid.pathOf(n))) continue;
      layer = z + 1 - low;
      break;
    }
  }
  return layer;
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
