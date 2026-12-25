import { compileBrick } from '../brick.js';
import { colorName, DIRECT, isColor } from '../color.js';
import { compactBuild, massOfBuild } from '../compact.js';
import { Grid, massOf, type Mass } from '../grid.js';
import { EFFECTS, LIMITS } from '../limits.js';
import { plural } from '../ops-common.js';
import { addTurns, turnBox, turnSize } from '../parts.js';
import { BUILTIN, isBuiltin } from '../presets/index.js';
import { UNSAVED } from '../protocol.js';
import { allHeads, findHead, headOf, type BuildHead, type Catalog, type Library } from '../resolve.js';
import type { BrickDef, BuildDef, Effect, Part, Piece, Step, Turn, Vec3 } from '../types.js';
import { checkBuild, isId, normalizeBrick, normalizeBuild, validateBrick } from '../validate.js';
import { cornerAt, ldrawPart, partOfFile, plainFile, readTurn, turnMatrix, UNITS, type FileBox } from './parts.js';
import { embeddedBox, isCommand, LDRAW_LIMITS, LdrawError, META } from './write.js';

/** Why something of a file is not in the build. */
export type SkipReason =
  | 'unknown' | 'turned' | 'mirrored' | 'stretched' | 'off-grid' | 'overlap' | 'cycle' | 'too-many' | 'unreadable' | 'drawing';

const REASONS: Readonly<Record<SkipReason, string>> = {
  unknown: 'no such brick here',
  turned: 'not turned by a quarter turn about the vertical',
  mirrored: 'mirrored',
  stretched: 'stretched',
  'off-grid': 'between the places of the grid',
  overlap: 'in the way of others',
  cycle: 'a model inside itself',
  'too-many': 'too many parts in a model that does not fit the grid',
  unreadable: 'lines that cannot be read',
  drawing: 'lines and faces drawn in a model',
};

export interface SkippedPart {
  reason: SkipReason;
  /** The file name of the part or model, in lower case. For 'drawing' and 'unreadable' the model with the lines. */
  part: string;
  /** If the file says what it is. */
  description?: string;
  count: number;
}

export interface LdrawReport {
  /** Bricks of the build, those of the builds inside included. */
  pieces: number;
  /** Parts that are missing in it. A part in a model that is used three times counts three times. */
  skipped: number;
  reasons: Partial<Record<SkipReason, number>>;
  /** What is missing, most frequent first; at most 200 entries. */
  parts: SkippedPart[];
  /** Colours that do not exist, as written in the file. Such bricks have their own colour. */
  colors: { color: string; count: number }[];
  /** Models in the file that nothing uses; at most 50. */
  unused: string[];
  /** What was arranged in another way than in the file, and what checkBuild() warns about. */
  notes: string[];
  /** All of this for people, in a few lines. */
  summary: string;
}

export interface LdrawImport {
  /** With its lowest corner at (0, 0, 0). If the library has the very same build, it has its id. */
  build: BuildDef;
  /** Builds inside that the library does not have yet, in the order in which they must be saved. */
  builds: BuildDef[];
  /** Bricks that the library does not have yet, to be saved before the builds. */
  bricks: BrickDef[];
  report: LdrawReport;
}

export interface ImportOptions {
  /** For the build, if the file has no name for it that comes from GlowBricks. */
  name?: string;
  /**
   * Gives an id to what is new. `wanted` is free in the library and among the ids given so far, and it fits the store.
   * Not called for what the library has already. Without it the wanted id is taken.
   */
  newId?: (kind: 'brick' | 'build', wanted: string, name: string) => string;
  /** Instead of LDRAW_LIMITS.textLength. */
  maxLength?: number;
}

// ---------------------------------------------------------------------------------------------
// The file as text
// ---------------------------------------------------------------------------------------------

/** The colour of what is around it: that of the line which places the model. */
const INHERIT = 16;

/** What a "0 !GLOWBRICKS {...}" line says about the next piece. */
interface Note {
  id?: string;
  n?: number;
  color?: number;
  accent?: number;
  glow?: number;
  glowColor?: number;
  effect?: Effect;
}
/** A line of type 1. */
interface Item {
  file: string;
  /** A code, a direct colour, 16, or the text of what is no colour. */
  color: number | string;
  at: Vec3;
  matrix: readonly number[];
  step: number;
  note?: Note;
}
interface Section {
  file: string;
  title: string;
  items: Item[];
  /** Lines of type 2 to 5. */
  drawing: number;
  unreadable: number;
  /** The header says that it is a part and no model. */
  isPart: boolean;
  steps: Map<number, Pick<Step, 'title' | 'note'>>;
  build?: { id?: string; name?: string; description?: string };
  brick?: BrickDef | 'invalid';
  accent?: number;
}

const newSection = (file: string): Section => ({ file, title: '', items: [], drawing: 0, unreadable: 0, isPart: false, steps: new Map() });

function readColor(text: string): number | string {
  const direct = /^(?:0x|#)2([0-9a-f]{6})$/i.exec(text);
  if (direct) return DIRECT + parseInt(direct[1], 16);
  if (!/^\d{1,9}$/.test(text)) return text.slice(0, 20);
  const n = Number(text);
  return n === INHERIT || isColor(n) ? n : text;
}

type Json = Record<string, unknown>;
function readJson(text: string): Json | null {
  try {
    const value: unknown = JSON.parse(text);
    return typeof value === 'object' && value !== null && !Array.isArray(value) ? (value as Json) : null;
  } catch {
    return null;
  }
}
const text = (v: unknown, max: number): string | undefined => (typeof v === 'string' && v.trim() ? v.slice(0, max) : undefined);
const color = (v: unknown): number | undefined => (typeof v === 'number' && isColor(v) ? v : undefined);
const vec = (v: unknown): Vec3 | null => (Array.isArray(v) && v.length === 3 && v.every((n) => typeof n === 'number') ? [v[0], v[1], v[2]] : null);
/** Without what is undefined. */
const clean = <T extends object>(value: T): T => Object.fromEntries(Object.entries(value).filter(([, v]) => v !== undefined)) as T;

function readNote(from: Json): Note {
  return clean({
    id: isId(from.id) ? from.id : undefined,
    n: Number.isInteger(from.n) ? (from.n as number) : undefined,
    color: color(from.color),
    accent: color(from.accent),
    glow: typeof from.glow === 'number' && from.glow >= 0 && from.glow <= 1 ? from.glow : undefined,
    glowColor: color(from.glowColor),
    effect: EFFECTS.find((e) => e === from.effect),
  });
}

/** The definition of a brick, field by field, or null if it is none that could be saved. */
function readBrick(from: Json): BrickDef | null {
  const size = vec(from.size);
  if (typeof from.id !== 'string' || typeof from.name !== 'string' || !size) return null;
  if (!Array.isArray(from.parts) || from.parts.length > LIMITS.partsPerBrick) return null;
  const parts: Part[] = [];
  for (const p of from.parts as unknown[]) {
    if (typeof p !== 'object' || p === null) return null;
    const { id, kind, pos, size: extent, turn, tip, color: paint, glow, studs } = p as Json;
    const [at, box] = [vec(pos), vec(extent)];
    if (typeof id !== 'string' || !at || !box || !(paint === 'main' || paint === 'accent' || typeof paint === 'number')) return null;
    if ((glow !== undefined && typeof glow !== 'number') || (studs !== undefined && typeof studs !== 'boolean')) return null;
    parts.push(clean({ id, kind, pos: at, size: box, turn, tip, color: paint, glow, studs }) as Part);
  }
  const def = clean({
    id: from.id, name: from.name, description: typeof from.description === 'string' && from.description ? from.description : undefined,
    size, color: from.color, accent: from.accent, parts, mirror: from.mirror,
  }) as BrickDef;
  if (typeof def.color !== 'number' || typeof def.accent !== 'number') return null;
  return validateBrick(def).length ? null : normalizeBrick(def);
}

/** Numbers in LDraw files are decimal; Number() knows more than that. */
const DECIMAL = /^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i;

/** Nearly all matrices are one of these, so that nearly no line needs one of its own. */
const SHARED: readonly (readonly number[])[] = ([0, 1, 2, 3] as const).map(turnMatrix);

/** The models of a file by their names; the first one is the root. */
function readSections(source: string): Map<string, Section> {
  const sections = new Map<string, Section>();
  // What comes before the first "0 FILE" is the only model of a plain file, and nothing in most others.
  let current: Section | null = newSection('');
  sections.set('', current);
  let step = 0;
  let note: Note | undefined;
  let placed = 0;
  let opened = 0;
  /** A name is there once, and not once for each line with it. */
  const files = new Map<string, string>();
  const fileOf = (name: string): string => {
    let file = files.get(name);
    if (file === undefined) files.set(name, (file = plainFile(name).slice(0, 255)));
    return file;
  };
  const open = (section: Section | null) => {
    current = section;
    step = 0;
    note = undefined;
  };

  const command = (line: string, words: string[]) => {
    const word = words[1] ?? '';
    // Commands have capital letters, and some stand alone: anything else may be a title, such as "Step by step".
    if (word === 'FILE') {
      if (++opened > LDRAW_LIMITS.sections) throw new LdrawError(`The file has more than ${LDRAW_LIMITS.sections} models and parts in it`);
      const file = fileOf(words.slice(2).join(' ')) || 'unnamed';
      const fresh = newSection(file);
      // Of two with one name the first one counts.
      if (!sections.has(file)) sections.set(file, fresh);
      return open(fresh);
    }
    const alone = words.length === 2;
    if ((word === 'NOFILE' && alone) || word === '!DATA') return open(null);
    if (!current) return;
    if ((word === 'STEP' && alone) || word === 'ROTSTEP') {
      step++;
      note = undefined;
    } else if (word === META) {
      const rest = line.replace(/^\s*0\s+\S+\s*/, '');
      const kind = /^[a-z]*/.exec(rest)![0];
      if (kind === 'accent') {
        const accent = readColor(rest.slice(6).trim());
        if (typeof accent === 'number' && accent !== INHERIT) current.accent = accent;
        return;
      }
      const value = readJson(rest.slice(kind.length));
      if (kind === 'brick') current.brick = (value && readBrick(value)) ?? 'invalid';
      if (!value) return;
      if (kind === '') note = readNote(value);
      if (kind === 'step') current.steps.set(step, clean({ title: text(value.title, LIMITS.nameLength), note: text(value.note, LIMITS.textLength) }));
      if (kind === 'build') {
        current.build = clean({ id: isId(value.id) && value.id !== UNSAVED ? value.id : undefined, name: text(value.name, LIMITS.nameLength), description: text(value.description, LIMITS.textLength) });
      }
    } else if (word === '!LDRAW_ORG') current.isPart = /^(unofficial_)?(part|subpart|primitive|\d+_primitive)\b/i.test(words[2] ?? '');
    else if (!current.title && !current.items.length && word) {
      const title = words.slice(1).join(' ').slice(0, 200);
      const quoted = /^"(.+)"$/.exec(title)?.[1];
      // exportLdraw() puts those into quotes that would be commands.
      if (!isCommand(title)) current.title = quoted !== undefined && isCommand(quoted) ? quoted : title;
    }
  };

  const place = (section: Section, words: string[]) => {
    const numbers = words.slice(2, 14).map((w) => (DECIMAL.test(w) ? Number(w) : NaN));
    const file = fileOf(words.slice(14).join(' '));
    if (!file || numbers.length < 12 || !numbers.every((v) => Math.abs(v) < 1e7)) {
      section.unreadable++;
      return;
    }
    if (++placed > LDRAW_LIMITS.placed) throw new LdrawError(`The file places more than ${LDRAW_LIMITS.placed} parts`);
    const [x, y, z, ...own] = numbers;
    const matrix = SHARED.find((m) => m.every((v, i) => v === own[i])) ?? own;
    section.items.push({ file, color: readColor(words[1]), at: [x, y, z], matrix, step, ...(note ? { note } : {}) });
    note = undefined;
  };

  // One by one: a list of all lines would be as large as the file once more.
  // trim() also takes away the mark that some programs put at the start of a file.
  for (const [raw] of source.matchAll(/[^\r\n]+/g)) {
    const line = raw.trim();
    // Most lines are drawn ones in some files, and nobody needs to know more about them.
    const type = line.length === 1 || /\s/.test(line[1] ?? '') ? line[0] : '';
    const section: Section | null = current;
    if (type === '0') command(line, line.split(/\s+/));
    else if (!section || !line) continue;
    else if (type === '1') place(section, line.split(/\s+/));
    else if (type >= '2' && type <= '5') section.drawing++;
    else section.unreadable++;
  }
  // Something else than parts in front of the first "0 FILE" is no model.
  if (sections.size > 1 && !sections.get('')!.items.length) sections.delete('');
  return sections;
}

// ---------------------------------------------------------------------------------------------
// Ids and names
// ---------------------------------------------------------------------------------------------

/** Small letters, digits and single hyphens: ids are file names in the store. Shorter than possible, for a number at the end. */
const slug = (name: string): string =>
  name.normalize('NFKD').toLowerCase().replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').slice(0, LIMITS.idLength - 8).replace(/^-+|-+$/g, '');

const safe = (id: string | undefined): id is string => id !== undefined && id.length <= LIMITS.idLength && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id);

const shorten = (name: string, end = ''): string => name.slice(0, LIMITS.nameLength - end.length).trim() + end;

/** Two definitions are the same if these texts are. */
const brickText = ({ id, name, description = '', size, color: main, accent, parts, mirror = '' }: BrickDef): string =>
  JSON.stringify([id, name, description, size, main, accent, mirror, parts.map((p) => [p.id, p.kind, p.pos, p.size, p.turn ?? 0, p.tip ?? 'up', p.color, p.glow ?? 0, p.studs ?? true])]);
const buildText = ({ id, name, description = '', pieces, steps }: BuildDef): string =>
  JSON.stringify([
    id, name, description,
    pieces.map((p) => [p.id, p.brick, p.build, p.pos, p.rot ?? 0, p.color, p.accent, p.glow, p.glowColor, p.effect]),
    steps?.map((s) => [s.title ?? '', s.note ?? '', s.pieces]),
  ]);

/** Compares with something in the library, which may be damaged. */
function same<T>(known: T | undefined, normalize: (item: T) => T, write: (item: T) => string, mine: T): boolean {
  if (!known) return false;
  try {
    return write(normalize(known)) === write(mine);
  } catch {
    return false;
  }
}

/** An id without the numbers that are added to one that is taken. Items with equal ones may be copies of each other. */
const rootOf = (id: string): string => id.replace(/(?:-\d+)+$/, '').slice(0, LIMITS.idLength - 8).replace(/-+$/, '');

/**
 * Finds what an earlier import of the same model has saved: something in the library that has the same content and, apart
 * from a number at the end, the same id and name. A library can have tens of thousands of builds, so that they are put in
 * order once by what their heads say, and only those that are the same by that are read.
 */
class Earlier<T extends { id: string; name: string }, H extends { id: string }> {
  private groups: Map<string, H[]> | undefined;
  private readonly keys = new Map<string, Map<string, string[]>>();
  /** Each one stands for one model of the file only: two equal ones have been saved twice. */
  private readonly used = new Set<string>();

  constructor(
    private readonly all: () => Iterable<H>,
    /** What two items have in common if their contents are the same. */
    private readonly key: (head: H) => string,
    private readonly isSame: (id: string, mine: T) => T | undefined,
  ) {}

  use(id: string): void {
    this.used.add(id);
  }

  find(root: string, head: H, mine: T): T | undefined {
    if (!this.groups) {
      this.groups = new Map();
      for (const item of this.all()) {
        const group = this.groups.get(rootOf(item.id));
        if (group) group.push(item);
        else this.groups.set(rootOf(item.id), [item]);
      }
    }
    let known = this.keys.get(root);
    if (!known) {
      this.keys.set(root, (known = new Map()));
      const number = (id: string) => Number(/-(\d+)$/.exec(id)?.[1] ?? 0);
      // In the order in which they have been saved.
      for (const item of [...(this.groups.get(root) ?? [])].sort((a, b) => a.id.length - b.id.length || number(a.id) - number(b.id))) {
        const key = this.key(item);
        const ids = known.get(key);
        if (ids) ids.push(item.id);
        else known.set(key, [item.id]);
      }
    }
    for (const id of known.get(this.key(head)) ?? []) {
      const found = this.used.has(id) ? undefined : this.isSame(id, mine);
      if (!found) continue;
      this.used.add(id);
      return found;
    }
    return undefined;
  }
}

/** Whether a name is another one, or that with a number at its end. */
const isNumbered = (name: string, plain: string): boolean => name === plain || name === shorten(plain, / \d+$/.exec(name)?.[0] ?? '');

// ---------------------------------------------------------------------------------------------
// From models to builds
// ---------------------------------------------------------------------------------------------

type Target =
  | { kind: 'brick'; def: BrickDef; box: FileBox; turn: Turn; accent?: number }
  | { kind: 'model'; section: Section }
  | { kind: 'unknown'; description?: string };

/** A model with the colour that it gets from outside, if that matters. */
interface Node {
  section: Section;
  color: number | null;
  /** How often other nodes use it. */
  children: Map<Node, number>;
  uses: number;
  skips: Map<string, SkippedPart>;
  colors: Map<string, number>;
  made?: Made;
}
/** A build, or null if nothing of the model is left. */
type Made = {
  build: BuildDef;
  /** In the file of the model. */
  box: FileBox;
  /** Bricks, those of builds inside included. */
  count: number;
  /** Builds on the longest chain, this one included. */
  height: number;
  /** For each turn, when it is needed. */
  masses: Mass[];
} | null;

/** Something that is to be put into a build, in cells and layers of the file of that build. */
interface Candidate {
  what: BrickDef | Node;
  rot: Turn;
  at: Vec3;
  look: Omit<Note, 'id' | 'n'>;
  item: Item;
  /** Place of the item in the model. */
  index: number;
  /** For the report. */
  part: string;
  /** All of what the item places, and not a part of it. */
  whole: boolean;
}
/** A piece of a build with the number of its step, the id that it should have, its place in the file, and in the build. */
interface Laid {
  piece: Piece;
  step: number;
  id?: string;
  place?: number;
  n?: number;
}

/** What is less than 0.3 LDraw units away from the grid still counts as on it: files are rounded. */
const NEAR = UNITS.map((unit) => 0.3 / unit);
const away = (v: number, phase: number): number => Math.abs(v - phase - Math.round(v - phase));

/** The product of a placing line and another one inside of what it places. */
function inside(at: Vec3, m: readonly number[], inner: Item): { at: Vec3; matrix: readonly number[] } {
  const [x, y, z] = inner.at;
  const k = inner.matrix;
  const matrix: number[] = [];
  for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) matrix.push(m[r * 3] * k[c] + m[r * 3 + 1] * k[3 + c] + m[r * 3 + 2] * k[6 + c]);
  return { at: [0, 1, 2].map((r) => m[r * 3] * x + m[r * 3 + 1] * y + m[r * 3 + 2] * z + at[r]) as Vec3, matrix };
}

/** The look of something inside with that of what is around it, as resolveBuild() does it. */
const lookInside = (inner: Candidate['look'], outer: Candidate['look']): Candidate['look'] =>
  clean({
    ...inner,
    glow: inner.glow === undefined && outer.glow === undefined ? undefined : Math.max(inner.glow ?? 0, outer.glow ?? 0),
    glowColor: outer.glowColor ?? inner.glowColor,
    effect: outer.effect ?? inner.effect,
  });

class Reader {
  private readonly newBricks = new Map<string, BrickDef>();
  private readonly newBuilds = new Map<string, BuildDef>();
  private readonly made = new Map<string, NonNullable<Made>>();
  /** The library with what is new. */
  private readonly lib: Library;
  private readonly targets = new Map<string, Target>();
  private readonly ids = { brick: new Set<string>(), build: new Set<string>() };
  /** The next number to try for a wanted id, so that a thousand equal names need no million tries. */
  private readonly numbers = new Map<string, number>();
  private readonly brickMasses = new Map<BrickDef, Mass[]>();
  private readonly notes = new Set<string>();
  private loosened = 0;
  private work = 0;
  private nodeCount = 0;
  private readonly earlierBuilds: Earlier<BuildDef, BuildHead>;
  private readonly earlierBricks: Earlier<BrickDef, BrickDef>;

  constructor(
    private readonly sections: Map<string, Section>,
    private readonly base: Catalog,
    private readonly options: ImportOptions,
  ) {
    this.lib = {
      brick: (id) => this.newBricks.get(id) ?? base.brick(id),
      build: (id) => this.newBuilds.get(id) ?? base.build(id),
      head: (id) => {
        const own = this.newBuilds.get(id);
        return own ? headOf(own) : findHead(base, id);
      },
    };
    const shapeOf = ({ bricks, builds }: BuildHead) =>
      JSON.stringify([bricks.map((b) => [b.id, b.odd, b.n, b.min, b.max]), builds.map((b) => [b.id, b.pos, b.rot])]);
    this.earlierBuilds = new Earlier(() => allHeads(base), shapeOf, (id, mine) => {
      const old = base.build(id);
      return old && isNumbered(old.name, mine.name) && same(old, normalizeBuild, buildText, { ...mine, id, name: old.name }) ? old : undefined;
    });
    // Mirror images may have got other numbers.
    this.earlierBricks = new Earlier(() => base.bricks?.() ?? [], (b) => JSON.stringify([b.size, b.parts.length]), (id, mine) => {
      const old = base.brick(id);
      if (!old || !isNumbered(old.name, mine.name) || (old.mirror === undefined) !== (mine.mirror === undefined)) return undefined;
      if (rootOf(old.mirror ?? '') !== rootOf(mine.mirror ?? '')) return undefined;
      return same(old, normalizeBrick, brickText, { ...mine, id, name: old.name, mirror: old.mirror }) ? old : undefined;
    });
  }

  run(): LdrawImport {
    this.readBricks();
    const root = [...this.sections.values()][0];
    const nodes = this.nodes(root);
    for (let i = nodes.length - 1; i >= 0; i--) nodes[i].made = this.make(nodes[i], i === 0);
    const { made } = nodes[0];
    const report = this.report(nodes, made?.count ?? 0);
    if (!made) throw new LdrawError(report.skipped ? `Nothing in the file fits. ${report.summary}` : 'The file has no parts');
    const { problems, warnings } = checkBuild(made.build, this.lib);
    if (problems.length) throw new LdrawError(`The model cannot be a build: ${problems.slice(0, 3).join('; ')}`);
    report.notes.push(...warnings);
    report.summary = summarize(report);
    return { build: made.build, ...this.needed(made.build), report };
  }

  /** What is new and used by the build, each after what it is made of. */
  private needed(build: BuildDef): { builds: BuildDef[]; bricks: BrickDef[] } {
    const used = { bricks: new Set<string>(), builds: new Set<string>() };
    const queue = [build];
    for (let def = queue.pop(); def; def = queue.pop()) {
      for (const { brick, build: child } of def.pieces) {
        if (brick !== undefined) used.bricks.add(brick);
        if (child === undefined || used.builds.has(child)) continue;
        used.builds.add(child);
        const own = this.newBuilds.get(child);
        if (own) queue.push(own);
      }
    }
    // A mirror image that nothing here needs is not saved.
    for (const def of this.newBricks.values()) if (def.mirror !== undefined && this.newBricks.has(def.mirror) && !used.bricks.has(def.mirror)) delete def.mirror;
    return {
      builds: [...this.newBuilds.values()].filter((b) => used.builds.has(b.id)),
      bricks: [...this.newBricks.values()].filter((b) => used.bricks.has(b.id)),
    };
  }

  // -------------------------------------------------------------------------------------------
  // Ids
  // -------------------------------------------------------------------------------------------

  /** Of the id that something should have. */
  private stem = (kind: 'brick' | 'build', wanted: string | undefined, name: string): string => (safe(wanted) ? wanted : slug(wanted ?? name) || kind);

  /** An id that nothing has, and a name that goes with it. */
  private fresh(kind: 'brick' | 'build', wanted: string | undefined, name: string): { id: string; name: string } {
    const isTaken = (id: string) =>
      id === UNSAVED || isBuiltin(kind, id) || this.ids[kind].has(id) || (kind === 'brick' ? this.base.brick(id) : findHead(this.base, id)) !== undefined;
    const stem = this.stem(kind, wanted, name);
    let [id, end] = [stem, ''];
    const key = `${kind} ${stem}`;
    for (let n = this.numbers.get(key) ?? 2; isTaken(id); n++) {
      id = `${stem.slice(0, LIMITS.idLength - 8).replace(/-+$/, '')}-${n}`;
      end = ` ${n}`;
      this.numbers.set(key, n + 1);
    }
    const title = shorten(name, end);
    const given = this.options.newId?.(kind, id, title) ?? id;
    if (!isId(given) || this.ids[kind].has(given)) throw new LdrawError(`"${String(given).slice(0, 40)}" cannot be the id of another ${kind}`);
    this.ids[kind].add(given);
    return { id: given, name: title };
  }

  // -------------------------------------------------------------------------------------------
  // What the file names stand for
  // -------------------------------------------------------------------------------------------

  /** Bricks that the file defines. The library may have them already. */
  private readBricks(): void {
    const done = new Map<string, BrickDef>();
    const ids = new Map<string, string>();
    const own = [...this.sections.values()].flatMap(({ brick }) => (brick && brick !== 'invalid' ? [brick] : []));
    const inFile = new Set(own.map((b) => b.id));
    for (const section of this.sections.values()) {
      if (!section.brick || section.brick === 'invalid') continue;
      let def = section.brick;
      const key = brickText(def);
      let known = done.get(key);
      if (!known) {
        const old = this.base.brick(def.id);
        if (same(old, normalizeBrick, brickText, def)) {
          known = old!;
          this.earlierBricks.use(known.id);
        } else {
          // The library may have nothing under the id of a mirror image that is not in the file, or something else.
          if (def.mirror !== undefined && !inFile.has(def.mirror)) {
            const { mirror: _, ...rest } = def;
            def = rest;
          }
          known = this.earlierBricks.find(rootOf(this.stem('brick', def.id, def.name)), def, def);
          if (!known) {
            if (this.newBricks.size >= LDRAW_LIMITS.bricks) throw new LdrawError(`The file has more than ${LDRAW_LIMITS.bricks} bricks that would be new here`);
            known = { ...def, ...this.fresh('brick', def.id, def.name) };
            this.newBricks.set(known.id, known);
          }
        }
        if (!ids.has(def.id)) ids.set(def.id, known.id);
        done.set(key, known);
      }
      section.brick = known;
    }
    // Mirror images are named by their ids, which may be others now.
    for (const def of this.newBricks.values()) if (def.mirror !== undefined) def.mirror = ids.get(def.mirror) ?? def.mirror;
  }

  private target(file: string): Target {
    let target = this.targets.get(file);
    if (!target) this.targets.set(file, (target = this.findTarget(file)));
    return target;
  }

  private findTarget(file: string): Target {
    const section = this.sections.get(file);
    if (section?.brick) {
      if (section.brick === 'invalid') return { kind: 'unknown', description: [section.title, 'its definition is not valid'].filter(Boolean).join(', ') };
      return { kind: 'brick', def: section.brick, box: embeddedBox(section.brick), turn: 0, accent: section.accent };
    }
    const isModel = section && (file.endsWith('.dat') || section.isPart ? section.items.some((i) => !i.file.endsWith('.dat') || partOfFile(i.file) || this.sections.get(i.file)?.brick) : true);
    const known = partOfFile(file);
    // Some programs put the parts of the library into the file as well. But a model may have the name of a part by chance.
    if (known && !(isModel && !section.isPart)) return { kind: 'brick', def: this.base.brick(known.brick) ?? BUILTIN.brick(known.brick)!, box: known.box, turn: known.turn };
    if (!section) return { kind: 'unknown' };
    // If not, it is a part that is drawn in the file, and no model of parts.
    return isModel ? { kind: 'model', section } : { kind: 'unknown', description: section.title || undefined };
  }

  // -------------------------------------------------------------------------------------------
  // Which models there are
  // -------------------------------------------------------------------------------------------

  /** What a model leads to: whether its colour depends on the line that places it, and how much is inside. */
  private readonly inner = new Map<Section, { inherits: boolean; parts: number; lines: number; depth: number }>();
  /** For a model the names of those inside that would lead back to it. */
  private readonly cycles = new Map<Section, Set<string>>();
  private readonly known = new Map<Section, Map<number | null, Node>>();

  private nodeOf(section: Section, paint: number | null): Node {
    let known = this.known.get(section);
    if (!known) this.known.set(section, (known = new Map()));
    const key = this.inner.get(section)!.inherits ? paint : null;
    let node = known.get(key);
    if (!node && ++this.nodeCount > LDRAW_LIMITS.builds) throw new LdrawError(`The file has more than ${LDRAW_LIMITS.builds} models, counted once for each colour that they are used in`);
    if (!node) known.set(key, (node = { section, color: key, children: new Map(), uses: 0, skips: new Map(), colors: new Map() }));
    return node;
  }

  private isCycle = (section: Section, file: string): boolean => this.cycles.get(section)?.has(file) ?? false;

  /** The colour of what a line places, or null for its own one. `outer` is that of the model with the line. */
  private paintOf = ({ color: paint }: Item, outer: number | null): number | null => (paint === INHERIT ? outer : typeof paint === 'number' ? paint : null);

  /** All models that the root needs, each before those inside it. Without recursion: a file can nest them without end. */
  private nodes(root: Section): Node[] {
    const order: Section[] = [];
    const open = new Set([root]);
    const stack = [{ section: root, next: 0 }];
    while (stack.length) {
      const top = stack[stack.length - 1];
      const { section } = top;
      const item = section.items[top.next++];
      if (item) {
        const to = this.target(item.file);
        if (to.kind !== 'model' || this.inner.has(to.section)) continue;
        if (open.has(to.section)) {
          const back = this.cycles.get(section) ?? new Set();
          this.cycles.set(section, back.add(item.file));
        } else {
          open.add(to.section);
          stack.push({ section: to.section, next: 0 });
        }
        continue;
      }
      stack.pop();
      open.delete(section);
      order.push(section);
      const all = { inherits: false, parts: 0, lines: 0, depth: 1 };
      for (const { file, color: paint } of section.items) {
        const to = this.target(file);
        all.lines++;
        if (to.kind !== 'model') {
          all.parts++;
          if (to.kind === 'brick' && paint === INHERIT) all.inherits = true;
        } else if (!this.isCycle(section, file)) {
          const { inherits, parts, lines, depth } = this.inner.get(to.section)!;
          all.parts += parts;
          all.lines += lines;
          if (inherits && paint === INHERIT) all.inherits = true;
          all.depth = Math.max(all.depth, depth + 1);
        }
      }
      if (all.depth > LDRAW_LIMITS.depth) throw new LdrawError(`The file has models inside models more than ${LDRAW_LIMITS.depth} levels deep`);
      this.inner.set(section, { ...all, parts: Math.min(all.parts, MANY), lines: Math.min(all.lines, MANY) });
    }

    this.nodeOf(root, null).uses = 1;
    const out: Node[] = [];
    let copied = 0;
    for (const section of order.reverse()) {
      const colored = this.known.get(section)!;
      // A model is a build of its own in each colour.
      copied += (colored.size - 1) * section.items.length;
      // They are made from the last one to the first one.
      for (const node of [...colored.values()].reverse()) {
        out.push(node);
        if (copied > LDRAW_LIMITS.recolored) throw new LdrawError('The file has too many models in too many colours');
        for (const item of section.items) {
          const to = this.target(item.file);
          if (to.kind === 'model' && !this.isCycle(section, item.file)) this.nodeOf(to.section, this.paintOf(item, node.color));
        }
      }
    }
    return out;
  }

  // -------------------------------------------------------------------------------------------
  // One model
  // -------------------------------------------------------------------------------------------

  private skip({ skips }: Node, reason: SkipReason, part: string, description?: string, count = 1): void {
    if (!count) return;
    const key = `${reason} ${part}`;
    const known = skips.get(key);
    if (known) known.count += count;
    else skips.set(key, { reason, part: part.slice(0, 80), ...(description ? { description: description.slice(0, 80) } : {}), count });
  }

  /** The brick of a line, or nothing if it cannot be one. */
  private brickAt(node: Node, item: Item, to: Target & { kind: 'brick' }, at: Vec3, matrix: readonly number[], paint: number | null, index: number, outer?: Candidate['look']): Candidate | null {
    const turn = readTurn(matrix);
    if (typeof turn === 'string') {
      this.skip(node, turn, item.file);
      return null;
    }
    if (typeof item.color === 'string') node.colors.set(item.color, (node.colors.get(item.color) ?? 0) + 1);
    const { id: _, n: __, color: noted, ...note } = item.note ?? {};
    // Its own colour is no colour of the piece, unless the piece had been given that very one.
    const own = paint === null || (paint === to.def.color && noted !== paint);
    const look = clean({ ...note, color: own ? undefined : paint, accent: note.accent ?? to.accent });
    return {
      what: to.def, rot: addTurns(turn, ((4 - to.turn) % 4) as Turn), at: cornerAt(to.box, turn, at),
      look: outer ? lookInside(look, outer) : look, item, index, part: item.file, whole: !outer,
    };
  }

  /** The bricks of a model one by one, because it does not fit the grid as it is placed. */
  private loosen(node: Node, section: Section, index: number, out: Candidate[]): void {
    const item = node.section.items[index];
    const { parts, lines } = this.inner.get(section)!;
    if (lines > LDRAW_LIMITS.loosened || this.loosened + lines > LDRAW_LIMITS.loosenedInAll) return this.skip(node, 'too-many', item.file, section.title, parts);
    this.loosened += lines;
    const before = out.length;
    const visit = (model: Section, at: Vec3, matrix: readonly number[], paint: number | null, look: Candidate['look']) => {
      this.skip(node, 'drawing', model.file, undefined, model.drawing);
      this.skip(node, 'unreadable', model.file, undefined, model.unreadable);
      for (const inner of model.items) {
        const to = this.target(inner.file);
        const place = inside(at, matrix, inner);
        const own = this.paintOf(inner, paint);
        if (to.kind === 'unknown') this.skip(node, 'unknown', inner.file, to.description);
        else if (to.kind === 'brick') {
          const brick = this.brickAt(node, inner, to, place.at, place.matrix, own, index, look);
          if (brick) out.push(brick);
        } else if (this.isCycle(model, inner.file)) this.skip(node, 'cycle', inner.file);
        else visit(to.section, place.at, place.matrix, own, lookInside(inner.note ?? {}, look));
      }
    };
    visit(section, item.at, item.matrix, this.paintOf(item, node.color), item.note ?? {});
    if (out.length > before) this.notes.add(`${item.file} does not fit the grid as a whole: its parts are taken one by one`);
  }

  private make(node: Node, isRoot: boolean): Made {
    const { section } = node;
    this.skip(node, 'drawing', section.file, undefined, section.drawing);
    this.skip(node, 'unreadable', section.file, undefined, section.unreadable);
    const found: Candidate[] = [];
    section.items.forEach((item, index) => {
      const to = this.target(item.file);
      if (to.kind === 'unknown') return this.skip(node, 'unknown', item.file, to.description);
      const paint = this.paintOf(item, node.color);
      if (to.kind === 'brick') {
        const brick = this.brickAt(node, item, to, item.at, item.matrix, paint, index);
        if (brick) found.push(brick);
        return;
      }
      if (this.isCycle(section, item.file)) return this.skip(node, 'cycle', item.file);
      const child = this.nodeOf(to.section, paint);
      const turn = readTurn(item.matrix);
      // What is missing in it is counted there.
      if (!child.made) node.children.set(child, (node.children.get(child) ?? 0) + 1);
      else if (typeof turn === 'string') this.loosen(node, to.section, index, found);
      else {
        const { accent: _, color: __, n: ___, id: ____, ...look } = item.note ?? {};
        found.push({ what: child, rot: turn, at: cornerAt(child.made.box, turn, item.at), look, item, index, part: item.file, whole: true });
      }
    });

    // Files may count from the middle of a brick as well as from its edge: the grid lies where it suits most bricks.
    const phase = phaseOf(found);
    const fits = ({ at }: Candidate) => at.every((v, a) => away(v, phase[a]) < NEAR[a]);
    const placed: Candidate[] = [];
    for (const c of found) {
      if (fits(c)) placed.push(c);
      else if (isNode(c.what)) {
        const loose: Candidate[] = [];
        this.loosen(node, c.what.section, c.index, loose);
        for (const brick of loose) {
          if (fits(brick)) placed.push(brick);
          else this.skip(node, 'off-grid', brick.part);
        }
      } else this.skip(node, 'off-grid', c.part);
    }
    if (!placed.length) return null;
    return this.build(node, placed, phase, isRoot);
  }

  /** Puts the pieces together, as far as nothing is in their way. */
  private build(node: Node, placed: readonly Candidate[], phase: Vec3, isRoot: boolean): Made {
    const { section } = node;
    const at = placed.map((c) => c.at.map((v, a) => Math.round(v - phase[a])) as Vec3);
    const low: Vec3 = [Infinity, Infinity, Infinity];
    const high: Vec3 = [-Infinity, -Infinity, -Infinity];
    let count = 0;
    placed.forEach(({ what, rot }, i) => {
      const size = turnSize(isNode(what) ? what.made!.box.size : what.size, rot);
      for (let a = 0; a < 3; a++) {
        low[a] = Math.min(low[a], at[i][a]);
        high[a] = Math.max(high[a], at[i][a] + size[a]);
      }
      count += isNode(what) ? what.made!.count : 1;
    });
    const extent = high.map((v, a) => v - low[a]);
    if (extent.some((v, a) => v > LIMITS.buildExtent[a])) {
      throw new LdrawError(`The model${section.file && ` "${section.file}"`} is ${extent.join(' x ')} large; at most ${LIMITS.buildExtent.join(' x ')} (cells, cells, layers) are possible`);
    }
    if (count > LIMITS.resolvedPieces) throw new LdrawError(`The model has more than ${LIMITS.resolvedPieces} bricks`);
    if ((this.work += count) > LIMITS.resolvedPieces * LIMITS.nestingDepth) throw new LdrawError('The models inside the model have too many bricks in all');

    const grid = new Grid();
    const laid: Laid[] = [];
    const lay = (piece: Omit<Piece, 'id'>, part: string, from: Omit<Laid, 'piece'>): void => {
      const made = piece.build === undefined ? null : this.made.get(piece.build)!;
      const mass = this.mass(piece);
      // A build of the greatest depth must go into this one piece by piece.
      if ((!made || made.height < LIMITS.nestingDepth) && grid.fits(mass, piece.pos)) {
        grid.addMass(String(laid.length), mass, piece.pos);
        laid.push({ ...from, piece: { id: '', ...piece } });
        return;
      }
      if (!made || (this.loosened += made.build.pieces.length) > LDRAW_LIMITS.loosenedInAll) {
        return this.skip(node, made ? 'too-many' : 'overlap', part, undefined, made?.count ?? 1);
      }
      if (made.height < LIMITS.nestingDepth) this.notes.add(`${part} does not fit in as a whole, because others are in the way: its parts are taken one by one`);
      else this.notes.add(`${part} has too many builds inside each other: its parts belong to the model around it now`);
      for (const inner of this.unpack(piece)) {
        const name = inner.brick === undefined ? part : (ldrawPart(inner.brick)?.file ?? inner.brick);
        lay(inner, name, { step: from.step });
      }
    };
    placed.forEach(({ what, rot, look, item, index, part, whole }, i) => {
      if (isNode(what)) node.children.set(what, (node.children.get(what) ?? 0) + 1);
      const piece = { ...(isNode(what) ? { build: what.made!.build.id } : { brick: what.id }), pos: at[i].map((v, a) => v - low[a]) as Vec3, ...(rot ? { rot } : {}), ...look };
      lay(piece, part, { step: item.step, ...(whole ? { id: item.note?.id, place: index + 1, n: item.note?.n } : {}) });
    });
    // Nothing can be in the way of the first brick.
    const bounds = grid.bounds()!;
    for (const { piece } of laid) piece.pos = piece.pos.map((v, a) => v - bounds.min[a]) as Vec3;

    const nextId = this.nameLaid(laid, section.items.length);
    const groups = new Map<number, string[]>();
    for (const { piece, step } of laid) {
      const group = groups.get(step);
      if (group) group.push(piece.id);
      else groups.set(step, [piece.id]);
    }
    const steps = groups.size > 1 || section.steps.size ? [...groups].map(([n, pieces]): Step => ({ ...section.steps.get(n), pieces })) : undefined;
    if (laid.every((l) => l.n !== undefined)) laid.sort((a, b) => a.n! - b.n!);

    const noted = node.color === null ? section.build : undefined;
    const title = /^untitled/i.test(section.title) ? '' : section.title;
    const plain = noted?.name || (isRoot && this.options.name?.trim()) || title || section.file.replace(/^.*\//, '').replace(/\.[a-z]+$/, '') || 'LDraw model';
    const name = shorten(plain, node.color === null ? '' : ` ${colorName(node.color)}`);
    const parts = { name, ...(noted?.description ? { description: noted.description } : {}), ...this.divide(name, laid.map((l) => l.piece), steps, nextId) };
    const corner = [0, 1, 2].map((a) => phase[a] + low[a] + bounds.min[a]);
    return this.keep(parts, noted?.id, [corner[0] * UNITS[0], 0 - corner[2] * UNITS[2], corner[1] * UNITS[1]]);
  }

  /** Gives ids to the pieces: the noted ones first, then p1, p2, ... after their places in the file. */
  private nameLaid(laid: readonly Laid[], places: number): () => string {
    const used = new Set<string>();
    for (const l of laid) if (l.id !== undefined && !used.has(l.id)) used.add((l.piece.id = l.id));
    for (const { piece, place } of laid) if (!piece.id && place && !used.has(`p${place}`)) used.add((piece.id = `p${place}`));
    let last = places;
    const next = () => {
      do last++;
      while (used.has(`p${last}`));
      return `p${last}`;
    };
    for (const { piece } of laid) if (!piece.id) piece.id = next();
    return next;
  }

  /** Takes a build under its id into the list of those that are new, unless the library has it already. */
  private keep(parts: Omit<BuildDef, 'id'>, wanted: string | undefined, low: Vec3): NonNullable<Made> {
    let build: BuildDef = { id: wanted ?? '', ...parts };
    if (wanted !== undefined && same(this.base.build(wanted), normalizeBuild, buildText, build)) this.earlierBuilds.use(wanted);
    else {
      const old = this.earlierBuilds.find(rootOf(this.stem('build', wanted, parts.name)), headOf(build), build);
      if (old) build = { ...build, id: old.id, name: old.name };
      else {
        if (this.newBuilds.size >= LDRAW_LIMITS.builds) throw new LdrawError(`More than ${LDRAW_LIMITS.builds} new builds would be needed for the file`);
        build = { ...build, ...this.fresh('build', wanted, parts.name) };
        this.newBuilds.set(build.id, build);
      }
    }
    const inside = build.pieces.flatMap((p) => (p.build === undefined ? [] : [this.made.get(p.build)!]));
    const size: Vec3 = [0, 0, 0];
    for (const piece of build.pieces) this.sizeOf(piece).forEach((v, a) => (size[a] = Math.max(size[a], piece.pos[a] + v)));
    const made = {
      build, box: { low, size }, masses: [],
      count: inside.reduce((sum, m) => sum + m.count, build.pieces.length - inside.length),
      height: 1 + inside.reduce((most, m) => Math.max(most, m.height), 0),
    };
    this.made.set(build.id, made);
    return made;
  }

  private sizeOf = ({ brick, build, rot = 0 }: Omit<Piece, 'id'>): Vec3 =>
    turnSize(build === undefined ? this.lib.brick(brick!)!.size : this.made.get(build)!.box.size, rot);

  /** What a piece that is a build is made of, as pieces of the build around it. */
  private unpack({ build, pos, rot = 0, glow, glowColor, effect }: Omit<Piece, 'id'>): Omit<Piece, 'id'>[] {
    const { build: def, box } = this.made.get(build!)!;
    return def.pieces.map(({ id: _, rot: own = 0, brick, build: child, pos: at, ...look }) => {
      const what = child === undefined ? { brick } : { build: child };
      const [x, y, z] = turnBox(at, this.sizeOf({ ...what, pos: at, rot: own }), box.size, rot);
      const turn = addTurns(own, rot);
      return { ...what, pos: [pos[0] + x, pos[1] + y, pos[2] + z], ...(turn ? { rot: turn } : {}), ...lookInside(look as Candidate['look'], { glow, glowColor, effect } as Candidate['look']) };
    });
  }

  /** The cells of a piece from its lowest corner. */
  private mass({ brick, build, rot = 0 }: Omit<Piece, 'id'>): Mass {
    if (build === undefined) {
      const def = this.lib.brick(brick!)!;
      let masses = this.brickMasses.get(def);
      if (!masses) this.brickMasses.set(def, (masses = []));
      return (masses[rot] ??= massOf([{ path: '', brick: compileBrick(def), pos: [0, 0, 0], rot }]));
    }
    // The space in the id keeps it apart from all that exist.
    return (this.made.get(build)!.masses[rot] ??= massOfBuild(compactBuild({ id: 'a build', name: '', pieces: [{ id: 'x', build, pos: [0, 0, 0], rot }] }, this.lib)));
  }

  // -------------------------------------------------------------------------------------------
  // More pieces than a build can have
  // -------------------------------------------------------------------------------------------

  /** Divides what is too large for one build into builds inside it: by its steps, or else by height. */
  private divide(name: string, all: Piece[], steps: Step[] | undefined, nextId: () => string): Pick<BuildDef, 'pieces' | 'steps'> {
    const max = LIMITS.piecesPerBuild;
    if (all.length <= max) return { pieces: all, ...(steps ? { steps } : {}) };
    // There will be one more level around the pieces.
    let pieces = all;
    const isDeep = ({ build }: Piece) => build !== undefined && this.made.get(build)!.height >= LIMITS.nestingDepth - 1;
    while (pieces.some(isDeep)) {
      const instead = new Map<string, string[]>();
      pieces = pieces.flatMap((piece) => {
        if (!isDeep(piece)) return [piece];
        const inner = this.unpack(piece).map((p) => ({ id: nextId(), ...p }));
        instead.set(piece.id, inner.map((p) => p.id));
        return inner;
      });
      steps = steps?.map((s) => ({ ...s, pieces: s.pieces.flatMap((id) => instead.get(id) ?? [id]) }));
      if (pieces.length > LDRAW_LIMITS.placed) throw new LdrawError(`The model "${name}" has more than ${LDRAW_LIMITS.placed} parts`);
    }

    /** The pieces of the build around: each list is a step of it, if there are steps. */
    const outer: { step?: Step; chunks: { pieces: Piece[]; steps?: Step[] }[] }[] = [];
    if (steps) {
      const byId = new Map(pieces.map((p) => [p.id, p]));
      let open: { pieces: Piece[]; steps: Step[] } | undefined;
      for (const step of steps) {
        const own = step.pieces.map((id) => byId.get(id)!);
        if (own.length > max) {
          open = undefined;
          outer.push({ step, chunks: byHeight(own, max).map((chunk) => ({ pieces: chunk })) });
        } else if (open && open.pieces.length + own.length <= max) {
          open.pieces.push(...own);
          open.steps.push(step);
        } else outer.push({ chunks: [(open = { pieces: own, steps: [step] })] });
      }
    } else outer.push({ chunks: byHeight(pieces, max).map((chunk) => ({ pieces: chunk })) });

    const out: Required<Pick<BuildDef, 'pieces' | 'steps'>> = { pieces: [], steps: [] };
    for (const { step, chunks } of outer) {
      const ids: string[] = [];
      let named = step;
      for (const chunk of chunks) {
        const id = `p${out.pieces.length + 1}`;
        ids.push(id);
        const several = (chunk.steps?.length ?? 0) > 1;
        named ??= several ? undefined : chunk.steps?.[0];
        const pos: Vec3 = [Infinity, Infinity, Infinity];
        for (const piece of chunk.pieces) for (let a = 0; a < 3; a++) pos[a] = Math.min(pos[a], piece.pos[a]);
        const moved = chunk.pieces.map((p) => ({ ...p, pos: p.pos.map((v, a) => v - pos[a]) as Vec3 }));
        const { build } = this.keep({ name: shorten(name, ` part ${out.pieces.length + 1}`), pieces: moved, ...(several ? { steps: chunk.steps } : {}) }, undefined, [0, 0, 0]);
        out.pieces.push({ id, build: build.id, pos });
      }
      out.steps.push({ ...named, pieces: ids });
    }
    this.notes.add(`"${name}" has ${pieces.length} pieces, more than the ${max} that a build can have: they are in ${out.pieces.length} builds inside it`);
    return { pieces: out.pieces, ...(steps ? { steps: out.steps } : {}) };
  }

  // -------------------------------------------------------------------------------------------
  // The report
  // -------------------------------------------------------------------------------------------

  private report(nodes: readonly Node[], pieces: number): LdrawReport {
    const parts = new Map<string, SkippedPart>();
    const colors = new Map<string, number>();
    // Each one before those inside it, so that its number is final.
    for (const { uses, children, skips, colors: own } of nodes) {
      for (const [child, n] of children) child.uses = Math.min(MANY, child.uses + uses * n);
      if (!uses) continue;
      for (const [key, skip] of skips) {
        const known = parts.get(key);
        const count = Math.min(MANY, skip.count * uses);
        if (known) known.count += count;
        else parts.set(key, { ...skip, count });
      }
      for (const [key, n] of own) colors.set(key, (colors.get(key) ?? 0) + n * uses);
    }
    const reasons: LdrawReport['reasons'] = {};
    let skipped = 0;
    for (const { reason, count } of parts.values()) {
      reasons[reason] = (reasons[reason] ?? 0) + count;
      if (reason !== 'drawing' && reason !== 'unreadable') skipped += count;
    }
    const used = new Set(nodes.map((n) => n.section));
    const unused = [...this.sections.values()].filter((s) => !used.has(s) && this.targets.get(s.file) === undefined).map((s) => s.file.slice(0, 80));
    const report: LdrawReport = {
      pieces, skipped, reasons,
      parts: [...parts.values()].sort((a, b) => b.count - a.count).slice(0, 200),
      colors: [...colors].map(([text, count]) => ({ color: text, count })).sort((a, b) => b.count - a.count).slice(0, 50),
      unused: unused.slice(0, 50),
      notes: [...this.notes].slice(0, 50),
      summary: '',
    };
    return { ...report, summary: summarize(report) };
  }
}

/** Large enough for "very many", and small enough to be added up. */
const MANY = 1e9;
const isNode = (what: BrickDef | Node): what is Node => 'section' in what;

/** Where the grid lies in the coordinates of a file: the fractions of a cell and a layer that most bricks have. */
function phaseOf(found: readonly Candidate[]): Vec3 {
  const votes = new Map<string, { phase: Vec3; n: number }>([['0 0 0', { phase: [0, 0, 0], n: 0 }]]);
  for (const { at, what } of found) {
    // In steps of half a unit.
    const key = at.map((v, a) => Math.round((v - Math.floor(v)) * UNITS[a] * 2) % (UNITS[a] * 2)).join(' ');
    const n = isNode(what) ? what.made!.count : 1;
    const vote = votes.get(key);
    if (vote) vote.n += n;
    else votes.set(key, { phase: at.map((v) => v - Math.floor(v)) as Vec3, n });
  }
  // The first one of those that are equal: the edges of bricks at whole cells.
  return [...votes.values()].reduce((best, v) => (v.n > best.n ? v : best)).phase;
}

/** Divides pieces into lists of at most `max`, from below, between two layers where that is possible. */
function byHeight(pieces: readonly Piece[], max: number): Piece[][] {
  const sorted = [...pieces].sort((a, b) => a.pos[2] - b.pos[2] || a.pos[1] - b.pos[1] || a.pos[0] - b.pos[0]);
  const out: Piece[][] = [];
  for (let from = 0; from < sorted.length; ) {
    let to = Math.min(sorted.length, from + max);
    if (to < sorted.length) {
      let cut = to;
      while (cut > from && sorted[cut].pos[2] === sorted[cut - 1].pos[2]) cut--;
      if (cut > from) to = cut;
    }
    out.push(sorted.slice(from, to));
    from = to;
  }
  return out;
}

function summarize({ pieces, skipped, reasons, parts, colors, unused, notes }: LdrawReport): string {
  const lines = [skipped ? `${plural(pieces, 'brick')} placed, ${plural(skipped, 'part')} left out` : `${plural(pieces, 'brick')} placed, nothing left out`];
  for (const reason of Object.keys(REASONS) as SkipReason[]) {
    const count = reasons[reason];
    if (!count) continue;
    const own = parts.filter((p) => p.reason === reason);
    const some = own.slice(0, 5).map((p) => `${p.count} x ${p.part || 'the model'}${p.description ? ` (${p.description})` : ''}`);
    lines.push(`${REASONS[reason]}: ${count} (${some.join(', ')}${own.length > 5 ? ' and more' : ''})`);
  }
  if (colors.length) lines.push(`Colours that do not exist, the bricks have their own instead: ${colors.slice(0, 5).map((c) => c.color).join(', ')}`);
  if (unused.length) lines.push(`Not used in the main model: ${unused.slice(0, 5).join(', ')}${unused.length > 5 ? ' and more' : ''}`);
  return [...lines, ...notes.slice(0, 10)].join('\n');
}

/**
 * Makes a build of an LDraw file (.ldr or .mpd) from any program. Models in it become builds inside the build. Whatever has
 * no exact place here is left out and reported, never changed. A file from exportLdraw() gives the same build again.
 * Throws an LdrawError if nothing can be made of it.
 */
export function importLdraw(source: string, lib: Catalog, options: ImportOptions = {}): LdrawImport {
  const max = options.maxLength ?? LDRAW_LIMITS.textLength;
  if (source.length > max) throw new LdrawError(`The file has more than ${max} characters`);
  return new Reader(readSections(source), lib, options).run();
}
