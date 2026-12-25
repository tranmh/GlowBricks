import { Builder } from '../../builder.js';
import type { BuildPreset } from './index.js';
import { stack } from './mosaic.js';

const GREEN = 2;
const RED = 4;
const BLACK = 0;
const GOLD = 191;
const WOOD = 70;
const RAIL = 71;
const LAMP = 226;

/** Eight cells wide with the wheels, around the plane x = 4. */
export const train: BuildPreset = {
  id: 'train',
  make(lib) {
    const b = new Builder(lib, { id: 'train', name: 'Train', description: 'Choo-choo! The little steam engine brings a wagon full of glowing gems.' });
    const both = (pieces: string[]) => b.mirror('x', 4, pieces);
    const wheels = (z: number, places: readonly number[]) => both(places.map((y) => b.add('wheel-small', [6, y, z], { color: RED })));

    b.step('Wooden sleepers', 'They lie under the rails.');
    b.repeat([b.add('plate-1x8', [0, 1, 0], { rot: 1, color: WOOD })], 6, [0, 4, 0]);
    b.step('Rails');
    both([b.add('plate-1x8', [7, 0, 1], { color: RAIL }), b.add('plate-1x8', [7, 8, 1], { color: RAIL }), b.add('plate-1x8', [7, 16, 1], { color: RAIL }), b.add('plate-1x3', [7, 24, 1], { color: RAIL })]);

    b.step('Small wheels of the engine');
    wheels(2, [1, 4, 12]);

    b.step('Frame', 'The axles hold it.');
    b.add('plate-6x8', [1, 1, 5], { color: BLACK });
    b.add('plate-6x6', [1, 9, 5], { color: BLACK });
    b.add('slope-brick-4x2', [2, 0, 2], { color: RED });
    b.step('Big wheels', 'The steam turns them. Their axles lie on the frame.');
    both([b.add('wheel-big', [6, 7, 2], { color: RED })]);

    b.step('Boiler');
    b.fill('brick-2x8', [2, 3, 6], [5, 10, 8], { color: GREEN });
    b.add('brick-1x4', [2, 2, 6], { rot: 1, color: BLACK });
    b.step('Big front lamp');
    b.add('brick-1x2', [3, 1, 6], { rot: 1, color: LAMP, glow: 1 });
    both([b.add('brick-1x1', [5, 1, 6], { color: BLACK }), b.add('lantern', [6, 1, 6], { color: LAMP, accent: GOLD })]);
    b.step('Round top');
    b.add('plate-2x4', [2, 1, 9], { rot: 1, color: BLACK });
    b.fill('plate-2x8', [2, 3, 9], [5, 10, 9], { color: GREEN });
    both([b.add('slope-brick-2x2', [4, 1, 10], { rot: 1, color: BLACK }), b.add('slope-brick-4x2', [4, 3, 10], { rot: 1, color: GREEN }), b.add('slope-brick-4x2', [4, 7, 10], { rot: 1, color: GREEN })]);

    b.step('Chimney and steam dome');
    b.add('round-plate-2x2', [3, 1, 13], { color: GOLD });
    b.fill('round-brick-2x2', [3, 1, 14], [4, 2, 19], { color: BLACK });
    b.add('round-plate-2x2', [3, 1, 20], { color: GOLD });
    b.add('dome-brick-2x2', [3, 6, 13], { color: GOLD });

    for (const z of [6, 9]) {
      b.step(z === 6 ? 'Cab' : 'The cab grows');
      both([b.add('brick-1x4', [6, 11, z], { color: RED })]);
      for (const y of [11, 14]) b.add('brick-1x4', [2, y, z], { rot: 1, color: RED });
    }
    b.step('Cab windows', 'The light inside is on.');
    both([
      ...stack(b, '1x1', [6, 11, 12], { color: RED }),
      b.add('window', [6, 12, 12], { rot: 1, color: RED, accent: LAMP }),
      ...stack(b, '1x1', [6, 14, 12], { color: RED }),
    ]);
    b.step('Front wall of the cab');
    stack(b, '1x4', [2, 11, 12], { rot: 1, color: RED });

    b.step('Roof');
    b.add('plate-6x8', [0, 10, 16], { rot: 1, color: BLACK });
    b.add('brick-2x6', [3, 10, 17], { color: BLACK });
    both([b.add('slope-brick-4x2', [5, 10, 17], { rot: 1, color: BLACK }), b.add('slope-brick-2x2', [5, 14, 17], { rot: 1, color: BLACK })]);

    b.step('Wheels of the wagon');
    wheels(2, [17, 22]);
    b.step('Wagon');
    b.add('plate-6x8', [1, 17, 5], { color: BLACK });
    b.add('plate-2x6', [3, 13, 4], { color: GOLD });
    for (const z of [6, 9]) {
      both([b.add('brick-1x6', [6, 18, z], { color: RED })]);
      for (const y of [17, 24]) b.add('brick-1x6', [1, y, z], { rot: 1, color: GREEN });
    }

    b.step('Load');
    b.fill('brick-2x4', [2, 18, 6], [5, 23, 8], { color: GOLD });
    b.fill('plate-2x4', [2, 18, 9], [5, 23, 9], { color: GOLD });
    b.step('Glow gems', 'They are real treasures!');
    for (const [x, y, color] of [[2, 18, 5], [4, 18, 322], [3, 20, 27], [5, 20, 30], [2, 22, 322], [4, 22, 5], [5, 23, 27]] as const) {
      b.add('glow-gem', [x, y, 10], { color, accent: GOLD });
    }
    return b.done();
  },
};
