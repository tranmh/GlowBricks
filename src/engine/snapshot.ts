import { compileBrick, cellIndex } from './brick.js';
import { colorName, isDirect, ldrawColor, resolveColor, storedColor } from './color.js';
import { compactBuild, massOfBuild, pieceAt, selectBricks, type CompactBuild } from './compact.js';
import { Grid } from './grid.js';
import { partShape, turnSize, unturnCell } from './parts.js';
import type { ShotAngle, StepFrame } from './protocol.js';
import { analyseBuild, analysisWarnings, type FlatPiece, type Library } from './resolve.js';
import { sceneAt, sceneSeconds, type ActorPose } from './story.js';
import type { BrickDef, BuildDef, Color, Piece, Scene, StoryDef, Turn, Vec3 } from './types.js';

export interface TextViewOptions {
  /** One view only. 'iso' and 'camera' cannot be drawn as text and give all three, as does no angle at all. */
  angle?: ShotAngle;
  /** Only this layer, seen from above. */
  layer?: number;
}

/** Real colours that are just beyond a border between two of the letters: Black is a little blue, for example. */
const LETTERS: ReadonlyMap<number, string> = new Map(([[0, 'k'], [27, 'g'], [13, 'p']] as const).map(([code, letter]) => [ldrawColor(code)!.rgb, letter]));

/** A letter for a colour: lower case, as for a piece that does not glow. */
export function colorLetter(color: Color): string {
  const [r, g, b] = resolveColor(color);
  const special = LETTERS.get(r * 0x10000 + g * 0x100 + b);
  if (special) return special;
  const v = Math.max(r, g, b);
  const d = v - Math.min(r, g, b);
  if (v < 48) return 'k';
  if (d < v * 0.2) return v >= 190 ? 'w' : 's';
  const h = v === r ? ((g - b) / d + 6) % 6 : v === g ? (b - r) / d + 2 : (r - g) / d + 4;
  if (h < 0.25 || h >= 5.7) return 'r';
  if (h < 0.65) return v < 180 ? 'n' : 'o';
  if (h < 1.4) return 'y';
  if (h < 2.5) return 'g';
  if (h < 3.5) return 'c';
  if (h < 4.35) return 'b';
  return h < 5.3 ? 'm' : 'p';
}
const LEGEND =
  '. empty  r red  o orange  y yellow  g green  c cyan  b blue  m purple/magenta  p pink  n brown  w white  s grey  k black. UPPER CASE = glowing.';

/** '4 (Red)', or '#rrggbb' for a direct colour. */
const colorText = (color: Color): string => (isDirect(storedColor(color)) ? colorName(color) : `${storedColor(color)} (${colorName(color)})`);

/** The part that shows in each step of a brick's half-cell lattice, or -1. Of parts in one place the last one counts. */
const paints = new WeakMap<BrickDef, Int8Array>();
function paintOf(def: BrickDef): Int8Array {
  let paint = paints.get(def);
  if (paint) return paint;
  const lattice = latticeSize(def);
  paint = new Int8Array(lattice[0] * lattice[1] * lattice[2]).fill(-1);
  def.parts.forEach((part, n) => {
    const shape = partShape(part);
    for (let k = 0; k < shape.size[2]; k++) {
      for (let j = 0; j < shape.size[1]; j++) {
        for (let i = 0; i < shape.size[0]; i++) {
          const at: Vec3 = [part.pos[0] + i, part.pos[1] + j, part.pos[2] + k];
          if (shape.solid(i, j, k) && at.every((v, a) => v >= 0 && v < lattice[a])) paint![cellIndex(lattice, ...at)] = n;
        }
      }
    }
  });
  paints.set(def, paint);
  return paint;
}
const latticeSize = ({ size }: BrickDef): Vec3 => [size[0] * 2, size[1] * 2, size[2]];

type Look = Pick<FlatPiece, 'color' | 'accent' | 'glow' | 'glowColor'>;

function partLetter(def: BrickDef, n: number, look: Look): string {
  const part = def.parts[n];
  const own = part.color === 'main' ? look.color : part.color === 'accent' ? look.accent : part.color;
  const glows = Math.max(part.glow ?? 0, look.glow) > 0;
  const letter = colorLetter(glows ? (look.glowColor ?? own) : own);
  return glows ? letter.toUpperCase() : letter;
}

interface View {
  title: string;
  /** Axes (0 = x, 1 = y, 2 = z) that run to the right and upwards on the page, and along the line of sight. */
  right: number;
  up: number;
  depth: number;
  /** Which end of the depth axis is nearer to the viewer. */
  near: 'low' | 'high';
}

const VIEWS: Readonly<Record<'front' | 'side' | 'top', View>> = {
  front: {
    title: 'FRONT VIEW (from the front, looking towards +y): x runs left to right, z upwards',
    right: 0, up: 2, depth: 1, near: 'low',
  },
  side: {
    title: 'SIDE VIEW (from the right, looking towards -x): y runs left (front) to right (back), z upwards',
    right: 1, up: 2, depth: 0, near: 'high',
  },
  top: {
    title: 'TOP VIEW (from above, looking down): x runs left to right, y upwards (bottom row = front)',
    right: 0, up: 1, depth: 2, near: 'high',
  },
};

/** What is to be drawn: a box of cells and a letter for each cell from each side, or '.' if it is empty. */
interface Field {
  min: Vec3;
  /** Not included. */
  max: Vec3;
  letter(cell: Vec3, view: View): string;
}

function drawView(field: Field, view: View, title: string): string[] {
  const { right, up, depth, near } = view;
  const { min, max } = field;
  const cols = Array.from({ length: max[right] - min[right] }, (_, i) => min[right] + i);
  const width = Math.max(String(max[up] - 1).length, String(min[up]).length);
  const margin = ' '.repeat(width + 3);
  const lines = [
    title,
    margin + cols.map((c) => (c % 10 === 0 ? String(Math.abs(c / 10) % 10) : ' ')).join('').trimEnd(),
    `${margin}${cols.map((c) => Math.abs(c % 10)).join('')} ${'xyz'[right]}`,
  ];
  for (let row = max[up] - 1; row >= min[up]; row--) {
    let line = `${'xyz'[up]}=${String(row).padEnd(width)} `;
    for (const col of cols) {
      let letter = '.';
      for (let i = min[depth]; i < max[depth] && letter === '.'; i++) {
        const cell: Vec3 = [0, 0, 0];
        cell[right] = col;
        cell[up] = row;
        cell[depth] = near === 'low' ? i : min[depth] + max[depth] - 1 - i;
        letter = field.letter(cell, view);
      }
      line += letter;
    }
    lines.push(line);
  }
  return lines;
}

function drawViews(field: Field, { angle, layer }: TextViewOptions): string[] {
  if (layer !== undefined) {
    if (!Number.isInteger(layer) || layer < field.min[2] || layer >= field.max[2]) {
      throw new Error(`There is no layer ${layer}: use ${field.min[2]} to ${field.max[2] - 1}`);
    }
    const slice: Field = { ...field, min: [field.min[0], field.min[1], layer], max: [field.max[0], field.max[1], layer + 1] };
    return drawView(slice, VIEWS.top, `LAYER z=${layer} only, seen as in the ${VIEWS.top.title}`);
  }
  const angles = angle === undefined || angle === 'iso' || angle === 'camera' ? (['front', 'side', 'top'] as const) : [angle];
  return angles.flatMap((a, i) => [...(i ? [''] : []), ...drawView(field, VIEWS[a], VIEWS[a].title)]);
}

/**
 * Draws bricks as text for a reader without eyes: by default the front, side and top view. A character is
 * one cell wide and one layer high and shows the nearest brick along the line of sight, in the colour that
 * takes up most of the cell from there. Then follow a legend and the number of each kind of brick.
 */
function renderBricks(bricks: CompactBuild, options: TextViewOptions): string {
  const { count, defs, def, glow } = bricks;
  if (!count) return 'There are no pieces.';
  const grid = new Grid();
  grid.addMass('', massOfBuild(bricks));

  // One looks at the same brick through many cells.
  let [last, piece] = [0, null as FlatPiece | null];
  const letter = (cell: Vec3, view: View): string => {
    const number = grid.numberAt(...cell);
    if (!number) return '.';
    if (number !== last || !piece) [last, piece] = [number, pieceAt(bricks, number - 1)];
    return cellLetter(piece, defs[def[number - 1]], cell, view);
  };
  const counts = new Array<number>(defs.length).fill(0);
  const shines = defs.map((d) => d.parts.some((part) => (part.glow ?? 0) > 0));
  let glowing = 0;
  for (let i = 0; i < count; i++) {
    counts[def[i]]++;
    if (glow[i] > 0 || shines[def[i]]) glowing++;
  }
  const list = defs.map(({ id }, i) => [id, counts[i]] as const).filter(([, n]) => n)
    .sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)).map(([id, n]) => `${n} ${id}`);
  return [
    ...drawViews({ ...grid.bounds()!, letter }, options),
    '',
    LEGEND,
    `${count} ${count === 1 ? 'brick' : 'bricks'}, ${glowing} glowing: ${list.join(', ')}`,
  ].join('\n');
}

/** The letter that most of the cell shows from this side; of equally frequent ones the first. */
function cellLetter(piece: FlatPiece, def: BrickDef, cell: Vec3, { right, up, depth, near }: View): string {
  const paint = paintOf(def);
  const lattice = latticeSize(def);
  const space = turnSize(lattice, piece.rot);
  const steps = (axis: number) => (axis === 2 ? 1 : 2);
  const votes = new Map<string, number>();
  for (let v = 0; v < steps(up); v++) {
    for (let u = 0; u < steps(right); u++) {
      for (let i = 0; i < steps(depth); i++) {
        const at: Vec3 = [0, 0, 0];
        at[right] = (cell[right] - piece.pos[right]) * steps(right) + u;
        at[up] = (cell[up] - piece.pos[up]) * steps(up) + v;
        at[depth] = (cell[depth] - piece.pos[depth]) * steps(depth) + (near === 'low' ? i : steps(depth) - 1 - i);
        if (at.some((s, a) => s < 0 || s >= space[a])) continue;
        const n = paint[cellIndex(lattice, ...unturnCell(at[0], at[1], lattice[0], lattice[1], piece.rot), at[2])];
        if (n < 0) continue;
        const letter = partLetter(def, n, piece);
        votes.set(letter, (votes.get(letter) ?? 0) + 1);
        break;
      }
    }
  }
  let best = '.';
  for (const [letter, count] of votes) if (count > (votes.get(best) ?? 0)) best = letter;
  return best;
}

export interface BuildTextOptions extends TextViewOptions {
  /** Draws only what is there in this step. */
  frame?: Pick<StepFrame, 'shownSpans'>;
}

/** For each brick 1 if one of the spans has it. */
export function inSpans(spans: readonly (readonly [number, number])[], count: number): Uint8Array {
  const out = new Uint8Array(count);
  for (const [from, to] of spans) out.fill(1, from, to);
  return out;
}

/** The text views of a build, with its size and everything that is wrong with it. */
export function renderBuild(build: BuildDef, lib: Library, options: BuildTextOptions = {}): string {
  const analysis = analyseBuild(build, lib);
  const { origin, size, count, bricks } = analysis;
  const shown = options.frame && inSpans(options.frame.shownSpans, bricks.count);
  const range = size.map((s, a) => `${'xyz'[a]} ${origin[a]} to ${origin[a] + s - 1}`).join(', ');
  const out = [renderBricks(shown ? selectBricks(bricks, (i) => shown[i] === 1) : bricks, options)];
  if (count) out.push(`Size: ${size.join(' x ')} (cells, cells, layers), ${range}`);
  out.push(...analysisWarnings(analysis).map((w) => `Warning: ${w}`));
  return out.join('\n');
}

/**
 * The text views of a single brick. Here a character is one step of the lattice of its parts, i.e. half a
 * cell wide and one layer high, and `layer` is a layer of the brick.
 */
export function renderBrick(def: BrickDef, options: TextViewOptions = {}): string {
  const paint = paintOf(def);
  const lattice = latticeSize(def);
  const letter = (at: Vec3) => {
    const n = paint[cellIndex(lattice, ...at)];
    return n < 0 ? '.' : partLetter(def, n, { color: def.color, accent: def.accent, glow: 0 });
  };
  const { studs, sockets } = compileBrick(def);
  const list = (cells: Vec3[]) => cells.map((c) => `(${c.join(', ')})`).join(' ') || 'none';
  return [
    'One character is half a cell wide and one layer high, as in the positions of the parts.',
    ...drawViews({ min: [0, 0, 0], max: lattice, letter }, options),
    '',
    LEGEND,
    `Size: ${def.size.join(' x ')} (cells, cells, layers), ${def.parts.length} ${def.parts.length === 1 ? 'part' : 'parts'}`,
    `Studs on top of (cell x, cell y, layer): ${list(studs)}`,
    `Sockets under (cell x, cell y, layer): ${list(sockets)}`,
  ].join('\n');
}

export interface StoryTextOptions extends TextViewOptions {
  /** From 0. Default: the first. */
  scene?: number;
  /** Seconds into the scene, default 0. */
  time?: number;
}

/** Cells to each side of the camera target, and layers below and above it, that a scene shows at most. */
const STAGE: Readonly<Vec3> = [40, 40, 60];

/** The text views of one moment of a story. */
export function renderStory(story: StoryDef, lib: Library, options: StoryTextOptions = {}): string {
  if (!story.scenes.length) return 'There are no scenes.';
  const { scene: n = 0, time = 0, ...views } = options;
  const scene = story.scenes[n];
  if (!scene) throw new Error(`There is no scene ${n}: use 0 to ${story.scenes.length - 1}`);
  return `Scene ${n} (0 to ${story.scenes.length - 1})${scene.title ? ` "${scene.title}"` : ''}\n${renderScene(scene, time, lib, views)}`;
}

/**
 * The text views of a scene at a moment. Actors are moved to whole cells and turned to the nearest quarter
 * turn, and all are drawn at scale 1; the list below the views has the exact values.
 */
export function renderScene(scene: Scene, seconds: number, lib: Library, options: TextViewOptions = {}): string {
  const { actors, camera, time } = sceneAt(scene, seconds, lib);
  const target = camera.target.map(Math.round);
  const seen = actors.filter((a) => !a.hidden);
  // What is far away need not be looked at brick by brick.
  const near = seen.map((a) => ({ piece: standIn(a), size: a.size })).filter(({ piece: { pos, rot = 0 }, size }) => {
    const box = turnSize(size, rot);
    return pos.every((v, a) => v - target[a] < STAGE[a] && v + box[a] - target[a] > -STAGE[a]);
  });
  const stage: BuildDef = { id: 'stage', name: 'Stage', pieces: near.map((n) => n.piece) };
  const lifts = new Map(seen.map((a) => [a.id, a.lift]));
  const all = compactBuild(stage, lib);
  let [own, first] = [-1, 0];
  const bricks = selectBricks(all, (i) => {
    if (all.own[i] !== own) [own, first] = [all.own[i], i];
    // A brick that is still on its way is not drawn.
    if (lifts.get(all.ids[own])?.[i - first]) return false;
    for (let a = 0; a < 3; a++) if (Math.abs(all.pos[i * 3 + a] - target[a]) >= STAGE[a]) return false;
    return true;
  });
  const num = (v: number) => String(Math.round(v * 100) / 100 || 0);
  const at = (v: readonly number[]) => `(${v.map(num).join(', ')})`;
  const line = (a: ActorPose) =>
    [
      `- ${a.id} (${a.build ?? a.brick}) at ${at(a.at)}`,
      ...(a.turn ? [`turned ${num(a.turn)} degrees`] : []),
      ...(a.scale === 1 ? [] : [`scale ${num(a.scale)}`]),
      ...(a.hidden ? ['hidden'] : []),
      ...(a.lift ? ['being built'] : []),
      ...(a.color === undefined ? [] : [`color ${colorText(a.color)}`]),
      ...(a.accent === undefined ? [] : [`accent ${colorText(a.accent)}`]),
      ...(a.glow === undefined ? [] : [`glow ${num(a.glow)}`]),
      ...(a.effect === undefined ? [] : [a.effect]),
      ...(a.say === undefined ? [] : [`says "${a.say}"`]),
    ].join(', ');
  return [
    `${num(time)} of ${num(sceneSeconds(scene))} seconds, backdrop ${scene.backdrop}, lights ${num(scene.lights)}`,
    `Caption: ${scene.caption || 'none'}`,
    `Camera: target ${at(camera.target)}, yaw ${num(camera.yaw)}, pitch ${num(camera.pitch)}, distance ${num(camera.distance)}`,
    '',
    bricks.count ? renderBricks(bricks, options) : 'No piece is to be seen near the camera target.',
    actors.length ? 'Actors (the position is the middle of the underside):' : 'There are no actors.',
    ...actors.map(line),
  ].join('\n');
}

/** The actor as a piece that covers about the same cells. */
function standIn({ id, brick, build, size, at, turn, color, accent, glow, effect }: ActorPose): Piece {
  const rot = (((Math.round(turn / 90) % 4) + 4) % 4) as Turn;
  const [w, d] = turnSize(size, rot);
  return {
    id,
    ...(build === undefined ? { brick } : { build }),
    pos: [Math.round(at[0] - w / 2), Math.round(at[1] - d / 2), Math.round(at[2])],
    rot,
    ...(color === undefined ? {} : { color }),
    ...(accent === undefined ? {} : { accent }),
    ...(glow === undefined ? {} : { glow }),
    ...(effect === undefined ? {} : { effect }),
  };
}
