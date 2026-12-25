import { Builder } from '../../builder.js';
import type { Turn } from '../../types.js';
import type { BuildPreset } from './index.js';
import { stack } from './mosaic.js';

const YELLOW = 14;
const ORANGE = 25;
const TEAL = 3;
const GLASS = 322;
const LAMP = 226;
const GREY = 72;

const Y = { color: YELLOW };
const HULL = { Y: { family: 'brick', color: YELLOW }, O: { family: 'brick', color: ORANGE } } as const;

/**
 * The hull is round: 3, 5, 7, 7, 7 and 5 cells wide from the bottom to the top. Its middle is the column x = 5,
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
    const sides = (family: 'slope-brick' | 'slope-brick-down', x: number, z: number, runs: [y: number, length: number][]) =>
      both(runs.map(([y, length]) => b.add(`${family}-${length}x2`, [x, y, z], { rot: 1, ...Y })));

    b.step('Bottom');
    b.layer(0, rows(14, 'YYY'), HULL, [4, 3]);

    b.step('Round belly', 'The upside-down slopes make it wider.');
    b.layer(3, rows(12, 'Y'), HULL, [5, 4]);
    sides('slope-brick-down', 6, 3, [[4, 2], [6, 2], [8, 2], [10, 2], [12, 2], [14, 2]]);
    b.step('Both ends');
    cap('slope-brick-down-1x2', 2, 3);
    cap('slope-brick-down-1x2', 16, 3, 2);
    b.step('Wider and wider');
    b.layer(6, rows(14, 'YYY'), HULL, [4, 3]);
    b.step('Slopes on both sides');
    sides('slope-brick-down', 7, 6, [[3, 2], [5, 2], [7, 2], [9, 2], [11, 2], [13, 2], [15, 2]]);
    b.step('Close both ends');
    cap('slope-brick-down-1x2', 1, 6);
    cap('slope-brick-down-1x2', 17, 6, 2);

    // The middle of the hull is as high as the windows: a course of bricks with plates on it.
    b.step('Side windows', 'Who looks in? A fish!');
    both([4, 8, 12].map((y) => b.add('window', [8, y, 9], { rot: 1, color: ORANGE, accent: GLASS })));
    b.step('Middle of the hull', 'The propeller will hang below the last bricks.');
    b.add('brick-1x3', [4, 2, 9], { rot: 1, ...Y });
    for (const x of [3, 7]) {
      b.add('brick-1x8', [x, 4, 9], Y);
      b.add('brick-1x4', [x, 12, 9], Y);
    }
    b.add('brick-2x8', [4, 3, 9], Y);
    b.add('brick-2x6', [4, 11, 9], Y);
    b.add('brick-1x8', [6, 3, 9], Y);
    b.add('brick-1x6', [6, 11, 9], Y);
    for (const x of [4, 5, 6]) b.add('brick-1x3', [x, 17, 9], Y);
    b.step('Between the windows');
    both([6, 10, 14].flatMap((y) => stack(b, '1x2', [8, y, 9], Y)));
    b.step('Plates on top');
    b.add('plate-1x3', [4, 2, 12], { rot: 1, ...Y });
    for (const x of [3, 7]) {
      b.add('plate-1x4', [x, 4, 12], Y);
      b.add('plate-1x8', [x, 8, 12], Y);
    }
    b.add('plate-1x6', [4, 3, 12], Y);
    b.add('plate-1x8', [4, 9, 12], Y);
    b.add('plate-2x6', [5, 3, 12], Y);
    b.add('plate-2x8', [5, 9, 12], Y);
    b.add('plate-2x3', [4, 17, 12], { rot: 1, ...Y });
    b.step('Big front window', 'The pilot looks out here.');
    stack(b, '1x3', [4, 1, 9], { rot: 1, color: GLASS, glow: 0.6 });

    b.step('Round nose', 'Four wedges at each corner.');
    both([9, 10, 11, 12].map((z) => b.add('wedge-2x3-right', [7, 1, z], { rot: 2, ...Y })));
    b.step('Round tail');
    both([9, 10, 11, 12].map((z) => b.add('wedge-2x3-left', [7, 16, z], Y)));

    b.step('Round shoulders');
    b.layer(13, rows(14, 'YYY'), HULL, [4, 3]);
    sides('slope-brick', 7, 13, [[3, 4], [7, 4], [11, 4], [15, 2]]);
    b.step('Slope down at both ends');
    cap('slope-brick-1x2', 1, 13);
    cap('slope-brick-1x2', 17, 13, 2);
    b.step('Close the hull');
    b.layer(16, rows(12, 'Y'), HULL, [5, 4]);
    sides('slope-brick', 6, 16, [[4, 4], [8, 4], [12, 4]]);
    b.step('The last slopes');
    cap('slope-brick-1x2', 2, 16);
    cap('slope-brick-1x2', 16, 16, 2);

    b.step('Tower');
    b.layer(19, rows(3, 'OOO'), HULL, [4, 7]);
    for (const x of [4, 5, 6]) b.add('slope-brick-1x2', [x, 5, 19], { color: ORANGE });
    b.layer(22, rows(4, 'OOO'), { O: { family: 'plate', color: ORANGE } }, [4, 6]);

    b.step('Periscope and lamps', 'The captain can look out of the water with it.');
    b.fill('round-brick-1x1', [5, 8, 23], [5, 8, 28], { color: TEAL });
    b.add('brick-1x2', [5, 7, 29], { color: TEAL });
    b.add('brick-1x1', [5, 6, 29], { color: GLASS, glow: 1 });
    b.add('plate-1x3', [5, 6, 32], { color: TEAL });
    both([b.add('round-brick-1x1', [6, 3, 19], { color: LAMP, glow: 1 })]);

    b.step('Propeller and rudder');
    b.add('propeller', [3, 19, 3], { rot: 2, color: ORANGE, accent: GREY });
    b.add('fin', [5, 14, 19], { color: ORANGE });
    return b.done();
  },
};
