import { describe, expect, it } from 'vitest';
import {
  analyseBuild,
  BACKDROPS,
  basicBrick,
  brickOf,
  BRICK_OPS,
  BUILD_OPS,
  BUILTIN,
  checkBuild,
  colorLetter,
  COMMAND_NAMES,
  COMMAND_USES,
  compileBrick,
  countPieces,
  createCatalog,
  dependencies,
  dropLayer,
  EFFECTS,
  fromScene,
  Grid,
  isColor,
  colorCode,
  colorName,
  COLOR_NAMES,
  COMMON_CODES,
  colorProblem,
  DIRECT,
  LAYER_HEIGHT,
  LDRAW_COLORS,
  lightColor,
  resolveColor,
  storedColor,
  isId,
  keepInPlace,
  LIMITS,
  MISSING_BRICK,
  mix,
  moveFrame,
  moveToOrigin,
  normalizeBrick,
  normalizeBuild,
  occupiedCells,
  PART_KINDS,
  parseColor,
  planSave,
  raycast,
  renderBrick,
  renderBuild,
  resolveBuild,
  STORY_OPS,
  toHex,
  toScene,
  turnBox,
  turnBrick,
  turnCell,
  turnSize,
  unturnCell,
  usersOf,
  validateBrick,
  validateStory,
  wouldCycle,
  type BrickDef,
  type BuildDef,
  type Library,
  type Part,
  type Piece,
  type Placed,
  type Scene,
  type StoryDef,
  type Turn,
  type Vec3,
} from '../src/engine/index.js';
import { withLimits } from './limits.js';

const TURNS: Turn[] = [0, 1, 2, 3];
const sorted = (cells: Iterable<Vec3>) => [...cells].map((c) => c.join(',')).sort();

/** A brick from parts; ids and the main colour are filled in. */
const brick = (size: Vec3, parts: (Partial<Part> & Pick<Part, 'size'>)[], more: Partial<BrickDef> = {}): BrickDef => ({
  id: 'test',
  name: 'Test',
  size,
  color: '#ff0000',
  accent: '#ffffff',
  parts: parts.map((p, i) => ({ id: `p${i}`, kind: 'box', pos: [0, 0, 0], color: 'main', ...p })),
  ...more,
});
/** One part that fills a brick of this many cells and layers. */
const one = ([w, d, h]: Vec3, part: Partial<Part>) => compileBrick(brick([w, d, h], [{ size: [w * 2, d * 2, h], ...part }]));
const basic = (id: string) => compileBrick(BUILTIN.brick(id)!);

const build = (id: string, pieces: Piece[], more: Partial<BuildDef> = {}): BuildDef => ({ id, name: id, pieces, ...more });
const piece = (id: string, what: string, pos: Vec3, rot: Turn = 0, more: Partial<Piece> = {}): Piece => ({
  id,
  ...(what.startsWith('@') ? { build: what.slice(1) } : { brick: what }),
  pos,
  rot,
  ...more,
});
const lib = (builds: BuildDef[] = [], bricks: BrickDef[] = [], stories: StoryDef[] = []) =>
  createCatalog({ builds, bricks, stories }, BUILTIN);

/** The world cells of each brick of a build, by path. */
function world(b: BuildDef, l: Library): Record<string, string[]> {
  return Object.fromEntries(
    resolveBuild(b, l).pieces.map(({ path, brickId, pos, rot }) => [
      path,
      sorted(occupiedCells(turnBrick(compileBrick(brickOf(l, brickId)), rot)).map(([x, y, z]) => [x + pos[0], y + pos[1], z + pos[2]])),
    ]),
  );
}

// An L that is different after each turn: a 2x4 footprint with the left column and the front right cell.
const L = brick([2, 4, 1], [{ size: [2, 8, 1] }, { pos: [2, 0, 0], size: [2, 2, 1] }], { id: 'ell' });

describe('colours', () => {
  it('reads codes, names, direct colours and hex, and refuses the rest', () => {
    expect(parseColor(4)).toEqual([0xb4, 0, 0]);
    expect(parseColor('4')).toEqual(parseColor(4));
    expect(parseColor('gold')).toEqual(parseColor(191));
    expect(parseColor('#0f8')).toEqual([0, 255, 136]);
    expect(parseColor(DIRECT + 0x00ff88)).toEqual([0, 255, 136]);
    expect(parseColor('0x200FF88')).toEqual([0, 255, 136]);
    expect(parseColor([1, 2, 300])).toEqual([1, 2, 255]);
    expect(toHex('Red')).toBe('#b40000');
    expect(mix(DIRECT, '#ffffff', 0.5)).toEqual([128, 128, 128]);
    const bad = ['', 'reddish', '#12', '99999', '123456', 'ff0000', '0x2fff', null, undefined, {}, 4.5, -1, 99999, DIRECT - 1, DIRECT + 0x1000000, DIRECT + 0.5, NaN, [1, 2], true];
    for (const value of bad) {
      expect(isColor(value), String(value)).toBe(false);
      expect(() => resolveColor(value as never), String(value)).toThrow(/^Invalid colour/);
    }
  });

  it('knows the names of LDraw in any spelling, and the old short ones', () => {
    for (const name of ['Dark_Red', 'dark red', 'DARK-RED', 'darkred']) expect(colorCode(name)).toBe(320);
    for (const { code, name } of LDRAW_COLORS) if (code !== 16 && code !== 24) expect(resolveColor(colorCode(name)), name).toEqual(resolveColor(code));
    for (const [name, code] of Object.entries(COLOR_NAMES)) expect(colorCode(name), name).toBe(code);
    expect(colorCode('black')).toBe(0);
    expect([colorName(320), colorName('#0F8'), colorName(DIRECT + 0x00ff88)]).toEqual(['Dark Red', '#00ff88', '#00ff88']);
  });

  it('refuses the colours that stand for that of a whole part', () => {
    for (const value of [16, 24, '16', '24', 'Main_Colour', 'Edge_Colour']) expect(isColor(value), String(value)).toBe(false);
    for (const value of [16, '24', 'Main_Colour', 'edge colour']) expect(colorProblem(value)).toContain('stands for the colour of a whole part');
  });

  it('take a string of digits for a number, and hex only with #', () => {
    expect([storedColor('320'), storedColor('33554433'), storedColor('#320')]).toEqual([320, DIRECT + 1, DIRECT + 0x332200]);
    expect(isColor('000000')).toBe(true);
    expect(storedColor('000000')).toBe(0);
  });

  it('names what is near to an unknown name', () => {
    expect(() => colorCode('Dark_Rad')).toThrow(/nearest names are Dark_Red/);
    expect(() => colorCode('greenish')).toThrow(/nearest names are Green/);
    expect(colorProblem('#12')).not.toContain('nearest');
  });

  it('turns hex into the plain colour that looks most like it, and leaves codes alone', () => {
    for (const code of COMMON_CODES) expect(colorCode(toHex(code))).toBe(code);
    for (const { code } of LDRAW_COLORS) if (code !== 16 && code !== 24) expect(colorCode(code)).toBe(code);
    const common = new Set(COMMON_CODES);
    for (const hex of ['#ff0000', '#f2f9fc', '#0f8', '#123456', '#ff00ff']) {
      expect(common.has(colorCode(hex)), hex).toBe(true);
      expect(colorCode(colorCode(hex))).toBe(colorCode(hex));
    }
    expect(colorCode('#fefefe')).toBe(15);
    expect(colorCode([180, 0, 0])).toBe(4);
  });

  it('give pure values and those of the old page the colour that has their name', () => {
    const wanted: Record<string, number> = {
      '#000000': 0, '#ffffff': 15, '#808080': 71, '#ff0000': 4, '#00ff00': 2, '#0000ff': 1, '#ffff00': 14, '#00ffff': 322, '#ff00ff': 26, '#ff8000': 25,
      '#e53935': 4, '#ffb400': 191, '#43a047': 2, '#2f7bff': 1, '#8e44ff': 22, '#1c1f2b': 0, '#f7f7f2': 15, '#a0622d': 484,
      // Not in the table.
      '#f01010': 4, '#ff3030': 4, '#0000f0': 1,
    };
    expect(Object.fromEntries(Object.keys(wanted).map((hex) => [hex, colorCode(hex)]))).toEqual(wanted);
    // What 'violet' and 'pink' looked like is not what LDraw means by these names.
    expect(['#a040ff', '#ff4090', 'violet', 'pink'].map((color) => colorCode(color))).toEqual([22, 5, 110, 13]);
  });

  it('make grey of what is nearly grey', () => {
    expect(['#050505', '#606060', '#707274', '#999999', '#c8c8c8', '#cfd0d2', '#f2f9fc'].map((hex) => colorCode(hex))).toEqual([0, 72, 72, 71, 151, 151, 15]);
  });

  it('of light are any, and the short names are as bright as they were', () => {
    expect([lightColor('red'), lightColor('Gold'), lightColor('#0F8'), lightColor([1, 2, 3])]).toEqual([0xff0000, 0xffb400, 0x00ff88, 0x010203].map((rgb) => DIRECT + rgb));
    expect([lightColor(4), lightColor('4'), lightColor('Dark_Red')]).toEqual([4, 4, 320]);
  });

  it('are stored as direct colours when a whole document has hex', () => {
    expect([storedColor('#ABCDEF'), storedColor('Red'), storedColor(4), storedColor(DIRECT + 5)]).toEqual([DIRECT + 0xabcdef, 4, 4, DIRECT + 5]);
  });
});

describe('quarter turns', () => {
  it('moves the cells of a 2x4 footprint as in the table', () => {
    const at = (i: number, j: number) => TURNS.map((r) => turnCell(i, j, 2, 4, r));
    // The corners at the front left, front right and back left.
    expect(at(0, 0)).toEqual([[0, 0], [3, 0], [1, 3], [0, 1]]);
    expect(at(1, 0)).toEqual([[1, 0], [3, 1], [0, 3], [0, 0]]);
    expect(at(0, 3)).toEqual([[0, 3], [0, 0], [1, 0], [3, 1]]);
    expect(TURNS.map((r) => turnSize([2, 4, 7], r))).toEqual([[2, 4, 7], [4, 2, 7], [2, 4, 7], [4, 2, 7]]);
  });

  it('is undone by unturnCell', () => {
    for (const r of TURNS) {
      for (let i = 0; i < 2; i++) for (let j = 0; j < 4; j++) expect(unturnCell(...turnCell(i, j, 2, 4, r), 2, 4, r)).toEqual([i, j]);
    }
  });

  it('turns a box within a larger space', () => {
    // A 1x2 box at (1, 0) of a 2x4 space covers the cells (1, 0) and (1, 1).
    expect(TURNS.map((r) => turnBox([1, 0, 5], [1, 2, 1], [2, 4, 9], r))).toEqual([[1, 0, 5], [2, 1, 5], [0, 2, 5], [0, 0, 5]]);
  });

  it('turns occupancy, studs and sockets of a brick', () => {
    const cells = TURNS.map((r) => sorted(occupiedCells(turnBrick(compileBrick(L), r))));
    expect(cells).toEqual([
      ['0,0,0', '0,1,0', '0,2,0', '0,3,0', '1,0,0'],
      ['0,0,0', '1,0,0', '2,0,0', '3,0,0', '3,1,0'],
      ['0,3,0', '1,0,0', '1,1,0', '1,2,0', '1,3,0'],
      ['0,0,0', '0,1,0', '1,1,0', '2,1,0', '3,1,0'],
    ]);
    for (const r of TURNS) {
      const turned = turnBrick(compileBrick(L), r);
      expect(sorted(turned.studs)).toEqual(cells[r]);
      expect(sorted(turned.sockets)).toEqual(cells[r]);
    }
  });
});

describe('occupancy, studs and sockets', () => {
  const all = (w: number, d: number, z: number): string[] => {
    const cells: Vec3[] = [];
    for (let x = 0; x < w; x++) for (let y = 0; y < d; y++) cells.push([x, y, z]);
    return sorted(cells);
  };

  it('of a box', () => {
    const b = one([2, 3, 2], {});
    expect(b.cells.every((c) => c === 1)).toBe(true);
    expect(sorted(b.studs)).toEqual(all(2, 3, 1));
    expect(sorted(b.sockets)).toEqual(all(2, 3, 0));
  });

  it('of slopes: studs only on the ridge at the back, which turns with the part', () => {
    const studs = TURNS.map((turn) => sorted(one([2, 2, 2], { kind: 'slope', turn }).studs));
    // The back (+y) goes to the left, the front and the right.
    expect(studs).toEqual([['0,1,1', '1,1,1'], ['0,0,1', '0,1,1'], ['0,0,1', '1,0,1'], ['1,0,1', '1,1,1']]);
    const steep = one([1, 3, 2], { kind: 'slope' });
    expect(steep.studs).toEqual([[0, 2, 1]]);
    expect(sorted(steep.sockets)).toEqual(all(1, 3, 0));
    expect(steep.cells.every((c) => c === 1)).toBe(true);
    // Too short for a ridge.
    expect(one([2, 1, 2], { kind: 'slope' }).studs).toEqual([]);
  });

  it('of upside-down slopes: all studs, sockets only at the back', () => {
    const b = one([1, 3, 2], { kind: 'slope', tip: 'down' });
    expect(sorted(b.studs)).toEqual(all(1, 3, 1));
    expect(b.sockets).toEqual([[0, 2, 0]]);
    expect(b.cells.every((c) => c === 1)).toBe(true);
    // Turned twice, the back is at the front.
    expect(one([1, 3, 2], { kind: 'slope', tip: 'down', turn: 2 }).sockets).toEqual([[0, 0, 0]]);
  });

  it('of wedges: a triangle, with studs only where a whole cell is left', () => {
    // 4 x 8 half cells: the column (i, j) belongs to it if 2i + j <= 6.
    const left = one([2, 4, 1], { kind: 'wedge' });
    expect(sorted(occupiedCells(left))).toEqual(['0,0,0', '0,1,0', '0,2,0', '0,3,0', '1,0,0', '1,1,0']);
    expect(sorted(left.studs)).toEqual(['0,0,0', '0,1,0']);
    expect(sorted(left.sockets)).toEqual(['0,0,0', '0,1,0']);
    // Turned once within the same box, the right angle is at the front right: the mirror image.
    const right = one([2, 4, 1], { kind: 'wedge', turn: 1 });
    expect(sorted(occupiedCells(right))).toEqual(['0,0,0', '0,1,0', '1,0,0', '1,1,0', '1,2,0', '1,3,0']);
    expect(sorted(right.studs)).toEqual(['1,0,0', '1,1,0']);
    // 4 x 4 half cells: i + j <= 3, so that only one cell is whole. Turning moves the right angle around.
    const corner = TURNS.map((turn) => one([2, 2, 1], { kind: 'wedge', turn }).studs);
    expect(corner).toEqual([[[0, 0, 0]], [[1, 0, 0]], [[1, 1, 0]], [[0, 1, 0]]]);
  });

  it('of round parts, upright, upside down and lying', () => {
    const count = (part: Partial<Part>) => {
      const b = one([2, 2, 2], part);
      expect(b.cells.every((c) => c === 1)).toBe(true);
      return [b.studs.length, b.sockets.length];
    };
    for (const kind of ['cylinder', 'ring'] as const) {
      expect(count({ kind })).toEqual([4, 4]);
      expect(count({ kind, tip: 'down' })).toEqual([4, 4]);
      expect(count({ kind, tip: 'side' })).toEqual([0, 0]);
    }
    for (const kind of ['cone', 'dome'] as const) {
      expect(count({ kind })).toEqual([0, 4]);
      expect(count({ kind, tip: 'down' })).toEqual([4, 0]);
      expect(count({ kind, tip: 'side', turn: 1 })).toEqual([0, 0]);
    }
  });

  it('of wide round parts: none on the cells that the round face does not reach', () => {
    // Worked out by hand: of 4x4 and 6x6 only the corner cells are out.
    const but = (w: number, d: number, z: number, gone: string[]) => all(w, d, z).filter((c) => !gone.includes(c.replace(/,\d+$/, '')));
    const corners4 = ['0,0', '3,0', '0,3', '3,3'];
    const corners6 = ['0,0', '5,0', '0,5', '5,5'];
    for (const kind of ['cylinder', 'ring'] as const) {
      for (const [w, corners] of [[4, corners4], [6, corners6]] as const) {
        const b = one([w, w, 2], { kind });
        expect(b.cells.every((c) => c === 1)).toBe(true);
        expect(sorted(b.studs)).toEqual(but(w, w, 1, [...corners]));
        expect(sorted(b.sockets)).toEqual(but(w, w, 0, [...corners]));
      }
      for (const [w, d] of [[1, 1], [2, 2], [2, 4], [4, 2], [3, 3]]) {
        const b = one([w, d, 1], { kind });
        expect([sorted(b.studs), sorted(b.sockets)]).toEqual([all(w, d, 0), all(w, d, 0)]);
      }
    }
    for (const kind of ['cone', 'dome'] as const) {
      expect([one([4, 4, 2], { kind }).studs, sorted(one([4, 4, 2], { kind }).sockets)]).toEqual([[], but(4, 4, 0, corners4)]);
      expect([sorted(one([4, 4, 2], { kind, tip: 'down' }).studs), one([4, 4, 2], { kind, tip: 'down' }).sockets]).toEqual([but(4, 4, 1, corners4), []]);
    }
    expect(basic('round-4x4').studs).toHaveLength(12);
    // What stands on a corner cell only has nothing to hold on to.
    const on = (x: number) => analyseBuild(build('b', [piece('r', 'round-4x4', [0, 0, 0]), piece('x', 'block-1x1', [x, 0, 2])]), lib()).loose;
    expect([on(0), on(1)]).toEqual([['x'], []]);
  });

  it('of arches: the opening is free, and the lintel has sockets', () => {
    const arch = one([3, 1, 4], { kind: 'arch' });
    expect(sorted(occupiedCells(arch))).toEqual(
      sorted([[0, 0, 0], [0, 0, 1], [0, 0, 2], [0, 0, 3], [1, 0, 3], [2, 0, 0], [2, 0, 1], [2, 0, 2], [2, 0, 3]]),
    );
    expect(sorted(arch.studs)).toEqual(all(3, 1, 3));
    expect(sorted(arch.sockets)).toEqual(['0,0,0', '1,0,3', '2,0,0']);

    // High ones have a lintel of two layers.
    const high = one([4, 1, 6], { kind: 'arch' });
    expect(sorted(high.sockets)).toEqual(['0,0,0', '1,0,4', '2,0,4', '3,0,0']);

    // Turned, one looks through along x.
    const across = compileBrick(brick([1, 3, 4], [{ kind: 'arch', turn: 1, size: [2, 6, 4] }]));
    expect(occupiedCells(across).filter(([, y]) => y === 1)).toEqual([[0, 1, 3]]);

    // With pillars half a cell thick, no cell is free and none has a whole socket.
    const narrow = one([2, 1, 4], { kind: 'arch' });
    expect(narrow.cells.every((c) => c === 1)).toBe(true);
    expect(narrow.sockets).toEqual([]);
  });

  it('of bricks with several parts', () => {
    // A 2x2 plate with a 1x1 post on its front left cell.
    const post = compileBrick(brick([2, 2, 3], [{ size: [4, 4, 1] }, { pos: [0, 0, 1], size: [2, 2, 2] }]));
    expect(sorted(post.studs)).toEqual(['0,0,2', '0,1,0', '1,0,0', '1,1,0']);
    expect(sorted(post.sockets)).toEqual(all(2, 2, 0));
    expect(occupiedCells(post)).toHaveLength(6);

    // Four quarters make a stud and a socket, three do not. A part may do without studs.
    const quarters: Vec3[] = [[0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0]];
    const some = (n: number, more: Partial<Part> = {}) =>
      compileBrick(brick([1, 1, 1], quarters.slice(0, n).map((pos, i) => ({ pos, size: [1, 1, 1], ...(i ? {} : more) }))));
    expect([some(4).studs.length, some(4).sockets.length]).toEqual([1, 1]);
    expect([some(3).studs.length, some(3).sockets.length]).toEqual([0, 0]);
    expect(occupiedCells(some(1))).toHaveLength(1);
    expect([some(4, { studs: false }).studs.length, some(4, { studs: false }).sockets.length]).toEqual([0, 1]);

    // A part that floats in the brick has a socket of its own.
    const floating = compileBrick(brick([1, 1, 4], [{ size: [2, 2, 1] }, { pos: [0, 0, 2], size: [2, 2, 2] }]));
    expect(floating.studs).toEqual([[0, 0, 0], [0, 0, 3]]);
    expect(floating.sockets).toEqual([[0, 0, 0], [0, 0, 2]]);
  });
});

describe('grid', () => {
  const put = (path: string, id: string, pos: Vec3, rot: Turn = 0): Placed => ({ path, brick: basic(id), pos, rot });

  it('finds overlaps, also at negative and distant positions', () => {
    const grid = new Grid([put('a', 'block-2x4', [-3, -2, 0])]);
    // Covers x -3 to -2 and y -2 to 1; turned it would cover x -3 to 0 and y -2 to -1.
    expect(grid.at(-2, 1, 1)).toBe('a');
    expect(grid.at(-1, 1, 1)).toBeUndefined();
    expect(grid.collisions(put('b', 'block-1x1', [-2, 1, 1]))).toEqual([{ a: 'a', b: 'b', cell: [-2, 1, 1] }]);
    expect(grid.collisions(put('b', 'block-1x1', [-2, 1, 2]))).toEqual([]);
    expect(grid.collisions(put('b', 'block-1x1', [-2, 1, 1]), new Set(['a']))).toEqual([]);
    expect(new Grid([put('a', 'block-2x4', [-3, -2, 0], 1)]).at(0, -1, 0)).toBe('a');
    const far = new Grid([put('a', 'block-1x1', [900, -900, 200])]);
    expect(far.at(900, -900, 201)).toBe('a');
    expect(far.at(-900, 900, 201)).toBeUndefined();
  });

  it('lets things pass through an arch and stand under it', () => {
    const grid = new Grid([put('arch', 'arch-3x1', [0, 0, 0])]);
    expect(grid.collisions(put('b', 'block-1x1', [1, 0, 0]))).toEqual([]);
    expect(grid.collisions(put('b', 'block-1x1', [1, 0, 2]))).toHaveLength(1);
  });

  it('gives shared cells back when the first of two overlapping bricks goes', () => {
    const grid = new Grid([put('a', 'block-2x2', [0, 0, 0])]);
    expect(grid.add(put('b', 'block-2x2', [1, 0, 0]))).toEqual([{ a: 'a', b: 'b', cell: [1, 0, 0] }]);
    expect(grid.at(1, 0, 0)).toBe('a');
    expect(grid.remove('a')).toBe(true);
    expect(grid.at(0, 0, 0)).toBeUndefined();
    expect(grid.at(1, 0, 0)).toBe('b');
    expect(grid.bounds()).toEqual({ min: [1, 0, 0], max: [3, 2, 2] });
    expect(grid.remove('a')).toBe(false);
  });

  it('tells what is held and what is loose', () => {
    const loose = (...items: Placed[]) => new Grid(items).loose();
    const base = put('base', 'block-1x1', [0, 0, 0]);
    expect(loose(base, put('top', 'block-1x1', [0, 0, 2]))).toEqual([]);
    expect(loose(base, put('high', 'block-1x1', [0, 0, 3]), put('higher', 'block-1x1', [0, 0, 5]))).toEqual(['high', 'higher']);
    // Side by side is no connection.
    expect(loose(base, put('beside', 'block-1x1', [1, 0, 1]))).toEqual(['beside']);
    // A plate on two blocks, and a block that hangs from its other end.
    expect(
      loose(put('b1', 'block-1x1', [0, 0, 0]), put('b2', 'block-1x1', [0, 0, 2]), put('plate', 'plate-1x4', [0, 0, 4]), put('hanging', 'block-1x1', [0, 3, 2])),
    ).toEqual([]);
    // Nothing holds on a tile, on the falling side of a slope or on a cone.
    expect(loose(put('tile', 'tile-1x1', [0, 0, 0]), put('x', 'block-1x1', [0, 0, 1]))).toEqual(['x']);
    expect(loose(put('slope', 'slope-1x2', [0, 0, 0]), put('front', 'block-1x1', [0, 0, 2]), put('back', 'block-1x1', [0, 1, 2]))).toEqual(['front']);
    expect(loose(put('cone', 'cone-1x1', [0, 0, 0]), put('x', 'block-1x1', [0, 0, 2]))).toEqual(['x']);
    // Under the lintel of an arch there is a socket: here it carries the arch.
    expect(loose(put('b1', 'block-1x1', [1, 0, 0]), put('p', 'plate-1x1', [1, 0, 2]), put('arch', 'arch-3x1', [0, 0, 0]))).toEqual([]);
  });

  it('knows which studs are covered', () => {
    const covered = (...items: Placed[]) => [...new Grid(items).coveredStuds()].sort();
    const two = put('two', 'block-1x2', [0, 0, 0]);
    expect(covered(two)).toEqual([]);
    expect(covered(two, put('a', 'plate-1x1', [0, 0, 2]))).toEqual([]);
    expect(covered(two, put('a', 'plate-1x1', [0, 0, 2]), put('b', 'cone-1x1', [0, 1, 2]))).toEqual(['two']);
    // One can look under the front of an upside-down slope.
    expect(covered(two, put('a', 'slope-down-1x2', [0, 0, 2]))).toEqual([]);
    // Two overlapping plates over one stud do not cover two studs.
    expect(covered(two, put('a', 'plate-1x1', [0, 0, 2]), put('b', 'plate-1x1', [0, 0, 2]))).toEqual([]);
  });

  it('drops bricks onto what is below', () => {
    const grid = new Grid([put('low', 'block-2x2', [0, 0, 0]), put('roof', 'plate-1x1', [5, 0, 6])]);
    expect(dropLayer(grid, [put('x', 'block-1x1', [1, 1, 0])])).toBe(2);
    expect(dropLayer(grid, [put('x', 'block-1x1', [2, 2, 0])])).toBe(0);
    // It comes from above, so it does not end up under the roof.
    expect(dropLayer(grid, [put('x', 'block-1x1', [5, 0, 0])])).toBe(7);
    expect(dropLayer(grid, [put('x', 'block-1x1', [5, 0, 0])], new Set(['roof']))).toBe(0);
    // As a group: the plate meets the low block first, while the block below it is still in the air.
    expect(dropLayer(grid, [put('x', 'block-1x1', [2, 0, 0]), put('y', 'plate-1x2', [1, 0, 1])])).toBe(1);
    expect(dropLayer(new Grid(), [put('x', 'block-1x1', [0, 0, 0])])).toBe(0);
  });

  it('converts to the scene and back', () => {
    expect(toScene([1, 2, 3])).toEqual([1, 3 * LAYER_HEIGHT, -2]);
    fromScene([1, 3 * LAYER_HEIGHT, -2]).forEach((v, a) => expect(v).toBeCloseTo([1, 2, 3][a], 9));
    // 20 LDraw units for a cell and 8 for a layer: a brick of three layers is 24 high.
    expect(LAYER_HEIGHT * 20).toBe(8);
  });
});

describe('raycast', () => {
  const grid = new Grid([
    { path: 'a', brick: basic('block-2x2'), pos: [0, 0, 0], rot: 0 },
    { path: 'arch', brick: basic('arch-3x1'), pos: [-1, 5, 0], rot: 0 },
  ]);

  it('hits the nearest face', () => {
    expect(raycast(grid, [0.5, 0.5, 10], [0, 0, -1])).toEqual({ path: 'a', cell: [0, 0, 1], face: [0, 0, 1], distance: 8 });
    expect(raycast(grid, [1.5, -5, 0.5], [0, 1, 0])).toEqual({ path: 'a', cell: [1, 0, 0], face: [0, -1, 0], distance: 5 });
    expect(raycast(grid, [9, 1.5, 1.5], [-2, 0, 0])).toEqual({ path: 'a', cell: [1, 1, 1], face: [1, 0, 0], distance: 3.5 });
    expect(raycast(grid, [0.5, 0.5, -3], [0, 0, 1])).toEqual({ path: 'a', cell: [0, 0, 0], face: [0, 0, -1], distance: 3 });
    // At x = 0 the first ray is 1.5 high, the second still above the block.
    expect(raycast(grid, [-1, 0.5, 2.5], [1, 0, -1])).toEqual({ path: 'a', cell: [0, 0, 1], face: [-1, 0, 0], distance: 1 });
    expect(raycast(grid, [-1, 0.5, 3.5], [1, 0, -1])).toEqual({ path: 'a', cell: [0, 0, 1], face: [0, 0, 1], distance: 1.5 });
  });

  it('looks through an arch', () => {
    expect(raycast(grid, [0.5, 9, 1.5], [0, -1, 0])).toMatchObject({ path: 'a', cell: [0, 1, 1], face: [0, 1, 0] });
    expect(raycast(grid, [0.5, 9, 3.5], [0, -1, 0])).toMatchObject({ path: 'arch', cell: [0, 5, 3], face: [0, 1, 0] });
  });

  it('falls back to the ground, seen from above', () => {
    expect(raycast(grid, [3.5, 1.5, 4], [1, 0, -2])).toEqual({ path: null, cell: [5, 1, 0], face: [0, 0, 1], distance: 2 });
    expect(raycast(new Grid(), [-0.5, 0.5, 1], [0, 0, -1])).toMatchObject({ path: null, cell: [-1, 0, 0] });
    expect(raycast(grid, [30, 30, -1], [0, 0, -1])).toBeNull();
    expect(raycast(grid, [30, 30, 1], [0, 0, 1])).toBeNull();
  });

  it('agrees with small steps along the ray', () => {
    let seed = 7;
    const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    let hits = 0;
    for (let n = 0; n < 200; n++) {
      const origin: Vec3 = [random() * 16 - 8, random() * 16 - 8, 6 + random() * 4];
      const target: Vec3 = [random() * 4 - 1, random() * 7, random() * 4];
      const dir = origin.map((o, a) => target[a] - o) as Vec3;
      let expected: string | undefined;
      for (let t = 0; t < 3 && !expected; t += 0.0005) {
        const p = origin.map((o, a) => Math.floor(o + dir[a] * t)) as Vec3;
        if (p[2] < 0) break;
        expected = grid.at(...p);
      }
      if (expected) hits++;
      expect(raycast(grid, origin, dir)?.path ?? undefined).toBe(expected);
    }
    expect(hits).toBeGreaterThan(50);
  });
});

describe('nested builds', () => {
  // A 2x4 plate; on it a 1x2 plate at the front right, and an L-shaped mark above everything.
  const child = build('child', [
    piece('p', 'plate-2x4', [0, 0, 0]),
    piece('q', 'plate-1x2', [1, 0, 1], 0, { color: '#00ff00', glow: 0.5, effect: 'pulse' }),
    piece('r', 'plate-1x2', [0, 0, 2], 1),
  ]);

  it('turns a child as a whole', () => {
    const at = (rot: Turn) => {
      const flat = resolveBuild(build('root', [piece('c', '@child', [5, 5, 0], rot)]), lib([child]));
      return { size: flat.size, pieces: flat.pieces.map((p) => [p.path, p.pos, p.rot]) };
    };
    // Worked out by hand from the table: q covers the cells (1, 0) and (1, 1), r covers (0, 0) and (1, 0).
    expect(at(0)).toEqual({ size: [2, 4, 3], pieces: [['c/p', [5, 5, 0], 0], ['c/q', [6, 5, 1], 0], ['c/r', [5, 5, 2], 1]] });
    expect(at(1)).toEqual({ size: [4, 2, 3], pieces: [['c/p', [5, 5, 0], 1], ['c/q', [7, 6, 1], 1], ['c/r', [8, 5, 2], 2]] });
    expect(at(2)).toEqual({ size: [2, 4, 3], pieces: [['c/p', [5, 5, 0], 2], ['c/q', [5, 7, 1], 2], ['c/r', [5, 8, 2], 3]] });
    expect(at(3)).toEqual({ size: [4, 2, 3], pieces: [['c/p', [5, 5, 0], 3], ['c/q', [5, 5, 1], 3], ['c/r', [5, 5, 2], 0]] });
  });

  it('turns within turns: two quarter turns are a half turn', () => {
    const middle = build('middle', [piece('c', '@child', [0, 0, 0], 1)]);
    const twice = build('twice', [piece('m', '@middle', [3, 3, 1], 1)]);
    const half = build('half', [piece('m', '@child', [3, 3, 1], 2)]);
    const l = lib([child, middle]);
    expect(Object.values(world(twice, l))).toEqual(Object.values(world(half, l)));
    expect(resolveBuild(twice, l).pieces[1]).toMatchObject({ path: 'm/c/q', rot: 2 });
  });

  it('puts the look of a child piece over the whole child', () => {
    const root = build('root', [piece('c', '@child', [0, 0, 0], 0, { glow: 0.2, effect: 'blink', glowColor: '#0000ff' }), piece('b', 'block-1x1', [4, 0, 0])]);
    const [p, q, , b] = resolveBuild(root, lib([child])).pieces;
    expect(p).toMatchObject({ glow: 0.2, effect: 'blink', glowColor: '#0000ff', color: BUILTIN.brick('plate-2x4')!.color });
    expect(q).toMatchObject({ glow: 0.5, effect: 'blink', color: '#00ff00' });
    expect(b).toMatchObject({ glow: 0, effect: 'steady' });
    expect(b.glowColor).toBeUndefined();
  });

  it('marks pieces whose studs nobody sees', () => {
    const root = build('root', [piece('a', 'block-1x1', [0, 0, 0]), piece('b', 'block-1x1', [0, 0, 2]), piece('t', 'tile-1x1', [3, 0, 0])]);
    expect(resolveBuild(root, lib()).pieces.map((p) => p.studsHidden)).toEqual([true, false, false]);
  });

  it('reports size and lowest corner of a build that lies anywhere', () => {
    const b = build('b', [piece('a', 'block-1x1', [-3, 2, 1]), piece('b', 'block-1x2', [0, 0, 0], 1)]);
    expect(resolveBuild(b, lib())).toMatchObject({ origin: [-3, 0, 0], size: [5, 3, 3] });
    expect(moveToOrigin(b, lib()).pieces.map((p) => p.pos)).toEqual([[0, 2, 1], [3, 0, 0]]);
    expect(resolveBuild(build('empty', []), lib())).toEqual({ pieces: [], origin: [0, 0, 0], size: [0, 0, 0], warnings: [] });
  });

  it('shows a marker for missing items instead of failing', () => {
    const b = build('b', [piece('a', 'gone', [0, 0, 0], 0, { color: '#00ff00' }), piece('c', '@lost', [3, 0, 0])]);
    const { pieces, warnings } = resolveBuild(b, lib());
    expect(pieces).toMatchObject([
      { path: 'a', brickId: MISSING_BRICK.id, color: MISSING_BRICK.color, pos: [0, 0, 0] },
      { path: 'c', brickId: MISSING_BRICK.id, color: MISSING_BRICK.color, pos: [3, 0, 0] },
    ]);
    expect(warnings).toEqual(['The brick "gone" (a) does not exist', 'The build "lost" (c) does not exist']);
    const outer = build('outer', [piece('x', '@b', [0, 0, 0])]);
    expect(resolveBuild(outer, lib([b])).warnings[0]).toBe('The brick "gone" (a) in "b" does not exist');
  });

  it('survives cycles', () => {
    const a = build('a', [piece('p', 'block-1x1', [0, 0, 0]), piece('b', '@b', [1, 0, 0])]);
    const b = build('b', [piece('a', '@a', [0, 0, 0])]);
    const l = lib([a, b]);
    expect(resolveBuild(a, l).pieces.map((p) => p.path)).toEqual(['p', 'b/a']);
    expect(resolveBuild(a, l).warnings.join()).toContain('cannot contain itself');
    expect([...dependencies('a', l)].sort()).toEqual(['a', 'b']);
  });

  it('knows what contains what', () => {
    // A brick of its own, as built-in builds use the built-in ones.
    const own = build('child', [piece('e', 'ell', [0, 0, 0])]);
    const l = lib(
      [own, build('middle', [piece('c', '@child', [0, 0, 0])]), build('top', [piece('m', '@middle', [0, 0, 0])])],
      [L],
      [story([scene({ actors: [{ id: 'x', build: 'child', at: [0, 0, 0] }, { id: 'y', brick: 'ell', at: [0, 0, 0] }] })])],
    );
    expect([...dependencies('top', l)]).toEqual(['middle', 'child']);
    expect(dependencies('child', l).size).toBe(0);
    expect(usersOf('build', 'child', l)).toEqual({ builds: ['middle'], stories: ['story'] });
    expect(usersOf('brick', 'ell', l)).toEqual({ builds: ['child'], stories: ['story'] });
    expect(usersOf('build', 'top', l)).toEqual({ builds: [], stories: [] });
    expect(wouldCycle('top', 'child', l)).toBe(true);
    expect(wouldCycle('child', 'child', l)).toBe(true);
    expect(wouldCycle('child', 'top', l)).toBe(false);
  });

  it('does not let a saved item hide a built-in one', () => {
    const fake = brick([1, 1, 1], [{ size: [2, 2, 1] }], { id: 'block-2x4' });
    expect(lib([], [fake]).brick('block-2x4')!.size).toEqual([2, 4, 2]);
  });
});

describe('saving over a build that others use', () => {
  const before = build('part', [piece('a', 'block-2x4', [0, 0, 0]), piece('b', 'block-1x1', [0, 0, 2])]);
  // It grows by one cell to the left and to the back.
  const after = build('part', [
    ...before.pieces,
    piece('c', 'block-1x1', [-1, 0, 0]),
    piece('d', 'plate-1x2', [2, 3, 0]),
  ]);
  const corner = piece('z', 'plate-1x1', [0, 0, 0]);
  const pick = (cells: Record<string, string[]>, ends: string[]) =>
    Object.fromEntries(Object.entries(cells).filter(([path]) => ends.some((e) => path.endsWith(e))));

  it.each([
    [0, [9, 10, 0]],
    [1, [9, 9, 0]],
    [2, [9, 9, 0]],
    [3, [10, 9, 0]],
  ] as [Turn, Vec3][])('keeps unchanged pieces in place at turn %i', (rot, pos) => {
    const parent = build('parent', [corner, piece('t', '@part', [10, 10, 0], rot)]);
    const l = lib([before, parent]);
    const plan = planSave({ build: after }, l);
    expect(plan.problems).toEqual([]);
    expect(plan.item.pieces.map((p) => p.pos)).toEqual([[1, 0, 0], [1, 0, 2], [0, 0, 0], [3, 3, 0]]);
    expect(plan.parents.map((p) => p.id)).toEqual(['parent']);
    expect(plan.parents[0].pieces[1].pos).toEqual(pos);
    const unchanged = ['z', '/a', '/b'];
    expect(pick(world(plan.parents[0], lib([plan.item])), unchanged)).toEqual(pick(world(parent, l), unchanged));
  });

  it('carries the correction on to the parents of parents, open builds and their history', () => {
    // The parent has no other piece at its corner, so its own lowest corner moves as well.
    const parent = build('parent', [piece('t', '@part', [0, 0, 0], 1), piece('u', '@part', [6, 7, 0], 2)]);
    for (const rot of TURNS) {
      const top = build('top', [corner, piece('p', '@parent', [20, 20, 3], rot)]);
      const open = build('open', [piece('p', '@parent', [-9, 0, 0], rot), piece('t', '@part', [30, 0, 0], 3)]);
      const l = lib([top, parent, before]);
      const plan = planSave({ build: after }, l, { open: [{ build: open }] });
      expect(plan.problems).toEqual([]);
      expect(plan.parents.map((p) => p.id)).toEqual(['parent', 'top']);
      const now = lib([plan.item, ...plan.parents]);
      const unchanged = ['z', '/a', '/b'];
      expect(moveToOrigin(plan.parents[0], now)).toBe(plan.parents[0]);
      expect(pick(world(plan.parents[1], now), unchanged)).toEqual(pick(world(top, l), unchanged));
      expect(pick(world(plan.open[0].build, now), unchanged)).toEqual(pick(world(open, l), unchanged));
      expect(plan.open[0]).toEqual({ build: keepInPlace(open, plan.changes) });
    }
  });

  it('does not move parents again when the same working copy is saved twice', () => {
    const parent = build('parent', [corner, piece('t', '@part', [10, 10, 0], 1)]);
    const first = planSave({ build: after }, lib([before, parent]));
    const l = lib([first.item, first.parents[0]]);
    const again = planSave({ build: after }, l, { frame: resolveBuild(after, l).origin });
    expect(again.changes).toEqual([]);
    expect(again.parents).toEqual([]);
    expect(again.item).toEqual(first.item);
    // Undone to the state before, and saved: everything goes back.
    const back = planSave({ build: before }, l, { frame: [-1, 0, 0] });
    expect(back.parents[0].pieces[1].pos).toEqual([10, 10, 0]);
  });

  // What the server does: the working copy and all of its history are corrected after each save.
  type Snapshot = { build: BuildDef; frame?: Vec3 };
  const save = (l: ReturnType<typeof lib>, copy: Snapshot, others: Snapshot[]) => {
    const plan = planSave({ build: copy.build }, l, { frame: copy.frame });
    expect(plan.problems).toEqual([]);
    const stored = new Map([...l.builds()].map((b) => [b.id, b]));
    for (const b of [plan.item, ...plan.parents]) stored.set(b.id, b);
    return {
      l: lib([...stored.values()].filter((b) => !BUILTIN.build(b.id))),
      copy: { build: copy.build, frame: plan.frame },
      others: others.map((s): Snapshot => ({ build: keepInPlace(s.build, plan.changes), frame: moveFrame(s.build.id, s.frame, plan.changes) })),
      plan,
    };
  };

  it('keeps the frame of each snapshot apart: open A, save, open B, undo, save', () => {
    const parent = build('parent', [corner, piece('t', '@part', [10, 10, 0], 1)]);
    const other = build('other', [piece('a', 'block-1x1', [0, 0, 0])]);
    const start = lib([before, parent, other]);
    // A grows to the left and is saved: its copy stays, so that its frame is no longer 0.
    const first = save(start, { build: after, frame: [0, 0, 0] }, []);
    expect(first.copy.frame).toEqual([-1, 0, 0]);
    // B is opened, grows as well and is saved. A lies in the history meanwhile.
    const b: Snapshot = { build: build('other', [...other.pieces, piece('b', 'block-1x1', [0, -4, 0])]), frame: [0, 0, 0] };
    const second = save(first.l, b, [first.copy]);
    expect(second.copy.frame).toEqual([0, -4, 0]);
    expect(second.others[0]).toEqual(first.copy);
    // Undo leads back to A. Saved again without a change it moves nothing.
    const third = save(second.l, second.others[0], [second.copy]);
    expect(third.plan.changes).toEqual([]);
    expect(third.plan.parents).toEqual([]);
    expect(world(third.l.build('parent')!, third.l)['t/a']).toEqual(world(parent, start)['t/a']);
    // The frame of B would have moved it.
    expect(planSave({ build: first.copy.build }, second.l, { frame: second.copy.frame }).parents).toHaveLength(1);
  });

  it('moves the frames of a parent and its history when a child moves its corner', () => {
    // Nothing else is at the corner of the parent, so that it is moved to the origin again.
    const parent = build('parent', [piece('t', '@part', [0, 0, 0]), piece('u', 'block-1x1', [5, 5, 0])]);
    for (const rot of TURNS) {
      const top = build('top', [corner, piece('p', '@parent', [20, 20, 0], rot)]);
      const start = lib([before, parent, top]);
      const older: Snapshot = { build: parent, frame: [0, 0, 0] };
      // A later state that was moved as a whole and got a piece more; it was never saved.
      const shifted = parent.pieces.map((p) => ({ ...p, pos: [p.pos[0] + 3, p.pos[1] - 2, p.pos[2]] as Vec3 }));
      const newer: Snapshot = { build: build('parent', [...shifted, piece('n', 'block-1x1', [3, 9, 0])]), frame: [3, -2, 0] };
      const child = save(start, { build: after, frame: [0, 0, 0] }, [older, newer]);
      expect(child.plan.changes.map((c) => [c.build, c.origin])).toContainEqual(['parent', [-1, 0, 0]]);
      expect(child.others.map((s) => s.frame)).toEqual([[-1, 0, 0], [2, -2, 0]]);
      const [was] = [world(top, start)];
      for (const snapshot of child.others) {
        const { l } = save(child.l, snapshot, []);
        const now = world(l.build('top')!, l);
        for (const path of ['z', 'p/t/a', 'p/t/b', 'p/u']) expect(now[path]).toEqual(was[path]);
      }
      // planSave() does the same for the open copies.
      expect(planSave({ build: after }, start, { open: [older, newer] }).open).toEqual(child.others);
    }
    expect(moveFrame('parent', undefined, [{ build: 'parent', before: [1, 1, 1], after: [2, 1, 1], origin: [-1, 0, 0] }])).toBeUndefined();
    expect(moveFrame('top', [1, 2, 3], [{ build: 'parent', before: [1, 1, 1], after: [2, 1, 1], origin: [-1, 0, 0] }])).toEqual([1, 2, 3]);
  });

  it('checks builds that have waited for a missing one', () => {
    const waiting = build('waiting', [piece('a', '@part', [0, 0, 0]), piece('b', 'block-1x1', [1, 0, 0])]);
    const around = build('around', [piece('w', '@waiting', [0, 0, 0]), piece('c', 'block-1x1', [0, 3, 0])]);
    const wide = build('part', [piece('x', 'block-2x4', [0, 0, 0], 1)]);
    const { problems } = planSave({ build: wide }, lib([waiting, around]));
    expect(problems[0]).toMatch(/^In "waiting" these pieces would overlap: a\/x and b/);
    const slim = build('part', [piece('x', 'block-1x2', [0, 0, 0])]);
    expect(planSave({ build: slim }, lib([waiting, around])).problems).toEqual([]);
    // It can also get in the way further up.
    const long = build('part', [piece('x', 'block-1x4', [0, 0, 0])]);
    expect(planSave({ build: long }, lib([waiting, around])).problems[0]).toMatch(/^In "around"/);
  });

  it('refuses to break a parent and names the pieces', () => {
    const parent = build('parent', [piece('t', '@part', [1, 0, 0]), piece('wall', 'block-1x1', [0, 0, 0])], { name: 'Castle' });
    const plan = planSave({ build: after }, lib([before, parent]));
    expect(plan.problems[0]).toMatch(/"Castle".*t\/c and wall at \(0, 0, 0\)|"Castle".*wall and t\/c at \(0, 0, 0\)/);
    expect(plan.problems.at(-1)).toContain('new name');
    // An open build counts as well.
    expect(planSave({ build: after }, lib([before]), { open: [{ build: parent }] }).problems[0]).toContain('the open build "Castle"');
  });

  it('only warns about pieces that lose their hold', () => {
    const parent = build('parent', [piece('t', '@part', [0, 0, 0]), piece('top', 'block-1x1', [0, 0, 4])]);
    const plan = planSave({ build: build('part', [before.pieces[0]]) }, lib([before, parent]));
    expect(plan.problems).toEqual([]);
    expect(plan.warnings).toEqual(['"parent" now has 1 loose piece not connected to the ground: top']);
    // The parent need not be saved again: nothing in it has moved.
    expect(plan.parents).toEqual([]);
  });

  it('refuses cycles', () => {
    const parent = build('parent', [piece('t', '@part', [0, 0, 0])]);
    const plan = planSave({ build: build('part', [piece('x', '@parent', [0, 0, 0])]) }, lib([before, parent]));
    expect(plan.problems).toHaveLength(1);
    expect(plan.problems[0]).toContain('cannot contain');
  });

  it('checks the builds that use a changed brick, and corrects those around them', () => {
    const small = brick([1, 1, 1], [{ size: [2, 2, 1] }], { id: 'mine' });
    const wide = brick([2, 1, 1], [{ size: [4, 2, 1] }], { id: 'mine' });
    const inner = build('inner', [piece('base', 'plate-1x2', [0, 0, 0]), piece('m', 'mine', [0, 0, 1])]);
    const outer = build('outer', [corner, piece('i', '@inner', [5, 5, 0], 2)]);
    const l = lib([outer, inner], [small]);
    const plan = planSave({ brick: wide }, l);
    expect(plan.problems).toEqual([]);
    // The box of `inner` is now two cells wide. At a half turn it grows to the left.
    expect(plan.parents.map((p) => [p.id, p.pieces[1].pos])).toEqual([['outer', [4, 5, 0]]]);
    expect(world(plan.parents[0], lib([inner], [wide]))['i/base']).toEqual(world(outer, l)['i/base']);

    const tight = build('tight', [piece('m', 'mine', [0, 0, 0]), piece('n', 'plate-1x1', [1, 0, 0])]);
    expect(planSave({ brick: wide }, lib([tight], [small])).problems[0]).toContain('m and n at (1, 0, 0)');
  });
});

describe('checks', () => {
  it('of ids', () => {
    for (const ok of ['a', 'p3', 'Left-wing_2']) expect(isId(ok)).toBe(true);
    for (const bad of ['', '-a', 'a/b', 'a b', 'x'.repeat(65), 3]) expect(isId(bad)).toBe(false);
  });

  it('of bricks', () => {
    const problems = (def: BrickDef) => validateBrick(def).join('\n');
    const part = (p: Partial<Part>) => problems(brick([2, 2, 2], [{ size: [2, 2, 2], ...p }]));
    expect(part({})).toBe('');
    expect(part({ pos: [2, 2, 0] })).toBe('');
    expect(part({ pos: [3, 0, 0] })).toContain('sticks out');
    expect(part({ pos: [0, 0, 1] })).toContain('sticks out');
    expect(part({ pos: [-1, 0, 0] })).toContain('whole numbers');
    expect(part({ size: [1.5, 1, 1] })).toContain('whole numbers');
    expect(part({ kind: 'blob' as never })).toContain('kind must be');
    expect(part({ kind: 'box', tip: 'side' })).toContain('tip');
    expect(part({ kind: 'slope', tip: 'side' })).toContain('tip');
    expect(part({ kind: 'cone', tip: 'side', turn: 3 })).toBe('');
    expect(part({ turn: 4 as never })).toContain('turn');
    expect(part({ glow: 1.1 })).toContain('glow');
    expect(part({ color: 'reddish' })).toContain('color');
    expect(problems(brick([9, 1, 1], [{ size: [1, 1, 1] }]))).toContain('8 x 8 x 24');
    expect(problems(brick([1, 1, 1], []))).toContain('at least one part');
    expect(validateBrick(brick([1, 1, 1], []), true)).toEqual([]);
    expect(problems(brick([1, 1, 1], Array.from({ length: 33 }, () => ({ size: [1, 1, 1] as Vec3 }))))).toContain('at most 32');
    expect(problems(brick([1, 1, 1], [{ size: [1, 1, 1], id: 'a' }, { size: [1, 1, 1], id: 'a' }]))).toContain('More than one part');
    expect(problems(brick([1, 1, 1], [{ size: [1, 1, 1] }], { name: ' ' }))).toContain('name');
    expect(normalizeBrick(brick([1, 1, 1], [{ size: [1, 1, 1], color: '#FFB400' }], { color: 'Red' }))).toMatchObject({
      color: 4,
      parts: [{ color: DIRECT + 0xffb400 }],
    });
    for (const color of [16, 24]) {
      expect(part({ color })).toContain('stands for the colour of a whole part');
      expect(problems(brick([1, 1, 1], [{ size: [1, 1, 1] }], { accent: color }))).toContain('Invalid accent');
    }
  });

  it('of builds', () => {
    const l = lib([build('child', [piece('a', 'block-1x1', [0, 0, 0])])]);
    const check = (pieces: Piece[], more: Partial<BuildDef> = {}) => checkBuild(build('b', pieces, more), l).problems.join('\n');
    const block = piece('a', 'block-1x1', [0, 0, 0]);
    expect(check([block])).toBe('');
    expect(check([])).toContain('at least one piece');
    expect(checkBuild(build('b', []), l, true).problems).toEqual([]);
    expect(check([{ ...block, build: 'child' }])).toContain('either brick or build');
    expect(check([piece('a', 'gone', [0, 0, 0])])).toBe('a: there is no brick "gone"');
    expect(check([piece('a', '@child', [0, 0, 0], 0, { color: '#ff0000' })])).toContain('keeps its own colours');
    expect(check([piece('a', '@child', [0, 0, 0], 0, { glow: 1, effect: 'pulse', glowColor: 'red' })])).toBe('');
    expect(check([piece('a', 'block-1x1', [0, 0, -1])])).toContain('z 0 or more');
    expect(check([piece('a', 'block-1x1', [0.5, 0, 0])])).toContain('whole numbers');
    expect(check([block, block])).toContain('More than one piece');
    expect(check([block, piece('b', 'block-1x2', [0, 0, 1])])).toBe('Pieces overlap: a and b at (0, 0, 1)');
    expect(check([block, piece('b', 'block-1x1', [128, 0, 0])])).toContain('129 x 1 x 2');
    expect(check([block, piece('b', 'block-1x1', [127, 0, 0])])).toBe('');
    expect(checkBuild(build('b', [block, piece('b', 'block-1x1', [0, 0, 5])]), l)).toMatchObject({
      problems: [],
      warnings: ['1 loose piece not connected to the ground: b'],
    });
    expect(normalizeBuild(build('b', [{ ...block, color: '#ffb400', accent: 'gold', glowColor: 'gold' }])).pieces[0]).toEqual({ ...block, color: DIRECT + 0xffb400, accent: 191, glowColor: DIRECT + 0xffb400 });
    expect(check([{ ...block, color: 16 }])).toContain('invalid color');
  });

  it('of steps: each piece in exactly one', () => {
    const pieces = [piece('a', 'block-1x1', [0, 0, 0]), piece('b', 'block-1x1', [1, 0, 0])];
    const check = (...steps: string[][]) =>
      checkBuild(build('b', pieces, { steps: steps.map((ids) => ({ pieces: ids })) }), lib()).problems;
    expect(check(['a'], ['b'])).toEqual([]);
    expect(check(['a'])).toEqual(['In no step: b']);
    expect(check(['a', 'b'], ['a'])).toEqual(['Step 2: a is in the steps more than once']);
    expect(check(['a', 'b', 'c'], [])).toEqual(['Step 1: there is no piece "c"', 'Step 2 has no pieces']);
  });

  it('of nesting depth and the number of resolved pieces', async () => {
    // Level 1 has only a brick, level n contains level n - 1.
    const chain = (n: number) =>
      Array.from({ length: n }, (_, i) =>
        build(`level${i + 1}`, [i ? piece('p', `@level${i}`, [0, 0, 0]) : piece('p', 'block-1x1', [0, 0, 0])]),
      );
    expect(checkBuild(chain(6)[5], lib(chain(5))).problems).toEqual([]);
    expect(checkBuild(chain(7)[6], lib(chain(6))).problems.join()).toContain('7 levels deep');

    const tile = (n: number) =>
      build('floor', Array.from({ length: n }, (_, i) => piece(`p${i}`, 'plate-1x1', [i % 40, Math.floor(i / 40), 0])));
    const stack = build('stack', [0, 1, 2].map((z) => piece(`s${z}`, '@floor', [0, 0, z])));
    const more = build('more', [...stack.pieces, piece('x', 'plate-1x1', [0, 0, 3])]);
    expect(checkBuild(more, lib([tile(2000)])).problems).toEqual([]);
    await withLimits({ resolvedPieces: 6000 }, () => {
      expect(countPieces(stack, lib([tile(2000)]))).toBe(6000);
      expect(checkBuild(stack, lib([tile(2000)])).problems).toEqual([]);
      expect(checkBuild(more, lib([tile(2000)])).problems.join()).toContain('More than 6000 bricks');
      expect(analyseBuild(more, lib([tile(2000)])).pieces).toHaveLength(6000);
    });
    // The real limit, only counted.
    const most = Array.from({ length: 5000 }, (_, i) => piece(`s${i}`, '@floor', [(i % 3) * 40, (Math.floor(i / 3) % 2) * 50, Math.floor(i / 6)]));
    expect(countPieces(build('most', most), lib([tile(2000)]))).toBe(LIMITS.resolvedPieces);
    expect(countPieces(build('over', [...most, piece('x', 'plate-1x1', [0, 0, 90])]), lib([tile(2000)]))).toBe(LIMITS.resolvedPieces + 1);
    expect(checkBuild(tile(2001), lib()).problems.join()).toContain('at most 2000 pieces');
  });

  it('of stories', () => {
    const l = lib([build('child', [piece('a', 'block-1x1', [0, 0, 0])])]);
    const actor = { id: 'x', build: 'child', at: [0.5, 0, 0] as Vec3 };
    const check = (s: Partial<Scene>) => validateStory(story([scene({ actors: [actor], ...s })]), l).join('\n');
    expect(check({})).toBe('');
    expect(validateStory(story([]), l)).toEqual(['A story needs at least one scene']);
    expect(validateStory(story([]), l, true)).toEqual([]);
    expect(check({ backdrop: 'disco' as never })).toContain('backdrop');
    expect(check({ lights: 2 })).toContain('lights');
    expect(check({ duration: 121 })).toContain('duration');
    expect(check({ actors: [actor, actor] })).toContain('more than one actor');
    expect(check({ actors: [{ ...actor, build: 'gone' }] })).toContain('there is no build "gone"');
    expect(check({ actors: [{ ...actor, scale: 0 }] })).toContain('scale');
    expect(check({ camera: { ...scene().camera, follow: 'nobody' } })).toContain('"nobody"');
    expect(check({ camera: { ...scene().camera, to: { distance: -1 } } })).toContain('camera');
    expect(check({ actions: [{ actor: 'x', at: 0, do: 'say', text: 'Hello' }, { actor: 'x', at: 1, dur: 2, do: 'move', to: [1, 2, 3] }] })).toBe('');
    expect(check({ actions: [{ actor: 'y', at: 0, do: 'wobble' }] })).toBe('Scene 1: action 1 (wobble): there is no actor "y"');
    expect(check({ actions: [{ actor: 'x', at: -1, do: 'show' }] })).toContain('at and dur');
    expect(check({ actions: [{ actor: 'x', at: 0, do: 'glow', to: 3 }] })).toContain('0 to 1');
    expect(check({ actors: Array.from({ length: 65 }, (_, i) => ({ ...actor, id: `a${i}` })) })).toContain('at most 64');
  });
});

describe('text views', () => {
  it('names colours', () => {
    const letters = Object.entries({
      red: 'r', orange: 'o', gold: 'y', yellow: 'y', lime: 'g', green: 'g', teal: 'c', cyan: 'c', navy: 'b', blue: 'b',
      purple: 'm', magenta: 'm', pink: 'p', brown: 'n', white: 'w', gray: 's', black: 'k',
    });
    expect(letters.map(([name]) => [name, colorLetter(name)])).toEqual(letters);
    const codes = [[0, 'k'], [1, 'b'], [2, 'g'], [4, 'r'], [13, 'p'], [14, 'y'], [15, 'w'], [25, 'o'], [27, 'g'], [70, 'n'], [71, 's'], [72, 's'], [191, 'y'], [322, 'c']] as const;
    expect(codes.map(([code]) => [code, colorLetter(code)])).toEqual(codes);
    // The colours of old models are read as ever, also near the borders.
    expect(['#1b2a35', '#a5ca19', '#f6a9bc', '#ffd23a', '#ff8080', '#30303a'].map(colorLetter)).toEqual(['c', 'y', 'r', 'y', 'r', 's']);
  });

  const model = build('model', [
    piece('a', 'block-1x2', [0, 0, 0], 0, { color: '#ff0000' }),
    piece('b', 'block-1x1', [0, 1, 2], 0, { color: '#0000ff', glow: 1 }),
    piece('c', 'plate-1x1', [2, 0, 4], 0, { color: '#00ff00' }),
  ]);

  it('draws the nearest piece from three sides', () => {
    const lines = renderBuild(model, lib()).split('\n');
    expect(lines.slice(1, 8)).toEqual(['    0', '    012 x', 'z=4 ..g', 'z=3 B..', 'z=2 B..', 'z=1 r..', 'z=0 r..']);
    // From the right, y runs to the right.
    expect(lines.slice(12, 17)).toEqual(['z=4 g.', 'z=3 .B', 'z=2 .B', 'z=1 rr', 'z=0 rr']);
    expect(lines.slice(21, 23)).toEqual(['y=1 B..', 'y=0 r.g']);
    expect(lines.slice(-3)).toEqual([
      '3 bricks, 1 glowing: 1 block-1x1, 1 block-1x2, 1 plate-1x1',
      'Size: 3 x 2 x 5 (cells, cells, layers), x 0 to 2, y 0 to 1, z 0 to 4',
      'Warning: 1 loose piece not connected to the ground: c',
    ]);
  });

  it('draws one view, one layer or some of the pieces', () => {
    const layer = renderBuild(model, lib(), { layer: 1 });
    expect(layer).toContain('y=1 r..\ny=0 r..');
    expect(layer).not.toContain('FRONT');
    expect(() => renderBuild(model, lib(), { layer: 5 })).toThrow('0 to 4');
    const front = renderBuild(model, lib(), { angle: 'front', frame: { shownSpans: [[0, 1]] } });
    expect(front).toContain('z=1 r\nz=0 r\n');
    expect(front).not.toMatch(/SIDE|TOP/);
    expect(renderBuild(build('empty', []), lib())).toBe('There are no pieces.');
  });

  it('turns the colours of a brick with it', () => {
    // Red in front, green at the back.
    const flag = brick([1, 1, 1], [{ size: [2, 1, 1] }, { pos: [0, 1, 0], size: [2, 1, 1], color: '#00ff00', glow: 1 }], { id: 'flag' });
    const front = TURNS.map((rot) => /z=0 (.)/.exec(renderBuild(build('b', [piece('a', 'flag', [0, 0, 0], rot)]), lib([], [flag]), { angle: 'front' }))![1]);
    // Turned by 1 the back goes to the left: half and half, and the first counts.
    expect(front).toEqual(['r', 'G', 'G', 'r']);
  });

  it('draws a brick in half cells', () => {
    const def = brick([2, 1, 2], [{ size: [4, 2, 1] }, { pos: [0, 0, 1], size: [1, 2, 1], color: 'accent' }]);
    const text = renderBrick(def);
    expect(text).toContain('z=1 w...\nz=0 rrrr');
    expect(text).toContain('Studs on top of (cell x, cell y, layer): (1, 0, 0)');
    expect(text).toContain('Sockets under (cell x, cell y, layer): (0, 0, 0) (1, 0, 0)');
  });
});

describe('tables', () => {
  it('list every command and op once', () => {
    expect(COMMAND_NAMES).toHaveLength(28);
    expect([BRICK_OPS.length, BUILD_OPS.length, STORY_OPS.length]).toEqual([5, 14, 11]);
    expect(COMMAND_USES).toHaveLength(28 + 5 + 14 + 11);
    expect(new Set(COMMAND_USES).size).toBe(COMMAND_USES.length);
    expect(COMMAND_USES).toEqual(expect.arrayContaining(['edit_brick:add_part', 'edit_build:layer', 'edit_story:add_scene', 'play']));
    expect([PART_KINDS.length, EFFECTS.length, BACKDROPS.length]).toEqual([8, 5, 8]);
  });

  it('have the basic bricks that layers are made of', () => {
    for (const family of ['block', 'plate', 'tile'] as const) {
      for (const [w, d] of [[2, 4], [2, 2], [1, 4], [1, 2], [1, 1]]) {
        expect(basicBrick(family, w, d)?.size).toEqual([w, d, family === 'block' ? 2 : 1]);
      }
    }
    expect(basicBrick('round', 2, 2)?.size).toEqual([2, 2, 2]);
    expect(basicBrick('round', 2, 4)).toBeUndefined();
    expect(LIMITS.wsMessageBytes).toBe(2097152);
  });
});

function scene(more: Partial<Scene> = {}): Scene {
  return { backdrop: 'day', lights: 1, caption: 'Once', camera: { target: [0, 0, 0], yaw: 30, pitch: 20, distance: 20 }, actors: [], actions: [], ...more };
}
function story(scenes: Scene[]): StoryDef {
  return { id: 'story', name: 'Story', scenes };
}
