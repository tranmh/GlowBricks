import { Builder } from '../../builder.js';
import type { BuildPreset } from './index.js';

const SNOW = 15;
const GREEN = 288;
const LIGHT = 2;
const TRUNK = 70;
const GOLD = 14;
const LAMPS = [4, 14, 322, 5];
const [RED, BLUE, PURPLE, PINK, PALE] = [4, 1, 22, 29, 226];

/** Four tiers around the middle at (6, 6), each narrower than the one below. */
export const winterTree: BuildPreset = {
  id: 'winter-tree',
  make(lib) {
    const b = new Builder(lib, { id: 'winter-tree', name: 'Winter tree', description: 'It stands in the snow with coloured lights and a star. What is in the presents?' });

    b.step('Snow and trunk');
    for (const [x, y] of [[0, 0], [6, 0], [0, 6], [6, 6]]) b.add('plate-6x6', [x, y, 0], { color: SNOW });
    for (const x of [0, 6]) b.add('plate-2x6', [x, -2, 0], { rot: 1, color: SNOW });
    b.fill('round-brick-4x4', [4, 4, 1], [7, 7, 6], { color: TRUNK });

    b.step('Presents', 'Each one has a ribbon.');
    const present = (x: number, y: number, color: number, ribbon: number) => {
      for (const i of [0, 2]) b.add('brick-1x2', [x + i, y, 1], { color });
      b.add('brick-1x2', [x + 1, y, 1], { color: ribbon });
      b.add('tile-1x3', [x, y, 4], { rot: 1, color: ribbon });
    };
    present(1, -2, RED, GOLD);
    present(8, -2, BLUE, PALE);
    b.add('brick-2x2', [5, -1, 1], { color: PURPLE });
    b.add('flower', [5, -1, 4], { color: PINK, accent: GOLD });

    /** Slopes on all four sides. The middle one has snow on it if there is room for more than one. */
    const skirt = (n: number, z: number) => {
      const low = 6 - n / 2;
      const length = n - 4;
      const parts = length === 6 ? [2, 2, 2] : length === 4 ? [1, 2, 1] : [length];
      let at = low + 2;
      parts.forEach((w, i) => {
        const look = { color: i === 1 ? SNOW : LIGHT };
        const far = 12 - at - w;
        const high = 10 - low;
        b.add(`slope-brick-${w}x2`, [at, low, z], { rot: 0, ...look });
        b.add(`slope-brick-${w}x2`, [high, at, z], { rot: 1, ...look });
        b.add(`slope-brick-${w}x2`, [far, high, z], { rot: 2, ...look });
        b.add(`slope-brick-${w}x2`, [low, far, z], { rot: 3, ...look });
        at += w;
      });
    };
    /** Lights at four places. */
    const lights = (brick: string, places: readonly (readonly [number, number])[], z: number, first: number) =>
      places.forEach(([x, y], i) => b.add(brick, [x, y, z], { color: LAMPS[(first + i) % 4], glow: 0.9, effect: 'pulse' }));
    /** Lights on the corners of a tier. */
    const corners = (n: number, z: number, first: number) => {
      const [low, high] = [6 - n / 2, 4 + n / 2];
      lights('dome-brick-2x2', [[low, low], [high, low], [high, high], [low, high]], z, first);
    };

    b.step('Lowest branches', 'The four plates leave a hole in the middle.');
    for (const [x, y, rot] of [[1, 1, 0], [5, 1, 1], [7, 5, 0], [1, 7, 1]] as const) b.add('plate-4x6', [x, y, 7], { rot, color: GREEN });
    for (const [z, family] of [[8, 'brick'], [11, 'plate'], [12, 'plate']] as const) {
      const turned = z === 11;
      for (const [x, y, rot] of turned ? ([[3, 3, 1], [7, 3, 0], [5, 7, 1], [3, 5, 0]] as const) : ([[3, 3, 0], [5, 3, 1], [7, 5, 0], [3, 7, 1]] as const)) b.add(`${family}-2x4`, [x, y, z], { rot, color: GREEN });
    }
    b.step('Snow on the branches');
    skirt(10, 8);
    b.step('First lights');
    corners(10, 8, 0);

    b.step('Second tier');
    b.add('plate-8x8', [2, 2, 13], { color: GREEN });
    for (const [z, family] of [[14, 'brick'], [17, 'plate'], [18, 'plate']] as const) {
      const turned = z === 17;
      for (const i of [0, 2]) b.add(`${family}-2x4`, turned ? [4, 4 + i, z] : [4 + i, 4, z], { rot: turned ? 1 : 0, color: GREEN });
    }
    b.step('More snow');
    skirt(8, 14);
    b.step('More lights');
    corners(8, 14, 1);

    b.step('Third tier');
    b.add('plate-6x6', [3, 3, 19], { color: GREEN });
    b.add('brick-2x2', [5, 5, 20], { color: GREEN });
    b.fill('plate-2x2', [5, 5, 23], [6, 6, 24], { color: GREEN });
    skirt(6, 20);
    b.step('Lights for the third tier');
    corners(6, 20, 2);

    b.step('Top');
    b.add('round-plate-4x4', [4, 4, 25], { color: GREEN });
    b.add('round-brick-4x4', [4, 4, 26], { color: LIGHT });
    b.add('round-brick-2x2', [5, 5, 29], { color: GREEN });
    b.step('Last lights and the star');
    lights('round-plate-1x1', [[5, 4], [7, 5], [6, 7], [4, 6]], 29, 3);
    b.add('round-plate-2x2', [5, 5, 32], { color: GOLD });
    b.add('star', [5, 5, 33], { color: GOLD, accent: 191, glow: 1 });
    return b.done();
  },
};
