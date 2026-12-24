import { Builder } from '../../builder.js';
import type { BuildPreset } from './index.js';

const STONE = '#b7bccb';
const DARK = '#8a90a5';
const WOOD = '#96592b';
const LIGHT = '#ffc93c';

/** Four towers at the corners, a gate at the front, and the keep with its flat roof at the back. */
export const castle: BuildPreset = {
  id: 'castle',
  make(lib) {
    const b = new Builder(lib, { id: 'castle', name: 'Castle', description: 'Four towers, a big gate and a golden crown on the roof. Who lives here?' });
    const both = (pieces: string[]) => b.mirror('x', 11, pieces);

    b.step('Four towers');
    for (const [x, y] of [[0, 0], [16, 0], [0, 14], [16, 14]]) b.addBuild('tower', [x, y, 0]);

    b.step('Gate', 'Two doors side by side.');
    b.add('door', [9, 3, 0], { color: WOOD, accent: DARK });
    b.add('door', [11, 3, 0], { color: WOOD, accent: DARK });
    b.add('window', [9, 3, 6], { color: STONE, accent: LIGHT });
    b.add('window', [11, 3, 6], { color: STONE, accent: LIGHT });
    both([...b.fill('block-1x2', [13, 2, 0], [13, 3, 3], { color: DARK })]);
    b.add('arch-6x1', [8, 2, 4], { color: DARK });

    b.step('Front wall', 'First the left side, then the right side.');
    const front = [...b.fill('block-1x1', [8, 3, 4], [8, 3, 9], { color: STONE }), ...b.fill('block-2x2', [6, 2, 0], [7, 3, 9], { color: STONE })];

    b.step('Other side of the front wall');
    both(front);

    b.step('Side walls');
    const side = b.add('block-2x8', [18, 6, 0], { color: STONE });
    both([side, ...b.repeat([side], 4, [0, 0, 2])]);

    b.step('Top of the walls');
    b.add('plate-2x6', [8, 2, 10], { rot: 1, color: DARK });
    both([b.add('plate-2x2', [14, 2, 10], { color: DARK }), b.add('plate-2x8', [18, 6, 10], { color: DARK })]);
    both([b.add('block-1x1', [12, 2, 11], { color: STONE }), b.add('block-1x1', [14, 2, 11], { color: STONE })]);

    b.step('Battlements of the side walls');
    both([7, 9, 11, 13].map((y) => b.add('block-1x1', [19, y, 11], { color: STONE })));

    /** Four blocks around the keep, which is 8 x 8 at (7, 9). Every second course goes the other way round. */
    const course = (z: number) => {
      const across = (z / 2) % 2 < 1;
      for (const far of [0, 7]) {
        b.add(across ? 'block-1x8' : 'block-1x6', [across ? 7 : 8, 9 + far, z], { rot: 1, color: STONE });
        b.add(across ? 'block-1x6' : 'block-1x8', [7 + far, across ? 10 : 9, z], { color: STONE });
      }
    };

    b.step('Keep', 'This is the big house in the middle.');
    [0, 2, 4].forEach(course);

    b.step('The keep grows');
    [6, 8, 10].forEach(course);

    b.step('Corners and windows');
    for (const [x, y] of [[7, 9], [14, 9], [7, 16], [14, 16]]) b.fill('block-1x1', [x, y, 12], [x, y, 15], { color: DARK });
    for (const x of [8, 12]) b.add('window', [x, 9, 12], { color: STONE, accent: LIGHT });
    for (const z of [12, 14]) b.add('block-1x2', [10, 9, z], { rot: 1, color: STONE });

    b.step('More windows');
    for (const y of [10, 14]) {
      b.add('window', [7, y, 12], { rot: 3, color: STONE, accent: LIGHT });
      b.add('window', [14, y, 12], { rot: 1, color: STONE, accent: LIGHT });
    }
    for (const x of [7, 14]) for (const z of [12, 14]) b.add('block-1x2', [x, 12, z], { color: STONE });

    b.step('Back of the keep');
    for (const x of [8, 12]) b.add('window', [x, 16, 12], { rot: 2, color: STONE, accent: LIGHT });
    for (const z of [12, 14]) b.add('block-1x2', [10, 16, z], { rot: 1, color: STONE });

    b.step('Top of the keep');
    [16, 18].forEach(course);
    b.add('plate-8x8', [7, 9, 20], { color: DARK });

    b.step('Roof and crown', 'The four plates leave a hole in the middle. The crown goes there.');
    b.add('plate-4x6', [6, 8, 21], { color: STONE });
    b.add('plate-4x6', [10, 8, 21], { rot: 1, color: STONE });
    b.add('plate-4x6', [12, 12, 21], { color: STONE });
    b.add('plate-4x6', [6, 14, 21], { rot: 1, color: STONE });
    b.add('crown', [10, 12, 21]);

    b.step('Last battlements');
    for (const [x, y] of [[6, 8], [15, 8], [6, 17], [15, 17]] as const) b.add('block-1x1', [x, y, 22], { color: STONE });
    for (const [x, y, rot] of [[8, 8, 1], [12, 8, 1], [10, 17, 1], [6, 11, 0], [6, 14, 0], [15, 11, 0], [15, 14, 0]] as const) {
      b.add('block-1x2', [x, y, 22], { rot, color: STONE });
    }

    b.step('Way to the gate');
    b.add('plate-2x4', [9, 0, 0], { rot: 1, color: WOOD });
    both([b.add('lantern', [14, 0, 0], { color: LIGHT, accent: '#2b2d3a' })]);
    return b.done();
  },
};
