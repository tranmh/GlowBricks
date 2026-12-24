import { compileBrick } from './brick.js';
import { Grid, type Overlap, type Placed } from './grid.js';
import { LIMITS } from './limits.js';
import { addTurns, turnBox, turnSize } from './parts.js';
import type { BrickDef, BuildDef, Color, Effect, Piece, StoryDef, Turn, Vec3 } from './types.js';

export interface Library {
  brick(id: string): BrickDef | undefined;
  build(id: string): BuildDef | undefined;
}
/** A library that can also list what it holds, to find out what uses an item. */
export interface Catalog extends Library {
  builds(): Iterable<BuildDef>;
  stories(): Iterable<StoryDef>;
}

/** A catalogue of the given items on top of another one, whose items win if ids are equal. */
export function createCatalog(
  items: { bricks?: Iterable<BrickDef>; builds?: Iterable<BuildDef>; stories?: Iterable<StoryDef> },
  base?: Catalog,
): Catalog {
  const byId = <T extends { id: string }>(list: Iterable<T> = []) => new Map([...list].map((item) => [item.id, item]));
  const bricks = byId(items.bricks);
  const builds = byId(items.builds);
  const stories = [...byId(items.stories).values()];
  return {
    brick: (id) => base?.brick(id) ?? bricks.get(id),
    build: (id) => base?.build(id) ?? builds.get(id),
    builds: () => [...(base?.builds() ?? []), ...builds.values()],
    stories: () => [...(base?.stories() ?? []), ...stories],
  };
}

/** Stands in for bricks and builds that do not exist. */
export const MISSING_BRICK: BrickDef = {
  id: 'missing-brick',
  name: 'Missing',
  size: [1, 1, 2],
  color: '#ff0000',
  accent: '#ff0000',
  parts: [{ id: 'body', kind: 'box', pos: [0, 0, 0], size: [2, 2, 2], color: 'main' }],
};
/** The brick to draw for an id, in particular for FlatPiece.brickId. */
export const brickOf = (lib: Library, id: string): BrickDef => lib.brick(id) ?? MISSING_BRICK;

/** One brick of a build after all child builds have been replaced by their pieces. */
export interface FlatPiece {
  /** Piece ids, root first: 'p3/p7'. */
  path: string;
  brickId: string;
  pos: Vec3;
  rot: Turn;
  color: Color;
  accent: Color;
  glow: number;
  glowColor?: Color;
  effect: Effect;
  /** Every stud is covered, so that a variant without studs can be drawn. */
  studsHidden: boolean;
}

type LocalPiece = Omit<FlatPiece, 'effect' | 'studsHidden'> & { effect?: Effect };
interface Expanded {
  /** Positions as in the build itself. */
  pieces: LocalPiece[];
  /** Lowest corner and extent. */
  origin: Vec3;
  size: Vec3;
  /** Builds on the longest chain from here down. */
  depth: number;
  missing: string[];
  cycles: string[];
  tooMany: boolean;
}

interface Expansion {
  lib: Library;
  done: Map<string, Expanded>;
  /** Ids of the builds that are being expanded. */
  open: Set<string>;
}

function expand(build: BuildDef, run: Expansion): Expanded {
  const out: Expanded = { pieces: [], origin: [0, 0, 0], size: [0, 0, 0], depth: 1, missing: [], cycles: [], tooMany: false };
  const min: Vec3 = [Infinity, Infinity, Infinity];
  const max: Vec3 = [-Infinity, -Infinity, -Infinity];
  const cover = (pos: Vec3, size: Vec3) => {
    for (let a = 0; a < 3; a++) {
      min[a] = Math.min(min[a], pos[a]);
      max[a] = Math.max(max[a], pos[a] + size[a]);
    }
  };
  const push = (piece: LocalPiece) => {
    if (out.pieces.length < LIMITS.resolvedPieces) out.pieces.push(piece);
    else out.tooMany = true;
  };
  const pushBrick = (piece: Piece, def: BrickDef) => {
    const rot = piece.rot ?? 0;
    cover(piece.pos, turnSize(def.size, rot));
    push({
      path: piece.id,
      brickId: def.id,
      pos: [...piece.pos],
      rot,
      color: piece.color ?? def.color,
      accent: piece.accent ?? def.accent,
      glow: piece.glow ?? 0,
      glowColor: piece.glowColor,
      effect: piece.effect,
    });
  };

  for (const piece of build.pieces) {
    if (piece.build === undefined) {
      const def = run.lib.brick(piece.brick ?? '');
      if (!def) out.missing.push(`The brick "${piece.brick ?? ''}" (${piece.id})`);
      pushBrick(def ? piece : { id: piece.id, pos: piece.pos, rot: piece.rot }, def ?? MISSING_BRICK);
      continue;
    }

    const childDef = run.open.has(piece.build) ? undefined : run.lib.build(piece.build);
    if (!childDef) {
      if (run.open.has(piece.build)) out.cycles.push(`"${piece.build}" (${piece.id})`);
      else out.missing.push(`The build "${piece.build}" (${piece.id})`);
      pushBrick({ id: piece.id, pos: piece.pos, rot: piece.rot }, MISSING_BRICK);
      continue;
    }
    let child = run.done.get(piece.build);
    if (!child) {
      run.open.add(piece.build);
      run.done.set(piece.build, (child = expand(childDef, run)));
      run.open.delete(piece.build);
      out.missing.push(...child.missing.map((m) => `${m} in "${piece.build}"`));
      out.cycles.push(...child.cycles.map((c) => `${c} in "${piece.build}"`));
    }

    const rot = piece.rot ?? 0;
    const { origin, size } = child;
    cover(piece.pos, turnSize(size, rot));
    out.depth = Math.max(out.depth, child.depth + 1);
    out.tooMany ||= child.tooMany;
    for (const inner of child.pieces) {
      if (out.tooMany) break;
      const local: Vec3 = [inner.pos[0] - origin[0], inner.pos[1] - origin[1], inner.pos[2] - origin[2]];
      const box = turnSize(brickOf(run.lib, inner.brickId).size, inner.rot);
      const at = turnBox(local, box, size, rot);
      push({
        ...inner,
        path: `${piece.id}/${inner.path}`,
        pos: [piece.pos[0] + at[0], piece.pos[1] + at[1], piece.pos[2] + at[2]],
        rot: addTurns(inner.rot, rot),
        // The look of a child piece is that of the whole child, on top of any glow of its own.
        glow: Math.max(inner.glow, piece.glow ?? 0),
        glowColor: piece.glowColor ?? inner.glowColor,
        effect: piece.effect ?? inner.effect,
      });
    }
  }
  if (min[0] < Infinity) {
    out.origin = min;
    out.size = [max[0] - min[0], max[1] - min[1], max[2] - min[2]];
  }
  return out;
}

function expandRoot(build: BuildDef, lib: Library): Expanded {
  return expand(build, { lib, done: new Map(), open: new Set([build.id]) });
}

/** Lowest corner and extent of a build in its own coordinates. */
export function buildBox(build: BuildDef, lib: Library): { origin: Vec3; size: Vec3 } {
  const { origin, size } = expandRoot(build, lib);
  return { origin, size };
}

/** Number of bricks after child builds are resolved. Stops counting above LIMITS.resolvedPieces. */
export function countPieces(build: BuildDef, lib: Library): number {
  const { pieces, tooMany } = expandRoot(build, lib);
  return pieces.length + (tooMany ? 1 : 0);
}

/** Everything there is to know about how a build fits together. */
export interface BuildAnalysis {
  pieces: FlatPiece[];
  /** Lowest corner. (0, 0, 0) for saved builds; a working copy may lie anywhere. */
  origin: Vec3;
  size: Vec3;
  /** The resolved bricks by FlatPiece.path. */
  grid: Grid;
  /** Builds on the longest chain, this one included. */
  depth: number;
  overlaps: Overlap[];
  /** Paths of the bricks that nothing holds. */
  loose: string[];
  /** Exceeded limits, in words. */
  limits: string[];
  /** References to things that do not exist or that lead back to the build itself, in words. */
  broken: string[];
}

export function analyseBuild(build: BuildDef, lib: Library): BuildAnalysis {
  const { pieces: local, origin, size, depth, missing, cycles, tooMany } = expandRoot(build, lib);
  const grid = new Grid();
  const overlaps: Overlap[] = [];
  for (const { path, brickId, pos, rot } of local) {
    const item: Placed = { path, brick: compileBrick(brickOf(lib, brickId)), pos, rot };
    overlaps.push(...grid.add(item));
  }
  const covered = grid.coveredStuds();

  const limits: string[] = [];
  if (tooMany) limits.push(`More than ${LIMITS.resolvedPieces} bricks, those of the builds inside included`);
  if (depth > LIMITS.nestingDepth) limits.push(`Builds inside builds ${depth} levels deep: at most ${LIMITS.nestingDepth} are possible`);
  if (size.some((s, a) => s > LIMITS.buildExtent[a])) {
    limits.push(`The size ${size.join(' x ')} is more than ${LIMITS.buildExtent.join(' x ')} (cells, cells, layers)`);
  }
  if (origin[2] < 0) limits.push('Some of it is below the ground (z must be 0 or more)');

  return {
    pieces: local.map((p) => ({ ...p, effect: p.effect ?? 'steady', studsHidden: covered.has(p.path) })),
    origin,
    size,
    grid,
    depth,
    overlaps,
    loose: grid.loose(),
    limits,
    broken: [...missing.map((m) => `${m} does not exist`), ...cycles.map((c) => `A build cannot contain itself: ${c}`)],
  };
}

const some = (list: readonly string[], max = 5): string =>
  list.slice(0, max).join(', ') + (list.length > max ? ` and ${list.length - max} more` : '');

export const describeOverlaps = (overlaps: readonly Overlap[], max = 3): string =>
  some(overlaps.map(({ a, b, cell }) => `${a} and ${b} at (${cell.join(', ')})`), max);
export const describeLoose = (loose: readonly string[]): string =>
  `${loose.length} loose ${loose.length === 1 ? 'piece' : 'pieces'} not connected to the ground: ${some(loose)}`;

export function analysisWarnings({ broken, limits, overlaps, loose }: BuildAnalysis): string[] {
  const out = [...broken, ...limits];
  if (overlaps.length) out.push(`Pieces overlap: ${describeOverlaps(overlaps)}`);
  if (loose.length) out.push(describeLoose(loose));
  return out;
}

export interface ResolvedBuild {
  pieces: FlatPiece[];
  origin: Vec3;
  size: Vec3;
  warnings: string[];
}
/** All bricks of a build, in the build's own coordinates. Never fails: whatever is wrong becomes a warning. */
export function resolveBuild(build: BuildDef, lib: Library): ResolvedBuild {
  const analysis = analyseBuild(build, lib);
  const { pieces, origin, size } = analysis;
  return { pieces, origin, size, warnings: analysisWarnings(analysis) };
}

// ---------------------------------------------------------------------------------------------
// Who uses what
// ---------------------------------------------------------------------------------------------

export const childBuilds = (build: BuildDef): Set<string> =>
  new Set(build.pieces.flatMap((p) => (p.build === undefined ? [] : [p.build])));

/** All builds inside a build, at any depth. Contains `id` itself only if there is a cycle. */
export function dependencies(id: string, lib: Library): Set<string> {
  const found = new Set<string>();
  const queue = [id];
  for (let next = queue.pop(); next !== undefined; next = queue.pop()) {
    const build = lib.build(next);
    if (!build) continue;
    for (const child of childBuilds(build)) {
      if (found.has(child)) continue;
      found.add(child);
      queue.push(child);
    }
  }
  return found;
}

/** Whether a build would contain itself if `child` were put into it. */
export const wouldCycle = (child: string, into: string, lib: Library): boolean =>
  child === into || dependencies(child, lib).has(into);

/** Ids of the builds and stories that use an item directly. */
export function usersOf(kind: 'brick' | 'build', id: string, lib: Catalog): { builds: string[]; stories: string[] } {
  const uses = (item: { brick?: string; build?: string }) => item[kind] === id;
  return {
    builds: [...lib.builds()].filter((b) => b.pieces.some(uses)).map((b) => b.id),
    stories: [...lib.stories()].filter((s) => s.scenes.some((scene) => scene.actors.some(uses))).map((s) => s.id),
  };
}

// ---------------------------------------------------------------------------------------------
// Saving over something that other builds use
// ---------------------------------------------------------------------------------------------

/** Moves a build so that its lowest corner is (0, 0, 0), as saved builds have it. */
export function moveToOrigin(build: BuildDef, lib: Library): BuildDef {
  return shiftPieces(build, buildBox(build, lib).origin);
}

function shiftPieces(build: BuildDef, [x, y, z]: Vec3): BuildDef {
  if (!x && !y && !z) return build;
  return { ...build, pieces: build.pieces.map((p) => ({ ...p, pos: [p.pos[0] - x, p.pos[1] - y, p.pos[2] - z] })) };
}

/** How the box of a saved build changes. */
export interface BoxChange {
  build: string;
  /** Extent before and after. */
  before: Vec3;
  after: Vec3;
  /** The new lowest corner, seen from the old one. */
  origin: Vec3;
}

/**
 * Moves the references to changed builds so that everything in them that has not changed stays where it
 * was. To be applied to each build that contains them, also to the undo history of a working copy.
 */
export function keepInPlace(build: BuildDef, changes: readonly BoxChange[]): BuildDef {
  const byId = new Map(changes.map((c) => [c.build, c]));
  let moved = false;
  const pieces = build.pieces.map((p) => {
    const change = p.build === undefined ? undefined : byId.get(p.build);
    if (!change) return p;
    const [x, y, z] = turnBox(change.origin, change.after, change.before, p.rot ?? 0);
    if (!x && !y && !z) return p;
    moved = true;
    return { ...p, pos: [p.pos[0] + x, p.pos[1] + y, p.pos[2] + z] as Vec3 };
  });
  return moved ? { ...build, pieces } : build;
}

/** A build as it is in a working copy or in its history. */
export interface OpenBuild {
  build: BuildDef;
  /** Where the origin of the saved build lies in these coordinates. None if it was never saved. */
  frame?: Vec3;
}

/**
 * The frame of a snapshot of build `id` after others were saved: when a parent is moved to the origin again,
 * its origin is somewhere else in the coordinates of the snapshot. Goes together with keepInPlace(), for
 * each working copy and each entry of its history. No frame stays no frame.
 */
export function moveFrame(id: string, frame: Vec3 | undefined, changes: readonly BoxChange[]): Vec3 | undefined {
  const change = changes.find((c) => c.build === id);
  return frame && change ? [frame[0] + change.origin[0], frame[1] + change.origin[1], frame[2] + change.origin[2]] : frame;
}

export interface SavePlan<T> {
  /** What to save; a build is moved to the origin. */
  item: T;
  /** Saved builds that have to be saved again because pieces in them moved, the item not included. */
  parents: BuildDef[];
  /** The open builds in the order given, corrected in the same way. */
  open: OpenBuild[];
  /** For a build: the lowest corner of the working copy, which is its frame once this is saved. */
  frame?: Vec3;
  /** For keepInPlace() and moveFrame(), e.g. on the undo history. */
  changes: BoxChange[];
  /** Reasons to refuse: builds that would break. Problems of the item itself are left to checkBuild(). */
  problems: string[];
  /** Pieces in other builds that lose their hold. */
  warnings: string[];
}

export interface SaveOptions {
  /** Working copies of builds that may use the item. Not the one that is being saved. */
  open?: readonly OpenBuild[];
  /**
   * Where the origin of the saved build lies in the coordinates of the new version. A working copy stays
   * where it is when it is saved, so this is the `frame` of the plan of that time, corrected by moveFrame()
   * since then. Default: the same place.
   */
  frame?: Vec3;
}

/** Works out what saving a brick or build under its id does to all builds that contain it. Changes nothing. */
export function planSave(target: { brick: BrickDef }, lib: Catalog, options?: SaveOptions): SavePlan<BrickDef>;
export function planSave(target: { build: BuildDef }, lib: Catalog, options?: SaveOptions): SavePlan<BuildDef>;
export function planSave(
  target: { brick?: BrickDef; build?: BuildDef },
  lib: Catalog,
  options: SaveOptions = {},
): SavePlan<BrickDef | BuildDef> {
  const { brick, build } = target;
  const open = [...(options.open ?? [])];
  const plan: SavePlan<BrickDef | BuildDef> = { item: (brick ?? build)!, parents: [], open, changes: [], problems: [], warnings: [] };
  const saved = new Map<string, BuildDef>();
  const next: Library = {
    brick: (id) => (id === brick?.id ? brick : lib.brick(id)),
    build: (id) => saved.get(id) ?? lib.build(id),
  };

  if (build) {
    const cycle = [...childBuilds(build)].find((child) => wouldCycle(child, build.id, lib));
    if (cycle !== undefined) {
      plan.problems.push(`"${build.name}" cannot contain "${lib.build(cycle)?.name ?? cycle}", because that contains "${build.name}"`);
      return plan;
    }
    const before = lib.build(build.id);
    plan.frame = buildBox(build, next).origin;
    plan.item = replace(before, build, options.frame);
  }

  /** Puts a new version of a saved build at the origin and notes how its box has changed. */
  function replace(before: BuildDef | undefined, after: BuildDef, frame?: Vec3): BuildDef {
    const now = buildBox(after, next);
    const moved = shiftPieces(after, now.origin);
    saved.set(after.id, moved);
    if (before) {
      const was = buildBox(before, lib);
      const zero = frame ?? was.origin;
      const origin: Vec3 = [now.origin[0] - zero[0], now.origin[1] - zero[1], now.origin[2] - zero[2]];
      if (origin.some((v) => v !== 0) || now.size.some((v, a) => v !== was.size[a])) {
        plan.changes.push({ build: after.id, before: was.size, after: now.size, origin });
      }
    }
    return moved;
  }

  // Every build that contains the item, children before parents, so that their new boxes are known.
  const all = new Map([...lib.builds()].map((b) => [b.id, b]));
  const affected = new Map<string, boolean>(build ? [[build.id, true]] : []);
  const visit = (parent: BuildDef): boolean => {
    const known = affected.get(parent.id);
    if (known !== undefined) return known;
    affected.set(parent.id, false);
    let hit = brick !== undefined && parent.pieces.some((p) => p.brick === brick.id);
    for (const id of childBuilds(parent)) {
      const child = all.get(id);
      // The item itself counts also if it was not saved before and the parent has only waited for it.
      if (affected.get(id) || (child && visit(child))) hit = true;
    }
    affected.set(parent.id, hit);
    if (hit) {
      const corrected = keepInPlace(parent, plan.changes);
      const moved = replace(parent, corrected);
      if (moved !== parent) plan.parents.push(moved);
      compare(`"${parent.name}"`, parent, moved);
    }
    return hit;
  };

  function compare(label: string, before: BuildDef, after: BuildDef): void {
    const was = analyseBuild(before, lib);
    const now = analyseBuild(after, next);
    const pair = ({ a, b }: Overlap) => `${a} ${b}`;
    const old = new Set(was.overlaps.map(pair));
    const overlaps = now.overlaps.filter((o) => !old.has(pair(o)));
    if (overlaps.length) plan.problems.push(`In ${label} these pieces would overlap: ${describeOverlaps(overlaps)}`);
    if (now.limits.length > was.limits.length) plan.problems.push(`${label} would be too big: ${now.limits.join('; ')}`);
    const wasLoose = new Set(was.loose);
    const loose = now.loose.filter((path) => !wasLoose.has(path));
    if (loose.length) plan.warnings.push(`${label} now has ${describeLoose(loose)}`);
  }

  for (const parent of all.values()) visit(parent);
  plan.open = open.map(({ build: copy, frame }) => {
    const corrected = keepInPlace(copy, plan.changes);
    const moved = moveFrame(copy.id, frame, plan.changes);
    const uses = copy.pieces.some((p) => (p.build !== undefined ? affected.get(p.build) : p.brick === brick?.id));
    if (uses) compare(`the open build "${copy.name}"`, copy, corrected);
    return { build: corrected, ...(moved ? { frame: moved } : {}) };
  });
  if (plan.problems.length) plan.problems.push('Nothing was saved. Save it under a new name instead, or make room in those builds first.');
  return plan;
}
