import { Builder } from '../../builder.js';
import type { BuildPreset } from './index.js';
import { mosaic } from './mosaic.js';

const SKIN = '#9ad84a';
const FOOT = '#6fb53a';
const SHELL = '#ff8a2b';
const SPIRAL = '#ffe14a';
const MOUTH = '#4c8a2a';
const PINK = '#ff7fae';

/** One side of the shell, with the front on the left. The dark letters are the spiral. */
const SIDE = ['..SSSSS..', '.SSOOOSS.', 'SSOSSSOSS', 'SOSOOOSOS', 'SOSOSOSOS', 'SOSOSSOOS', 'OOSOOOOSS', '.OOSOOSS.', '..SSSSS..'];

/** Five cells wide around the column x = 3. */
export const snail: BuildPreset = {
  id: 'snail',
  make(lib) {
    const b = new Builder(lib, { id: 'snail', name: 'Snail', description: 'It is slow, but it is always at home. The spiral on its shell glows at night.' });
    const both = (pieces: string[]) => b.mirror('x', 3.5, pieces);
    const colors = { S: { color: SPIRAL, glow: 0.45 }, O: { color: SHELL } };

    b.step('Foot', 'A snail has only one foot, but a very long one.');
    b.fill('block-2x8', [1, 1, 0], [5, 15, 1], { color: FOOT });
    b.add('slope-2x3', [1, 16, 0], { rot: 2, color: FOOT });
    b.add('slope-1x3', [3, 16, 0], { rot: 2, color: FOOT });
    b.add('slope-2x3', [4, 16, 0], { rot: 2, color: FOOT });

    b.step('Body');
    b.fill('block-2x6', [1, 0, 2], [5, 13, 3], { color: SKIN });
    for (const [x, w] of [[1, 2], [3, 1], [4, 2]]) b.add(`slope-${w}x2`, [x, 14, 2], { rot: 2, color: SKIN });

    const cells = (level: number) => SIDE[SIDE.length - 1 - level];
    const side = (x: number, level: number) => mosaic(b, [x, 5, 4 + 2 * level], [cells(level)], colors, 'y');
    const middle = (level: number) => {
      const start = cells(level).search(/[SO]/);
      const length = 9 - 2 * start;
      b.fill(length === 7 ? 'block-2x4' : 'block-2x3', [2, 5 + start, 4 + 2 * level], [4, 4 + start + length, 5 + 2 * level], { color: SHELL });
    };
    const flat = (level: number) => {
      side(1, level);
      middle(level);
      side(5, level);
    };

    b.step('Shell', 'Both sides look the same.');
    flat(0);
    b.step('The shell grows');
    flat(1);
    ['The spiral begins', 'Follow the spiral', 'Middle of the spiral', 'Around the middle', 'Almost round'].forEach((title, i) => {
      b.step(title, i ? undefined : 'First the left side, then the middle and the right side.');
      side(1, 2 + i);
      if (i % 4) b.step('Fill the middle');
      middle(2 + i);
      b.step('The same on the right side');
      side(5, 2 + i);
    });
    b.step('Top of the shell');
    flat(7);
    b.step('Last row');
    flat(8);

    b.step('Head');
    b.fill('block-2x3', [1, 1, 4], [5, 2, 5], { rot: 1, color: SKIN });
    both([b.add('block-1x1', [5, 0, 4], { color: SKIN })]);
    b.add('block-1x3', [2, 0, 4], { rot: 1, color: MOUTH });
    b.fill('block-2x3', [2, 0, 6], [4, 2, 7], { rot: 1, color: SKIN });
    both([b.add('round-1x1', [5, 0, 6], { color: PINK }), b.add('block-1x2', [5, 1, 6], { color: SKIN })]);

    b.step('Eyes', 'They sit on two long stalks.');
    both([...b.fill('round-1x1', [5, 1, 8], [5, 1, 11], { color: SKIN }), b.add('eye', [5, 0, 12], { color: SKIN, accent: '#17131f' })]);
    return b.done();
  },
};
