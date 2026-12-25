import { Builder } from '../../builder.js';
import type { BuildPreset } from './index.js';
import { stack } from './mosaic.js';

const SILVER = 71;
const PURPLE = 22;
const GREY = 72;
const GLASS = 322;
const LAMP = 14;
const BEAM = 27;

/** The lamps at the front left. */
const LAMPS = [[4, 0], [3, 1], [1, 3], [0, 4]] as const;

export const ufo: BuildPreset = {
  id: 'ufo',
  make(lib) {
    const b = new Builder(lib, { id: 'ufo', name: 'UFO', description: 'A flying saucer from far away. It hovers on a green beam of light.' });

    b.step('Light beam and legs');
    stack(b, 'round-4x4', [4, 4, 0], { color: BEAM, glow: 0.8, effect: 'pulse' });
    const leg = stack(b, 'round-1x1', [3, 3, 0], { color: GREY });
    b.mirror('x', 6, b.mirror('y', 6, leg).concat(leg));

    b.step('Big disc', 'Start with the square plate. The wedges make the corners round.');
    b.add('plate-8x8', [2, 2, 4], { color: SILVER });
    for (const at of [[4, 4], [4, 0], [8, 4], [4, 8], [0, 4]] as const) b.add('plate-4x4', [at[0], at[1], 5], { color: PURPLE });
    // The right angle points to the middle.
    for (const [x, y, rot] of [[0, 0, 2], [8, 0, 3], [8, 8, 0], [0, 8, 1]] as const) b.add('wedge-4x4', [x, y, 5], { rot, color: PURPLE });

    b.step('Front lamps');
    const lamps = b.mirror('x', 6, LAMPS.map(([x, y]) => b.add('round-plate-1x1', [x, y, 6], { id: `lamp-${x}-${y}`, color: LAMP, glow: 1 })));
    const front = [...lamps, ...LAMPS.map(([x, y]) => `lamp-${x}-${y}`)];

    b.step('Back lamps');
    b.mirror('y', 6, front);

    b.step('Roof and glass dome');
    b.add('round-brick-4x4', [4, 4, 6], { color: SILVER });
    for (const [x, y, rot] of [[4, 2, 0], [8, 4, 1], [4, 8, 2], [2, 4, 3]] as const) b.add('slope-brick-4x2', [x, y, 6], { rot, color: SILVER });
    const corner = b.add('dome-brick-2x2', [2, 2, 6], { color: PURPLE });
    b.mirror('x', 6, b.mirror('y', 6, [corner]).concat(corner));
    b.add('dome-brick-4x4', [4, 4, 9], { color: GLASS, glow: 0.55 });
    b.mirror('x', 6, [b.add('antenna', [3, 5, 9], { rot: 1, color: BEAM, accent: SILVER })]);
    return b.done();
  },
};
