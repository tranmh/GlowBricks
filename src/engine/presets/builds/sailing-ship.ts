import { Builder } from '../../builder.js';
import type { BuildPreset } from './index.js';
import { stack, mosaic } from './mosaic.js';

const WOOD = 484;
const DARK = 70;
const DECK = 84;
const SAIL = 15;
const STRIPE = 4;
const SUN = 14;
const LAMP = 191;

/** The hull is seven cells wide around the column x = 6, where the masts are. The bow is at y = 0. */
export const sailingShip: BuildPreset = {
  id: 'sailing-ship',
  make(lib) {
    const b = new Builder(lib, { id: 'sailing-ship', name: 'Sailing ship', description: 'The wind fills its big sails, and the sun on them shows the way. Ahoy!' });
    const both = (pieces: string[]) => b.mirror('x', 6.5, pieces);

    b.step('Keel');
    b.fill('plate-2x8', [4, 4, 0], [8, 17, 0], { color: DARK });
    b.fill('plate-2x8', [4, 4, 1], [8, 17, 1], { rot: 1, color: DARK });

    b.step('Sides', 'The upside-down slopes make the ship wide.');
    b.fill('brick-2x6', [5, 6, 2], [7, 17, 4], { color: WOOD });
    both([6, 8, 10, 12, 14, 16].map((y) => b.add('slope-brick-down-2x2', [8, y, 2], { rot: 1, color: WOOD })));

    b.step('Pointed bow');
    for (const z of [2, 5]) {
      b.add('brick-1x6', [6, 0, z], { color: WOOD });
      both([z, z + 1, z + 2].map((at) => b.add('wedge-3x6-right', [7, 0, at], { rot: 2, color: WOOD })));
    }

    b.step('Deck');
    b.fill('brick-2x6', [4, 6, 5], [8, 16, 7], { color: DECK });
    mosaic(b, [4, 17, 5], ['WWWWW'], { W: { color: WOOD } });
    b.step('Small windows', 'There is light in the ship.');
    both([[6, 1, 0], [7, 1, 1], [8, 3, 0], [11, 1, 1], [12, 2, 0], [14, 1, 1]].map(([y, l, lit]) => b.add(`brick-1x${l}`, [9, y, 5], lit ? { color: LAMP, glow: 0.9 } : { color: WOOD })));
    b.step('Bow and railing');
    both([b.add('brick-1x3', [9, 15, 5], { color: WOOD })]);

    b.add('plate-1x6', [6, 0, 8], { color: DARK });
    both([b.add('wedge-3x6-right', [7, 0, 8], { rot: 2, color: DARK }), b.add('plate-1x8', [9, 6, 8], { color: DARK }), b.add('brick-1x1', [9, 6, 9], { color: WOOD }), b.add('brick-1x1', [9, 9, 9], { color: WOOD })]);

    b.step('Floor of the cabin');
    b.fill('brick-2x4', [3, 14, 8], [9, 17, 10], { rot: 1, color: WOOD });
    b.step('Cabin');
    both([b.add('window', [9, 15, 11], { rot: 1, color: DARK, accent: LAMP }), ...[14, 17].flatMap((y) => stack(b, '1x1', [9, y, 11], { color: WOOD }))]);
    b.step('Cabin walls');
    for (const y of [14, 17]) {
      stack(b, '1x3', [4, y, 11], { rot: 1, color: WOOD });
      stack(b, '1x2', [7, y, 11], { rot: 1, color: WOOD });
    }
    b.step('Roof with lanterns');
    b.fill('plate-2x8', [3, 14, 15], [9, 17, 15], { rot: 1, color: DARK });
    both([b.add('brick-1x1', [9, 14, 16], { color: WOOD }), b.add('lantern', [9, 17, 16], { color: LAMP, accent: DARK })]);
    b.add('brick-1x3', [5, 17, 16], { rot: 1, color: WOOD });

    b.step('Front mast and sail', 'The sail hangs on the mast like a big shirt.');
    b.fill('round-brick-1x1', [6, 5, 9], [6, 5, 14], { color: DARK });
    mosaic(b, [2, 5, 15], ['.DDDDDDD.', 'RRRRRRRRR', 'SSSSSSSSS', 'RRRRRRRRR'], { D: { color: DARK }, S: { color: SAIL }, R: { color: STRIPE } });

    b.step('Main mast');
    b.fill('round-brick-1x1', [6, 10, 8], [6, 10, 16], { color: DARK });
    const main = { D: { color: DARK }, S: { color: SAIL }, R: { color: STRIPE }, Y: { color: SUN, glow: 0.8 } };
    b.step('Main sail');
    mosaic(b, [1, 10, 17], ['SSSSSSSSSSS', 'RRRRRRRRRRR'], main);
    b.step('Sun on the sail');
    mosaic(b, [1, 10, 23], ['.RRRYYYRRR.', '.SSYYYYYSS.', '.RRRYYYRRR.'], main);
    b.step('Top of the sail');
    mosaic(b, [1, 10, 32], ['..DDDDDDD..', '..SSSSSSS..'], main);
    b.step('Flag');
    b.add('round-brick-1x1', [6, 10, 38], { color: DARK });
    b.add('brick-1x2', [6, 10, 41], { rot: 1, color: STRIPE });
    b.add('slope-brick-1x2', [6, 10, 44], { rot: 1, color: STRIPE });
    return b.done();
  },
};
