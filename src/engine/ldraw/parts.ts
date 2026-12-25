import { turnSize } from '../parts.js';
import { BASIC_BRICKS } from '../presets/basics.js';
import { LDRAW_FILES } from '../presets/ldraw-files.js';
import type { Turn, Vec3 } from '../types.js';

// Where our bricks lie in the files of the LDraw library, and the way back. In files x runs right, y DOWN and z back:
// X = 20 x, Y = -8 z, Z = 20 y. That does not mirror anything, and a quarter turn has the same sense in both.

/** LDraw units for a cell, a cell and a layer. */
export const UNITS: Readonly<Vec3> = [20, 20, 8];

/** The box of a part or a model in its own file. */
export interface FileBox {
  /** The corner with the lowest X and Z, at the bottom: [X, Y, Z] in LDraw units. */
  low: Vec3;
  /** Cells in X, cells in Z, layers. */
  size: Vec3;
}

/** A part of the library and the brick that it is. */
export interface LdrawPart {
  brick: string;
  /** Lower case, with '.dat'. */
  file: string;
  /** Quarter turns that bring the part from how it lies in its file to how our brick lies unturned. */
  turn: Turn;
  box: FileBox;
}

/**
 * Other numbers of the same parts: older and newer moulds, whose differences are inside or underneath, numbers that the
 * library has moved ("~Moved to") and those that it lists as equal ("="). All lie in their files as the first one does.
 */
const VARIANTS: Readonly<Record<string, string>> = {
  2431: '2431b 35371 91143',
  2456: '44237',
  3001: '3556 72841',
  3003: '35275 6223',
  3004: '3065 35743 93792',
  3005: '30071 35382',
  3007: '93888',
  3008: '63322 925 925a',
  3009: '3067a 3067b',
  3010: '3066',
  3022: '94148',
  '3023b': '3023 3023a 28653 6225',
  3024: '30008 63326',
  3039: '35277 6227 63341',
  '3040b': '3040 3040a 6270',
  '3062b': '3062 3062a 18860 28 30068 35390 708',
  '3068b': '3068 3068a 63327',
  '3069b': '3069 3069a 30070 35386 59489 63286',
  '3070b': '3070 3070a 30039 35403',
  3307: '12939 15254',
  3455: '92950',
  3460: '9',
  3622: '45505',
  3623: '101',
  3659: '47',
  '3660b': '3660 3660a 7261 76959',
  '3665a': '3665 3665b',
  '3747a': '3747 3747b',
  3941: '6116 6143',
  '3942c': '3942 3942a 3942b 14918 63417',
  '3943b': '3943 3943a',
  '4032a': '4032 4032b',
  41539: '42534',
  '41769a': '41769 41769b',
  '41770a': '41770 41770b',
  4286: '234',
  '4287a': '4287 4287b 4287c',
  '43722a': '43722 43722b',
  '43723a': '43723 43723b',
  4490: '278',
  4589: '299 55525 59900 6188',
  6141: '4073 15570 30057 51809 85861',
  '30367a': '30367 30367b 30367c 18841 3262 553',
  86500: '35320',
};

const sizes = new Map(BASIC_BRICKS.map((b) => [b.id, b.size]));

function partOf(brick: string, file: string): LdrawPart {
  const size = sizes.get(brick)!;
  // Straight parts are longer in X where ours are longer in y. The wings have their right angle at the back.
  const turn: Turn = /^wedge-\dx\d-/.test(brick) ? 2 : /^(brick|plate|tile|wedge)-/.test(brick) ? 1 : 0;
  const [w, d, h] = turnSize(size, ((4 - turn) % 4) as Turn);
  // Mostly the origin is in the middle of the top; that of a slope is in the middle of its last row.
  const back = brick.startsWith('slope-') ? 10 : d * 10;
  const bottom = file === '86500' ? 0 : h * UNITS[2];
  return { brick, file: `${file}.dat`, turn, box: { low: [-w * 10, bottom, back - d * 20], size: [w, d, h] } };
}

const byBrick = new Map(Object.entries(LDRAW_FILES).map(([brick, file]) => [brick, partOf(brick, file)]));
const byFile = new Map<string, LdrawPart>();
for (const part of byBrick.values()) {
  const file = part.file.slice(0, -4);
  for (const name of [file, ...(VARIANTS[file]?.split(' ') ?? [])]) byFile.set(name, part);
}

/** All file names, without '.dat', that stand for a brick. Patterned ones are not listed. */
export const ldrawNames = (): IterableIterator<string> => byFile.keys();

/** The part of the library that a brick is, or undefined if there is none. */
export const ldrawPart = (brick: string): LdrawPart | undefined => byBrick.get(brick);

/** Smaller parts whose names only look like those of patterned ones. */
const NO_PATTERN: ReadonlySet<string> = new Set(['3002peye']);

/** File names are compared without regard to case, the kind of slash and the number of spaces. */
export const plainFile = (name: string): string => name.trim().toLowerCase().replaceAll('\\', '/').replace(/\s+/g, ' ');

/**
 * The part that a file name in a model stands for. A pattern ('3001p01', '3068bpb0001') or a sticker ('3001d01') on it is
 * ignored: bricks have none.
 */
export function partOfFile(name: string): LdrawPart | undefined {
  const base = /^(?:parts\/)?([0-9a-z]{1,40})\.dat$/.exec(plainFile(name))?.[1];
  if (!base) return undefined;
  if (NO_PATTERN.has(base)) return undefined;
  const plain = /^(\d+[a-z]?)(?:p[0-9a-z]+|d[0-9][0-9a-z]*)$/.exec(base)?.[1];
  return byFile.get(base) ?? (plain === undefined ? undefined : byFile.get(plain));
}

// ---------------------------------------------------------------------------------------------
// Places
// ---------------------------------------------------------------------------------------------

/** The first and third row of the matrix of a quarter turn: X' = c X - s Z, Z' = s X + c Z. */
const TURNS = [[1, 0], [0, 1], [-1, 0], [0, -1]] as const;

/** The nine numbers of the matrix of a type 1 line. */
export function turnMatrix(turn: Turn): number[] {
  const [c, s] = TURNS[turn];
  return [c, 0, 0 - s, 0, 1, 0, s, 0, c];
}

/** Lowest X and Z of a box after it was turned about the origin of its file. */
function turnedLow({ low: [x, , z], size: [w, d] }: FileBox, turn: Turn): [number, number] {
  switch (turn) {
    case 0:
      return [x, z];
    case 1:
      return [-(z + d * 20), x];
    case 2:
      return [-(x + w * 20), -(z + d * 20)];
    case 3:
      return [z, -(x + w * 20)];
  }
}

/** Where the origin of a file is if its box, after `turn`, has its lowest corner at `pos` (cells, cells, layers). */
export function originAt(box: FileBox, turn: Turn, pos: Readonly<Vec3>): Vec3 {
  const [x, z] = turnedLow(box, turn);
  return [pos[0] * UNITS[0] - x, -pos[2] * UNITS[2] - box.low[1], pos[1] * UNITS[1] - z];
}

/** The inverse of originAt(): the lowest corner in cells, cells and layers. They are whole only if it is on the grid. */
export function cornerAt(box: FileBox, turn: Turn, origin: Readonly<Vec3>): Vec3 {
  const [x, z] = turnedLow(box, turn);
  return [(origin[0] + x) / UNITS[0], (origin[2] + z) / UNITS[1], -(origin[1] + box.low[1]) / UNITS[2]];
}

/** How close the numbers of a matrix must come to those of a quarter turn. Files often have three digits only. */
const CLOSE = 0.002;

/** What a matrix does: a quarter turn about the vertical, or why it is none. */
export function readTurn(m: readonly number[]): Turn | 'mirrored' | 'stretched' | 'turned' {
  const turn = TURNS.findIndex((_, k) => turnMatrix(k as Turn).every((v, i) => Math.abs(v - m[i]) < CLOSE));
  if (turn >= 0) return turn as Turn;
  const [a, b, c, d, e, f, g, h, i] = m;
  const det = a * (e * i - f * h) - b * (d * i - f * g) + c * (d * h - e * g);
  if (det < -CLOSE) return 'mirrored';
  const rows = [[a, b, c], [d, e, f], [g, h, i]];
  const straight = rows.every((p, r) => rows.every((q, s) => Math.abs(p[0] * q[0] + p[1] * q[1] + p[2] * q[2] - (r === s ? 1 : 0)) < 0.01));
  return straight ? 'turned' : 'stretched';
}
