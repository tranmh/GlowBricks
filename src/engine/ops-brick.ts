import { compileBrick } from './brick.js';
import { isColor, toHex } from './color.js';
import { LIMITS } from './limits.js';
import { addVec, defined, given, idProblem, Ids, newProblems, OpError, setVerb, Tally, withFields, type Applied, type IdOptions } from './ops-common.js';
import type { BrickDef, BrickOp, Part } from './types.js';
import { validateBrick } from './validate.js';

/** Invalid colours are left as they are for the validator to report. */
const hex = (color: string): string => (color !== 'main' && color !== 'accent' && isColor(color) ? toHex(color) : color);

export interface BrickResult extends Applied<BrickDef, BrickOp> {
  size: BrickDef['size'];
  /** The highest number of a part id seen or given out, for the next call. */
  lastId: number;
}

/** What can change in a part without changing the shape of the brick. */
const LOOKS: readonly string[] = ['id', 'color', 'glow'] satisfies (keyof Part)[];

/** Applies all ops in order, or throws an OpError and changes nothing. */
export function applyBrickOps(def: BrickDef, ops: readonly BrickOp[], { lastId }: IdOptions = {}): BrickResult {
  if (ops.length > LIMITS.opsPerCall) throw new Error(`At most ${LIMITS.opsPerCall} ops are possible at once`);
  const ids = new Ids('p', def.parts.map((p) => p.id), lastId);
  const tally = new Tally();
  const created = new Set<string>();
  let item = def;
  let problems = validateBrick(def, true);

  const done = ops.map((op, i): BrickOp => {
    const fail = (reason: string): never => {
      throw new OpError(i + 1, op.op, reason);
    };
    const find = (id: string): Part =>
      item.parts.find((p) => p.id === id) ?? fail(`there is no part "${id}"; the parts are: ${item.parts.map((p) => p.id).join(', ') || 'none'}`);
    const add = (part: Part) => {
      const problem = idProblem(part.id, item.parts.some((p) => p.id === part.id));
      if (problem) fail(problem);
      ids.note(part.id);
      created.add(part.id);
      tally.add('added', 1, 'part');
      reshape({ parts: [...item.parts, part] });
    };
    /** A brick whose shape has changed is no longer the mirror image of its partner. */
    const reshape = (change: Partial<BrickDef>) => {
      const { mirror: _, ...rest } = item;
      item = { ...rest, ...change };
    };

    let result: BrickOp = op;
    switch (op.op) {
      case 'add_part': {
        const part: Part = { ...op.part, id: op.part.id ?? ids.next(), color: hex(op.part.color) };
        add(part);
        result = { op: 'add_part', part };
        break;
      }
      case 'copy_part': {
        const from = find(op.id);
        add({ ...from, id: ids.next(), pos: addVec(from.pos, op.by) });
        break;
      }
      case 'set_part': {
        const from = find(op.id);
        const set = defined(op.set);
        if (set.color !== undefined) set.color = hex(set.color);
        const part: Part = { ...from, ...set };
        // Another shape cannot always lie or stand on its head.
        if (set.kind !== undefined && set.kind !== from.kind && set.tip === undefined) delete part.tip;
        if (part.id !== from.id) {
          const problem = idProblem(part.id, item.parts.some((p) => p.id === part.id));
          if (problem) fail(problem);
          ids.note(part.id);
          if (created.delete(from.id)) created.add(part.id);
        }
        const parts = item.parts.map((p) => (p === from ? part : p));
        if (Object.keys(set).every((key) => LOOKS.includes(key))) item = { ...item, parts };
        else reshape({ parts });
        tally.add('changed', 1, 'part');
        result = { op: 'set_part', id: op.id, set };
        break;
      }
      case 'remove_part': {
        const gone = find(op.id);
        reshape({ parts: item.parts.filter((p) => p !== gone) });
        created.delete(gone.id);
        tally.add('removed', 1, 'part');
        break;
      }
      case 'set': {
        const { op: _, ...fields } = op;
        const set = given(fields);
        if (!Object.keys(set).length) fail('give a name, a description, a size, a color or an accent');
        if (set.color !== undefined) set.color = hex(set.color);
        if (set.accent !== undefined) set.accent = hex(set.accent);
        if (set.size) reshape({ size: set.size });
        item = withFields(item, set);
        tally.add(setVerb('brick', set), 1, '');
        result = { op: 'set', ...set };
        break;
      }
      default:
        fail('there is no such op');
    }
    const now = validateBrick(item, true);
    const fresh = newProblems(problems, now);
    if (fresh.length) fail(fresh.slice(0, 3).join('; '));
    problems = now;
    return result;
  });

  const warnings = [...problems];
  if (!item.parts.length) warnings.push('The brick has no parts yet');
  else if (!problems.length) {
    const { studs, sockets } = compileBrick(item);
    if (!studs.length && !sockets.length) warnings.push('The brick has neither studs nor sockets, so that nothing connects to it');
  }
  return { item, ops: done, created: [...created], summary: tally.text(), warnings, size: item.size, lastId: ids.last };
}
