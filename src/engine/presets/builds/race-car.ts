import { Builder } from '../../builder.js';
import type { BuildPreset } from './index.js';

const BLUE = 1;
const WHITE = 15;
const WING = 25;
const DARK = 0;
const LAMP = 226;
const RED = 4;
const GLASS = 322;

/** The body is 4 wide (x 2 to 5) with the wheels outside. It hangs from the axles, close above the road. */
export const raceCar: BuildPreset = {
  id: 'race-car',
  make(lib) {
    const b = new Builder(lib, { id: 'race-car', name: 'Race car', description: 'Low, light and very fast. The lamps are on, because the race goes on at night.' });
    const both = (pieces: string[]) => b.mirror('x', 4, pieces);

    b.step('Four wheels', 'The long plates sit on the axles and hold them together.');
    both([b.add('wheel-small', [6, 2, 0], { color: WING }), b.add('wheel-small', [6, 12, 0], { color: WING })]);
    b.add('plate-2x6', [1, 3, 3], { rot: 1, color: DARK });
    b.add('plate-2x6', [1, 13, 3], { rot: 1, color: DARK });

    b.step('Floor', 'It hangs below the long plates.');
    b.add('plate-4x8', [2, 3, 2], { color: DARK });
    b.add('plate-4x6', [2, 11, 2], { color: DARK });

    b.step('Nose');
    b.add('plate-2x3', [3, 0, 2], { color: WHITE });
    b.add('slope-brick-2x3', [3, 0, 3], { color: WHITE });
    b.add('plate-2x4', [3, 2, 6], { color: BLUE });
    b.add('plate-2x2', [3, 3, 4], { color: BLUE });
    b.add('plate-2x2', [3, 3, 5], { color: BLUE });

    b.step('Front wing and lamps');
    b.add('plate-2x8', [0, 0, 1], { rot: 1, color: WING });
    both([b.add('round-brick-1x1', [7, 0, 2], { color: LAMP, glow: 1 }), b.add('tile-1x2', [5, 0, 2], { color: WHITE })]);

    b.step('Body');
    b.add('brick-2x8', [3, 5, 3], { color: BLUE });
    b.step('Sides', 'Air flows in here and cools the engine.');
    both([
      b.add('brick-1x8', [2, 5, 3], { color: BLUE }),
      b.add('slope-brick-1x2', [6, 5, 3], { color: WHITE }),
      b.add('brick-1x4', [6, 7, 3], { color: BLUE }),
      b.add('plate-2x6', [5, 6, 6], { color: BLUE }),
    ]);

    b.step('Cockpit');
    b.add('cockpit', [3, 6, 6], { color: WHITE, accent: GLASS });
    b.add('brick-2x2', [3, 10, 6], { color: BLUE });
    b.add('slope-brick-2x2', [3, 10, 9], { rot: 2, color: BLUE });
    b.add('brick-2x2', [3, 13, 4], { color: DARK });

    b.step('Tail lights');
    b.add('plate-1x4', [2, 16, 3], { rot: 1, color: DARK });
    both([b.add('round-brick-1x1', [5, 16, 4], { color: RED, glow: 1 })]);

    b.step('Rear wing', 'It presses the car onto the road.');
    both(b.fill('brick-1x1', [5, 15, 3], [5, 15, 8], { color: DARK }));
    b.add('plate-2x8', [0, 15, 9], { rot: 1, color: WING });
    b.add('plate-1x4', [2, 16, 10], { rot: 1, color: WHITE });
    both([b.add('slope-brick-1x2', [7, 15, 10], { color: WING }), b.add('tile-1x1', [6, 16, 10], { color: WHITE })]);
    return b.done();
  },
};
