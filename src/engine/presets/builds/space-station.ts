import { Builder } from '../../builder.js';
import type { BuildPreset } from './index.js';

const FLOOR = '#7d86a3';
const WHITE = '#eef1f8';
const DARK = '#3b4056';
const PANEL = ['#1f57e0', '#4b8dff'];
const GLASS = '#5cf0ff';
const LAMP = '#ffc93c';

/** The house is in the middle, the rocket stands on the left and the UFO on the right. */
export const spaceStation: BuildPreset = {
  id: 'space-station',
  make(lib) {
    const b = new Builder(lib, { id: 'space-station', name: 'Space station', description: 'Rockets and flying saucers park here. Big solar panels make the power.' });
    const both = (pieces: string[]) => b.mirror('x', 15, pieces);

    b.step('Floor');
    for (const y of [8, 0]) for (const x of [0, 8, 16, 24]) b.add('plate-8x8', [x, y, 0], { color: FLOOR });

    b.step('Landing pads', 'The lamps show where to land.');
    b.add('plate-8x8', [0, 0, 1], { color: '#ff8a1f' });
    b.add('plate-8x8', [22, 1, 1], { color: '#2fbf71' });
    for (const [x, y] of [[0, 0], [7, 0], [0, 7], [7, 7]]) b.add('round-plate-1x1', [x, y, 2], { color: LAMP, glow: 1 });
    for (const [x, y] of [[22, 1], [29, 1], [22, 8], [29, 8]]) b.add('round-plate-1x1', [x, y, 2], { color: LAMP, glow: 1 });

    b.step('Front of the house');
    b.add('door', [14, 9, 1], { color: GLASS, accent: DARK });
    both([
      ...b.fill('block-1x1', [16, 9, 1], [16, 9, 6], { color: WHITE }),
      b.add('block-1x2', [17, 9, 1], { rot: 1, color: WHITE }),
      b.add('window', [17, 9, 3], { color: WHITE, accent: GLASS }),
    ]);

    b.step('Walls');
    for (const z of [1, 3, 5]) {
      both([b.add('block-1x4', [18, 10, z], { color: WHITE })]);
      b.add('block-1x8', [11, 14, z], { rot: 1, color: WHITE });
    }

    b.step('Roof');
    b.add('plate-6x8', [11, 9, 7], { rot: 1, color: DARK });
    b.add('round-4x4', [13, 10, 8], { color: WHITE });
    b.add('antenna', [10, 9, 8]);
    b.add('beacon', [17, 9, 8], { color: '#ff3b30' });

    b.step('Mast');
    b.add('round-plate-4x4', [13, 10, 10], { color: '#ff8a1f' });
    b.repeat([b.add('round-4x4', [13, 10, 11], { color: WHITE })], 2, [0, 0, 2]);
    b.add('round-plate-4x4', [13, 10, 17], { color: '#ff8a1f' });

    b.step('Arms');
    b.add('plate-2x8', [7, 11, 18], { rot: 1, color: DARK });
    b.add('plate-2x8', [15, 11, 18], { rot: 1, color: DARK });
    b.add('round-plate-4x4', [13, 10, 19], { color: WHITE });

    b.step('Solar panels', 'They turn sunlight into power.');
    const panel = [b.add('plate-8x8', [18, 8, 19], { color: WHITE })];
    for (const y of [8, 12]) for (const x of [18, 20, 22, 24]) panel.push(b.add('tile-2x4', [x, y, 20], { color: PANEL[(x + y / 2) / 2 % 2], glow: 0.25 }));

    b.step('The other solar panel');
    both(panel);

    b.step('Control room');
    b.fill('block-2x2', [14, 11, 20], [15, 12, 23], { color: WHITE });
    for (const [x, y, rot] of [[14, 10, 0], [16, 11, 1], [14, 13, 2], [13, 11, 3]] as const) {
      b.add('window', [x, y, 20], { rot, color: DARK, accent: LAMP });
    }
    b.add('round-plate-4x4', [13, 10, 24], { color: '#ff8a1f' });
    b.add('dome-4x4', [13, 10, 25], { color: GLASS, glow: 0.5 });

    b.step('Visitors', 'The rocket parks on the left, the UFO on the right.');
    b.addBuild('rocket', [0, 2, 2]);
    b.addBuild('ufo', [20, 0, 2]);
    return b.done();
  },
};
