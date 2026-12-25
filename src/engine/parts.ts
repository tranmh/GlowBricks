import type { BrickDef, Part, PartKind, Turn, Vec3 } from './types.js';

// ---------------------------------------------------------------------------------------------
// Quarter turns. `w` and `d` are always the footprint BEFORE turning.
// ---------------------------------------------------------------------------------------------

/** Where cell (i, j) of a w x d footprint goes when the footprint is turned and put back at (0, 0). */
export function turnCell(i: number, j: number, w: number, d: number, rot: Turn): [number, number] {
  switch (rot) {
    case 0:
      return [i, j];
    case 1:
      return [d - 1 - j, i];
    case 2:
      return [w - 1 - i, d - 1 - j];
    case 3:
      return [j, w - 1 - i];
  }
}

/** The inverse of turnCell: which cell of the unturned footprint ends up at (x, y). */
export function unturnCell(x: number, y: number, w: number, d: number, rot: Turn): [number, number] {
  switch (rot) {
    case 0:
      return [x, y];
    case 1:
      return [y, d - 1 - x];
    case 2:
      return [w - 1 - x, d - 1 - y];
    case 3:
      return [w - 1 - y, x];
  }
}

export function turnSize(size: Readonly<Vec3>, rot: Turn): Vec3 {
  return rot % 2 ? [size[1], size[0], size[2]] : [size[0], size[1], size[2]];
}

/**
 * New lowest corner of a box (lowest corner `pos`, extent `size`) when the space around it, of extent
 * `space`, is turned as a whole. The box may stick out of the space.
 */
export function turnBox(pos: Readonly<Vec3>, size: Readonly<Vec3>, space: Readonly<Vec3>, rot: Turn): Vec3 {
  const [x, y, z] = pos;
  switch (rot) {
    case 0:
      return [x, y, z];
    case 1:
      return [space[1] - y - size[1], x, z];
    case 2:
      return [space[0] - x - size[0], space[1] - y - size[1], z];
    case 3:
      return [y, space[0] - x - size[0], z];
  }
}

export const addTurns = (a: Turn, b: Turn): Turn => ((a + b) % 4) as Turn;

// ---------------------------------------------------------------------------------------------
// Shape parts
// ---------------------------------------------------------------------------------------------

/**
 * What a part fills, in steps of the half-cell lattice from the lowest corner of its box. A shape that
 * tapers counts as its whole box, because nothing else fits into the gap.
 */
export interface PartShape {
  size: Vec3;
  solid(i: number, j: number, k: number): boolean;
  /** Whether the top of this column is flat, so that it can carry a quarter of a stud. */
  topFlat(i: number, j: number): boolean;
  /** Whether the underside of this column is flat, so that it can hold a quarter of a socket. */
  bottomFlat(i: number, j: number): boolean;
}

const ROUND: ReadonlySet<PartKind> = new Set(['cylinder', 'cone', 'dome', 'ring']);
/** Whether the part is round and may therefore lie on its side. */
export const isRound = (kind: PartKind): boolean => ROUND.has(kind);

/**
 * Depth of the flat part at the back of a slope: at the top of an upright one, and at the bottom of an
 * inverted one. 0 means that it tapers to an edge.
 */
export function slopeRidge(depth: number, tip: Part['tip']): number {
  if (tip === 'down') return Math.min(2, depth);
  return depth >= 4 ? 2 : 0;
}

/** Width of each pillar and height of the lintel of an arch. */
export function archFrame(width: number, height: number): { pillar: number; lintel: number } {
  return { pillar: width >= 6 ? 2 : 1, lintel: height >= 6 ? 2 : 1 };
}

const yes = () => true;
const no = () => false;

/**
 * The shape in its canonical frame, i.e. at turn 0. A slope is high at the back (+y). A wedge has its
 * right angle at the lowest corner. One looks through an arch along y. A round part with tip 'side' has
 * its axis along y, and the apex of a cone or dome then points to the front (-y).
 */
function canonicalShape(kind: PartKind, size: Vec3, tip: Part['tip']): PartShape {
  const [w, d, h] = size;
  // A round face reaches a sub-column if the corner nearest to its middle is within the ellipse. So the corner cells
  // of a wide one have no stud, which would hang beside it.
  const disc = (i: number, j: number) => {
    const a = Math.max(0, Math.abs(2 * i + 1 - w) - 1);
    const b = Math.max(0, Math.abs(2 * j + 1 - d) - 1);
    return a * a * d * d + b * b * w * w <= w * w * d * d;
  };
  switch (kind) {
    case 'box':
      return { size, solid: yes, topFlat: yes, bottomFlat: yes };
    case 'slope': {
      const ridge = (_i: number, j: number) => j >= d - slopeRidge(d, tip);
      return tip === 'down'
        ? { size, solid: yes, topFlat: yes, bottomFlat: ridge }
        : { size, solid: yes, topFlat: ridge, bottomFlat: yes };
    }
    case 'wedge': {
      // (i + 0.5) / w + (j + 0.5) / d <= 1, in whole numbers.
      const inside = (i: number, j: number) => (2 * i + 1) * d + (2 * j + 1) * w <= 2 * w * d;
      return { size, solid: inside, topFlat: inside, bottomFlat: inside };
    }
    case 'cylinder':
    case 'ring':
      return { size, solid: yes, topFlat: tip === 'side' ? no : disc, bottomFlat: tip === 'side' ? no : disc };
    case 'cone':
    case 'dome':
      return { size, solid: yes, topFlat: tip === 'down' ? disc : no, bottomFlat: tip === 'down' || tip === 'side' ? no : disc };
    case 'arch': {
      const { pillar, lintel } = archFrame(w, h);
      return {
        size,
        solid: (i, _j, k) => i < pillar || i >= w - pillar || k >= h - lintel,
        topFlat: yes,
        // The pillars end at the bottom of the box, the lintel above the opening: both are flat.
        bottomFlat: yes,
      };
    }
  }
}

/** The shape of a part within its box as placed. */
export function partShape(part: Pick<Part, 'kind' | 'size' | 'turn' | 'tip'>): PartShape {
  const turn = part.turn ?? 0;
  const size: Vec3 = [part.size[0], part.size[1], part.size[2]];
  // Turning back and forth swaps the sides in the same way.
  const shape = canonicalShape(part.kind, turnSize(size, turn), part.tip);
  if (turn === 0) return shape;
  const [w, d] = shape.size;
  const back = (x: number, y: number) => unturnCell(x, y, w, d, turn);
  return {
    size,
    solid: (x, y, k) => shape.solid(...back(x, y), k),
    topFlat: (x, y) => shape.topFlat(...back(x, y)),
    bottomFlat: (x, y) => shape.bottomFlat(...back(x, y)),
  };
}

/** The part whose flat top carries (most of) the stud on this cell: the stud has its colour. */
export function studPart({ parts }: Pick<BrickDef, 'parts'>, [cx, cy, z]: Readonly<Vec3>): Part {
  const carries = (part: Part): number => {
    if (part.studs === false || part.pos[2] + part.size[2] !== z + 1) return 0;
    const shape = partShape(part);
    let n = 0;
    for (const [i, j] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
      const [x, y] = [2 * cx + i - part.pos[0], 2 * cy + j - part.pos[1]];
      if (x >= 0 && y >= 0 && x < part.size[0] && y < part.size[1] && shape.topFlat(x, y)) n++;
    }
    return n;
  };
  return parts.reduce((best, part) => (carries(part) > carries(best) ? part : best));
}
