import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, utimesSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  analyseBuild, applyBuildOps, brickOf, BUILTIN, childBuilds, compactBuild, compileBrick, countSteps, createCatalog, dropLayer, dropMass, EFFECTS, Grid, headOf,
  LAYER_HEIGHT, massOfBuild, massOf, measurer, ownId, ownPieces, pieceAt, playbackSteps, renderBuild, resolveBuild, SEEN, seenBricks, selectBricks, toHex,
  type BuildDef, type Catalog, type Piece, type Turn,
} from '../src/engine/index.js';
import { isPlainBuild, itemSchemas } from '../src/server/schemas.js';
import { Workbench } from '../src/server/state.js';
import { Bulk } from '../src/web/bulk.js';
import { withLimits } from './limits.js';

const build = (id: string, pieces: Piece[], more: Partial<BuildDef> = {}): BuildDef => ({ id, name: id, pieces, ...more });
const hex = (rgb: number) => `#${rgb.toString(16).padStart(6, '0')}`;

const child = build('child', [
  { id: 'a', brick: 'block-1x2', pos: [3, 1, 0], rot: 1, color: '#112233' },
  { id: 'b', brick: 'slope-2x3', pos: [5, 4, 2], glow: 0.4, effect: 'pulse' },
  { id: 'c', brick: 'gone', pos: [0, 0, 1] },
]);
const nested: BuildDef[] = [child];
for (const rot of [0, 1, 2, 3] as Turn[]) {
  nested.push(build(`turned-${rot}`, [
    { id: 'x', build: 'child', pos: [2, 3, 1], rot, glow: 0.2, glowColor: '#00ff00' },
    { id: 'y', build: 'child', pos: [20, 3, 0], rot: ((rot + 1) % 4) as Turn, effect: 'blink' },
    { id: 'z', brick: 'plate-2x4', pos: [-4, 0, 0], rot },
    { id: 'none', build: 'not-there', pos: [0, 30, 0] },
  ]));
}
nested.push(build('top', nested.slice(1).map((b, i) => ({ id: `t${i}`, build: b.id, pos: [i * 40, i, i], rot: i as Turn }))));
nested.push(build('loop-a', [{ id: 'l', build: 'loop-b', pos: [1, 0, 0] }, { id: 'm', brick: 'block-2x4', pos: [9, 9, 0] }]));
nested.push(build('loop-b', [{ id: 'l', build: 'loop-a', pos: [0, 2, 0] }]));
const lib: Catalog = createCatalog({ builds: nested }, BUILTIN);
const all = [...nested, ...BUILTIN.builds()];

describe('compact builds', () => {
  it('have the same bricks as resolved ones, in the same order', () => {
    for (const def of all) {
      const { pieces, origin, size } = resolveBuild(def, lib);
      const c = compactBuild(def, lib);
      expect(c.count, def.id).toBe(pieces.length);
      expect([c.origin, c.size], def.id).toEqual([origin, size]);
      const shown = pieces.map((_, i) => ({
        brickId: c.defs[c.def[i]].id, pos: [...c.pos.subarray(i * 3, i * 3 + 3)], rot: c.rot[i], color: hex(c.color[i]), accent: hex(c.accent[i]),
        glow: c.glow[i], glowColor: c.glowColor[i] < 0 ? undefined : hex(c.glowColor[i]), effect: EFFECTS[c.effect[i]], own: c.ids[c.own[i]],
      }));
      expect(shown, def.id).toEqual(pieces.map((p) => ({
        brickId: p.brickId, pos: p.pos, rot: p.rot, color: toHex(p.color), accent: toHex(p.accent),
        glow: Math.round(p.glow * 255), glowColor: p.glowColor === undefined ? undefined : toHex(p.glowColor), effect: p.effect, own: ownId(p.path),
      })));
      expect([...ownPieces(def, lib)].map((i) => def.pieces[i].id), def.id).toEqual(pieces.map((p) => ownId(p.path)));
    }
  });

  it('leave out only bricks that have solid bricks on all sides', () => {
    const cube: Piece[] = [];
    for (let x = 0; x < 3; x++) for (let y = 0; y < 3; y++) for (let z = 0; z < 3; z++) cube.push({ id: `p${x}${y}${z}`, brick: 'plate-1x1', pos: [x, y, z] });
    const hidden = (pieces: Piece[]) => {
      const c = compactBuild(build('cube', pieces), lib);
      return [...seenBricks(c)].flatMap((s, i) => (s === SEEN.nothing ? [c.ids[c.own[i]]] : []));
    };
    expect(hidden(cube)).toEqual(['p111']);
    expect(hidden(cube.filter((p) => p.id !== 'p110'))).toEqual([]);
    // One can look past a round plate.
    expect(hidden(cube.map((p) => (p.id === 'p011' ? { ...p, brick: 'round-plate-1x1' } : p)))).toEqual([]);
    const seen = seenBricks(compactBuild(build('cube', cube), lib));
    expect(cube.map((p, i) => p.pos[2] === 2 ? seen[i] === SEEN.all : seen[i] !== SEEN.all).every(Boolean)).toBe(true);
  });
});

describe('bricks without objects', () => {
  it('have the same paths and looks as resolved ones, also where a build leads back to itself', () => {
    for (const def of all) {
      const { pieces } = resolveBuild(def, lib);
      const c = compactBuild(def, lib);
      const plain = ({ path, brickId, pos, rot, effect }: (typeof pieces)[number]) => ({ path, brickId, pos, rot, effect });
      expect(pieces.map((_, i) => plain(pieceAt(c, i))), def.id).toEqual(pieces.map(plain));
    }
  });

  it('fit together in a grid like bricks that are added one by one', () => {
    for (const def of all) {
      const { pieces } = resolveBuild(def, lib);
      const { grid, overlaps, loose } = analyseBuild(def, lib);
      const single = new Grid();
      const found = pieces.flatMap(({ path, brickId, pos, rot }) => single.add({ path, brick: compileBrick(brickOf(lib, brickId)), pos, rot }));
      expect([grid.size, grid.bounds(), overlaps, loose], def.id).toEqual([single.size, single.bounds(), found, single.loose()]);
      expect([...grid.coveredStuds()], def.id).toEqual([...single.coveredStuds()]);
      const first = def.pieces[0].id;
      const rest = grid.without(new Set([first]));
      grid.remove(first);
      for (const { path, pos: [x, y, z] } of pieces) {
        expect(rest.at(x, y, z), path).toBe(grid.at(x, y, z));
        expect(grid.at(x, y, z)?.split('/')[0], path).not.toBe(first);
      }
    }
  });

  it('fall as far as bricks one by one, and fit only where nothing is', () => {
    const grid = new Grid([{ path: 'a', brick: compileBrick(brickOf(lib, 'block-2x4')), pos: [2, 1, 0], rot: 0 }]);
    const items = resolveBuild(child, lib).pieces.map(({ path, brickId, pos, rot }) => ({ path, brick: compileBrick(brickOf(lib, brickId)), pos, rot }));
    const mass = massOfBuild(compactBuild(child, lib));
    const z = dropMass(grid, mass, [0, 0]);
    expect(z).toBe(dropLayer(grid, items));
    expect([grid.fits(mass, [0, 0, z]), grid.fits(massOf(items), [0, 0, z - 1])]).toEqual([true, false]);
  });

  it('are counted in steps, and each step has its bricks', () => {
    for (const def of all) {
      const frames = playbackSteps(def, lib);
      expect(countSteps(def, lib), def.id).toBe(frames.length);
      const paths = resolveBuild(def, lib).pieces.map((p) => p.path);
      if (frames.length) expect([...frames.at(-1)!.shown].sort(), def.id).toEqual([...paths].sort());
    }
  });
});

describe('a large build', () => {
  // 64 x 64 x 60 plates with a hollow inside, from layers that are builds.
  const row = build('row', Array.from({ length: 1024 }, (_, i) => ({ id: `r${i}`, brick: 'plate-1x1', pos: [i % 32, Math.floor(i / 32), 0], color: i % 2 ? '#ff0000' : '#0000ff' })));
  const block = build('block-of-rows', Array.from({ length: 4 * 60 }, (_, i) => ({ id: `b${i}`, build: 'row', pos: [(i % 2) * 32, (Math.floor(i / 2) % 2) * 32, Math.floor(i / 4)] })));
  const big = createCatalog({ builds: [row, block] }, BUILTIN);

  it('is checked, changed and drawn as text brick by brick without a list of them', () => {
    const { count, grid, overlaps, loose } = analyseBuild(block, big);
    expect([count, grid.size, overlaps.length, loose.length]).toEqual([245_760, 245_760, 0, 0]);
    const { item, warnings } = applyBuildOps(block, [{ op: 'add', brick: 'plate-2x2', at: [3, 3] }], big);
    expect([item.pieces.at(-1)!.pos, warnings]).toEqual([[3, 3, 60], []]);
    expect(renderBuild(block, big, { angle: 'top' })).toContain('245760 bricks');
  });

  it('is refused above the limit before anything is worked out', async () => {
    await withLimits({ resolvedPieces: 245_760 }, () => {
      expect(() => applyBuildOps(block, [{ op: 'add', brick: 'plate-2x2', at: [3, 3] }], big)).toThrow('245761 bricks');
    });
  });

  it('is drawn in tiles, and from far away with merged bricks only where one can see them', () => {
    const bricks = compactBuild(block, big);
    const bulk = new Bulk(bricks, false);
    const seen = seenBricks(bricks).filter((s) => s !== SEEN.nothing).length;
    expect(bulk.tiles.reduce((n, t) => n + t.count, 0)).toBe(seen);
    const cubes = bulk.tiles.flatMap((_, i) => bulk.mergedOf(i));
    // The shell of 32 x 32 x 15 cubes.
    expect(cubes.reduce((n, g) => n + g.instanceCount, 0)).toBe(32 * 32 * 15 - 30 * 30 * 13);
    // A mixture of red and blue.
    const [red, green, blue] = cubes[0].getAttribute('iPaint').array;
    expect([red > 60, green, blue > 60, red + blue]).toEqual([true, 0, true, 255]);
    bulk.dispose();
  });

  it('keeps thin things thin when bricks are merged', () => {
    // A wall that is one cell thick.
    const wall = build('wall', Array.from({ length: 64 }, (_, i): Piece => ({ id: `w${i}`, brick: 'plate-1x1', pos: [i % 8, 0, Math.floor(i / 8)] })));
    const bulk = new Bulk(compactBuild(wall, big), false);
    const [geometry, ...others] = bulk.mergedOf(0);
    expect([others.length, geometry.instanceCount]).toEqual([0, 8]);
    geometry.computeBoundingBox();
    const { min, max } = geometry.boundingBox!;
    [2, 4 * LAYER_HEIGHT, 1].forEach((size, a) => expect(max.getComponent(a) - min.getComponent(a)).toBeCloseTo(size, 5));
  });

  it('keeps the colours of old and of new pieces', () => {
    const def = build('mixed', [
      { id: 'a', brick: 'brick-1x1', pos: [0, 0, 0], color: '#123456', accent: 0, glow: 1, glowColor: 0 },
      { id: 'b', brick: 'brick-1x1', pos: [1, 0, 0], color: 0x2123456, accent: 320 },
    ]);
    const bricks = compactBuild(def, big);
    expect([...bricks.color]).toEqual([0x123456, 0x123456]);
    expect(pieceAt(bricks, 0)).toMatchObject({ color: 0x2123456, accent: 0x2000000 + 0x1b2a34, glowColor: 0x2000000 + 0x1b2a34 });
    expect(toHex(pieceAt(bricks, 1).accent)).toBe(toHex(320));
  });

  it('can be cut down to a layer', () => {
    const bricks = compactBuild(block, big);
    const layer = selectBricks(bricks, (i) => bricks.pos[i * 3 + 2] === 7);
    expect([layer.count, layer.origin, layer.size]).toEqual([4096, [0, 0, 7], [64, 64, 1]]);
  });
});

describe('heads', () => {
  it('measure and count like the resolved build', () => {
    const measure = measurer(lib);
    for (const def of all) {
      const { pieces, origin, size } = resolveBuild(def, lib);
      expect(measure(headOf(def)), def.id).toMatchObject({ origin, size, count: pieces.length });
    }
  });
});

describe('a large library', () => {
  let dir: string;
  const file = (id: string) => join(dir, 'builds', `${id}.json`);
  const index = () => join(dir, 'builds-index.json');
  const brick = (x: number, more: Partial<Piece> = {}): Piece => ({ id: `p${x + 1}`, brick: 'block-1x1', pos: [x, 0, 0], ...more });

  beforeEach(() => {
    dir = mkdtempSync(join(tmpdir(), 'glowbricks-large-'));
    mkdirSync(join(dir, 'builds'));
    for (let i = 0; i < 250; i++) writeFileSync(file(`b-${i}`), JSON.stringify(build(`b-${i}`, i % 10 ? [brick(0), brick(1)] : [{ id: 'c', build: `b-${i + 1}`, pos: [0, 0, 0] }])));
  });
  afterEach(() => rmSync(dir, { recursive: true, force: true }));

  it('is the same with and without the index, and follows files that others have changed', () => {
    const first = new Workbench(dir);
    const { builds } = first.library;
    expect(builds.find((b) => b.id === 'b-10')).toMatchObject({ pieces: 2, children: ['b-11'], size: [2, 1, 2] });
    expect(builds.find((b) => b.id === 'b-11')).toMatchObject({ parents: ['b-10'] });
    first.stopTimers();
    expect(existsSync(index())).toBe(true);
    expect(new Workbench(dir).library).toEqual(first.library);

    writeFileSync(file('b-11'), JSON.stringify(build('b-11', [brick(0), brick(1), brick(2)])));
    utimesSync(file('b-11'), 1, 1);
    rmSync(file('b-249'));
    const next = new Workbench(dir);
    expect(next.library.builds.find((b) => b.id === 'b-10')?.pieces).toBe(3);
    expect(next.library.builds.find((b) => b.id === 'b-11')?.savedAt).toBe(1000);
    expect(next.find('build', 'b-249')).toBeUndefined();
    writeFileSync(index(), 'nonsense');
    expect(new Workbench(dir).library).toEqual(next.library);
  });

  it('knows what is saved and deleted, and gives the same object as long as nothing changes', () => {
    const bench = new Workbench(dir);
    expect(bench.lib.build('b-11')).toBe(bench.lib.build('b-11'));
    expect(() => bench.delete('build', 'b-11', 'page')).toThrow('b-10');
    bench.open('build', { id: 'b-11' }, 'page');
    bench.edit('build', [{ op: 'add', brick: 'block-1x1', at: [2, 0, 0] }], 'page');
    bench.save('build', undefined, 'page');
    expect(bench.library.builds.find((b) => b.id === 'b-10')?.pieces).toBe(3);
    bench.delete('build', 'b-10', 'page');
    bench.delete('build', 'b-11', 'page');
    bench.stopTimers();
    expect(Object.keys((JSON.parse(readFileSync(index(), 'utf8')) as { builds: object }).builds)).not.toContain('b-11');
    expect(new Workbench(dir).find('build', 'b-11')).toBeUndefined();
  });
});

describe('the quick check of a file', () => {
  const schema = itemSchemas(false).build;
  const good = build('good', [
    { id: 'a', brick: 'block-1x1', pos: [0, 0, 0], rot: 3, color: '#fff', accent: 'red', glow: 1, glowColor: '#010203', effect: 'pulse' },
    { id: 'b', build: 'other', pos: [1, 0, 0], glow: 0 },
  ], { description: 'x', steps: [{ pieces: ['b'], title: 't' }, { pieces: ['a'], note: 'n' }] });

  it('accepts what the schema accepts', () => {
    expect(isPlainBuild(good)).toBe(true);
    for (const def of BUILTIN.builds()) {
      expect(isPlainBuild(def), def.id).toBe(schema.safeParse(def).success);
      expect(childBuilds(def).size).toBeGreaterThanOrEqual(0);
    }
  });

  it('accepts nothing that the schema refuses', () => {
    const [a, b] = good.pieces;
    const bad: unknown[] = [
      null, [], { ...good, more: 1 }, { ...good, name: ' ' }, { ...good, name: 'x'.repeat(61) }, { ...good, id: 'a/b' }, { ...good, pieces: [] },
      ...[{ more: 1 }, { id: 'b' }, { id: '' }, { brick: 5 }, { build: 'x' }, { pos: [0, 0] }, { pos: [0, 0, -1] }, { pos: [0.5, 0, 0] }, { pos: [1001, 0, 0] },
        { pos: ['0', 0, 0] }, { pos: [-200, 0, 0] }, { rot: 4 }, { rot: '1' }, { glow: 2 }, { glow: '1' }, { effect: 'none' }, { color: 'nothing' }, { color: [1, 2, 3] },
      ].map((change) => ({ ...good, pieces: [{ ...a, ...change }, b] })),
      { ...good, pieces: [a, { ...b, color: '#ffffff' }] },
      ...[[{ pieces: ['a'] }], [{ pieces: ['a', 'b'] }, { pieces: [] }], [{ pieces: ['a', 'b', 'a'] }], [{ pieces: ['a', 'b', 'c'] }], [{ pieces: ['a', 'b'], more: 1 }], 'auto'].map((steps) => ({ ...good, steps })),
    ];
    bad.forEach((value, i) => {
      expect(schema.safeParse(value).success, String(i)).toBe(false);
      expect(isPlainBuild(value), String(i)).toBe(false);
    });
  });
});
