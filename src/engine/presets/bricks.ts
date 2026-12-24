import type { BrickDef, Part, PartKind, Vec3 } from '../types.js';

// The special bricks, made of shape parts. Positions and sizes of parts are in half cells (x, y) and layers (z).

const DARK = '#2b2d3a';
const WHITE = '#f7f7f2';
const GOLD = '#ffb400';
const STEEL = '#aab0c0';
const LEAF = '#2fa84f';

type Look = Omit<Partial<Part>, 'id' | 'kind' | 'pos' | 'size' | 'color'>;
const part = (kind: PartKind, pos: Vec3, size: Vec3, color: Part['color'], look: Look = {}): Omit<Part, 'id'> => ({ kind, pos, size, color, ...look });

/** Parts get their ids from their kind and place in the list. */
function brick(
  id: string,
  name: string,
  size: Vec3,
  [color, accent]: [string, string],
  description: string,
  parts: Omit<Part, 'id'>[],
): BrickDef {
  return { id, name, description, size, color, accent, parts: parts.map((p, i) => ({ id: `${p.kind}${i + 1}`, ...p })) };
}

const SMOOTH: Look = { studs: false };
/** Round parts that lie along y, with the tip to the front. */
const FRONT: Look = { tip: 'side' };
/** A flat colour that shines. */
const lit = (glow: number, more: Look = {}): Look => ({ glow, studs: false, ...more });

/** The special bricks in palette order. */
export const SPECIAL_BRICKS: readonly BrickDef[] = [
  brick('glow-gem', 'Glow gem', [1, 1, 4], ['#20d8ff', GOLD], 'A shining jewel in a golden holder', [
    part('cylinder', [0, 0, 0], [2, 2, 1], 'accent', SMOOTH),
    part('cone', [0, 0, 1], [2, 2, 2], 'main', lit(0.9, { tip: 'down' })),
    part('cone', [0, 0, 3], [2, 2, 1], 'main', lit(0.9)),
  ]),

  brick('flame', 'Flame', [1, 1, 4], ['#ff5a00', '#ffd000'], 'A little fire that always glows', [
    part('cylinder', [0, 0, 0], [2, 2, 1], 'main', lit(1)),
    part('cone', [0, 0, 1], [2, 2, 3], 'main', lit(1)),
    ...([[0, 0, 2], [1, 0, 3], [0, 1, 3], [1, 1, 2]] as const).map(([x, y, h]) => part('cone', [x, y, 0], [1, 1, h], 'accent', lit(1))),
  ]),

  brick('star', 'Star', [3, 1, 6], ['#ffcc00', '#c98a00'], 'A glowing star for the top of things', [
    part('cylinder', [2, 0, 0], [2, 2, 1], 'accent', SMOOTH),
    part('slope', [2, 0, 4], [1, 2, 2], 'main', lit(0.9, { turn: 3 })),
    part('slope', [3, 0, 4], [1, 2, 2], 'main', lit(0.9, { turn: 1 })),
    part('slope', [0, 0, 2], [4, 2, 2], 'main', lit(0.9, { turn: 3, tip: 'down' })),
    part('slope', [2, 0, 2], [4, 2, 2], 'main', lit(0.9, { turn: 1, tip: 'down' })),
    part('box', [2, 0, 1], [2, 2, 1], 'main', lit(0.9)),
    part('slope', [1, 0, 0], [1, 2, 2], 'main', lit(0.9, { turn: 3 })),
    part('slope', [4, 0, 0], [1, 2, 2], 'main', lit(0.9, { turn: 1 })),
  ]),

  brick('heart', 'Heart', [3, 1, 6], ['#ff2d55', '#ff2d55'], 'A warm glowing heart', [
    part('box', [2, 0, 0], [2, 2, 1], 'main', lit(0.7)),
    part('slope', [0, 0, 1], [4, 2, 3], 'main', lit(0.7, { turn: 3, tip: 'down' })),
    part('slope', [2, 0, 1], [4, 2, 3], 'main', lit(0.7, { turn: 1, tip: 'down' })),
    part('box', [2, 0, 4], [2, 2, 1], 'main', lit(0.7)),
    part('cylinder', [0, 0, 3], [3, 2, 3], 'main', lit(0.7, FRONT)),
    part('cylinder', [3, 0, 3], [3, 2, 3], 'main', lit(0.7, FRONT)),
  ]),

  brick('eye', 'Eye', [1, 2, 2], ['#8bd44a', '#101018'], 'It looks to the front. The stud is on the back half', [
    part('box', [0, 1, 0], [2, 3, 2], 'main'),
    // Both tips touch the front. The dome is rounder, so that it covers the middle of the cone: the pupil. Only the
    // flat end of the cone, a tiny disc, still looks out, as the light in the eye.
    part('cone', [0, 0, 0], [2, 1, 2], WHITE, { ...FRONT, glow: 0.3 }),
    part('dome', [0, 0, 0], [2, 2, 2], 'accent', FRONT),
  ]),

  brick('lantern', 'Lantern', [1, 1, 5], ['#ffc040', DARK], 'A lamp with a roof', [
    part('box', [0, 0, 0], [2, 2, 1], 'accent', SMOOTH),
    part('cylinder', [0, 0, 1], [2, 2, 2], 'main', lit(1)),
    part('box', [0, 0, 3], [2, 2, 1], 'accent', SMOOTH),
    part('cone', [0, 0, 4], [2, 2, 1], 'accent', SMOOTH),
  ]),

  brick('beacon', 'Beacon', [2, 2, 4], ['#ff2020', STEEL], 'A big signal light', [
    part('cylinder', [0, 0, 0], [4, 4, 1], DARK, SMOOTH),
    part('cylinder', [0, 0, 1], [4, 4, 1], 'accent', SMOOTH),
    part('dome', [0, 0, 2], [4, 4, 2], 'main', lit(1)),
  ]),

  brick('wheel', 'Wheel', [2, 3, 6], ['#ffb400', '#23252f'], 'It rolls to the front. The axle with its stud points to the car', [
    part('ring', [2, 0, 0], [2, 6, 6], 'accent', { tip: 'side', turn: 1 }),
    part('dome', [3, 1, 1], [1, 4, 4], 'main', { tip: 'side', turn: 1 }),
    part('box', [2, 2, 0], [2, 2, 1], 'accent', SMOOTH),
    part('box', [0, 2, 2], [2, 2, 2], 'accent'),
  ]),

  brick('propeller', 'Propeller', [5, 2, 10], ['#ff4b3a', '#4a5164'], 'Four blades that turn. The stud is on the back half, in the middle', [
    part('box', [4, 2, 4], [2, 2, 2], 'main'),
    // Each blade stands beside the middle, as if they were turning.
    part('dome', [3, 1, 4], [2, 1, 6], 'accent', SMOOTH),
    part('dome', [5, 1, 0], [2, 1, 6], 'accent', { ...SMOOTH, tip: 'down' }),
    part('dome', [4, 1, 5], [6, 1, 2], 'accent', { ...FRONT, turn: 1 }),
    part('dome', [0, 1, 3], [6, 1, 2], 'accent', { ...FRONT, turn: 3 }),
    part('cone', [3, 0, 3], [4, 2, 4], 'main', FRONT),
  ]),

  brick('thruster', 'Thruster', [2, 2, 6], ['#ff7a00', '#4a4f63'], 'A rocket engine with fire below. It hangs from its studs', [
    part('dome', [1, 1, 0], [2, 2, 3], '#ffd23a', lit(1, { tip: 'down' })),
    part('dome', [0, 0, 1], [4, 4, 2], 'main', lit(1, { tip: 'down' })),
    part('cone', [0, 0, 3], [4, 4, 3], 'accent', SMOOTH),
    part('cylinder', [0, 0, 5], [4, 4, 1], 'accent'),
  ]),

  brick('fin', 'Fin', [1, 3, 6], ['#ff3b30', WHITE], 'A thin fin for rockets, fish and planes. It leans to the back', [
    part('box', [0, 0, 0], [2, 4, 1], 'main', SMOOTH),
    part('slope', [0, 0, 1], [1, 5, 5], 'main', SMOOTH),
    part('slope', [0, 3, 1], [1, 3, 5], 'main', { ...SMOOTH, tip: 'down', turn: 2 }),
  ]),

  brick('horn', 'Horn', [1, 3, 5], ['#fff2c0', '#a9743f'], 'A horn that grows out of the block and bends up', [
    part('box', [0, 4, 0], [2, 2, 2], 'accent'),
    part('cylinder', [0, 1, 0], [2, 3, 2], 'main', FRONT),
    part('dome', [0, 0, 0], [2, 2, 1], 'main', { ...SMOOTH, tip: 'down' }),
    part('cone', [0, 0, 1], [2, 2, 4], 'main', SMOOTH),
  ]),

  brick('spike-ridge', 'Spike ridge', [1, 3, 4], ['#2fa84f', '#ffb400'], 'Spikes for the back of a dragon', [
    part('box', [0, 0, 0], [2, 6, 1], 'main', SMOOTH),
    part('cone', [0, 0, 1], [2, 2, 2], 'accent', SMOOTH),
    part('cone', [0, 2, 1], [2, 2, 3], 'accent', SMOOTH),
    part('cone', [0, 4, 1], [2, 2, 2], 'accent', SMOOTH),
  ]),

  brick('crown', 'Crown', [2, 2, 4], [GOLD, '#ff2d55'], 'For a king, a queen or a frog', [
    part('box', [0, 0, 0], [4, 4, 2], 'main', SMOOTH),
    ...([[0, 0], [3, 0], [0, 3], [3, 3]] as const).map(([x, y]) => part('cone', [x, y, 2], [1, 1, 2], 'main', SMOOTH)),
    ...([[1, 0], [1, 3]] as const).map(([x, y]) => part('cone', [x, y, 2], [2, 1, 2], 'main', SMOOTH)),
    ...([[0, 1], [3, 1]] as const).map(([x, y]) => part('cone', [x, y, 2], [1, 2, 2], 'main', SMOOTH)),
    part('dome', [1, 1, 2], [2, 2, 2], 'accent', lit(0.7)),
  ]),

  brick('window', 'Window', [2, 1, 4], [WHITE, '#ffd060'], 'Somebody is at home: the light is on', [
    part('box', [0, 0, 0], [4, 2, 1], 'main', SMOOTH),
    part('box', [0, 0, 1], [1, 2, 2], 'main', SMOOTH),
    part('box', [3, 0, 1], [1, 2, 2], 'main', SMOOTH),
    part('box', [0, 0, 3], [4, 2, 1], 'main'),
    part('box', [1, 0, 1], [2, 2, 2], 'accent', lit(0.9)),
  ]),

  brick('door', 'Door', [2, 1, 6], ['#a0622d', WHITE], 'A wooden door with a golden knob', [
    part('box', [0, 0, 0], [4, 2, 1], 'accent', SMOOTH),
    part('box', [0, 1, 1], [1, 1, 4], 'accent', SMOOTH),
    part('box', [3, 1, 1], [1, 1, 4], 'accent', SMOOTH),
    part('box', [1, 1, 1], [2, 1, 4], 'main', SMOOTH),
    part('dome', [2, 0, 2], [1, 1, 1], GOLD, FRONT),
    part('box', [0, 0, 5], [4, 2, 1], 'accent'),
  ]),

  brick('cockpit', 'Cockpit', [2, 4, 4], ['#ff4b3a', '#38d6ff'], 'The front of a plane or a fast car. The pilot sits behind the glass', [
    part('dome', [0, 0, 0], [4, 5, 3], 'main', FRONT),
    part('box', [0, 4, 0], [4, 2, 2], 'main', SMOOTH),
    part('dome', [0, 2, 0], [4, 3, 4], 'accent', { ...FRONT, glow: 0.35 }),
    part('cylinder', [0, 5, 0], [4, 1, 4], WHITE, FRONT),
    part('box', [0, 6, 0], [4, 2, 4], 'main'),
  ]),

  brick('flower', 'Flower', [2, 2, 3], ['#ff5fa8', '#ffd23a'], 'It always blooms', [
    part('cylinder', [0, 0, 0], [4, 4, 1], LEAF, SMOOTH),
    part('cylinder', [1, 1, 1], [2, 2, 1], LEAF, SMOOTH),
    ...([[0, 0], [2, 0], [0, 2], [2, 2]] as const).map(([x, y]) => part('dome', [x, y, 2], [2, 2, 1], 'main', SMOOTH)),
    part('dome', [1, 1, 1], [2, 2, 2], 'accent', lit(0.6)),
  ]),

  brick('tree-top', 'Tree top', [3, 3, 7], [LEAF, '#ffb400'], 'A fir tree. Put it on a round block', [
    part('cone', [0, 0, 0], [6, 6, 4], 'main', SMOOTH),
    part('cone', [1, 1, 2], [4, 4, 4], 'main', SMOOTH),
    part('cone', [2, 2, 5], [2, 2, 2], 'main', SMOOTH),
  ]),

  brick('antenna', 'Antenna', [3, 1, 8], ['#ff3b30', STEEL], 'It listens to the stars. The foot is in the middle', [
    part('cylinder', [2, 0, 0], [2, 2, 1], 'accent', SMOOTH),
    part('cylinder', [2, 0, 1], [1, 1, 6], 'accent', SMOOTH),
    ...([[0, 2, 5], [0, 4, 5], [1, 6, 3]] as const).map(([x, z, w]) => part('cylinder', [x, 0, z], [w, 1, 1], 'accent', { ...FRONT, turn: 1 })),
    part('dome', [2, 0, 7], [1, 1, 1], 'main', lit(1)),
  ]),
];
