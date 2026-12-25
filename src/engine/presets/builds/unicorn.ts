import { Builder } from '../../builder.js';
import type { BuildPreset } from './index.js';

const WHITE = 15;
const PINK = 29;
const GOLD = 191;
const SHINE = 226;
const EYE = 85;
const RAINBOW = [4, 25, 14, 10, 322, 22];

/** Five cells wide around the column x = 4, where the horn is. */
export const unicorn: BuildPreset = {
  id: 'unicorn',
  make(lib) {
    const b = new Builder(lib, { id: 'unicorn', name: 'Unicorn', description: 'Its mane has all the colours of the rainbow, and its horn lights up the night.' });
    const both = (pieces: string[]) => b.mirror('x', 4.5, pieces);
    const W = { W: { family: 'brick', color: WHITE }, P: { family: 'brick', color: PINK } } as const;

    b.step('Four legs with golden hooves');
    both(
      [5, 11].flatMap((y) => [
        ...b.fill('round-plate-2x2', [5, y, 0], [6, y + 1, 1], { color: GOLD }),
        ...b.fill('round-brick-2x2', [5, y, 2], [6, y + 1, 7], { color: WHITE }),
      ]),
    );

    b.step('Tummy');
    both([b.add('plate-2x8', [5, 5, 8], { color: WHITE })]);
    b.layer(9, Array(8).fill('WWWWW'), W, [2, 5]);

    b.step('Body');
    b.layer(12, Array(8).fill('WWWWW'), W, [2, 5]);

    b.step('Round back');
    b.add('brick-1x8', [4, 5, 15], { color: WHITE });
    both([5, 9].map((y) => b.add('slope-brick-4x2', [5, y, 15], { rot: 1, color: WHITE })));

    b.step('Neck');
    b.layer(18, ['WWW', 'WWW', 'WWW'], W, [3, 4]);
    b.layer(21, ['WWW', 'WWW', 'WWW'], W, [3, 4]);

    b.step('Mouth');
    for (const x of [3, 4, 5]) b.add('plate-1x6', [x, 0, 24], { color: PINK });

    b.step('Nose');
    for (const [y, left] of [[5, 3], [3, 2]] as const) {
      b.add(`brick-2x${left}`, [2, y, 25], { rot: left > 2 ? 1 : 0, color: WHITE });
      b.add(`brick-2x${5 - left}`, [2 + left, y, 25], { rot: left > 2 ? 0 : 1, color: WHITE });
    }
    b.add('brick-1x3', [2, 2, 25], { rot: 1, color: WHITE });
    b.add('brick-1x2', [5, 2, 25], { rot: 1, color: WHITE });
    b.add('brick-1x3', [3, 1, 25], { rot: 1, color: WHITE });
    b.add('brick-1x3', [3, 0, 25], { rot: 1, color: PINK });
    both([b.add('plate-1x4', [6, 2, 24], { color: WHITE })]);

    b.step('Eyes');
    both([b.add('eye', [6, 2, 28], { color: WHITE, accent: EYE }), b.add('plate-1x2', [6, 2, 30], { color: WHITE })]);
    for (const x of [3, 4, 5]) b.add('slope-brick-1x2', [x, 1, 28], { color: WHITE });
    b.layer(28, ['WWWWW', 'WWWWW', 'WWWWW', '.WWW.'], W, [2, 3]);

    b.step('Top of the head');
    b.layer(31, Array(5).fill('WWWWW'), { W: { family: 'plate', color: WHITE } }, [2, 2]);

    b.step('Rainbow mane', 'One colour after the other, from the bottom to the top.');
    const [red, orange, yellow, green, blue, violet] = RAINBOW;
    const shine = { glow: 0.3 };
    b.add('brick-2x3', [3, 7, 18], { rot: 1, color: violet, ...shine });
    [blue, green, yellow, orange].forEach((color, i) => {
      const [left, right] = i % 2 ? [3, 4] : [4, 3];
      b.add(`brick-2x${left}`, [1, 7, 21 + 3 * i], { rot: 1, color, ...shine });
      b.add(`brick-2x${right}`, [1 + left, 7, 21 + 3 * i], { rot: 1, color, ...shine });
    });
    b.add('brick-2x3', [3, 7, 33], { rot: 1, color: red, ...shine });
    both([b.add('slope-brick-2x2', [6, 7, 33], { rot: 1, color: red, ...shine })]);

    b.step('Rainbow tail', 'The colours hang below each other.');
    b.add('brick-2x3', [3, 12, 18], { rot: 1, color: red, ...shine });
    [orange, yellow, green, blue, violet].forEach((color, i) => b.add('brick-2x3', [3, [13, 13, 14, 14, 15][i], 15 - 3 * i], { rot: 1, color, ...shine }));

    b.step('Ears and horn');
    both([b.add('cone-brick-1x1', [6, 5, 32], { color: PINK })]);
    for (const z of [32, 33, 34, 35]) b.add('round-plate-1x1', [4, 3, z], { color: z % 2 ? SHINE : GOLD, glow: z % 2 });
    b.add('cone-brick-1x1', [4, 3, 36], { color: SHINE, glow: 1 });
    return b.done();
  },
};
