import { cellIndex } from './brick.js';
import { colorCode, isDirect } from './color.js';
import { compactBuild, massOfBuild } from './compact.js';
import { dropMass, Grid, type Mass, type Overlap } from './grid.js';
import { BASIC_FAMILIES, EFFECTS, LIMITS } from './limits.js';
import { mirrorImage, sameCells, type MirrorImage, type Solid } from './mirror.js';
import { addVec, codeFor, given, idProblem, Ids, isOwn, isWhole, lightFor, list, newProblems, noteDirect, OpError, plural, setVerb, Tally, withFields, type Applied, type IdOptions } from './ops-common.js';
import { addTurns, turnBox, turnSize } from './parts.js';
import { basicBrick } from './presets/basics.js';
import { resolveBuild, wouldCycle, type BuildAnalysis, type Library } from './resolve.js';
import { ownId, stepsOf, stepWarnings } from './steps.js';
import { areasOf, courseOf, mergeArea, tileArea, type Area, type Rect } from './tiling.js';
import type { BasicFamily, BuildDef, BuildOp, Color, Look, Piece, Sel, Step, Turn, Vec3 } from './types.js';
import { checkBuild, nameProblems } from './validate.js';

type Op<K extends BuildOp['op']> = Extract<BuildOp, { op: K }>;

/** A brick or build at some turn, from its lowest corner. */
interface Shape extends Solid {
  mass: Mass;
  /** Builds on the longest chain, 0 for a brick. */
  depth: number;
}

export interface BuildResult extends Applied<BuildDef, BuildOp> {
  size: Vec3;
  /** Of the new build, e.g. for its grid. null only if the input was broken. */
  analysis: BuildAnalysis | null;
  /** The highest number of a piece id seen or given out, for the next call. */
  lastId: number;
}

const isTurn = (v: unknown): v is Turn => v === 0 || v === 1 || v === 2 || v === 3;
const at = (v: readonly number[]) => `(${v.join(', ')})`;
const LAYER_SIZES = [[4, 2], [2, 2], [4, 1], [2, 1], [1, 1]] as const;
const STRAIGHT: readonly BasicFamily[] = ['brick', 'plate', 'tile', 'block'];

/**
 * A build that is being changed op by op. After an op that throws it must not be used any more; use
 * applyBuildOps() where the ops may be wrong.
 */
export class BuildSession {
  private pieces: Map<string, Piece>;
  private steps: Step[] | undefined;
  private grid = new Grid();
  private readonly ids: Ids;
  private readonly shapes = new Map<string, Shape>();
  private readonly images = new Map<string, MirrorImage | null>();
  /** Pairs of pieces that overlapped from the start, because a build inside has changed. */
  private readonly clashes = new Set<string>();
  private readonly tally = new Tally();
  private readonly created = new Set<string>();
  private readonly done: BuildOp[] = [];
  private op = '';
  /** The direct colours that the build had at first or got from builds inside. Made when it is needed: old builds are large. */
  private known: Set<number> | undefined;

  constructor(
    private def: BuildDef,
    private readonly lib: Library,
    lastId = 0,
  ) {
    this.pieces = new Map(def.pieces.map((p) => [p.id, p]));
    this.steps = def.steps?.map((s) => ({ ...s, pieces: [...s.pieces] }));
    this.ids = new Ids('p', this.pieces.keys(), lastId);
    for (const piece of this.pieces.values()) {
      for (const o of this.place(piece)) this.clashes.add(pair(o.a, o.b));
    }
  }

  /** Applies one op and returns the ids of the new pieces. */
  apply(op: BuildOp): string[] {
    this.op = op.op;
    const before = new Set(this.pieces.keys());
    this.done.push(this.run(op));
    const fresh = [...this.pieces.keys()].filter((id) => !before.has(id));
    for (const id of fresh) this.created.add(id);
    return fresh;
  }

  has(id: string): boolean {
    return this.pieces.has(id);
  }

  item(): BuildDef {
    const { steps: _, ...rest } = this.def;
    return { ...rest, pieces: [...this.pieces.values()], ...(this.steps ? { steps: this.steps.map((s) => ({ ...s, pieces: [...s.pieces] })) } : {}) };
  }

  finish(): BuildResult {
    const item = this.item();
    const { problems, warnings, analysis } = checkBuild(item, this.lib, true);
    return {
      item,
      ops: this.done,
      created: [...this.created].filter((id) => this.pieces.has(id)),
      summary: this.tally.text(),
      // Problems can only come from the input: the ops themselves are checked one by one.
      warnings: [...problems, ...warnings, ...(analysis && analysis.count <= LIMITS.resolvedPieces ? stepWarnings(item, this.lib, analysis.grid) : [])],
      size: analysis?.size ?? [0, 0, 0],
      analysis,
      lastId: this.ids.last,
    };
  }

  private fail(reason: string): never {
    throw new OpError(this.done.length + 1, this.op, reason);
  }

  // -------------------------------------------------------------------------------------------
  // Shapes and places
  // -------------------------------------------------------------------------------------------

  private shape({ brick, build }: Pick<Piece, 'brick' | 'build'>, rot: Turn): Shape {
    const key = `${build === undefined ? `brick ${brick}` : `build ${build}`} ${rot}`;
    let shape = this.shapes.get(key);
    if (!shape) {
      const what: Piece = { id: 'x', pos: [0, 0, 0], rot, ...(build === undefined ? { brick } : { build }) };
      const alone: BuildDef = { id: this.def.id, name: '', pieces: [what] };
      const bricks = compactBuild(alone, this.lib);
      const resolved = resolveBuild(alone, this.lib);
      shape = {
        size: bricks.size, mass: massOfBuild(bricks), depth: build === undefined ? 0 : this.depthOf(build, new Set([this.def.id])),
        // Only to find a mirror image.
        get pieces() { return resolved.pieces; },
      };
      this.shapes.set(key, shape);
    }
    return shape;
  }

  private depthOf(build: string, seen: ReadonlySet<string>): number {
    if (seen.has(build)) return 0;
    const inside = new Set(this.lib.build(build)?.pieces.flatMap((p) => (p.build === undefined ? [] : [p.build])));
    const below = new Set([...seen, build]);
    return 1 + Math.max(0, ...[...inside].map((id) => this.depthOf(id, below)));
  }

  private sizeOf = (piece: Piece): Vec3 => this.shape(piece, piece.rot ?? 0).size;
  private mass = (piece: Piece): Mass => this.shape(piece, piece.rot ?? 0).mass;
  private place = (piece: Piece, grid = this.grid): Overlap[] => grid.addMass(piece.id, this.mass(piece), piece.pos);

  private name(id: string): string {
    const piece = this.pieces.get(id);
    return piece ? `${id} (${piece.build ?? piece.brick})` : id;
  }

  /** Puts pieces where they say, new ones as well as changed ones, all at once. */
  private put(pieces: readonly Piece[]): void {
    const added = pieces.filter((p) => !this.pieces.has(p.id)).length;
    const total = this.pieces.size + added;
    if (added && total > LIMITS.piecesPerBuild) this.fail(`this would make ${total} pieces; a build can have at most ${LIMITS.piecesPerBuild}`);
    const max = LIMITS.coordinate;
    for (const { id, pos } of pieces) {
      if (!isWhole(pos, 3)) this.fail(`${id}: the position ${at(pos)} must be three whole numbers: cells, cells, layers`);
      if (pos[2] < 0) this.fail(`${id} would be below the ground, at layer ${pos[2]}`);
      if (pos.some((v) => Math.abs(v) > max)) this.fail(`${id} would be too far away, at ${at(pos)}`);
    }

    const before = { bricks: this.grid.size, size: this.extent() };
    const bricks = pieces.reduce((n, p) => n + (this.pieces.has(p.id) ? 0 : this.mass(p).count), before.bricks);
    if (added && bricks > LIMITS.resolvedPieces) {
      this.fail(`this would make ${bricks} bricks, those of the builds inside included; at most ${LIMITS.resolvedPieces} are possible`);
    }
    const fresh = new Set(pieces.filter((p) => !this.pieces.has(p.id)).map((p) => p.id));
    this.lift(pieces.filter((p) => !fresh.has(p.id)).map((p) => p.id));
    for (const piece of pieces) this.pieces.set(piece.id, piece);
    const found = new Map<string, string>();
    for (const piece of pieces) {
      for (const { a, b, cell } of this.place(piece)) {
        const key = pair(a, b);
        if (ownId(a) === ownId(b) || this.clashes.has(key) || found.has(key)) continue;
        const mine = fresh.has(piece.id) ? `the new ${piece.build ?? piece.brick}` : this.name(piece.id);
        const other = fresh.has(ownId(a)) ? `another new ${this.pieces.get(ownId(a))!.build ?? this.pieces.get(ownId(a))!.brick}` : this.name(ownId(a));
        found.set(key, `${mine} would overlap ${other} at ${at(cell)}`);
      }
      if (found.size > 20) break;
    }
    if (found.size) this.fail(list([...found.values()], 3));

    const size = this.extent();
    if (size.some((s, a) => s > LIMITS.buildExtent[a] && s > before.size[a])) {
      this.fail(`the build would be ${size.join(' x ')}; at most ${LIMITS.buildExtent.join(' x ')} (cells, cells, layers) are possible`);
    }
  }

  private extent(): Vec3 {
    const box = this.grid.bounds();
    return box ? [box.max[0] - box.min[0], box.max[1] - box.min[1], box.max[2] - box.min[2]] : [0, 0, 0];
  }

  /** Takes pieces out of the grid. */
  private lift(ids: readonly string[]): void {
    if (ids.length * 2 > this.pieces.size) {
      this.grid = this.grid.without(new Set(ids));
      return;
    }
    for (const id of ids) this.grid.remove(id);
  }

  private take(ids: readonly string[]): void {
    this.lift(ids);
    for (const id of ids) this.pieces.delete(id);
  }

  // -------------------------------------------------------------------------------------------
  // What ops refer to
  // -------------------------------------------------------------------------------------------

  /** The selected pieces in the order of the build. Never none. */
  private select(sel: Sel): Piece[] {
    if (!this.pieces.size) this.fail('there are no pieces yet');
    if (sel === 'all') return [...this.pieces.values()];
    if (Array.isArray(sel)) {
      const wanted = new Set(sel);
      const missing = [...wanted].filter((id) => !this.pieces.has(id));
      if (missing.length) this.fail(`there is no piece ${list(missing.map((id) => `"${id}"`))}`);
      if (!wanted.size) this.fail('name at least one piece');
      return [...this.pieces.values()].filter((p) => wanted.has(p.id));
    }
    const { from, to } = sel.box;
    if (![...from, ...to].every(Number.isFinite)) this.fail('the corners of the box must be numbers');
    const min = from.map((v, a) => Math.min(v, to[a]));
    const max = from.map((v, a) => Math.max(v, to[a]));
    const touches = ({ bricks, brick, pos }: Mass, i: number, by: Vec3): boolean => {
      const { size, cells } = bricks[brick[i]];
      const place = by.map((v, a) => v + pos[i * 3 + a]);
      if (place.some((p, a) => p > max[a] || p + size[a] <= min[a])) return false;
      const low = place.map((p, a) => Math.max(0, Math.ceil(min[a] - p)));
      const high = place.map((p, a) => Math.min(size[a] - 1, Math.floor(max[a] - p)));
      for (let z = low[2]; z <= high[2]; z++) {
        for (let y = low[1]; y <= high[1]; y++) {
          for (let x = low[0]; x <= high[0]; x++) if (cells[cellIndex(size, x, y, z)]) return true;
        }
      }
      return false;
    };
    const found = [...this.pieces.values()].filter((p) => {
      const { size } = this.shape(p, p.rot ?? 0);
      if (p.pos.some((v, a) => v > max[a] || v + size[a] <= min[a])) return false;
      const mass = this.mass(p);
      for (let i = 0; i < mass.count; i++) if (touches(mass, i, p.pos)) return true;
      return false;
    });
    if (!found.length) this.fail(`there is no piece in the box from ${at(min)} to ${at(max)}`);
    return found;
  }

  private checkBrick(id: string): void {
    if (!this.lib.brick(id)) this.fail(`there is no brick "${id}"; list_bricks shows all`);
  }

  private knownColors = (): Set<number> => (this.known ??= noteDirect(this.def.pieces, new Set()));

  /** `bricks`: what will have this look. A colour that one of them has by itself stays as it is, for dress(). */
  private look({ color, accent, glow, glowColor, effect }: Look, bricks: Iterable<string | undefined>): Look {
    const out: Look = {};
    const fail = (reason: string) => this.fail(reason);
    for (const [key, value] of Object.entries({ color, accent }) as ['color' | 'accent', Color | null | undefined][]) {
      if (value === undefined) continue;
      if (value === null) this.fail(`${key} must be a colour`);
      out[key] = codeFor(value, key, fail, (direct) => {
        if (this.knownColors().has(direct)) return true;
        for (const id of new Set(bricks)) if (id !== undefined && isOwn(direct, this.lib.brick(id)?.[key])) return true;
        return false;
      });
    }
    if (glowColor !== undefined) out.glowColor = glowColor === null ? null : lightFor(glowColor, fail);
    if (glow !== undefined) {
      if (!(glow >= 0 && glow <= 1)) this.fail('glow must be from 0 to 1');
      out.glow = glow;
    }
    if (effect !== undefined) {
      if (!EFFECTS.includes(effect)) this.fail(`effect must be one of ${EFFECTS.join(', ')}`);
      out.effect = effect;
    }
    return out;
  }

  /** The piece with this look on top of its own. What is the default anyway is left out. */
  private dress(piece: Piece, { glowColor, ...look }: Look): Piece {
    if (piece.build !== undefined && (look.color !== undefined || look.accent !== undefined)) {
      this.fail(`${this.pieces.has(piece.id) ? this.name(piece.id) : `"${piece.build}"`} is a build and keeps its own colours; only glow, glowColor and effect can be set`);
    }
    const out: Piece = { ...piece, ...look };
    // Bricks from before there were codes have direct colours. These only come from the brick itself, or from the build. A
    // code is always kept, also if it is that of the brick, so that the piece stays red when it becomes another brick.
    for (const key of ['color', 'accent'] as const) {
      const color = look[key];
      if (typeof color !== 'number' || !isDirect(color)) continue;
      if (out.brick !== undefined && isOwn(color, this.lib.brick(out.brick)?.[key])) delete out[key];
      else if (!this.knownColors().has(color)) out[key] = colorCode(color);
    }
    if (glowColor === null) delete out.glowColor;
    else if (glowColor !== undefined) out.glowColor = glowColor;
    if (out.glow === 0) delete out.glow;
    // On a build, steady stops the effects inside.
    if (out.effect === 'steady' && out.build === undefined) delete out.effect;
    return out;
  }

  private make(what: Pick<Piece, 'brick' | 'build'>, pos: Vec3, rot: Turn, look: Look = {}, id = this.ids.next()): Piece {
    const { brick, build } = what;
    return this.dress({ id, ...(build === undefined ? { brick } : { build }), pos, ...(rot ? { rot } : {}) }, look);
  }

  // -------------------------------------------------------------------------------------------
  // Steps
  // -------------------------------------------------------------------------------------------

  private enlist(ids: readonly string[]): void {
    if (!this.steps) return;
    if (!this.steps.length) this.steps.push({ pieces: [] });
    this.steps.at(-1)!.pieces.push(...ids);
  }

  private delist(ids: readonly string[]): void {
    if (!this.steps) return;
    const gone = new Set(ids);
    for (const step of this.steps) step.pieces = step.pieces.filter((id) => !gone.has(id));
    this.tidySteps();
  }

  private tidySteps(): void {
    this.steps = this.steps?.filter((s) => s.pieces.length);
    if (!this.steps?.length) this.steps = undefined;
  }

  /** Puts pieces that are in no step into this one; the number after the last makes a new step. */
  private assign(ids: readonly string[], index: number): void {
    const count = this.steps?.length ?? 0;
    if (!Number.isInteger(index) || index < 0 || index > count) {
      this.fail(`there is no step ${index}: use 0 to ${count}${count ? `, where ${count} makes a new one` : ''}`);
    }
    this.steps ??= [];
    if (index === count) this.steps.push({ pieces: [] });
    this.steps[index].pieces.push(...ids);
  }

  /** From now on the steps are no longer automatic. */
  private fixSteps(): void {
    this.steps ??= stepsOf({ ...this.def, steps: undefined, pieces: [...this.pieces.values()] });
  }

  // -------------------------------------------------------------------------------------------
  // The ops. Each returns itself with everything filled in.
  // -------------------------------------------------------------------------------------------

  private run(op: BuildOp): BuildOp {
    switch (op.op) {
      case 'add':
        return this.add(op);
      case 'layer':
        return this.layer(op);
      case 'fill':
        return this.fill(op);
      case 'mirror':
        return this.mirror(op);
      case 'steps':
        return this.setSteps(op);
      case 'move': {
        const pieces = this.select(op.pieces);
        if (!isWhole(op.by, 3)) this.fail('by must be three whole numbers: cells, cells, layers');
        this.put(pieces.map((p) => ({ ...p, pos: addVec(p.pos, op.by) })));
        this.tally.add('moved', pieces.length, 'piece');
        return op;
      }
      case 'turn':
        this.turn(op);
        return op;
      case 'repeat':
        this.repeat(op);
        return op;
      case 'paint': {
        const pieces = this.select(op.pieces);
        const look = this.look(op, pieces.map((p) => p.brick));
        if (!Object.keys(look).length) this.fail('say what to change: color, accent, glow, glowColor or effect');
        for (const p of pieces.map((piece) => this.dress(piece, look))) this.pieces.set(p.id, p);
        this.tally.add('painted', pieces.length, 'piece');
        return { op: 'paint', pieces: op.pieces, ...look };
      }
      case 'replace': {
        const pieces = this.select(op.pieces);
        this.checkBrick(op.brick);
        this.put(
          pieces.map((piece) => {
            const { build: _, ...rest } = piece;
            return this.dress({ ...rest, brick: op.brick }, {});
          }),
        );
        this.tally.add('replaced', pieces.length, 'piece');
        return op;
      }
      case 'remove': {
        const ids = this.select(op.pieces).map((p) => p.id);
        this.take(ids);
        this.delist(ids);
        this.tally.add('removed', ids.length, 'piece');
        return op;
      }
      case 'ungroup':
        this.ungroup(op);
        return op;
      case 'step': {
        const ids = this.select(op.pieces).map((p) => p.id);
        this.fixSteps();
        const gone = new Set(ids);
        for (const step of this.steps!) step.pieces = step.pieces.filter((id) => !gone.has(id));
        this.assign(ids, op.step);
        this.tidySteps();
        this.tally.add('put into a step', 1, '');
        return op;
      }
      case 'set': {
        const { op: _, ...fields } = op;
        const set = given(fields);
        if (!Object.keys(set).length) this.fail('give a name or a description');
        const next = withFields(this.def, set);
        const problems = newProblems(nameProblems(this.def), nameProblems(next));
        if (problems.length) this.fail(problems.join('; '));
        this.def = next;
        this.tally.add(setVerb('build', set), 1, '');
        return { op: 'set', ...set };
      }
      default:
        return this.fail('there is no such op');
    }
  }

  private add(op: Op<'add'>): BuildOp {
    const { brick, build, on, rot = 0, step } = op;
    if ((brick === undefined) === (build === undefined)) this.fail('give either brick or build');
    if (!isTurn(rot)) this.fail('rot must be 0, 1, 2 or 3');
    if (brick !== undefined) this.checkBrick(brick);
    if (build !== undefined) this.checkChild(build);
    if (op.id !== undefined) {
      const problem = idProblem(op.id, this.pieces.has(op.id));
      if (problem) this.fail(problem);
      this.ids.note(op.id);
    }
    const look = this.look(op, [brick]);
    if (!isWhole(op.at, 2) && !isWhole(op.at, 3)) this.fail('at must be [x, y] or [x, y, z] in whole cells and layers');

    let pos: Vec3 = [op.at[0], op.at[1], op.at[2] ?? 0];
    if (on !== undefined) {
      const base = this.pieces.get(on) ?? this.fail(`there is no piece "${on}" to put it on`);
      if (op.at.length === 3) this.fail(`with "on", at is [x, y] from the lowest corner of ${on}; the layer is its top`);
      pos = addVec(base.pos, [pos[0], pos[1], this.sizeOf(base)[2]]);
    }
    const what = build === undefined ? { brick } : { build };
    let piece = this.make(what, pos, rot, look, op.id);
    if (on === undefined && op.at.length === 2) {
      const z = dropMass(this.grid, this.mass(piece), [pos[0], pos[1]]);
      piece = { ...piece, pos: [pos[0], pos[1], z] };
    }
    if (step !== undefined) this.fixSteps();
    this.put([piece]);
    if (step === undefined) this.enlist([piece.id]);
    else this.assign([piece.id], step);
    this.tally.add('added', 1, 'piece');
    return { op: 'add', ...what, at: piece.pos, rot, id: piece.id, ...(step === undefined ? {} : { step }), ...look };
  }

  private checkChild(id: string): void {
    const child = this.lib.build(id) ?? this.fail(`there is no build "${id}"; list_builds shows all`);
    if (wouldCycle(id, this.def.id, this.lib)) this.fail(`"${child.name}" contains this build, so that it cannot be put into it`);
    const depth = 1 + this.shape({ build: id }, 0).depth;
    if (depth > LIMITS.nestingDepth) this.fail(`builds inside builds would be ${depth} levels deep; at most ${LIMITS.nestingDepth} are possible`);
  }

  private layer(op: Op<'layer'>): BuildOp {
    const { rows, z } = op;
    const [x0, y0] = op.at ?? [0, 0];
    if (!isWhole([x0, y0, z], 3)) this.fail('z and at must be whole numbers');
    const text = rows.map((row) => [...row]);
    const [w, d] = [Math.max(0, ...text.map((r) => r.length)), text.length];
    if (w > LIMITS.buildExtent[0] || d > LIMITS.buildExtent[1]) this.fail(`the drawing can have at most ${LIMITS.buildExtent[1]} rows of ${LIMITS.buildExtent[0]} characters`);

    const looks = new Map<string, Look>();
    const legend: Op<'layer'>['legend'] = {};
    for (const [char, entry] of Object.entries(op.legend)) {
      if ([...char].length !== 1) this.fail(`the legend must name single characters, not "${char}"`);
      if (char === '.' || char === ' ') this.fail(`"${char}" always means empty and cannot be in the legend`);
      if ('brick' in entry) this.checkBrick(entry.brick);
      else if (!basicBrick(entry.family, 1, 1)) this.fail(`the family of "${char}" must be one of ${BASIC_FAMILIES.join(', ')}`);
      const look = this.look(entry, ['brick' in entry ? entry.brick : basicBrick(entry.family, 1, 1)?.id]);
      looks.set(char, look);
      legend[char] = 'brick' in entry ? { brick: entry.brick, ...look } : { family: entry.family, ...look };
    }

    // The first row is the back one.
    const areas = areasOf(w, d, (x, y) => {
      const char = text[d - 1 - y][x] ?? '.';
      if (char === '.' || char === ' ') return null;
      if (!looks.has(char)) this.fail(`"${char}" in row ${d - y} is not in the legend`);
      return char;
    });
    const found: { brick: string; look: Look; pos: Vec3; rot: Turn }[] = [];
    for (const { key, x, y, area } of areas) {
      const entry = legend[key];
      const corner: Vec3 = [x0 + x, y0 + y, z];
      for (const r of 'brick' in entry ? this.tile(entry.brick, area, key, corner) : this.merge(entry.family, area, corner)) {
        found.push({ brick: r.brick, look: looks.get(key)!, pos: addVec(corner, [r.x, r.y, 0]), rot: r.rot });
      }
    }
    if (!found.length) this.fail('the rows are empty');
    this.addAll(found);
    return { op: 'layer', z, at: [x0, y0], rows, legend };
  }

  private merge(family: BasicFamily, area: Area, [x0, y0, z]: Vec3): (Rect & { brick: string; rot: Turn })[] {
    const sizes = LAYER_SIZES.filter(([long, short]) => basicBrick(family, short, long));
    const below = (x: number, y: number) => this.grid.at(x0 + x, y0 + y, z - 1);
    return mergeArea(area, sizes, below).map((r) => ({
      ...r,
      brick: basicBrick(family, Math.min(r.w, r.d), Math.max(r.w, r.d))!.id,
      rot: r.w > r.d ? 1 : 0,
    }));
  }

  private tile(brick: string, area: Area, char: string, corner: Vec3): (Rect & { brick: string; rot: Turn })[] {
    const [w, d] = this.lib.brick(brick)!.size;
    const rects = tileArea(area, w, d);
    if (!rects) {
      this.fail(`the "${char}" cells next to ${at(corner)} cannot be covered with ${brick}, which takes ${w} x ${d} cells`);
    }
    return rects.map((r) => ({ ...r, brick, rot: r.w === w && r.d === d ? 0 : 1 }));
  }

  /** Adds pieces in a fixed order: bottom-up, from back to front and left to right. */
  private addAll(found: { brick: string; look: Look; pos: Vec3; rot: Turn }[]): void {
    found.sort((a, b) => a.pos[2] - b.pos[2] || b.pos[1] - a.pos[1] || a.pos[0] - b.pos[0]);
    const pieces = found.map(({ brick, look, pos, rot }) => this.make({ brick }, pos, rot, look));
    this.put(pieces);
    this.enlist(pieces.map((p) => p.id));
    this.tally.add('added', pieces.length, 'piece');
  }

  private fill(op: Op<'fill'>): BuildOp {
    const { brick } = op;
    this.checkBrick(brick);
    if (op.rot !== undefined && !isTurn(op.rot)) this.fail('rot must be 0, 1, 2 or 3');
    if (!isWhole([...op.from, ...op.to], 6)) this.fail('from and to must be whole numbers: cells, cells, layers');
    const look = this.look(op, [brick]);
    const from = op.from.map((v, a) => Math.min(v, op.to[a])) as Vec3;
    const room = op.from.map((v, a) => Math.abs(v - op.to[a]) + 1) as Vec3;
    const def = this.lib.brick(brick)!;
    const family = STRAIGHT.find((f) => basicBrick(f, def.size[0], def.size[1])?.id === brick);
    // Straight bricks run along the longer side of the box unless told otherwise.
    const lengthwise = family && def.size[0] !== def.size[1] && room[0] !== room[1] && def.size[0] > def.size[1] !== room[0] > room[1];
    const rot = op.rot ?? (lengthwise ? 1 : 0);
    const size = turnSize(def.size, rot);
    const pieces = (room[0] * room[1] * room[2]) / (size[0] * size[1] * size[2]);
    if (pieces > LIMITS.piecesPerBuild) this.fail(`this would take about ${Math.round(pieces)} pieces; a build can have at most ${LIMITS.piecesPerBuild}`);

    const along = size[0] >= size[1] ? 0 : 1;
    const across = 1 - along;
    /** The brick of the family with this length and width in the box, and its turn. */
    const cut = (length: number, width: number): { brick: string; rot: Turn } | null => {
      if (length === size[along] && width === size[across]) return { brick, rot };
      if (!family) return null;
      const [w, d] = along === 0 ? [length, width] : [width, length];
      const straight = basicBrick(family, w, d);
      if (straight) return { brick: straight.id, rot: 0 };
      const turned = basicBrick(family, d, w);
      return turned ? { brick: turned.id, rot: 1 } : null;
    };
    /** The lengths of one straight course of this width through the box. */
    const lengths = (width: number, shift: number) => courseOf(room[along], size[along], shift, (length) => cut(length, width) !== null);
    const widths = courseOf(room[across], size[across], 0, (width) => lengths(width, 0) !== null);
    if (room[2] % size[2] || !widths) this.unfillable(brick, size, room);

    const found: { brick: string; look: Look; pos: Vec3; rot: Turn }[] = [];
    for (let z = 0; z < room[2]; z += size[2]) {
      let v = 0;
      for (const width of widths) {
        const shift = (z / size[2]) % 2 ? Math.floor(size[along] / 2) : 0;
        const course =
          (shift && family ? lengths(width, shift) : null) ?? lengths(width, 0) ?? this.unfillable(brick, size, room);
        let u = 0;
        for (const length of course) {
          const offset: Vec3 = along === 0 ? [u, v, z] : [v, u, z];
          found.push({ ...cut(length, width)!, look, pos: addVec(from, offset) });
          u += length;
        }
        v += width;
      }
    }
    this.addAll(found);
    return { op: 'fill', brick, from: op.from, to: op.to, rot, ...look };
  }

  private unfillable(brick: string, size: Vec3, room: Vec3): never {
    return this.fail(`${room.join(' x ')} cannot be filled with ${brick} without gaps: it takes ${size.join(' x ')} (cells, cells, layers)`);
  }

  private turn(op: Op<'turn'>): void {
    const pieces = this.select(op.pieces);
    const { quarter } = op;
    if (quarter !== 1 && quarter !== 2 && quarter !== 3) this.fail('quarter must be 1, 2 or 3');
    const min: Vec3 = [Infinity, Infinity, Infinity];
    const max: Vec3 = [-Infinity, -Infinity, -Infinity];
    for (const p of pieces) {
      this.sizeOf(p).forEach((s, a) => {
        min[a] = Math.min(min[a], p.pos[a]);
        max[a] = Math.max(max[a], p.pos[a] + s);
      });
    }
    const size: Vec3 = [max[0] - min[0], max[1] - min[1], max[2] - min[2]];
    const turned = turnSize(size, quarter);
    // Rounded in such a way that turning on or back leads to the old place again.
    const lowest = (a: 0 | 1) => Math.ceil((min[a] + max[a]) / 2) - Math.ceil(turned[a] / 2);
    const corner: Vec3 = [lowest(0), lowest(1), min[2]];
    this.put(
      pieces.map((p) => {
        const local = addVec(p.pos, [-min[0], -min[1], -min[2]]);
        return withTurn({ ...p, pos: addVec(corner, turnBox(local, this.sizeOf(p), size, quarter)) }, addTurns(p.rot ?? 0, quarter));
      }),
    );
    this.tally.add('turned', pieces.length, 'piece');
  }

  private repeat(op: Op<'repeat'>): void {
    const pieces = this.select(op.pieces);
    const { count, by } = op;
    if (!Number.isInteger(count) || count < 1) this.fail('count must be a whole number, at least 1');
    if (!isWhole(by, 3)) this.fail('by must be three whole numbers: cells, cells, layers');
    const total = this.pieces.size + count * pieces.length;
    if (total > LIMITS.piecesPerBuild) this.fail(`this would make ${total} pieces; a build can have at most ${LIMITS.piecesPerBuild}`);
    const copies: Piece[] = [];
    for (let n = 1; n <= count; n++) {
      for (const p of pieces) copies.push({ ...p, id: this.ids.next(), pos: addVec(p.pos, [by[0] * n, by[1] * n, by[2] * n]) });
    }
    this.put(copies);
    this.enlist(copies.map((p) => p.id));
    this.tally.add('added', copies.length, 'piece');
  }

  private mirror(op: Op<'mirror'>): BuildOp {
    const { axis, copy = true } = op;
    const pieces = this.select(op.pieces);
    if (axis !== 'x' && axis !== 'y') this.fail('axis must be x or y');
    if (!Number.isInteger(op.at * 2)) this.fail('at must be a whole number, for a plane between cells, or end in .5, for one through a column');
    const a = axis === 'x' ? 0 : 1;
    const out: Piece[] = [];
    for (const piece of pieces) {
      const rot = piece.rot ?? 0;
      const key = `${axis} ${rot} ${piece.build ?? ''}/${piece.brick ?? ''} ${piece.color} ${piece.accent}`;
      let image = this.images.get(key);
      if (image === undefined) {
        image = mirrorImage(piece, rot, axis, this.lib, (what, turn) => {
          const shape = this.shape(what, turn);
          // Only the colours of the piece can tell its two sides apart; its glow covers all of it.
          if (what.build !== undefined || (piece.color === undefined && piece.accent === undefined)) return shape;
          return { ...shape, pieces: shape.pieces.map((p) => ({ ...p, color: piece.color ?? p.color, accent: piece.accent ?? p.accent })) };
        });
        this.images.set(key, image);
      }
      if (!image) {
        this.fail(
          piece.build === undefined
            ? `${this.name(piece.id)} has no mirror image: no turn of it looks like one, and it has no partner brick`
            : `${this.name(piece.id)} has no mirror image: no turn of that build looks like one. Ungroup it first, or leave it out`,
        );
      }
      const pos: Vec3 = [...piece.pos];
      pos[a] = op.at * 2 - piece.pos[a] - this.sizeOf(piece)[a];
      // On the plane there is no room for a copy that takes the very cells of the piece, and no need for it.
      if (pos[a] === piece.pos[a] && (image.same || (copy && sameCells(this.shape(piece, rot), this.shape(image.what, image.rot), this.lib)))) continue;
      const { brick: _b, build: _c, ...rest } = piece;
      const { brick, build } = image.what;
      const { id, ...more } = rest;
      out.push(withTurn({ id: copy ? this.ids.next() : id, ...(build === undefined ? { brick } : { build }), ...more, pos }, image.rot));
    }
    this.put(out);
    if (copy) this.enlist(out.map((p) => p.id));
    if (copy) this.tally.add('added', out.length, 'piece');
    else this.tally.add('mirrored', pieces.length, 'piece');
    return { op: 'mirror', pieces: op.pieces, axis, at: op.at, copy };
  }

  private ungroup(op: Op<'ungroup'>): void {
    const selected = this.select(op.pieces);
    const groups = new Map(selected.filter((p) => p.build !== undefined).map((p) => [p.id, p]));
    const bricks = selected.filter((p) => !groups.has(p.id));
    if (Array.isArray(op.pieces) && bricks.length) this.fail(`${list(bricks.map((p) => this.name(p.id)))} is a brick and not a build`);
    if (!groups.size) this.fail('there is no build among these pieces');

    const parts = new Map<string, Piece[]>();
    for (const group of groups.values()) {
      const child = this.lib.build(group.build!) ?? this.fail(`the build "${group.build}" of ${group.id} does not exist`);
      if (wouldCycle(child.id, this.def.id, this.lib)) this.fail(`"${child.name}" contains this build`);
      const rot = group.rot ?? 0;
      const space = this.shape(group, 0).size;
      const low: Vec3 = [Infinity, Infinity, Infinity];
      for (const p of child.pieces) p.pos.forEach((v, a) => (low[a] = Math.min(low[a], v)));
      noteDirect(child.pieces, this.knownColors());
      const inner = child.pieces.map((p): Piece => {
        const local = addVec(p.pos, [-low[0], -low[1], -low[2]]);
        const piece: Piece = { ...p, id: this.ids.next(), pos: addVec(group.pos, turnBox(local, this.sizeOf(p), space, rot)) };
        const glow = Math.max(p.glow ?? 0, group.glow ?? 0);
        const look: Look = { ...(glow ? { glow } : {}) };
        if (group.glowColor !== undefined) look.glowColor = group.glowColor;
        if (group.effect !== undefined) look.effect = group.effect;
        return withTurn(this.dress(piece, look), addTurns(p.rot ?? 0, rot));
      });
      parts.set(group.id, inner);
    }

    const order = [...this.pieces.keys()].flatMap((id) => parts.get(id)?.map((p) => p.id) ?? [id]);
    this.take([...groups.keys()]);
    const all = [...parts.values()].flat();
    // Whatever overlaps inside the child did so before.
    for (const inner of parts.values()) this.knowClashes(inner);
    this.put(all);
    this.pieces = new Map(order.map((id) => [id, this.pieces.get(id)!]));
    for (const step of this.steps ?? []) step.pieces = step.pieces.flatMap((id) => parts.get(id)?.map((p) => p.id) ?? [id]);
    this.tidySteps();
    this.tally.add('ungrouped', groups.size, 'build');
  }

  private knowClashes(pieces: readonly Piece[]): void {
    const grid = new Grid();
    for (const piece of pieces) for (const o of this.place(piece, grid)) this.clashes.add(pair(o.a, o.b));
  }

  private setSteps(op: Op<'steps'>): BuildOp {
    this.tally.add('set the steps', 1, '');
    if (op.steps === 'auto') {
      this.steps = undefined;
      return op;
    }
    const left = new Set(this.pieces.keys());
    const steps = op.steps.map(({ title, note, pieces }, i): Step => {
      if ((title ?? '').length > LIMITS.nameLength) this.fail(`the title of step ${i + 1} can have at most ${LIMITS.nameLength} characters`);
      if ((note ?? '').length > LIMITS.textLength) this.fail(`the note of step ${i + 1} can have at most ${LIMITS.textLength} characters`);
      for (const id of pieces) {
        if (!left.delete(id)) this.fail(this.pieces.has(id) ? `${id} is in the steps more than once` : `there is no piece "${id}" (step ${i + 1})`);
      }
      return { ...(title ? { title } : {}), ...(note ? { note } : {}), pieces: [...pieces] };
    });
    if (left.size) this.fail(`each piece must be in one step; these are in none: ${list([...left])}`);
    this.steps = steps;
    this.tidySteps();
    return { op: 'steps', steps: steps.filter((s) => s.pieces.length).map((s) => ({ ...s, pieces: [...s.pieces] })) };
  }
}

/** Names two overlapping bricks by the pieces of the build that they belong to. */
function pair(a: string, b: string): string {
  const [x, y] = [ownId(a), ownId(b)].sort();
  return `${x} ${y}`;
}

function withTurn(piece: Piece, rot: Turn): Piece {
  const { rot: _, ...rest } = piece;
  return rot ? { ...rest, rot } : rest;
}

/** Applies all ops in order, or throws an OpError and changes nothing. */
export function applyBuildOps(def: BuildDef, ops: readonly BuildOp[], lib: Library, { lastId }: IdOptions = {}): BuildResult {
  if (ops.length > LIMITS.opsPerCall) throw new Error(`At most ${plural(LIMITS.opsPerCall, 'op')} are possible at once`);
  const session = new BuildSession(def, lib, lastId);
  for (const op of ops) session.apply(op);
  return session.finish();
}
