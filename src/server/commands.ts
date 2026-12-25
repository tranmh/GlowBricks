import {
  BRICK_OPS_DOC,
  BUILD_OPS_DOC,
  LDRAW_LIMITS,
  LdrawError,
  LIMITS,
  OpError,
  playbackSteps,
  renderBrick,
  renderBuild,
  renderStory,
  STORY_OPS_DOC,
  type CommandArgs,
  type CommandData,
  type CommandName,
  type DocKind,
  type DocTypes,
  type EditArgs,
  type OpTypes,
  type PlayerState,
  type ResultImage,
  type ShotRequest,
  UNSAVED,
} from '../engine/index.js';
import type { z } from 'zod';
import { log } from './config.js';
import { exportBuild, toExport } from './ldraw.js';
import { COMMAND_SCHEMAS, describeIssues } from './schemas.js';
import { RequestError, type By, type Workbench } from './state.js';

// Everything that pages and MCP clients can do. Both run the same entries of COMMANDS through runCommand().

export interface Ctx {
  bench: Workbench;
  by: By;
  /** Nobody reads the text of a whole item, which is as long as the item. */
  brief?: boolean;
  /** Where the page can be opened, including the token if one is needed. */
  viewerUrl(): string;
  /** Addresses for other devices, if they differ from viewerUrl. */
  networkUrls?(): string[];
  /** Number of open pages. */
  viewerCount(): number;
  /** Has an open page draw a picture. null if there is no page, or if it does not answer; 'busy' if too many are being drawn. */
  requestShot(request: ShotRequest): Promise<Buffer | 'busy' | null>;
}

export interface CommandResult<K extends CommandName = CommandName> {
  /** Says everything that a reader who sees only the text must know. */
  text: string;
  data: CommandData[K];
  images?: ResultImage[];
}
export interface Command<K extends CommandName> {
  title: string;
  description: string;
  /** Changes the library, a working copy or the player. */
  mutates: boolean;
  input: z.ZodType<CommandArgs[K]>;
  run(ctx: Ctx, args: CommandArgs[K]): CommandResult<K> | Promise<CommandResult<K>>;
}

// ---------------------------------------------------------------------------------------------
// Texts
// ---------------------------------------------------------------------------------------------

const lines = (...parts: (string | false | undefined)[]): string => parts.filter(Boolean).join('\n');
const warned = (warnings: readonly string[]): string => warnings.map((w) => `Warning: ${w}`).join('\n');
const size = (s: readonly number[]): string => `${s.join(' x ')} (cells, cells, layers)`;
const plural = (n: number, noun: string): string => `${n} ${noun}${n === 1 ? '' : 's'}`;

/** p1, p2, p3, x becomes p1-p3, x. */
function idList(ids: readonly string[]): string {
  const out: string[] = [];
  const parse = (id: string) => /^([a-z]+)([1-9]\d*)$/.exec(id);
  for (let i = 0; i < ids.length; ) {
    const first = parse(ids[i]);
    let end = i;
    while (first && end + 1 < ids.length && ids[end + 1] === `${first[1]}${Number(first[2]) + end + 1 - i}`) end++;
    if (end - i >= 2) out.push(`${ids[i]}-${ids[end]}`);
    else out.push(...ids.slice(i, end + 1));
    i = end + 1;
  }
  return out.join(', ');
}

function describePlayer({ bench }: Ctx, state: PlayerState): string {
  const { show, mode, step, stepCount, auto, stepSeconds, scene, sceneCount, playing, loop, lights } = state;
  const options = `Lights ${lights}, loop ${loop ? 'on' : 'off'}, ${stepSeconds} seconds per automatic step.`;
  if (!show) return `The player shows nothing. ${options}`;
  const name = bench.find(show.kind, show.id)?.name;
  const what = `the ${show.kind} "${name}" (${show.id ?? 'the working copy, live'})`;
  const where =
    mode === 'steps' ? `, step ${step} (0 to ${stepCount - 1})${auto ? ', going on by itself' : ''}`
    : mode === 'story' ? `, scene ${scene} (0 to ${sceneCount - 1})${playing ? '' : ', paused'}`
    : '';
  return `The player shows ${what}${where}. ${options}`;
}

function player(ctx: Ctx): { text: string; data: { player: PlayerState } } {
  const state = ctx.bench.player.state;
  const nobody = ctx.viewerCount() === 0 && `No page is open, so nobody sees it. The user can open ${ctx.viewerUrl()}`;
  return { text: lines(describePlayer(ctx, state), nobody), data: { player: state } };
}

// ---------------------------------------------------------------------------------------------
// What the three kinds have in common
// ---------------------------------------------------------------------------------------------

function render(kind: DocKind, item: DocTypes[DocKind], { bench }: Ctx, options: Omit<ShotRequest, 'kind' | 'id'>): string {
  const { angle, layer, step, scene, time } = options;
  try {
    if (kind === 'brick') return renderBrick(item as DocTypes['brick'], { angle, layer });
    if (kind === 'story') return renderStory(item as DocTypes['story'], bench.lib, { angle, scene, time });
    const build = item as DocTypes['build'];
    if (step === undefined) return renderBuild(build, bench.lib, { angle, layer });
    const frames = playbackSteps(build, bench.lib);
    const frame = frames[step];
    if (!frame) throw new Error(frames.length ? `There is no step ${step}: use 0 to ${frames.length - 1}` : 'There are no steps, because there are no pieces');
    return lines(
      `Picture ${step} of the building steps (0 to ${frames.length - 1}): "${frame.title}"${frame.note ? `. ${frame.note}` : ''}`,
      renderBuild(build, bench.lib, { angle, layer, frame }),
    );
  } catch (e) {
    throw new RequestError((e as Error).message);
  }
}

function edit<K extends DocKind>(ctx: Ctx, kind: K, { ops, expect_revision, view }: EditArgs<OpTypes[K]>) {
  const { summary, ...data } = ctx.bench.edit(kind, ops, ctx.by, expect_revision);
  const { revision, created, warnings } = data;
  // For a story the scene that was changed last.
  const doc = ctx.bench.get(kind, null);
  const scenes = kind === 'story' ? (doc as DocTypes['story']).scenes.length : 0;
  const scene = ops.reduce((n, op) => ('scene' in op && typeof op.scene === 'number' ? op.scene : op.op === 'add_scene' ? (op.at ?? scenes - 1) : n), 0);
  const picture = view && render(kind, doc, ctx, scenes ? { scene: Math.max(0, Math.min(scene, scenes - 1)) } : {});
  const text = lines(
    `Done: ${summary}. The ${kind} "${doc.name}" is now at revision ${revision}.`,
    created.length > 0 && `New ids: ${idList(created)}`,
    data.size && !picture && `Size: ${size(data.size)}`,
    // The views of a build end with most of them.
    warned(picture ? warnings.filter((w) => !picture.includes(w)) : warnings),
    picture && `\n${picture}`,
  );
  return { text, data };
}

function got(ctx: Ctx, kind: DocKind, id: string | undefined) {
  const item = ctx.bench.get(kind, id ?? null);
  if (id !== undefined) return { text: ctx.brief ? '' : JSON.stringify(item), item, copy: {} };
  const { revision, dirty, lastId } = ctx.bench.fullChange(kind);
  const intro = `The working copy, revision ${revision}, ${dirty ? 'with unsaved changes' : 'without unsaved changes'}:`;
  // A page that has lost track goes on from here.
  return { text: ctx.brief ? '' : `${intro}\n${JSON.stringify(item)}`, item, copy: { revision, lastId } };
}

function opened<K extends DocKind>(ctx: Ctx, kind: K, id: string | undefined, item: (Omit<DocTypes[K], 'id'> & { id?: string }) | undefined) {
  const { doc, revision, warnings } = ctx.bench.open(kind, { id, item }, ctx.by);
  const what = id === undefined && !item ? `An empty ${kind} is open` : `"${doc.name}" is open`;
  const content =
    kind === 'brick' ? plural((doc as DocTypes['brick']).parts.length, 'part')
    : kind === 'build' ? plural((doc as DocTypes['build']).pieces.length, 'piece')
    : plural((doc as DocTypes['story']).scenes.length, 'scene');
  const text = lines(`${what} on the workbench, with ${content}, revision ${revision}. get_${kind} without an id gives all of it.`, warned(warnings));
  return { text, item: doc, rest: { revision, warnings } };
}

function save(ctx: Ctx, kind: DocKind, name: string | undefined) {
  const { name: title, ...data } = ctx.bench.save(kind, name, ctx.by);
  return { text: lines(`Saved the ${kind} "${title}" with the id ${data.id}. The working copy is at revision ${data.revision}.`, warned(data.warnings)), data };
}

function remove(ctx: Ctx, kind: DocKind, id: string) {
  const name = ctx.bench.delete(kind, id, ctx.by);
  return { text: `Deleted the ${kind} "${name}" (${id}).`, data: { id } };
}

function travel(ctx: Ctx, kind: DocKind, verb: 'undo' | 'redo') {
  const { data, label } = ctx.bench[verb](kind, ctx.by);
  const { name } = ctx.bench.get(kind, null);
  const text = lines(
    `${verb === 'undo' ? 'Undone' : 'Done again'}: ${label}. The open ${kind} is "${name}", at revision ${data.revision}.`,
    warned(data.warnings),
  );
  return { text, data };
}

/** Ids that fill no page. */
const someIds = (ids: readonly string[]): string => ids.slice(0, 20).join(', ') + (ids.length > 20 ? ` and ${ids.length - 20} more` : '');

/** The largest file that can be imported, for people. */
const MAX_IMPORT = `${LDRAW_LIMITS.textLength / 1024 / 1024} MB, ${LDRAW_LIMITS.placed.toLocaleString('en')} lines with parts and ${LDRAW_LIMITS.sections.toLocaleString('en')} models`;

function exportLdraw(ctx: Ctx, { id, link }: CommandArgs['export_ldraw']): CommandResult<'export_ldraw'> {
  const viewer = new URL(ctx.viewerUrl());
  // The working copy is always under this name, also if it has been saved before.
  const url = new URL(`/api/ldraw/${id ?? UNSAVED}.mpd`, viewer).href;
  const download = `Download: ${url}${viewer.searchParams.has('token') ? ' (with the header "Authorization: Bearer <token>")' : ''}. In the page it is "Export LDraw" in the menu of the Build tab.`;
  const build = toExport(ctx.bench, id ?? null);
  if (link) return { text: `"${build.name}" as the LDraw file ${build.id}.mpd is made when it is fetched. ${download}`, data: { url, file: `${build.id}.mpd` } };

  const { text: content, file, missing, ...counts } = exportBuild(ctx.bench, id ?? null);
  const { bytes, pieces, subModels, embeddedParts, importable } = counts;
  const text = lines(
    `"${build.name}" as the LDraw file ${file}: ${plural(pieces, 'brick')}, ${plural(subModels, 'build')} inside, ${plural(embeddedParts, 'brick')} without an LDraw part (drawn in the file), ${bytes} bytes.`,
    download,
    !importable && `Warning: this file is too large to be read back by GlowBricks, which takes at most ${MAX_IMPORT}. It is for other programs only.`,
    warned(missing.slice(0, 10).map((m) => `left out: ${m}`)),
    missing.length > 10 && `Warning: left out: ${missing.length - 10} more pieces`,
    // Only here: MCP clients get the data as well, and would have it twice.
    bytes <= MAX_EXPORT_TEXT ? `\n${content}` : `The text of the file is not shown here, because it has more than ${MAX_EXPORT_TEXT / 1024} KB.`,
  );
  return { text, data: { url, file, counts: { ...counts, missing: missing.slice(0, 200) } } };
}

function importLdraw({ bench, by }: Ctx, { text: given, file, name }: CommandArgs['import_ldraw']): CommandResult<'import_ldraw'> {
  if ((given === undefined) === (file === undefined)) throw new RequestError('Give either text or file, and not both');
  const { doc, revision, report, bricks, builds, warnings } = bench.importLdraw(given ?? bench.uploads.read(file!), name, by);
  if (file !== undefined) bench.uploads.remove(file);
  const text = lines(
    `"${doc.name}" is open on the workbench, with ${plural(doc.pieces.length, 'piece')}, revision ${revision}. ${doc.id === UNSAVED ? 'It is not saved yet.' : `It is the saved build ${doc.id}.`}`,
    report.summary,
    bricks.length > 0 && `Saved for it: ${plural(bricks.length, 'brick')} (${someIds(bricks)})`,
    builds.length > 0 && `Saved for it: ${plural(builds.length, 'build')} (${someIds(builds)})`,
    // The summary has those about the build itself.
    warned(warnings.filter((w) => !report.summary.includes(w))),
  );
  return { text, data: { name: doc.name, revision, bricks, builds, report, warnings } };
}

async function snapshot(ctx: Ctx, args: CommandArgs['get_snapshot']): Promise<CommandResult<'get_snapshot'>> {
  const { bench } = ctx;
  const { view = 'both', ...given } = args;
  let { kind, id = null, ...options } = given;
  const intro: string[] = [];
  if (!kind) {
    if (id !== null) throw new RequestError('An id needs a kind: brick, build or story');
    const state = bench.player.state;
    if (!state.show) throw new RequestError('The player shows nothing. Give a kind: brick, build or story');
    ({ kind, id } = state.show);
    if (state.mode === 'steps') options = { step: state.step, ...options };
    if (state.mode === 'story') options = { scene: state.scene, ...(options.scene === undefined ? { time: state.positionMs / 1000 } : {}), ...options };
    intro.push(describePlayer(ctx, state));
  }
  const item = bench.get(kind, id);
  if (kind !== 'build' && options.step !== undefined) throw new RequestError('step is only for builds');
  if (kind === 'story' && options.layer !== undefined) throw new RequestError('layer is only for bricks and builds');
  if (kind !== 'story' && (options.scene !== undefined || options.time !== undefined)) throw new RequestError('scene and time are only for stories');
  if (kind !== 'story' && options.angle === 'camera') throw new RequestError('angle camera is only for stories');
  if (options.time !== undefined && !(options.time >= 0)) throw new RequestError('time must be 0 or more');
  if (options.lights !== undefined && !(options.lights >= 0 && options.lights <= 1)) throw new RequestError('lights must be from 0 to 1');

  intro.push(`The ${kind} "${item.name}" (${id ?? 'the working copy'})`);
  // Also checks the options before a page is asked.
  const views = render(kind, item, ctx, options);
  const shot = view === 'text' ? null : await ctx.requestShot({ kind, id, ...options });
  const png = shot === 'busy' ? null : shot;
  if (shot === 'busy') intro.push('There is no picture, because too many pictures are being drawn, try again. Here are only the text views.');
  else if (view !== 'text' && !png) {
    const why = ctx.viewerCount() ? 'the open page has not answered' : 'no page is open';
    intro.push(`There is no picture, because ${why}, only the text views. Pictures are drawn by a page: the user can open ${ctx.viewerUrl()}`);
  }
  const text = lines(...intro, (view !== 'png' || !png) && `\n${views}`);
  return { text, data: { text }, ...(png ? { images: [{ mimeType: 'image/png' as const, data: png.toString('base64') }] } : {}) };
}

// ---------------------------------------------------------------------------------------------
// The table
// ---------------------------------------------------------------------------------------------

/** Bytes of a file that is shown in the answer. */
export const MAX_EXPORT_TEXT = 64 * 1024;

type Entries = { readonly [K in CommandName]: Omit<Command<K>, 'input'> };

const SAVE_DOC =
  'Without a name it is saved over the one that was opened, which takes over the name that it has now, or as a new one if there is none. ' +
  'With another name it becomes a new one, or replaces a saved one of that name. Built-in ones are never changed. What is wrong is returned as warnings.';
const undoNote = (kind: DocKind) => `The one that was open before is not lost: undo with kind "${kind}" brings it back.`;

const entries: Entries = {
  // --- Bricks ----------------------------------------------------------------------------------
  list_bricks: {
    title: 'List bricks',
    description: 'Lists all bricks that builds can be made of, built-in and saved ones, with id, size (width x depth x layers) and number of studs.',
    mutates: false,
    run: ({ bench }) => {
      const { bricks } = bench.library;
      const line = (b: (typeof bricks)[number]) =>
        `${b.id}: ${b.name === b.id ? '' : `"${b.name}", `}${b.size.join('x')}, ${plural(b.studs, 'stud')}${b.description ? `. ${b.description}` : ''}`;
      const groups = [['basic', 'BASIC BRICKS'], ['special', 'SPECIAL BRICKS'], ['saved', 'SAVED BRICKS']] as const;
      const text = groups.map(([group, title]) => {
        const members = bricks.filter((b) => b.group === group && !b.classic);
        return `${title}${members.length ? '' : ': none'}\n${members.map(line).join('\n')}`.trimEnd();
      });
      const classic = bricks.filter((b) => b.classic).map((b) => b.id);
      text.push(`CLASSIC BRICKS, only for old models: they have the height of no real brick\n${classic.join(', ')}`);
      return { text: text.join('\n\n'), data: { bricks } };
    },
  },
  get_brick: {
    title: 'Get brick',
    description: 'Returns a brick with all its parts as JSON: a saved or built-in one, or without an id the working copy. Also the way to export it.',
    mutates: false,
    run: (ctx, { id }) => {
      const { text, item, copy } = got(ctx, 'brick', id);
      return { text, data: { brick: item as DocTypes['brick'], ...copy } };
    },
  },
  open_brick: {
    title: 'Open brick',
    description:
      'Puts a brick on the workbench, where edit_brick changes it: a saved or built-in one by id, a whole one given as brick, or without ' +
      `arguments a new empty one of 2 x 2 cells and 3 layers. ${undoNote('brick')}`,
    mutates: true,
    run: (ctx, { id, brick }) => {
      const { text, item, rest } = opened(ctx, 'brick', id, brick);
      return { text, data: { brick: item, ...rest } };
    },
  },
  edit_brick: {
    title: 'Edit brick',
    description: `Changes the brick on the workbench. To design a new one, call open_brick without arguments first. save_brick makes it available to builds.\n\n${BRICK_OPS_DOC}`,
    mutates: true,
    run: (ctx, args) => edit(ctx, 'brick', args),
  },
  save_brick: {
    title: 'Save brick',
    description: `Saves the brick on the workbench, so that builds and stories can use it. ${SAVE_DOC} Builds that use the brick show the new version; if it no longer fits into one of them, nothing is saved.`,
    mutates: true,
    run: (ctx, { name }) => save(ctx, 'brick', name),
  },
  delete_brick: {
    title: 'Delete brick',
    description: 'Deletes a saved brick for good; undo does not bring it back. Refused while a build or story uses it.',
    mutates: true,
    run: (ctx, { id }) => remove(ctx, 'brick', id),
  },

  // --- Builds ----------------------------------------------------------------------------------
  list_builds: {
    title: 'List builds',
    description: 'Lists all builds, built-in and saved ones, with id, size, number of bricks, the builds inside them and those that use them. Each one can be put into other builds and into stories.',
    mutates: false,
    run: ({ bench }) => {
      const { builds } = bench.library;
      const line = (b: (typeof builds)[number]) =>
        [
          `${b.id}: "${b.name}" (${b.builtin ? 'built-in' : 'saved'}), ${b.size.join('x')}, ${plural(b.pieces, 'brick')}`,
          b.children.length && `contains ${b.children.join(', ')}`,
          b.parents.length && `used in ${b.parents.join(', ')}`,
          b.description,
        ].filter(Boolean).join('; ');
      return { text: builds.length ? `Sizes are cells x cells x layers.\n${builds.map(line).join('\n')}` : 'There are no builds yet.', data: { builds } };
    },
  },
  get_build: {
    title: 'Get build',
    description: 'Returns a build with all its pieces and steps as JSON: a saved or built-in one, or without an id the working copy. Also the way to export it. get_snapshot shows what it looks like.',
    mutates: false,
    run: (ctx, { id }) => {
      const { text, item, copy } = got(ctx, 'build', id);
      return { text, data: { build: item as DocTypes['build'], ...copy } };
    },
  },
  open_build: {
    title: 'Open build',
    description: `Puts a build on the workbench, where edit_build changes it: a saved or built-in one by id, a whole one given as build, or without arguments a new empty one. ${undoNote('build')}`,
    mutates: true,
    run: (ctx, { id, build }) => {
      const { text, item, rest } = opened(ctx, 'build', id, build);
      return { text, data: { build: item, ...rest } };
    },
  },
  edit_build: {
    title: 'Edit build',
    description: `Changes the build on the workbench by adding, moving, painting and removing pieces. A piece is a brick or another build. The result names the ids of the new pieces and what is loose.\n\n${BUILD_OPS_DOC}`,
    mutates: true,
    run: (ctx, args) => edit(ctx, 'build', args),
  },
  save_build: {
    title: 'Save build',
    description: `Saves the build on the workbench, so that other builds and stories can use it. ${SAVE_DOC} Builds that contain it show the new version, with everything else in its place; if it no longer fits into one of them, nothing is saved.`,
    mutates: true,
    run: (ctx, { name }) => save(ctx, 'build', name),
  },
  delete_build: {
    title: 'Delete build',
    description: 'Deletes a saved build for good; undo does not bring it back. Refused while another build or a story uses it.',
    mutates: true,
    run: (ctx, { id }) => remove(ctx, 'build', id),
  },
  extract_build: {
    title: 'Make pieces a build of their own',
    description: 'Saves some pieces of the build on the workbench as a new build and puts one piece that refers to it in their place. The new build can then be used again, here and elsewhere. The op ungroup does the opposite.',
    mutates: true,
    run: (ctx, args) => {
      const data = ctx.bench.extract(args, ctx.by);
      const text = `Saved the pieces as the build "${args.name}" with the id ${data.id}. The piece ${data.piece} is in their place. The open build is at revision ${data.revision}.`;
      return { text: lines(text, warned(data.warnings)), data };
    },
  },

  export_ldraw: {
    title: 'Export as LDraw file',
    description:
      'Gives a build as an LDraw file (.mpd) for other brick programs such as LeoCAD: a saved or built-in one by id, or without an id the working copy. ' +
      'Returns the address to download it, what is in it, and its text if that has at most 64 KB; with link only the address, at once. Builds inside become models in the file. Special, classic and own bricks have ' +
      'no LDraw part and are drawn in the file. Other programs do not show glow, but it is kept in the file: import_ldraw brings glow, steps and own bricks back, ' +
      'unless the file is too large for it, which the answer says.',
    mutates: false,
    run: (ctx, args) => exportLdraw(ctx, args),
  },
  import_ldraw: {
    title: 'Import LDraw file',
    description:
      'Makes a build of an LDraw file (.ldr or .mpd) from any program and puts it on the workbench, unsaved; if it equals a saved build, that one is opened. Give the text, or for files over 1 MB send the file ' +
      `itself (at most ${LDRAW_LIMITS.textLength / 1024 / 1024} MB) to POST /api/ldraw at the address of get_viewer_url, if that has a token with the header "Authorization: Bearer <token>", ` +
      `and give the name in the answer as file. ${undoNote('build')} ` +
      'Models inside the model are saved as builds, own bricks of a GlowBricks file as bricks; nothing saved is replaced, and undo does not delete them. ' +
      'Glow and own bricks survive only in files that GlowBricks wrote. What does not fit is left out and reported with counts: unknown parts, parts that are ' +
      'tilted, between the grid places or in the way of others, and loose lines and faces. Tell the user what is missing.',
    mutates: true,
    run: (ctx, args) => importLdraw(ctx, args),
  },

  // --- Stories ---------------------------------------------------------------------------------
  list_stories: {
    title: 'List stories',
    description: 'Lists all stories, built-in and saved ones, with their ids, number of scenes and number of bricks in the largest scene.',
    mutates: false,
    run: ({ bench }) => {
      const { stories } = bench.library;
      const line = (s: (typeof stories)[number]) =>
        `${s.id}: "${s.name}" (${s.builtin ? 'built-in' : 'saved'}), ${plural(s.scenes, 'scene')}, ${plural(s.pieces, 'brick')}${s.description ? `. ${s.description}` : ''}`;
      return { text: stories.map(line).join('\n') || 'There are no stories yet.', data: { stories } };
    },
  },
  get_story: {
    title: 'Get story',
    description: 'Returns a story with all its scenes as JSON: a saved or built-in one, or without an id the working copy. Also the way to export it.',
    mutates: false,
    run: (ctx, { id }) => {
      const { text, item, copy } = got(ctx, 'story', id);
      return { text, data: { story: item as DocTypes['story'], ...copy } };
    },
  },
  open_story: {
    title: 'Open story',
    description: `Puts a story on the workbench, where edit_story changes it: a saved or built-in one by id, a whole one given as story, or without arguments a new empty one. ${undoNote('story')}`,
    mutates: true,
    run: (ctx, { id, story }) => {
      const { text, item, rest } = opened(ctx, 'story', id, story);
      return { text, data: { story: item, ...rest } };
    },
  },
  edit_story: {
    title: 'Edit story',
    description: `Changes the story on the workbench. A story is a list of animated scenes with builds and bricks as actors. With view the scene that was changed last is shown.\n\n${STORY_OPS_DOC}`,
    mutates: true,
    run: (ctx, args) => edit(ctx, 'story', args),
  },
  save_story: {
    title: 'Save story',
    description: `Saves the story on the workbench. ${SAVE_DOC}`,
    mutates: true,
    run: (ctx, { name }) => save(ctx, 'story', name),
  },
  delete_story: {
    title: 'Delete story',
    description: 'Deletes a saved story for good; undo does not bring it back.',
    mutates: true,
    run: (ctx, { id }) => remove(ctx, 'story', id),
  },

  // --- Shared ----------------------------------------------------------------------------------
  undo: {
    title: 'Undo',
    description: `Takes back the last change of the brick, build or story on the workbench, whoever made it, also opening another one. Up to ${LIMITS.historyEntries} changes are kept until the server ends. Saved items stay as they are.`,
    mutates: true,
    run: (ctx, { kind }) => travel(ctx, kind, 'undo'),
  },
  redo: {
    title: 'Redo',
    description: 'Makes the change again that was undone last. Possible until there is another change.',
    mutates: true,
    run: (ctx, { kind }) => travel(ctx, kind, 'redo'),
  },
  play: {
    title: 'Play',
    description:
      'Shows a brick, a build, the steps to build it, or a story in the player of all open pages. Without an id it shows the working copy and follows its ' +
      'changes. Steps are picture by picture, and those of the builds inside come before the step that needs them; control_player goes on. A story starts at once.',
    mutates: true,
    run: (ctx, args) => {
      ctx.bench.player.play(args);
      return player(ctx);
    },
  },
  control_player: {
    title: 'Control player',
    description:
      'Controls the building steps or the story in the player. play and pause: a story, or steps that go on by themselves. next, back, goto (with to, from 0): ' +
      'another step or scene. restart: from the first one. stop: show nothing any more.',
    mutates: true,
    run: (ctx, args) => {
      ctx.bench.player.control(args);
      return player(ctx);
    },
  },
  set_options: {
    title: 'Set player options',
    description: 'Changes the room light, looping and the speed of automatic building steps. Scenes of a story have their own light; only lights out (0.08) also darkens them. Returns what the player shows; without arguments nothing changes.',
    mutates: true,
    run: (ctx, args) => {
      ctx.bench.player.setOptions(args);
      return player(ctx);
    },
  },
  get_snapshot: {
    title: 'Get snapshot',
    description:
      'Shows what a brick, build or story looks like. view "text" draws the front, side and top view with letters for the colours (upper case = glowing) and ' +
      'lists loose pieces; "png" is a real picture, but needs an open page (see get_viewer_url). Use it to check your work. kind without an id is the working copy; without ' +
      'a kind it is what the player shows.',
    mutates: false,
    run: snapshot,
  },
  get_viewer_url: {
    title: 'Get viewer address',
    description: 'Returns the address of the page where the user can see and edit everything, and how many pages are open.',
    mutates: false,
    run: ({ viewerUrl, networkUrls, viewerCount }) => {
      const [url, others, viewers] = [viewerUrl(), networkUrls?.() ?? [], viewerCount()];
      const lines = [url, others.length && `On other devices in the network: ${others.join(' or ')}`, `${viewers === 1 ? '1 page is' : `${viewers} pages are`} open.`];
      return { text: lines.filter(Boolean).join('\n'), data: { url, others, viewers } };
    },
  },
};

/** The one table of commands. */
export const COMMANDS = Object.fromEntries(
  Object.entries(entries).map(([name, entry]) => [name, { ...entry, input: COMMAND_SCHEMAS[name as CommandName] }]),
) as unknown as { readonly [K in CommandName]: Command<K> };

export const isCommand = (name: string): name is CommandName => Object.hasOwn(COMMANDS, name);

export type Outcome = ({ ok: true } & CommandResult) | { ok: false; error: string };

/**
 * Checks the arguments and runs a command. Never throws: problems are texts for whoever sent it. Only
 * get_snapshot gives a promise. All others are done at once, and their outcome can be sent before the
 * next command is run: a page relies on that when it asks for a full copy between changes.
 */
export function runCommand(ctx: Ctx, name: string, args: unknown): Outcome | Promise<Outcome> {
  if (!isCommand(name)) return { ok: false, error: `There is no command "${name.slice(0, 40)}"` };
  const { input, run } = COMMANDS[name] as unknown as Command<CommandName>;
  const parsed = input.safeParse(args ?? {});
  if (!parsed.success) return { ok: false, error: describeIssues(parsed.error, args) };
  const done = (result: CommandResult): Outcome => ({ ok: true, ...result });
  const failed = (e: unknown): Outcome => {
    if (e instanceof OpError) return { ok: false, error: `${e.message}\nNothing was changed: the ops are applied all or none.` };
    if (e instanceof RequestError || e instanceof LdrawError) return { ok: false, error: e.message };
    log(`${name} failed: ${(e as Error).stack ?? e}`);
    return { ok: false, error: `${name} failed: ${(e as Error).message}` };
  };
  try {
    const result = run(ctx, parsed.data);
    return result instanceof Promise ? result.then(done, failed) : done(result);
  } catch (e) {
    return failed(e);
  }
}
