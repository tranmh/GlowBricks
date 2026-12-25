import type { Builder } from '../../builder.js';
import type { Look, Turn, Vec3 } from '../../types.js';

/** The bricks that are one cell deep, longest first. */
const LENGTHS = [8, 6, 4, 3, 2, 1];

/** Few long bricks for a run of cells, without a single cell left over: 5 = 3 + 2. */
function cut(length: number): number[] {
  if (length === 5) return [3, 2];
  const first = LENGTHS.find((l) => l <= length && (l === length || length - l > 1)) ?? 1;
  return first >= length ? [first] : [first, ...cut(length - first)];
}

/**
 * A picture that stands upright, one brick deep: the first row is the top one, and each letter is one cell wide and one
 * brick high, so that ten rows are as high as twelve cells are wide. `at` is the lowest corner. The picture runs along x
 * and is seen from the front, or with `along` 'y' it runs to the back. Equal neighbours become one long brick, and the
 * joints change sides from row to row. '//' and '\\\\' are slopes in the look of the letter '/', two cells wide; something
 * holds on their upper half only.
 */
export function mosaic(b: Builder, at: readonly [x: number, y: number, z: number], rows: readonly string[], legend: Readonly<Record<string, Look>>, along: 'x' | 'y' = 'x'): string[] {
  const ids: string[] = [];
  [...rows].reverse().forEach((row, level) => {
    const place = (i: number): Vec3 => (along === 'x' ? [at[0] + i, at[1], at[2] + 3 * level] : [at[0], at[1] + i, at[2] + 3 * level]);
    for (let start = 0; start < row.length; ) {
      const slope = '/\\'.indexOf(row[start]);
      if (slope >= 0) {
        // Along x they rise to the right or to the left, along y to the back or to the front.
        const rot = along === 'x' ? ([3, 1] as const)[slope] : ([0, 2] as const)[slope];
        ids.push(b.add('slope-brick-1x2', place(start), { rot, ...legend['/'] }));
        start += 2;
        continue;
      }
      let end = start + 1;
      while (end < row.length && row[end] === row[start]) end++;
      const look = legend[row[start]];
      if (look) {
        const lengths = cut(end - start);
        if (level % 2) lengths.reverse();
        let i = start;
        for (const length of lengths) {
          ids.push(b.add(`brick-1x${length}`, place(i), { rot: along === 'x' && length > 1 ? 1 : 0, ...look }));
          i += length;
        }
      }
      start = end;
    }
  });
  return ids;
}

/** A brick with a plate on it, which is as high as a window. `size` is for example '1x2' or 'round-1x1'. */
export function stack(b: Builder, size: string, [x, y, z]: Readonly<Vec3>, look: { rot?: Turn } & Look): string[] {
  const [, round = '', footprint] = /^(round-)?(.*)$/.exec(size)!;
  return [b.add(`${round}brick-${footprint}`, [x, y, z], look), b.add(`${round}plate-${footprint}`, [x, y, z + 3], look)];
}
