import { Builder } from '../../builder.js';
import type { BuildPreset } from './index.js';
import { mosaic } from './mosaic.js';

const BROWN = 84;
const DARK = 70;
const CREAM = 19;
const TAN = 92;
const AMBER = 191;
const BEAK = 25;
const WOOD = 308;
const LEAF = 10;
const EYE = 0;

/** Nine cells wide around the column x = 8, where the beak is. */
export const owl: BuildPreset = {
  id: 'owl',
  make(lib) {
    const b = new Builder(lib, { id: 'owl', name: 'Owl', description: 'It sleeps all day. At night its big eyes shine, and it sees everything.' });
    const both = (pieces: string[]) => b.mirror('x', 8.5, pieces);
    const bricks = {
      B: { family: 'brick', color: BROWN },
      D: { family: 'brick', color: DARK },
    } as const;

    b.step('Branch', 'The owl needs a good place to sit.');
    b.fill('brick-2x8', [1, 3, 0], [15, 4, 2], { rot: 1, color: WOOD });
    b.add('brick-1x8', [1, 2, 0], { rot: 1, color: WOOD });
    b.add('brick-1x6', [9, 2, 0], { rot: 1, color: WOOD });

    b.step('Leaves and feet');
    both([b.add('wedge-2x3-left', [14, 2, 3], { color: LEAF }), b.add('wedge-2x3-left', [14, 2, 4], { rot: 3, color: LEAF })]);
    both([b.add('slope-brick-1x2', [9, 1, 3], { color: BEAK }), b.add('slope-brick-1x2', [10, 1, 3], { color: BEAK })]);

    b.step('Tummy', 'The light spots are soft feathers.');
    /** Two rows, one of them two bricks deep. The next course is the other way round, so that all of it holds together. */
    const back = (z: number, single: number, double: number) => {
      b.fill('brick-1x6', [4, single, z], [12, single, z + 2], { rot: 1, color: BROWN });
      b.fill('brick-2x6', [4, double, z], [12, double + 1, z + 2], { rot: 1, color: BROWN });
    };
    /** Feathers from the middle to the side, first with bricks that reach into the body and then a flat row. */
    const deep = (z: number, feathers: readonly number[]) => {
      feathers.forEach((color, i) => (i ? both([b.add('brick-1x2', [8 + i, 2, z], { color })]) : b.add('brick-1x2', [8, 2, z], { color })));
      const rest = 5 - feathers.length;
      both([rest === 2 ? b.add('brick-2x2', [11, 2, z], { color: BROWN }) : b.add('brick-2x3', [10, 2, z], { rot: 1, color: BROWN })]);
    };
    const flat = (z: number, row: string) => mosaic(b, [4, 2, z], [row], { B: { color: BROWN }, C: { color: CREAM }, T: { color: TAN } });
    b.add('brick-1x1', [8, 2, 3], { color: BROWN });
    back(3, 3, 4);
    b.step('Soft feathers');
    deep(6, [CREAM, TAN, CREAM]);
    b.step('Back of the tummy');
    b.fill('brick-2x6', [4, 4, 6], [12, 5, 8], { rot: 1, color: BROWN });
    back(9, 5, 3);
    b.step('More feathers');
    flat(9, 'BTCTCTCTB');
    b.step('Chest');
    deep(12, [TAN, CREAM]);
    b.fill('brick-2x6', [4, 4, 12], [12, 5, 14], { rot: 1, color: BROWN });

    b.step('Shoulders', 'They are wider than the body, so that the wings can hang from them.');
    for (const y of [2, 4]) {
      b.add('brick-2x3', [7, y, 15], { rot: 1, color: y > 2 ? BROWN : CREAM });
      both([b.add('brick-2x4', [10, y, 15], { rot: 1, color: BROWN })]);
    }

    b.step('Wings');
    both([
      b.add('brick-2x4', [13, 2, 12], { color: DARK }),
      b.add('brick-2x4', [13, 2, 9], { color: DARK }),
      b.add('slope-brick-down-2x2', [13, 2, 6], { rot: 1, color: DARK }),
      b.add('slope-brick-down-2x2', [13, 4, 6], { rot: 1, color: DARK }),
      b.add('brick-1x3', [13, 3, 3], { color: DARK }),
      b.add('brick-1x4', [14, 2, 15], { color: DARK }),
      b.add('slope-brick-4x2', [13, 2, 18], { rot: 1, color: DARK }),
    ]);

    b.step('Chin');
    b.layer(18, Array(4).fill('BBBBBBBBB'), bricks, [4, 2]);
    b.step('Behind the eyes');
    const amber = { color: AMBER, glow: 0.6 };
    b.layer(21, Array(3).fill('BBBBBBBBB'), bricks, [4, 3]);
    b.step('Lower part of the eyes');
    both([b.add('brick-1x3', [9, 2, 21], { rot: 1, ...amber }), b.add('brick-1x1', [12, 2, 21], { color: BROWN })]);
    b.add('slope-brick-down-1x2', [8, 1, 21], { color: BEAK });

    b.step('Eyes and beak', 'Now it can see you!');
    // The eyes are as high as two plates, and so is everything beside them.
    for (const z of [24, 25]) {
      b.layer(z, Array(3).fill('BBBBBBBBB'), { B: { family: 'plate', color: BROWN } }, [4, 3]);
      both([b.add('plate-1x1', [9, 2, z], amber), b.add('plate-1x1', [11, 2, z], amber), b.add('plate-1x1', [12, 2, z], { color: BROWN })]);
    }
    b.add('slope-brick-1x2', [8, 1, 24], { color: BEAK });
    both([b.add('eye', [10, 1, 24], { color: AMBER, accent: EYE })]);

    b.step('Upper part of the eyes');
    b.layer(26, Array(3).fill('BBBBBBBBB'), bricks, [4, 3]);
    both([b.add('brick-1x3', [9, 2, 26], { rot: 1, ...amber }), b.add('brick-1x1', [12, 2, 26], { color: BROWN })]);
    for (const z of [27, 28]) b.add('plate-1x1', [8, 2, z], { color: BROWN });

    b.step('Top of the head');
    b.layer(29, Array(4).fill('DDDDDDDDD'), bricks, [4, 2]);

    b.step('Ears', 'They are not really ears. They are feathers that stand up.');
    both([
      b.add('slope-brick-1x3', [10, 2, 32], { rot: 3, color: DARK }),
      b.add('slope-brick-1x3', [10, 3, 32], { rot: 3, color: DARK }),
      b.add('slope-brick-2x2', [11, 4, 32], { rot: 2, color: DARK }),
      b.add('slope-brick-1x2', [11, 3, 35], { rot: 3, color: DARK }),
      b.add('cone-brick-1x1', [12, 2, 35], { color: DARK }),
    ]);
    return b.done();
  },
};
