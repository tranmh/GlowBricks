import { Builder } from '../../builder.js';
import type { BuildPreset } from './index.js';

const BLUE = '#2f86ff';
const LIGHT = '#e6ebf5';
const DARK = '#3b4056';
const ORANGE = '#ff8a1f';
const EYES = '#4affd0';

/** The body is 7 wide (x 2 to 8), so that the heart and the antenna are right in the middle. */
export const robot: BuildPreset = {
  id: 'robot',
  make(lib) {
    const b = new Builder(lib, { id: 'robot', name: 'Robot', description: 'A friendly robot on four wheels. Its heart glows when it is happy.' });

    b.step('Wheels');
    const right = [b.add('wheel', [8, 0, 0], { color: ORANGE }), b.add('wheel', [8, 3, 0], { color: ORANGE })];
    b.mirror('x', 5.5, right);

    b.step('Floor', 'The side plates sit on the axles of the wheels.');
    b.add('plate-2x6', [2, 0, 4], { color: DARK });
    b.add('plate-2x6', [7, 0, 4], { color: DARK });
    b.add('plate-2x4', [2, 1, 5], { rot: 1, color: ORANGE });
    b.add('plate-2x3', [6, 1, 5], { rot: 1, color: ORANGE });
    b.add('plate-2x3', [2, 3, 5], { rot: 1, color: ORANGE });
    b.add('plate-2x4', [5, 3, 5], { rot: 1, color: ORANGE });

    b.step('Heart', 'It goes in the middle, between the blue blocks.');
    b.add('heart', [4, 1, 6]);
    b.fill('block-1x2', [2, 1, 6], [3, 1, 11], { color: BLUE });
    b.fill('block-1x2', [7, 1, 6], [8, 1, 11], { color: BLUE });

    b.step('Back');
    for (const z of [6, 8, 10]) {
      const [left, right] = z === 8 ? [3, 4] : [4, 3];
      b.add(`block-2x${left}`, [2, 3, z], { rot: 1, color: BLUE });
      b.add(`block-2x${right}`, [2 + left, 3, z], { rot: 1, color: BLUE });
      b.add(`block-1x${right}`, [2, 2, z], { rot: 1, color: BLUE });
      b.add(`block-1x${left}`, [2 + right, 2, z], { rot: 1, color: BLUE });
    }

    b.step('Shoulders', 'They are wider than the body, so that the arms can hang from them.');
    b.add('plate-1x8', [2, 1, 12], { rot: 1, color: ORANGE });
    b.add('plate-2x8', [0, 2, 12], { rot: 1, color: ORANGE });
    b.add('plate-2x3', [8, 2, 12], { rot: 1, color: ORANGE });
    b.add('block-2x3', [4, 2, 13], { rot: 1, color: DARK });

    b.step('Arms and hands');
    const arm = [
      b.add('dome-2x2', [0, 2, 13], { color: LIGHT }),
      b.add('round-2x2', [0, 2, 10], { color: LIGHT }),
      b.add('round-2x2', [0, 2, 8], { color: LIGHT }),
      b.add('plate-2x4', [0, 0, 7], { color: DARK }),
      b.add('slope-1x1', [0, 0, 8], { rot: 3, color: ORANGE }),
      b.add('slope-1x1', [1, 0, 8], { rot: 1, color: ORANGE }),
    ];
    b.mirror('x', 5.5, arm);

    b.step('Mouth');
    b.add('plate-4x4', [2, 1, 15], { color: LIGHT });
    b.add('plate-2x3', [6, 1, 15], { rot: 1, color: LIGHT });
    b.add('plate-2x3', [6, 3, 15], { rot: 1, color: LIGHT });
    b.layer(16, ['LLLLLLL', 'LLLLLLL', 'LLLLLLL', 'LLMMMLL'], { L: { family: 'plate', color: LIGHT }, M: { family: 'plate', color: ORANGE, glow: 0.8 } }, [2, 1]);

    b.step('Eyes');
    b.add('window', [3, 1, 17], { color: DARK, accent: EYES });
    b.add('window', [6, 1, 17], { color: DARK, accent: EYES });
    for (const x of [2, 5, 8]) b.fill('block-1x1', [x, 1, 17], [x, 1, 20], { color: LIGHT });

    b.step('Back of the head');
    for (const [z, left, right] of [[17, 4, 3], [19, 3, 4]] as const) {
      b.add(`block-2x${left}`, [2, 3, z], { rot: 1, color: LIGHT });
      b.add(`block-2x${right}`, [2 + left, 3, z], { rot: 1, color: LIGHT });
      b.add(`block-1x${right}`, [2, 2, z], { rot: 1, color: LIGHT });
      b.add(`block-1x${left}`, [2 + right, 2, z], { rot: 1, color: LIGHT });
    }

    b.step('Lid and antenna');
    b.add('plate-4x4', [2, 1, 21], { color: ORANGE });
    b.add('plate-2x3', [6, 1, 21], { rot: 1, color: ORANGE });
    b.add('plate-2x3', [6, 3, 21], { rot: 1, color: ORANGE });
    b.add('antenna', [4, 2, 22], { color: '#ff3b30' });
    return b.done();
  },
};
