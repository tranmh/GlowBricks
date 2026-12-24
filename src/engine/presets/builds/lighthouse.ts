import { Builder } from '../../builder.js';
import type { BuildPreset } from './index.js';

const SEA = '#1f7fd6';
const FOAM = '#e8f6ff';
const ROCK = '#7f8799';
const PALE = '#a6aec0';
const WHITE = '#f6f6f2';
const RED = '#ec3a30';
const DARK = '#3a4056';
const LAMP = '#ffe14a';

/** The tower is 4 x 4 at (2, 4), the little house stands to its right. */
export const lighthouse: BuildPreset = {
  id: 'lighthouse',
  make(lib) {
    const b = new Builder(lib, { id: 'lighthouse', name: 'Lighthouse', description: 'Its strong lamp shows all ships the way home, even in the darkest night.' });
    /** One brick on each side of the tower. */
    const around = (brick: string, z: number, look: { color: string; accent?: string }, places: readonly (readonly [number, number, 0 | 1 | 2 | 3])[]) => places.map(([x, y, rot]) => b.add(brick, [x, y, z], { rot, ...look }));

    b.step('Sea');
    for (const [x, y] of [[0, 0], [6, 0], [0, 6], [6, 6]]) b.add('plate-6x6', [x, y, 0], { color: SEA });

    b.step('Rocks');
    b.fill('block-2x4', [1, 3, 1], [10, 10, 2], { color: ROCK });
    b.step('Beach and waves');
    b.add('block-2x4', [2, 1, 1], { rot: 1, color: PALE });
    for (const [x, y, rot] of [[7, 2, 0], [9, 2, 0]] as const) b.add('slope-2x1', [x, y, 1], { rot, color: PALE });
    for (const [x, y] of [[1, 0], [8, 0], [10, 1], [6, 1]]) b.add('round-plate-1x1', [x, y, 1], { color: FOAM });

    b.step('Door and foot', 'The slopes make the tower stand firmly.');
    b.fill('round-4x4', [2, 4, 3], [5, 7, 6], { color: WHITE });
    b.add('door', [3, 3, 3], { color: '#2456d6', accent: DARK });
    around('slope-4x1', 3, { color: PALE }, [[6, 4, 1], [2, 8, 2], [1, 4, 3]]);

    b.fill('round-4x4', [2, 4, 7], [5, 7, 10], { color: RED });

    b.step('Round room');
    b.fill('block-2x2', [3, 5, 11], [4, 6, 14], { color: WHITE });
    around('window', 11, { color: WHITE, accent: LAMP }, [[3, 4, 0], [5, 5, 1], [3, 7, 2], [2, 5, 3]]);
    b.step('Higher and higher');
    b.fill('round-4x4', [2, 4, 15], [5, 7, 18], { color: RED });
    b.fill('round-4x4', [2, 4, 19], [5, 7, 22], { color: WHITE });

    b.step('Balcony');
    b.add('plate-6x6', [1, 3, 23], { color: DARK });
    for (const x of [1, 6]) for (const y of [3, 8]) b.add('round-1x1', [x, y, 24], { color: WHITE });
    around('tile-1x2', 24, { color: WHITE }, [[3, 3, 1], [6, 5, 0], [3, 8, 1], [1, 5, 0]]);

    b.step('The big lamp and the roof', 'The lamp is so bright that ships see it from far away.');
    b.fill('round-4x4', [2, 4, 24], [5, 7, 27], { color: LAMP, glow: 1 });
    b.add('plate-4x4', [2, 4, 28], { color: RED });
    b.add('cone-4x4', [2, 4, 29], { color: RED });

    b.step('Little house', 'Here lives the keeper of the light.');
    b.add('window', [8, 4, 3], { color: WHITE, accent: LAMP });
    b.add('window', [10, 5, 3], { rot: 1, color: WHITE, accent: LAMP });
    for (const z of [3, 5]) {
      b.add('block-1x1', [7, 4, z], { color: WHITE });
      b.add('block-1x1', [10, 4, z], { color: WHITE });
      b.add('block-1x3', [7, 5, z], { color: WHITE });
      b.add('block-1x3', [8, 7, z], { rot: 1, color: WHITE });
    }
    b.step('Roof of the house');
    b.add('slope-4x2', [7, 4, 7], { color: RED });
    b.add('slope-4x2', [7, 6, 7], { rot: 2, color: RED });
    b.add('block-1x1', [9, 6, 9], { color: ROCK });
    return b.done();
  },
};
