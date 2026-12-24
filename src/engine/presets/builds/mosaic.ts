import type { Builder } from '../../builder.js';
import type { Look } from '../../types.js';

/** The basic blocks that are one cell deep, longest first. */
const LENGTHS = [8, 6, 4, 3, 2, 1];

/** Few long blocks for a run of cells, without a single cell left over: 5 = 3 + 2. */
function cut(length: number): number[] {
  if (length === 5) return [3, 2];
  const first = LENGTHS.find((l) => l <= length && (l === length || length - l > 1)) ?? 1;
  return first >= length ? [first] : [first, ...cut(length - first)];
}

/**
 * A picture that stands upright, one block deep: the first row is the top one, and each letter is one block.
 * `at` is the lowest corner. The picture runs along x and is seen from the front, or with `along` 'y' it
 * runs to the back. Equal neighbours become one long block, and the joints change sides from row to row.
 * '/' and '\\' are slopes in the look of the letter '/'; nothing holds on top of them.
 */
export function mosaic(b: Builder, at: readonly [x: number, y: number, z: number], rows: readonly string[], legend: Readonly<Record<string, Look>>, along: 'x' | 'y' = 'x'): string[] {
  const ids: string[] = [];
  [...rows].reverse().forEach((row, level) => {
    for (let start = 0; start < row.length; ) {
      const slope = '/\\'.indexOf(row[start]);
      if (slope >= 0) {
        const z = at[2] + 2 * level;
        // Along x they rise to the right or to the left, along y to the back or to the front.
        const rot = along === 'x' ? ([3, 1] as const)[slope] : ([0, 2] as const)[slope];
        ids.push(b.add('slope-1x1', along === 'x' ? [at[0] + start, at[1], z] : [at[0], at[1] + start, z], { rot, ...legend['/'] }));
        start++;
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
          const z = at[2] + 2 * level;
          ids.push(b.add(`block-1x${length}`, along === 'x' ? [at[0] + i, at[1], z] : [at[0], at[1] + i, z], { rot: along === 'x' && length > 1 ? 1 : 0, ...look }));
          i += length;
        }
      }
      start = end;
    }
  });
  return ids;
}
