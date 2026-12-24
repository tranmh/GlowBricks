import { Builder } from '../../builder.js';
import type { BuildPreset } from './index.js';

const GREEN = '#149268';
const RED = '#e8372c';
const BLACK = '#2d313d';
const GOLD = '#ffc02e';
const WOOD = '#8a5a35';
const RAIL = '#9aa3b5';
const LAMP = '#ffe27a';

/** Eight cells wide with the wheels, around the plane x = 4. */
export const train: BuildPreset = {
  id: 'train',
  make(lib) {
    const b = new Builder(lib, { id: 'train', name: 'Train', description: 'Choo-choo! The little steam engine brings a wagon full of glowing gems.' });
    const both = (pieces: string[]) => b.mirror('x', 4, pieces);

    b.step('Wooden sleepers', 'They lie under the rails.');
    b.repeat([b.add('plate-1x8', [0, 1, 0], { rot: 1, color: WOOD })], 6, [0, 4, 0]);
    b.step('Rails');
    both([b.add('plate-1x8', [7, 0, 1], { color: RAIL }), b.add('plate-1x8', [7, 8, 1], { color: RAIL }), b.add('plate-1x8', [7, 16, 1], { color: RAIL }), b.add('plate-1x3', [7, 24, 1], { color: RAIL })]);

    b.step('Wheels of the engine');
    both([2, 6, 10].map((y) => b.add('wheel', [6, y, 2], { color: RED })));

    b.step('Frame', 'The axles hold it.');
    b.add('plate-6x8', [1, 1, 6], { color: BLACK });
    b.add('plate-6x6', [1, 9, 6], { color: BLACK });
    b.add('slope-4x2', [2, 0, 4], { color: RED });

    b.step('Boiler');
    b.fill('block-2x8', [2, 3, 7], [5, 9, 10], { color: GREEN });
    b.add('block-2x4', [2, 1, 7], { rot: 1, color: BLACK });
    b.step('Round top');
    b.add('block-1x4', [2, 2, 9], { rot: 1, color: BLACK });
    b.add('block-2x2', [3, 1, 11], { color: BLACK });
    b.add('block-2x4', [3, 3, 11], { color: GREEN });
    b.add('block-2x3', [3, 7, 11], { color: GREEN });
    both([b.add('slope-2x1', [5, 1, 11], { rot: 1, color: BLACK }), b.add('slope-4x1', [5, 3, 11], { rot: 1, color: GREEN }), b.add('slope-2x1', [5, 7, 11], { rot: 1, color: GREEN }), b.add('slope-1x1', [5, 9, 11], { rot: 1, color: GREEN })]);

    b.step('Big front lamp');
    b.add('block-1x2', [3, 1, 9], { rot: 1, color: LAMP, glow: 1 });
    both([b.add('block-1x1', [5, 1, 9], { color: BLACK }), b.add('lantern', [6, 1, 7], { color: LAMP, accent: GOLD })]);

    b.step('Chimney and steam dome');
    b.add('round-plate-2x2', [3, 2, 13], { color: GOLD });
    b.add('round-2x2', [3, 2, 14], { color: BLACK });
    b.add('round-2x2', [3, 2, 16], { color: BLACK });
    b.add('round-plate-2x2', [3, 2, 18], { color: GOLD });
    b.add('dome-2x2', [3, 6, 13], { color: GOLD });

    for (const z of [7, 9]) {
      b.step(z === 7 ? 'Cab' : 'The cab grows');
      both([b.add('block-1x4', [6, 10, z], { color: RED }), b.add('block-1x1', [6, 14, z], { color: RED })]);
      b.add('block-1x4', [2, 14, z], { rot: 1, color: RED });
      b.add('block-1x4', [2, 10, z], { rot: 1, color: RED });
    }
    b.step('Cab windows', 'The light inside is on.');
    both([
      b.add('block-1x1', [6, 10, 11], { color: RED }),
      b.add('block-1x1', [6, 10, 13], { color: RED }),
      b.add('window', [6, 11, 11], { rot: 1, color: RED, accent: LAMP }),
      ...b.fill('block-1x2', [6, 13, 11], [6, 14, 14], { color: RED }),
    ]);
    b.step('Front wall of the cab');
    b.add('block-1x4', [2, 14, 11], { rot: 1, color: RED });
    for (const z of [11, 13]) b.add('block-1x4', [2, 10, z], { rot: 1, color: RED });

    b.step('Roof');
    b.add('plate-6x8', [0, 9, 15], { rot: 1, color: BLACK });
    b.add('block-2x6', [3, 9, 16], { color: BLACK });
    both([b.add('slope-4x2', [5, 9, 16], { rot: 1, color: BLACK }), b.add('slope-2x2', [5, 13, 16], { rot: 1, color: BLACK })]);

    b.step('Wheels of the wagon');
    both([b.add('wheel', [6, 17, 2], { color: RED }), b.add('wheel', [6, 22, 2], { color: RED })]);
    b.step('Wagon');
    b.add('plate-6x8', [1, 17, 6], { color: BLACK });
    b.add('plate-2x6', [3, 13, 5], { color: GOLD });
    for (const z of [7, 9]) {
      both([b.add('block-1x6', [6, 18, z], { color: RED })]);
      for (const y of [17, 24]) b.add('block-1x6', [1, y, z], { rot: 1, color: GREEN });
    }

    b.step('Load');
    b.fill('block-2x4', [2, 18, 7], [5, 23, 8], { color: GOLD });
    b.fill('plate-2x4', [2, 18, 9], [5, 23, 9], { color: GOLD });
    b.step('Glow gems', 'They are real treasures!');
    for (const [x, y, color] of [[2, 18, '#ff4fa0'], [4, 18, '#20d8ff'], [3, 20, '#8dff4a'], [5, 20, '#b06bff'], [2, 22, '#20d8ff'], [4, 22, '#ff4fa0'], [5, 23, '#8dff4a']] as const) {
      b.add('glow-gem', [x, y, 10], { color, accent: GOLD });
    }
    return b.done();
  },
};
