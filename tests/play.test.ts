import { describe, expect, it } from 'vitest';
import { BUILTIN, DIRECT, playbackSteps, resolveBuild, type BuildDef } from '../src/engine/index.js';
import { neededFor } from '../src/web/tabs/play-parts.js';

const build = (pieces: BuildDef['pieces'], steps?: BuildDef['steps']): BuildDef => ({ id: 'x', name: 'x', pieces, ...(steps ? { steps } : {}) });

describe('what is needed for a building step', () => {
  it('counts bricks of the same kind and colour together', () => {
    const def = build([
      { id: 'a', brick: 'block-2x2', pos: [0, 0, 0], color: '#ff0000' },
      { id: 'b', brick: 'block-2x2', pos: [4, 0, 0], color: '#ff0000' },
      { id: 'c', brick: 'block-2x2', pos: [8, 0, 0], color: '#00ff00' },
    ]);
    const [frame] = playbackSteps(def, BUILTIN);
    expect(neededFor(def, frame, BUILTIN).map(({ id, count, look }) => [id, count, look?.color])).toEqual([
      ['block-2x2', 2, DIRECT + 0xff0000], ['block-2x2', 1, DIRECT + 0x00ff00],
    ]);
  });

  it('takes a finished child build as one thing, and its bricks while it is built', () => {
    const def = build([1, 2, 3].map((i) => ({ id: `t${i}`, build: 'tower', pos: [i * 20, 0, 0] })));
    const frames = playbackSteps(def, BUILTIN);
    expect(neededFor(def, frames[0], BUILTIN).every((n) => n.kind === 'brick')).toBe(true);
    const more = frames.find((f) => f.repeat !== undefined)!;
    expect(neededFor(def, more, BUILTIN)).toEqual([{ kind: 'build', id: 'tower', name: 'Tower', count: 2 }]);
    expect(neededFor(def, frames.at(-1)!, BUILTIN)).toEqual([{ kind: 'build', id: 'tower', name: 'Tower', count: 3 }]);
  });

  it('leaves out nothing of a build at any depth', () => {
    for (const id of ['castle', 'dragon-castle']) {
      const def = BUILTIN.build(id)!;
      for (const frame of playbackSteps(def, BUILTIN)) {
        const bricks = neededFor(def, frame, BUILTIN).reduce(
          (sum, n) => sum + n.count * (n.kind === 'brick' ? 1 : resolveBuild(BUILTIN.build(n.id)!, BUILTIN).pieces.length), 0);
        expect([frame.title, bricks]).toEqual([frame.title, frame.newPieces.length]);
      }
    }
  });
});
