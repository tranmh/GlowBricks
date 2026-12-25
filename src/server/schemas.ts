import { z } from 'zod';
import {
  BACKDROPS,
  BASIC_FAMILIES,
  checkBuild,
  EFFECTS,
  isColor,
  isId,
  LIMITS,
  PART_KINDS,
  validateBrick,
  validateStory,
  type Action,
  type Actor,
  type BrickDef,
  type BrickOp,
  type BuildDef,
  type BuildOp,
  type Camera,
  type Color,
  type CommandArgs,
  type CommandName,
  type DocTypes,
  type EditArgs,
  type Library,
  type Look,
  type Part,
  type Piece,
  type Scene,
  type Sel,
  type ShotRequest,
  type Step,
  type StoryDef,
  type StoryOp,
  type Turn,
  type Vec3,
} from '../engine/index.js';

// The structure of everything that comes from outside. The types here make sure that no field of the pinned
// types is forgotten; what the values may be is mostly left to the engine, which explains it better.

type Schema<T> = z.ZodType<T>;
/** A schema for each field of T, also for the optional ones. */
type Shape<T> = { [K in keyof T]-?: Schema<T[K]> };
type Member<U, D extends PropertyKey, V> = Extract<U, Record<D, V>>;
/** For a union whose members differ by the field D: the fields of each. */
type Members<U extends object, D extends keyof U> = {
  [V in U[D] & string]: Shape<Omit<Member<U, D, V>, D>>;
};

// ---------------------------------------------------------------------------------------------
// Building blocks
// ---------------------------------------------------------------------------------------------

/** Misspelled fields are refused, because whoever sent them would never learn why nothing happened. */
const strict = <T>(shape: Shape<T>): Schema<T> => z.strictObject(shape as z.ZodRawShape) as unknown as Schema<T>;

const optional = <T>(schema: Schema<T>) => schema.optional();

function partial<T>(shape: Shape<T>): Shape<Partial<T>> {
  return Object.fromEntries(Object.entries(shape).map(([key, s]) => [key, (s as z.ZodType).optional()])) as unknown as Shape<Partial<T>>;
}

/** Only the member that the tag names is looked at, so that the errors are about that one. */
function tagged<U extends object, D extends keyof U & string>(tag: D, members: Members<U, D>): Schema<U> {
  const names = Object.keys(members);
  const options = Object.entries(members).map(([name, shape]) =>
    z.strictObject({ [tag]: z.literal(name), ...(shape as z.ZodRawShape) }),
  );
  return z.discriminatedUnion(tag, options as never, {
    error: ({ code, input }) => {
      if (code !== 'invalid_union') return undefined;
      const given = (input as Record<string, unknown> | undefined)?.[tag];
      const problem = given === undefined ? `"${tag}" is missing` : `there is no ${tag === 'do' ? 'action' : tag} ${JSON.stringify(given)?.slice(0, 40)}`;
      return `${problem}; use one of ${names.join(', ')}`;
    },
  }) as unknown as Schema<U>;
}

const num = z.number();
const text = z.string();
const flag = z.boolean();
/** What is a colour is left to the engine, which knows the nearest names. */
const color = z.union([z.number(), z.string()], { error: 'use an LDraw colour code, an LDraw colour name or "#rrggbb"' }) as unknown as Schema<Color>;
/** Not a tuple: its JSON schema differs between the drafts, and some clients know only one of them. */
const vec3 = z.array(z.number()).length(3) as unknown as Schema<Vec3>;
const vec2 = z.array(z.number()).length(2) as unknown as Schema<[number, number]>;
const turn = z.literal([0, 1, 2, 3]) as Schema<Turn>;
const oneOf = <T extends string>(values: readonly T[]) => z.enum(values as [T, ...T[]]) as unknown as Schema<T>;
const effect = oneOf(EFFECTS);
export const nameSchema = z.string().trim().min(1).max(LIMITS.nameLength);

// ---------------------------------------------------------------------------------------------
// Items
// ---------------------------------------------------------------------------------------------

const part: Shape<Part> = {
  id: text,
  kind: oneOf(PART_KINDS),
  pos: vec3,
  size: vec3,
  turn: optional(turn),
  tip: optional(oneOf(['up', 'down', 'side'])),
  color,
  glow: optional(num),
  studs: optional(flag),
};
const brick: Shape<BrickDef> = {
  id: text,
  name: text,
  description: optional(text),
  size: vec3,
  color,
  accent: color,
  parts: z.array(strict(part)),
  mirror: optional(text),
  classic: optional(flag),
};
const piece: Shape<Piece> = {
  id: text,
  brick: optional(text),
  build: optional(text),
  pos: vec3,
  rot: optional(turn),
  color: optional(color),
  accent: optional(color),
  glow: optional(num),
  glowColor: optional(color),
  effect: optional(effect),
};
const step: Shape<Step> = { title: optional(text), note: optional(text), pieces: z.array(text) };
const build: Shape<BuildDef> = {
  id: text,
  name: text,
  description: optional(text),
  pieces: z.array(strict(piece)),
  steps: optional(z.array(strict(step))),
};

const actor: Shape<Actor> = {
  id: text,
  build: optional(text),
  brick: optional(text),
  at: vec3,
  turn: optional(num),
  scale: optional(num),
  hidden: optional(flag),
  color: optional(color),
  accent: optional(color),
  glow: optional(num),
  effect: optional(effect),
};
const timing = { actor: text, at: num, dur: optional(num) };
const action = tagged<Action, 'do'>('do', {
  move: { ...timing, to: vec3, arc: optional(num) },
  turn: { ...timing, by: num },
  hop: { ...timing, height: optional(num), times: optional(num) },
  wobble: timing,
  spin: { ...timing, turns: optional(num) },
  scale: { ...timing, to: num },
  show: timing,
  hide: timing,
  glow: { ...timing, to: num, effect: optional(effect) },
  build: timing,
  say: { ...timing, text },
});
const pose = { target: vec3, yaw: num, pitch: num, distance: num };
const camera: Shape<Camera> = { ...pose, to: optional(strict<NonNullable<Camera['to']>>(partial(pose))), follow: optional(text) };
const scene: Shape<Scene> = {
  title: optional(text),
  backdrop: oneOf(BACKDROPS),
  lights: num,
  caption: text,
  duration: optional(num),
  camera: strict(camera),
  actors: z.array(strict(actor)),
  actions: z.array(action),
};
const story: Shape<StoryDef> = { id: text, name: text, description: optional(text), scenes: z.array(strict(scene)) };

// ---------------------------------------------------------------------------------------------
// Ops
// ---------------------------------------------------------------------------------------------

const sel = z.union([z.literal('all'), z.array(text), strict({ box: strict({ from: vec3, to: vec3 }) })], {
  error: 'use "all", a list of piece ids, or {box: {from: [x, y, z], to: [x, y, z]}}',
}) as Schema<Sel>;
const look: Shape<Look> = {
  color: optional(color),
  accent: optional(color),
  glow: optional(num),
  // Light may have any colour, also as [r, g, b]. The engine makes a number of it.
  glowColor: z.union([z.number(), z.string(), z.array(z.number()).length(3), z.null()], { error: 'use a colour, "#rrggbb", [r, g, b], or null for the own one' }).optional() as unknown as Schema<Color | null | undefined>,
  effect: optional(effect),
};
type Legend = Extract<BuildOp, { op: 'layer' }>['legend'];

const buildOp = tagged<BuildOp, 'op'>('op', {
  add: {
    brick: optional(text),
    build: optional(text),
    at: z.array(z.number()).min(2).max(3) as unknown as Schema<[number, number] | Vec3>,
    on: optional(text),
    rot: optional(turn),
    id: optional(text),
    step: optional(num),
    ...look,
  },
  layer: {
    z: num,
    at: optional(vec2),
    rows: z.array(text),
    legend: z.record(
      z.string(),
      z.union([strict({ family: oneOf(BASIC_FAMILIES), ...look }), strict({ brick: text, ...look })], {
        error: 'use {family: "brick", "plate", "tile" or "round-brick"} or {brick: id}, with color, accent, glow, glowColor or effect',
      }),
    ) as unknown as Schema<Legend>,
  },
  fill: { brick: text, from: vec3, to: vec3, rot: optional(turn), ...look },
  move: { pieces: sel, by: vec3 },
  turn: { pieces: sel, quarter: z.literal([1, 2, 3]) as Schema<1 | 2 | 3> },
  mirror: { pieces: sel, axis: oneOf(['x', 'y']), at: num, copy: optional(flag) },
  repeat: { pieces: sel, count: num, by: vec3 },
  paint: { pieces: sel, ...look },
  replace: { pieces: sel, brick: text },
  remove: { pieces: sel },
  ungroup: { pieces: sel },
  steps: {
    steps: z.union([z.literal('auto'), z.array(strict(step))], { error: 'use "auto" or a list of {title?, note?, pieces: [ids]}' }),
  },
  step: { pieces: sel, step: num },
  set: { name: optional(text), description: optional(text) },
});

const brickOp = tagged<BrickOp, 'op'>('op', {
  add_part: { part: strict({ ...part, id: optional(text) }) },
  set_part: { id: text, set: strict(partial(part)) },
  remove_part: { id: text },
  copy_part: { id: text, by: vec3 },
  set: { name: optional(text), description: optional(text), size: optional(vec3), color: optional(color), accent: optional(color) },
});

const storyOp = tagged<StoryOp, 'op'>('op', {
  add_scene: { at: optional(num), scene: optional(strict(partial(scene))), continue: optional(flag) },
  set_scene: { scene: num, set: strict(partial(scene)) },
  remove_scene: { scene: num },
  move_scene: { from: num, to: num },
  add_actor: { scene: num, actor: strict(actor) },
  set_actor: { scene: num, id: text, set: strict(partial(actor)) },
  remove_actor: { scene: num, id: text },
  add_action: { scene: num, action },
  set_action: { scene: num, index: num, action },
  remove_action: { scene: num, index: num },
  set: { name: optional(text), description: optional(text) },
});

// ---------------------------------------------------------------------------------------------
// Commands
// ---------------------------------------------------------------------------------------------

const nothing = z.strictObject({}) as unknown as Schema<Record<string, never>>;
const kind = oneOf(['brick', 'build', 'story']);
const expectRevision = num.optional().describe('Refuses the change if the working copy has changed since this revision');
const edit = <Op>(op: Schema<Op>): Schema<EditArgs<Op>> =>
  strict<EditArgs<Op>>({
    ops: z.array(op).min(1).max(LIMITS.opsPerCall).describe('Applied in order, all or none. See the description of the tool'),
    expect_revision: expectRevision,
    view: flag.optional().describe('true adds the text views, as get_snapshot gives them'),
  });
const getId = strict<{ id?: string }>({ id: text.optional().describe('Default: the working copy') });
const deleteId = strict<{ id: string }>({ id: text });
const openId = text.optional().describe('A saved or built-in one');
const save = strict<{ name?: string }>({
  name: nameSchema.optional().describe('Default: saves over the one that was opened, with the name that it has now. Any other name than its own makes a new one'),
});
const shot: Shape<Omit<ShotRequest, 'kind' | 'id'>> = {
  angle: oneOf(['iso', 'front', 'side', 'top', 'camera'])
    .optional()
    .describe("Default: all four. The side view is from the right; iso is only for png; camera (stories only) is the full picture through the scene's own camera"),
  layer: num.optional().describe('Only this layer of a brick or build, seen from above'),
  step: num.optional().describe('A build as it is after this picture of the building steps, counted from 0 as in play'),
  scene: num.optional().describe('Scene of a story, from 0'),
  time: num.optional().describe('Seconds into the scene, default 0'),
  lights: num.optional().describe('Room light in the png, 0 to 1. Default: that of the scene, or 0.8. 0.08 = lights out, to check what glows'),
};

/** The arguments of all commands, for pages and MCP clients alike. */
export const COMMAND_SCHEMAS: { readonly [K in CommandName]: Schema<CommandArgs[K]> } = {
  list_bricks: nothing,
  get_brick: getId,
  open_brick: strict<CommandArgs['open_brick']>({
    id: openId,
    brick: strict({ ...brick, id: optional(text) }).optional().describe('A whole brick as get_brick gives it, to import it'),
  }),
  edit_brick: edit(brickOp),
  save_brick: save,
  delete_brick: deleteId,
  list_builds: nothing,
  get_build: getId,
  open_build: strict<CommandArgs['open_build']>({
    id: openId,
    build: strict({ ...build, id: optional(text) }).optional().describe('A whole build as get_build gives it, to import it'),
  }),
  edit_build: edit(buildOp),
  save_build: save,
  delete_build: deleteId,
  extract_build: strict<CommandArgs['extract_build']>({
    pieces: sel.describe('"all", a list of piece ids, or {box: {from, to}}'),
    name: nameSchema.describe('Name of the new build'),
    expect_revision: expectRevision,
  }),
  export_ldraw: strict<CommandArgs['export_ldraw']>({
    id: text.optional().describe('Default: the working copy'),
    link: flag.optional().describe('Only the address of the file, without its counts and text: nothing is made before it is fetched'),
  }),
  import_ldraw: strict<CommandArgs['import_ldraw']>({
    text: text.optional().describe('The contents of the file'),
    file: text.optional().describe('Instead of text: the name that POST /api/ldraw has answered to an upload'),
    name: nameSchema.optional().describe('Name for the build, if the file has none that comes from GlowBricks'),
  }),
  list_stories: nothing,
  get_story: getId,
  open_story: strict<CommandArgs['open_story']>({
    id: openId,
    story: strict({ ...story, id: optional(text) }).optional().describe('A whole story as get_story gives it, to import it'),
  }),
  edit_story: edit(storyOp),
  save_story: save,
  delete_story: deleteId,
  undo: strict<CommandArgs['undo']>({ kind }),
  redo: strict<CommandArgs['redo']>({ kind }),
  play: strict<CommandArgs['play']>({
    kind,
    id: text.optional().describe('Default: the working copy, live'),
    mode: oneOf(['view', 'steps']).optional().describe('Only for builds: the whole build (default), or how to build it'),
    step: num.optional().describe('With mode steps: the first picture to show, from 0'),
    scene: num.optional().describe('Only for stories: the scene to start with, from 0'),
  }),
  control_player: strict<CommandArgs['control_player']>({
    action: oneOf(['play', 'pause', 'next', 'back', 'restart', 'goto', 'stop']),
    to: num.optional().describe('With goto: the step or scene, from 0'),
  }),
  set_options: strict<CommandArgs['set_options']>({
    lights: num.optional().describe('Room light from 0 to 1. 0.08 is "lights out", where glowing bricks look best'),
    loop: flag.optional().describe('Start again after the last step or scene'),
    stepSeconds: num
      .optional()
      .describe(`How long each building step is shown when they run by themselves, ${LIMITS.minStepSeconds} to ${LIMITS.maxStepSeconds}`),
  }),
  get_snapshot: strict<CommandArgs['get_snapshot']>({
    kind: kind.optional().describe('Default: what the player shows now'),
    id: text.optional().describe('Default: the working copy'),
    view: oneOf(['text', 'png', 'both']).optional().describe('Default: both'),
    ...shot,
  }),
  get_viewer_url: nothing,
};

// ---------------------------------------------------------------------------------------------
// Files
// ---------------------------------------------------------------------------------------------

/** Every id exists here, as an item without cells. What a file refers to may be missing; that is shown as a warning. */
const ANYTHING: Library = {
  brick: (id) => ({ id, name: id, size: [1, 1, 1], color: 15, accent: 15, parts: [] }),
  build: (id) => ({ id, name: id, pieces: [] }),
};

const checked = <T>(shape: Shape<T>, problems: (item: T) => string[]): Schema<T> =>
  strict(shape).superRefine((item, ctx) => {
    for (const message of problems(item).slice(0, 5)) ctx.addIssue({ code: 'custom', message });
  });
/** Contents of a file. A working copy may be empty, as a draft. */
export const itemSchemas = (draft: boolean): { readonly [K in keyof DocTypes]: Schema<DocTypes[K]> } => ({
  brick: checked(brick, (def) => validateBrick(def, draft)),
  build: checked(build, (def) => checkBuild(def, ANYTHING, draft).problems),
  story: checked(story, (def) => validateStory(def, ANYTHING, draft)),
});

const PIECE_KEYS = new Set(Object.keys(piece));
const BUILD_KEYS = new Set(Object.keys(build));
const STEP_KEYS = new Set(Object.keys(step));
const known = (item: object, keys: ReadonlySet<string>): boolean => Object.keys(item).every((key) => keys.has(key));
const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const isShort = (v: unknown, max: number): boolean => v === undefined || (typeof v === 'string' && v.length <= max);

/**
 * Whether a build is certainly valid by itemSchemas(false).build, which is far slower: reading a large library is
 * mostly this. False only means that the schema has to decide, and to say what is wrong.
 */
export function isPlainBuild(value: unknown): value is BuildDef {
  if (!isRecord(value) || !known(value, BUILD_KEYS)) return false;
  const { id, name, description, pieces, steps } = value;
  if (!isId(id) || typeof name !== 'string' || !name.trim() || !isShort(name, LIMITS.nameLength) || !isShort(description, LIMITS.textLength)) return false;
  if (!Array.isArray(pieces) || !pieces.length || pieces.length > LIMITS.piecesPerBuild) return false;
  const ids = new Set<unknown>();
  const min = [Infinity, Infinity, Infinity];
  const max = [-Infinity, -Infinity, -Infinity];
  for (const p of pieces as unknown[]) {
    if (!isRecord(p) || !known(p, PIECE_KEYS) || !isId(p.id)) return false;
    ids.add(p.id);
    if (p.build === undefined ? typeof p.brick !== 'string' : typeof p.build !== 'string' || p.brick !== undefined || p.color !== undefined || p.accent !== undefined) return false;
    const { pos, rot, glow } = p;
    if (!Array.isArray(pos) || pos.length !== 3 || pos[2] < 0) return false;
    for (let a = 0; a < 3; a++) {
      if (!Number.isInteger(pos[a]) || Math.abs(pos[a]) > LIMITS.coordinate) return false;
      min[a] = Math.min(min[a], pos[a]);
      max[a] = Math.max(max[a], pos[a] + 1);
    }
    if (rot !== undefined && rot !== 0 && rot !== 1 && rot !== 2 && rot !== 3) return false;
    if (glow !== undefined && !(typeof glow === 'number' && glow >= 0 && glow <= 1)) return false;
    if (p.effect !== undefined && !(EFFECTS as readonly unknown[]).includes(p.effect)) return false;
    for (const color of [p.color, p.accent, p.glowColor]) if (color !== undefined && (Array.isArray(color) || !isColor(color))) return false;
  }
  if (ids.size !== pieces.length || max.some((v, a) => v - min[a] > LIMITS.buildExtent[a])) return false;
  if (steps === undefined) return true;
  if (!Array.isArray(steps)) return false;
  for (const s of steps as unknown[]) {
    if (!isRecord(s) || !known(s, STEP_KEYS) || !isShort(s.title, LIMITS.nameLength) || !isShort(s.note, LIMITS.textLength)) return false;
    // Each piece once: what is left in the end is in no step.
    if (!Array.isArray(s.pieces) || !s.pieces.length || !s.pieces.every((id) => ids.delete(id))) return false;
  }
  return ids.size === 0;
}

const copySchema = <T>(doc: Schema<T>) =>
  z.object({ doc, revision: z.number().int().min(1), lastId: z.number().int().min(0), dirty: z.boolean(), frame: vec3.optional() });
const drafts = itemSchemas(true);
const revisions = z.record(z.string(), z.number());
/** Contents of workbench.json. Each part that cannot be read is left out, and the others are kept. */
export const workbenchSchemas = {
  brick: copySchema(drafts.brick),
  build: copySchema(drafts.build),
  story: copySchema(drafts.story),
  revisions: z.object({ brick: revisions, build: revisions, story: revisions }),
};

// ---------------------------------------------------------------------------------------------
// Messages
// ---------------------------------------------------------------------------------------------

/** The arguments of a command are checked when it is run, so that the answer can carry its id. */
export const clientMessageSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('cmd'), id: z.number(), name: z.string(), args: z.unknown().optional(), brief: z.boolean().optional() }),
  z.object({ type: z.literal('narration'), key: z.string().max(100), speaking: z.boolean() }),
  z.object({ type: z.literal('hello'), visible: z.boolean() }),
]);

/**
 * One line per problem, at most five. With the input at hand a problem in a list of ops is reported like
 * those that the engine finds: "Op 3 (add): at: ...".
 */
export function describeIssues(error: z.ZodError, input?: unknown): string {
  // A value of the wrong type may break further rules, which say nothing new.
  const seen = new Set<string>();
  const issues = error.issues.filter((i) => i.code === 'unrecognized_keys' || (!seen.has(i.path.join('/')) && seen.add(i.path.join('/'))));
  const lines = issues.map(({ path, message, ...issue }) => {
    const text = message.replace(/^Invalid input: /, '');
    const problem = issue.code === 'invalid_type' && text.endsWith('received undefined') ? 'is missing' : text;
    let where = path.map(String);
    let prefix = '';
    if (path[0] === 'ops' && typeof path[1] === 'number') {
      const op = (input as { ops?: { op?: unknown }[] } | undefined)?.ops?.[path[1]]?.op;
      prefix = `Op ${path[1] + 1}${typeof op === 'string' ? ` (${op.slice(0, 40)})` : ''}: `;
      where = where.slice(path.at(-1) === 'op' ? path.length : 2);
    }
    // The message about a wrong tag names it already.
    if (issue.code === 'invalid_union' && 'discriminator' in issue && where.length) where = where.slice(0, -1);
    return `${prefix}${where.length ? `${where.join('.')}${problem === 'is missing' ? ' ' : ': '}` : ''}${problem}`;
  });
  const shown = [...new Set(lines)];
  return shown.slice(0, 5).join('\n') + (shown.length > 5 ? `\nand ${shown.length - 5} more problems` : '');
}
