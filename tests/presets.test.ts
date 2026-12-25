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
  INSTRUCTIONS,
  LAYER_HEIGHT,
  toHex,
  LDRAW_FILES,
  ldrawColor,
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
  type Color,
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
  it('there are 22 special bricks, one of them classic', () => {
    expect(SPECIAL_BRICKS).toHaveLength(22);
    expect(SPECIAL_BRICKS.filter((b) => b.classic).map((b) => b.id)).toEqual(['wheel']);
  });

  it('have a real part for each basic brick that is not classic', () => {
    const real = BASIC_BRICKS.filter((b) => !b.classic).map((b) => b.id);
    expect(Object.keys(LDRAW_FILES).sort()).toEqual([...real].sort());
    const files = Object.values(LDRAW_FILES);
    expect(new Set(files).size).toBe(files.length);
  });

  it('are as high as real ones: 3 layers for a brick, 1 for a plate', () => {
    const sizes = Object.fromEntries(BASIC_BRICKS.map((b) => [b.id, b.size.join('x')]));
    expect(sizes).toMatchObject({
      'brick-2x4': '2x4x3', 'plate-2x4': '2x4x1', 'tile-2x4': '2x4x1', 'round-brick-4x4': '4x4x3', 'round-plate-1x1': '1x1x1', 'slope-brick-1x3': '1x3x3', 'slope-brick-down-2x2': '2x2x3',
      'cone-brick-1x1': '1x1x3', 'cone-brick-2x2': '2x2x6', 'cone-brick-4x4': '4x4x6', 'dome-brick-2x2': '2x2x3', 'dome-brick-4x4': '4x4x5', 'arch-brick-6x1': '6x1x3', 'arch-brick-6x1-high': '6x1x6',
      // Files of the user have these.
      'block-2x4': '2x4x2', 'slope-2x2': '2x2x2', 'round-1x1': '1x1x2', 'cone-4x4': '4x4x8', 'dome-4x4': '4x4x4', 'arch-6x1': '6x1x6',
    });
  });

  it('keep the old families for old models only', () => {
    const families = new Set(BASIC_BRICKS.filter((b) => b.classic).map((b) => b.id.replace(/-\d.*/, '')));
    expect([...families]).toEqual(['block', 'slope', 'slope-down', 'round', 'cone', 'dome', 'arch']);
    // The table of the instructions does not offer them.
    const table = INSTRUCTIONS.slice(INSTRUCTIONS.indexOf('BRICKS (width'));
    expect(table).toMatch(/^ {2}brick +3 high/m);
    expect(table).not.toMatch(/^ {2}(block|slope|slope-down|round|cone|dome|arch|wheel) /m);
    expect(table).toMatch(/exist only for old models/);
  });

  it('from before there were codes show their old colours', () => {
    // Main colour, second colour, then those of parts that cannot be painted.
    const special: Record<string, string> = {
      'glow-gem': '#20d8ff #ffb400', flame: '#ff5a00 #ffd000', star: '#ffcc00 #c98a00', heart: '#ff2d55 #ff2d55', eye: '#8bd44a #101018 #f7f7f2',
      lantern: '#ffc040 #2b2d3a', beacon: '#ff2020 #aab0c0 #2b2d3a', wheel: '#ffb400 #23252f', propeller: '#ff4b3a #4a5164', thruster: '#ff7a00 #4a4f63 #ffd23a',
      fin: '#ff3b30 #f7f7f2', horn: '#fff2c0 #a9743f', 'spike-ridge': '#2fa84f #ffb400', crown: '#ffb400 #ff2d55', window: '#f7f7f2 #ffd060',
      door: '#a0622d #f7f7f2 #ffb400', cockpit: '#ff4b3a #38d6ff #f7f7f2', flower: '#ff5fa8 #ffd23a #2fa84f #2fa84f', 'tree-top': '#2fa84f #ffb400', antenna: '#ff3b30 #aab0c0',
    };
    const classic: Record<string, string> = {
      block: '#e53935', slope: '#fb8c00', 'slope-down': '#fb8c00', round: '#8e44ff', cone: '#ff4090', dome: '#20c0e0', arch: '#a1887f',
    };
    // Plates, tiles and wedges are real parts and have the codes of today.
    const old = BUILTIN_BRICKS.filter((b) => b.classic || b.id in special);
    const shown = old.map((b) => [b.id, [b.color, b.accent, ...b.parts.map((p) => p.color).filter((c) => c !== 'main' && c !== 'accent')].map(toHex).join(' ')]);
    expect(shown).toEqual(old.map((b) => [b.id, special[b.id] ?? `${classic[b.id.replace(/-\d.*/, '')]} #f2f2f2`]));
    expect(old).toHaveLength(20 + 11 + 8 + 5 + 3 + 3 + 2 + 4);
  });

  it('of today have codes as colours', () => {
    const today = BUILTIN_BRICKS.filter((b) => !b.classic && (BASIC_BRICKS.includes(b) || b.id.startsWith('wheel-')));
    for (const { id, color, accent, parts } of today) {
      for (const c of [color, accent, ...parts.map((p) => p.color)]) if (c !== 'main' && c !== 'accent') expect(ldrawColor(c), `${id}: ${c}`).toBeDefined();
    }
  });

  it('have wheels that are as wide as they are high', () => {
    for (const [id, cells] of [['wheel-small', 2], ['wheel-big', 4]] as const) {
      const { size } = BUILTIN.brick(id)!.parts.find((p) => p.kind === 'ring')!;
      expect([size[1] / 2, size[2] * LAYER_HEIGHT]).toEqual([cells, cells]);
    }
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

/** What is wrong with a brick in a preset. Its colours count only if a part shows them; without any it has those of its kind. */
function notOfToday(brick: string, color?: Color, accent?: Color): string[] {
  const def = BUILTIN.brick(brick)!;
  const shown = new Set(def.parts.map((p) => p.color));
  const out = def.classic ? [`${brick} is classic`] : [];
  if (shown.has('main') && !ldrawColor(color ?? def.color)) out.push(`${brick} has no code as color`);
  if (shown.has('accent') && !ldrawColor(accent ?? def.accent)) out.push(`${brick} has no code as accent`);
  return out;
}

describe('builds', () => {
  it('there are 20 builds', () => {
    expect(BUILD_PRESETS).toHaveLength(20);
  });

  it('follow the rules', () => {
    const all = [...BUILTIN.builds()];
    expect(all.map((b) => b.id)).toEqual(BUILD_PRESETS.map((p) => p.id));
    expect(all.flatMap((b) => buildProblems(b, BUILTIN).map((p) => `${b.id}: ${p}`))).toEqual([]);
  });

  it('are made of the bricks of today, in LDraw colours', () => {
    const problems = [...BUILTIN.builds()].flatMap((b) => analyseBuild(b, BUILTIN).pieces.flatMap((p) => notOfToday(p.brickId, p.color, p.accent).map((what) => `${b.id} ${p.path}: ${what}`)));
    expect(problems).toEqual([]);
    expect(notOfToday('block-2x4', 4)).toEqual(['block-2x4 is classic']);
    expect(notOfToday('eye', 4)).toEqual(['eye has no code as accent']);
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

  it('have actors of today, in LDraw colours', () => {
    const problems = PRESET_STORIES.flatMap((s) => s.scenes.flatMap((scene, i) =>
      scene.actors.flatMap((a) => (a.brick === undefined ? [] : notOfToday(a.brick, a.color, a.accent)).map((what) => `${s.id} scene ${i + 1} ${a.id}: ${what}`))));
    expect(problems).toEqual([]);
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
