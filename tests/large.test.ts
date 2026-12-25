import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, utimesSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  BUILTIN, childBuilds, compactBuild, createCatalog, EFFECTS, headOf, measurer, ownId, ownPieces, resolveBuild, SEEN, seenBricks, toHex,
  type BuildDef, type Catalog, type Piece, type Turn,
} from '../src/engine/index.js';
import { isPlainBuild, itemSchemas } from '../src/server/schemas.js';
import { Workbench } from '../src/server/state.js';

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
        glow: Math.round(p.glow * 255), glowColor: p.glowColor && toHex(p.glowColor), effect: p.effect, own: ownId(p.path),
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
