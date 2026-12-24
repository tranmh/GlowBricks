import { Builder } from '../../builder.js';
import type { BuildPreset } from './index.js';

const GREEN = '#35b457';
const LIGHT = '#b8ec5c';
const SPOT = '#ffe14a';
const TOE = '#fff0cf';

const G = { G: { family: 'block', color: GREEN } } as const;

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
        ...b.fill('round-2x2', [7, y, 0], [8, y + 1, 5], { color: GREEN }),
        b.add('slope-1x1', [7, y - 1, 0], { color: TOE }),
        b.add('slope-1x1', [8, y - 1, 0], { color: TOE }),
      ]);
    }

    b.step('Tummy');
    both([b.add('plate-2x8', [7, 6, 6], { color: LIGHT })]);
    b.layer(7, rows(8, 'GGGGGGG'), G, [2, 6]);

    b.step('Body', 'It reaches out for the neck and the tail.');
    b.layer(9, rows(10, 'GGGGGGG'), G, [2, 5]);

    b.step('Round back');
    b.layer(11, rows(10, 'GGGGG'), G, [3, 5]);
    b.step('Slopes on both sides');
    both([6, 10].map((y) => b.add('slope-4x1', [8, y, 11], { rot: 1, color: GREEN })));

    b.step('Start of the tail');
    b.layer(7, rows(3, 'GGG'), G, [4, 14]);
    for (const x of [4, 5, 6]) b.add('slope-1x2', [x, 15, 9], { rot: 2, color: GREEN });

    b.step('Long tail', 'It hangs down and curls around to the side.');
    b.layer(5, rows(4, 'GGG'), G, [4, 15]);
    for (const x of [4, 5, 6]) b.add('slope-1x2', [x, 17, 7], { rot: 2, color: GREEN });
    b.step('The tail turns');
    b.layer(3, rows(3, 'GGG'), G, [4, 17]);
    b.add('slope-1x2', [4, 19, 5], { rot: 2, color: GREEN });
    b.layer(1, rows(2, 'GGGGGGG'), G, [4, 18]);
    b.add('slope-2x3', [11, 18, 1], { rot: 1, color: GREEN });
    b.add('plate-2x8', [5, 18, 0], { rot: 1, color: LIGHT });

    b.step('Long neck', 'Each part stands a little further to the front.');
    const neck = (y: number, z: number) => [4, 5, 6].forEach((x) => b.add('block-1x3', [x, y, z], { color: GREEN }));
    const straight = (y: number, z: number) => b.layer(z, rows(3, 'GGG'), G, [4, y]);
    straight(5, 13);
    neck(4, 15);
    straight(4, 17);
    b.step('Even longer');
    neck(3, 19);
    straight(3, 21);
    neck(3, 23);

    b.step('Mouth');
    for (const x of [4, 5, 6]) b.add('plate-1x6', [x, 0, 25], { color: LIGHT });

    b.step('Head');
    b.layer(26, rows(6, 'GGG'), G, [4, 0]);

    b.step('Eyes');
    both([b.add('eye', [6, 1, 28], { color: GREEN })]);
    b.add('block-1x2', [5, 1, 28], { color: GREEN });
    b.layer(28, rows(2, 'GGG'), G, [4, 3]);

    b.step('Spikes and glowing spots', 'The spots shine when it gets dark.');
    for (const y of [8, 11]) b.add('spike-ridge', [5, y, 13], { color: GREEN, accent: SPOT });
    both([
      b.add('round-plate-1x1', [6, 9, 13], { color: SPOT, glow: 0.8 }),
      b.add('round-plate-1x1', [7, 7, 13], { color: SPOT, glow: 0.8 }),
      b.add('round-plate-1x1', [7, 11, 13], { color: SPOT, glow: 0.8 }),
    ]);
    return b.done();
  },
};
