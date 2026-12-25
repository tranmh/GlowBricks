import { Builder } from '../../builder.js';
import type { BuildPreset } from './index.js';
import { mosaic } from './mosaic.js';

const SKIN = 27;
const FOOT = 10;
const SHELL = 25;
const SPIRAL = 14;
const MOUTH = 288;
const PINK = 29;
const EYE = 0;

/** One side of the shell, with the front on the left. The letters S are the spiral. */
const SIDE = [
  '..SSSSSS..',
  '.SSOOOOSS.',
  'SSOSSSSOSS',
  'SOSOOOOSOS',
  'SOSOSSOSOS',
  'OOSOOSSOSS',
  '.OOSOOOSS.',
  '..OSSSSS..',
];

/** Five cells wide around the column x = 3. */
export const snail: BuildPreset = {
  id: 'snail',
  make(lib) {
    const b = new Builder(lib, { id: 'snail', name: 'Snail', description: 'It is slow, but it is always at home. The spiral on its shell glows at night.' });
    const both = (pieces: string[]) => b.mirror('x', 3.5, pieces);
    const colors = { S: { color: SPIRAL, glow: 0.45 }, O: { color: SHELL } };

    b.step('Foot', 'A snail has only one foot, but a very long one.');
    b.fill('brick-2x8', [1, 1, 0], [5, 15, 2], { color: FOOT });
    b.add('slope-brick-2x3', [1, 16, 0], { rot: 2, color: FOOT });
    b.add('slope-brick-1x3', [3, 16, 0], { rot: 2, color: FOOT });
    b.add('slope-brick-2x3', [4, 16, 0], { rot: 2, color: FOOT });

    b.step('Body');
    b.fill('brick-2x6', [1, 0, 3], [5, 13, 5], { color: SKIN });
    for (const [x, w] of [[1, 2], [3, 1], [4, 2]]) b.add(`slope-brick-${w}x2`, [x, 14, 3], { rot: 2, color: SKIN });

    const cells = (level: number) => SIDE[SIDE.length - 1 - level];
    const side = (x: number, level: number) => mosaic(b, [x, 4, 6 + 3 * level], [cells(level)], colors, 'y');
    const middle = (level: number) => {
      const start = cells(level).search(/[SO]/);
      b.fill('brick-2x3', [2, 4 + start, 6 + 3 * level], [4, 13 - start, 8 + 3 * level], { rot: 1, color: SHELL });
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
    ['The spiral begins', 'Follow the spiral', 'Middle of the spiral', 'Almost round'].forEach((title, i) => {
      b.step(title, i ? undefined : 'First the left side, then the middle and the right side.');
      side(1, 2 + i);
      if (i % 3) b.step('Fill the middle');
      middle(2 + i);
      b.step('The same on the right side');
      side(5, 2 + i);
    });
    b.step('Top of the shell');
    flat(6);
    b.step('Last row');
    flat(7);

    b.step('Head');
    b.fill('brick-2x3', [1, 1, 6], [5, 2, 8], { rot: 1, color: SKIN });
    both([b.add('brick-1x1', [5, 0, 6], { color: SKIN })]);
    b.add('brick-1x3', [2, 0, 6], { rot: 1, color: MOUTH });
    b.fill('brick-2x3', [2, 0, 9], [4, 2, 11], { rot: 1, color: SKIN });
    both([b.add('round-brick-1x1', [5, 0, 9], { color: PINK }), b.add('brick-1x2', [5, 1, 9], { color: SKIN })]);

    b.step('Eyes', 'They sit on two long stalks.');
    both([...b.fill('round-brick-1x1', [5, 1, 12], [5, 1, 17], { color: SKIN }), b.add('eye', [5, 0, 18], { color: SKIN, accent: EYE })]);
    return b.done();
  },
};
