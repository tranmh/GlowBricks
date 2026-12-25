import { Builder } from '../../builder.js';
import type { BuildPreset } from './index.js';
import { mosaic } from './mosaic.js';

const GRASS = 10;
const BRICK = 484;
const WALL = 15;
const WOOD = 70;
const ROOF = 4;
const CLOTH = 73;
const LAMP = 191;
const FLOWERS = [4, 191];
const POLLEN = 14;

/** The tower is 5 x 5 on a foot of 7 x 7, around the column (7, 6). The sails turn in the plane y = 2. */
export const windmill: BuildPreset = {
  id: 'windmill',
  make(lib) {
    const b = new Builder(lib, { id: 'windmill', name: 'Windmill', description: 'The wind turns the big sails, and the mill makes flour for bread and cake.' });
    const both = (pieces: string[]) => b.mirror('x', 7.5, pieces);
    type Wall = readonly [x: number, y: number, length: number, along: 'x' | 'y'];
    /** Bricks one cell deep. Each is given by its lowest corner, its length and whether it runs along x. */
    const walls = (z: number, color: number, bricks: readonly Wall[], family = 'brick') => {
      for (const [x, y, length, along] of bricks) b.add(`${family}-1x${length}`, [x, y, z], { rot: along === 'x' ? 1 : 0, color });
    };

    b.step('Meadow');
    for (const [x, y] of [[1, 0], [7, 0], [1, 6], [7, 6]]) b.add('plate-6x6', [x, y, 0], { color: GRASS });
    b.add('flower', [11, 1, 1], { color: FLOWERS[0], accent: POLLEN });
    b.add('flower', [2, 1, 1], { color: FLOWERS[1], accent: FLOWERS[0] });

    b.step('Foot with a door', 'The door is on the right side.');
    b.add('door', [10, 5, 1], { rot: 1, color: WOOD, accent: WALL });
    walls(1, BRICK, [[4, 3, 6, 'x'], [10, 3, 2, 'y'], [10, 7, 2, 'y'], [5, 9, 6, 'x'], [4, 4, 6, 'y']]);
    walls(4, BRICK, [[5, 3, 6, 'x'], [10, 4, 1, 'y'], [10, 7, 3, 'y'], [4, 9, 6, 'x'], [4, 3, 6, 'y']]);
    b.step('Balcony');
    b.add('plate-6x8', [4, 3, 7], { color: WOOD });
    b.add('plate-1x8', [10, 3, 7], { color: WOOD });
    b.add('lantern', [10, 4, 8], { color: LAMP, accent: WOOD });

    b.step('White tower');
    const odd: readonly Wall[] = [[5, 4, 4, 'x'], [9, 4, 4, 'y'], [6, 8, 4, 'x'], [5, 5, 4, 'y']];
    const even: readonly Wall[] = [[6, 4, 4, 'x'], [9, 5, 4, 'y'], [5, 8, 4, 'x'], [5, 4, 4, 'y']];
    walls(8, WALL, odd);
    b.step('The tower grows');
    walls(11, WALL, even);
    walls(14, WALL, odd);

    b.step('Window');
    b.add('window', [9, 5, 17], { rot: 1, color: WOOD, accent: LAMP });
    walls(17, WALL, [even[0], [9, 7, 2, 'y'], even[2], even[3]]);
    walls(20, WALL, [odd[0], [9, 4, 1, 'y'], [9, 7, 1, 'y'], odd[2], odd[3]], 'plate');

    b.step('Axle', 'Two bricks stick out at the front. They will hold the sails.');
    const front: readonly Wall[] = [[6, 4, 1, 'x'], [8, 4, 2, 'x'], ...even.slice(1)];
    b.add('brick-1x3', [7, 2, 21], { color: WOOD });
    walls(21, WALL, front);
    walls(24, WALL, odd);
    b.add('brick-1x3', [6, 2, 24], { rot: 1, color: WOOD });
    b.step('Hold the axle');
    b.add('brick-1x3', [7, 2, 27], { color: WOOD });
    walls(27, WALL, front);

    b.step('Roof');
    b.add('plate-6x8', [4, 3, 30], { color: ROOF });
    b.add('plate-1x8', [10, 3, 30], { color: ROOF });
    b.add('brick-2x8', [6, 3, 31], { color: ROOF });
    b.add('brick-1x8', [8, 3, 31], { color: ROOF });
    both([3, 7].map((y) => b.add('slope-brick-4x2', [9, y, 31], { rot: 1, color: ROOF })));
    b.step('Top of the roof');
    b.add('brick-1x8', [7, 3, 34], { color: ROOF });
    both([3, 7].map((y) => b.add('slope-brick-4x2', [8, y, 34], { rot: 1, color: ROOF })));

    /** The cloth is always on the same side of an arm, seen in the direction in which the sails turn. */
    b.step('Upper sail', 'The dark bars hold the cloth.');
    const sail = { W: { color: WOOD }, C: { color: CLOTH } };
    mosaic(b, [7, 2, 30], ['WCC', 'WCC', 'WWW', 'WCC', 'WCC'], sail);
    b.step('Lower sail');
    mosaic(b, [5, 2, 6], ['CCW', 'CCW', 'WWW', 'CCW', 'CCW'], sail);
    b.step('Sail on the right');
    mosaic(b, [8, 2, 18], ['.WWWWWW', 'WWCCWCC', '..CCWCC'], sail);
    b.step('Sail on the left');
    mosaic(b, [0, 2, 24], ['CCWCC..', 'CCWCCWW', 'WWWWWW.'], sail);
    return b.done();
  },
};
