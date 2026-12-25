// What pages, MCP clients and the server say to each other. The server applies commands one at a time; a
// page sends them as `cmd` messages, an MCP client as tool calls, both with the arguments defined here.
import { BRICK_OPS, BUILD_OPS, STORY_OPS, type LIMITS } from './limits.js';
import type { Span } from './compact.js';
import type { LdrawReport } from './ldraw/read.js';
import type { BrickDef, BrickOp, BuildDef, BuildOp, Sel, StoryDef, StoryOp, Vec3 } from './types.js';

export type DocKind = 'brick' | 'build' | 'story';
export interface DocTypes {
  brick: BrickDef;
  build: BuildDef;
  story: StoryDef;
}
export interface OpTypes {
  brick: BrickOp;
  build: BuildOp;
  story: StoryOp;
}
/** Id of a working copy that has not been saved yet. Never the id of a saved or built-in item. */
export const UNSAVED = 'unsaved';

// ---------------------------------------------------------------------------------------------
// The player
// ---------------------------------------------------------------------------------------------

export interface PlayerState {
  revision: number;
  /** id null = the working copy, live. */
  show: { kind: DocKind; id: string | null } | null;
  mode: 'view' | 'steps' | 'story';
  step: number;
  stepCount: number;
  auto: boolean;
  stepSeconds: number;
  scene: number;
  sceneCount: number;
  playing: boolean;
  /** The time of the scene is up, but a page is still reading aloud. */
  holding: boolean;
  loop: boolean;
  /** Time inside the scene at the moment the message is sent. */
  positionMs: number;
  /** Room light, 0-1; "lights out" is LIGHTS_OUT. */
  lights: number;
}
export const LIGHTS_OUT = 0.08;

/** One picture of the building steps, child builds included. */
export interface StepFrame {
  /** Build ids, root first. */
  path: string[];
  /** 'sub' while a child build is built on its own. */
  mode: 'sub' | 'main';
  title: string;
  note?: string;
  /** FlatPiece paths, put together when they are asked for. */
  readonly newPieces: string[];
  readonly shown: string[];
  /** The same as places in the order of the resolved build: one span for each new piece or child build. */
  readonly newSpans: readonly Span[];
  readonly shownSpans: readonly Span[];
  /** All bricks of the build that the step belongs to. */
  readonly inside: Span;
  /** How many more of the same child are needed. */
  repeat?: number;
}

/**
 * One view, or without an angle a sheet of all four. 'side' is seen from the right. 'camera' is only for stories: the
 * whole picture through the camera of the scene.
 */
export type ShotAngle = 'iso' | 'front' | 'side' | 'top' | 'camera';
/** What a page is asked to draw as a PNG. */
export interface ShotRequest {
  kind: DocKind;
  /** null = the working copy. */
  id: string | null;
  angle?: ShotAngle;
  /** Only this layer of a brick or build. */
  layer?: number;
  /** A build as it is after this step, from 0. */
  step?: number;
  /** Scene of a story, from 0, and seconds into it. */
  scene?: number;
  time?: number;
  /** Room light, 0-1. Without it that of the scene, or 0.8 for bricks and builds. LIGHTS_OUT shows best what glows. */
  lights?: number;
}
/** A picture in the result of a command, as base64. */
export interface ResultImage {
  mimeType: 'image/png';
  data: string;
}

// ---------------------------------------------------------------------------------------------
// Commands
// ---------------------------------------------------------------------------------------------

type Empty = Record<string, never>;
/** An item as it is imported: the id is not used for saving. */
type Import<T extends { id: string }> = Omit<T, 'id'> & { id?: string };

export interface EditArgs<Op> {
  /** Applied in order, all or none. */
  ops: Op[];
  /** Refuses the edit if the working copy has changed since this revision. */
  expect_revision?: number;
  /** Adds the text views to the result. */
  view?: boolean;
}
/**
 * Without a name, or with the one that the copy or the saved item has, saves over the item that was opened. Another
 * name makes a new item. It replaces an earlier one only if that still has the name that its id comes from.
 */
interface SaveArgs {
  name?: string;
}

export interface CommandArgs {
  list_bricks: Empty;
  /** Without an id: the working copy. The same holds for get_build and get_story. */
  get_brick: { id?: string };
  /** A saved or built-in brick, the given one, or with neither a new empty one. */
  open_brick: { id?: string; brick?: Import<BrickDef> };
  edit_brick: EditArgs<BrickOp>;
  save_brick: SaveArgs;
  delete_brick: { id: string };

  list_builds: Empty;
  get_build: { id?: string };
  open_build: { id?: string; build?: Import<BuildDef> };
  edit_build: EditArgs<BuildOp>;
  save_build: SaveArgs;
  delete_build: { id: string };
  /** Saves pieces of the working copy as a new build and puts one reference in their place. */
  extract_build: { pieces: Sel; name: string; expect_revision?: number };
  /** Without an id: the working copy. */
  /** With `link` only the address, without making the file, which takes a while if it is large. */
  export_ldraw: { id?: string; link?: boolean };
  /** Exactly one of `text` and `file`, the name that POST /api/ldraw has given to an upload. */
  import_ldraw: { text?: string; file?: string; name?: string };

  list_stories: Empty;
  get_story: { id?: string };
  open_story: { id?: string; story?: Import<StoryDef> };
  edit_story: EditArgs<StoryOp>;
  save_story: SaveArgs;
  delete_story: { id: string };

  undo: { kind: DocKind };
  redo: { kind: DocKind };
  /** Without an id: the working copy. Stories start at `scene`, builds with mode 'steps' at `step`, both from 0. */
  play: { kind: DocKind; id?: string; mode?: 'view' | 'steps'; step?: number; scene?: number };
  /** Play and pause run a story, or the building steps by themselves. `to` is the step or scene of 'goto'. */
  control_player: { action: 'play' | 'pause' | 'next' | 'back' | 'restart' | 'goto' | 'stop'; to?: number };
  set_options: { lights?: number; loop?: boolean; stepSeconds?: number };
  /** Without a kind: what the player shows. Without an id: the working copy. */
  get_snapshot: { kind?: DocKind; id?: string; /** Default: both. */ view?: 'text' | 'png' | 'both' } & Omit<ShotRequest, 'kind' | 'id'>;
  get_viewer_url: Empty;
}
export type CommandName = keyof CommandArgs;

/** What GET /api/ldraw/<id>.mpd says beside the file: the number of pieces left out, and 'true' or 'false'. */
export const EXPORT_HEADERS = { missing: 'x-ldraw-missing', importable: 'x-ldraw-importable' } as const;

const names: Record<CommandName, true> = {
  list_bricks: true, get_brick: true, open_brick: true, edit_brick: true, save_brick: true, delete_brick: true,
  list_builds: true, get_build: true, open_build: true, edit_build: true, save_build: true, delete_build: true,
  extract_build: true, export_ldraw: true, import_ldraw: true,
  list_stories: true, get_story: true, open_story: true, edit_story: true, save_story: true, delete_story: true,
  undo: true, redo: true, play: true, control_player: true, set_options: true, get_snapshot: true, get_viewer_url: true,
};
export const COMMAND_NAMES = Object.keys(names) as readonly CommandName[];

export type CommandUse =
  | CommandName
  | `edit_brick:${BrickOp['op']}`
  | `edit_build:${BuildOp['op']}`
  | `edit_story:${StoryOp['op']}`;
/** Everything that can be done: each command, and each op of the edit commands. The editor must offer all of it. */
export const COMMAND_USES: readonly CommandUse[] = [
  ...COMMAND_NAMES,
  ...BRICK_OPS.map((op) => `edit_brick:${op}` as const),
  ...BUILD_OPS.map((op) => `edit_build:${op}` as const),
  ...STORY_OPS.map((op) => `edit_story:${op}` as const),
];

// ---------------------------------------------------------------------------------------------
// Results of commands
// ---------------------------------------------------------------------------------------------

export interface BrickInfo {
  id: string;
  name: string;
  description?: string;
  group: 'basic' | 'special' | 'saved';
  size: Vec3;
  /** Number of studs. */
  studs: number;
  /** See BrickDef.classic. */
  classic?: boolean;
  /** Rises when the brick is saved again. */
  revision: number;
  /** When it was saved, in milliseconds since 1970. Missing for built-in ones. */
  savedAt?: number;
  /** Only for saved bricks: pages have the built-in ones already. */
  def?: BrickDef;
}
export interface BuildInfo {
  id: string;
  name: string;
  description?: string;
  builtin: boolean;
  size: Vec3;
  /** Number of bricks after child builds are resolved. */
  pieces: number;
  /** Ids of the builds directly inside it, and of those it is directly inside of. */
  children: string[];
  parents: string[];
  revision: number;
  /** When it was saved, in milliseconds since 1970. Missing for built-in ones. */
  savedAt?: number;
}
export interface StoryInfo {
  id: string;
  name: string;
  description?: string;
  builtin: boolean;
  scenes: number;
  /** Number of bricks in the scene that has the most, those of its builds included. */
  pieces: number;
  revision: number;
  /** When it was saved, in milliseconds since 1970. Missing for built-in ones. */
  savedAt?: number;
}

/** `revision` is that of the working copy, and missing for saved and built-in items. */
type Got<K extends DocKind> = { [P in K]: DocTypes[K] } & { revision?: number; lastId?: number };
type Opened<K extends DocKind> = { [P in K]: DocTypes[K] } & { revision: number; warnings: string[] };
export interface EditResult {
  revision: number;
  /** Ids of the new pieces, parts or actors. */
  created: string[];
  /** Of the brick or build. */
  size?: Vec3;
  warnings: string[];
}
interface SaveResult {
  id: string;
  revision: number;
  warnings: string[];
}
interface UndoResult {
  kind: DocKind;
  revision: number;
  /** What was undone or redone. */
  label: string;
  warnings: string[];
}

/** The `data` of each command's result. */
export interface CommandData {
  list_bricks: { bricks: BrickInfo[] };
  get_brick: Got<'brick'>;
  open_brick: Opened<'brick'>;
  edit_brick: EditResult;
  save_brick: SaveResult;
  delete_brick: { id: string };
  list_builds: { builds: BuildInfo[] };
  get_build: Got<'build'>;
  open_build: Opened<'build'>;
  edit_build: EditResult;
  save_build: SaveResult;
  delete_build: { id: string };
  /** `id` is the new build, `piece` the piece that now refers to it. */
  extract_build: SaveResult & { piece: string };
  export_ldraw: {
    /** Where the file can be fetched. Its text is no part of the data. */
    url: string;
    /** A name for the file. */
    file: string;
    /** What is in the file. Missing if only the link was wanted: the answer to a GET has it in EXPORT_HEADERS. */
    counts?: {
      /** In UTF-8. */
      bytes: number;
      pieces: number;
      subModels: number;
      embeddedParts: number;
      /** At most 200. */
      missing: string[];
      /** False if the file is larger than what import_ldraw takes. */
      importable: boolean;
    };
  };
  /** The model is the working copy now. `bricks` and `builds` are the ids of what was saved for it. */
  import_ldraw: { name: string; revision: number; bricks: string[]; builds: string[]; report: LdrawReport; warnings: string[] };
  list_stories: { stories: StoryInfo[] };
  get_story: Got<'story'>;
  open_story: Opened<'story'>;
  edit_story: EditResult;
  save_story: SaveResult;
  delete_story: { id: string };
  undo: UndoResult;
  redo: UndoResult;
  play: { player: PlayerState };
  control_player: { player: PlayerState };
  set_options: { player: PlayerState };
  get_snapshot: { text: string };
  /** `others`: for other devices, if the server listens on all addresses. */
  get_viewer_url: { url: string; others: string[]; viewers: number };
}

// ---------------------------------------------------------------------------------------------
// WebSocket messages (JSON text frames, path /ws)
// ---------------------------------------------------------------------------------------------

/** The only message that changes anything. `id` is chosen by the page and comes back in the `result`. */
export type CommandMessage = {
  /** `brief`: the answer needs no text, only the data. */
  [K in CommandName]: { type: 'cmd'; id: number; name: K; args: CommandArgs[K]; brief?: boolean };
}[CommandName];

export type ClientMessage =
  | CommandMessage
  /** A page started or finished reading a scene aloud. The key is narrationKey(). */
  | { type: 'narration'; key: string; speaking: boolean }
  | { type: 'hello'; visible: boolean };

export const narrationKey = (player: Pick<PlayerState, 'revision' | 'scene'>): string => `${player.revision}:${player.scene}`;

/**
 * A short text that differs if two items differ (FNV-1a over the JSON). Replaying ops reads child builds
 * from the library, which may be out of date on a page, so that the results are compared with this.
 */
export function docDigest(item: DocTypes[DocKind]): string {
  const text = JSON.stringify(item);
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) hash = Math.imul(hash ^ text.charCodeAt(i), 0x01000193);
  return (hash >>> 0).toString(16).padStart(8, '0');
}

/**
 * A change of a working copy: either the ops that lead there from revision `prev`, or the full copy. A page
 * asks for the full copy if its revision is not `prev`, if an op throws, or if the digest is not the same.
 */
export type DocChange = {
  [K in DocKind]: {
    kind: K;
    revision: number;
    prev: number;
    by: 'page' | 'mcp';
    dirty: boolean;
    canUndo: boolean;
    canRedo: boolean;
    /** What undo would revert, such as "Claude added 12 pieces". */
    undoLabel: string | null;
  } & (
    | {
        /** Normalised: ids and positions are filled in. */
        ops: OpTypes[K][];
        /** What the server passed to applyBrickOps() or applyBuildOps(), to be passed again. 0 for stories. */
        lastId: number;
        /** docDigest() of the result. */
        digest: string;
        doc?: undefined;
      }
    | {
        doc: DocTypes[K];
        /** What ids of new parts and pieces are numbered above. 0 for stories. */
        lastId: number;
        ops?: undefined;
      }
  );
}[DocKind];

/** On connect the server sends `hello`, `library`, a `doc` with the full copy of each kind, and `player`. */
export type ServerMessage =
  | { type: 'hello'; version: string; limits: typeof LIMITS }
  | { type: 'library'; bricks: BrickInfo[]; builds: BuildInfo[]; stories: StoryInfo[] }
  | ({ type: 'doc' } & DocChange)
  | { type: 'player'; state: PlayerState }
  | { type: 'result'; id: number; ok: true; text: string; data?: unknown; images?: ResultImage[] }
  | { type: 'result'; id: number; ok: false; error: string }
  /** The page draws the picture and sends it to POST /api/shot/<id>. */
  | { type: 'shot'; id: string; request: ShotRequest }
  | { type: 'notice'; text: string };
