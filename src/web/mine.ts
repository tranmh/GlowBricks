/** Which of the own things the gallery shows, and in which order. Nothing here touches the page. */
import type { BrickInfo, BuildInfo, DocKind, StoryInfo } from '../engine/index.js';

/** An own thing of any kind, with what one can sort and filter by. */
export interface Mine {
  kind: DocKind;
  id: string;
  name: string;
  description: string;
  /** Number of bricks: of a story in its largest scene, of a brick 1. */
  pieces: number;
  /** 0 for builds and bricks. */
  scenes: number;
  savedAt: number;
  /** A build that is inside another one. */
  part: boolean;
}

export type MineKind = DocKind | 'all';
export type MineSort = 'most' | 'fewest' | 'newest' | 'oldest' | 'name' | 'scenes';
export type MineSize = 'any' | 'small' | 'medium' | 'large';
export interface MineFilter {
  kind: MineKind;
  sort: MineSort;
  size: MineSize;
  /** Also the builds that are inside others. */
  parts: boolean;
  search: string;
}

const SMALL = 1_000;
const LARGE = 50_000;
export const SIZES: readonly { value: MineSize; label: string }[] = [
  { value: 'any', label: 'Any size' },
  { value: 'small', label: `Up to ${SMALL.toLocaleString()} bricks` },
  { value: 'medium', label: `${SMALL.toLocaleString()} to ${LARGE.toLocaleString()} bricks` },
  { value: 'large', label: `Over ${LARGE.toLocaleString()} bricks` },
];
const SORTS: readonly { value: MineSort; label: string; not?: readonly MineKind[] }[] = [
  { value: 'most', label: 'Most bricks first', not: ['brick'] },
  { value: 'fewest', label: 'Fewest bricks first', not: ['brick'] },
  { value: 'scenes', label: 'Most scenes first', not: ['brick', 'build', 'all'] },
  { value: 'newest', label: 'Newest first' },
  { value: 'oldest', label: 'Oldest first' },
  { value: 'name', label: 'By name' },
];

/** The orders that make sense for a kind. */
export const sortsFor = (kind: MineKind) => SORTS.filter(({ not }) => !not?.includes(kind));
/** The order that was asked for, or the usual one if it makes no sense for this kind. */
export function sortFor(kind: MineKind, wanted: MineSort): MineSort {
  const possible = sortsFor(kind);
  return possible.some((s) => s.value === wanted) ? wanted : possible[0].value;
}

export function collectMine({ stories, builds, bricks }: { stories: readonly StoryInfo[]; builds: readonly BuildInfo[]; bricks: readonly BrickInfo[] }): Mine[] {
  const common = (kind: DocKind, { id, name, description = '', savedAt = 0 }: StoryInfo | BuildInfo | BrickInfo) => ({ kind, id, name, description, savedAt });
  return [
    ...stories.filter((s) => !s.builtin).map((s) => ({ ...common('story', s), pieces: s.pieces, scenes: s.scenes, part: false })),
    ...builds.filter((b) => !b.builtin).map((b) => ({ ...common('build', b), pieces: b.pieces, scenes: 0, part: b.parents.length > 0 })),
    ...bricks.filter((b) => b.group === 'saved').map((b) => ({ ...common('brick', b), pieces: 1, scenes: 0, part: false })),
  ];
}

const fits = (size: MineSize, pieces: number): boolean =>
  size === 'any' || size === (pieces <= SMALL ? 'small' : pieces <= LARGE ? 'medium' : 'large');

const collator = new Intl.Collator(undefined, { numeric: true });
const ORDER: Readonly<Record<MineSort, (a: Mine, b: Mine) => number>> = {
  most: (a, b) => b.pieces - a.pieces,
  fewest: (a, b) => a.pieces - b.pieces,
  scenes: (a, b) => b.scenes - a.scenes,
  newest: (a, b) => b.savedAt - a.savedAt,
  oldest: (a, b) => a.savedAt - b.savedAt,
  name: () => 0,
};

/** `parts` is the number of builds that are missing only because they are inside others. */
export function pickMine(all: readonly Mine[], { kind, sort, size, parts, search }: MineFilter): { found: Mine[]; parts: number } {
  const words = search.toLowerCase().split(/\s+/).filter(Boolean);
  const matching = all.filter((m) => {
    if (kind !== 'all' && m.kind !== kind) return false;
    // Single bricks have no number of bricks to go by.
    if (kind !== 'brick' && !fits(size, m.pieces)) return false;
    const text = `${m.name} ${m.description}`.toLowerCase();
    return words.every((word) => text.includes(word));
  });
  const found = parts ? matching : matching.filter((m) => !m.part);
  const order = ORDER[sortFor(kind, sort)];
  return { found: found.sort((a, b) => order(a, b) || collator.compare(a.name, b.name)), parts: matching.length - found.length };
}
