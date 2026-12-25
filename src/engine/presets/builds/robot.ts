import { Builder } from '../../builder.js';
import type { BuildPreset } from './index.js';
import { stack } from './mosaic.js';

const BLUE = 1;
const LIGHT = 151;
const DARK = 72;
const ORANGE = 25;
const RED = 4;
const EYES = 11;

/** The body is 7 wide (x 2 to 8), so that the heart and the antenna are right in the middle. */
export const robot: BuildPreset = {
  id: 'robot',
  make(lib) {
    const b = new Builder(lib, { id: 'robot', name: 'Robot', description: 'A friendly robot on four wheels. Its heart glows when it is happy.' });

    b.step('Wheels');
    const right = [b.add('wheel-small', [8, 0, 0], { color: ORANGE }), b.add('wheel-small', [8, 3, 0], { color: ORANGE })];
    b.mirror('x', 5.5, right);

    b.step('Floor', 'The side plates sit on the axles of the wheels.');
    b.add('plate-2x6', [2, 0, 3], { color: DARK });
    b.add('plate-2x6', [7, 0, 3], { color: DARK });
    b.add('plate-2x4', [2, 1, 4], { rot: 1, color: ORANGE });
    b.add('plate-2x3', [6, 1, 4], { rot: 1, color: ORANGE });
    b.add('plate-2x3', [2, 3, 4], { rot: 1, color: ORANGE });
    b.add('plate-2x4', [5, 3, 4], { rot: 1, color: ORANGE });

    b.step('Heart', 'It goes in the middle, between the blue bricks.');
    b.add('brick-1x3', [4, 1, 5], { rot: 1, color: DARK });
    b.add('heart', [4, 1, 8], { color: RED });
    b.fill('brick-1x2', [2, 1, 5], [3, 1, 13], { color: BLUE });
    b.fill('brick-1x2', [7, 1, 5], [8, 1, 13], { color: BLUE });

    b.step('Back');
    for (const z of [5, 8, 11]) {
      const [left, right] = z === 8 ? [3, 4] : [4, 3];
      b.add(`brick-2x${left}`, [2, 3, z], { rot: 1, color: BLUE });
      b.add(`brick-2x${right}`, [2 + left, 3, z], { rot: 1, color: BLUE });
      b.add(`brick-1x${right}`, [2, 2, z], { rot: 1, color: BLUE });
      b.add(`brick-1x${left}`, [2 + right, 2, z], { rot: 1, color: BLUE });
    }

    b.step('Shoulders', 'They are wider than the body, so that the arms can hang from them.');
    b.add('plate-1x8', [2, 1, 14], { rot: 1, color: ORANGE });
    b.add('plate-2x8', [0, 2, 14], { rot: 1, color: ORANGE });
    b.add('plate-2x3', [8, 2, 14], { rot: 1, color: ORANGE });
    b.add('brick-2x3', [4, 2, 15], { rot: 1, color: DARK });

    b.step('Arms and hands');
    const arm = [
      b.add('dome-brick-2x2', [0, 2, 15], { color: LIGHT }),
      b.add('round-brick-2x2', [0, 2, 11], { color: LIGHT }),
      b.add('round-brick-2x2', [0, 2, 8], { color: LIGHT }),
      b.add('plate-2x4', [0, 0, 7], { color: DARK }),
      b.add('slope-brick-2x2', [0, 0, 8], { color: ORANGE }),
    ];
    b.mirror('x', 5.5, arm);

    b.step('Mouth');
    b.add('plate-4x4', [2, 1, 18], { color: LIGHT });
    b.add('plate-2x3', [6, 1, 18], { rot: 1, color: LIGHT });
    b.add('plate-2x3', [6, 3, 18], { rot: 1, color: LIGHT });
    b.layer(19, ['LLLLLLL', 'LLLLLLL', 'LLLLLLL', 'LLMMMLL'], { L: { family: 'plate', color: LIGHT }, M: { family: 'plate', color: ORANGE, glow: 0.8 } }, [2, 1]);

    b.step('Eyes');
    b.add('window', [3, 1, 20], { color: DARK, accent: EYES });
    b.add('window', [6, 1, 20], { color: DARK, accent: EYES });
    for (const x of [2, 5, 8]) stack(b, '1x1', [x, 1, 20], { color: LIGHT });

    b.step('Back of the head');
    for (const [z, family, left, right] of [[20, 'brick', 4, 3], [23, 'plate', 3, 4]] as const) {
      b.add(`${family}-2x${left}`, [2, 3, z], { rot: 1, color: LIGHT });
      b.add(`${family}-2x${right}`, [2 + left, 3, z], { rot: 1, color: LIGHT });
      b.add(`${family}-1x${right}`, [2, 2, z], { rot: 1, color: LIGHT });
      b.add(`${family}-1x${left}`, [2 + right, 2, z], { rot: 1, color: LIGHT });
    }

    b.step('Lid and antenna');
    b.add('plate-4x4', [2, 1, 24], { color: ORANGE });
    b.add('plate-2x3', [6, 1, 24], { rot: 1, color: ORANGE });
    b.add('plate-2x3', [6, 3, 24], { rot: 1, color: ORANGE });
    b.add('antenna', [4, 2, 25], { color: RED, accent: LIGHT });
    return b.done();
  },
};
