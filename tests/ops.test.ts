import { describe, expect, it } from 'vitest';
import {
  analyseBuild,
  applyBrickOps,
  applyBuildOps,
  applyStoryOps,
  autoSteps,
  BASIC_BRICKS,
  brickOf,
  BUILD_OPS,
  BUILTIN,
  Builder,
  checkBuild,
  compileBrick,
  createCatalog,
  docDigest,
  earlyPieces,
  EXAMPLE_OPS,
  INSTRUCTIONS,
  LIMITS,
  occupiedCells,
  playbackSteps,
  resolveBuild,
  turnBrick,
  type BrickDef,
  type BrickOp,
  type BuildDef,
  type BuildOp,
  type Color,
  type Library,
  type Part,
  type Piece,
  type StoryDef,
  type Turn,
  type Vec3,
} from '../src/engine/index.js';
import { withLimits } from './limits.js';

const TURNS: Turn[] = [0, 1, 2, 3];
const build = (pieces: Piece[], more: Partial<BuildDef> = {}): BuildDef => ({ id: 'b', name: 'B', pieces, ...more });
const piece = (id: string, what: string, pos: Vec3, rot: Turn = 0, more: Partial<Piece> = {}): Piece => ({
  id,
  ...(what.startsWith('@') ? { build: what.slice(1) } : { brick: what }),
  pos,
  ...(rot ? { rot } : {}),
  ...more,
});
const lib = (builds: BuildDef[] = [], bricks: BrickDef[] = []) => createCatalog({ builds, bricks }, BUILTIN);

function freeze<T>(value: T): T {
  if (value && typeof value === 'object' && !Object.isFrozen(value)) {
    Object.freeze(value);
    Object.values(value).forEach(freeze);
  }
  return value;
}

/** Applies ops to a frozen build and checks that the normalised ops give the same on another machine. */
function apply(def: BuildDef, ops: BuildOp[], l: Library = lib(), lastId?: number) {
  freeze(def);
  const result = applyBuildOps(def, freeze(ops), l, { lastId });
  const again = applyBuildOps(JSON.parse(JSON.stringify(def)) as BuildDef, JSON.parse(JSON.stringify(result.ops)) as BuildOp[], l, { lastId });
  expect(docDigest(again.item)).toBe(docDigest(result.item));
  expect(again.lastId).toBe(result.lastId);
  expect(again.item).toStrictEqual(result.item);
  expect(again.ops).toStrictEqual(result.ops);
  expect(again.created).toEqual(result.created);
  return result;
}
const run = (def: BuildDef, ops: BuildOp[], l?: Library) => apply(def, ops, l).item;
const short = (def: BuildDef) => def.pieces.map((p) => [p.build ?? p.brick, p.pos.join(), p.rot ?? 0]);
const refusal = (def: BuildDef, op: BuildOp | BuildOp[], l: Library = lib()): string => {
  try {
    applyBuildOps(freeze(def), [op].flat(), l);
  } catch (error) {
    return (error as Error).message;
  }
  return 'not refused';
};

/** Each occupied cell with the look of what is there. */
function world(def: BuildDef, l: Library): string[] {
  return resolveBuild(def, l)
    .pieces.flatMap(({ brickId, pos, rot, color, accent, glow, glowColor, effect }) =>
      occupiedCells(turnBrick(compileBrick(brickOf(l, brickId)), rot)).map(([x, y, z]) =>
        [x + pos[0], y + pos[1], z + pos[2], brickId, rot, color, accent, glow, glowColor, effect].join(),
      ),
    )
    .sort();
}

const EMPTY = build([]);

describe('add', () => {
  it('drops, puts on top of a piece, or places exactly', () => {
    const { item, ops, created, summary, size } = apply(EMPTY, [
      { op: 'add', brick: 'block-2x4', at: [0, 0] },
      { op: 'add', brick: 'plate-1x1', at: [1, 3], color: 'red' },
      { op: 'add', brick: 'plate-1x1', at: [0, 0], on: 'p2', id: 'top' },
      { op: 'add', brick: 'block-1x2', at: [-3, 0, 0], rot: 1, glow: 0.5, effect: 'pulse' },
    ]);
    expect(short(item)).toEqual([['block-2x4', '0,0,0', 0], ['plate-1x1', '1,3,2', 0], ['plate-1x1', '1,3,3', 0], ['block-1x2', '-3,0,0', 1]]);
    expect(ops[2]).toEqual({ op: 'add', brick: 'plate-1x1', at: [1, 3, 3], rot: 0, id: 'top' });
    expect(ops[1]).toMatchObject({ color: 4, id: 'p2' });
    expect(created).toEqual(['p1', 'p2', 'top', 'p3']);
    expect(summary).toBe('added 4 pieces');
    expect(size).toEqual([5, 4, 4]);
  });

  it('refuses with the number of the op and the pieces', () => {
    const one = build([piece('a', 'block-2x2', [0, 0, 0])]);
    expect(refusal(one, [{ op: 'add', brick: 'plate-1x1', at: [5, 5] }, { op: 'add', brick: 'block-1x1', at: [1, 1, 1] }])).toBe(
      'Op 2 (add): the new block-1x1 would overlap a (block-2x2) at (1, 1, 1)',
    );
    expect(refusal(one, { op: 'add', brick: 'gone', at: [0, 0] })).toContain('no brick "gone"');
    expect(refusal(one, { op: 'add', brick: 'block-1x1', at: [5, 0], id: 'a' })).toContain('"a" is taken');
    expect(refusal(one, { op: 'add', brick: 'block-1x1', at: [5, 0], id: 'a/b' })).toContain('no valid id');
    expect(refusal(one, { op: 'add', brick: 'block-1x1', at: [5, 0, -1] })).toContain('below the ground');
    expect(refusal(one, { op: 'add', brick: 'block-1x1', at: [5, 0.5, 0] })).toContain('whole');
    expect(refusal(one, { op: 'add', brick: 'block-1x1', at: [0, 0], on: 'z' })).toContain('"z"');
    expect(refusal(one, { op: 'add', brick: 'block-1x1', at: [5, 0], color: 'reddish' })).toContain('reddish');
    expect(refusal(one, { op: 'add', brick: 'block-1x1', at: [5, 0], step: 4 })).toContain('no step 4');
    expect(refusal(one, { op: 'add', brick: 'block-1x1', at: [5, 0], glow: 2 })).toContain('0 to 1');
    expect(refusal(one, { op: 'add', brick: 'block-1x1', at: [200, 0] })).toContain('at most 128');
    expect(refusal(one, { op: 'add', at: [5, 0] })).toContain('either brick or build');
  });

  it('refuses cycles, colours on a build and too deep nesting', () => {
    const chain = Array.from({ length: 6 }, (_, i) =>
      build([i ? piece('p', `@l${i}`, [0, 0, 0]) : piece('p', 'block-1x1', [0, 0, 0])], { id: `l${i + 1}` }),
    );
    const l = lib([...chain, build([piece('x', '@b', [0, 0, 0])], { id: 'outer' })]);
    expect(refusal(EMPTY, { op: 'add', build: 'outer', at: [0, 0] }, l)).toContain('contains this build');
    expect(refusal(EMPTY, { op: 'add', build: 'b', at: [0, 0] }, lib([EMPTY]))).toContain('contains this build');
    expect(refusal(EMPTY, { op: 'add', build: 'l1', at: [0, 0], color: 'red' }, l)).toContain('keeps its own colours');
    expect(refusal(EMPTY, { op: 'add', build: 'l6', at: [0, 0] }, l)).toContain('7 levels');
    expect(run(EMPTY, [{ op: 'add', build: 'l5', at: [0, 0], glow: 1 }], l).pieces).toEqual([{ id: 'p1', build: 'l5', pos: [0, 0, 0], glow: 1 }]);
  });
});

describe('layer', () => {
  const layer = (z: number, rows: string[], family: 'block' | 'plate' | 'tile' | 'round' = 'block'): BuildOp => ({
    op: 'layer', z, rows, legend: { A: { family }, B: { family, color: 'red' } },
  });

  it('has the back row first', () => {
    expect(short(run(EMPTY, [{ ...layer(3, ['A.', ' B']), at: [5, 7] } as BuildOp]))).toEqual([['block-1x1', '5,8,3', 0], ['block-1x1', '6,7,3', 0]]);
  });

  it('joins equal neighbours and staggers the joints of a wall', () => {
    const wall = run(EMPTY, [layer(0, ['AAAAAAAA']), layer(2, ['AAAAAAAA']), layer(4, ['AAAAAAAA'])]);
    expect(short(wall)).toEqual([
      ['block-1x4', '0,0,0', 1], ['block-1x4', '4,0,0', 1],
      ['block-1x2', '0,0,2', 1], ['block-1x4', '2,0,2', 1], ['block-1x2', '6,0,2', 1],
      ['block-1x4', '0,0,4', 1], ['block-1x4', '4,0,4', 1],
    ]);
  });

  it('lays the next floor crosswise', () => {
    const floor = ['AAAA', 'AAAA', 'AAAA', 'AAAA'];
    expect(short(run(EMPTY, [layer(0, floor, 'plate'), layer(1, floor, 'plate')]))).toEqual([
      ['plate-2x4', '0,2,0', 1], ['plate-2x4', '0,0,0', 1],
      ['plate-2x4', '0,0,1', 0], ['plate-2x4', '2,0,1', 0],
    ]);
  });

  it('keeps different letters apart and does without the sizes that a family lacks', () => {
    expect(short(run(EMPTY, [layer(0, ['AABB'])]))).toEqual([['block-1x2', '0,0,0', 1], ['block-1x2', '2,0,0', 1]]);
    expect(short(run(EMPTY, [layer(0, ['AAA', 'AA.'], 'round')]))).toEqual([['round-1x1', '2,1,0', 0], ['round-2x2', '0,0,0', 0]]);
    expect(short(run(EMPTY, [layer(0, ['AAAA'], 'round')]))).toHaveLength(4);
  });

  it('covers cells with a brick of any size', () => {
    const op = (rows: string[], brick: string): BuildOp => ({ op: 'layer', z: 0, rows, legend: { D: { brick } } });
    expect(short(run(EMPTY, [op(['DDDD', 'DDDD'], 'block-2x4')]))).toEqual([['block-2x4', '0,0,0', 1]]);
    expect(short(run(EMPTY, [op(['DD', 'DD'], 'cone-1x1')]))).toHaveLength(4);
    expect(refusal(EMPTY, op(['DDD'], 'block-2x2'))).toContain('cannot be covered with block-2x2');
  });

  it('refuses unknown letters, an empty drawing and taken cells', () => {
    expect(refusal(EMPTY, layer(0, ['AA', 'AX']))).toContain('"X" in row 2');
    expect(refusal(EMPTY, layer(0, ['..']))).toContain('empty');
    expect(refusal(EMPTY, { op: 'layer', z: 0, rows: ['A'], legend: { AB: { family: 'block' } } })).toContain('single characters');
    expect(refusal(build([piece('a', 'block-1x1', [1, 0, 0])]), layer(1, ['AA']))).toContain('overlap a (block-1x1) at (1, 0, 1)');
  });

  it('covers any drawing exactly', () => {
    const random = seeded(11);
    for (let n = 0; n < 40; n++) {
      const rows = Array.from({ length: 7 }, () => Array.from({ length: 9 }, () => '.AAB'[random(4)]).join(''));
      if (!rows.join('').match(/[AB]/)) continue;
      const def = run(EMPTY, [layer(0, rows, (['block', 'plate', 'tile', 'round'] as const)[n % 4])]);
      const { grid } = analyseBuild(def, lib());
      rows.forEach((row, r) => [...row].forEach((c, x) => expect(grid.at(x, 6 - r, 0) !== undefined).toBe(c !== '.')));
    }
  });
});

describe('fill', () => {
  it('makes a wall in running bond along the longer side', () => {
    const { item, ops } = apply(EMPTY, [{ op: 'fill', brick: 'block-2x4', from: [7, 1, 3], to: [0, 0, 0] }]);
    expect(ops[0]).toMatchObject({ rot: 1 });
    expect(short(item)).toEqual([
      ['block-2x4', '0,0,0', 1], ['block-2x4', '4,0,0', 1],
      ['block-2x2', '0,0,2', 0], ['block-2x4', '2,0,2', 1], ['block-2x2', '6,0,2', 0],
    ]);
  });

  it('cuts straight bricks to fit, and leaves no gap', () => {
    for (const [brick, to] of [['block-2x4', [6, 4, 3]], ['plate-4x6', [10, 8, 2]], ['tile-2x4', [4, 6, 0]], ['plate-1x3', [0, 9, 4]]] as [string, Vec3][]) {
      const def = run(EMPTY, [{ op: 'fill', brick, from: [0, 0, 0], to }]);
      const cells = resolveBuild(def, lib()).pieces.reduce((n, p) => n + occupiedCells(compileBrick(BUILTIN.brick(p.brickId)!)).length, 0);
      expect(cells).toBe((to[0] + 1) * (to[1] + 1) * (to[2] + 1));
      expect(analyseBuild(def, lib()).size).toEqual(to.map((v) => v + 1));
    }
  });

  it('fills every floor with every straight brick, using only bricks that exist', () => {
    // There is no plate-3x4, so that the rest behind a 4x4 takes narrower ones.
    expect(short(run(EMPTY, [{ op: 'fill', brick: 'plate-4x4', from: [0, 0, 0], to: [3, 6, 0] }]))).toEqual([
      ['plate-2x3', '0,4,0', 0], ['plate-2x3', '2,4,0', 0], ['plate-4x4', '0,0,0', 0],
    ]);
    const l = lib();
    const wrong: string[] = [];
    for (const { id, size } of BASIC_BRICKS.filter((b) => /^(block|plate|tile)-/.test(b.id))) {
      for (let w = 1; w <= 12; w++) {
        for (let d = 1; d <= 12; d++) {
          for (const rot of [undefined, 0, 1] as const) {
            const { item, warnings, size: box } = applyBuildOps(EMPTY, [{ op: 'fill', brick: id, from: [0, 0, 0], to: [w - 1, d - 1, size[2] - 1], ...(rot === undefined ? {} : { rot }) }], l);
            const cells = item.pieces.reduce((n, p) => n + occupiedCells(compileBrick(BUILTIN.brick(p.brick!)!)).length, 0);
            if (warnings.length || cells !== w * d * size[2] || box.join() !== [w, d, size[2]].join()) wrong.push(`${id} in ${w} x ${d}, rot ${rot}`);
          }
        }
      }
    }
    expect(wrong).toEqual([]);
  });

  it('refuses what does not come out even, and too much', () => {
    expect(refusal(EMPTY, { op: 'fill', brick: 'slope-2x2', from: [0, 0, 0], to: [2, 1, 1] })).toContain('3 x 2 x 2 cannot be filled with slope-2x2');
    expect(refusal(EMPTY, { op: 'fill', brick: 'block-1x1', from: [0, 0, 0], to: [3, 3, 2] })).toContain('without gaps');
    expect(refusal(EMPTY, { op: 'fill', brick: 'plate-1x1', from: [0, 0, 0], to: [900, 900, 900] })).toContain('at most 2000');
    expect(short(run(EMPTY, [{ op: 'fill', brick: 'slope-2x2', from: [0, 0, 0], to: [3, 1, 1], rot: 2 }]))).toEqual([['slope-2x2', '0,0,0', 2], ['slope-2x2', '2,0,0', 2]]);
  });
});

describe('move, turn, repeat', () => {
  const two = build([piece('a', 'block-1x1', [0, 0, 0]), piece('b', 'block-1x2', [1, 0, 0]), piece('c', 'block-1x1', [5, 0, 0])]);

  it('moves pieces into each other\'s old places', () => {
    expect(short(run(two, [{ op: 'move', pieces: ['b', 'a'], by: [1, 0, 0] }])).map((p) => p[1])).toEqual(['1,0,0', '2,0,0', '5,0,0']);
    expect(refusal(two, { op: 'move', pieces: ['a', 'b'], by: [4, 0, 0] })).toBe('Op 1 (move): b (block-1x2) would overlap c (block-1x1) at (5, 0, 0)');
    expect(refusal(two, { op: 'move', pieces: ['a', 'x'], by: [4, 0, 0] })).toContain('no piece "x"');
    expect(refusal(two, { op: 'move', pieces: 'all', by: [0, 0, -1] })).toContain('below the ground');
  });

  it('turns a selection around the middle of its box', () => {
    // The box of a and b is 2 x 2: a goes to the front right, b to the back and lies along x.
    expect(short(run(two, [{ op: 'turn', pieces: ['a', 'b'], quarter: 1 }]))).toEqual([['block-1x1', '1,0,0', 1], ['block-1x2', '0,1,0', 1], ['block-1x1', '5,0,0', 0]]);
    // The new corner is ceil(middle) - ceil(new size / 2). A 2x4 has its middle at (1, 2): 1 - 2 and 2 - 1.
    const slab = build([piece('a', 'block-2x4', [0, 0, 0])]);
    expect(short(run(slab, [{ op: 'turn', pieces: 'all', quarter: 1 }]))).toEqual([['block-2x4', '-1,1,0', 1]]);
    expect(short(run(slab, [{ op: 'turn', pieces: 'all', quarter: 2 }]))).toEqual([['block-2x4', '0,0,0', 2]]);
    // A 1x2 has it at (0.5, 1): 1 - 1 and 1 - 1.
    const small = build([piece('a', 'block-1x2', [0, 0, 0])]);
    expect(short(run(small, [{ op: 'turn', pieces: 'all', quarter: 1 }]))).toEqual([['block-1x2', '0,0,0', 1]]);
    expect(short(run(small, [{ op: 'turn', pieces: 'all', quarter: 3 }]))).toEqual([['block-1x2', '0,0,0', 3]]);
    // A 2x3 has it at (1, 1.5): 1 - 2 and 2 - 1, and then with its middle at (0.5, 2): 1 - 1 and 2 - 2.
    const once = run(build([piece('a', 'plate-2x3', [0, 0, 0])]), [{ op: 'turn', pieces: 'all', quarter: 1 }]);
    expect(short(once)).toEqual([['plate-2x3', '-1,1,0', 1]]);
    expect(short(run(once, [{ op: 'turn', pieces: 'all', quarter: 1 }]))).toEqual([['plate-2x3', '0,0,0', 2]]);
  });

  it('four quarter turns and turn-then-opposite return every piece', () => {
    const child = build([piece('x', 'plate-2x3', [0, 0, 0]), piece('y', 'block-1x1', [2, 1, 0])], { id: 'child' });
    const l = lib([child]);
    const single = ['block-1x2', 'plate-2x3', 'block-2x4', 'block-1x1', 'plate-1x4', 'wedge-2x3-left', '@child'];
    const starts = [
      ...single.flatMap((what) => TURNS.map((rot) => build([piece('a', what, [-3, 2, 1], rot)]))),
      build([piece('a', 'block-1x2', [0, 0, 0]), piece('b', 'plate-2x3', [2, -1, 0], 1), piece('c', '@child', [-4, 1, 0], 3), piece('d', 'slope-1x2', [0, 0, 2], 2)]),
      build([piece('a', 'block-1x2', [-1, -1, 0]), piece('c', '@child', [3, 3, 2], 1)]),
    ];
    for (const start of starts) {
      for (const quarters of [[1, 1, 1, 1], [3, 3, 3, 3], [1, 3], [3, 1], [2, 2], [1, 2, 1], [3, 2, 3]] as (1 | 2 | 3)[][]) {
        // One call after the other, as by the buttons of the editor.
        const end = quarters.reduce((def, quarter) => run(def, [{ op: 'turn', pieces: 'all', quarter }], l), start);
        expect(end.pieces).toStrictEqual(start.pieces);
      }
    }
  });

  it('repeats a selection, each copy further on', () => {
    const { item, created } = apply(two, [{ op: 'repeat', pieces: ['a', 'b'], count: 2, by: [0, 2, 1] }]);
    expect(created).toEqual(['p1', 'p2', 'p3', 'p4']);
    expect(short(item).slice(3).map((p) => p[1])).toEqual(['0,2,1', '1,2,1', '0,4,2', '1,4,2']);
    expect(refusal(two, { op: 'repeat', pieces: ['b'], count: 1, by: [0, 1, 0] })).toContain('would overlap b (block-1x2)');
    expect(refusal(two, { op: 'repeat', pieces: 'all', count: 1e9, by: [0, 0, 2] })).toContain('at most 2000');
    expect(refusal(two, { op: 'repeat', pieces: 'all', count: 0, by: [0, 0, 2] })).toContain('at least 1');
  });

  it('selects by box: whatever occupies a cell in it', () => {
    const def = build([piece('arch', 'arch-4x1', [0, 0, 0]), piece('in', 'block-1x1', [1, 0, 0]), piece('far', 'block-2x4', [6, 0, 0])]);
    const gone = (from: Vec3, to: Vec3) => {
      const left = run(def, [{ op: 'remove', pieces: { box: { from, to } } }]).pieces.map((p) => p.id);
      return def.pieces.map((p) => p.id).filter((id) => !left.includes(id));
    };
    expect(gone([1, 0, 0], [2, 0, 2])).toEqual(['in']);
    expect(gone([2, 0, 3], [2, 0, 3])).toEqual(['arch']);
    expect(gone([7, 3, 1], [3, 0, 0])).toEqual(['arch', 'far']);
    expect(refusal(def, { op: 'remove', pieces: { box: { from: [2, 0, 0], to: [2, 0, 2] } } })).toContain('no piece in the box');
  });
});

describe('mirror', () => {
  const mirror = (p: Piece, axis: 'x' | 'y', at: number, l?: Library) =>
    short(run(build([p]), [{ op: 'mirror', pieces: 'all', axis, at }], l)).slice(1);

  it('turns slopes to face the other way', () => {
    expect(mirror(piece('a', 'slope-1x2', [0, 0, 0], 1), 'x', 3)).toEqual([['slope-1x2', '4,0,0', 3]]);
    expect(mirror(piece('a', 'slope-1x2', [0, 0, 0]), 'x', 3)).toEqual([['slope-1x2', '5,0,0', 0]]);
    expect(mirror(piece('a', 'slope-1x2', [0, 0, 0]), 'y', 2)).toEqual([['slope-1x2', '0,2,0', 2]]);
  });

  it('takes the partner of a chiral brick, and turns a symmetric wedge', () => {
    expect(mirror(piece('a', 'wedge-2x4-left', [0, 0, 0]), 'x', 2)).toEqual([['wedge-2x4-right', '2,0,0', 0]]);
    expect(mirror(piece('a', 'wedge-2x4-right', [0, 0, 0], 1), 'x', 4)).toEqual([['wedge-2x4-left', '4,0,0', 3]]);
    expect(mirror(piece('a', 'wedge-2x4-left', [0, 0, 0]), 'y', 4)).toEqual([['wedge-2x4-right', '0,4,0', 2]]);
    expect(mirror(piece('a', 'wedge-2x2', [0, 0, 0]), 'x', 2)).toEqual([['wedge-2x2', '2,0,0', 1]]);
  });

  it('gives exactly the mirrored cells, at every turn and axis', () => {
    for (const def of ['wedge-3x6-left', 'wedge-2x3-right', 'arch-4x1', 'slope-down-2x3', 'block-2x3', 'cone-2x2']) {
      for (const rot of TURNS) {
        for (const axis of ['x', 'y'] as const) {
          const b = run(build([piece('a', def, [0, 0, 0], rot)]), [{ op: 'mirror', pieces: 'all', axis, at: 6.5 }]);
          const [a, m] = resolveBuild(b, lib()).pieces.map((p) =>
            occupiedCells(turnBrick(compileBrick(BUILTIN.brick(p.brickId)!), p.rot)).map((c) => c.map((v, i) => v + p.pos[i]) as Vec3),
          );
          const flip = ([x, y, z]: Vec3) => (axis === 'x' ? [12 - x, y, z] : [x, 12 - y, z]).join();
          expect(m.map(String).sort()).toEqual(a.map(flip).sort());
        }
      }
    }
  });

  it('does not double pieces that lie on the plane', () => {
    // The plane 3.5 goes through the cells with x = 3.
    const def = build([piece('a', 'block-1x1', [3, 0, 0]), piece('b', 'block-1x3', [2, 0, 2], 1), piece('c', 'block-1x1', [0, 0, 0])]);
    const { item, created } = apply(def, [{ op: 'mirror', pieces: 'all', axis: 'x', at: 3.5 }]);
    expect(created).toEqual(['p1']);
    expect(item.pieces.at(-1)).toEqual(piece('p1', 'block-1x1', [6, 0, 0]));
    // The image of this wedge takes other cells, so that the two do not fit into each other.
    expect(refusal(build([piece('a', 'wedge-2x2', [0, 0, 0])]), { op: 'mirror', pieces: 'all', axis: 'x', at: 1 })).toContain('would overlap a (wedge-2x2)');
    expect(refusal(build([piece('a', 'block-1x2', [3, 0, 0], 1)]), { op: 'mirror', pieces: 'all', axis: 'x', at: 3.5 })).toContain('overlap a');
    expect(refusal(def, { op: 'mirror', pieces: 'all', axis: 'x', at: 3.2 })).toContain('.5');
  });

  it('leaves out a piece on the plane that takes the cells of its image, even if it looks different', () => {
    const eye: BrickDef = {
      id: 'eye', name: 'Eye', size: [1, 1, 2], color: '#ffffff', accent: '#000000',
      parts: [{ id: 'a', kind: 'box', pos: [0, 0, 0], size: [2, 2, 2], color: 'main' }, { id: 'b', kind: 'box', pos: [0, 0, 1], size: [1, 1, 1], color: 'accent', studs: false }],
    };
    const l = lib([], [eye]);
    const half = build([piece('e', 'eye', [0, 0, 0]), piece('s', 'slope-1x3', [-1, 1, 0], 1), piece('w', 'block-1x1', [-1, 0, 0])]);
    const { item, created } = apply(half, [{ op: 'mirror', pieces: 'all', axis: 'x', at: 0.5 }], l);
    // The eye looks to one side and the slope falls to one, but both take the same cells as their images.
    expect(created).toEqual(['p1']);
    expect(item.pieces.at(-1)).toEqual(piece('p1', 'block-1x1', [1, 0, 0]));
    const slope = build([piece('a', 'slope-1x2', [0, 0, 0])]);
    expect(apply(slope, [{ op: 'mirror', pieces: 'all', axis: 'y', at: 1 }]).item.pieces).toEqual(slope.pieces);
    // Without a copy it is turned to be its image.
    expect(short(run(slope, [{ op: 'mirror', pieces: 'all', axis: 'y', at: 1, copy: false }]))).toEqual([['slope-1x2', '0,0,0', 2]]);
  });

  it('moves pieces instead of copying them', () => {
    const def = build([piece('a', 'wedge-2x4-left', [0, 0, 0], 0, { color: '#ff0000' }), piece('b', 'block-1x1', [2, 0, 0])]);
    expect(run(def, [{ op: 'mirror', pieces: 'all', axis: 'x', at: 1.5, copy: false }]).pieces).toEqual([
      piece('a', 'wedge-2x4-right', [1, 0, 0], 0, { color: '#ff0000' }),
      piece('b', 'block-1x1', [0, 0, 0]),
    ]);
  });

  it('mirrors builds that some turn makes their own mirror image, and refuses the others', () => {
    const flag = build([piece('r', 'block-1x1', [0, 0, 0], 0, { color: '#ff0000' }), piece('g', 'block-1x1', [1, 0, 0], 0, { color: '#00ff00' })], { id: 'flag' });
    const hook = build([piece('r', 'block-1x3', [0, 0, 0]), piece('s', 'block-1x1', [1, 0, 0])], { id: 'hook' });
    const l = lib([flag, hook]);
    // Red comes to the right only if it is turned around.
    expect(mirror(piece('f', '@flag', [0, 0, 0]), 'x', 3, l)).toEqual([['flag', '4,0,0', 2]]);
    expect(mirror(piece('f', '@flag', [0, 0, 0]), 'y', 3, l)).toEqual([['flag', '0,5,0', 0]]);
    expect(refusal(build([piece('h', '@hook', [0, 0, 0])]), { op: 'mirror', pieces: 'all', axis: 'x', at: 5 }, l)).toMatch(/h \(hook\) has no mirror image.*Ungroup/);
  });
});

describe('paint, replace, remove', () => {
  const l = lib([build([piece('x', 'block-1x1', [0, 0, 0])], { id: 'child' })]);
  const def = build([piece('a', 'block-2x2', [0, 0, 0], 0, { color: '#ff0000', glow: 1, glowColor: '#0000ff' }), piece('c', '@child', [4, 0, 0])]);

  it('changes only what is given, and null takes the glow colour away', () => {
    expect(run(def, [{ op: 'paint', pieces: ['a'], glowColor: null, effect: 'blink' }], l).pieces[0]).toStrictEqual(
      piece('a', 'block-2x2', [0, 0, 0], 0, { color: '#ff0000', glow: 1, effect: 'blink' }),
    );
    expect(run(def, [{ op: 'paint', pieces: 'all', glow: 0 }], l).pieces[0]).not.toHaveProperty('glow');
    expect(refusal(def, { op: 'paint', pieces: 'all', color: 'red' }, l)).toContain('c (child) is a build');
    expect(refusal(def, { op: 'paint', pieces: 'all' }, l)).toContain('what to change');
  });

  it('replaces bricks in place and checks the room', () => {
    expect(run(def, [{ op: 'replace', pieces: ['a'], brick: 'round-2x2' }], l).pieces[0]).toMatchObject({ brick: 'round-2x2', color: '#ff0000', pos: [0, 0, 0] });
    expect(run(def, [{ op: 'replace', pieces: ['c'], brick: 'cone-1x1' }], l).pieces[1]).toStrictEqual(piece('c', 'cone-1x1', [4, 0, 0]));
    expect(refusal(def, { op: 'replace', pieces: ['a'], brick: 'plate-8x8' }, l)).toContain('a (plate-8x8) would overlap c (child) at (4, 0, 0)');
  });

  it('removes, and does not give out the id of a removed piece again', () => {
    const { item, created } = apply(def, [{ op: 'add', brick: 'tile-1x1', at: [9, 9] }, { op: 'remove', pieces: ['p1'] }, { op: 'add', brick: 'tile-1x1', at: [9, 9] }], l);
    expect(item.pieces.map((p) => p.id)).toEqual(['a', 'c', 'p2']);
    expect(created).toEqual(['p2']);
    // Over several calls it takes the number from the call before.
    const add: BuildOp = { op: 'add', brick: 'tile-1x1', at: [9, 9] };
    const first = apply(EMPTY, [add, add]);
    expect([first.created, first.lastId]).toEqual([['p1', 'p2'], 2]);
    const second = apply(first.item, [{ op: 'remove', pieces: ['p2'] }], lib(), first.lastId);
    expect(second.lastId).toBe(2);
    const third = apply(second.item, [add], lib(), second.lastId);
    expect([third.created, third.lastId]).toEqual([['p3'], 3]);
    // Whichever is higher counts, the number or the ids that are there.
    expect(apply(build([piece('p7', 'block-1x1', [0, 0, 0])]), [add], lib(), 2).lastId).toBe(8);
    expect(apply(EMPTY, [{ ...add, id: 'p5' }]).lastId).toBe(5);
    expect(refusal(EMPTY, { op: 'remove', pieces: 'all' })).toContain('no pieces yet');
  });

  it('never gives out an id that is taken, however long its number is', () => {
    const at = (x: number, id?: string): BuildOp => ({ op: 'add', brick: 'tile-1x1', at: [x, 0, 0], id });
    for (const [high, low, next] of [
      ['p1000000000', 'p999999999', 'p1000000001'],
      ['p1000000000000000', 'p999999999999999', 'p1000000000000001'],
    ]) {
      expect(applyBuildOps(EMPTY, [at(0, high), at(1, low), at(2)], lib()).item.pieces.map((p) => p.id)).toEqual([high, low, next]);
    }
  });
});

describe('ungroup', () => {
  const inner = build([piece('w', 'wedge-2x3-left', [0, 0, 0], 1), piece('l', 'round-1x1', [0, 0, 1], 0, { glow: 0.3, glowColor: '#00ffff', effect: 'pulse' })], { id: 'inner' });
  const child = build(
    [piece('p', 'plate-2x4', [0, 0, 0], 0, { color: '#123456' }), piece('i', '@inner', [0, 1, 1], 3, { glow: 0.6 }), piece('q', 'slope-1x2', [1, 0, 4], 2, { effect: 'blink' })],
    { id: 'child' },
  );
  const l = lib([inner, child]);

  it('looks and takes up room exactly as before, at every turn and glow', () => {
    for (const rot of TURNS) {
      for (const look of [{}, { glow: 0.5, glowColor: '#ff00ff' }, { effect: 'steady' }, { glow: 1, effect: 'rainbow' }] as Partial<Piece>[]) {
        const def = build([piece('z', 'block-1x1', [0, 0, 0]), piece('c', '@child', [-5, 3, 2], rot, look), piece('y', 'block-1x1', [1, 0, 0])]);
        const once = run(def, [{ op: 'ungroup', pieces: ['c'] }], l);
        expect(once.pieces.map((p) => p.id)).toEqual(['z', 'p1', 'p2', 'p3', 'y']);
        expect(once.pieces[2].build).toBe('inner');
        expect(world(once, l)).toEqual(world(def, l));
        const twice = run(once, [{ op: 'ungroup', pieces: 'all' }], l);
        expect(twice.pieces.every((p) => p.brick !== undefined)).toBe(true);
        expect(world(twice, l)).toEqual(world(def, l));
      }
    }
  });

  it('puts the pieces into the step of the build, and refuses bricks', () => {
    const def = build([piece('z', 'block-1x1', [9, 0, 0]), piece('c', '@child', [0, 0, 0])], { steps: [{ title: 'One', pieces: ['c'] }, { pieces: ['z'] }] });
    expect(run(def, [{ op: 'ungroup', pieces: ['c'] }], l).steps).toEqual([{ title: 'One', pieces: ['p1', 'p2', 'p3'] }, { pieces: ['z'] }]);
    expect(refusal(def, { op: 'ungroup', pieces: ['z', 'c'] }, l)).toContain('z (block-1x1) is a brick');
    expect(refusal(build([piece('z', 'block-1x1', [9, 0, 0])]), { op: 'ungroup', pieces: 'all' })).toContain('no build');
  });
});

describe('steps', () => {
  const row = (n: number, z = 0) => Array.from({ length: n }, (_, i) => piece(`${'abcdefgh'[i]}${z}`, 'block-1x1', [i, 0, z]));

  it('are automatic from the bottom to the top and from back to front, six at a time', () => {
    const def = build([piece('top', 'plate-1x1', [0, 0, 2]), piece('front', 'block-1x1', [0, 0, 0]), piece('back', 'block-1x1', [1, 5, 0])]);
    expect(autoSteps(def)).toEqual([{ pieces: ['back', 'front', 'top'] }]);
    expect(autoSteps(build(row(8))).map((s) => s.pieces.length)).toEqual([6, 2]);
    expect(autoSteps(EMPTY)).toEqual([]);
  });

  it('follow along when pieces come and go', () => {
    const def = build(row(3), { steps: [{ title: 'One', pieces: ['a0'] }, { title: 'Two', pieces: ['b0', 'c0'] }] });
    expect(run(def, [{ op: 'add', brick: 'tile-1x1', at: [0, 0] }]).steps![1].pieces).toEqual(['b0', 'c0', 'p1']);
    expect(run(def, [{ op: 'add', brick: 'tile-1x1', at: [0, 0], step: 0 }]).steps![0].pieces).toEqual(['a0', 'p1']);
    expect(run(def, [{ op: 'add', brick: 'tile-1x1', at: [0, 0], step: 2 }]).steps![2]).toEqual({ pieces: ['p1'] });
    expect(run(def, [{ op: 'remove', pieces: ['a0'] }]).steps).toEqual([{ title: 'Two', pieces: ['b0', 'c0'] }]);
    expect(run(def, [{ op: 'step', pieces: ['a0', 'b0'], step: 2 }]).steps).toEqual([{ title: 'Two', pieces: ['c0'] }, { pieces: ['a0', 'b0'] }]);
    expect(run(def, [{ op: 'steps', steps: 'auto' }])).not.toHaveProperty('steps');
    expect(run(def, [{ op: 'remove', pieces: 'all' }])).not.toHaveProperty('steps');
    // Without steps of its own, the automatic ones become fixed.
    expect(run(build(row(3)), [{ op: 'step', pieces: ['b0'], step: 1 }]).steps).toEqual([{ pieces: ['a0', 'c0'] }, { pieces: ['b0'] }]);
  });

  it('are refused if they are not a partition', () => {
    const def = build(row(2));
    const steps = (...lists: string[][]): BuildOp => ({ op: 'steps', steps: lists.map((pieces) => ({ pieces })) });
    expect(refusal(def, steps(['a0']))).toContain('in none: b0');
    expect(refusal(def, steps(['a0', 'b0'], ['a0']))).toContain('more than once');
    expect(refusal(def, steps(['a0', 'b0', 'x']))).toContain('no piece "x"');
    expect(run(def, [steps(['b0'], [], ['a0'])]).steps).toEqual([{ pieces: ['b0'] }, { pieces: ['a0'] }]);
  });

  it('warn about pieces that nothing holds yet', () => {
    // A tower with a beam from which a block hangs.
    const pieces = [piece('t', 'block-1x1', [0, 0, 0]), piece('u', 'block-1x1', [0, 0, 2]), piece('beam', 'plate-1x4', [0, 0, 4]), piece('hang', 'block-1x1', [0, 3, 2])];
    const early = (...lists: string[][]) => earlyPieces(build(pieces, { steps: lists.map((ids) => ({ pieces: ids })) }), lib());
    expect(early(['t', 'u'], ['beam'], ['hang'])).toEqual([]);
    expect(early(['hang', 'beam', 'u', 't'])).toEqual([]);
    expect(early(['t', 'hang'], ['beam'], ['u'])).toEqual([{ step: 0, pieces: ['hang'] }, { step: 1, pieces: ['beam'] }]);
    const loose = [...pieces, piece('fly', 'block-1x1', [9, 9, 9])];
    expect(earlyPieces(build(loose, { steps: [{ pieces: ['t', 'fly'] }, { pieces: ['u', 'beam', 'hang'] }] }), lib())).toEqual([]);
    const { warnings } = apply(build(pieces), [{ op: 'paint', pieces: 'all', glow: 1 }, { op: 'steps', steps: [{ pieces: ['hang'] }, { pieces: ['t', 'u', 'beam'] }] }]);
    expect(warnings).toEqual(['Step 1 (step: 0): nothing holds hang yet']);
  });
});

describe('playback of nested steps', () => {
  // Ids that no built-in build will ever have: those win over a saved one.
  const tower = build([piece('a', 'block-1x1', [0, 0, 0]), piece('b', 'cone-1x1', [0, 0, 2])], { id: 'test-tower', name: 'Tower', steps: [{ pieces: ['a'] }, { title: 'Roof', note: 'Careful', pieces: ['b'] }] });
  const castle = build(
    [piece('f', 'plate-4x4', [0, 0, 0]), ...[0, 1, 2].map((i) => piece(`t${i}`, '@test-tower', [i, 0, 1])), piece('t3', '@test-tower', [3, 0, 1])],
    { id: 'test-castle', name: 'Castle', steps: [{ pieces: ['f'] }, { title: 'Towers', pieces: ['t0', 't1', 't2'] }, { pieces: ['t3'] }] },
  );
  const land = build([piece('c', '@test-castle', [0, 0, 0]), piece('t', '@test-tower', [9, 0, 0])], { id: 'land', name: 'Land', steps: [{ pieces: ['c', 't'] }] });

  it('builds each child once, before it is needed', () => {
    const frames = playbackSteps(land, lib([tower, castle]));
    expect(frames.map((f) => [f.path.join('/'), f.mode, f.title, f.newPieces.join(' '), f.shown.length, f.repeat])).toEqual([
      ['land/test-castle', 'sub', 'First build: Castle', 'c/f', 1, undefined],
      ['land/test-castle/test-tower', 'sub', 'First build: Tower', 'c/t0/a', 1, undefined],
      ['land/test-castle/test-tower', 'sub', 'First build: Tower - Roof', 'c/t0/b', 2, undefined],
      ['land/test-castle/test-tower', 'sub', 'Build 2 more: Tower', 'c/t1/a c/t1/b c/t2/a c/t2/b', 4, 2],
      ['land/test-castle', 'sub', 'First build: Castle - Towers', 'c/t0/a c/t0/b c/t1/a c/t1/b c/t2/a c/t2/b', 7, undefined],
      ['land/test-castle/test-tower', 'sub', 'Build 1 more: Tower', 'c/t3/a c/t3/b', 2, 1],
      ['land/test-castle', 'sub', 'First build: Castle', 'c/t3/a c/t3/b', 9, undefined],
      ['land/test-tower', 'sub', 'Build 1 more: Tower', 't/a t/b', 2, 1],
      ['land', 'main', 'Step 1', 'c/f c/t0/a c/t0/b c/t1/a c/t1/b c/t2/a c/t2/b c/t3/a c/t3/b t/a t/b', 11, undefined],
    ]);
    expect(frames[2].note).toBe('Careful');
  });

  it('ends with the whole build, also if a child is missing', () => {
    const def = build([piece('a', 'block-1x1', [0, 0, 0]), piece('g', '@gone', [3, 0, 0])]);
    expect(playbackSteps(def, lib())).toMatchObject([{ mode: 'main', title: 'Step 1', newPieces: ['a', 'g'], shown: ['a', 'g'] }]);
    expect(playbackSteps(EMPTY, lib())).toEqual([]);
  });
});

describe('a build whose child has changed', () => {
  // The child has grown into the block beside it.
  const l = lib([build([piece('x', 'block-1x3', [0, 0, 0], 1)], { id: 'child' })]);
  const def = build([piece('c', '@child', [0, 0, 0]), piece('a', 'block-1x1', [2, 0, 0])]);

  it('can still be edited, with warnings, until it is repaired', () => {
    const { warnings } = apply(def, [{ op: 'add', brick: 'tile-1x1', at: [2, 0] }], l);
    expect(warnings[0]).toContain('Pieces overlap: c/x and a');
    expect(apply(def, [{ op: 'move', pieces: ['a'], by: [1, 0, 0] }], l).warnings).toEqual([]);
    expect(refusal(def, { op: 'add', brick: 'tile-1x1', at: [1, 0, 0] }, l)).toContain('overlap c (child)');
  });
});

describe('the digest', () => {
  it('differs if the library of the page is out of date', () => {
    const child = (what: string) => lib([build([piece('p1', what, [0, 0, 0])], { id: 'child' })]);
    const start = build([piece('p1', '@child', [0, 0, 0])]);
    const server = applyBuildOps(start, [{ op: 'turn', pieces: 'all', quarter: 1 }], child('block-2x4'));
    const page = (l: Library) => docDigest(applyBuildOps(start, server.ops, l).item);
    expect(page(child('block-2x4'))).toBe(docDigest(server.item));
    expect(page(child('block-2x2'))).not.toBe(docDigest(server.item));
  });

  it('is FNV-1a over the JSON', () => {
    const item = build([]);
    let hash = 2166136261n;
    for (const c of JSON.stringify(item)) hash = ((hash ^ BigInt(c.charCodeAt(0))) * 16777619n) % 2n ** 32n;
    expect(docDigest(item)).toBe(hash.toString(16).padStart(8, '0'));
  });
});

describe('edits as a whole', () => {
  it('stay within the limits', async () => {
    const full = build(Array.from({ length: LIMITS.piecesPerBuild }, (_, i) => piece(`p${i + 1}`, 'plate-1x1', [i % 50, Math.floor(i / 50), 0])));
    expect(refusal(full, { op: 'add', brick: 'plate-1x1', at: [0, 0] })).toContain('2001 pieces');
    expect(refusal(EMPTY, { op: 'add', build: 'full', at: [0, 0] }, lib([{ ...full, id: 'full' }]))).toBe('not refused');
    const l = lib([{ ...full, id: 'full' }]);
    const four = [0, 1, 2, 3].map((z): BuildOp => ({ op: 'add', build: 'full', at: [0, 0, z] }));
    expect(refusal(EMPTY, four, l)).toBe('not refused');
    await withLimits({ resolvedPieces: 6000 }, () => expect(refusal(EMPTY, four, l)).toMatch(/^Op 4.*at most 6000/));
    expect(() => applyBuildOps(EMPTY, Array.from({ length: 501 }, () => ({ op: 'steps', steps: 'auto' }) as BuildOp), lib())).toThrow('500');
  });

  it('keep every rule in random sequences', () => {
    const child = build([piece('a', 'plate-2x3', [0, 0, 0], 0, { color: '#ff0000' }), piece('b', 'block-1x1', [1, 2, 1])], { id: 'child' });
    const l = lib([child]);
    const bricks = ['block-2x4', 'block-1x2', 'plate-2x2', 'slope-1x2', 'wedge-2x3-left', 'arch-4x1', 'cone-1x1', 'tile-1x4'];
    const random = seeded(3);
    let done = 0;
    let refused = 0;
    const kinds = new Set<string>();
    for (let game = 0; game < 25; game++) {
      let def = build([]);
      for (let turn = 0; turn < 40; turn++) {
        const some = def.pieces.filter(() => random(3) === 0).map((p) => p.id);
        const v = (n: number): Vec3 => [random(2 * n + 1) - n, random(2 * n + 1) - n, random(n)];
        const sel = random(4) ? some : { box: { from: v(3), to: v(6) } };
        const at = (Math.floor(random(20)) - 5) / 2;
        const op = ([
          { op: 'add', brick: bricks[random(bricks.length)], at: [random(9), random(9)], rot: random(4) as Turn, step: random(3) || undefined },
          { op: 'add', build: 'child', at: [random(9), random(9)], rot: random(4) as Turn, glow: 0.5 },
          { op: 'layer', z: random(4), rows: ['AAAAA', 'AA.AA', 'BBBAA'], legend: { A: { family: 'plate' }, B: { family: 'block', color: 'gold' } }, at: [random(9), random(9)] },
          { op: 'fill', brick: 'block-1x4', from: [0, random(9), 4], to: [5, random(9), 7] },
          { op: 'move', pieces: sel, by: v(2) },
          { op: 'turn', pieces: sel, quarter: (1 + random(3)) as 1 | 2 | 3 },
          { op: 'mirror', pieces: sel, axis: random(2) ? 'x' : 'y', at, copy: random(2) > 0 },
          { op: 'repeat', pieces: sel, count: 1 + random(2), by: v(5) },
          { op: 'paint', pieces: sel, glow: random(3) / 2, effect: 'pulse' },
          { op: 'replace', pieces: sel, brick: bricks[random(bricks.length)] },
          { op: 'remove', pieces: some.slice(0, 2) },
          { op: 'ungroup', pieces: 'all' },
          { op: 'step', pieces: sel, step: random(4) },
          { op: 'steps', steps: random(2) ? 'auto' : [{ title: 'All', pieces: def.pieces.map((p) => p.id) }] },
          { op: 'set', name: `N${turn}`, description: random(2) ? 'Text' : '' },
        ] as BuildOp[])[random(15)];
        const copy = JSON.stringify(def);
        try {
          const next = apply(def, [op], l).item;
          kinds.add(op.op);
          done++;
          expect(JSON.stringify(def)).toBe(copy);
          // No overlaps, valid pieces, and steps that partition them.
          expect(checkBuild(next, l, true).problems).toEqual([]);
          if (next.steps) expect(next.steps.flatMap((s) => s.pieces).sort()).toEqual(next.pieces.map((p) => p.id).sort());
          def = next;
        } catch (error) {
          if ((error as Error).name !== 'OpError') throw error;
          refused++;
          expect(JSON.stringify(def)).toBe(copy);
        }
      }
    }
    expect([...kinds].sort()).toEqual([...BUILD_OPS].sort());
    expect(done).toBeGreaterThan(300);
    expect(refused).toBeGreaterThan(50);
  });
});

describe('builder', () => {
  it('writes a build with steps, and refuses overlaps', () => {
    const b = new Builder(lib(), { id: 'lamp', name: 'Lamp' });
    b.step('Base');
    b.layer(0, ['GGGG', 'GGGG'], { G: { family: 'plate', color: 'green' } });
    b.step('Light', 'It glows');
    const post = b.add('round-1x1', [0, 0]);
    b.mirror('x', 2, [post]);
    b.paint([post], { glow: 1 });
    expect(() => b.add('block-1x1', [0, 0, 1])).toThrow(/overlap p2/);
    const def = new Builder(lib(), { id: 'x', name: 'X' });
    def.add('block-1x1', [0, 0]);
    expect(def.done()).not.toHaveProperty('steps');
    expect(b.done().steps).toEqual([{ title: 'Base', pieces: ['p1'] }, { title: 'Light', note: 'It glows', pieces: ['p2', 'p3'] }]);
  });
});

describe('colours in ops', () => {
  const one = build([piece('a', 'brick-1x1', [0, 0, 0])]);

  it('become codes, whatever they are given as', () => {
    const { item, ops } = apply(one, [{ op: 'paint', pieces: ['a'], color: 'Dark Red', accent: '#ffffff', glow: 1, glowColor: 0x2000000 + 0xb40000 }]);
    expect(item.pieces[0]).toMatchObject({ color: 320, accent: 15 });
    expect(ops[0]).toMatchObject({ color: 320, accent: 15 });
    // Black is code 0, and also a colour for light.
    expect(run(one, [{ op: 'paint', pieces: ['a'], color: 0, glow: 1, glowColor: 0 }]).pieces[0]).toMatchObject({ color: 0, glowColor: 0 });
  });

  it('are refused with the names that are near, and so are 16 and 24', () => {
    expect(refusal(one, { op: 'paint', pieces: ['a'], color: 'Dark_Greeen' })).toMatch(/^Op 1 \(paint\): invalid color: .*nearest names are Dark_Green/);
    for (const color of [16, 24]) expect(refusal(one, { op: 'add', brick: 'brick-1x1', at: [3, 0], color })).toContain('stands for the colour of a whole part');
  });

  it('leave the direct colours of old models alone where they do not touch them', () => {
    const old = build([piece('a', 'block-1x1', [0, 0, 0], 0, { color: '#123456' }), piece('b', 'block-1x1', [2, 0, 0], 0, { color: 0x2654321 })]);
    const { pieces } = run(old, [{ op: 'move', pieces: ['a'], by: [0, 1, 0] }, { op: 'repeat', pieces: ['b'], count: 1, by: [2, 0, 0] }]);
    expect(pieces.map((p) => p.color)).toEqual(['#123456', 0x2654321, 0x2654321]);
  });

  it('are kept as they are for light', () => {
    for (const [glowColor, stored] of [['red', 0x2ff0000], ['#12ab34', 0x212ab34], [[1, 2, 3], 0x2010203], [4, 4], ['Dark_Red', 320], [0x2b40000, 0x2b40000]] as [Color, number][]) {
      const look = { glow: 1, glowColor };
      const { item, ops } = apply(one, [
        { op: 'paint', pieces: ['a'], ...look }, { op: 'layer', z: 0, at: [2, 0], rows: ['A'], legend: { A: { family: 'plate', ...look } } }, { op: 'fill', brick: 'plate-1x1', from: [4, 0, 0], to: [4, 0, 0], ...look },
      ]);
      expect(item.pieces.map((p) => p.glowColor)).toEqual([stored, stored, stored]);
      expect(apply(one, ops).item).toEqual(item);
    }
    expect(refusal(one, { op: 'paint', pieces: ['a'], glowColor: 'reddish' })).toContain('invalid glowColor');
  });

  it('stay when the build has them already, so that a copy looks like the piece', () => {
    const old = build([piece('a', 'block-1x1', [0, 0, 0], 0, { color: '#123456', accent: 0x2654321 })]);
    const { item, ops } = apply(old, [
      { op: 'paint', pieces: ['a'], color: 4 },
      { op: 'add', brick: 'brick-1x1', at: [2, 0], color: '#123456', accent: 0x2123456 },
      { op: 'add', brick: 'brick-1x1', at: [4, 0], color: 0x2654321, accent: '#123457' },
    ]);
    expect(item.pieces.map((p) => [p.color, p.accent])).toEqual([[4, 0x2654321], [0x2123456, 0x2123456], [0x2654321, 272]]);
    expect(apply(old, ops).item).toEqual(item);
    // Those of a build inside count as soon as it is taken apart.
    const child = { ...old, id: 'child' };
    const outer = build([piece('c', '@child', [0, 0, 0])]);
    const add: BuildOp = { op: 'add', brick: 'brick-1x1', at: [2, 0], color: '#123456' };
    expect(run(outer, [add], lib([child])).pieces.at(-1)!.color).toBe(272);
    expect(run(outer, [{ op: 'ungroup', pieces: 'all' }, add], lib([child])).pieces.at(-1)!.color).toBe(0x2123456);
  });

  it('take the colour of a piece away when it is that of a brick with a direct colour', () => {
    const own: BrickDef = { ...BUILTIN.brick('brick-1x1')!, id: 'own', color: 0x2fdfdfd };
    const l = lib([], [own]);
    const def = build([piece('a', 'own', [0, 0, 0], 0, { color: 4 })]);
    expect(run(def, [{ op: 'paint', pieces: ['a'], color: own.color }], l).pieces[0]).not.toHaveProperty('color');
    expect(run(def, [{ op: 'paint', pieces: ['a'], color: 1 }], l).pieces[0]).toMatchObject({ color: 1 });
    // The code that is nearest to it is another colour, and one that somebody has chosen.
    expect(run(def, [{ op: 'paint', pieces: ['a'], color: 15 }], l).pieces[0]).toMatchObject({ color: 15 });
    // Next to it a brick of another kind gets the nearest code. The ops that come back give the same.
    const two = build([...def.pieces, piece('b', 'brick-1x1', [2, 0, 0])]);
    const { item, ops } = apply(two, [{ op: 'paint', pieces: 'all', color: '#fdfdfd' }], l);
    expect(item.pieces.map((p) => p.color)).toEqual([undefined, 15]);
    expect(apply(two, ops, l).item).toEqual(item);
  });
});

describe('the example in the instructions', () => {
  it('works as it is written there', () => {
    const line = INSTRUCTIONS.split('\n').find((s) => s.startsWith('[{"op"'))!;
    const ops = JSON.parse(line) as BuildOp[];
    expect(ops).toEqual(EXAMPLE_OPS);
    const { item, warnings, size } = apply(EMPTY, ops);
    expect(warnings).toEqual([]);
    expect(size).toEqual([6, 6, 11]);
    expect(item.pieces.find((p) => p.id === 'chimney')).toMatchObject({ pos: [2, 3, 8], glow: 1 });
    expect(item.pieces.at(-1)).toMatchObject({ brick: 'cone-brick-1x1', pos: [5, 0, 1] });
    // The doorway is open.
    expect(analyseBuild(item, lib()).grid.at(2, 1, 1)).toBeUndefined();
  });
});

describe('brick ops', () => {
  const empty: BrickDef = { id: 'b', name: 'B', size: [2, 2, 2], color: '#ff0000', accent: '#ffffff', parts: [] };
  const edit = (def: BrickDef, ...ops: BrickOp[]) => {
    const result = applyBrickOps(freeze(def), freeze(ops));
    const again = applyBrickOps(structuredClone(def), JSON.parse(JSON.stringify(result.ops)) as BrickOp[]);
    expect(again.item).toStrictEqual(result.item);
    expect(docDigest(again.item)).toBe(docDigest(result.item));
    expect(again.lastId).toBe(result.lastId);
    return result;
  };
  const fail = (def: BrickDef, ...ops: BrickOp[]) => {
    try {
      applyBrickOps(def, ops);
    } catch (error) {
      return (error as Error).message;
    }
    return 'not refused';
  };
  const box = { kind: 'box', pos: [0, 0, 0] as Vec3, size: [4, 4, 1] as Vec3, color: 'main' } as const;

  it('build up a brick', () => {
    const { item, created, summary, warnings, ops } = edit(
      empty,
      { op: 'add_part', part: box },
      { op: 'add_part', part: { ...box, id: 'eye', kind: 'cylinder', pos: [0, 0, 1], size: [1, 1, 1], color: 'gold', tip: 'side' } },
      { op: 'copy_part', id: 'eye', by: [3, 0, 0] },
      { op: 'set_part', id: 'eye', set: { kind: 'box', glow: 1 } },
      { op: 'set', name: 'Face', color: 'blue' },
    );
    expect(created).toEqual(['p1', 'eye', 'p2']);
    expect(ops[0]).toMatchObject({ part: { id: 'p1' } });
    expect(item).toMatchObject({ name: 'Face', color: 1 });
    expect(item.parts[1]).toStrictEqual({ id: 'eye', kind: 'box', pos: [0, 0, 1], size: [1, 1, 1], color: 191, glow: 1 });
    expect(item.parts[2]).toMatchObject({ kind: 'cylinder', tip: 'side', pos: [3, 0, 1] });
    expect(summary).toBe('added 3 parts, changed 1 part and more');
    expect(warnings).toEqual([]);
    expect(edit(item, { op: 'remove_part', id: 'p1' }).warnings.join()).toContain('neither studs nor sockets');
    expect(edit(empty, { op: 'set', name: 'N' }).warnings).toEqual(['The brick has no parts yet']);
  });

  it('are refused one by one', () => {
    const def: BrickDef = { ...empty, parts: [{ ...box, id: 'a' }] };
    expect(fail(def, { op: 'set', name: 'x' }, { op: 'set_part', id: 'a', set: { pos: [1, 0, 0] } })).toMatch(/^Op 2 \(set_part\): a: sticks out/);
    expect(fail(def, { op: 'set', size: [1, 2, 2] })).toContain('sticks out');
    expect(fail(def, { op: 'add_part', part: { ...box, id: 'a' } })).toContain('taken');
    expect(fail(def, { op: 'remove_part', id: 'z' })).toContain('the parts are: a');
    expect(fail(def, { op: 'add_part', part: { ...box, color: 'reddish' } })).toContain('color');
  });

  it('do not give out the id of a removed part again', () => {
    const first = edit(empty, { op: 'add_part', part: box }, { op: 'add_part', part: { ...box, pos: [0, 0, 1] } });
    const second = applyBrickOps(first.item, [{ op: 'remove_part', id: 'p2' }], { lastId: first.lastId });
    const third = applyBrickOps(second.item, [{ op: 'copy_part', id: 'p1', by: [0, 0, 1] }], { lastId: second.lastId });
    expect([first.lastId, second.lastId, third.lastId]).toEqual([2, 2, 3]);
    expect(third.created).toEqual(['p3']);
  });

  it('take a field that is undefined as not given', () => {
    const def: BrickDef = { ...empty, parts: [{ ...box, id: 'a' }] };
    const { item, ops } = edit(def, { op: 'set', name: undefined, size: undefined, color: 'blue' }, { op: 'set_part', id: 'a', set: { pos: undefined, color: undefined, glow: 0.5 } });
    expect(item).toStrictEqual({ ...def, color: 1, parts: [{ ...box, id: 'a', glow: 0.5 }] });
    expect(ops).toStrictEqual([{ op: 'set', color: 1 }, { op: 'set_part', id: 'a', set: { glow: 0.5 } }]);
  });

  it('forget the mirror partner once the shape differs, but not for other colours', () => {
    const wedge = BUILTIN.brick('wedge-2x3-left')!;
    const id = wedge.parts[0].id;
    const partner = (...ops: BrickOp[]) => edit(wedge, ...ops).item.mirror;
    expect(partner({ op: 'set_part', id, set: { color: 'accent' } }, { op: 'set_part', id, set: { glow: 1, id: 'z' } })).toBe('wedge-2x3-right');
    for (const set of [{ kind: 'box' }, { pos: [0, 0, 0] }, { size: [4, 6, 1] }, { turn: 1 }, { tip: 'up' }, { studs: false, color: 'red' }] as Partial<Part>[]) {
      expect(partner({ op: 'set_part', id, set })).toBeUndefined();
    }
    expect(partner({ op: 'add_part', part: { ...box, size: [1, 1, 1] } })).toBeUndefined();
    expect(partner({ op: 'copy_part', id, by: [0, 0, 0] })).toBeUndefined();
    expect(partner({ op: 'remove_part', id })).toBeUndefined();
    expect(applyBrickOps(wedge, [{ op: 'set', color: 'red' }]).item.mirror).toBe('wedge-2x3-right');
    expect(applyBrickOps(wedge, [{ op: 'set', size: [2, 3, 2] }]).item).not.toHaveProperty('mirror');
  });
});

describe('the op set', () => {
  const start = build([piece('a', 'block-1x1', [3, 0, 0])], { steps: [{ title: 'One', pieces: ['a'] }] });

  it('gives a build a name and a description, and changes nothing else', () => {
    const { item, ops, summary, lastId, created } = apply(start, [{ op: 'set', name: '  Red Fox ', description: ' Sly. ' }], lib(), 7);
    expect(item).toStrictEqual({ ...start, name: 'Red Fox', description: 'Sly.' });
    expect(ops).toStrictEqual([{ op: 'set', name: 'Red Fox', description: 'Sly.' }]);
    expect({ summary, lastId, created }).toEqual({ summary: 'changed the build', lastId: 7, created: [] });
    const named = apply(item, [{ op: 'set', name: 'Fox', description: undefined }]);
    expect(named).toMatchObject({ summary: 'renamed the build', item: { name: 'Fox', description: 'Sly.' } });
    expect(named.ops).toStrictEqual([{ op: 'set', name: 'Fox' }]);
    const without = apply(item, [{ op: 'set', description: '  ' }]);
    expect(without.item).toStrictEqual({ ...start, name: 'Red Fox' });
    expect(without.summary).toBe('changed the build');
  });

  it('refuses what is no name, and no change', () => {
    expect(refusal(start, { op: 'set' })).toBe('Op 1 (set): give a name or a description');
    expect(refusal(start, { op: 'set', name: undefined })).toContain('give a name');
    expect(refusal(start, { op: 'set', name: '  ' })).toContain('1 to 60');
    expect(refusal(start, { op: 'set', name: 'x'.repeat(61) })).toContain('1 to 60');
    expect(run(start, [{ op: 'set', name: ` ${'x'.repeat(60)} ` }]).name).toHaveLength(60);
    expect(refusal(start, { op: 'set', description: 'x'.repeat(301) })).toContain('at most 300');
  });

  it('does the same for bricks and stories', () => {
    const def: BrickDef = { ...BUILTIN.brick('block-1x1')!, id: 'b', description: 'Old' };
    const story: StoryDef = { id: 's', name: 'S', description: 'Old', scenes: [] };
    for (const set of [
      (op: { name?: string; description?: string }) => applyBrickOps(def, [{ op: 'set', ...op }]),
      (op: { name?: string; description?: string }) => applyStoryOps(story, [{ op: 'set', ...op }], lib()),
    ]) {
      expect(set({ name: ' N ' })).toMatchObject({ item: { name: 'N', description: 'Old' }, ops: [{ op: 'set', name: 'N' }], summary: expect.stringMatching(/^renamed the (brick|story)$/) });
      expect(set({ description: ' ' }).item).not.toHaveProperty('description');
      expect(set({ name: 'N', description: ' D ' })).toMatchObject({ item: { description: 'D' }, summary: expect.stringMatching(/^changed the/) });
      expect(() => set({})).toThrow(/^Op 1 \(set\): give a name/);
      expect(() => set({ name: ' ' })).toThrow(/1 to 60/);
    }
  });
});

/** Whole numbers from 0 to n - 1, the same in every run. */
function seeded(seed: number): (n: number) => number {
  let state = seed;
  return (n) => Math.floor(((state = (state * 48271) % 2147483647) / 2147483647) * n);
}
