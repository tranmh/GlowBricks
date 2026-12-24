import { Builder } from '../../builder.js';
import type { BuildPreset } from './index.js';

const WHITE = '#f2f4fa';
const RED = '#f0322d';
const BLUE = '#2456d6';
const GREY = '#6d7488';
const FIRE = '#ff9a1a';

/** The body is 4 x 4 at (2, 0), with a small booster on each side. */
export const rocket: BuildPreset = {
  id: 'rocket',
  make(lib) {
    const b = new Builder(lib, { id: 'rocket', name: 'Rocket', description: 'Three, two, one, lift-off! A red and white rocket with three fiery engines.' });

    b.step('Four fins and legs', 'The rocket stands on them until it flies.');
    b.mirror('x', 4, [
      b.add('fin', [0, 0, 0], { rot: 3, color: RED }),
      b.add('fin', [0, 3, 0], { rot: 3, color: RED }),
      ...b.fill('block-1x2', [2, 1, 0], [2, 2, 5], { color: GREY }),
    ]);

    b.step('Three engines', 'The long plate holds all parts together. The engines hang below it.');
    b.add('plate-2x8', [0, 1, 6], { rot: 1, color: GREY });
    for (const x of [0, 3, 6]) b.add('thruster', [x, 1, 0], { color: FIRE, effect: 'flicker' });

    b.step('Booster tips');
    const tip = [b.add('round-2x2', [0, 1, 7], { color: WHITE }), b.add('cone-2x2', [0, 1, 9], { color: RED })];
    b.mirror('x', 4, tip);

    b.step('Fuel tank');
    b.add('round-plate-4x4', [2, 0, 7], { color: RED });
    b.add('plate-1x4', [2, 0, 6], { rot: 1, color: GREY });
    b.add('plate-1x4', [2, 3, 6], { rot: 1, color: GREY });
    b.add('round-4x4', [2, 0, 8], { color: WHITE });
    b.add('round-4x4', [2, 0, 10], { color: WHITE });
    b.add('round-plate-4x4', [2, 0, 12], { color: BLUE });

    b.step('Cabin', 'One window for each side.');
    b.fill('block-2x2', [3, 1, 13], [4, 2, 16], { color: WHITE });
    for (const [x, y, rot] of [[3, 0, 0], [5, 1, 1], [3, 3, 2], [2, 1, 3]] as const) {
      b.add('window', [x, y, 13], { rot, color: WHITE, accent: '#4ad8ff' });
    }

    b.step('Nose');
    b.add('round-plate-4x4', [2, 0, 17], { color: BLUE });
    b.add('round-4x4', [2, 0, 18], { color: WHITE });
    b.add('cone-4x4', [2, 0, 20], { color: RED });
    return b.done();
  },
};
