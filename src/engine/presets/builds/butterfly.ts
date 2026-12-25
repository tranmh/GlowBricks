import { Builder } from '../../builder.js';
import type { BuildPreset } from './index.js';
import { mosaic } from './mosaic.js';

const EDGE = 22;
const PINK = 5;
const ORANGE = 191;
const SPOT = 14;
const BODY = 272;
const GRASS = 10;
const WHITE = 15;
const EYE = 0;

/** The body is the column x = 11, and each wing is ten cells wide. */
export const butterfly: BuildPreset = {
  id: 'butterfly',
  make(lib) {
    const b = new Builder(lib, { id: 'butterfly', name: 'Butterfly', description: 'It drinks from the flowers. The yellow spots on its wings shine in the dark.' });
    const both = (pieces: string[]) => b.mirror('x', 11.5, pieces);
    const wing = { K: { color: EDGE }, '/': { color: EDGE }, P: { color: PINK }, O: { color: ORANGE }, Y: { color: SPOT, glow: 0.9 } };

    b.step('Meadow');
    b.fill('plate-4x4', [4, 0, 0], [18, 3, 0], { color: GRASS });
    both([b.add('flower', [16, 0, 1], { color: WHITE, accent: SPOT })]);

    b.step('Body');
    b.fill('round-brick-1x1', [11, 1, 1], [11, 1, 21], { color: BODY });

    b.step('Lower wings', 'Build both sides at the same time, row by row.');
    mosaic(b, [4, 2, 1], ['.KKOKK...KKOKK.', '..KKK.....KKK..'], wing);
    b.step('First spots');
    mosaic(b, [4, 2, 7], ['KKYYOKK.KKOYYKK'], wing);
    b.step('Left and right together', 'The long bricks behind the body hold both sides together.');
    mosaic(b, [4, 2, 10], ['KOYYOOKKKOOYYOK'], wing);

    b.step('Middle of the wings');
    mosaic(b, [2, 2, 13], ['.KKKKKKKKKKKKKKKKK.'], wing);
    b.step('Upper wings');
    mosaic(b, [2, 2, 16], ['KKPPPPPPKKKPPPPPPKK'], wing);

    b.step('Big spots');
    mosaic(b, [1, 2, 19], ['KKYYPPPPPKKKPPPPPYYKK'], wing);
    b.step('The spots grow');
    mosaic(b, [1, 2, 22], ['KPYYPPPK\\\\.//KPPPYYPK'], wing);

    b.step('Wing tips', 'The slopes make them round.');
    mosaic(b, [1, 2, 25], ['KKPPPK\\\\.....//KPPPKK'], wing);
    b.step('Top of the wings');
    mosaic(b, [1, 2, 28], ['//KK\\\\.........//KK\\\\'], wing);

    b.step('Face and feelers');
    b.add('plate-1x3', [10, 1, 22], { rot: 1, color: BODY });
    both([b.add('eye', [12, 0, 23], { color: BODY, accent: EYE })]);
    b.fill('plate-1x2', [11, 0, 23], [11, 1, 24], { color: BODY });
    b.add('plate-1x3', [10, 1, 25], { rot: 1, color: BODY });

    both([...b.fill('round-brick-1x1', [12, 1, 26], [12, 1, 31], { color: BODY }), b.add('round-brick-1x1', [12, 1, 32], { color: SPOT, glow: 1 })]);
    return b.done();
  },
};
