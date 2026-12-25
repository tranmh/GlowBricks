import { DIRECT } from '../color.js';
import type { BasicFamily, BrickDef, Part, Vec3 } from '../types.js';

// Colours are LDraw codes, but for the classic bricks: old models show them in the colours that they had.
const [GREEN, BLUE, RED, PINK, WHITE, PURPLE, ORANGE, STONE, GOLD, SKY] = [2, 1, 4, 5, 15, 22, 25, 28, 191, 322];

/** A brick that is one part filling its whole box. `size` in cells, cells, layers. */
function single(id: string, name: string, size: Vec3, color: number, part: Partial<Part>, more: Partial<BrickDef> = {}): BrickDef {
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
  color: number,
  part: Partial<Part>,
  footprints: readonly Footprint[],
  more: Partial<BrickDef> = {},
): BrickDef[] =>
  footprints.map(([w, d]) =>
    single(`${prefix}-${w}x${d}`, `${name} ${w}x${d}`, [w, d, typeof height === 'number' ? height : height(w, d)], color, part, more),
  );

const NARROW: Footprint[] = [[1, 1], [1, 2], [1, 3], [1, 4], [1, 6], [1, 8], [2, 2], [2, 3], [2, 4], [2, 6], [2, 8]];
const LARGE: Footprint[] = [[4, 4], [4, 6], [4, 8], [6, 6], [6, 8], [8, 8]];

/** A wedge plate and its mirror image. The left one has its right angle at the front left. */
function wedgePair(w: number, d: number): BrickDef[] {
  const [left, right] = [`wedge-${w}x${d}-left`, `wedge-${w}x${d}-right`];
  return [
    single(left, `Wedge ${w}x${d} left`, [w, d, 1], BLUE, { kind: 'wedge' }, { mirror: right }),
    single(right, `Wedge ${w}x${d} right`, [w, d, 1], BLUE, { kind: 'wedge', turn: 1 }, { mirror: left }),
  ];
}

const CLASSIC: Partial<BrickDef> = { classic: true, accent: DIRECT + 0xf2f2f2 };

/**
 * The plain bricks. A brick is 3 layers high, a plate and a tile 1. Slopes are high at the back and fall to the front;
 * those called slope-brick-down are wide at the top. One looks through an arch along y. Each one but the classic ones is
 * as large as a real part: see ldraw-files.ts.
 */
export const BASIC_BRICKS: readonly BrickDef[] = [
  ...each('brick', 'Brick', 3, RED, {}, NARROW),
  ...each('plate', 'Plate', 1, GREEN, {}, [...NARROW, ...LARGE]),
  ...each('tile', 'Tile', 1, GOLD, { studs: false }, [[1, 1], [1, 2], [1, 3], [1, 4], [2, 2], [2, 4]]),
  ...each('slope-brick', 'Slope brick', 3, ORANGE, { kind: 'slope' }, [[1, 2], [2, 2], [4, 2], [1, 3], [2, 3]]),
  ...each('slope-brick-down', 'Upside-down slope brick', 3, ORANGE, { kind: 'slope', tip: 'down' }, [[1, 2], [2, 2], [1, 3], [2, 3]]),
  ...each('round-brick', 'Round brick', 3, PURPLE, { kind: 'cylinder' }, [[1, 1], [2, 2], [4, 4]]),
  ...each('round-plate', 'Round plate', 1, PURPLE, { kind: 'cylinder' }, [[1, 1], [2, 2], [4, 4]]),
  ...each('cone-brick', 'Cone brick', (w) => (w === 1 ? 3 : 6), PINK, { kind: 'cone' }, [[1, 1], [2, 2], [4, 4]]),
  ...each('dome-brick', 'Dome brick', (w) => (w === 2 ? 3 : 5), SKY, { kind: 'dome' }, [[2, 2], [4, 4]]),
  // Below three cells the pillars would leave no opening and no sockets.
  ...each('arch-brick', 'Arch brick', 3, STONE, { kind: 'arch' }, [[3, 1], [4, 1], [6, 1]]),
  single('arch-brick-6x1-high', 'High arch brick 6x1', [6, 1, 6], STONE, { kind: 'arch' }),
  // The mirror image of a square wedge is the same wedge turned, so that it needs no partner.
  ...each('wedge', 'Wedge', 1, BLUE, { kind: 'wedge' }, [[2, 2], [4, 4]]),
  ...wedgePair(2, 3),
  ...wedgePair(2, 4),
  ...wedgePair(3, 6),

  // From the time when a layer was half a cell high, so that a block was a cube. No real part is 2 layers high.
  ...each('block', 'Block', 2, DIRECT + 0xe53935, {}, NARROW, CLASSIC),
  ...each('slope', 'Slope', 2, DIRECT + 0xfb8c00, { kind: 'slope' }, [[1, 1], [2, 1], [4, 1], [1, 2], [2, 2], [4, 2], [1, 3], [2, 3]], CLASSIC),
  ...each('slope-down', 'Upside-down slope', 2, DIRECT + 0xfb8c00, { kind: 'slope', tip: 'down' }, [[1, 2], [2, 2], [4, 2], [1, 3], [2, 3]], CLASSIC),
  ...each('round', 'Round block', 2, DIRECT + 0x8e44ff, { kind: 'cylinder' }, [[1, 1], [2, 2], [4, 4]], CLASSIC),
  ...each('cone', 'Cone', (w) => w * 2, DIRECT + 0xff4090, { kind: 'cone' }, [[1, 1], [2, 2], [4, 4]], CLASSIC),
  ...each('dome', 'Dome', (w) => w, DIRECT + 0x20c0e0, { kind: 'dome' }, [[2, 2], [4, 4]], CLASSIC),
  ...each('arch', 'Arch', (w) => (w >= 6 ? 6 : 4), DIRECT + 0xa1887f, { kind: 'arch' }, [[3, 1], [4, 1], [6, 1], [4, 2]], CLASSIC),
];

const FAMILY_IDS = new Map(BASIC_BRICKS.map((b) => [b.id, b]));
/** The basic brick of a family with this footprint before turning, e.g. ('plate', 2, 4). Not every size exists. */
export const basicBrick = (family: BasicFamily, w: number, d: number): BrickDef | undefined => FAMILY_IDS.get(`${family}-${w}x${d}`);
