import { BuildSession } from './ops-build.js';
import type { Library } from './resolve.js';
import type { BuildDef, BuildOp, Look, Sel, Step, Turn, Vec3 } from './types.js';

type Op<K extends BuildOp['op']> = Extract<BuildOp, { op: K }>;
type Legend = Op<'layer'>['legend'];
type Place = { rot?: Turn; on?: string; id?: string } & Look;

/**
 * Writes a build with the ops of edit_build, so that whatever they refuse, such as an overlap, throws here
 * as well. `step()` starts a step: all pieces that are added after it belong to it.
 */
export class Builder {
  private readonly session: BuildSession;
  private readonly marks: Step[] = [];

  constructor(lib: Library, info: Pick<BuildDef, 'id' | 'name' | 'description'>) {
    this.session = new BuildSession({ ...info, pieces: [] }, lib);
  }

  /** Any op. The other methods are short forms of this one. Returns the ids of the new pieces. */
  apply(op: BuildOp): string[] {
    const fresh = this.session.apply(op);
    if (fresh.length && !this.marks.length) this.marks.push({ pieces: [] });
    this.marks.at(-1)?.pieces.push(...fresh);
    return fresh;
  }

  /** Without a layer the brick drops from above. Returns its id. */
  add(brick: string, at: [number, number] | Vec3, more: Place = {}): string {
    return this.apply({ op: 'add', brick, at, ...more })[0];
  }

  /** Puts in another build. Returns the id of the piece. */
  addBuild(build: string, at: [number, number] | Vec3, more: Omit<Place, 'color' | 'accent'> = {}): string {
    return this.apply({ op: 'add', build, at, ...more })[0];
  }

  /** The first row is the back one. `at` is the lowest corner of the drawing. */
  layer(z: number, rows: string[], legend: Legend, at?: [number, number]): string[] {
    return this.apply({ op: 'layer', z, rows, legend, ...(at ? { at } : {}) });
  }

  /** Both corners belong to the box. */
  fill(brick: string, from: Vec3, to: Vec3, more: { rot?: Turn } & Look = {}): string[] {
    return this.apply({ op: 'fill', brick, from, to, ...more });
  }

  /** Adds the mirror image, or with `copy` false moves the pieces there. */
  mirror(axis: 'x' | 'y', at: number, pieces: Sel = 'all', copy = true): string[] {
    return this.apply({ op: 'mirror', axis, at, pieces, copy });
  }

  /** Adds `count` copies, each moved by `by` from the one before. */
  repeat(pieces: Sel, count: number, by: Vec3): string[] {
    return this.apply({ op: 'repeat', pieces, count, by });
  }

  move(pieces: Sel, by: Vec3): void {
    this.apply({ op: 'move', pieces, by });
  }

  turn(pieces: Sel, quarter: 1 | 2 | 3): void {
    this.apply({ op: 'turn', pieces, quarter });
  }

  paint(pieces: Sel, look: Look): void {
    this.apply({ op: 'paint', pieces, ...look });
  }

  replace(pieces: Sel, brick: string): void {
    this.apply({ op: 'replace', pieces, brick });
  }

  remove(pieces: Sel): void {
    this.apply({ op: 'remove', pieces });
  }

  ungroup(pieces: Sel): string[] {
    return this.apply({ op: 'ungroup', pieces });
  }

  step(title?: string, note?: string): void {
    this.marks.push({ ...(title ? { title } : {}), ...(note ? { note } : {}), pieces: [] });
  }

  /** The build. It has steps of its own if step() was called. */
  done(): BuildDef {
    const item = this.session.item();
    const marked = this.marks.length > 1 || this.marks.some((m) => m.title || m.note);
    if (item.steps || !marked) return item;
    const steps = this.marks.map((m) => ({ ...m, pieces: m.pieces.filter((id) => this.session.has(id)) })).filter((m) => m.pieces.length);
    return steps.length ? { ...item, steps } : item;
  }
}
