import { Builder } from '../../builder.js';
import type { BuildPreset } from './index.js';

const BLUE = '#1f6bff';
const WHITE = '#f4f6fb';
const WING = '#ff8a1f';
const DARK = '#2b2f3f';
const LAMP = '#ffe27a';

/** The body is 4 wide (x 2 to 5) with the wheels outside. */
export const raceCar: BuildPreset = {
  id: 'race-car',
  make(lib) {
    const b = new Builder(lib, { id: 'race-car', name: 'Race car', description: 'Low, light and very fast. The lamps are on, because the race goes on at night.' });
    const both = (pieces: string[]) => b.mirror('x', 4, pieces);

    b.step('Axles and floor');
    b.add('block-2x6', [1, 3, 0], { rot: 1, color: DARK });
    b.add('block-2x6', [1, 12, 0], { rot: 1, color: DARK });
    b.fill('block-2x8', [2, 5, 0], [5, 11, 1], { color: DARK });
    b.add('block-2x4', [2, 14, 0], { rot: 1, color: DARK });

    b.step('Four wheels', 'The axles sit on the studs.');
    both([b.add('wheel', [6, 2, 0], { color: WING }), b.add('wheel', [6, 11, 0], { color: WING })]);

    b.step('Front wing and lamps');
    b.add('plate-2x8', [0, 0, 0], { rot: 1, color: WING });
    b.add('block-1x2', [3, 2, 0], { rot: 1, color: DARK });
    b.add('plate-2x4', [2, 0, 1], { rot: 1, color: WHITE });
    both([b.add('round-1x1', [7, 0, 1], { color: LAMP, glow: 1 }), b.add('slope-1x1', [7, 1, 1], { rot: 2, color: WING })]);

    b.step('Nose');
    b.add('slope-2x3', [3, 0, 2], { color: WHITE });
    b.add('block-2x4', [3, 3, 2], { color: BLUE });
    b.add('slope-2x3', [3, 2, 4], { color: BLUE });

    b.step('Sides', 'Air flows in here and cools the engine.');
    both([
      b.add('slope-1x2', [5, 5, 2], { color: BLUE }),
      b.add('block-1x8', [5, 7, 2], { color: BLUE }),
      b.add('block-1x3', [6, 7, 0], { color: BLUE }),
      b.add('slope-1x2', [6, 5, 0], { color: WHITE }),
      b.add('slope-1x3', [6, 8, 2], { rot: 2, color: BLUE }),
    ]);
    b.add('block-2x8', [3, 7, 2], { color: BLUE });

    b.step('Cockpit');
    b.add('cockpit', [3, 5, 4], { color: WHITE });
    b.add('block-2x2', [3, 9, 4], { color: BLUE });
    b.add('slope-2x2', [3, 9, 6], { rot: 2, color: BLUE });
    b.add('slope-2x3', [3, 11, 4], { rot: 2, color: BLUE });

    b.step('Tail lights');
    b.add('block-1x4', [2, 15, 2], { rot: 1, color: DARK });
    both([b.add('round-1x1', [5, 15, 4], { color: '#ff2b2b', glow: 1 })]);

    b.step('Rear wing', 'It presses the car onto the road.');
    both(b.fill('block-1x1', [5, 14, 4], [5, 14, 7], { color: DARK }));
    b.add('plate-2x8', [0, 13, 8], { rot: 1, color: WING });
    b.add('plate-1x4', [2, 14, 9], { rot: 1, color: WHITE });
    both([b.add('slope-1x2', [7, 13, 9], { color: WING }), b.add('tile-1x1', [6, 14, 9], { color: WHITE })]);
    return b.done();
  },
};
