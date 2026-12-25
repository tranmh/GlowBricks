import { Builder } from '../../builder.js';
import type { BuildPreset } from './index.js';
import { stack } from './mosaic.js';

const SEA = 1;
const FOAM = 15;
const ROCK = 72;
const PALE = 71;
const WHITE = 15;
const RED = 4;
const DARK = 272;
const DOOR = 321;
const LAMP = 14;
const LIGHT = 191;

/** The tower is 4 x 4 at (2, 4), the little house stands to its right. */
export const lighthouse: BuildPreset = {
  id: 'lighthouse',
  make(lib) {
    const b = new Builder(lib, { id: 'lighthouse', name: 'Lighthouse', description: 'Its strong lamp shows all ships the way home, even in the darkest night.' });
    /** One brick on each side of the tower. */
    const around = (brick: string, z: number, look: { color: number; accent?: number }, places: readonly (readonly [number, number, 0 | 1 | 2 | 3])[]) => places.map(([x, y, rot]) => b.add(brick, [x, y, z], { rot, ...look }));

    b.step('Sea');
    for (const [x, y] of [[0, 0], [6, 0], [0, 6], [6, 6]]) b.add('plate-6x6', [x, y, 0], { color: SEA });

    b.step('Rocks');
    b.fill('brick-2x4', [1, 3, 1], [10, 10, 3], { color: ROCK });
    b.add('brick-1x4', [0, 4, 1], { color: ROCK });
    b.step('Beach and waves');
    b.add('brick-2x4', [2, 1, 1], { rot: 1, color: PALE });
    for (const x of [7, 9]) b.add('slope-brick-2x2', [x, 1, 1], { color: PALE });
    for (const [x, y] of [[0, 2], [1, 0], [6, 1], [8, 0], [11, 2]]) b.add('round-plate-1x1', [x, y, 1], { color: FOAM });

    b.step('Door and foot', 'The slopes make the tower stand firmly.');
    b.fill('round-brick-4x4', [2, 4, 4], [5, 7, 9], { color: WHITE });
    b.add('door', [3, 3, 4], { color: DOOR, accent: DARK });
    around('slope-brick-4x2', 4, { color: PALE }, [[2, 8, 2], [0, 4, 3]]);

    b.step('Red ring');
    b.fill('round-brick-4x4', [2, 4, 10], [5, 7, 15], { color: RED });

    b.step('Round room');
    stack(b, '2x2', [3, 5, 16], { color: WHITE });
    around('window', 16, { color: WHITE, accent: LIGHT }, [[3, 4, 0], [5, 5, 1], [3, 7, 2], [2, 5, 3]]);
    b.step('Higher and higher');
    b.fill('round-brick-4x4', [2, 4, 20], [5, 7, 25], { color: RED });
    b.add('round-brick-4x4', [2, 4, 26], { color: WHITE });

    b.step('Balcony');
    b.add('plate-6x6', [1, 3, 29], { color: DARK });
    for (const x of [1, 6]) for (const y of [3, 8]) b.add('round-brick-1x1', [x, y, 30], { color: WHITE });
    around('tile-1x2', 30, { color: WHITE }, [[3, 3, 1], [6, 5, 0], [3, 8, 1], [1, 5, 0]]);

    b.step('The big lamp and the roof', 'The lamp is so bright that ships see it from far away.');
    b.fill('round-brick-4x4', [2, 4, 30], [5, 7, 35], { color: LAMP, glow: 1 });
    b.add('plate-4x4', [2, 4, 36], { color: RED });
    b.add('cone-brick-4x4', [2, 4, 37], { color: RED });

    b.step('Little house', 'Here lives the keeper of the light.');
    b.add('window', [8, 4, 4], { color: WHITE, accent: LIGHT });
    b.add('window', [10, 5, 4], { rot: 1, color: WHITE, accent: LIGHT });
    for (const x of [7, 10]) stack(b, '1x1', [x, 4, 4], { color: WHITE });
    stack(b, '1x3', [7, 5, 4], { color: WHITE });
    stack(b, '1x3', [8, 7, 4], { rot: 1, color: WHITE });
    b.step('Roof of the house');
    b.add('slope-brick-4x2', [7, 4, 8], { color: RED });
    b.add('slope-brick-4x2', [7, 6, 8], { rot: 2, color: RED });
    b.add('brick-1x1', [9, 6, 11], { color: ROCK });
    return b.done();
  },
};
