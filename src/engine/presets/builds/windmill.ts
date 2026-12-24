import { Builder } from '../../builder.js';
import type { BuildPreset } from './index.js';
import { mosaic } from './mosaic.js';

const GRASS = '#4caf50';
const BRICK = '#c4633f';
const WALL = '#fff8ea';
const WOOD = '#7a4a28';
const ROOF = '#d8392f';
const CLOTH = '#58b8ff';
const LAMP = '#ffd060';

/** The tower is 5 x 5 on a foot of 7 x 7, around the column (7, 6). The sails turn in the plane y = 2. */
export const windmill: BuildPreset = {
  id: 'windmill',
  make(lib) {
    const b = new Builder(lib, { id: 'windmill', name: 'Windmill', description: 'The wind turns the big sails, and the mill makes flour for bread and cake.' });
    const both = (pieces: string[]) => b.mirror('x', 7.5, pieces);
    /** Blocks one cell deep. Each is given by its lowest corner, its length and whether it runs along x. */
    const walls = (z: number, color: string, blocks: readonly (readonly [x: number, y: number, length: number, along: 'x' | 'y'])[]) => {
      for (const [x, y, length, along] of blocks) b.add(`block-1x${length}`, [x, y, z], { rot: along === 'x' ? 1 : 0, color });
    };

    b.step('Meadow');
    for (const [x, y] of [[1, 0], [7, 0], [1, 6], [7, 6]]) b.add('plate-6x6', [x, y, 0], { color: GRASS });
    b.add('flower', [11, 1, 1], { color: '#ff5a4a' });
    b.add('flower', [2, 1, 1], { color: '#ffd23a', accent: '#ff8a1f' });

    b.step('Foot with a door', 'The door is on the right side.');
    b.add('door', [10, 5, 1], { rot: 1, color: WOOD, accent: WALL });
    walls(1, BRICK, [[4, 3, 6, 'x'], [10, 3, 2, 'y'], [10, 7, 2, 'y'], [5, 9, 6, 'x'], [4, 4, 6, 'y']]);
    walls(3, BRICK, [[5, 3, 6, 'x'], [10, 4, 1, 'y'], [10, 7, 3, 'y'], [4, 9, 6, 'x'], [4, 3, 6, 'y']]);
    b.step('Balcony');
    walls(5, BRICK, [[4, 3, 6, 'x'], [10, 3, 2, 'y'], [10, 7, 2, 'y'], [5, 9, 6, 'x'], [4, 4, 6, 'y']]);
    b.add('plate-6x8', [4, 3, 7], { color: WOOD });
    b.add('plate-1x8', [10, 3, 7], { color: WOOD });
    b.add('lantern', [10, 4, 8], { color: LAMP, accent: WOOD });

    b.step('White tower');
    const odd = [[5, 4, 4, 'x'], [9, 4, 4, 'y'], [6, 8, 4, 'x'], [5, 5, 4, 'y']] as const;
    const even = [[6, 4, 4, 'x'], [9, 5, 4, 'y'], [5, 8, 4, 'x'], [5, 4, 4, 'y']] as const;
    walls(8, WALL, odd);
    walls(10, WALL, even);
    b.step('The tower grows');
    walls(12, WALL, odd);
    walls(14, WALL, even);

    b.step('Window');
    b.add('window', [9, 5, 16], { rot: 1, color: WOOD, accent: LAMP });
    walls(16, WALL, [odd[0], [9, 4, 1, 'y'], [9, 7, 1, 'y'], odd[2], odd[3]]);
    walls(18, WALL, [even[0], [9, 7, 2, 'y'], even[2], even[3]]);

    b.step('Axle', 'Two blocks stick out at the front. They will hold the sails.');
    b.add('block-1x3', [7, 2, 20], { color: WOOD });
    walls(20, WALL, [[5, 4, 2, 'x'], [8, 4, 1, 'x'], ...odd.slice(1)]);
    walls(22, WALL, even);
    b.add('block-1x3', [6, 2, 22], { rot: 1, color: WOOD });
    b.step('Hold the axle');
    b.add('block-1x3', [7, 2, 24], { color: WOOD });
    walls(24, WALL, [[5, 4, 2, 'x'], [8, 4, 1, 'x'], ...odd.slice(1)]);

    b.step('Roof');
    b.add('plate-6x8', [4, 3, 26], { color: ROOF });
    b.add('plate-1x8', [10, 3, 26], { color: ROOF });
    b.add('block-2x8', [6, 3, 27], { color: ROOF });
    b.add('block-1x8', [8, 3, 27], { color: ROOF });
    both([b.add('slope-4x2', [9, 3, 27], { rot: 1, color: ROOF }), b.add('slope-4x2', [9, 7, 27], { rot: 1, color: ROOF })]);
    b.step('Top of the roof');
    b.add('block-1x8', [7, 3, 29], { color: ROOF });
    both([b.add('slope-4x1', [8, 3, 29], { rot: 1, color: ROOF }), b.add('slope-4x1', [8, 7, 29], { rot: 1, color: ROOF })]);

    /** The cloth is always on the same side of an arm, seen in the direction in which the sails turn. */
    b.step('Upper sail', 'The dark bars hold the cloth.');
    const sail = { W: { color: WOOD }, C: { color: CLOTH } };
    mosaic(b, [7, 2, 26], ['WCC', 'WCC', 'WWW', 'WCC', 'WCC', 'WWW'], sail);
    b.step('Lower sail');
    mosaic(b, [5, 2, 8], ['WWW', 'CCW', 'CCW', 'WWW', 'CCW', 'CCW'], sail);
    b.step('Sail on the right');
    mosaic(b, [8, 2, 18], ['.WWWWWW', 'WWCCWCC', '..CCWCC'], sail);
    b.step('Sail on the left');
    mosaic(b, [0, 2, 22], ['CCWCC..', 'CCWCCWW', 'WWWWWW.'], sail);
    return b.done();
  },
};
