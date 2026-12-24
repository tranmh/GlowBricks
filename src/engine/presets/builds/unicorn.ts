import { Builder } from '../../builder.js';
import type { BuildPreset } from './index.js';

const WHITE = '#f8f6ff';
const PINK = '#ff8fc4';
const GOLD = '#ffc531';
const RAINBOW = ['#ff4f79', '#ff9f2e', '#ffe14a', '#45d17a', '#3fa9ff', '#9a5cff'];

/** Five cells wide around the column x = 4, where the horn is. */
export const unicorn: BuildPreset = {
  id: 'unicorn',
  make(lib) {
    const b = new Builder(lib, { id: 'unicorn', name: 'Unicorn', description: 'Its mane has all the colours of the rainbow, and its horn lights up the night.' });
    const both = (pieces: string[]) => b.mirror('x', 4.5, pieces);
    const W = { W: { family: 'block', color: WHITE }, P: { family: 'block', color: PINK } } as const;

    b.step('Four legs with golden hooves');
    both(
      [5, 11].flatMap((y) => [
        b.add('round-2x2', [5, y, 0], { color: GOLD }),
        b.add('round-2x2', [5, y, 2], { color: WHITE }),
        b.add('round-2x2', [5, y, 4], { color: WHITE }),
      ]),
    );

    b.step('Tummy');
    both([b.add('plate-2x8', [5, 5, 6], { color: WHITE })]);
    b.layer(7, Array(8).fill('WWWWW'), W, [2, 5]);

    b.step('Body');
    b.layer(9, Array(8).fill('WWWWW'), W, [2, 5]);

    b.step('Round back');
    b.layer(11, Array(8).fill('WWW'), W, [3, 5]);
    both([5, 9].map((y) => b.add('slope-4x1', [6, y, 11], { rot: 1, color: WHITE })));

    b.step('Neck');
    b.layer(13, ['WWW', 'WWW', 'WWW'], W, [3, 4]);
    b.layer(15, ['WWW', 'WWW', 'WWW'], W, [3, 4]);

    b.step('Mouth');
    for (const x of [3, 4, 5]) b.add('plate-1x6', [x, 0, 17], { color: PINK });

    b.step('Nose');
    for (const [y, left] of [[5, 3], [3, 2]] as const) {
      b.add(`block-2x${left}`, [2, y, 18], { rot: left > 2 ? 1 : 0, color: WHITE });
      b.add(`block-2x${5 - left}`, [2 + left, y, 18], { rot: left > 2 ? 0 : 1, color: WHITE });
    }
    b.add('block-1x3', [2, 2, 18], { rot: 1, color: WHITE });
    b.add('block-1x2', [5, 2, 18], { rot: 1, color: WHITE });
    b.add('block-1x3', [3, 1, 18], { rot: 1, color: WHITE });
    b.add('block-1x3', [3, 0, 18], { rot: 1, color: PINK });
    both([b.add('plate-1x4', [6, 2, 17], { color: WHITE })]);

    b.step('Eyes');
    both([b.add('eye', [6, 2, 20], { color: WHITE, accent: '#3a2a6a' })]);
    for (const x of [3, 4, 5]) b.add('slope-1x2', [x, 1, 20], { color: WHITE });
    b.layer(20, ['WWWWW', 'WWWWW', 'WWWWW', '.WWW.'], W, [2, 3]);

    b.step('Top of the head');
    b.layer(22, Array(5).fill('WWWWW'), { W: { family: 'plate', color: WHITE } }, [2, 2]);

    b.step('Rainbow mane', 'One colour after the other, from the bottom to the top.');
    const [red, orange, yellow, green, blue, violet] = RAINBOW;
    const shine = { glow: 0.3 };
    b.add('block-2x3', [3, 7, 13], { rot: 1, color: violet, ...shine });
    [blue, green, yellow, orange].forEach((color, i) => {
      const [left, right] = i % 2 ? [3, 4] : [4, 3];
      b.add(`block-2x${left}`, [1, 7, 15 + 2 * i], { rot: 1, color, ...shine });
      b.add(`block-2x${right}`, [1 + left, 7, 15 + 2 * i], { rot: 1, color, ...shine });
    });
    b.add('block-2x3', [3, 7, 23], { rot: 1, color: red, ...shine });
    both([b.add('slope-2x2', [6, 7, 23], { rot: 1, color: red, ...shine })]);

    b.step('Rainbow tail', 'The colours hang below each other.');
    b.add('block-2x3', [3, 12, 13], { rot: 1, color: red, ...shine });
    [orange, yellow, green, blue, violet].forEach((color, i) => b.add('block-2x3', [3, [13, 13, 14, 14, 15][i], 11 - 2 * i], { rot: 1, color, ...shine }));

    b.step('Ears and horn');
    both([b.add('cone-1x1', [6, 5, 23], { color: PINK })]);
    for (const z of [23, 24, 25, 26]) b.add('round-plate-1x1', [4, 3, z], { color: z % 2 ? '#fff2a8' : GOLD, glow: z % 2 });
    b.add('cone-1x1', [4, 3, 27], { color: '#fff2a8', glow: 1 });
    return b.done();
  },
};
