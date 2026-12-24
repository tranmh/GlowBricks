import { Builder } from '../../builder.js';
import type { BuildPreset } from './index.js';
import { mosaic } from './mosaic.js';

const BROWN = '#a5673a';
const DARK = '#6b3d24';
const CREAM = '#ffe9c2';
const TAN = '#e0a765';
const AMBER = '#ffc21a';
const BEAK = '#ff8a1f';
const WOOD = '#5b4636';
const LEAF = '#4caf50';

/** Nine cells wide around the column x = 8, where the beak is. */
export const owl: BuildPreset = {
  id: 'owl',
  make(lib) {
    const b = new Builder(lib, { id: 'owl', name: 'Owl', description: 'It sleeps all day. At night its big eyes shine, and it sees everything.' });
    const both = (pieces: string[]) => b.mirror('x', 8.5, pieces);
    const blocks = {
      B: { family: 'block', color: BROWN },
      D: { family: 'block', color: DARK },
    } as const;

    b.step('Branch', 'The owl needs a good place to sit.');
    b.fill('block-2x8', [1, 3, 0], [15, 4, 1], { rot: 1, color: WOOD });
    b.add('block-1x8', [1, 2, 0], { rot: 1, color: WOOD });
    b.add('block-1x6', [9, 2, 0], { rot: 1, color: WOOD });

    b.step('Leaves and feet');
    both([b.add('wedge-2x3-left', [14, 2, 2], { color: LEAF }), b.add('wedge-2x3-left', [14, 2, 3], { rot: 3, color: LEAF })]);
    both([b.add('slope-1x2', [9, 1, 2], { color: BEAK }), b.add('slope-1x2', [10, 1, 2], { color: BEAK })]);

    b.step('Tummy', 'The light spots are soft feathers.');
    /** Two rows, one of them two blocks deep. The next course is the other way round, so that all of it holds together. */
    const back = (z: number, single: number, double: number) => {
      b.fill('block-1x6', [4, single, z], [12, single, z + 1], { rot: 1, color: BROWN });
      b.fill('block-2x6', [4, double, z], [12, double + 1, z + 1], { rot: 1, color: BROWN });
    };
    /** Feathers from the middle to the side, first with blocks that reach into the body and then a flat row. */
    const deep = (z: number, feathers: readonly string[]) => {
      feathers.forEach((color, i) => (i ? both([b.add('block-1x2', [8 + i, 2, z], { color })]) : b.add('block-1x2', [8, 2, z], { color })));
      const rest = 5 - feathers.length;
      both([b.add(`block-${rest}x2`, [13 - rest, 2, z], { color: BROWN })]);
    };
    const flat = (z: number, row: string) => mosaic(b, [4, 2, z], [row], { B: { color: BROWN }, C: { color: CREAM }, T: { color: TAN } });
    b.add('block-1x1', [8, 2, 2], { color: BROWN });
    back(2, 3, 4);
    b.step('Soft feathers');
    deep(4, [CREAM, TAN, CREAM]);
    b.step('Back of the tummy');
    b.fill('block-2x6', [4, 4, 4], [12, 5, 5], { rot: 1, color: BROWN });
    back(6, 5, 3);
    b.step('More feathers');
    flat(6, 'BTCTCTCTB');
    b.step('Chest');
    deep(8, [CREAM, TAN, CREAM]);
    b.fill('block-2x6', [4, 4, 8], [12, 5, 9], { rot: 1, color: BROWN });
    b.step('Neck');
    flat(10, 'BBBCTCBBB');
    back(10, 5, 3);

    b.step('Shoulders', 'They are wider than the body, so that the wings can hang from them.');
    for (const y of [2, 4]) {
      b.add('block-2x3', [7, y, 12], { rot: 1, color: y > 2 ? BROWN : CREAM });
      both([b.add('block-2x4', [10, y, 12], { rot: 1, color: BROWN })]);
    }

    b.step('Wings');
    both([
      b.add('block-2x4', [13, 2, 10], { color: DARK }),
      b.add('block-2x4', [13, 2, 8], { color: DARK }),
      b.add('slope-down-4x2', [13, 2, 6], { rot: 1, color: DARK }),
      b.add('slope-4x1', [14, 2, 12], { rot: 1, color: DARK }),
      b.add('block-1x3', [13, 3, 4], { color: DARK }),
    ]);

    b.step('Chin');
    b.layer(14, ['BBBBBBBBB', 'BBBBBBBBB', 'BBBBBBBBB', 'BBBBBBBBB'], blocks, [4, 2]);
    b.step('Behind the eyes');
    const amber = { color: AMBER, glow: 0.6 };
    b.layer(16, ['BBBBBBBBB', 'BBBBBBBBB', 'BBBBBBBBB'], blocks, [4, 3]);
    b.step('Lower half of the eyes');
    both([b.add('block-1x3', [9, 2, 16], { rot: 1, ...amber }), b.add('block-1x1', [12, 2, 16], { color: BROWN })]);
    b.add('slope-down-1x2', [8, 1, 16], { color: BEAK });

    b.layer(18, ['BBBBBBBBB', 'BBBBBBBBB', 'BBBBBBBBB'], blocks, [4, 3]);
    b.step('Eyes and beak', 'Now it can see you!');
    b.add('slope-1x2', [8, 1, 18], { color: BEAK });
    both([
      b.add('block-1x1', [9, 2, 18], amber),
      b.add('eye', [10, 1, 18], { color: AMBER, accent: '#17131f' }),
      b.add('block-1x1', [11, 2, 18], amber),
      b.add('block-1x1', [12, 2, 18], { color: BROWN }),
    ]);

    b.step('Upper half of the eyes');
    b.layer(20, ['BBBBBBBBB', 'BBBBBBBBB', 'BBBBBBBBB'], blocks, [4, 3]);
    both([b.add('block-1x3', [9, 2, 20], { rot: 1, ...amber }), b.add('block-1x1', [12, 2, 20], { color: BROWN })]);
    b.add('block-1x1', [8, 2, 20], { color: BROWN });

    b.step('Top of the head');
    b.layer(22, ['DDDDDDDDD', 'DDDDDDDDD', 'DDDDDDDDD', 'DDDDDDDDD'], blocks, [4, 2]);

    b.step('Ears', 'They are not really ears. They are feathers that stand up.');
    both([
      b.add('slope-1x3', [10, 2, 24], { rot: 3, color: DARK }),
      b.add('slope-1x3', [10, 3, 24], { rot: 3, color: DARK }),
      b.add('slope-2x1', [11, 4, 24], { rot: 2, color: DARK }),
      b.add('slope-1x2', [11, 2, 26], { rot: 3, color: DARK }),
      b.add('slope-1x2', [11, 3, 26], { rot: 3, color: DARK }),
      b.add('cone-1x1', [12, 2, 28], { color: DARK }),
    ]);
    return b.done();
  },
};
