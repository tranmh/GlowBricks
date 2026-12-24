import { describe, expect, it } from 'vitest';
import {
  analyseBuild,
  BASIC_BRICKS,
  BUILD_PRESETS,
  BUILTIN,
  BUILTIN_BRICKS,
  brickOf,
  checkBuild,
  compileBrick,
  createCatalog,
  isBuiltin,
  occupiedCells,
  PRESET_STORIES,
  reading,
  renderBuild,
  sceneSeconds,
  SPECIAL_BRICKS,
  stepWarnings,
  UNSAVED,
  validateBrick,
  validateStory,
  type BrickDef,
  type BuildDef,
  type Library,
  type Piece,
  type Vec3,
} from '../src/engine/index.js';

// The rules for everything that ships. They hold for whatever presets exist; the last tests make sure
// that the rules notice a bad one, also while the lists are still short.

function brickProblems(def: BrickDef, lib: Library): string[] {
  const out = validateBrick(def);
  const { studs, sockets, size } = compileBrick(def);
  if (!studs.length && !sockets.length) out.push('has neither studs nor sockets');
  if (def.mirror !== undefined) {
    const partner = lib.brick(def.mirror);
    if (partner?.mirror !== def.id) out.push(`its mirror partner "${def.mirror}" does not name it in return`);
    else {
      const cells = (d: BrickDef) => occupiedCells(compileBrick(d));
      const flipped = cells(def).map(([x, y, z]) => [size[0] - 1 - x, y, z]);
      if (flipped.map(String).sort().join() !== cells(partner).map(String).sort().join()) {
        out.push(`is not the mirror image of "${def.mirror}"`);
      }
    }
  }
  return out;
}

const SPECIAL = new Set(SPECIAL_BRICKS.map((b) => b.id));

function buildProblems(def: BuildDef, lib: Library, special: ReadonlySet<string> = SPECIAL): string[] {
  // Covers steps that do not partition the pieces, overlaps and missing references.
  const { problems, warnings } = checkBuild(def, lib);
  const out = [...problems, ...warnings];
  const { pieces, size, origin } = analyseBuild(def, lib);
  if (origin.some((v) => v !== 0)) out.push('is not at the origin');
  if (def.pieces.length < 30 || def.pieces.length > 250) out.push(`has ${def.pieces.length} own pieces, not 30 to 250`);
  if (pieces.length > 600) out.push(`has ${pieces.length} bricks in all, more than 600`);
  if (size.some((s, a) => s > [32, 32, 64][a])) out.push(`is ${size.join(' x ')}, more than 32 x 32 x 64`);
  if (new Set(pieces.map((p) => p.color)).size < 3) out.push('has fewer than 3 colours');
  if (!pieces.some((p) => p.glow > 0 || brickOf(lib, p.brickId).parts.some((part) => (part.glow ?? 0) > 0))) out.push('nothing glows');
  if (!pieces.some((p) => special.has(p.brickId))) out.push('has no special brick');
  // For `def.steps`, or else the automatic steps.
  out.push(...stepWarnings(def, lib));
  return out;
}

describe('bricks', () => {
  it('there are 20 special bricks', () => {
    expect(SPECIAL_BRICKS).toHaveLength(20);
  });

  it('are valid, and each can be connected to something', () => {
    expect(BUILTIN_BRICKS.flatMap((b) => brickProblems(b, BUILTIN).map((p) => `${b.id}: ${p}`))).toEqual([]);
  });

  it('have ids of their own', () => {
    const ids = BUILTIN_BRICKS.map((b) => b.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(isBuiltin('brick', 'block-2x4')).toBe(true);
    expect(isBuiltin('brick', UNSAVED)).toBe(false);
  });

  it('include the basics from 1x1 to 2x8, and larger plates', () => {
    const ids = new Set(BASIC_BRICKS.map((b) => b.id));
    for (const size of ['1x1', '1x2', '1x3', '1x4', '1x6', '1x8', '2x2', '2x3', '2x4', '2x6', '2x8']) {
      expect(ids).toContain(`block-${size}`);
      expect(ids).toContain(`plate-${size}`);
    }
    expect(BUILTIN.brick('plate-8x8')!.size).toEqual([8, 8, 1]);
    expect(compileBrick(BUILTIN.brick('tile-2x4')!).studs).toEqual([]);
    expect(compileBrick(BUILTIN.brick('block-2x4')!).studs).toHaveLength(8);
    expect(compileBrick(BUILTIN.brick('slope-2x2')!).studs).toEqual([[0, 1, 1], [1, 1, 1]]);
    expect(compileBrick(BUILTIN.brick('arch-4x1')!).sockets).toEqual([[0, 0, 0], [3, 0, 0], [1, 0, 3], [2, 0, 3]]);
  });
});

describe('builds', () => {
  it('there are 20 builds', () => {
    expect(BUILD_PRESETS).toHaveLength(20);
  });

  it('follow the rules', () => {
    const all = [...BUILTIN.builds()];
    expect(all.map((b) => b.id)).toEqual(BUILD_PRESETS.map((p) => p.id));
    expect(all.flatMap((b) => buildProblems(b, BUILTIN).map((p) => `${b.id}: ${p}`))).toEqual([]);
  });

  for (const { id } of BUILD_PRESETS) {
    it(`${id} looks as before`, () => {
      expect(renderBuild(BUILTIN.build(id)!, BUILTIN)).toMatchSnapshot();
    });
  }
});

describe('stories', () => {
  it('there are 3 stories', () => {
    expect(PRESET_STORIES).toHaveLength(3);
  });

  it('are valid', () => {
    expect(PRESET_STORIES.flatMap((s) => validateStory(s, BUILTIN).map((p) => `${s.id}: ${p}`))).toEqual([]);
  });

  // The reader speaks the caption and then the lines, one after the other. A line must not appear before its turn.
  it('show each speech bubble when the voice gets to it, in scenes of at most 15 seconds', () => {
    const problems = PRESET_STORIES.flatMap((story) =>
      story.scenes.flatMap((scene, i) => {
        const where = `${story.id} scene ${i + 1}`;
        const out: string[] = [];
        let free = reading(scene.caption);
        for (const say of scene.actions.filter((a) => a.do === 'say').sort((a, b) => a.at - b.at)) {
          if (say.at < free - 1e-6) out.push(`${where}: "${say.text}" at ${say.at}, but the voice is busy until ${free.toFixed(2)}`);
          free = say.at + reading(say.text);
        }
        if (sceneSeconds(scene) > 15) out.push(`${where}: takes ${sceneSeconds(scene).toFixed(1)} seconds`);
        return out;
      }),
    );
    expect(problems).toEqual([]);
  });
});

describe('the rules themselves', () => {
  const lamp: BrickDef = {
    id: 'lamp',
    name: 'Lamp',
    size: [1, 1, 1],
    color: '#ffffff',
    accent: '#ffffff',
    parts: [{ id: 'body', kind: 'box', pos: [0, 0, 0], size: [2, 2, 1], color: 'main', glow: 1 }],
  };
  const lib = createCatalog({ bricks: [lamp] }, BUILTIN);
  const special = new Set(['lamp']);
  // A row of 30 plates in two colours with a lamp on the first.
  const row: Piece[] = Array.from({ length: 30 }, (_, i) => ({
    id: `p${i}`,
    brick: 'plate-1x1',
    pos: [i, 0, 0] as Vec3,
    color: i % 2 ? '#ff0000' : '#00ff00',
  }));
  const good: BuildDef = { id: 'good', name: 'Good', pieces: [...row, { id: 'l', brick: 'lamp', pos: [0, 0, 1] }] };
  const problems = (pieces: Piece[], more: Partial<BuildDef> = {}) => buildProblems({ ...good, pieces, ...more }, lib, special).join('\n');

  it('accept a good build', () => {
    expect(problems(good.pieces)).toBe('');
  });

  it('notice bad ones', () => {
    expect(problems([...good.pieces, { id: 'x', brick: 'plate-1x1', pos: [5, 5, 5] }])).toContain('1 loose piece');
    expect(problems([...good.pieces, { id: 'x', brick: 'plate-1x1', pos: [3, 0, 0] }])).toContain('overlap');
    expect(problems([...good.pieces, { id: 'x', brick: 'plate-1x1', pos: [32, 0, 0] }])).toContain('more than 32');
    expect(problems(good.pieces.slice(1))).toMatch(/not at the origin|loose/);
    expect(problems(good.pieces.slice(0, 10))).toContain('own pieces');
    expect(problems(row)).toMatch(/fewer than 3 colours\nnothing glows\nhas no special brick/);
    expect(problems(good.pieces, { steps: [{ pieces: ['l'] }] })).toContain('In no step');
    const rest = row.map((p) => p.id);
    expect(problems(good.pieces, { steps: [{ pieces: rest }, { pieces: ['l'] }] })).toBe('');
    expect(problems(good.pieces, { steps: [{ pieces: ['l'] }, { pieces: rest }] })).toBe('Step 1 (step: 0): nothing holds l yet');
  });

  it('notice bad bricks', () => {
    const cylinder: BrickDef = { ...lamp, parts: [{ ...lamp.parts[0], kind: 'cylinder', tip: 'side' }] };
    expect(brickProblems(cylinder, lib)).toEqual(['has neither studs nor sockets']);
    expect(brickProblems({ ...lamp, mirror: 'block-1x1' }, lib)[0]).toContain('in return');
    const left = BUILTIN.brick('wedge-2x4-left')!;
    const wrong = createCatalog({ bricks: [{ ...left, id: 'b', mirror: 'a' }] });
    expect(brickProblems({ ...left, id: 'a', mirror: 'b' }, wrong)).toEqual(['is not the mirror image of "b"']);
  });
});
