import { Builder } from '../../builder.js';
import type { BuildPreset } from './index.js';
import { mosaic } from './mosaic.js';

const EDGE = '#5a2bb8';
const PINK = '#ff4f9e';
const ORANGE = '#ff9d2e';
const SPOT = '#ffe34a';
const BODY = '#3a2c6b';
const GRASS = '#46b04a';

/** The body is the column x = 11, and each wing is ten cells wide. */
export const butterfly: BuildPreset = {
  id: 'butterfly',
  make(lib) {
    const b = new Builder(lib, { id: 'butterfly', name: 'Butterfly', description: 'It drinks from the flowers. The yellow spots on its wings shine in the dark.' });
    const both = (pieces: string[]) => b.mirror('x', 11.5, pieces);
    const wing = { K: { color: EDGE }, '/': { color: EDGE }, P: { color: PINK }, O: { color: ORANGE }, Y: { color: SPOT, glow: 0.9 } };

    b.step('Meadow');
    b.fill('plate-4x4', [4, 0, 0], [18, 3, 0], { color: GRASS });
    both([b.add('flower', [16, 0, 1], { color: '#fff4fb' })]);

    b.step('Body');
    b.fill('round-1x1', [11, 1, 1], [11, 1, 18], { color: BODY });

    b.step('Lower wings', 'Build both sides at the same time, row by row.');
    mosaic(b, [4, 2, 1], ['.KKOKK...KKOKK.', '..KKK.....KKK..'], wing);
    b.step('First spots');
    mosaic(b, [4, 2, 5], ['KKYYOKK.KKOYYKK'], wing);
    b.step('Left and right together', 'The long blocks behind the body hold both sides together.');
    mosaic(b, [4, 2, 7], ['KOYYOOKKKOOYYOK'], wing);

    b.step('Middle of the wings');
    mosaic(b, [2, 2, 9], ['.KKKKKKKKKKKKKKKKK.', '..KOOOOOKKKOOOOOK..'], wing);
    b.step('Upper wings');
    mosaic(b, [2, 2, 13], ['KKPPPPPPKKKPPPPPPKK'], wing);

    b.step('Big spots');
    mosaic(b, [1, 2, 15], ['KKYYPPPPPKKKPPPPPYYKK'], wing);
    b.step('The spots grow');
    mosaic(b, [1, 2, 17], ['KPYYPPPPK\\./KPPPPYYPK'], wing);

    b.step('Last row of the spots');
    mosaic(b, [1, 2, 19], ['KPYYPPP\\...../PPPYYPK'], wing);
    b.step('Wing tips', 'The slopes make them round.');
    mosaic(b, [1, 2, 21], ['KKPPPK\\......./KPPPKK'], wing);
    b.step('Top of the wings');
    mosaic(b, [1, 2, 23], ['./KK\\.........../KK\\.'], wing);

    b.step('Face and feelers');
    b.add('plate-1x3', [10, 1, 19], { rot: 1, color: BODY });
    both([b.add('eye', [12, 0, 20], { color: BODY, accent: '#17131f' })]);
    b.add('block-1x2', [11, 0, 20], { color: BODY });
    b.add('plate-1x3', [10, 1, 22], { rot: 1, color: BODY });

    both([...b.fill('round-1x1', [12, 1, 23], [12, 1, 26], { color: BODY }), b.add('round-1x1', [12, 1, 27], { color: SPOT, glow: 1 })]);
    return b.done();
  },
};
