import { Builder } from '../../builder.js';
import type { BuildPreset } from './index.js';
import { stack } from './mosaic.js';

const WHITE = 15;
const RED = 4;
const BLUE = 1;
const GREY = 72;
const FIRE = 191;
const GLASS = 322;

/** The body is 4 x 4 at (2, 0), with a small booster on each side. */
export const rocket: BuildPreset = {
  id: 'rocket',
  make(lib) {
    const b = new Builder(lib, { id: 'rocket', name: 'Rocket', description: 'Three, two, one, lift-off! A red and white rocket with three fiery engines.' });

    b.step('Four fins and legs', 'The rocket stands on them until it flies.');
    b.mirror('x', 4, [
      b.add('fin', [0, 0, 0], { rot: 3, color: RED }),
      b.add('fin', [0, 3, 0], { rot: 3, color: RED }),
      ...b.fill('brick-1x2', [2, 1, 0], [2, 2, 5], { color: GREY }),
    ]);

    b.step('Three engines', 'The long plate holds all parts together. The engines hang below it.');
    b.add('plate-2x8', [0, 1, 6], { rot: 1, color: GREY });
    for (const x of [0, 3, 6]) b.add('thruster', [x, 1, 0], { color: FIRE, accent: GREY, effect: 'flicker' });

    b.step('Booster tips');
    const tip = [b.add('round-brick-2x2', [0, 1, 7], { color: WHITE }), b.add('cone-brick-2x2', [0, 1, 10], { color: RED })];
    b.mirror('x', 4, tip);

    b.step('Fuel tank');
    b.add('round-plate-4x4', [2, 0, 7], { color: RED });
    b.add('plate-1x4', [2, 0, 6], { rot: 1, color: GREY });
    b.add('plate-1x4', [2, 3, 6], { rot: 1, color: GREY });
    b.fill('round-brick-4x4', [2, 0, 8], [5, 3, 16], { color: WHITE });
    b.add('round-plate-4x4', [2, 0, 17], { color: BLUE });

    b.step('Cabin', 'One window for each side.');
    stack(b, '2x2', [3, 1, 18], { color: WHITE });
    for (const [x, y, rot] of [[3, 0, 0], [5, 1, 1], [3, 3, 2], [2, 1, 3]] as const) {
      b.add('window', [x, y, 18], { rot, color: WHITE, accent: GLASS });
    }

    b.step('Nose');
    b.add('round-plate-4x4', [2, 0, 22], { color: BLUE });
    b.add('round-brick-4x4', [2, 0, 23], { color: WHITE });
    b.add('cone-brick-4x4', [2, 0, 26], { color: RED });
    return b.done();
  },
};
