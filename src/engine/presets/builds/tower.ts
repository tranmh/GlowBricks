import { Builder } from '../../builder.js';
import type { BuildPreset } from './index.js';
import { stack } from './mosaic.js';

const STONE = 71;
const DARK = 72;
const ROOF = 1;
const LIGHT = 191;

/** It looks the same from all four sides, so that it fits every corner of a castle. */
export const tower: BuildPreset = {
  id: 'tower',
  make(lib) {
    const b = new Builder(lib, { id: 'tower', name: 'Tower', description: 'A castle tower with warm windows. Build four of them for a castle.' });
    /** Four bricks around a hollow middle; every second course goes the other way round. */
    const course = (z: number, other: boolean) => {
      const places = other ? ([[2, 1, 1], [4, 2, 0], [1, 4, 1], [1, 1, 0]] as const) : ([[1, 1, 1], [4, 1, 0], [2, 4, 1], [1, 2, 0]] as const);
      for (const [x, y, rot] of places) b.add('brick-1x3', [x, y, z], { rot, color: STONE });
    };

    b.step('Foot');
    b.add('plate-6x6', [0, 0, 0], { color: DARK });
    course(1, false);

    b.step('Wall');
    course(4, true);
    course(7, false);

    b.step('Windows', 'One for each side, with round pillars at the corners.');
    for (const [x, y, rot] of [[2, 1, 0], [4, 2, 1], [2, 4, 2], [1, 2, 3]] as const) b.add('window', [x, y, 10], { rot, color: STONE, accent: LIGHT });
    const pillar = stack(b, 'round-1x1', [1, 1, 10], { color: DARK });
    b.mirror('x', 3, b.mirror('y', 3, pillar).concat(pillar));

    b.step('Balcony');
    course(14, true);
    b.add('plate-6x6', [0, 0, 17], { color: DARK });

    b.step('Battlements and roof');
    for (const at of [[0, 0], [5, 0], [0, 5], [5, 5]] as const) b.add('brick-1x1', [at[0], at[1], 18], { color: STONE });
    for (const [x, y, rot] of [[2, 0, 1], [5, 2, 0], [2, 5, 1], [0, 2, 0]] as const) b.add('brick-1x2', [x, y, 18], { rot, color: STONE });
    b.add('round-brick-4x4', [1, 1, 18], { color: STONE });
    b.add('cone-brick-4x4', [1, 1, 21], { color: ROOF });
    return b.done();
  },
};
