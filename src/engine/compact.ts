import { compileBrick, turnBrick } from './brick.js';
import { isColor, resolveColor } from './color.js';
import { type Mass } from './grid.js';
import { EFFECTS, LIMITS } from './limits.js';
import { addTurns } from './parts.js';
import { expandBricks, findHead, headOf, measurer, MISSING_BRICK, ownPieces, partsOf, type FlatPiece, type Library, type Measures, type Parts } from './resolve.js';
import type { BrickDef, BuildDef, Turn, Vec3 } from './types.js';

/**
 * All bricks of a build like resolveBuild().pieces and in the same order, but as lists of numbers: with hundreds of
 * thousands of bricks an object and a path for each would take seconds to make and hundreds of megabytes.
 */
export interface CompactBuild {
  count: number;
  /** Lowest corner and extent. */
  origin: Vec3;
  size: Vec3;
  /** The kinds of bricks, and for each brick its place in that list. */
  defs: BrickDef[];
  def: Uint16Array;
  /** Three numbers for each brick. */
  pos: Int16Array;
  rot: Uint8Array;
  /** 0xrrggbb. */
  color: Uint32Array;
  accent: Uint32Array;
  /** 0xrrggbb, or -1 for the own colour. */
  glowColor: Int32Array;
  /** 0 to 255. */
  glow: Uint8Array;
  /** Place in EFFECTS. */
  effect: Uint8Array;
  /** 0 to 255, the same on all pages, so that not everything flickers at once. */
  phase: Uint8Array;
  /** For each brick the own piece of the build that it belongs to: a place in `ids`. */
  own: Uint16Array;
  ids: string[];
  /** What it was made from. */
  parts: Parts;
  paths: Paths;
}

/** Bricks that follow each other in the order of a resolved build: from the first one up to the second, not included. */
export type Span = readonly [from: number, to: number];

/**
 * Finds the bricks under a path, and the path of a brick, by counting: what is under a piece always follows each other
 * in the order of the resolved build.
 */
export class Paths {
  readonly count: number;
  /** For each build where its pieces begin, counted from its own first brick, and at last its end. */
  private readonly starts = new Map<BuildDef, Float64Array>();
  /** Only where a build leads back to itself, so that what is inside depends on where one begins. */
  private readonly listed: { paths: string[]; spans: Map<string, Span> } | null = null;

  constructor(
    readonly root: BuildDef,
    private readonly parts: Parts,
    lib: Library,
  ) {
    const { count, cyclic } = measurer(lib)(headOf(root));
    this.count = Math.min(count, LIMITS.resolvedPieces);
    if (!cyclic) return;
    const paths = expandBricks(root, lib).map((p) => p.path);
    const spans = new Map<string, Span>();
    paths.forEach((path, i) => {
      for (let end = path.indexOf('/'); ; end = path.indexOf('/', end + 1)) {
        const key = end < 0 ? path : path.slice(0, end);
        spans.set(key, [spans.get(key)?.[0] ?? i, i + 1]);
        if (end < 0) break;
      }
    });
    this.listed = { paths, spans };
  }

  private startsOf(def: BuildDef): Float64Array {
    let starts = this.starts.get(def);
    if (!starts) {
      starts = new Float64Array(def.pieces.length + 1);
      def.pieces.forEach(({ build }, i) => {
        const inside = build === undefined ? undefined : this.parts.builds.get(build);
        starts![i + 1] = starts![i] + (inside ? this.startsOf(inside).at(-1)! : 1);
      });
      this.starts.set(def, starts);
    }
    return starts;
  }

  /** The bricks of piece `i` of `def`, whose own first brick is `from` and whose path is `path`. */
  span(def: BuildDef, i: number, from: number, path: string): Span {
    if (this.listed) return this.listed.spans.get(path) ?? [0, 0];
    const starts = this.startsOf(def);
    return [Math.min(this.count, from + starts[i]), Math.min(this.count, from + starts[i + 1])];
  }

  /** What is inside piece `i` of `def`; undefined for a brick, which also stands for a build that does not exist. */
  inside(def: BuildDef, i: number, [from]: Span, path: string): BuildDef | undefined {
    const { build } = def.pieces[i];
    return build === undefined || this.listed?.paths[from] === path ? undefined : this.parts.builds.get(build);
  }

  at(brick: number): string {
    if (this.listed) return this.listed.paths[brick];
    let def = this.root;
    let left = brick;
    for (let path = ''; ; path += '/') {
      const starts = this.startsOf(def);
      let [low, high] = [0, def.pieces.length - 1];
      while (low < high) {
        const middle = (low + high + 1) >> 1;
        if (starts[middle] <= left) low = middle;
        else high = middle - 1;
      }
      const { id, build } = def.pieces[low];
      path += id;
      const inside = build === undefined ? undefined : this.parts.builds.get(build);
      if (!inside) return path;
      left -= starts[low];
      def = inside;
    }
  }
}

const NO_EFFECT = 255;
type Arrays = Pick<CompactBuild, 'def' | 'pos' | 'rot' | 'color' | 'accent' | 'glowColor' | 'glow' | 'effect' | 'phase'> & Measures;

const numberOf = (color: string): number => {
  // What is not a colour is reported by the checks, which must get that far.
  if (!isColor(color)) return 0x808080;
  const [red, green, blue] = resolveColor(color);
  return (red << 16) | (green << 8) | blue;
};

function hash(text: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 0x01000193);
  return (h ^ (h >>> 8) ^ (h >>> 16) ^ (h >>> 24)) & 255;
}

export function compactBuild(build: BuildDef, lib: Library): CompactBuild {
  const defs: BrickDef[] = [];
  const places = new Map<BrickDef, number>();
  const placeOf = (def: BrickDef): number => {
    let place = places.get(def);
    if (place === undefined) places.set(def, (place = defs.push(def) - 1));
    return place;
  };
  const colors = new Map<string, number>();
  const colorOf = (color: string): number => {
    let rgb = colors.get(color);
    if (rgb === undefined) colors.set(color, (rgb = numberOf(color)));
    return rgb;
  };
  const measure = measurer(lib);
  if (measure(headOf(build)).cyclic) {
    // As a plain list of bricks, in which nothing leads back.
    const flat = expandBricks(build, lib).map(({ brickId, path, ...piece }, i) => ({ ...piece, id: `p${i}`, brick: brickId }));
    const known: Library = { brick: (id) => lib.brick(id) ?? (id === MISSING_BRICK.id ? MISSING_BRICK : undefined), build: () => undefined };
    return { ...compactBuild({ ...build, pieces: flat }, known), own: ownPieces(build, lib), ids: build.pieces.map((p) => p.id), ...origins(build, lib) };
  }
  const open = new Set([build.id]);
  const done = new Map<string, Arrays>();

  const fill = (def: BuildDef, own?: Uint16Array): Arrays => {
    const measures = measure(headOf(def));
    const n = Math.min(measures.count, LIMITS.resolvedPieces);
    const out: Arrays = {
      ...measures,
      def: new Uint16Array(n), pos: new Int16Array(n * 3), rot: new Uint8Array(n),
      color: new Uint32Array(n), accent: new Uint32Array(n), glowColor: new Int32Array(n),
      glow: new Uint8Array(n), effect: new Uint8Array(n), phase: new Uint8Array(n),
    };
    let at = 0;
    for (let p = 0; p < def.pieces.length && at < n; p++) {
      const piece = def.pieces[p];
      const { pos, rot = 0 } = piece;
      const from = at;
      const phase = hash(piece.id);
      const glow = Math.round((piece.glow ?? 0) * 255);
      const effect = piece.effect === undefined ? NO_EFFECT : EFFECTS.indexOf(piece.effect);
      const glowColor = piece.glowColor === undefined ? -1 : colorOf(piece.glowColor);
      const inside = piece.build === undefined || open.has(piece.build) ? undefined : findHead(lib, piece.build) && lib.build(piece.build);
      if (!inside) {
        const known = piece.build === undefined ? lib.brick(piece.brick ?? '') : undefined;
        const brick = known ?? MISSING_BRICK;
        out.def[at] = placeOf(brick);
        out.pos.set(pos, at * 3);
        out.rot[at] = rot;
        out.color[at] = colorOf((known && piece.color) ?? brick.color);
        out.accent[at] = colorOf((known && piece.accent) ?? brick.accent);
        out.glowColor[at] = known ? glowColor : -1;
        out.glow[at] = known ? glow : 0;
        out.effect[at] = known ? effect : NO_EFFECT;
        out.phase[at] = phase;
        at++;
      } else {
        let child = done.get(inside.id);
        if (!child) {
          open.add(inside.id);
          done.set(inside.id, (child = fill(inside)));
          open.delete(inside.id);
        }
        const { origin, size } = child;
        for (let i = 0; i < child.def.length && at < n; i++, at++) {
          const own = defs[child.def[i]].size;
          const odd = child.rot[i] % 2;
          const [w, d] = [own[odd], own[1 - odd]];
          const x = child.pos[i * 3] - origin[0];
          const y = child.pos[i * 3 + 1] - origin[1];
          // The lowest corner of the brick after the build around it was turned.
          out.pos[at * 3] = pos[0] + (rot === 0 ? x : rot === 1 ? size[1] - y - d : rot === 2 ? size[0] - x - w : y);
          out.pos[at * 3 + 1] = pos[1] + (rot === 0 ? y : rot === 1 ? x : rot === 2 ? size[1] - y - d : size[0] - x - w);
          out.pos[at * 3 + 2] = pos[2] + child.pos[i * 3 + 2] - origin[2];
          out.def[at] = child.def[i];
          out.rot[at] = addTurns(child.rot[i] as Turn, rot);
          out.color[at] = child.color[i];
          out.accent[at] = child.accent[i];
          out.glowColor[at] = glowColor < 0 ? child.glowColor[i] : glowColor;
          out.glow[at] = Math.max(child.glow[i], glow);
          out.effect[at] = effect === NO_EFFECT ? child.effect[i] : effect;
          out.phase[at] = (child.phase[i] * 31 + phase) & 255;
        }
      }
      own?.fill(p, from, at);
    }
    return out;
  };

  const own = new Uint16Array(Math.min(measure(headOf(build)).count, LIMITS.resolvedPieces));
  const all = fill(build, own);
  for (let i = 0; i < all.effect.length; i++) if (all.effect[i] === NO_EFFECT) all.effect[i] = 0;
  const { origin, size, def, pos, rot, color, accent, glowColor, glow, effect, phase } = all;
  return { count: def.length, origin, size, defs, def, pos, rot, color, accent, glowColor, glow, effect, phase, own, ids: build.pieces.map((p) => p.id), ...origins(build, lib) };
}

function origins(build: BuildDef, lib: Library): Pick<CompactBuild, 'parts' | 'paths'> {
  const parts = partsOf(build.pieces, lib);
  return { parts, paths: new Paths(build, parts, lib) };
}

const hex = (rgb: number): string => `#${rgb.toString(16).padStart(6, '0')}`;

/** One of the bricks as an object. Whether its studs are hidden is not known here. */
export function pieceAt({ defs, def, pos, rot, color, accent, glow, glowColor, effect, paths }: CompactBuild, i: number): FlatPiece {
  return {
    path: paths.at(i), brickId: defs[def[i]].id, pos: [pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]], rot: rot[i] as Turn,
    color: hex(color[i]), accent: hex(accent[i]), glow: glow[i] / 255,
    ...(glowColor[i] < 0 ? {} : { glowColor: hex(glowColor[i]) }),
    effect: EFFECTS[effect[i]], studsHidden: false,
  };
}

/** For a grid. */
export function massOfBuild({ count, defs, def, rot, pos, paths }: CompactBuild): Mass {
  const brick = new Uint32Array(count);
  for (let i = 0; i < count; i++) brick[i] = def[i] * 4 + rot[i];
  return {
    count, brick, pos,
    bricks: defs.flatMap((d) => ([0, 1, 2, 3] as const).map((r) => turnBrick(compileBrick(d), r))),
    tail: (i) => {
      const path = paths.at(i);
      const end = path.indexOf('/');
      return end < 0 ? '' : path.slice(end);
    },
  };
}

/** Some of the bricks, in the same order. `paths` stays that of the whole build. */
export function selectBricks(build: CompactBuild, keep: (i: number) => boolean): CompactBuild {
  const chosen = new Uint32Array(build.count);
  let count = 0;
  for (let i = 0; i < build.count; i++) if (keep(i)) chosen[count++] = i;
  const pick = <T extends Uint8Array | Uint16Array | Uint32Array | Int32Array>(from: T): T => {
    const to = new (from.constructor as new (n: number) => T)(count);
    for (let i = 0; i < count; i++) to[i] = from[chosen[i]];
    return to;
  };
  const pos = new Int16Array(count * 3);
  for (let i = 0; i < count; i++) for (let a = 0; a < 3; a++) pos[i * 3 + a] = build.pos[chosen[i] * 3 + a];
  const out: CompactBuild = {
    ...build, count, pos,
    def: pick(build.def), rot: pick(build.rot), color: pick(build.color), accent: pick(build.accent), glowColor: pick(build.glowColor),
    glow: pick(build.glow), effect: pick(build.effect), phase: pick(build.phase), own: pick(build.own),
  };
  return { ...out, ...boxOfBricks(out, [0, count]) };
}

/** Lowest corner and extent of some bricks. */
export function boxOfBricks({ defs, def, rot, pos }: CompactBuild, [from, to]: Span): { origin: Vec3; size: Vec3 } {
  if (to <= from) return { origin: [0, 0, 0], size: [0, 0, 0] };
  const min: Vec3 = [Infinity, Infinity, Infinity];
  const max: Vec3 = [-Infinity, -Infinity, -Infinity];
  for (let i = from; i < to; i++) {
    const { size } = defs[def[i]];
    for (let a = 0; a < 3; a++) {
      const low = pos[i * 3 + a];
      const high = low + size[a < 2 && rot[i] % 2 ? 1 - a : a];
      if (low < min[a]) min[a] = low;
      if (high > max[a]) max[a] = high;
    }
  }
  return { origin: min, size: [max[0] - min[0], max[1] - min[1], max[2] - min[2]] };
}

/** What can be seen of a brick from outside of the build. */
export const SEEN = { all: 0, withoutStuds: 1, nothing: 2 } as const;

/** Beyond this number of cells nothing is left out. Only a working copy can be so large. */
const MAX_CELLS = 2 ** 26;

const fillsItsBox = ({ parts, size }: BrickDef): boolean =>
  parts.some((p) => p.kind === 'box' && p.pos.every((v) => v === 0) && p.size.every((v, a) => v === size[a] * (a < 2 ? 2 : 1)));

/** For each brick one of SEEN. A brick with solid boxes on all sides cannot be seen, which is most of a massive model. */
export function seenBricks({ count, origin, size, defs, def, pos, rot }: CompactBuild): Uint8Array {
  const out = new Uint8Array(count);
  // One empty cell all around, so that there is always a neighbour.
  const [w, d, h] = [size[0] + 2, size[1] + 2, size[2] + 2];
  if (w * d * h > MAX_CELLS) return out;
  /** 1: something is there, 2: it is a solid box. */
  const cells = new Uint8Array(w * d * h);
  const solid = defs.map(fillsItsBox);
  const compiled = defs.map((brick) => ([0, 1, 2, 3] as const).map((r) => turnBrick(compileBrick(brick), r)));
  const cellOf = (i: number) => pos[i * 3] - origin[0] + 1 + w * (pos[i * 3 + 1] - origin[1] + 1 + d * (pos[i * 3 + 2] - origin[2] + 1));

  for (let i = 0; i < count; i++) {
    const brick = compiled[def[i]][rot[i]];
    const [bw, bd, bh] = brick.size;
    const from = cellOf(i);
    const full = solid[def[i]];
    for (let z = 0, c = 0; z < bh; z++) {
      for (let y = 0; y < bd; y++) {
        const row = from + w * (y + d * z);
        for (let x = 0; x < bw; x++, c++) {
          if (full) cells[row + x] = 2;
          else if (brick.cells[c] && !cells[row + x]) cells[row + x] = 1;
        }
      }
    }
  }

  const layer = w * d;
  for (let i = 0; i < count; i++) {
    const brick = compiled[def[i]][rot[i]];
    const from = cellOf(i);
    const covered = brick.studs.every(([x, y, z]) => cells[from + x + w * (y + d * (z + 1))] > 0);
    if (!covered) continue;
    const [bw, bd, bh] = brick.size;
    let hidden = true;
    for (let y = 0; hidden && y < bd; y++) {
      for (let x = 0; hidden && x < bw; x++) {
        const c = from + x + w * y;
        hidden = cells[c - layer] === 2 && cells[c + layer * bh] === 2;
      }
    }
    for (let z = 0; hidden && z < bh; z++) {
      const c = from + layer * z;
      for (let x = 0; hidden && x < bw; x++) hidden = cells[c + x - w] === 2 && cells[c + x + w * bd] === 2;
      for (let y = 0; hidden && y < bd; y++) hidden = cells[c + w * y - 1] === 2 && cells[c + w * y + bw] === 2;
    }
    out[i] = hidden ? SEEN.nothing : SEEN.withoutStuds;
  }
  return out;
}
