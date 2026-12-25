import { Paths, type Span } from './compact.js';
import type { Grid } from './grid.js';
import type { StepFrame } from './protocol.js';
import { analyseBuild, partsOf, type Library } from './resolve.js';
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
  // The names in the grid are those of the own pieces.
  const { links: next, grounded: standing } = grid.connections();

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

/** Its lists are made when they are asked for: those of all steps would add up to billions for a large build. */
class Frame implements StepFrame {
  declare note?: string;
  declare repeat?: number;

  constructor(
    private readonly paths: Paths,
    readonly path: string[],
    readonly mode: 'sub' | 'main',
    readonly title: string,
    readonly newSpans: readonly Span[],
    /** Those of the later steps come after `until`. */
    private readonly all: readonly Span[],
    private readonly until: number,
    readonly inside: Span,
  ) {}

  get shownSpans(): readonly Span[] {
    return this.all.slice(0, this.until);
  }

  get newPieces(): string[] {
    return this.list(this.newSpans);
  }

  get shown(): string[] {
    return this.list(this.shownSpans);
  }

  private list(spans: readonly Span[]): string[] {
    const out: string[] = [];
    for (const [from, to] of spans) for (let i = from; i < to; i++) out.push(this.paths.at(i));
    return out;
  }
}

/**
 * The pictures of the building steps. Before the first step that needs a child build come the steps of
 * that child, on its own and in the place where it will be; for further uses there is one picture each time.
 */
export function playbackSteps(build: BuildDef, lib: Library): StepFrame[] {
  const frames: StepFrame[] = [];
  walkSteps(build, lib, (make) => frames.push(make()));
  return frames;
}

/** The number of playbackSteps(). */
export function countSteps(build: BuildDef, lib: Library): number {
  let count = 0;
  walkSteps(build, lib, () => count++);
  return count;
}

function walkSteps(build: BuildDef, lib: Library, visit: (make: () => StepFrame) => void): void {
  const paths = new Paths(build, partsOf(build.pieces, lib), lib);
  const known = new Set<string>();
  const walk = (def: BuildDef, ids: string[], prefix: string, inside: Span): void => {
    const main = ids.length === 1;
    const places = new Map(def.pieces.map((p, i) => [p.id, i]));
    const shown: Span[] = [];
    stepsOf(def).forEach((step, i) => {
      const uses = new Map<BuildDef, { path: string; span: Span }[]>();
      const fresh: Span[] = [];
      for (const id of step.pieces) {
        const place = places.get(id);
        if (place === undefined) continue;
        const path = prefix + id;
        const span = paths.span(def, place, inside[0], path);
        if (span[0] >= span[1]) continue;
        fresh.push(span);
        const child = paths.inside(def, place, span, path);
        if (!child) continue;
        const others = uses.get(child);
        if (others) others.push({ path, span });
        else uses.set(child, [{ path, span }]);
      }
      for (const [child, all] of uses) {
        let more = all;
        if (!known.has(child.id)) {
          known.add(child.id);
          walk(child, [...ids, child.id], `${all[0].path}/`, all[0].span);
          more = all.slice(1);
        }
        if (!more.length) continue;
        visit(() => {
          const spans = more.map((m) => m.span);
          const frame = new Frame(paths, [...ids, child.id], 'sub', `Build ${more.length} more: ${child.name}`, spans, spans, spans.length, inside);
          frame.repeat = more.length;
          return frame;
        });
      }

      if (!fresh.length) return;
      for (const span of fresh) shown.push(span);
      visit(() => {
        const title = main ? (step.title ?? `Step ${i + 1}`) : `First build: ${def.name}${step.title ? ` - ${step.title}` : ''}`;
        const frame = new Frame(paths, ids, main ? 'main' : 'sub', title, fresh, shown, shown.length, inside);
        if (step.note !== undefined) frame.note = step.note;
        return frame;
      });
    });
  };
  walk(build, [build.id], '', [0, paths.count]);
}
