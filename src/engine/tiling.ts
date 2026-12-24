/** A rectangle of cells, seen from above. */
export interface Rect {
  x: number;
  y: number;
  w: number;
  d: number;
}
export interface Area {
  w: number;
  d: number;
  /** Cells to cover, indexed x + w * y. */
  cells: Uint8Array;
}

/** The connected parts of the cells for which `key` gives the same text, with the lowest corner of each. */
export function areasOf(w: number, d: number, key: (x: number, y: number) => string | null): { key: string; x: number; y: number; area: Area }[] {
  const seen = new Uint8Array(w * d);
  const out: { key: string; x: number; y: number; area: Area }[] = [];
  for (let start = 0; start < w * d; start++) {
    const name = seen[start] ? null : key(start % w, Math.floor(start / w));
    if (name === null) continue;
    const cells: [number, number][] = [[start % w, Math.floor(start / w)]];
    seen[start] = 1;
    for (let i = 0; i < cells.length; i++) {
      const [x, y] = cells[i];
      for (const [nx, ny] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]] as const) {
        if (nx < 0 || ny < 0 || nx >= w || ny >= d || seen[nx + w * ny] || key(nx, ny) !== name) continue;
        seen[nx + w * ny] = 1;
        cells.push([nx, ny]);
      }
    }
    const [x0, y0] = [Math.min(...cells.map((c) => c[0])), Math.min(...cells.map((c) => c[1]))];
    const area: Area = { w: Math.max(...cells.map((c) => c[0])) - x0 + 1, d: Math.max(...cells.map((c) => c[1])) - y0 + 1, cells: new Uint8Array(0) };
    area.cells = new Uint8Array(area.w * area.d);
    for (const [x, y] of cells) area.cells[x - x0 + area.w * (y - y0)] = 1;
    out.push({ key: name, x: x0, y: y0, area });
  }
  return out;
}

class Cover {
  readonly rects: Rect[] = [];
  /** Number of the rectangle in each cell, 0 = none. */
  readonly owner: Int32Array;

  constructor(private readonly area: Area) {
    this.owner = new Int32Array(area.w * area.d);
  }

  private fits(x: number, y: number, w: number, d: number): boolean {
    if (x + w > this.area.w || y + d > this.area.d) return false;
    for (let j = y; j < y + d; j++) {
      for (let i = x; i < x + w; i++) {
        const at = i + this.area.w * j;
        if (!this.area.cells[at] || this.owner[at]) return false;
      }
    }
    return true;
  }

  /** Puts as many rectangles of this size as fit, from front to back, at the places that `where` accepts. */
  fill(w: number, d: number, where: (x: number, y: number) => boolean = () => true): void {
    for (let y = 0; y < this.area.d; y++) for (let x = 0; x < this.area.w; x++) if (where(x, y)) this.put(x, y, w, d);
  }

  put(x: number, y: number, w: number, d: number): boolean {
    if (!this.fits(x, y, w, d)) return false;
    this.rects.push({ x, y, w, d });
    for (let j = y; j < y + d; j++) this.owner.fill(this.rects.length, x + this.area.w * j, x + w + this.area.w * j);
    return true;
  }

  complete(): boolean {
    return this.owner.every((o, i) => o > 0 || !this.area.cells[i]);
  }

  /** Joints that lie right above a joint of the layer below, in cells. */
  aligned(below: (x: number, y: number) => string | undefined): number {
    const { w, d, cells } = this.area;
    let count = 0;
    const check = (x: number, y: number, nx: number, ny: number) => {
      if (nx >= w || ny >= d) return;
      const [a, b] = [x + w * y, nx + w * ny];
      if (!cells[a] || !cells[b] || this.owner[a] === this.owner[b]) return;
      const [p, q] = [below(x, y), below(nx, ny)];
      if (p !== undefined && q !== undefined && p !== q) count++;
    };
    for (let y = 0; y < d; y++) {
      for (let x = 0; x < w; x++) {
        check(x, y, x + 1, y);
        check(x, y, x, y + 1);
      }
    }
    return count;
  }
}

/** A joint above a joint is as bad as this many bricks more. */
const JOINT_COST = 2;

/**
 * Covers an area with rectangles of the given sizes (long x short, largest first, 1x1 included), greedily.
 * Of the possible directions and starting points it takes the one with the fewest pieces and the fewest
 * joints above joints of the layer below; of equally good ones the first, which runs along x from the left.
 */
export function mergeArea(area: Area, sizes: readonly (readonly [long: number, short: number])[], below: (x: number, y: number) => string | undefined): Rect[] {
  let best: Rect[] = [];
  let lowest = Infinity;
  for (const alongX of [true, false]) {
    for (let start = 0; start < 8; start++) {
      const [p, q] = [start % 4, Math.floor(start / 4)];
      const cover = new Cover(area);
      for (const [long, short] of sizes) {
        const [w, d] = alongX ? [long, short] : [short, long];
        const [px, py] = alongX ? [p, q] : [q, p];
        cover.fill(w, d, (x, y) => (x - px) % w === 0 && (y - py) % d === 0);
        cover.fill(w, d);
        if (w !== d) cover.fill(d, w);
      }
      const cost = cover.rects.length + JOINT_COST * cover.aligned(below);
      if (cost < lowest) [best, lowest] = [cover.rects, cost];
    }
  }
  return best;
}

/** Covers an area with rectangles of one size, turned where necessary, or null if that does not work out. */
export function tileArea(area: Area, w: number, d: number): Rect[] | null {
  for (const [a, b] of w === d ? [[w, d]] : [[w, d], [d, w]]) {
    const cover = new Cover(area);
    for (let y = 0; y < area.d; y++) {
      for (let x = 0; x < area.w; x++) if (!cover.put(x, y, a, b) && a !== b) cover.put(x, y, b, a);
    }
    if (cover.complete()) return cover.rects;
  }
  return null;
}

/**
 * Lengths that fill `length` with pieces of `full`, the first one `shift` long if that is not 0, and the
 * rest with the longest that `exists`; `full` is asked for as well. null if something remains.
 */
export function courseOf(length: number, full: number, shift: number, exists: (l: number) => boolean): number[] | null {
  const out: number[] = [];
  const cut = (rest: number): boolean => {
    while (rest > 0) {
      let l = Math.min(rest, full);
      while (l > 0 && !exists(l)) l--;
      if (!l) return false;
      out.push(l);
      rest -= l;
    }
    return true;
  };
  const first = Math.min(shift, length);
  return cut(first) && cut(length - first) ? out : null;
}
