import { Builder } from '../../builder.js';
import type { BuildPreset } from './index.js';

const RED = '#e0312f';
const BELLY = '#ffc53d';
const WING = '#ff7a2a';
const BONE = '#a81f35';
const EYE = '#17131f';

const COLORS = { R: { family: 'block', color: RED }, Y: { family: 'block', color: BELLY } } as const;

/** Everything is an odd number of cells wide around the column x = 10, where the spikes are. */
export const dragon: BuildPreset = {
  id: 'dragon',
  make(lib) {
    const b = new Builder(lib, { id: 'dragon', name: 'Dragon', description: 'A red dragon with big wings. It breathes fire, but only to toast bread.' });
    const both = (pieces: string[]) => b.mirror('x', 10.5, pieces);

    /** A course 7 cells wide, of two blocks that change sides from row to row. */
    const row = (y: number, z: number, color: string) => {
      const [first, second] = (y >> 1) % 2 ? [3, 4] : [4, 3];
      b.add(`block-2x${first}`, [7, y, z], { rot: 1, color });
      b.add(`block-2x${second}`, [7 + first, y, z], { rot: 1, color });
    };

    b.step('Four legs');
    both([...b.fill('round-2x2', [12, 5, 0], [13, 6, 3], { color: RED }), ...b.fill('round-2x2', [12, 11, 0], [13, 12, 3], { color: RED })]);

    b.step('Belly and claws', 'The yellow plates connect the legs.');
    b.add('plate-2x8', [7, 5, 4], { color: BELLY });
    b.add('plate-2x8', [12, 5, 4], { color: BELLY });
    both([b.add('slope-1x1', [12, 4, 0], { color: BELLY }), b.add('slope-1x1', [13, 4, 0], { color: BELLY })]);

    b.step('Tummy');
    b.layer(5, ['RYYYYYR'], COLORS, [7, 5]);
    b.add('block-1x3', [7, 6, 5], { rot: 1, color: RED });
    b.add('block-1x4', [10, 6, 5], { rot: 1, color: RED });
    for (const y of [7, 9, 11]) row(y, 5, RED);

    b.step('Body', 'The slopes make the back round.');
    b.layer(7, ['RYYYR'], COLORS, [8, 5]);
    b.add('block-2x8', [8, 6, 7], { color: RED });
    b.add('block-1x8', [10, 6, 7], { color: RED });
    b.add('block-2x8', [11, 6, 7], { color: RED });
    both([5, 9].map((y) => b.add('slope-4x1', [13, y, 7], { rot: 1, color: RED })));

    b.step('Back');
    b.add('block-1x3', [9, 5, 9], { rot: 1, color: BELLY });
    b.add('block-2x6', [9, 6, 9], { color: RED });
    b.add('block-1x6', [11, 6, 9], { color: RED });
    b.add('block-1x3', [9, 12, 9], { rot: 1, color: RED });
    both([5, 9].map((y) => b.add('slope-4x1', [12, y, 9], { rot: 1, color: RED })));

    b.step('Long tail', 'It hangs from the body and curls around to the side.');
    b.add('block-2x3', [9, 13, 5], { rot: 1, color: RED });
    b.add('block-2x3', [9, 14, 3], { rot: 1, color: RED });
    b.add('block-2x3', [9, 15, 1], { rot: 1, color: RED });
    b.add('plate-2x8', [9, 15, 0], { rot: 1, color: BELLY });
    b.add('block-2x4', [12, 15, 1], { rot: 1, color: RED });
    b.add('wedge-2x3-left', [16, 14, 1], { rot: 3, color: BONE });
    b.add('wedge-2x3-right', [16, 16, 1], { rot: 3, color: BONE });

    b.step('Neck');
    for (const z of [11, 13]) {
      b.add('block-2x3', [9, 6, z], { rot: 1, color: RED });
      b.add('block-1x3', [9, 5, z], { rot: 1, color: BELLY });
    }

    b.step('Mouth');
    b.add('plate-2x8', [9, 0, 15], { color: BELLY });
    b.add('plate-1x8', [11, 0, 15], { color: BELLY });
    both([b.add('plate-1x6', [12, 2, 15], { color: BELLY })]);
    for (const [y, left] of [[6, 3], [4, 2], [2, 3]] as const) {
      b.add(`block-2x${left}`, [8, y, 16], { rot: left > 2 ? 1 : 0, color: RED });
      b.add(`block-2x${5 - left}`, [8 + left, y, 16], { rot: left > 2 ? 0 : 1, color: RED });
    }
    b.add('block-1x3', [9, 1, 16], { rot: 1, color: RED });

    b.step('Eyes and nose');
    both([b.add('eye', [12, 2, 18], { color: RED, accent: EYE })]);
    for (const x of [9, 10, 11]) b.add('slope-1x2', [x, 1, 18], { color: RED });
    b.layer(18, ['RRRRR', 'RRRRR', 'RRRRR', 'RRRRR', '.RRR.'], COLORS, [8, 3]);

    b.step('Fire!', 'Three flames in the mouth.');
    for (const x of [9, 10, 11]) b.add('flame', [x, 0, 16], { effect: 'flicker' });

    b.step('Horns and spikes');
    b.layer(20, Array(6).fill('RRRRR'), { R: { family: 'plate', color: BONE } }, [8, 2]);
    both([b.add('horn', [12, 6, 21], { rot: 1, accent: BONE })]);
    for (const at of [[10, 3, 21], [10, 6, 21], [10, 10, 11], [10, 13, 9]] as const) b.add('spike-ridge', [...at], { color: BONE, accent: BELLY });

    b.step('Wings', 'Build both sides at the same time.');
    b.add('block-1x1', [10, 9, 11], { color: BONE });
    both([
      b.add('block-1x2', [11, 9, 11], { rot: 1, color: BONE }),
      b.add('block-1x3', [11, 9, 13], { rot: 1, color: WING }),
      b.add('block-1x6', [11, 9, 15], { rot: 1, color: WING }),
      b.add('slope-down-1x2', [15, 9, 13], { rot: 1, color: WING }),
    ]);

    b.step('Wider wings');
    both([
      b.add('block-1x8', [11, 9, 17], { rot: 1, color: WING }),
      b.add('slope-down-1x2', [18, 9, 15], { rot: 1, color: WING }),
      b.add('block-1x8', [12, 9, 19], { rot: 1, color: WING }),
    ]);

    b.step('Wing tips', 'The dark bones go on top.');
    both([
      b.add('block-1x3', [11, 9, 21], { rot: 1, color: BONE }),
      b.add('block-1x6', [14, 9, 21], { rot: 1, color: WING }),
      b.add('slope-1x2', [12, 9, 23], { rot: 3, color: BONE }),
      b.add('block-1x4', [14, 9, 23], { rot: 1, color: BONE }),
      b.add('slope-1x2', [18, 9, 23], { rot: 1, color: BONE }),
      b.add('cone-1x1', [16, 9, 25], { color: BELLY }),
    ]);
    return b.done();
  },
};
