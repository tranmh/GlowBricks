/** What a kid has to take out of the box for one building step. */
import { brickOf, resolveBuild, type BuildDef, type Library, type Look, type StepFrame } from '../../engine/index.js';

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

  const flat = new Map(resolveBuild(build, lib).pieces.map((p) => [p.path, p]));
  /** How many ids of a path lead to the build that this step belongs to. */
  const depth = frame.path.length - 1;
  const inside: BuildDef | undefined = depth ? lib.build(frame.path[depth]) : build;
  const children = new Map(inside?.pieces.map((p) => [p.id, p.build]));
  const units = new Set<string>();
  for (const path of frame.newPieces) {
    const ids = path.split('/');
    const child = children.get(ids[depth]);
    if (ids.length > depth + 1 && child !== undefined) {
      const unit = ids.slice(0, depth + 1).join('/');
      if (units.has(unit)) continue;
      units.add(unit);
      add(`build ${child}`, () => ({ kind: 'build', id: child, name: nameOf(child) }));
      continue;
    }
    const piece = flat.get(path);
    if (!piece) continue;
    const { brickId, color, accent, glow, glowColor, effect } = piece;
    const look: Look = { color, accent, ...(glow ? { glow, effect } : {}), ...(glowColor ? { glowColor } : {}) };
    add(`brick ${brickId} ${JSON.stringify(look)}`, () => ({ kind: 'brick', id: brickId, name: brickOf(lib, brickId).name, look }));
  }
  return [...found.values()];
}
