import { describe, expect, it } from 'vitest';
import {
  BUILTIN, checkBuild, createCatalog, DIRECT, exportLdraw, headOf, importLdraw, LDRAW_FILES, LDRAW_LIMITS, LdrawError, LIMITS, moveToOrigin, normalizeBrick,
  normalizeBuild, partOfFile, resolveBuild, storedColor, validateBrick,
  type BrickDef, type BuildDef, type BuildHead, type Catalog, type LdrawImport, type Piece, type Vec3,
} from '../src/engine/index.js';

/** The nine numbers for quarter turns, counter-clockwise from above. */
const TURN = ['1 0 0 0 1 0 0 0 1', '0 0 -1 0 1 0 1 0 0', '-1 0 0 0 1 0 0 0 -1', '0 0 1 0 1 0 -1 0 0'];
const line = (file: string, [x, y, z]: Vec3, turn = 0, color: number | string = 4) => `1 ${color} ${x} ${y} ${z} ${TURN[turn]} ${file}`;
const file = (...lines: string[]) => lines.join('\n');

/** What was read, saved on top of the library. */
const saved = ({ build, builds, bricks }: LdrawImport, base: Catalog = BUILTIN) => createCatalog({ bricks, builds: [...builds, build] }, base);

/** Everything that comes out must be fit for the store. */
function check(result: LdrawImport, base: Catalog = BUILTIN): void {
  const lib = saved(result, base);
  for (const brick of result.bricks) expect(validateBrick(brick)).toEqual([]);
  const known = new Set<string>();
  for (const build of [...result.builds, result.build]) {
    expect(checkBuild(build, lib).problems).toEqual([]);
    expect(resolveBuild(build, lib).origin).toEqual([0, 0, 0]);
    if (build !== result.build) expect(base.build(build.id)).toBeUndefined();
    // Each one after those that it is made of.
    for (const p of build.pieces) if (p.build) expect(known.has(p.build) || base.build(p.build) !== undefined).toBe(true);
    known.add(build.id);
  }
}

const OWN: BrickDef = {
  id: 'my-lamp', name: 'My lamp', description: 'With "quotes"\nand two lines', size: [2, 1, 4], color: 4, accent: DIRECT + 0x123456,
  parts: [
    { id: 'foot', kind: 'box', pos: [0, 0, 0], size: [4, 2, 1], color: 'main' },
    { id: 'wall', kind: 'slope', pos: [0, 0, 1], size: [2, 2, 2], turn: 1, tip: 'down', color: 'accent', studs: false },
    { id: 'bulb', kind: 'dome', pos: [2, 0, 1], size: [2, 2, 3], tip: 'up', color: 14, glow: 0.8, studs: false },
  ],
};

describe('names of LDraw parts', () => {
  const brick = (name: string) => partOfFile(name)?.brick;

  it('finds the brick for each part', () => {
    for (const [id, part] of Object.entries(LDRAW_FILES)) expect(brick(`${part}.dat`)).toBe(id);
  });

  it('knows other numbers of the same part', () => {
    const same: Record<string, string> = {
      '3062a 3062b 3062': 'round-brick-1x1', '3070 3070a 3070b': 'tile-1x1', '3660 3660a 3660b': 'slope-brick-down-2x2',
      '3942 3942a 3942b 3942c': 'cone-brick-2x2', '3023 3023b 3023a': 'plate-1x2', '4073 6141': 'round-plate-1x1',
      '4032 4032a 4032b': 'round-plate-2x2', '553 30367 30367c': 'dome-brick-2x2', '3065 3004': 'brick-1x2',
    };
    for (const [names, id] of Object.entries(same)) for (const name of names.split(' ')) expect([name, brick(`${name}.dat`)]).toEqual([name, id]);
  });

  it('ignores patterns, case and the kind of slash', () => {
    expect(brick('3001p01.dat')).toBe('brick-2x4');
    expect(brick('3068bpb0001.dat')).toBe('tile-2x2');
    expect(brick('3068p01.dat')).toBe('tile-2x2');
    expect(brick(' 3001.DAT ')).toBe('brick-2x4');
    expect(brick('parts\\3001.dat')).toBe('brick-2x4');
  });

  it('knows nothing else', () => {
    for (const name of ['30136.dat', '3001.ldr', '3001', 's\\3001s01.dat', '3001c01.dat', '__proto__', 'constructor.dat', '3002peye.dat', '']) {
      expect([name, partOfFile(name)]).toEqual([name, undefined]);
    }
  });
});

describe('writing LDraw files', () => {
  const one = (piece: Omit<Piece, 'id'>, lib: Catalog = BUILTIN) =>
    exportLdraw({ id: 'x', name: 'X', pieces: [{ id: 'p1', ...piece }] }, lib);
  const placing = (text: string) => text.split('\n').filter((l) => l.startsWith('1 '));

  it('puts parts where their origins are', () => {
    // The part is longer in X, our brick in y: it lies there after a quarter turn.
    expect(placing(one({ brick: 'brick-2x4', pos: [1, 2, 3], color: 1 }).text)).toEqual([line('3001.dat', [40, -48, 80], 1, 1)]);
    // The origin of a slope is in the middle of its high row: the back one, and after a quarter turn that on the left.
    expect(placing(one({ brick: 'slope-brick-1x2', pos: [0, 0, 0], color: 1 }).text)).toEqual([line('3040b.dat', [10, -24, 30], 0, 1)]);
    expect(placing(one({ brick: 'slope-brick-1x2', pos: [0, 0, 0], color: 1, rot: 1 }).text)).toEqual([line('3040b.dat', [10, -24, 10], 1, 1)]);
    // This one has its origin at the bottom.
    expect(placing(one({ brick: 'dome-brick-4x4', pos: [0, 0, 0], color: 1 }).text)).toEqual([line('86500.dat', [40, 0, 40], 0, 1)]);
  });

  // Worked out by hand from the boxes of the parts in parts/*.dat, as numbers that nothing here computes. All stand with
  // their lowest corner at cell 1, cell 2, layer 3, which is X 20, Z 40 and Y -24.
  it.each([
    // X -20 to 20, Z -40 to 40, 8 high. The right angle of 41769a is at the back right, ours at the front left: half a turn.
    ['wedge-2x4-left', 0, '1 321 40 -32 80 -1 0 0 0 1 0 0 0 -1 41769a.dat'],
    ['wedge-2x4-left', 1, '1 321 60 -32 60 0 0 1 0 1 0 -1 0 0 41769a.dat'],
    // That of 41770a is at the back left, ours at the front right.
    ['wedge-2x4-right', 0, '1 321 40 -32 80 -1 0 0 0 1 0 0 0 -1 41770a.dat'],
    ['wedge-2x4-right', 3, '1 321 60 -32 60 0 0 -1 0 1 0 1 0 0 41770a.dat'],
    // X -20 to 20, Z -30 to 10, 24 high, and it stands on Z -10 to 10: the back row, as ours.
    ['slope-brick-down-2x2', 0, '1 321 40 -48 70 1 0 0 0 1 0 0 0 1 3660b.dat'],
    ['slope-brick-down-2x2', 2, '1 321 40 -48 50 -1 0 0 0 1 0 0 0 -1 3660b.dat'],
    // X -40 to 40, Z -10 to 10, 24 high.
    ['arch-brick-4x1', 0, '1 321 60 -48 50 1 0 0 0 1 0 0 0 1 3659.dat'],
    ['arch-brick-4x1', 1, '1 321 30 -48 80 0 0 -1 0 1 0 1 0 0 3659.dat'],
    // X and Z -20 to 20, 24 high.
    ['round-brick-2x2', 0, '1 321 40 -48 60 1 0 0 0 1 0 0 0 1 3941.dat'],
    ['round-brick-2x2', 3, '1 321 40 -48 60 0 0 1 0 1 0 -1 0 0 3941.dat'],
    // The same, 48 high.
    ['cone-brick-2x2', 0, '1 321 40 -72 60 1 0 0 0 1 0 0 0 1 3942c.dat'],
    ['cone-brick-2x2', 1, '1 321 40 -72 60 0 0 -1 0 1 0 1 0 0 3942c.dat'],
    // X -40 to 40, Z -20 to 20, 8 high: longer in X, and ours in y.
    ['plate-2x4', 0, '1 321 40 -32 80 0 0 -1 0 1 0 1 0 0 3020.dat'],
    ['plate-2x4', 1, '1 321 60 -32 60 -1 0 0 0 1 0 0 0 -1 3020.dat'],
  ] as const)('%s turned by %i lies as the part in the library does', (brick, rot, expected) => {
    expect(placing(one({ brick, pos: [1, 2, 3], color: 321, rot }).text)).toEqual([expected]);
    const [piece] = importLdraw(expected, BUILTIN).build.pieces;
    expect({ ...piece, rot: piece.rot ?? 0 }).toEqual({ id: 'p1', brick, pos: [0, 0, 0], color: 321, rot });
  });

  it('writes codes as they are and direct colours as 0x2RRGGBB', () => {
    expect(placing(one({ brick: 'plate-1x1', pos: [0, 0, 0], color: '#0a0b0c' }).text)[0]).toMatch(/^1 0x20A0B0C /);
    expect(placing(one({ brick: 'plate-1x1', pos: [0, 0, 0] }).text)[0]).toMatch(/^1 2 /);
  });

  it('puts bricks without a part into the file, made of primitives of the library', () => {
    const { text, embeddedParts } = one({ brick: 'glow-gem', pos: [0, 0, 0], accent: 4 });
    expect(embeddedParts).toBe(1);
    expect(text).toContain('0 FILE glowbricks-glow-gem-4.dat');
    expect(text).toContain('0 !GLOWBRICKS brick {"id":"glow-gem"');
    const part = text.split('0 FILE ')[2];
    expect(placing(part).every((l) => /^1 (16|4) [-\d. ]+ (4-4(cyli|disc|edge|con0)|box|stud)\.dat$/.test(l))).toBe(true);
  });

  it('writes a build that is used many times only once', () => {
    const lib = createCatalog({ builds: [{ id: 'wall', name: 'Wall', pieces: [{ id: 'p1', brick: 'brick-2x4', pos: [0, 0, 0] }] }] }, BUILTIN);
    const pieces: Piece[] = Array.from({ length: 100 }, (_, i) => ({ id: `w${i}`, build: 'wall', pos: [(i % 10) * 4, Math.floor(i / 10) * 4, 0] }));
    const out = exportLdraw({ id: 'many', name: 'Many', pieces }, lib);
    expect(out).toMatchObject({ pieces: 100, subModels: 1, embeddedParts: 0, missing: [], file: 'many.mpd' });
    expect(placing(out.text)).toHaveLength(101);
  });

  it('keeps names from being read as commands', () => {
    const build: BuildDef = { id: 'x', name: 'FILE other.ldr', pieces: [{ id: 'p1', brick: 'plate-1x1', pos: [0, 0, 0] }] };
    expect(importLdraw(exportLdraw(build, BUILTIN).text, BUILTIN).build).toEqual(build);
  });

  it('leaves titles alone that are no commands, and reads them as titles', () => {
    const titled = (name: string) => one({ brick: 'plate-1x1', pos: [0, 0, 0] }).text.replace('0 X\n', () => `0 ${name}\n`).replace(/^0 !GLOWBRICKS build.*\n/m, '');
    const written = (name: string) => exportLdraw({ id: 'x', name, pieces: [{ id: 'p1', brick: 'plate-1x1', pos: [0, 0, 0] }] }, BUILTIN).text.split('\n')[1];
    for (const name of ['Step by step', 'File cabinet', 'STEP by step', 'Group of trees', 'Save the whale', 'Print shop', 'Stepping stones', 'NOFILE is a word']) {
      expect(written(name)).toBe(`0 ${name}`);
      expect(importLdraw(titled(name), BUILTIN).build.name).toBe(name);
    }
    for (const name of ['STEP', 'FILE other.ldr', 'NOFILE', '!DATA x', '// no', 'ROTSTEP END', 'Name: x', 'BFC CERTIFY CCW']) {
      expect(written(name)).toBe(`0 "${name}"`);
      expect(importLdraw(titled(`"${name}"`), BUILTIN).build.name).toBe(name);
    }
  });

  it('gives the lines of a shape the edge colour of its own colour', () => {
    const parts = (['slope', 'wedge', 'arch'] as const).map((kind, i): BrickDef['parts'][number] => ({ id: kind, kind, pos: [0, 0, i * 4], size: [6, 4, 4], color: (['accent', 14, 'main'] as const)[i], studs: false }));
    const lib = createCatalog({ bricks: [{ id: 'mix', name: 'Mix', size: [3, 2, 12], color: 4, accent: 1, parts }] }, BUILTIN);
    const lines = one({ brick: 'mix', pos: [0, 0, 0] }, lib).text.split('0 FILE ')[2].split('\n');
    // A line of type 2 could only have the edge colour of the whole brick. Primitives have that of the colour they are placed in.
    expect(lines.filter((l) => l.startsWith('2 '))).toEqual([]);
    const sides = (color: number) => lines.filter((l) => l.startsWith(`1 ${color} `) && l.endsWith(' rect3.dat')).length;
    expect([sides(1), sides(14)]).toEqual([5, 3]);
  });

  it('counts only what is in the file', () => {
    const pair: BuildDef = { id: 'pair', name: 'Pair', pieces: [{ id: 'p1', brick: 'brick-1x1', pos: [0, 0, 0] }, { id: 'gone', brick: 'nothing', pos: [1, 0, 0] }] };
    const base = createCatalog({ builds: [pair] }, BUILTIN);
    // The library knows of a build that can no longer be read.
    const ghost = { id: 'ghost', name: 'Ghost', bricks: [{ id: 'brick-1x1', odd: 0 as const, n: 5, min: [0, 0, 0] as Vec3, max: [4, 0, 0] as Vec3 }], builds: [] };
    const lib: Catalog = { ...base, head: (id) => (id === 'ghost' ? ghost : base.build(id) && headOf(base.build(id)!)) };
    const pieces: Piece[] = [{ id: 'a', build: 'pair', pos: [0, 0, 0] }, { id: 'b', build: 'pair', pos: [0, 2, 0] }, { id: 'c', build: 'ghost', pos: [0, 4, 0] }, { id: 'd', brick: 'brick-1x1', pos: [0, 9, 0] }];
    const out = exportLdraw({ id: 'x', name: 'X', pieces }, lib);
    expect(out).toMatchObject({ pieces: 3, subModels: 1, missing: ['gone in "pair": the brick "nothing" does not exist', 'c in "x": the build "ghost" does not exist'] });
    expect(out.text).not.toContain('ghost');
    expect(importLdraw(out.text, BUILTIN).report).toMatchObject({ pieces: 3, skipped: 0 });
  });

  it('says where a colour is that is none', () => {
    expect(() => one({ brick: 'brick-1x1', pos: [0, 0, 0], color: 16 })).toThrow(LdrawError);
    expect(() => one({ brick: 'brick-1x1', pos: [0, 0, 0], color: 16 })).toThrow('p1 in "x": invalid color: "16" stands for');
    expect(() => one({ brick: 'brick-1x1', pos: [0, 0, 0], glowColor: 'nonsense' })).toThrow('p1 in "x": invalid glowColor');
    const lib = createCatalog({ bricks: [{ ...OWN, parts: [{ ...OWN.parts[0], color: 24 }] }] }, BUILTIN);
    expect(() => one({ brick: 'my-lamp', pos: [0, 0, 0] }, lib)).toThrow('p1 in "x": foot of the brick "my-lamp": invalid color');
  });

  it('says how large the file is, and whether it can be read again', () => {
    const small = one({ brick: 'brick-1x1', pos: [0, 0, 0] });
    expect(small).toMatchObject({ importable: true, bytes: Buffer.byteLength(small.text) });
    const other = exportLdraw({ id: 'x', name: 'Bär 🧱 塔', pieces: [{ id: 'p1', brick: 'brick-1x1', pos: [0, 0, 0] }] }, BUILTIN);
    expect(other.bytes).toBe(Buffer.byteLength(other.text));
    // 300 builds with 2000 plates each are more lines than can be read.
    const field = (id: string): BuildDef => ({ id, name: id, pieces: Array.from({ length: 2000 }, (_, i) => ({ id: `p${i + 1}`, brick: 'plate-1x1', pos: [i % 50, Math.floor(i / 50), 0] })) });
    const fields = (n: number): BuildDef => ({ id: 'x', name: 'X', pieces: Array.from({ length: n }, (_, i) => ({ id: `p${i + 1}`, build: `f${i}`, pos: [(i % 2) * 50, 0, Math.floor(i / 2)] })) });
    const lib: Catalog = { ...BUILTIN, build: (id) => (id.startsWith('f') ? field(id) : undefined) };
    expect(exportLdraw(fields(200), lib)).toMatchObject({ pieces: 400_000, importable: true });
    const large = exportLdraw(fields(300), lib);
    expect(large).toMatchObject({ pieces: 600_000, importable: false });
    expect(() => importLdraw(large.text, BUILTIN)).toThrow('more than 500000 parts');
  });

  it('says what is missing, and refuses what has no end', () => {
    expect(one({ brick: 'nothing', pos: [0, 0, 0] }).missing).toEqual(['p1 in "x": the brick "nothing" does not exist']);
    const loop: BuildDef = { id: 'loop', name: 'Loop', pieces: [{ id: 'p1', build: 'loop', pos: [0, 0, 0] }] };
    expect(() => exportLdraw(loop, createCatalog({ builds: [loop] }))).toThrow(LdrawError);
    expect(() => exportLdraw(BUILTIN.build('castle') ?? loop, BUILTIN, { maxLength: 100 })).toThrow('more than 100 characters');
  });
});

describe('files from GlowBricks come back as they were', () => {
  /** A library that has only the bricks, so that all builds are new. */
  const BRICKS: Catalog = { ...BUILTIN, build: () => undefined, builds: () => [] };

  it.each([...BUILTIN.builds()].map((b) => [b.id, b] as const))('%s', (id, build) => {
    const { text, missing } = exportLdraw(build, BUILTIN);
    expect(missing).toEqual([]);
    // With the same library everything is there already.
    const known = importLdraw(text, BUILTIN);
    expect(known.build).toEqual(normalizeBuild(build));
    expect([known.builds, known.bricks]).toEqual([[], []]);
    expect(known.report).toMatchObject({ skipped: 0, reasons: {}, colors: [], unused: [], pieces: resolveBuild(build, BUILTIN).pieces.length });
    // Without it the ids of what is built in are still not given to anything else.
    const fresh = importLdraw(text, BRICKS);
    expect(fresh.build.id).toBe(`${id}-2`);
    expect({ ...fresh.build, id, name: build.name, pieces: fresh.build.pieces.length }).toEqual({ ...normalizeBuild(build), pieces: build.pieces.length });
    check(fresh, BRICKS);
  });

  const wing: BuildDef = {
    id: 'wing', name: 'Wing', description: 'Left and right',
    pieces: [
      { id: 'p1', brick: 'wedge-2x4-left', pos: [0, 0, 0], color: 4, rot: 3 },
      { id: 'lamp', brick: 'my-lamp', pos: [1, 0, 1], accent: 2, glow: 0.5 },
      { id: 'lamp2', brick: 'my-lamp', pos: [1, 1, 1], color: DIRECT + 0xabcdef, rot: 2 },
    ],
  };
  const plane: BuildDef = {
    id: 'plane', name: 'Plane',
    pieces: [
      { id: 'p1', brick: 'plate-2x8', pos: [4, 0, 0] },
      { id: 'left', build: 'wing', pos: [0, 0, 1], glow: 1, glowColor: DIRECT + 0x00ff00, effect: 'pulse' },
      { id: 'right', build: 'wing', pos: [6, 3, 1], rot: 3 },
    ],
    steps: [{ title: 'The body', pieces: ['p1'] }, { note: 'Both at once', pieces: ['right', 'left'] }],
  };
  const root: BuildDef = {
    id: 'airport', name: 'Airport', description: 'Two planes\nin "one" line',
    pieces: [
      // One has the colour of the brick by itself, one was given that very colour.
      { id: 'p3', brick: 'brick-2x4', pos: [0, 20, 0] },
      { id: 'p1', brick: 'brick-2x4', pos: [2, 20, 0], color: 4 },
      { id: 'star', brick: 'star', pos: [4, 20, 0], glow: 0, effect: 'rainbow', glowColor: '#ff0000' },
      { id: 'old', brick: 'block-2x2', pos: [8, 20, 0], color: '#f2f9fc', rot: 1 },
      { id: 'a', build: 'plane', pos: [0, 0, 0] },
      { id: 'b', build: 'plane', pos: [20, 0, 0], rot: 1 },
    ],
    steps: [{ pieces: ['b', 'p1'] }, { pieces: ['a'] }, { title: 'Rest', pieces: ['star', 'old', 'p3'] }],
  };
  const lib = createCatalog({ bricks: [OWN], builds: [wing, plane, root] }, BUILTIN);

  it('with builds inside builds, an own brick, steps and all looks', () => {
    for (const build of [wing, plane, root]) expect(checkBuild(build, lib).problems).toEqual([]);
    const out = exportLdraw(root, lib);
    expect(out).toMatchObject({ subModels: 2, pieces: 4 + 2 * 7, embeddedParts: 4, missing: [] });
    const result = importLdraw(out.text, BUILTIN);
    expect(result.build).toEqual(normalizeBuild(root));
    expect(result.builds).toEqual([wing, plane]);
    expect(result.bricks).toEqual([normalizeBrick(OWN)]);
    expect(result.report).toMatchObject({ skipped: 0, reasons: {}, pieces: 18 });
    check(result);
    // Once more: the same text.
    expect(exportLdraw(result.build, saved(result)).text).toBe(out.text);
  });

  it('and nothing is new where all of it is still there', () => {
    const result = importLdraw(exportLdraw(root, lib).text, lib);
    expect(result).toMatchObject({ builds: [], bricks: [], build: { id: 'airport' } });
  });

  it('but does not replace others with the same names', () => {
    const others = createCatalog({
      bricks: [{ ...OWN, size: [2, 1, 5] }],
      builds: [{ ...wing, pieces: [wing.pieces[0]] }, { ...root, pieces: [root.pieces[0]], steps: undefined }],
    }, BUILTIN);
    const result = importLdraw(exportLdraw(root, lib).text, others);
    expect(result.bricks.map((b) => [b.id, b.name])).toEqual([['my-lamp-2', 'My lamp 2']]);
    expect(result.builds.map((b) => [b.id, b.name])).toEqual([['wing-2', 'Wing 2'], ['plane', 'Plane']]);
    expect(result.build).toMatchObject({ id: 'airport-2', name: 'Airport 2' });
    expect(result.builds[0].pieces[1].brick).toBe('my-lamp-2');
    expect(result.builds[1].pieces[1].build).toBe('wing-2');
    check(result, others);
  });

  it('with ids that the caller gives', () => {
    const asked: string[] = [];
    const newId = (kind: string, wanted: string) => (asked.push(`${kind} ${wanted}`), `x-${wanted}`);
    const result = importLdraw(exportLdraw(root, lib).text, BUILTIN, { newId });
    expect(asked).toEqual(['brick my-lamp', 'build wing', 'build plane', 'build airport']);
    expect([result.bricks[0].id, ...result.builds.map((b) => b.id), result.build.id]).toEqual(['x-my-lamp', 'x-wing', 'x-plane', 'x-airport']);
    check(result);
    expect(() => importLdraw(exportLdraw(root, lib).text, BUILTIN, { newId: () => 'same' })).toThrow(LdrawError);
  });

  it('a working copy that lies somewhere else is moved to the origin', () => {
    const away = { ...wing, pieces: wing.pieces.map((p) => ({ ...p, pos: [p.pos[0] - 7, p.pos[1] + 5, p.pos[2] + 3] as Vec3 })) };
    const result = importLdraw(exportLdraw(away, lib).text, createCatalog({ bricks: [OWN] }, BUILTIN));
    expect(result.build).toEqual(moveToOrigin(away, lib));
  });

  it('mirror images still name each other when they get other ids', () => {
    const pair: BrickDef[] = [{ ...OWN, id: 'l', mirror: 'r' }, { ...OWN, id: 'r', name: 'Other', mirror: 'l' }];
    const build: BuildDef = { id: 'pair', name: 'Pair', pieces: [{ id: 'p1', brick: 'l', pos: [0, 0, 0] }, { id: 'p2', brick: 'r', pos: [2, 0, 0] }] };
    const taken = createCatalog({ bricks: pair.map((b) => ({ ...b, color: 1 })) }, BUILTIN);
    const result = importLdraw(exportLdraw(build, createCatalog({ bricks: pair }, BUILTIN)).text, taken);
    expect(result.bricks.map((b) => [b.id, b.mirror])).toEqual([['l-2', 'r-2'], ['r-2', 'l-2']]);
  });
});

describe('importing the same file again', () => {
  const foreign = [
    '0 FILE town.ldr', '0 Town', line('house.ldr', [0, 0, 0]), line('house.ldr', [200, 0, 0], 1, 1), line('twin.ldr', [400, 0, 0]), line('row.ldr', [0, 0, 400]),
    '0 FILE house.ldr', '0 House', line('3001.dat', [0, 0, 0], 0, 16), line('3003.dat', [0, -24, 0], 0, 14),
    // The same once more under another name, and one around both.
    '0 FILE twin.ldr', '0 House', line('3001.dat', [0, 0, 0], 0, 4), line('3003.dat', [0, -24, 0], 0, 14),
    '0 FILE row.ldr', '0 Row', line('twin.ldr', [0, 0, 0]), line('house.ldr', [100, 0, 0]),
  ].join('\n');
  // Somebody has a house already.
  const mine: BuildDef = { id: 'house', name: 'House', pieces: [{ id: 'p1', brick: 'block-1x1', pos: [0, 0, 0] }] };

  it('saves nothing new', () => {
    const base = createCatalog({ builds: [{ ...mine, id: 'house-red', name: 'House Red' }, mine] }, BUILTIN);
    const first = importLdraw(foreign, base);
    expect(first.builds.map((b) => b.id).sort()).toEqual(['house-2', 'house-blue', 'house-red-2', 'row']);
    const lib = saved(first, base);
    const second = importLdraw(foreign, lib);
    expect(second.builds).toEqual([]);
    // Also the model itself has been saved.
    expect(second.build).toEqual(first.build);
    check(second, lib);
    // What was changed since counts as something else.
    const changed = createCatalog({ builds: [...first.builds.map((b) => (b.id === 'house-blue' ? { ...b, pieces: b.pieces.slice(1) } : b)), first.build] }, base);
    const third = importLdraw(foreign, changed);
    expect(third.builds.map((b) => b.id)).toEqual(['house-blue-2']);
    expect(third.build.id).toBe('town-2');
  });

  it('finds what was saved under a number that the caller chose', () => {
    const base = createCatalog({ builds: [mine] }, BUILTIN);
    let n = 7;
    const first = importLdraw(foreign, base, { newId: (_, wanted) => `${wanted.replace(/-\d+$/, '')}-${n++}` });
    expect(importLdraw(foreign, saved(first, base)).builds).toEqual([]);
  });

  it('also if the model was divided, in a moment', () => {
    // All layers are the same, so that only the names tell the parts from each other.
    const plates = Array.from({ length: 100_000 }, (_, i) => line('3024.dat', [10 + 20 * (i % 50), -8 * Math.floor(i / 1000), 10 + 20 * (Math.floor(i / 50) % 20)]));
    const text = file('0 Big wall', ...plates);
    const first = importLdraw(text, BUILTIN);
    expect(first.builds).toHaveLength(50);
    // In a library with very many others, of which none is read.
    const many = new Map(Array.from({ length: 23_000 }, (_, i): [string, BuildHead] => [`big-wall-part-${1000 + i}`, { id: `big-wall-part-${1000 + i}`, name: 'Big wall', bricks: [], builds: [] }]));
    const own = saved(first);
    let read = 0;
    const lib: Catalog = {
      ...own,
      build: (id) => (many.has(id) && read++, own.build(id)),
      head: (id) => many.get(id) ?? (own.build(id) && headOf(own.build(id)!)),
      heads: () => [...many.values(), ...[...own.builds()].map(headOf)],
    };
    const start = performance.now();
    const second = importLdraw(text, lib);
    expect(performance.now() - start).toBeLessThan(5000);
    expect([second.builds, second.build.id, read]).toEqual([[], first.build.id, 0]);
  });

  it('nor own bricks, whatever numbers they have', () => {
    const pair: BrickDef[] = [{ ...OWN, id: 'l', name: 'L', mirror: 'r' }, { ...OWN, id: 'r', name: 'R', mirror: 'l' }];
    const build: BuildDef = { id: 'pair', name: 'Pair', pieces: [{ id: 'p1', brick: 'l', pos: [0, 0, 0] }, { id: 'p2', brick: 'r', pos: [2, 0, 0] }] };
    const { text } = exportLdraw(build, createCatalog({ bricks: pair }, BUILTIN));
    const base = createCatalog({ bricks: pair.map((b) => ({ ...b, color: 1 })), builds: [{ ...build, pieces: [build.pieces[0]] }] }, BUILTIN);
    const first = importLdraw(text, base);
    expect(first.bricks.map((b) => b.id)).toEqual(['l-2', 'r-2']);
    const lib = saved(first, base);
    expect(importLdraw(text, lib)).toMatchObject({ bricks: [], builds: [], build: { id: 'pair-2' } });
  });
});

describe('ids and mirror images', () => {
  it('a build that was never saved is called after its name', () => {
    const build: BuildDef = { id: 'unsaved', name: 'My car', pieces: [{ id: 'p1', brick: 'brick-1x1', pos: [0, 0, 0] }] };
    const { text } = exportLdraw(build, BUILTIN);
    expect(text).not.toContain('"unsaved"');
    expect(importLdraw(text, BUILTIN).build).toMatchObject({ id: 'my-car', name: 'My car' });
    // Files that say it all the same.
    const older = text.replace('build {', 'build {"id":"unsaved",');
    expect(older).toContain('"unsaved"');
    expect(importLdraw(older, BUILTIN).build).toMatchObject({ id: 'my-car', name: 'My car' });
  });

  it('a brick keeps its mirror image only if that comes along or is there', () => {
    const pair: BrickDef[] = [{ ...OWN, id: 'l', name: 'L', mirror: 'r' }, { ...OWN, id: 'r', name: 'R', mirror: 'l' }];
    const { text } = exportLdraw({ id: 'x', name: 'X', pieces: [{ id: 'p1', brick: 'l', pos: [0, 0, 0] }] }, createCatalog({ bricks: pair }, BUILTIN));
    const alone = importLdraw(text, BUILTIN);
    expect(alone.bricks).toEqual([(({ mirror: _, ...rest }) => rest)(normalizeBrick(pair[0]))]);
    expect(importLdraw(text, saved(alone)).bricks).toEqual([]);
    // Something else has the id of the partner.
    const other = createCatalog({ bricks: [{ ...OWN, id: 'r', name: 'A rock' }] }, BUILTIN);
    expect(importLdraw(text, other).bricks[0].mirror).toBeUndefined();
    // One of the two is there already.
    const both = exportLdraw({ id: 'x', name: 'X', pieces: [{ id: 'p1', brick: 'l', pos: [0, 0, 0] }, { id: 'p2', brick: 'r', pos: [2, 0, 0] }] }, createCatalog({ bricks: pair }, BUILTIN)).text;
    expect(importLdraw(both, createCatalog({ bricks: [pair[1]] }, BUILTIN)).bricks.map((b) => [b.id, b.mirror])).toEqual([['l', 'r']]);
  });

  it('a brick of the library with capitals in its id stays what it is', () => {
    const lib = createCatalog({ bricks: [{ ...OWN, id: 'My_Lamp' }] }, BUILTIN);
    const { text } = exportLdraw({ id: 'x', name: 'X', pieces: [{ id: 'p1', brick: 'My_Lamp', pos: [0, 0, 0] }] }, lib);
    expect(importLdraw(text, lib)).toMatchObject({ bricks: [], build: { pieces: [{ brick: 'My_Lamp' }] } });
    // The store has no such ids: as a new one it gets one that can be saved.
    expect(importLdraw(text, BUILTIN).bricks[0].id).toBe('my-lamp');
  });
});

describe('files from other programs', () => {
  it('gives the colour of a line to what is open in the models inside', () => {
    const text = file(
      '0 FILE a.ldr', line('b.ldr', [0, 0, 0], 0, 4), line('b.ldr', [100, 0, 0], 0, 1),
      '0 FILE b.ldr', line('c.ldr', [0, 0, 0], 0, 16), line('c.ldr', [20, 0, 0], 0, 14),
      '0 FILE c.ldr', line('3005.dat', [10, 0, 10], 0, 16), line('3005.dat', [10, -24, 10], 0, 2),
    );
    const result = importLdraw(text, BUILTIN);
    check(result);
    const { pieces } = resolveBuild(result.build, saved(result));
    expect(pieces.map((p) => [...p.pos, storedColor(p.color)])).toEqual([
      [0, 0, 0, 4], [0, 0, 3, 2], [1, 0, 0, 14], [1, 0, 3, 2], [5, 0, 0, 1], [5, 0, 3, 2], [6, 0, 0, 14], [6, 0, 3, 2],
    ]);
  });

  it('puts a model whose origin is not in its middle where its turn brings it', () => {
    // X -40 to 60 and Z -20 to 20: five cells and two.
    const text = file(
      '0 FILE a.ldr', line('b.ldr', [100, 0, 200], 2), line('b.ldr', [400, 0, 200], 3),
      '0 FILE b.ldr', line('3001.dat', [0, 0, 0]), line('3005.dat', [50, 0, 10], 0, 1),
    );
    const result = importLdraw(text, BUILTIN);
    check(result);
    // After half a turn X 60 to 140, Z 180 to 220 and X 40 to 60, Z 180 to 200. After three quarters X 380 to 420, Z 160 to
    // 240 and X 400 to 420, Z 140 to 160. The lowest corner of all is at X 40, Z 140.
    expect(resolveBuild(result.build, saved(result)).pieces.map((p) => [p.brickId, ...p.pos])).toEqual([
      ['brick-2x4', 1, 2, 0], ['brick-1x1', 0, 2, 0], ['brick-2x4', 17, 1, 0], ['brick-1x1', 18, 0, 0],
    ]);
  });

  it('takes a model for a model also if it has the name of a part', () => {
    const wall = [line('3005.dat', [10, 0, 10]), line('3005.dat', [30, 0, 10], 0, 1), line('3005.dat', [50, 0, 10], 0, 2)];
    for (const name of ['9.dat', '3001.dat']) {
      const { report } = importLdraw(file('0 FILE a.ldr', line(name, [0, 0, 0]), `0 FILE ${name}`, '0 A wall', ...wall), BUILTIN);
      expect([name, report.pieces, report.skipped]).toEqual([name, 3, 0]);
      // One that says that it is a part is that part, even if it is only another name for it.
      const part = importLdraw(file('0 FILE a.ldr', line(name, [0, 0, 0]), `0 FILE ${name}`, '0 ~Moved to 3005', '0 !LDRAW_ORG Part UPDATE 2020-01', wall[0]), BUILTIN);
      expect([part.report.pieces, part.builds]).toEqual([1, []]);
    }
  });

  it('reads decimal numbers only, and hexadecimal ones as colours', () => {
    const bad = ['0x14', '0b0', '0o7', '1_0', 'Infinity', '1e', '.', '--1'];
    const text = file(...bad.map((n, i) => `1 4 ${n} 0 ${i * 100} ${TURN[0]} 3005.dat`), ...['+20.', '.0e1', '-2E1'].map((n, i) => `1 0x2112233 ${n} 0 ${i * 100} ${TURN[0]} 3005.dat`));
    const { report, build } = importLdraw(text, BUILTIN);
    expect(report).toMatchObject({ pieces: 3, reasons: { unreadable: bad.length } });
    expect(build.pieces[0].color).toBe(DIRECT + 0x112233);
  });

  it('has a report without empty or doubled brackets', () => {
    const broken = '0 !GLOWBRICKS brick {"id":"x"}';
    const text = file('0 FILE a.ldr', line('3005.dat', [0, 0, 0]), line('x.dat', [0, 0, 0]), line('y.dat', [0, 0, 0]), '0 FILE x.dat', broken, '0 FILE y.dat', '0 Y', broken);
    expect(importLdraw(text, BUILTIN).report.summary).toContain('(1 x x.dat (its definition is not valid), 1 x y.dat (Y, its definition is not valid))');
  });

  it('reads parts in all turns, and reports what has no place', () => {
    const text = [
      '0 Untitled', '0 Name: garden house.ldr', '0 Author: Somebody', '0 BFC CERTIFY CCW', '',
      // 2 x 4 bricks around a square, each a quarter turn further.
      line('3001.dat', [40, -24, 20], 0, 4),
      line('3001.DAT', [100, -24, 40], 1, 1),
      line('3001p01.dat', [80, -24, 100], 2, 14).replaceAll(' ', '\t'),
      `  ${line('3001.dat', [20, -24, 80], 3, '0x2FF8800')}  `,
      '0 STEP',
      '0 // a comment', '0 !LEOCAD GROUP BEGIN x',
      line('3069b.dat', [40, -32, 10], 0, 9999),
      line('door.ldr', [70, -24, 50], 1, 15),
      '0 ROTSTEP 10 20 30 ABS',
      // Nothing of this has a place.
      line('30136.dat', [0, -100, 0]),
      line('30136.dat', [0, -200, 0]),
      '1 4 40 -80 20 0.7071 0 -0.7071 0 1 0 0.7071 0 0.7071 3001.dat',
      '1 4 40 -80 20 1 0 0 0 0 -1 0 1 0 3001.dat',
      '1 4 40 -80 20 -1 0 0 0 1 0 0 0 1 3001.dat',
      '1 4 40 -80 20 2 0 0 0 1 0 0 0 1 3001.dat',
      line('3001.dat', [45, -80, 20]),
      line('3001.dat', [40, -83, 20]),
      line('3003.dat', [40, -24, 20]),
      '2 24 0 0 0 1 1 1', '4 16 0 0 0 1 0 0 1 1 0 0 1 0', '1 4 0 0 0 what', 'garbage',
    ];
    const mpd = ['0 FILE garden house.ldr', ...text, '0 NOFILE', '0 FILE Door.ldr', '0 A door', line('3005.dat', [0, 0, 0], 0, 16), line('3005.dat', [0, -24, 0], 0, 2), '0 FILE nobody.ldr', line('3005.dat', [0, 0, 0])].join('\r\n');
    const result = importLdraw(mpd, BUILTIN);
    expect(result.build).toEqual({
      id: 'garden-house', name: 'garden house',
      pieces: [
        { id: 'p1', brick: 'brick-2x4', pos: [0, 0, 0], rot: 3 },
        { id: 'p2', brick: 'brick-2x4', pos: [4, 0, 0], color: 1 },
        { id: 'p3', brick: 'brick-2x4', pos: [2, 4, 0], rot: 1, color: 14 },
        { id: 'p4', brick: 'brick-2x4', pos: [0, 2, 0], rot: 2, color: DIRECT + 0xff8800 },
        { id: 'p5', brick: 'tile-1x2', pos: [1, 0, 3], rot: 3 },
        { id: 'p6', build: 'a-door-white', pos: [3, 2, 0], rot: 1 },
      ],
      steps: [{ pieces: ['p1', 'p2', 'p3', 'p4'] }, { pieces: ['p5', 'p6'] }],
    });
    // Its first brick has the colour that the line in the house gives to the door.
    expect(result.builds).toEqual([{
      id: 'a-door-white', name: 'A door White',
      pieces: [{ id: 'p1', brick: 'brick-1x1', pos: [0, 0, 0], rot: 3, color: 15 }, { id: 'p2', brick: 'brick-1x1', pos: [0, 0, 3], rot: 3, color: 2 }],
    }]);
    check(result);
    expect(result.report).toMatchObject({
      pieces: 7, skipped: 9,
      reasons: { unknown: 2, turned: 2, mirrored: 1, stretched: 1, 'off-grid': 2, overlap: 1, drawing: 2, unreadable: 2 },
      colors: [{ color: '9999', count: 1 }], unused: ['nobody.ldr'],
    });
    expect(result.report.parts).toContainEqual({ reason: 'unknown', part: '30136.dat', count: 2 });
    expect(result.report.parts).toContainEqual({ reason: 'overlap', part: '3003.dat', count: 1 });
    expect(result.report.summary).toMatch(/^7 bricks placed, 9 parts left out\nno such brick here: 2 \(2 x 30136\.dat\)\n/);
  });

  it('reads a plain file with one part, wherever its grid lies', () => {
    for (const at of [[0, 0, 0], [3.5, -7, 1000], [-10, 8, 10.001]] as Vec3[]) {
      const { build, report } = importLdraw(line('3005.dat', at, 0, 16), BUILTIN, { name: 'One' });
      // 16 is the colour of nothing here, so that the brick has its own.
      expect(build).toEqual({ id: 'one', name: 'One', pieces: [{ id: 'p1', brick: 'brick-1x1', pos: [0, 0, 0], rot: 3 }] });
      expect(report.summary).toBe('1 brick placed, nothing left out');
    }
  });

  it('takes the grid that suits most bricks', () => {
    const text = file(line('3005.dat', [5, 0, 5]), line('3005.dat', [10, 0, 10]), line('3005.dat', [30, 0, 10]), line('3005.dat', [50, 0.2, 10]));
    const { build, report } = importLdraw(text, BUILTIN);
    expect(build.pieces.map((p) => [p.id, ...p.pos])).toEqual([['p2', 0, 0, 0], ['p3', 1, 0, 0], ['p4', 2, 0, 0]]);
    expect(report.reasons).toEqual({ 'off-grid': 1 });
  });

  it('counts what is missing in a model each time that the model is used', () => {
    const text = file(
      '0 FILE a.ldr', line('b.ldr', [0, 0, 0]), line('b.ldr', [100, 0, 0]), line('empty.ldr', [0, 0, 0]),
      '0 FILE b.ldr', line('3005.dat', [0, 0, 0]), line('c.ldr', [20, 0, 0]), line('c.ldr', [40, 0, 0]),
      '0 FILE c.ldr', line('3005.dat', [0, 0, 0]), line('strange.dat', [0, 0, 0]),
      '0 FILE empty.ldr', line('strange.dat', [0, 0, 0]),
      '0 FILE strange.dat', '0 A strange part', '4 16 0 0 0 1 0 0 1 1 0 0 1 0',
    );
    const { report } = importLdraw(text, BUILTIN);
    expect(report).toMatchObject({ pieces: 6, parts: [{ reason: 'unknown', part: 'strange.dat', description: 'A strange part', count: 5 }] });
  });

  it('takes a model apart that is mirrored or in the way of others', () => {
    const text = file(
      '0 FILE a.ldr', line('3005.dat', [10, 0, 10]),
      // Its mirrored brick is no longer mirrored then; the other one is.
      '1 4 40 0 0 -1 0 0 0 1 0 0 0 1 b.ldr', line('c.ldr', [0, 0, 0]),
      '0 FILE b.ldr', '1 4 10 0 10 -1 0 0 0 1 0 0 0 1 3005.dat', line('3005.dat', [-10, 0, 10]),
      '0 FILE c.ldr', line('3005.dat', [10, 0, 10], 0, 1), line('3005.dat', [10, 0, 30], 0, 2),
    );
    const { build, builds, report } = importLdraw(text, BUILTIN);
    expect(builds).toEqual([]);
    expect(build.pieces.map(({ brick, pos, color }) => [brick, pos, color])).toEqual([['brick-1x1', [0, 0, 0], undefined], ['brick-1x1', [1, 0, 0], undefined], ['brick-1x1', [0, 1, 0], 2]]);
    expect(report.reasons).toEqual({ mirrored: 1, overlap: 1 });
    expect(report.notes.join()).toMatch(/b\.ldr does not fit the grid.*c\.ldr does not fit in as a whole/);
  });

  it('takes known parts that are in the file as well, but no broken bricks', () => {
    const text = file(
      '0 FILE a.ldr', line('3005.dat', [0, 0, 0]), line('glowbricks-x.dat', [0, 0, 0]),
      '0 FILE 3005.dat', '0 Brick 1 x 1', '4 16 0 0 0 1 0 0 1 1 0 0 1 0',
      '0 FILE glowbricks-x.dat', '0 X', '0 !GLOWBRICKS brick {"id":"x","name":"X","size":[1,1,1],"color":4,"accent":4,"parts":[{"id":"a","kind":"box","pos":[0,0,0],"size":[99,1,1],"color":"main"}]}',
    );
    const { build, bricks, report } = importLdraw(text, BUILTIN);
    expect([build.pieces.length, bricks]).toEqual([1, []]);
    expect(report.parts).toEqual([{ reason: 'unknown', part: 'glowbricks-x.dat', description: 'X, its definition is not valid', count: 1 }]);
  });
});

describe('large and hostile files', () => {
  /** A chain of models, each with a brick and the next model beside it. */
  const chain = (n: number, twice = false) => file(...Array.from({ length: n }, (_, i) => [
    `0 FILE m${i}.ldr`, line('3024.dat', [10, -8 * i, 10]),
    ...(i + 1 < n ? [line(`m${i + 1}.ldr`, [0, 0, 0]), ...(twice ? ['1 4 0 0 0 0.6 0 -0.8 0 1 0 0.8 0 0.6 ' + `m${i + 1}.ldr`] : [])] : []),
  ].join('\n')));
  const plates = (n: number, step = 0) => Array.from({ length: n }, (_, i) =>
    [line('3024.dat', [10 + 20 * (i % 50), -8 * Math.floor(i / 2500), 10 + 20 * (Math.floor(i / 50) % 50)]), ...(step && i % step === step - 1 ? ['0 STEP'] : [])]).flat();

  it('leaves out models that include each other', () => {
    const text = file('0 FILE a.ldr', line('3005.dat', [0, 0, 0]), line('b.ldr', [20, 0, 0]), line('a.ldr', [40, 0, 0]), '0 FILE b.ldr', line('3005.dat', [0, 0, 0]), line('A.ldr', [20, 0, 0]));
    const { build, report } = importLdraw(text, BUILTIN);
    expect(build.pieces).toHaveLength(2);
    expect(report).toMatchObject({ pieces: 2, reasons: { cycle: 2 } });
  });

  it('keeps to the depth that builds can have, without losing a brick', () => {
    const result = importLdraw(chain(20), BUILTIN);
    expect(result.report).toMatchObject({ pieces: 20, skipped: 0 });
    check(result);
    expect(() => importLdraw(chain(51), BUILTIN)).toThrow('more than 50 levels deep');
    expect(() => importLdraw(chain(LDRAW_LIMITS.sections), BUILTIN)).toThrow('more than 50 levels deep');
  });

  it('does not follow models that double on each level', () => {
    const { build, report } = importLdraw(chain(40, true), BUILTIN);
    expect(build.pieces.length).toBeGreaterThan(0);
    expect(report.reasons['too-many']).toBeGreaterThan(1e6);
  });

  it('makes one build for each colour of a model, but not without end', () => {
    const cars = (n: number, parts: number) => file(
      '0 FILE a.ldr', ...Array.from({ length: n }, (_, i) => line('car.ldr', [0, -24 * i, 0], 0, `0x2${i.toString(16).padStart(6, '0')}`)),
      '0 FILE car.ldr', ...Array.from({ length: parts }, () => line('3005.dat', [0, 0, 0], 0, 16)),
    );
    const { builds } = importLdraw(cars(3, 1), BUILTIN);
    expect(builds.map((b) => [b.name, b.pieces[0].color])).toEqual([0, 1, 2].map((n) => [`car #00000${n}`, DIRECT + n]));
    expect(() => importLdraw(cars(1000, 1000), BUILTIN)).toThrow('too many colours');
  });

  it('stops early at what would fill the memory or the library', () => {
    const { sections, builds, placed, bricks } = LDRAW_LIMITS;
    const quick = (text: string, message: string) => {
      const start = performance.now();
      expect(() => importLdraw(text, BUILTIN)).toThrow(LdrawError);
      expect(() => importLdraw(text, BUILTIN)).toThrow(message);
      expect(performance.now() - start).toBeLessThan(6000);
    };
    quick('0 FILE x\n'.repeat(3_000_000), `more than ${sections} models and parts`);
    const colors = Array.from({ length: builds + 1 }, (_, i) => line('car.ldr', [0, -8 * (i % 200), 20 * Math.floor(i / 200)], 0, `0x2${i.toString(16).padStart(6, '0')}`));
    quick(file('0 FILE a.ldr', ...colors, '0 FILE car.ldr', line('3024.dat', [0, 0, 0], 0, 16)), `more than ${builds} models`);
    quick(`${line('3024.dat', [0, 0, 0])}\n`.repeat(placed + 1), `more than ${placed} parts`);
    const brick = (i: number) => `0 FILE b${i}.dat\n0 !GLOWBRICKS brick {"id":"b${i}","name":"B","size":[1,1,1],"color":4,"accent":4,"parts":[{"id":"a","kind":"box","pos":[0,0,0],"size":[1,1,1],"color":"main"}]}`;
    quick(file('0 FILE a.ldr', line('3024.dat', [0, 0, 0]), ...Array.from({ length: bricks + 1 }, (_, i) => brick(i))), `more than ${bricks} bricks`);
  });

  it('imports the largest flat model that is allowed', () => {
    const n = LDRAW_LIMITS.placed;
    // 128 x 128 plates in each layer, all in place: 31 layers.
    const text = Array.from({ length: n }, (_, i) => line('3024.dat', [10 + 20 * (i % 128), -8 * Math.floor(i / 16_384), 10 + 20 * (Math.floor(i / 128) % 128)])).join('\n');
    const { report, builds, build } = importLdraw(text, BUILTIN);
    expect(report).toMatchObject({ pieces: n, skipped: 0 });
    expect(builds.length).toBeLessThanOrEqual(500);
    expect(build.pieces).toHaveLength(builds.length);
  }, 60_000);

  it('divides a model with too many pieces by height or by its steps', () => {
    const flat = importLdraw(file(...plates(6000)), BUILTIN, { name: 'Tower' });
    // Layers of 2500, 2500 and 1000 plates: one of 2500 needs two builds, and what is left of the second goes with the third.
    expect(flat.builds.map((b) => b.pieces.length)).toEqual([2000, 500, 2000, 1500]);
    expect(flat.builds.map((b) => b.id)).toEqual([1, 2, 3, 4].map((n) => `tower-part-${n}`));
    expect(flat.report).toMatchObject({ pieces: 6000, skipped: 0 });
    expect(flat.build.steps).toBeUndefined();
    check(flat);
    const steps = importLdraw(file(...plates(6000, 900)), BUILTIN);
    expect(steps.builds.map((b) => [b.pieces.length, b.steps?.length])).toEqual([[1800, 2], [1800, 2], [1800, 2], [600, undefined]]);
    expect(steps.build.steps).toEqual([1, 2, 3, 4].map((n) => ({ pieces: [`p${n}`] })));
    check(steps);
    const deep = importLdraw(file('0 FILE a.ldr', ...plates(6000), line('m0.ldr', [0, -100 * 8, 0]), chain(6)), BUILTIN);
    expect(deep.report).toMatchObject({ pieces: 6006, skipped: 0 });
    check(deep);
  });

  it('refuses what is too large or has nothing in it', () => {
    const bad = (text: string, options = {}) => () => importLdraw(text, BUILTIN, options);
    expect(bad(line('3005.dat', [0, 0, 0]), { maxLength: 10 })).toThrow('more than 10 characters');
    expect(bad(file(line('3005.dat', [0, 0, 0]), line('3005.dat', [LIMITS.buildExtent[0] * 20, 0, 0])))).toThrow('129 x 1 x 3 large');
    expect(bad('')).toThrow('The file has no parts');
    expect(bad(line('nothing.dat', [0, 0, 0]))).toThrow('1 x nothing.dat');
    expect(bad('PK\u0003\u0004 \u0000')).toThrow(LdrawError);
  });

  it('is not misled by names and values that mean something in JavaScript', () => {
    const text = file(
      '0 FILE __proto__', '0 !GLOWBRICKS build {"id":"__proto__","name":"constructor","__proto__":{"x":1}}',
      '0 !GLOWBRICKS {"id":"constructor","glow":7,"effect":"toString","color":"red","glowColor":1e99,"__proto__":{"glow":1}}', line('3005.dat', [0, 0, 0]),
      '0 !GLOWBRICKS {"id":"constructor"}', line('3005.dat', [20, 0, 0]), `0 !GLOWBRICKS ${'['.repeat(100_000)}`, line('constructor', [0, 0, 0]), line('__proto__', [0, 0, 0]),
      '1 4 NaN Infinity 1e300 1 0 0 0 1 0 0 0 1 3005.dat',
    );
    const { build, report } = importLdraw(text, BUILTIN);
    expect(build).toEqual({ id: 'constructor', name: 'constructor', pieces: [{ id: 'constructor', brick: 'brick-1x1', pos: [0, 0, 0], rot: 3 }, { id: 'p2', brick: 'brick-1x1', pos: [1, 0, 0], rot: 3 }] });
    expect(report.reasons).toEqual({ unknown: 1, cycle: 1, unreadable: 1 });
  });

  it('reads many models and many equal names in a moment', () => {
    const n = 4900;
    const text = file('0 FILE a.ldr', ...Array.from({ length: n }, (_, i) => line(`m${i}.ldr`, [20 * (i % 100), -8 * Math.floor(i / 10_000), 20 * (Math.floor(i / 100) % 100)])),
      ...Array.from({ length: n }, (_, i) => file(`0 FILE m${i}.ldr`, '0 The same name', line('3024.dat', [0, 0, 0]), line(`unknown${i}.dat`, [0, 0, 0]))));
    const start = performance.now();
    const { report, builds } = importLdraw(text, BUILTIN);
    expect(report).toMatchObject({ pieces: n, skipped: n });
    expect(new Set(builds.map((b) => b.id)).size).toBe(builds.length);
    expect(performance.now() - start).toBeLessThan(10_000);
  });
});
