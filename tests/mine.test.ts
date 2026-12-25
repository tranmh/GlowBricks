import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import type { BrickInfo, BuildInfo, StoryInfo } from '../src/engine/index.js';
import { Workbench } from '../src/server/state.js';
import { collectMine, pickMine, sortFor, sortsFor, type MineFilter } from '../src/web/mine.js';

const story = (id: string, pieces: number, scenes: number, savedAt: number, more: Partial<StoryInfo> = {}): StoryInfo => ({ id, name: id, builtin: false, pieces, scenes, savedAt, revision: 1, ...more });
const build = (id: string, pieces: number, savedAt: number, parents: string[] = [], builtin = false): BuildInfo => ({ id, name: id, builtin, pieces, savedAt, parents, children: [], size: [1, 1, 1], revision: 1 });
const brick = (id: string, savedAt: number, group: BrickInfo['group'] = 'saved'): BrickInfo => ({ id, name: id, group, savedAt, size: [1, 1, 1], studs: 1, revision: 1 });

const all = collectMine({
  stories: [story('Berlin', 900, 7, 3), story('Aida', 80_000, 2, 1, { description: 'A ship at sea' }), story('Castle', 5000, 3, 2), story('Preset', 9, 1, 0, { builtin: true })],
  builds: [build('Tower 10', 100, 5), build('Tower 9', 100, 6), build('Hull', 70_000, 7, ['Ship']), build('Rocket', 50, 0, [], true)],
  bricks: [brick('Blinky', 8), brick('Lamp', 9), brick('block', 0, 'basic')],
});
const pick = (filter: Partial<MineFilter>) => pickMine(all, { kind: 'story', sort: 'most', size: 'any', parts: false, search: '', ...filter }).found.map((m) => m.name);

describe('my things', () => {
  it('sorts', () => {
    expect(pick({})).toEqual(['Aida', 'Castle', 'Berlin']);
    expect(pick({ sort: 'fewest' })).toEqual(['Berlin', 'Castle', 'Aida']);
    expect(pick({ sort: 'scenes' })).toEqual(['Berlin', 'Castle', 'Aida']);
    expect(pick({ sort: 'newest' })).toEqual(['Berlin', 'Castle', 'Aida']);
    expect(pick({ sort: 'oldest' })).toEqual(['Aida', 'Castle', 'Berlin']);
    expect(pick({ sort: 'name' })).toEqual(['Aida', 'Berlin', 'Castle']);
    // What is equal goes by name, with numbers in their order.
    expect(pick({ kind: 'build' })).toEqual(['Tower 9', 'Tower 10']);
  });

  it('filters, and leaves out what is built in', () => {
    expect(pick({ size: 'small' })).toEqual(['Berlin']);
    expect(pick({ size: 'medium' })).toEqual(['Castle']);
    expect(pick({ size: 'large' })).toEqual(['Aida']);
    expect(pick({ search: ' SHIP sea' })).toEqual(['Aida']);
    expect(pick({ kind: 'build', parts: true })).toEqual(['Hull', 'Tower 9', 'Tower 10']);
    expect(pick({ kind: 'all' })).toEqual(['Aida', 'Castle', 'Berlin', 'Tower 9', 'Tower 10', 'Blinky', 'Lamp']);
    expect(pickMine(all, { kind: 'build', sort: 'most', size: 'large', parts: false, search: '' })).toEqual({ found: [], parts: 1 });
  });

  it('falls back to an order that makes sense for the kind', () => {
    expect(sortsFor('brick').map((s) => s.value)).toEqual(['newest', 'oldest', 'name']);
    expect(sortFor('brick', 'most')).toBe('newest');
    expect(sortFor('build', 'scenes')).toBe('most');
    expect(pick({ kind: 'brick', size: 'large' })).toEqual(['Lamp', 'Blinky']);
  });

  it('gets the bricks of the largest scene and the time from the server', () => {
    const dir = mkdtempSync(join(tmpdir(), 'glowbricks-mine-'));
    try {
      const bench = new Workbench(dir);
      const rocket = bench.library.builds.find((b) => b.id === 'rocket')!;
      expect(rocket.savedAt).toBeUndefined();
      const preset = [...bench.lib.stories()][0];
      const base = { ...preset.scenes[0], actions: [] };
      const actors = [{ id: 'a', build: 'rocket', at: [0, 0, 0] }, { id: 'b', build: 'rocket', at: [40, 0, 0] }, { id: 'c', brick: 'block-1x1', at: [20, 0, 0] }];
      const start = Date.now();
      bench.open('story', { item: { ...preset, id: undefined, name: 'Two rockets', scenes: [{ ...base, actors: actors.slice(2) }, { ...base, actors }] } as never }, 'page');
      bench.save('story', undefined, 'page');
      const info = () => new Workbench(dir).library.stories.find((s) => s.id === 'two-rockets')!;
      expect(bench.library.stories.find((s) => s.id === 'two-rockets')).toEqual(info());
      expect(info()).toMatchObject({ scenes: 2, pieces: 2 * rocket.pieces + 1 });
      expect(Math.abs(info().savedAt! - start)).toBeLessThan(10_000);
      bench.stopTimers();
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
