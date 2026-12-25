import { Builder } from '../../builder.js';
import type { BuildPreset } from './index.js';
import { stack } from './mosaic.js';

const GREEN = 10;
const LIGHT = 27;
const SPOT = 14;
const TOE = 19;
const EYE = 0;

const G = { G: { family: 'brick', color: GREEN } } as const;
const FLAT = { G: { family: 'plate', color: GREEN } } as const;

/** Seven cells wide around the column x = 5, where the spikes are. The neck, the head and the tail are three wide. */
export const dinosaur: BuildPreset = {
  id: 'dinosaur',
  make(lib) {
    const b = new Builder(lib, { id: 'dinosaur', name: 'Dinosaur', description: 'It has a very long neck, spikes and glowing spots. It eats only leaves, but from the highest trees.' });
    const both = (pieces: string[]) => b.mirror('x', 5.5, pieces);
    const rows = (count: number, row: string) => Array<string>(count).fill(row);

    for (const [title, y] of [['Front legs', 6], ['Back legs', 12]] as const) {
      b.step(title);
      both([
        ...stack(b, 'round-2x2', [7, y, 0], { color: GREEN }),
        ...stack(b, 'round-2x2', [7, y, 4], { color: GREEN }),
        ...[7, 8].map((x) => b.add('slope-brick-1x2', [x, y - 2, 0], { color: TOE })),
      ]);
    }

    b.step('Tummy');
    both([b.add('plate-2x8', [7, 6, 8], { color: LIGHT })]);
    b.layer(9, rows(8, 'GGGGGGG'), G, [2, 6]);

    b.step('Body', 'It reaches out for the neck and the tail.');
    b.layer(12, rows(10, 'GGGGGGG'), G, [2, 5]);

    b.step('Round back');
    b.layer(15, ['GGGGG', ...rows(8, '.GGG.'), 'GGGGG'], G, [3, 5]);
    b.step('Slopes on both sides');
    both([6, 10].map((y) => b.add('slope-brick-4x2', [7, y, 15], { rot: 1, color: GREEN })));

    b.step('Start of the tail');
    b.layer(9, rows(3, 'GGG'), G, [4, 14]);
    for (const x of [4, 5, 6]) b.add('slope-brick-1x2', [x, 15, 12], { rot: 2, color: GREEN });

    b.step('Long tail', 'It hangs down and curls around to the side.');
    b.layer(6, rows(4, 'GGG'), G, [4, 15]);
    for (const x of [4, 5, 6]) b.add('slope-brick-1x2', [x, 17, 9], { rot: 2, color: GREEN });
    b.step('The tail turns', 'It gets thinner and thinner.');
    b.layer(3, rows(3, 'GGG'), G, [4, 17]);
    b.layer(2, rows(2, 'GGGGGG'), FLAT, [4, 18]);
    b.layer(1, rows(2, 'GGGGGGGG'), FLAT, [4, 18]);
    b.add('plate-2x8', [5, 18, 0], { rot: 1, color: LIGHT });
    b.add('wedge-2x2', [12, 18, 1], { color: GREEN });

    b.step('Long neck', 'Each part stands a little further to the front.');
    const neck = (y: number, z: number) => [4, 5, 6].forEach((x) => b.add('brick-1x3', [x, y, z], { color: GREEN }));
    const straight = (y: number, z: number) => b.layer(z, rows(3, 'GGG'), G, [4, y]);
    straight(5, 18);
    neck(4, 21);
    straight(4, 24);
    b.step('Even longer');
    neck(3, 27);
    straight(3, 30);

    b.step('Mouth');
    for (const x of [4, 5, 6]) b.add('plate-1x6', [x, 0, 33], { color: LIGHT });

    b.step('Head');
    b.layer(34, rows(6, 'GGG'), G, [4, 0]);

    b.step('Eyes');
    both([b.add('eye', [6, 1, 37], { color: GREEN, accent: EYE })]);
    for (const z of [37, 38]) {
      b.add('plate-1x2', [5, 1, z], { color: GREEN });
      b.layer(z, rows(2, 'GGG'), FLAT, [4, 3]);
    }

    b.step('Spikes and glowing spots', 'The spots shine when it gets dark.');
    for (const y of [8, 11]) b.add('spike-ridge', [5, y, 18], { color: GREEN, accent: SPOT });
    both([
      b.add('round-plate-1x1', [6, 9, 18], { color: SPOT, glow: 0.8 }),
      b.add('round-plate-1x1', [7, 7, 18], { color: SPOT, glow: 0.8 }),
      b.add('round-plate-1x1', [7, 11, 18], { color: SPOT, glow: 0.8 }),
    ]);
    return b.done();
  },
};
