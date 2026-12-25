import { Builder } from '../../builder.js';
import type { BuildPreset } from './index.js';
import { stack } from './mosaic.js';

const STONE = 71;
const DARK = 72;
const WOOD = 70;
const LIGHT = 191;
const BLACK = 0;
const JEWEL = 4;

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
    b.fill('plate-1x4', [9, 3, 10], [12, 3, 11], { rot: 1, color: DARK });
    both(b.fill('brick-1x2', [13, 2, 0], [13, 3, 5], { color: DARK }));
    b.add('arch-brick-6x1-high', [8, 2, 6], { color: DARK });

    b.step('Front wall', 'First the left side, then the right side.');
    const front = [...b.fill('brick-1x1', [8, 3, 6], [8, 3, 11], { color: STONE }), ...b.fill('brick-2x2', [6, 2, 0], [7, 3, 11], { color: STONE })];

    b.step('Other side of the front wall');
    both(front);

    b.step('Side walls');
    const side = b.add('brick-2x8', [18, 6, 0], { color: STONE });
    both([side, ...b.repeat([side], 3, [0, 0, 3])]);

    b.step('Top of the walls');
    b.add('plate-2x6', [8, 2, 12], { rot: 1, color: DARK });
    both([b.add('plate-2x2', [14, 2, 12], { color: DARK }), b.add('plate-2x8', [18, 6, 12], { color: DARK })]);
    both([b.add('brick-1x1', [12, 2, 13], { color: STONE }), b.add('brick-1x1', [14, 2, 13], { color: STONE })]);

    b.step('Battlements of the side walls');
    both([7, 9, 11, 13].map((y) => b.add('brick-1x1', [19, y, 13], { color: STONE })));

    /** Four bricks around the keep, which is 8 x 8 at (7, 9). Every second course goes the other way round. */
    const course = (z: number, across: boolean) => {
      for (const far of [0, 7]) {
        b.add(across ? 'brick-1x8' : 'brick-1x6', [across ? 7 : 8, 9 + far, z], { rot: 1, color: STONE });
        b.add(across ? 'brick-1x6' : 'brick-1x8', [7 + far, across ? 10 : 9, z], { color: STONE });
      }
    };

    b.step('Keep', 'This is the big house in the middle.');
    course(0, false);
    course(3, true);

    b.step('The keep grows');
    course(6, false);
    course(9, true);
    course(12, false);

    b.step('Corners and windows');
    for (const [x, y] of [[7, 9], [14, 9], [7, 16], [14, 16]]) stack(b, '1x1', [x, y, 15], { color: DARK });
    for (const x of [8, 12]) b.add('window', [x, 9, 15], { color: STONE, accent: LIGHT });
    stack(b, '1x2', [10, 9, 15], { rot: 1, color: STONE });

    b.step('More windows');
    for (const y of [10, 14]) {
      b.add('window', [7, y, 15], { rot: 3, color: STONE, accent: LIGHT });
      b.add('window', [14, y, 15], { rot: 1, color: STONE, accent: LIGHT });
    }
    for (const x of [7, 14]) stack(b, '1x2', [x, 12, 15], { color: STONE });

    b.step('Back of the keep');
    for (const x of [8, 12]) b.add('window', [x, 16, 15], { rot: 2, color: STONE, accent: LIGHT });
    stack(b, '1x2', [10, 16, 15], { rot: 1, color: STONE });

    b.step('Top of the keep');
    course(19, true);
    course(22, false);
    b.add('plate-8x8', [7, 9, 25], { color: DARK });

    b.step('Roof and crown', 'The four plates leave a hole in the middle. The crown goes there.');
    b.add('plate-4x6', [6, 8, 26], { color: STONE });
    b.add('plate-4x6', [10, 8, 26], { rot: 1, color: STONE });
    b.add('plate-4x6', [12, 12, 26], { color: STONE });
    b.add('plate-4x6', [6, 14, 26], { rot: 1, color: STONE });
    b.add('crown', [10, 12, 26], { color: LIGHT, accent: JEWEL });

    b.step('Last battlements');
    for (const [x, y] of [[6, 8], [15, 8], [6, 17], [15, 17]] as const) b.add('brick-1x1', [x, y, 27], { color: STONE });
    for (const [x, y, rot] of [[10, 8, 1], [10, 17, 1], [6, 11, 0], [6, 14, 0], [15, 11, 0], [15, 14, 0]] as const) {
      b.add('brick-1x2', [x, y, 27], { rot, color: STONE });
    }

    b.step('Way to the gate');
    b.add('plate-2x4', [9, 0, 0], { rot: 1, color: WOOD });
    both([b.add('lantern', [14, 0, 0], { color: LIGHT, accent: BLACK })]);
    return b.done();
  },
};
