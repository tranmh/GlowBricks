import { colorCode, colorProblem, isColor, isDirect, lightColor, storedColor } from './color.js';
import { isId } from './validate.js';
import type { Color, Vec3 } from './types.js';

/** What applying a list of ops gives. The input is never changed. */
export interface Applied<T, Op> {
  item: T;
  /** The ops with ids, positions and defaults filled in: applied to the same input with the same library they give the same item. */
  ops: Op[];
  /** Ids of the new pieces, parts or actors that are still there at the end. */
  created: string[];
  /** For the undo label, to follow a name: "added 12 pieces". */
  summary: string;
  warnings: string[];
}

/** For ops that give out ids such as p1. The result has a `lastId` to pass in with the next call. */
export interface IdOptions {
  /** New ids are numbered above this, so that the id of something that has been removed does not come back. */
  lastId?: number;
}

/** An op that cannot be applied. The message is meant for whoever sent it. */
export class OpError extends Error {
  constructor(
    /** Number of the op in the list, from 1. */
    readonly number: number,
    readonly op: string,
    readonly reason: string,
  ) {
    super(`Op ${number} (${op}): ${reason}`);
    this.name = 'OpError';
  }
}

/** Gives out ids such as p1, p2, ... above all that exist and above `last`. Depends on nothing else. */
export class Ids {
  private readonly seen = new Set<string>();

  constructor(
    private readonly prefix: string,
    ids: Iterable<string>,
    /** The highest number seen or given out so far. */
    public last = 0,
  ) {
    for (const id of ids) this.note(id);
  }

  /** To be told about every id that is chosen by somebody else. */
  note(id: string): void {
    this.seen.add(id);
    const digits = id.startsWith(this.prefix) ? id.slice(this.prefix.length) : '';
    if (/^[1-9]\d{0,14}$/.test(digits)) this.last = Math.max(this.last, Number(digits));
  }

  next(): string {
    let id: string;
    // Numbers too long for note() may still be taken.
    do id = `${this.prefix}${++this.last}`;
    while (this.seen.has(id));
    return id;
  }
}

/** Counts what a list of ops does, for the summary. */
export class Tally {
  private readonly counts = new Map<string, { verb: string; noun: string; n: number }>();

  add(verb: string, n: number, noun: string): void {
    const key = `${verb} ${noun}`;
    const entry = this.counts.get(key);
    if (entry) entry.n += n;
    else this.counts.set(key, { verb, noun, n });
  }

  text(): string {
    const all = [...this.counts.values()].map(({ verb, noun, n }) => (noun ? `${verb} ${plural(n, noun)}` : verb));
    if (!all.length) return 'changed nothing';
    if (all.length <= 2) return all.join(' and ');
    return `${all.slice(0, 2).join(', ')} and more`;
  }
}

export const plural = (n: number, noun: string): string => `${n} ${noun}${n === 1 ? '' : 's'}`;

export const list = (items: readonly string[], max = 5): string =>
  items.slice(0, max).join(', ') + (items.length > max ? ` and ${items.length - max} more` : '');

/** Leaves out keys whose value is undefined, so that they do not overwrite anything: JSON has none of them. */
export const defined = <T extends object>(set: T): T =>
  Object.fromEntries(Object.entries(set).filter(([, value]) => value !== undefined)) as T;

interface Named {
  name: string;
  description?: string;
}

/** The fields of an op 'set' that are given, with names and descriptions without spaces around them. */
export function given<S extends Partial<Named>>(set: S): S {
  const out = defined(set);
  if (out.name !== undefined) out.name = out.name.trim();
  if (out.description !== undefined) out.description = out.description.trim();
  return out;
}

/** The item with these fields. An empty description is none at all. */
export function withFields<T extends Named>(item: T, set: Partial<T>): T {
  const next = { ...item, ...set };
  if (!next.description) delete next.description;
  return next;
}

/** For the summary of an op 'set'. */
export const setVerb = (kind: string, set: object): string =>
  `${Object.keys(set).join() === 'name' ? 'renamed' : 'changed'} the ${kind}`;

/**
 * The LDraw code for the colour of a brick in an op. A direct colour that is known, because the document has it already,
 * is no new one and stays: a copy of an old piece looks like the piece.
 */
export function codeFor(value: Color, key: string, fail: (reason: string) => never, isKnown: (direct: number) => boolean = () => false): number {
  if (!isColor(value)) return fail(`invalid ${key}: ${colorProblem(value)}`);
  const color = storedColor(value);
  return isDirect(color) && isKnown(color) ? color : colorCode(color);
}

/** The colour of light in an op, which may be any. */
export const lightFor = (value: Color, fail: (reason: string) => never): number =>
  isColor(value) ? lightColor(value) : fail(`invalid glowColor: ${colorProblem(value)}`);

/** Adds the direct colours that pieces or actors have to those that are known. */
export function noteDirect(items: Iterable<{ color?: Color; accent?: Color }>, known: Set<number>): Set<number> {
  for (const { color, accent } of items) {
    for (const value of [color, accent]) {
      if (value === undefined || !isColor(value)) continue;
      const stored = storedColor(value);
      if (isDirect(stored)) known.add(stored);
    }
  }
  return known;
}

/** Whether a colour is the very one that a brick has by itself. */
export const isOwn = (color: Color | undefined, own: Color | undefined): boolean =>
  color !== undefined && own !== undefined && isColor(own) && storedColor(own) === storedColor(color);

export const isWhole = (v: readonly number[], length: number): boolean =>
  Array.isArray(v) && v.length === length && v.every(Number.isInteger);

export const addVec = (a: Readonly<Vec3>, b: Readonly<Vec3>): Vec3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];

/** Why an id cannot be given to something new, or null. */
export function idProblem(id: string, taken: boolean): string | null {
  if (!isId(id)) return `"${String(id).slice(0, 40)}" is no valid id: use letters, digits, - and _`;
  return taken ? `the id "${id}" is taken already` : null;
}

/** The problems that were not there before. Numbers of actions shift, so that they do not count. */
export function newProblems(before: readonly string[], after: readonly string[]): string[] {
  const plain = (s: string) => s.replace(/action \d+/g, 'action');
  const old = before.map(plain);
  return after.filter((problem) => {
    const i = old.indexOf(plain(problem));
    if (i < 0) return true;
    old.splice(i, 1);
    return false;
  });
}
