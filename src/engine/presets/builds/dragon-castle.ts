import { Builder } from '../../builder.js';
import type { BuildPreset } from './index.js';

const GRASS = 10;
const SAND = 19;
const WATER = 322;
const TRUNK = 70;
const LEAF = 2;
const PINK = 5;
const LAMP = 191;
const BLACK = 0;
const YELLOW = 14;

/** The castle holds four towers, so that this is a build in a build in a build. */
export const dragonCastle: BuildPreset = {
  id: 'dragon-castle',
  make(lib) {
    const b = new Builder(lib, { id: 'dragon-castle', name: 'Dragon castle', description: 'The dragon has landed on the roof. It only wants to look after the crown.' });
    const both = (pieces: string[]) => b.mirror('x', 12, pieces);

    b.step('Meadow');
    for (const y of [24, 16, 8, 0]) for (const x of [0, 8, 16]) b.add('plate-8x8', [x, y, 0], { color: GRASS });

    b.step('Path and moat', 'The water shines a little.');
    b.add('plate-4x8', [10, 0, 1], { color: SAND });
    for (const x of [14, 18]) both([b.add('tile-2x4', [x, 5, 1], { rot: 1, color: WATER, glow: 0.35 })]);
    both([b.add('tile-2x2', [22, 5, 1], { color: WATER, glow: 0.35 })]);

    b.step('Trees and flowers');
    for (const [x, y] of [[20, 1], [16, 2]] as const) {
      both([b.add('round-brick-1x1', [x + 1, y + 1, 1], { color: TRUNK }), b.add('tree-top', [x, y, 4], { color: LEAF })]);
    }

    both([b.add('flower', [14, 0, 1], { color: PINK, accent: YELLOW })]);

    b.step('Castle and lanterns');
    both([b.add('lantern', [13, 4, 2], { color: LAMP, accent: BLACK })]);
    b.addBuild('castle', [1, 9, 1]);

    b.step('The dragon lands', 'Its feet fit between the battlements.');
    b.addBuild('dragon', [2, 14, 28]);
    return b.done();
  },
};
