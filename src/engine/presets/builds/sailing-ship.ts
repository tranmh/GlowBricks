import { Builder } from '../../builder.js';
import type { BuildPreset } from './index.js';
import { mosaic } from './mosaic.js';

const WOOD = '#a5622f';
const DARK = '#6d3f22';
const DECK = '#e0b070';
const SAIL = '#fff6e2';
const STRIPE = '#ff5a4a';
const SUN = '#ffcf33';
const LAMP = '#ffd060';

/** The hull is seven cells wide around the column x = 6, where the masts are. The bow is at y = 0. */
export const sailingShip: BuildPreset = {
  id: 'sailing-ship',
  make(lib) {
    const b = new Builder(lib, { id: 'sailing-ship', name: 'Sailing ship', description: 'The wind fills its big sails, and the sun on them shows the way. Ahoy!' });
    const both = (pieces: string[]) => b.mirror('x', 6.5, pieces);

    b.step('Keel');
    b.fill('block-2x8', [4, 4, 0], [8, 17, 1], { color: DARK });

    b.step('Sides', 'The upside-down slopes make the ship wide.');
    b.fill('block-2x6', [5, 6, 2], [7, 17, 3], { color: WOOD });
    both([6, 10, 14].map((y) => b.add('slope-down-4x2', [8, y, 2], { rot: 1, color: WOOD })));

    b.step('Pointed bow');
    b.add('block-1x6', [6, 0, 2], { color: WOOD });
    both([2, 3].map((z) => b.add('wedge-3x6-right', [7, 0, z], { rot: 2, color: WOOD })));
    b.add('block-1x6', [6, 0, 4], { color: WOOD });
    both([4, 5].map((z) => b.add('wedge-3x6-right', [7, 0, z], { rot: 2, color: WOOD })));

    b.step('Deck');
    b.fill('block-2x6', [4, 6, 4], [8, 16, 5], { color: DECK });
    mosaic(b, [4, 17, 4], ['WWWWW'], { W: { color: WOOD } });
    b.step('Small windows', 'There is light in the ship.');
    both([[6, 1, 0], [7, 1, 1], [8, 3, 0], [11, 1, 1], [12, 2, 0], [14, 1, 1]].map(([y, l, lit]) => b.add(`block-1x${l}`, [9, y, 4], lit ? { color: LAMP, glow: 0.9 } : { color: WOOD })));
    b.step('Bow and railing');
    both([b.add('block-1x3', [9, 15, 4], { color: WOOD })]);

    b.add('plate-1x6', [6, 0, 6], { color: DARK });
    both([b.add('wedge-3x6-right', [7, 0, 6], { rot: 2, color: DARK }), b.add('plate-1x8', [9, 6, 6], { color: DARK }), b.add('block-1x1', [9, 6, 7], { color: WOOD }), b.add('block-1x1', [9, 9, 7], { color: WOOD })]);

    b.step('Floor of the cabin');
    b.fill('block-2x4', [3, 14, 6], [9, 17, 7], { rot: 1, color: WOOD });
    b.step('Cabin');
    both([b.add('window', [9, 15, 8], { rot: 1, color: DARK, accent: LAMP }), ...b.fill('block-1x1', [9, 14, 8], [9, 14, 11], { color: WOOD }), ...b.fill('block-1x1', [9, 17, 8], [9, 17, 11], { color: WOOD })]);
    b.step('Cabin walls');
    for (const z of [8, 10]) for (const y of [14, 17]) mosaic(b, [4, y, z], ['WWWWW'], { W: { color: WOOD } });
    b.step('Roof with lanterns');
    b.fill('plate-2x8', [3, 14, 12], [9, 17, 12], { rot: 1, color: DARK });
    both([b.add('block-1x1', [9, 14, 13], { color: WOOD }), b.add('lantern', [9, 17, 13], { color: LAMP, accent: DARK })]);
    b.add('block-1x3', [5, 17, 13], { rot: 1, color: WOOD });

    b.step('Front mast and sail', 'The sail hangs on the mast like a big shirt.');
    b.fill('round-1x1', [6, 5, 7], [6, 5, 10], { color: DARK });
    mosaic(b, [2, 5, 11], ['.DDDDDDD.', '.SSSSSSS.', 'RRRRRRRRR', 'SSSSSSSSS', 'RRRRRRRRR'], { D: { color: DARK }, S: { color: SAIL }, R: { color: STRIPE } });

    b.step('Main mast');
    b.fill('round-1x1', [6, 10, 6], [6, 10, 13], { color: DARK });
    b.step('Main sail');
    mosaic(b, [1, 10, 14], ['RRRYYYRRR'.padStart(10, '.').padEnd(11, '.'), 'SSSSSSSSSSS', 'RRRRRRRRRRR', 'SSSSSSSSSSS'], { S: { color: SAIL }, R: { color: STRIPE }, Y: { color: SUN, glow: 0.8 } });
    b.step('Sun on the sail');
    mosaic(b, [1, 10, 22], ['..DDDDDDD..', '..SSSSSSS..', '.RRRYYYRRR.', '.SSYYYYYSS.'], { D: { color: DARK }, S: { color: SAIL }, R: { color: STRIPE }, Y: { color: SUN, glow: 0.8 } });
    b.step('Flag');
    b.fill('round-1x1', [6, 10, 30], [6, 10, 31], { color: DARK });
    b.add('block-1x2', [6, 10, 32], { rot: 1, color: STRIPE });
    b.add('slope-1x2', [6, 10, 34], { rot: 1, color: STRIPE });
    return b.done();
  },
};
