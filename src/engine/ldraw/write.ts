import { colorName, colorProblem, isColor, storedColor } from '../color.js';
import { UNSAVED } from '../protocol.js';
import { findHead, headOf, measurer, type Library } from '../resolve.js';
import type { BrickDef, BuildDef, Color, Piece, Vec3 } from '../types.js';
import { normalizeBrick, normalizeBuild } from '../validate.js';
import { ldrawPart, originAt, turnMatrix, UNITS, type FileBox } from './parts.js';
import { colorText, drawBrick, num } from './shape.js';

/** Starts the lines that only GlowBricks understands. Other programs take them for comments. */
export const META = '!GLOWBRICKS';

/**
 * Upper bounds for files that come from anywhere. What the result may be like is in LIMITS. The largest flat model that can
 * be imported has `placed` parts, if its lines have 67 characters or fewer: it becomes at most 500 builds inside one.
 */
export const LDRAW_LIMITS = {
  /** Characters, and for the server bytes: the largest file that can be imported. */
  textLength: 32 * 1024 * 1024,
  /** Lines that place a part or a model. */
  placed: 500_000,
  /** Models and parts in the file, those with equal names included. */
  sections: 5000,
  /** Models that are needed, once for each colour, and builds that are not in the library yet. */
  builds: 5000,
  /** Bricks that are not in the library yet. */
  bricks: 1000,
  /** Lines in the copies of models that are used in more than one colour. */
  recolored: 500_000,
  /** Models inside models in the file. Deeper ones than LIMITS.nestingDepth lose levels. */
  depth: 50,
  /** Pieces that may be taken out of the models around them, in one place and in all. */
  loosened: 20_000,
  loosenedInAll: 500_000,
} as const;

/** A model that cannot be written or read. The message is meant for whoever wanted it. */
export class LdrawError extends Error {
  override name = 'LdrawError';
}

export interface LdrawExport {
  /** One file with all models and embedded parts (MPD). */
  text: string;
  /** A name for the file: '<id>.mpd'. */
  file: string;
  /** The length of the text in UTF-8. */
  bytes: number;
  /** Whether importLdraw() can read it, wherever that is. Larger files are for other programs only. */
  importable: boolean;
  /** Bricks in the file after builds inside are resolved. */
  pieces: number;
  /** Builds inside, each written once. */
  subModels: number;
  /** Bricks that no part of the library stands for, each once for each accent. */
  embeddedParts: number;
  /** Pieces left out because their brick or build does not exist, in words; each once, however often its build is used. */
  missing: string[];
}

export interface ExportOptions {
  /** Refuse to make a longer text. Strings cannot have many more characters than the default. */
  maxLength?: number;
}

/** The box of an embedded part: its origin is in the middle of the top. */
export const embeddedBox = ({ size: [w, d, h] }: BrickDef): FileBox => ({ low: [-w * 10, h * UNITS[2], -d * 10], size: [w, d, h] });

/** Whether programs read a line with this text after the "0" as something else than a title. Commands have capital letters. */
export const isCommand = (title: string): boolean =>
  /^(!|\/\/|(STEP|NOFILE|CLEAR|PAUSE|SAVE)$|(FILE|ROTSTEP|WRITE|PRINT|BFC|GHOST|GROUP|MLCAD|BACKGROUND|BUFEXCHG)( |$)|(Name|Author):)/.test(title);

/** Bytes in UTF-8. */
function utf8Length(text: string): number {
  let bytes = text.length;
  // Two, three, and for both halves of a pair four.
  for (const [c] of text.matchAll(/[^\0-\x7f]/g)) bytes += c < '\u0800' || (c >= '\ud800' && c < '\ue000') ? 1 : 2;
  return bytes;
}

/** The first line of a model or part. It must not look like a command. */
function titleLine(name: string): string {
  const title = name.replace(/\s+/g, ' ').trim();
  return isCommand(title) ? `0 "${title}"` : `0 ${title}`;
}

/** Gives each file a name that no other one has. */
class Names {
  private readonly taken = new Set<string>();
  take(name: string, extension: string): string {
    let free = `${name}${extension}`;
    for (let n = 2; this.taken.has(free.toLowerCase()); n++) free = `${name}_${n}${extension}`;
    this.taken.add(free.toLowerCase());
    return free;
  }
}

/** Without what is undefined, so that a line gets no longer than it must be. */
const meta = (kind: string, value: object): string => `0 ${META} ${kind}${JSON.stringify(value)}`;

/**
 * A build as an LDraw file for other programs. Builds inside become sub-models, bricks without a part in the LDraw library
 * become parts within the file. What LDraw has no words for, such as glow, is in lines that start with "0 !GLOWBRICKS":
 * importLdraw() makes the same build of it again.
 */
export function exportLdraw(build: BuildDef, lib: Library, { maxLength = 400_000_000 }: ExportOptions = {}): LdrawExport {
  const measure = measurer(lib);
  if (measure(headOf(build)).cyclic) throw new LdrawError('A build that contains itself cannot be written');
  const names = new Names();
  const missing: string[] = [];
  /** One for each model in the order in which they are met, then the parts. */
  const text: string[] = [];
  let [length, bytes, placed] = [0, 0, 0];
  const write = (lines: string[], at = text.length) => {
    const block = `${lines.join('\n')}\n`;
    length += block.length;
    if (length > maxLength) throw new LdrawError(`The file would have more than ${maxLength} characters`);
    bytes += utf8Length(block);
    for (const line of lines) if (line.startsWith('1 ')) placed++;
    text[at] = block;
  };
  /** A colour that is none would be found too late to say where it is. */
  const check = (where: string, colors: Record<string, Color | undefined>) => {
    for (const [key, value] of Object.entries(colors)) {
      if (value !== undefined && !isColor(value)) throw new LdrawError(`${where}: invalid ${key}: ${colorProblem(value)}`);
    }
  };

  /** What has been written, or is being written; null for a build that does not exist. `count` is that of its bricks. */
  const models = new Map<string, { file: string; box: FileBox; count: number } | null>();
  const parts = new Map<string, { file: string; def: BrickDef; accent: number; other: boolean }>();
  const checked = new Set<BrickDef>();

  /**
   * Writes a build and then, while it comes to them, those inside: only the ones around it are in memory, because all pieces
   * of a library might not fit.
   */
  function model(id: string, def: BuildDef | undefined) {
    if (!def) {
      models.set(id, null);
      return null;
    }
    const { origin: [x, y, z], size } = measure(headOf(def));
    const made = { file: names.take(id, '.ldr'), box: { low: [x * UNITS[0], 0 - z * UNITS[2], y * UNITS[1]] as Vec3, size }, count: 0 };
    models.set(id, made);
    made.count = writeModel(def, made.file);
    return made;
  }

  /** The file, its box and its turn for what a piece is made of, and how many bricks that are. */
  function target(piece: Piece, where: string): { file: string; box: FileBox; turn: number; color: string; count: number } | null {
    const { build: child } = piece;
    if (child !== undefined) {
      const known = models.get(child);
      const inner = known === undefined ? model(child, findHead(lib, child) && lib.build(child)) : known;
      return inner && { ...inner, turn: 0, color: '16' };
    }
    const def = lib.brick(piece.brick ?? '');
    if (!def) return null;
    if (!checked.has(def)) {
      check(`${where}: the brick "${def.id}"`, { color: def.color, accent: def.accent });
      for (const p of def.parts) if (p.color !== 'main' && p.color !== 'accent') check(`${where}: ${p.id} of the brick "${def.id}"`, { color: p.color });
      checked.add(def);
    }
    const color = colorText(piece.color ?? def.color);
    const known = ldrawPart(def.id);
    if (known) return { ...known, color, count: 1 };
    const accent = storedColor(piece.accent ?? def.accent);
    const key = `${def.id} ${accent}`;
    let part = parts.get(key);
    if (!part) {
      const other = accent !== storedColor(def.accent);
      const suffix = other ? `-${colorText(accent).toLowerCase()}` : '';
      parts.set(key, (part = { file: names.take(`glowbricks-${def.id}${suffix}`, '.dat'), def, accent, other }));
    }
    return { file: part.file, box: embeddedBox(def), turn: 0, color, count: 1 };
  }

  /** Returns the number of bricks. */
  function writeModel(def: BuildDef, file: string): number {
    const slot = text.push('') - 1;
    for (const { id, color, accent, glowColor } of def.pieces) check(`${id} in "${def.id}"`, { color, accent, glowColor });
    const { id, name, description, pieces, steps } = normalizeBuild(def);
    // The id of what was never saved belongs to nobody: whoever reads the file makes one of the name.
    const lines = [`0 FILE ${file}`, titleLine(name), `0 Name: ${file}`, '0 Author: GlowBricks', meta('build ', { id: id === UNSAVED ? undefined : id, name, description })];
    const numbers = new Map(pieces.map((p, i) => [p.id, i]));
    let [written, bricks] = [0, 0];
    // In the order of the steps. Where that is not the order of the pieces, their numbers are kept.
    const order = steps ? steps.flatMap((s) => s.pieces) : pieces.map((p) => p.id);
    const inOrder = order.length === pieces.length && order.every((p, i) => numbers.get(p) === i);
    const add = (n: number) => {
      const piece = pieces[n];
      const where = `${piece.id} in "${id}"`;
      const to = target(piece, where);
      if (!to) {
        missing.push(`${where}: ${piece.build === undefined ? `the brick "${piece.brick}"` : `the build "${piece.build}"`} does not exist`);
        return;
      }
      written++;
      bricks += to.count;
      const rot = piece.rot ?? 0;
      // Without an id a piece is called after its place; a colour is only noted if it could be taken for the brick's own.
      const own = piece.color !== undefined && storedColor(piece.color) === storedColor(lib.brick(piece.brick ?? '')!.color);
      const extra = {
        id: piece.id === `p${written}` ? undefined : piece.id,
        n: inOrder ? undefined : n,
        color: own ? piece.color : undefined,
        accent: piece.accent,
        glow: piece.glow,
        glowColor: piece.glowColor,
        effect: piece.effect,
      };
      if (Object.values(extra).some((v) => v !== undefined)) lines.push(meta('', extra));
      const turn = ((rot + to.turn) % 4) as 0 | 1 | 2 | 3;
      lines.push(`1 ${to.color} ${[...originAt(to.box, turn, piece.pos), ...turnMatrix(turn)].map(num).join(' ')} ${to.file}`);
    };
    if (steps) {
      const left = new Set(numbers.keys());
      for (const { title, note, pieces: ids } of steps) {
        lines.push(meta('step ', { title, note }));
        for (const piece of ids) if (left.delete(piece)) add(numbers.get(piece)!);
        lines.push('0 STEP');
      }
      for (const piece of left) add(numbers.get(piece)!);
    } else pieces.forEach((_, n) => add(n));
    lines.push('0 NOFILE', '');
    write(lines, slot);
    return bricks;
  }

  const pieces = model(build.id, build)!.count;
  for (const { file, def, accent, other } of parts.values()) {
    write([
      `0 FILE ${file}`,
      titleLine(def.name + (other ? ` with ${colorName(accent)}` : '')),
      `0 Name: ${file}`,
      '0 Author: GlowBricks',
      '0 !LDRAW_ORG Unofficial_Part',
      '0 BFC CERTIFY CCW',
      meta('brick ', normalizeBrick(def)),
      ...(other ? [`0 ${META} accent ${colorText(accent)}`] : []),
      ...drawBrick(def, accent),
      '0 NOFILE',
      '',
    ]);
  }
  const { textLength, placed: most, sections, builds, bricks } = LDRAW_LIMITS;
  const importable = bytes <= textLength && placed <= most && text.length <= Math.min(sections, builds) && new Set([...parts.values()].map((p) => p.def)).size <= bricks;
  const subModels = [...models.values()].filter((m) => m).length - 1;
  return { text: text.join(''), file: `${build.id}.mpd`, bytes, importable, pieces, subModels, embeddedParts: parts.size, missing };
}
