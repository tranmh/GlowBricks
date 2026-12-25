/** What a kid has to take out of the box for one building step. */
import { brickOf, compactBuild, pieceAt, type BuildDef, type Library, type Look, type StepFrame } from '../../engine/index.js';

export interface Needed {
  kind: 'brick' | 'build';
  id: string;
  name: string;
  count: number;
  /** Of a brick. */
  look?: Look;
}

/** Bricks of the same kind and colours are counted together. A finished child build is one thing. */
export function neededFor(build: BuildDef, frame: StepFrame, lib: Library): Needed[] {
  const found = new Map<string, Needed>();
  const add = (key: string, make: () => Omit<Needed, 'count'>) => {
    const known = found.get(key);
    if (known) known.count++;
    else found.set(key, { ...make(), count: 1 });
  };
  const nameOf = (id: string) => lib.build(id)?.name ?? id;
  if (frame.repeat !== undefined) {
    const id = frame.path[frame.path.length - 1];
    return [{ kind: 'build', id, name: nameOf(id), count: frame.repeat }];
  }

  const bricks = compactBuild(build, lib);
  /** How many ids of a path lead to the build that this step belongs to. */
  const depth = frame.path.length - 1;
  const inside: BuildDef | undefined = depth ? lib.build(frame.path[depth]) : build;
  const children = new Map(inside?.pieces.map((p) => [p.id, p.build]));
  // A brick or a finished child build each.
  for (const [first] of frame.newSpans) {
    const { path, brickId, color, accent, glow, glowColor, effect } = pieceAt(bricks, first);
    const ids = path.split('/');
    const child = children.get(ids[depth]);
    if (ids.length > depth + 1 && child !== undefined) {
      add(`build ${child}`, () => ({ kind: 'build', id: child, name: nameOf(child) }));
      continue;
    }
    const look: Look = { color, accent, ...(glow ? { glow, effect } : {}), ...(glowColor !== undefined ? { glowColor } : {}) };
    add(`brick ${brickId} ${JSON.stringify(look)}`, () => ({ kind: 'brick', id: brickId, name: brickOf(lib, brickId).name, look }));
  }
  return [...found.values()];
}
