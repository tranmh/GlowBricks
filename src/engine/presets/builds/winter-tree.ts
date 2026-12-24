import { Builder } from '../../builder.js';
import type { BuildPreset } from './index.js';

const SNOW = '#eef6ff';
const GREEN = '#1f8f4d';
const LIGHT = '#2fb060';
const TRUNK = '#7a4a28';
const GOLD = '#ffcf33';
const LAMPS = ['#ff3d4f', '#ffd23a', '#3aa8ff', '#ff62c0'];

/** Four tiers around the middle at (6, 6), each two cells narrower than the one below. */
export const winterTree: BuildPreset = {
  id: 'winter-tree',
  make(lib) {
    const b = new Builder(lib, { id: 'winter-tree', name: 'Winter tree', description: 'It stands in the snow with coloured lights and a star. What is in the presents?' });

    b.step('Snow and trunk');
    for (const [x, y] of [[0, 0], [6, 0], [0, 6], [6, 6]]) b.add('plate-6x6', [x, y, 0], { color: SNOW });
    for (const x of [0, 6]) b.add('plate-2x6', [x, -2, 0], { rot: 1, color: SNOW });
    b.fill('round-4x4', [4, 4, 1], [7, 7, 4], { color: TRUNK });

    b.step('Presents', 'Each one has a ribbon.');
    const present = (x: number, y: number, color: string, ribbon: string) => {
      for (const i of [0, 2]) b.add('block-1x2', [x + i, y, 1], { color });
      b.add('block-1x2', [x + 1, y, 1], { color: ribbon });
      b.add('tile-1x3', [x, y, 3], { rot: 1, color: ribbon });
    };
    present(1, -2, '#ff4f79', GOLD);
    present(8, -2, '#2f8bff', '#fff27a');
    b.add('block-2x2', [5, -1, 1], { color: '#8a4bff' });
    b.add('flower', [5, -1, 3], { color: '#ffa9d6' });

    /** Slopes on all four sides. The middle one has snow on it if there is room for more than one. */
    const skirt = (n: number, z: number, depth: number) => {
      const low = 6 - n / 2;
      const length = n - 2 * depth;
      const parts = length === 6 ? [2, 2, 2] : length === 4 ? [1, 2, 1] : [length];
      let at = low + depth;
      parts.forEach((w, i) => {
        const look = { color: i === 1 ? SNOW : LIGHT };
        const far = 12 - at - w;
        const high = 12 - low - depth;
        b.add(`slope-${w}x${depth}`, [at, low, z], { rot: 0, ...look });
        b.add(`slope-${w}x${depth}`, [high, at, z], { rot: 1, ...look });
        b.add(`slope-${w}x${depth}`, [far, high, z], { rot: 2, ...look });
        b.add(`slope-${w}x${depth}`, [low, far, z], { rot: 3, ...look });
        at += w;
      });
    };
    /** Lights on the four corners. */
    const lights = (brick: string, n: number, w: number, z: number, first: number) => {
      const [low, high] = [6 - n / 2, 6 + n / 2 - w];
      [[low, low], [high, low], [high, high], [low, high]].forEach(([x, y], i) => b.add(brick, [x, y, z], { color: LAMPS[(first + i) % 4], glow: 0.9, effect: 'pulse' }));
    };

    b.step('Lowest branches', 'The four plates leave a hole in the middle.');
    for (const [x, y, rot] of [[1, 1, 0], [5, 1, 1], [7, 5, 0], [1, 7, 1]] as const) b.add('plate-4x6', [x, y, 5], { rot, color: GREEN });
    for (const z of [6, 8]) {
      const turned = z === 8;
      for (const [x, y, rot] of turned ? ([[3, 3, 1], [7, 3, 0], [5, 7, 1], [3, 5, 0]] as const) : ([[3, 3, 0], [5, 3, 1], [7, 5, 0], [3, 7, 1]] as const)) b.add('block-2x4', [x, y, z], { rot, color: GREEN });
    }
    b.step('Snow on the branches');
    skirt(10, 6, 2);
    b.step('First lights');
    lights('dome-2x2', 10, 2, 6, 0);

    b.step('Second tier');
    b.add('plate-8x8', [2, 2, 10], { color: GREEN });
    for (const z of [11, 13]) for (const i of [0, 2]) b.add('block-2x4', z === 11 ? [4 + i, 4, z] : [4, 4 + i, z], { rot: z === 11 ? 0 : 1, color: GREEN });
    b.step('More snow');
    skirt(8, 11, 2);
    b.step('More lights');
    lights('dome-2x2', 8, 2, 11, 1);

    b.step('Third tier');
    b.add('plate-6x6', [3, 3, 15], { color: GREEN });
    b.fill('block-2x2', [5, 5, 16], [6, 6, 19], { color: GREEN });
    skirt(6, 16, 2);
    b.step('Lights for the third tier');
    lights('dome-2x2', 6, 2, 16, 2);

    b.step('Top');
    b.add('plate-4x4', [4, 4, 20], { color: GREEN });
    b.add('block-2x2', [5, 5, 21], { color: GREEN });
    skirt(4, 21, 1);
    b.step('Last lights and the star');
    lights('round-1x1', 4, 1, 21, 3);
    b.add('round-plate-2x2', [5, 5, 23], { color: GOLD });
    b.add('star', [5, 5, 24], { glow: 1 });
    return b.done();
  },
};
