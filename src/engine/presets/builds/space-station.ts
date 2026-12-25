import { Builder } from '../../builder.js';
import type { BuildPreset } from './index.js';
import { stack } from './mosaic.js';

const FLOOR = 71;
const WHITE = 15;
const DARK = 72;
const ORANGE = 25;
const GREEN = 2;
const RED = 4;
const PANEL = [1, 73];
const GLASS = 322;
const LAMP = 191;

/** The house is in the middle, the rocket stands on the left and the UFO on the right. */
export const spaceStation: BuildPreset = {
  id: 'space-station',
  make(lib) {
    const b = new Builder(lib, { id: 'space-station', name: 'Space station', description: 'Rockets and flying saucers park here. Big solar panels make the power.' });
    const both = (pieces: string[]) => b.mirror('x', 15, pieces);

    b.step('Floor');
    for (const y of [8, 0]) for (const x of [0, 8, 16, 24]) b.add('plate-8x8', [x, y, 0], { color: FLOOR });

    b.step('Landing pads', 'The lamps show where to land.');
    b.add('plate-8x8', [0, 0, 1], { color: ORANGE });
    b.add('plate-8x8', [22, 1, 1], { color: GREEN });
    for (const [x, y] of [[0, 0], [7, 0], [0, 7], [7, 7]]) b.add('round-plate-1x1', [x, y, 2], { color: LAMP, glow: 1 });
    for (const [x, y] of [[22, 1], [29, 1], [22, 8], [29, 8]]) b.add('round-plate-1x1', [x, y, 2], { color: LAMP, glow: 1 });

    b.step('Front of the house');
    b.add('door', [14, 9, 1], { color: GLASS, accent: DARK });
    both([
      ...b.fill('brick-1x1', [16, 9, 1], [16, 9, 6], { color: WHITE }),
      ...b.fill('plate-1x2', [17, 9, 1], [18, 9, 2], { rot: 1, color: WHITE }),
      b.add('window', [17, 9, 3], { color: WHITE, accent: GLASS }),
    ]);

    b.step('Walls');
    for (const z of [1, 4]) {
      both([b.add('brick-1x4', [18, 10, z], { color: WHITE })]);
      b.add('brick-1x8', [11, 14, z], { rot: 1, color: WHITE });
    }

    b.step('Roof');
    b.add('plate-6x8', [11, 9, 7], { rot: 1, color: DARK });
    b.add('round-brick-4x4', [13, 10, 8], { color: WHITE });
    b.add('antenna', [10, 9, 8], { color: RED, accent: FLOOR });
    b.add('beacon', [17, 9, 8], { color: RED, accent: FLOOR });

    b.step('Mast');
    b.add('round-plate-4x4', [13, 10, 11], { color: ORANGE });
    b.repeat([b.add('round-brick-4x4', [13, 10, 12], { color: WHITE })], 2, [0, 0, 3]);
    b.add('round-plate-4x4', [13, 10, 21], { color: ORANGE });

    b.step('Arms');
    b.add('plate-2x8', [7, 11, 22], { rot: 1, color: DARK });
    b.add('plate-2x8', [15, 11, 22], { rot: 1, color: DARK });
    b.add('round-plate-4x4', [13, 10, 23], { color: WHITE });

    b.step('Solar panels', 'They turn sunlight into power.');
    const panel = [b.add('plate-8x8', [18, 8, 23], { color: WHITE })];
    for (const y of [8, 12]) for (const x of [18, 20, 22, 24]) panel.push(b.add('tile-2x4', [x, y, 24], { color: PANEL[(x + y / 2) / 2 % 2], glow: 0.25 }));

    b.step('The other solar panel');
    both(panel);

    b.step('Control room');
    stack(b, '2x2', [14, 11, 24], { color: WHITE });
    for (const [x, y, rot] of [[14, 10, 0], [16, 11, 1], [14, 13, 2], [13, 11, 3]] as const) {
      b.add('window', [x, y, 24], { rot, color: DARK, accent: LAMP });
    }
    b.add('round-plate-4x4', [13, 10, 28], { color: ORANGE });
    b.add('dome-brick-4x4', [13, 10, 29], { color: GLASS, glow: 0.5 });

    b.step('Visitors', 'The rocket parks on the left, the UFO on the right.');
    b.addBuild('rocket', [0, 2, 2]);
    b.addBuild('ufo', [20, 0, 2]);
    return b.done();
  },
};
