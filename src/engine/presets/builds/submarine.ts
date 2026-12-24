import { Builder } from '../../builder.js';
import type { Turn } from '../../types.js';
import type { BuildPreset } from './index.js';

const YELLOW = '#ffc91f';
const ORANGE = '#ff6a1f';
const TEAL = '#12899c';
const GLASS = '#5ce8ff';
const LAMP = '#fff0a0';

const Y = { color: YELLOW };
const HULL = { Y: { family: 'block', color: YELLOW }, O: { family: 'block', color: ORANGE } } as const;

/**
 * The hull is round: 3, 5, 7, 7, 5 and 3 cells wide from the bottom to the top. Its middle is the column x = 5,
 * where the periscope is.
 */
export const submarine: BuildPreset = {
  id: 'submarine',
  make(lib) {
    const b = new Builder(lib, { id: 'submarine', name: 'Submarine', description: 'It dives down to the fish and the corals. The lamps light up the deep sea.' });
    const both = (pieces: string[]) => b.mirror('x', 5.5, pieces);
    const rows = (count: number, row: string) => Array<string>(count).fill(row);
    /** Three slopes next to each other that close the hull at an end. */
    const cap = (brick: string, y: number, z: number, rot: Turn = 0) => [4, 5, 6].forEach((x) => b.add(brick, [x, y, z], { rot, ...Y }));
    /** Slopes on both sides, from the front to the back. */
    const sides = (family: 'slope' | 'slope-down', x: number, z: number, runs: [y: number, length: number][]) =>
      both(runs.map(([y, length]) => b.add(`${family}-${length}x2`, [x, y, z], { rot: 1, ...Y })));
    /** The outermost blocks on the right, behind each window. */
    const between = (z: number) => [6, 10, 14].map((y) => b.add('block-1x2', [8, y, z], Y));

    b.step('Bottom');
    b.layer(0, rows(14, 'YYY'), HULL, [4, 3]);

    b.step('Round belly', 'The upside-down slopes make it wider.');
    b.layer(2, rows(12, 'Y'), HULL, [5, 4]);
    sides('slope-down', 6, 2, [[4, 4], [8, 4], [12, 4]]);
    b.step('Both ends');
    cap('slope-down-1x2', 2, 2);
    cap('slope-down-1x2', 16, 2, 2);
    b.step('Wider and wider');
    b.layer(4, rows(14, 'YYY'), HULL, [4, 3]);
    b.step('Slopes on both sides');
    sides('slope-down', 7, 4, [[3, 4], [7, 4], [11, 4], [15, 2]]);
    b.step('Close both ends');
    cap('slope-down-1x2', 1, 4);
    cap('slope-down-1x2', 17, 4, 2);

    b.step('Side windows', 'Who looks in? A fish!');
    both([4, 8, 12].map((y) => b.add('window', [8, y, 6], { rot: 1, color: ORANGE, accent: GLASS })));
    b.step('Middle of the hull');
    b.add('block-1x3', [4, 2, 6], { rot: 1, ...Y });
    for (const x of [3, 7]) {
      b.add('block-1x8', [x, 4, 6], Y);
      b.add('block-1x4', [x, 12, 6], Y);
    }
    b.add('block-2x8', [4, 3, 6], Y);
    b.add('block-2x6', [4, 11, 6], Y);
    b.add('block-1x8', [6, 3, 6], Y);
    b.add('block-1x6', [6, 11, 6], Y);
    b.add('block-2x3', [4, 17, 6], { rot: 1, ...Y });
    b.step('Between the windows');
    both(between(6));
    b.step('Tail', 'The propeller will hang below the last blocks.');
    b.add('block-1x3', [4, 2, 8], { rot: 1, ...Y });
    for (const x of [3, 7]) {
      b.add('block-1x4', [x, 4, 8], Y);
      b.add('block-1x8', [x, 8, 8], Y);
    }
    b.add('block-1x6', [4, 3, 8], Y);
    b.add('block-1x8', [4, 9, 8], Y);
    b.add('block-2x6', [5, 3, 8], Y);
    b.add('block-2x8', [5, 9, 8], Y);
    for (const x of [4, 5, 6]) b.add('block-1x3', [x, 17, 8], Y);
    b.step('Big front window', 'The pilot looks out here.');
    both(between(8));
    b.fill('block-1x3', [4, 1, 6], [6, 1, 9], { rot: 1, color: GLASS, glow: 0.6 });

    b.step('Round nose', 'Four wedges at each corner.');
    both([6, 7, 8, 9].map((z) => b.add('wedge-2x3-right', [7, 1, z], { rot: 2, ...Y })));
    b.step('Round tail');
    both([6, 7, 8, 9].map((z) => b.add('wedge-2x3-left', [7, 16, z], Y)));

    b.step('Round top');
    b.layer(10, rows(14, 'YYY'), HULL, [4, 3]);
    b.step('Round shoulders');
    sides('slope', 7, 10, [[3, 4], [7, 4], [11, 4], [15, 2]]);
    b.step('Slope down at both ends');
    cap('slope-1x2', 1, 10);
    cap('slope-1x2', 17, 10, 2);
    b.step('Close the hull');
    b.layer(12, rows(12, 'Y'), HULL, [5, 4]);
    sides('slope', 6, 12, [[4, 4], [8, 4], [12, 4]]);
    b.step('The last slopes');
    cap('slope-1x2', 2, 12);
    cap('slope-1x2', 16, 12, 2);

    b.step('Tower');
    b.layer(14, rows(3, 'OOO'), HULL, [4, 7]);
    for (const x of [4, 5, 6]) b.add('slope-1x1', [x, 6, 14], { color: ORANGE });
    b.layer(16, rows(3, 'OOO'), HULL, [4, 7]);

    b.step('Periscope and lamps', 'The captain can look out of the water with it.');
    b.fill('round-1x1', [5, 8, 18], [5, 8, 21], { color: TEAL });
    b.add('block-1x2', [5, 7, 22], { color: TEAL });
    b.add('block-1x1', [5, 6, 22], { color: GLASS, glow: 1 });
    b.add('plate-1x3', [5, 6, 24], { color: TEAL });
    both([b.add('round-1x1', [6, 3, 14], { color: LAMP, glow: 1 })]);

    b.step('Propeller and rudder');
    b.add('propeller', [3, 19, 2], { rot: 2, color: ORANGE });
    b.add('fin', [5, 14, 14], { color: ORANGE });
    return b.done();
  },
};
