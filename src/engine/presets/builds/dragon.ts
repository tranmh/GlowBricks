import { Builder } from '../../builder.js';
import type { BuildPreset } from './index.js';
import { stack } from './mosaic.js';

const RED = 4;
const BELLY = 191;
const WING = 25;
const BONE = 320;
const EYE = 0;
const HORN = 19;
const FIRE = 402;
const TIP = 14;

const COLORS = { R: { family: 'brick', color: RED }, Y: { family: 'brick', color: BELLY } } as const;

/** Everything is an odd number of cells wide around the column x = 10, where the spikes are. */
export const dragon: BuildPreset = {
  id: 'dragon',
  make(lib) {
    const b = new Builder(lib, { id: 'dragon', name: 'Dragon', description: 'A red dragon with big wings. It breathes fire, but only to toast bread.' });
    const both = (pieces: string[]) => b.mirror('x', 10.5, pieces);

    /** A course 7 cells wide, of two bricks that change sides from row to row. */
    const row = (y: number, z: number, color: number) => {
      const [first, second] = (y >> 1) % 2 ? [3, 4] : [4, 3];
      b.add(`brick-2x${first}`, [7, y, z], { rot: 1, color });
      b.add(`brick-2x${second}`, [7 + first, y, z], { rot: 1, color });
    };

    b.step('Four legs');
    both([5, 11].flatMap((y) => [...stack(b, 'round-2x2', [12, y, 0], { color: RED }), b.add('round-plate-2x2', [12, y, 4], { color: RED })]));

    b.step('Belly and claws', 'The yellow plates connect the legs.');
    b.add('plate-2x8', [7, 5, 5], { color: BELLY });
    b.add('plate-2x8', [12, 5, 5], { color: BELLY });
    both([12, 13].map((x) => b.add('slope-brick-1x2', [x, 3, 0], { color: BELLY })));

    b.step('Tummy');
    b.layer(6, ['RYYYYYR'], COLORS, [7, 5]);
    b.add('brick-1x3', [7, 6, 6], { rot: 1, color: RED });
    b.add('brick-1x4', [10, 6, 6], { rot: 1, color: RED });
    for (const y of [7, 9, 11]) row(y, 6, RED);

    /** Slopes on both sides, four cells behind each other. */
    const sides = (x: number, z: number) => both([6, 10].map((y) => b.add('slope-brick-4x2', [x, y, z], { rot: 1, color: RED })));

    b.step('Body', 'The slopes make the back round.');
    b.layer(9, ['RYYYR'], COLORS, [8, 5]);
    b.add('brick-2x8', [9, 6, 9], { color: RED });
    b.add('brick-1x8', [11, 6, 9], { color: RED });
    sides(12, 9);

    b.step('Back');
    b.add('brick-1x3', [9, 5, 12], { rot: 1, color: BELLY });
    b.add('brick-1x8', [10, 6, 12], { color: RED });
    sides(11, 12);

    b.step('Long tail', 'It hangs from the body and curls around to the side.');
    b.add('brick-2x3', [9, 13, 6], { rot: 1, color: RED });
    b.add('brick-2x3', [9, 14, 3], { rot: 1, color: RED });
    b.add('plate-2x6', [9, 15, 2], { rot: 1, color: RED });
    b.add('plate-2x3', [9, 15, 1], { rot: 1, color: RED });
    b.add('plate-2x4', [12, 15, 1], { rot: 1, color: RED });
    b.add('plate-2x8', [9, 15, 0], { rot: 1, color: BELLY });
    b.add('wedge-2x3-left', [16, 14, 1], { rot: 3, color: BONE });
    b.add('wedge-2x3-right', [16, 16, 1], { rot: 3, color: BONE });

    b.step('Neck');
    for (const z of [15, 18]) {
      b.add('brick-2x3', [9, 6, z], { rot: 1, color: RED });
      b.add('brick-1x3', [9, 5, z], { rot: 1, color: BELLY });
    }

    b.step('Mouth');
    b.add('plate-2x8', [9, 0, 21], { color: BELLY });
    b.add('plate-1x8', [11, 0, 21], { color: BELLY });
    both([b.add('plate-1x6', [12, 2, 21], { color: BELLY })]);
    for (const [y, left] of [[6, 3], [4, 2], [2, 3]] as const) {
      b.add(`brick-2x${left}`, [8, y, 22], { rot: left > 2 ? 1 : 0, color: RED });
      b.add(`brick-2x${5 - left}`, [8 + left, y, 22], { rot: left > 2 ? 0 : 1, color: RED });
    }
    b.add('brick-1x3', [9, 1, 22], { rot: 1, color: RED });

    b.step('Eyes and nose');
    both([b.add('eye', [12, 2, 25], { color: RED, accent: EYE }), b.add('plate-1x2', [12, 2, 27], { color: RED })]);
    for (const x of [9, 10, 11]) b.add('slope-brick-1x2', [x, 1, 25], { color: RED });
    b.layer(25, ['RRRRR', 'RRRRR', 'RRRRR', 'RRRRR', '.RRR.'], COLORS, [8, 3]);

    b.step('Fire!', 'Three flames in the mouth.');
    for (const x of [9, 10, 11]) b.add('flame', [x, 0, 22], { color: FIRE, accent: TIP, effect: 'flicker' });

    b.step('Horns and spikes');
    b.layer(28, Array(6).fill('RRRRR'), { R: { family: 'plate', color: BONE } }, [8, 2]);
    both([b.add('horn', [12, 6, 29], { rot: 1, color: HORN, accent: BONE })]);
    for (const at of [[10, 3, 29], [10, 6, 29], [10, 10, 15], [10, 13, 15]] as const) b.add('spike-ridge', [...at], { color: BONE, accent: BELLY });

    b.step('Wings', 'Build both sides at the same time.');
    b.add('brick-1x1', [10, 9, 15], { color: BONE });
    both([
      b.add('brick-1x2', [11, 9, 15], { rot: 1, color: BONE }),
      b.add('brick-1x3', [11, 9, 18], { rot: 1, color: WING }),
      b.add('brick-1x6', [11, 9, 21], { rot: 1, color: WING }),
      b.add('slope-brick-down-1x2', [15, 9, 18], { rot: 1, color: WING }),
    ]);

    b.step('Wider wings');
    both([
      b.add('brick-1x1', [11, 9, 24], { color: WING }),
      b.add('brick-1x8', [12, 9, 24], { rot: 1, color: WING }),
      b.add('slope-brick-down-1x2', [18, 9, 21], { rot: 1, color: WING }),
    ]);

    b.step('Wing tips', 'The dark bones go on top.');
    both([
      b.add('brick-1x3', [11, 9, 27], { rot: 1, color: BONE }),
      b.add('brick-1x6', [14, 9, 27], { rot: 1, color: WING }),
      b.add('slope-brick-1x2', [12, 9, 30], { rot: 3, color: BONE }),
      b.add('brick-1x4', [14, 9, 30], { rot: 1, color: BONE }),
      b.add('slope-brick-1x2', [18, 9, 30], { rot: 1, color: BONE }),
      b.add('cone-brick-1x1', [16, 9, 33], { color: BELLY }),
    ]);
    return b.done();
  },
};
