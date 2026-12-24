import type { BrickDef, Part, Vec3 } from '../types.js';

export type BasicFamily = 'block' | 'plate' | 'tile' | 'round';

const WHITE = '#f2f2f2';

/** A brick that is one part filling its whole box. `size` in cells, cells, layers. */
function single(id: string, name: string, size: Vec3, color: string, part: Partial<Part>, more: Partial<BrickDef> = {}): BrickDef {
  const box: Vec3 = [size[0] * 2, size[1] * 2, size[2]];
  return {
    id,
    name,
    size,
    color,
    accent: WHITE,
    parts: [{ id: 'body', kind: 'box', pos: [0, 0, 0], size: box, color: 'main', ...part }],
    ...more,
  };
}

type Footprint = readonly [w: number, d: number];
/** One brick per footprint; '<prefix>-<w>x<d>' is w cells wide (x) and d deep (y) until it is turned. */
const each = (
  prefix: string,
  name: string,
  height: number | ((w: number, d: number) => number),
  color: string,
  part: Partial<Part>,
  footprints: readonly Footprint[],
): BrickDef[] =>
  footprints.map(([w, d]) =>
    single(`${prefix}-${w}x${d}`, `${name} ${w}x${d}`, [w, d, typeof height === 'number' ? height : height(w, d)], color, part),
  );

const NARROW: Footprint[] = [[1, 1], [1, 2], [1, 3], [1, 4], [1, 6], [1, 8], [2, 2], [2, 3], [2, 4], [2, 6], [2, 8]];
const LARGE: Footprint[] = [[4, 4], [4, 6], [4, 8], [6, 6], [6, 8], [8, 8]];

/** A wedge plate and its mirror image. The left one has its right angle at the front left. */
function wedgePair(w: number, d: number): BrickDef[] {
  const [left, right] = [`wedge-${w}x${d}-left`, `wedge-${w}x${d}-right`];
  return [
    single(left, `Wedge ${w}x${d} left`, [w, d, 1], '#2f7bff', { kind: 'wedge' }, { mirror: right }),
    single(right, `Wedge ${w}x${d} right`, [w, d, 1], '#2f7bff', { kind: 'wedge', turn: 1 }, { mirror: left }),
  ];
}

/**
 * The plain bricks. A block is 2 layers high, a plate and a tile 1. Slopes are high at the back and fall
 * to the front; those called slope-down are wide at the top. One looks through an arch along y.
 */
export const BASIC_BRICKS: readonly BrickDef[] = [
  ...each('block', 'Block', 2, '#e53935', {}, NARROW),
  ...each('plate', 'Plate', 1, '#43a047', {}, [...NARROW, ...LARGE]),
  ...each('tile', 'Tile', 1, '#ffb400', { studs: false }, [[1, 1], [1, 2], [1, 3], [1, 4], [2, 2], [2, 4]]),
  ...each('slope', 'Slope', 2, '#fb8c00', { kind: 'slope' }, [[1, 1], [2, 1], [4, 1], [1, 2], [2, 2], [4, 2], [1, 3], [2, 3]]),
  ...each('slope-down', 'Upside-down slope', 2, '#fb8c00', { kind: 'slope', tip: 'down' }, [[1, 2], [2, 2], [4, 2], [1, 3], [2, 3]]),
  ...each('round', 'Round block', 2, '#8e44ff', { kind: 'cylinder' }, [[1, 1], [2, 2], [4, 4]]),
  ...each('round-plate', 'Round plate', 1, '#8e44ff', { kind: 'cylinder' }, [[1, 1], [2, 2], [4, 4]]),
  ...each('cone', 'Cone', (w) => w * 2, '#ff4090', { kind: 'cone' }, [[1, 1], [2, 2], [4, 4]]),
  ...each('dome', 'Dome', (w) => w, '#20c0e0', { kind: 'dome' }, [[2, 2], [4, 4]]),
  // Below three cells the pillars would leave no opening and no sockets.
  ...each('arch', 'Arch', (w) => (w >= 6 ? 6 : 4), '#a1887f', { kind: 'arch' }, [[3, 1], [4, 1], [6, 1], [4, 2]]),
  // The mirror image of a square wedge is the same wedge turned, so that it needs no partner.
  ...each('wedge', 'Wedge', 1, '#2f7bff', { kind: 'wedge' }, [[2, 2], [4, 4]]),
  ...wedgePair(2, 3),
  ...wedgePair(2, 4),
  ...wedgePair(3, 6),
];

const FAMILY_IDS = new Map(BASIC_BRICKS.map((b) => [b.id, b]));
/** The basic brick of a family with this footprint before turning, e.g. ('plate', 2, 4). Not every size exists. */
export const basicBrick = (family: BasicFamily, w: number, d: number): BrickDef | undefined => FAMILY_IDS.get(`${family}-${w}x${d}`);
