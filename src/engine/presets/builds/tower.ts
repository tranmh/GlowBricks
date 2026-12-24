import { Builder } from '../../builder.js';
import type { BuildPreset } from './index.js';

const STONE = '#b7bccb';
const DARK = '#8a90a5';
const ROOF = '#3e5be0';
const LIGHT = '#ffc93c';

/** It looks the same from all four sides, so that it fits every corner of a castle. */
export const tower: BuildPreset = {
  id: 'tower',
  make(lib) {
    const b = new Builder(lib, { id: 'tower', name: 'Tower', description: 'A castle tower with warm windows. Build four of them for a castle.' });
    /** Four bricks around a hollow middle; every second course goes the other way round. */
    const course = (z: number) => {
      const places = (z / 2) % 2 < 1 ? ([[1, 1, 1], [4, 1, 0], [2, 4, 1], [1, 2, 0]] as const) : ([[2, 1, 1], [4, 2, 0], [1, 4, 1], [1, 1, 0]] as const);
      for (const [x, y, rot] of places) b.add('block-1x3', [x, y, z], { rot, color: STONE });
    };

    b.step('Foot');
    b.add('plate-6x6', [0, 0, 0], { color: DARK });
    course(1);

    b.step('Wall');
    course(3);
    course(5);

    b.step('Windows', 'One for each side, with round pillars at the corners.');
    for (const [x, y, rot] of [[2, 1, 0], [4, 2, 1], [2, 4, 2], [1, 2, 3]] as const) b.add('window', [x, y, 7], { rot, color: STONE, accent: LIGHT });
    const pillar = b.fill('round-1x1', [1, 1, 7], [1, 1, 10], { color: DARK });
    b.mirror('x', 3, b.mirror('y', 3, pillar).concat(pillar));

    b.step('Balcony');
    course(11);
    b.add('plate-6x6', [0, 0, 13], { color: DARK });

    b.step('Battlements and roof');
    for (const at of [[0, 0], [5, 0], [0, 5], [5, 5]] as const) b.add('block-1x1', [at[0], at[1], 14], { color: STONE });
    for (const [x, y, rot] of [[2, 0, 1], [5, 2, 0], [2, 5, 1], [0, 2, 0]] as const) b.add('block-1x2', [x, y, 14], { rot, color: STONE });
    b.add('round-4x4', [1, 1, 14], { color: STONE });
    b.add('cone-4x4', [1, 1, 16], { color: ROOF });
    return b.done();
  },
};
