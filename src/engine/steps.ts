import type { Grid } from './grid.js';
import type { StepFrame } from './protocol.js';
import { analyseBuild, resolveBuild, type Library } from './resolve.js';
import type { BuildDef, Step } from './types.js';

export const PIECES_PER_STEP = 6;

/** Steps for a build that has none of its own: bottom-up, on each layer from back to front and left to right. */
export function autoSteps(build: BuildDef): Step[] {
  const ids = build.pieces
    .map(({ id, pos }) => ({ id, pos }))
    .sort((a, b) => a.pos[2] - b.pos[2] || b.pos[1] - a.pos[1] || a.pos[0] - b.pos[0])
    .map((p) => p.id);
  const steps: Step[] = [];
  for (let i = 0; i < ids.length; i += PIECES_PER_STEP) steps.push({ pieces: ids.slice(i, i + PIECES_PER_STEP) });
  return steps;
}

export const stepsOf = (build: BuildDef): Step[] => build.steps ?? autoSteps(build);

/** The piece of the build itself that a resolved brick belongs to. */
export const ownId = (path: string): string => {
  const end = path.indexOf('/');
  return end < 0 ? path : path.slice(0, end);
};

export interface EarlyPieces {
  /** From 0. */
  step: number;
  pieces: string[];
}

/**
 * The pieces that nothing holds yet when their step is done, although something will later. A child build
 * counts as one piece. Pieces that stay loose are left to BuildAnalysis.loose.
 */
export function earlyPieces(build: BuildDef, lib: Library, grid: Grid = analyseBuild(build, lib).grid): EarlyPieces[] {
  const { links, grounded } = grid.connections();
  const next = new Map<string, Set<string>>();
  const standing = new Set([...grounded].map(ownId));
  for (const [path, others] of links) {
    const id = ownId(path);
    let mine = next.get(id);
    if (!mine) next.set(id, (mine = new Set()));
    for (const other of others) mine.add(ownId(other));
  }

  const present = new Set<string>();
  const held = new Set<string>();
  const early = stepsOf(build).map((step, i): EarlyPieces => {
    for (const id of step.pieces) present.add(id);
    const queue = step.pieces.filter((id) => standing.has(id) || [...(next.get(id) ?? [])].some((n) => held.has(n)));
    for (let id = queue.pop(); id !== undefined; id = queue.pop()) {
      if (held.has(id)) continue;
      held.add(id);
      for (const n of next.get(id) ?? []) if (present.has(n) && !held.has(n)) queue.push(n);
    }
    return { step: i, pieces: step.pieces.filter((id) => !held.has(id)) };
  });
  return early.map(({ step, pieces }) => ({ step, pieces: pieces.filter((id) => held.has(id)) })).filter((e) => e.pieces.length);
}

/** One line per step with such pieces. */
export function stepWarnings(build: BuildDef, lib: Library, grid?: Grid): string[] {
  return earlyPieces(build, lib, grid).map(({ step, pieces }) => {
    const some = pieces.slice(0, 5).join(', ') + (pieces.length > 5 ? ` and ${pieces.length - 5} more` : '');
    // Ops count steps from 0.
    const what = `Step ${step + 1} (step: ${step}): nothing holds ${some} yet`;
    return build.steps ? what : `${what} (the steps are automatic; set your own with the op steps)`;
  });
}

/**
 * The pictures of the building steps. Before the first step that needs a child build come the steps of
 * that child, on its own and in the place where it will be; for further uses there is one picture each time.
 */
export function playbackSteps(build: BuildDef, lib: Library): StepFrame[] {
  // The resolved bricks under each piece, at any depth.
  const under = new Map<string, string[]>();
  for (const { path } of resolveBuild(build, lib).pieces) {
    for (let end = path.indexOf('/'); ; end = path.indexOf('/', end + 1)) {
      const key = end < 0 ? path : path.slice(0, end);
      const paths = under.get(key);
      if (paths) paths.push(path);
      else under.set(key, [path]);
      if (end < 0) break;
    }
  }
  const bricks = (paths: string[]) => paths.flatMap((p) => under.get(p) ?? []);

  const frames: StepFrame[] = [];
  const known = new Set<string>();
  const walk = (def: BuildDef, ids: string[], prefix: string): void => {
    const main = ids.length === 1;
    const children = new Map(def.pieces.map((p) => [p.id, p.build]));
    const shown: string[] = [];
    stepsOf(def).forEach((step, i) => {
      const uses = new Map<string, string[]>();
      for (const id of step.pieces) {
        const child = children.get(id);
        const path = prefix + id;
        // A missing build is shown as a single brick, which has the path itself.
        if (child === undefined || !under.has(path) || under.get(path)![0] === path) continue;
        uses.set(child, [...(uses.get(child) ?? []), path]);
      }
      for (const [child, paths] of uses) {
        const childDef = lib.build(child)!;
        let more = paths;
        if (!known.has(child)) {
          known.add(child);
          walk(childDef, [...ids, child], `${paths[0]}/`);
          more = paths.slice(1);
        }
        if (!more.length) continue;
        const all = bricks(more);
        const title = `Build ${more.length} more: ${childDef.name}`;
        frames.push({ path: [...ids, child], mode: 'sub', title, newPieces: all, shown: all, repeat: more.length });
      }

      const newPieces = bricks(step.pieces.map((id) => prefix + id));
      if (!newPieces.length) return;
      for (const path of newPieces) shown.push(path);
      const count = shown.length;
      const title = main ? (step.title ?? `Step ${i + 1}`) : `First build: ${def.name}${step.title ? ` - ${step.title}` : ''}`;
      frames.push({
        path: ids,
        mode: main ? 'main' : 'sub',
        title,
        ...(step.note === undefined ? {} : { note: step.note }),
        newPieces,
        // Cut out when it is asked for: a list for each step would add up to millions for a large build.
        get shown() { return shown.slice(0, count); },
      });
    });
  };
  walk(build, [build.id], '');
  return frames;
}
