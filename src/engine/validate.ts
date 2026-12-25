import { colorProblem, isColor, lightColor, storedColor } from './color.js';
import { BACKDROPS, EFFECTS, LIMITS, PART_KINDS } from './limits.js';
import { isRound } from './parts.js';
import { analyseBuild, describeLoose, describeOverlaps, findHead, measurer, type BuildAnalysis, type Library } from './resolve.js';
import type { Action, Actor, BrickDef, BuildDef, Camera, Color, Part, Piece, Scene, Step, StoryDef, Vec3 } from './types.js';

// The checks return one line per problem, meant for whoever made the item; none means that it is valid.
// The structure (which fields exist, and their types) has been checked before, by the schemas of the server.

/** Ids of parts, pieces and actors. No slash: that separates the ids in the path of a nested piece. */
export function isId(id: unknown): id is string {
  return typeof id === 'string' && id.length <= LIMITS.idLength && /^[A-Za-z0-9][A-Za-z0-9_-]*$/.test(id);
}

const inRange = (v: number, lo: number, hi: number): boolean => v >= lo && v <= hi;
const whole = (v: number, lo: number, hi: number): boolean => Number.isInteger(v) && inRange(v, lo, hi);
const isVec = (v: Readonly<Vec3>, ok: (n: number) => boolean): boolean => v.length === 3 && v.every(ok);
const isTurn = (v: unknown): boolean => v === undefined || v === 0 || v === 1 || v === 2 || v === 3;
/** Three numbers in a list would do elsewhere, but not in a document. */
const isStored = (v: unknown): v is Color => !Array.isArray(v) && isColor(v);
const quote = (v: unknown): string => `"${String(v).slice(0, 40)}"`;

export function nameProblems({ id, name, description }: { id: string; name: string; description?: string }): string[] {
  const out: string[] = [];
  if (!isId(id)) out.push(`Invalid id ${quote(id)}`);
  if (!name.trim() || name.length > LIMITS.nameLength) out.push(`The name must have 1 to ${LIMITS.nameLength} characters`);
  if ((description ?? '').length > LIMITS.textLength) out.push(`The description can have at most ${LIMITS.textLength} characters`);
  return out;
}

function duplicates(ids: readonly string[]): string[] {
  const seen = new Set<string>();
  return [...new Set(ids.filter((id) => seen.has(id) || !seen.add(id)))];
}

/** Checks shared by pieces and actors: the id, what they refer to, and their look. */
function itemProblems(
  item: Pick<Piece, 'id' | 'brick' | 'build' | 'color' | 'accent' | 'glowColor' | 'glow' | 'effect'>,
  noun: 'piece' | 'actor',
  lib: Library,
): string[] {
  const { id, brick, build, color, accent, glowColor, glow, effect } = item;
  const out: string[] = [];
  if (!isId(id)) out.push(`Invalid ${noun} id ${quote(id)}: use letters, digits, - and _`);
  if ((brick === undefined) === (build === undefined)) out.push(`${id}: set either brick or build`);
  else if (brick !== undefined && !lib.brick(brick)) out.push(`${id}: there is no brick ${quote(brick)}`);
  else if (build !== undefined && !findHead(lib, build)) out.push(`${id}: there is no build ${quote(build)}`);
  if (glow !== undefined && !inRange(glow, 0, 1)) out.push(`${id}: glow must be from 0 to 1`);
  if (effect !== undefined && !EFFECTS.includes(effect)) out.push(`${id}: effect must be one of ${EFFECTS.join(', ')}`);
  if (build !== undefined && (color !== undefined || accent !== undefined)) {
    out.push(`${id}: a build keeps its own colours; only ${noun === 'piece' ? 'glow, glowColor' : 'glow'} and effect can be set`);
  }
  for (const [key, value] of Object.entries({ color, accent, glowColor })) {
    if (value !== undefined && !isStored(value)) out.push(`${id}: invalid ${key}: ${colorProblem(value)}`);
  }
  return out;
}

// ---------------------------------------------------------------------------------------------
// Bricks
// ---------------------------------------------------------------------------------------------

/** `draft` allows a brick without parts, as an empty working copy has none. */
export function validateBrick(def: BrickDef, draft = false): string[] {
  const out = nameProblems(def);
  const [maxW, maxD, maxH] = LIMITS.brickSize;
  if (!(isVec(def.size, Number.isInteger) && def.size.every((s, a) => inRange(s, 1, LIMITS.brickSize[a])))) {
    out.push(`The size must be whole numbers from 1 x 1 x 1 to ${maxW} x ${maxD} x ${maxH} (cells, cells, layers)`);
  }
  for (const slot of ['color', 'accent'] as const) {
    if (!isStored(def[slot])) out.push(`Invalid ${slot}: ${colorProblem(def[slot])}`);
  }
  if (def.mirror !== undefined && !isId(def.mirror)) out.push(`Invalid mirror ${quote(def.mirror)}`);
  if (!def.parts.length && !draft) out.push('A brick needs at least one part');
  if (def.parts.length > LIMITS.partsPerBrick) out.push(`A brick can have at most ${LIMITS.partsPerBrick} parts`);
  for (const id of duplicates(def.parts.map((p) => p.id))) out.push(`More than one part has the id ${quote(id)}`);
  return [...out, ...def.parts.flatMap((part) => partProblems(part, def.size))];
}

function partProblems(part: Part, brick: Vec3): string[] {
  const { id, kind, pos, size, turn, tip, color, glow } = part;
  const out: string[] = [];
  if (!isId(id)) out.push(`Invalid part id ${quote(id)}: use letters, digits, - and _`);
  if (!PART_KINDS.includes(kind)) out.push(`${id}: kind must be one of ${PART_KINDS.join(', ')}`);
  const room: Vec3 = [brick[0] * 2, brick[1] * 2, brick[2]];
  if (!isVec(pos, (v) => whole(v, 0, 1000)) || !isVec(size, (v) => whole(v, 1, 1000))) {
    out.push(`${id}: pos and size must be whole numbers of half cells, size at least 1`);
  } else if (pos.some((p, a) => p + size[a] > room[a])) {
    out.push(`${id}: sticks out of the brick, which has ${room.join(' x ')} half-cell steps`);
  }
  if (!isTurn(turn)) out.push(`${id}: turn must be 0, 1, 2 or 3`);
  const tips = isRound(kind) ? ['up', 'down', 'side'] : kind === 'slope' ? ['up', 'down'] : ['up'];
  if (tip !== undefined && !tips.includes(tip)) out.push(`${id}: tip of a ${kind} must be ${tips.join(' or ')}`);
  if (color !== 'main' && color !== 'accent' && !isStored(color)) {
    out.push(`${id}: color must be "main", "accent" or a colour; ${colorProblem(color)}`);
  }
  if (glow !== undefined && !inRange(glow, 0, 1)) out.push(`${id}: glow must be from 0 to 1`);
  return out;
}

/** Colours as numbers: hex as it is, as a direct colour. Only built-in bricks are classic. The brick must be valid. */
export function normalizeBrick({ classic: _, ...def }: BrickDef): BrickDef {
  const slot = (color: Color) => (color === 'main' || color === 'accent' ? color : storedColor(color));
  return {
    ...def,
    color: storedColor(def.color),
    accent: storedColor(def.accent),
    parts: def.parts.map((p) => ({ ...p, color: slot(p.color) })),
  };
}

// ---------------------------------------------------------------------------------------------
// Builds
// ---------------------------------------------------------------------------------------------

export interface BuildCheck {
  /** Reasons not to save it. */
  problems: string[];
  /** Things that are allowed but probably not meant, such as loose pieces. */
  warnings: string[];
  /** null if the pieces themselves are invalid, so that nothing can be said about how they fit. */
  analysis: BuildAnalysis | null;
}

/** `draft` allows a build without pieces, as an empty working copy has none. */
export function checkBuild(def: BuildDef, lib: Library, draft = false): BuildCheck {
  const problems = nameProblems(def);
  if (!def.pieces.length && !draft) problems.push('A build needs at least one piece');
  if (def.pieces.length > LIMITS.piecesPerBuild) problems.push(`A build can have at most ${LIMITS.piecesPerBuild} pieces of its own`);
  for (const id of duplicates(def.pieces.map((p) => p.id))) problems.push(`More than one piece has the id ${quote(id)}`);

  const misplaced = def.pieces.flatMap(placeProblems);
  problems.push(...misplaced, ...def.pieces.flatMap((p) => itemProblems(p, 'piece', lib)));
  if (def.steps) problems.push(...stepProblems(def.steps, def.pieces));
  // Positions and ids are the basis of everything below.
  if (misplaced.length || def.pieces.length > LIMITS.piecesPerBuild || duplicates(def.pieces.map((p) => p.id)).length) {
    return { problems, warnings: [], analysis: null };
  }

  const analysis = analyseBuild(def, lib);
  problems.push(...analysis.limits);
  // Missing pieces of the build itself have been reported above.
  const reported = def.pieces.some((p) => (p.build !== undefined ? !findHead(lib, p.build) : !lib.brick(p.brick ?? '')));
  if (!reported) problems.push(...analysis.broken);
  // Of what is far too large nobody has to know how it fits.
  if (analysis.count > LIMITS.resolvedPieces) return { problems, warnings: [], analysis };
  if (analysis.overlaps.length) problems.push(`Pieces overlap: ${describeOverlaps(analysis.overlaps)}`);
  return { problems, warnings: analysis.loose.length ? [describeLoose(analysis.loose)] : [], analysis };
}

function placeProblems({ id, pos, rot }: Piece): string[] {
  const out: string[] = [];
  const max = LIMITS.coordinate;
  if (!(isVec(pos, (v) => whole(v, -max, max)) && pos[2] >= 0)) {
    out.push(`${id}: the position must be whole numbers (cells, cells, layers), z 0 or more`);
  }
  if (!isTurn(rot)) out.push(`${id}: rot must be 0, 1, 2 or 3`);
  return out;
}

/** Each piece must be in exactly one step, and no step may be empty. */
function stepProblems(steps: readonly Step[], pieces: readonly Piece[]): string[] {
  const out: string[] = [];
  const left = new Set(pieces.map((p) => p.id));
  const known = new Set(left);
  steps.forEach(({ title, note, pieces: ids }, i) => {
    const step = `Step ${i + 1}`;
    if (!ids.length) out.push(`${step} has no pieces`);
    if ((title ?? '').length > LIMITS.nameLength) out.push(`${step}: the title can have at most ${LIMITS.nameLength} characters`);
    if ((note ?? '').length > LIMITS.textLength) out.push(`${step}: the note can have at most ${LIMITS.textLength} characters`);
    for (const id of ids) {
      if (left.delete(id)) continue;
      out.push(known.has(id) ? `${step}: ${id} is in the steps more than once` : `${step}: there is no piece ${quote(id)}`);
    }
  });
  if (left.size) out.push(`In no step: ${[...left].slice(0, 5).join(', ')}${left.size > 5 ? ` and ${left.size - 5} more` : ''}`);
  return out;
}

/** Colours as numbers: hex as it is, as a direct colour. The build must be valid. */
export function normalizeBuild(def: BuildDef): BuildDef {
  const pieces = def.pieces.map((piece) => {
    const out = { ...piece };
    for (const key of ['color', 'accent'] as const) {
      const value = out[key];
      if (value !== undefined) out[key] = storedColor(value);
    }
    if (out.glowColor !== undefined) out.glowColor = lightColor(out.glowColor);
    return out;
  });
  return { ...def, pieces };
}

// ---------------------------------------------------------------------------------------------
// Stories
// ---------------------------------------------------------------------------------------------

/** `draft` allows a story without scenes, as an empty working copy has none. */
export function validateStory(def: StoryDef, lib: Library, draft = false): string[] {
  const out = nameProblems(def);
  if (!def.scenes.length && !draft) out.push('A story needs at least one scene');
  if (def.scenes.length > LIMITS.scenesPerStory) out.push(`A story can have at most ${LIMITS.scenesPerStory} scenes`);
  const measure = measurer(lib);
  const counts = new Map<string, number>();
  const count = (id: string): number => {
    let n = counts.get(id);
    if (n === undefined) {
      const head = findHead(lib, id);
      counts.set(id, (n = head ? measure(head).count : 1));
    }
    return n;
  };
  def.scenes.forEach((scene, i) => {
    const bricks = scene.actors.reduce((sum, a) => sum + (a.build === undefined ? 1 : count(a.build)), 0);
    const problems = sceneProblems(scene, lib);
    if (bricks > LIMITS.resolvedPiecesPerScene) problems.push(`more than ${LIMITS.resolvedPiecesPerScene} bricks in all`);
    out.push(...problems.map((p) => `Scene ${i + 1}: ${p}`));
  });
  return out;
}

/** Colours as numbers: hex as it is, as a direct colour. One that is none is left as it is, for the checks to report. */
export function normalizeActor(actor: Actor): Actor {
  const out = { ...actor };
  for (const key of ['color', 'accent'] as const) if (isStored(out[key])) out[key] = storedColor(out[key]);
  return out;
}

/** The same for all actors of a story. */
export function normalizeStory(def: StoryDef): StoryDef {
  return { ...def, scenes: def.scenes.map((s) => ({ ...s, actors: s.actors.map(normalizeActor) })) };
}

const isPlace = (v: Readonly<Vec3>): boolean => isVec(v, (n) => inRange(n, -LIMITS.coordinate, LIMITS.coordinate));
const isTime = (v: number | undefined): boolean => v === undefined || inRange(v, 0, LIMITS.sceneSeconds);

function sceneProblems(scene: Scene, lib: Library): string[] {
  const out: string[] = [];
  const { title, backdrop, lights, caption, duration, camera, actors, actions } = scene;
  if ((title ?? '').length > LIMITS.nameLength) out.push(`the title can have at most ${LIMITS.nameLength} characters`);
  if (!BACKDROPS.includes(backdrop)) out.push(`backdrop must be one of ${BACKDROPS.join(', ')}`);
  if (!inRange(lights, 0, 1)) out.push('lights must be from 0 to 1');
  if (caption.length > LIMITS.textLength) out.push(`the caption can have at most ${LIMITS.textLength} characters`);
  if (!isTime(duration)) out.push(`duration must be from 0 to ${LIMITS.sceneSeconds} seconds`);
  if (actors.length > LIMITS.actorsPerScene) out.push(`at most ${LIMITS.actorsPerScene} actors are possible`);
  if (actions.length > LIMITS.actionsPerScene) out.push(`at most ${LIMITS.actionsPerScene} actions are possible`);
  for (const id of duplicates(actors.map((a) => a.id))) out.push(`more than one actor has the id ${quote(id)}`);

  for (const actor of actors) {
    out.push(...itemProblems(actor, 'actor', lib));
    if (!isPlace(actor.at)) out.push(`${actor.id}: invalid position`);
    if (actor.turn !== undefined && !Number.isFinite(actor.turn)) out.push(`${actor.id}: turn must be a number of degrees`);
    if (actor.scale !== undefined && !isScale(actor.scale)) out.push(`${actor.id}: ${SCALE}`);
  }
  const ids = new Set(actors.map((a) => a.id));
  if (camera.follow !== undefined && !ids.has(camera.follow)) out.push(`the camera follows ${quote(camera.follow)}, which is not an actor`);
  out.push(...cameraProblems(camera), ...cameraProblems(camera.to ?? {}));
  actions.forEach((action, i) => {
    const problems = ids.has(action.actor) ? [] : [`there is no actor ${quote(action.actor)}`];
    out.push(...[...problems, ...actionProblems(action)].map((p) => `action ${i + 1} (${action.do}): ${p}`));
  });
  return out;
}

const SCALE = `scale must be more than 0 and at most ${LIMITS.actorScale}`;
const isScale = (v: number): boolean => v > 0 && v <= LIMITS.actorScale;

function cameraProblems({ target, yaw, pitch, distance }: Partial<Camera>): string[] {
  const ok =
    (target === undefined || isPlace(target)) &&
    [yaw, pitch].every((v) => v === undefined || Number.isFinite(v)) &&
    (distance === undefined || (distance > 0 && distance <= LIMITS.coordinate));
  return ok ? [] : [`the camera needs a target, yaw and pitch in degrees, and a distance of at most ${LIMITS.coordinate}`];
}

function actionProblems(action: Action): string[] {
  const out: string[] = [];
  if (!isTime(action.at) || !isTime(action.dur)) out.push(`at and dur must be from 0 to ${LIMITS.sceneSeconds} seconds`);
  switch (action.do) {
    case 'move':
      if (!isPlace(action.to)) out.push('invalid position');
      if (action.arc !== undefined && !inRange(action.arc, 0, LIMITS.coordinate)) out.push('arc must be 0 or more');
      break;
    case 'turn':
      if (!Number.isFinite(action.by)) out.push('by must be a number of degrees');
      break;
    case 'hop':
      if (action.height !== undefined && !inRange(action.height, 0, LIMITS.coordinate)) out.push('height must be 0 or more');
      if (action.times !== undefined && !whole(action.times, 1, 100)) out.push('times must be a whole number from 1 to 100');
      break;
    case 'spin':
      if (action.turns !== undefined && !inRange(action.turns, -100, 100)) out.push('turns must be from -100 to 100');
      break;
    case 'scale':
      if (!isScale(action.to)) out.push(SCALE);
      break;
    case 'glow':
      if (!inRange(action.to, 0, 1)) out.push('to must be from 0 to 1');
      if (action.effect !== undefined && !EFFECTS.includes(action.effect)) out.push(`effect must be one of ${EFFECTS.join(', ')}`);
      break;
    case 'say':
      if (!action.text.trim() || action.text.length > LIMITS.textLength) out.push(`text must have 1 to ${LIMITS.textLength} characters`);
      break;
  }
  return out;
}
