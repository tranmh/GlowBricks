/**
 * The page's side of the workbench. No DOM and no WebSocket in here (see connect.ts), so that it can be tested
 * in Node.
 *
 * FOR THE TABS
 *   client.cmd(name, args)     sends a command; resolves to { text, data, images? } or rejects with an Error to
 *                              show. `images` are the pictures of get_snapshot, as base64
 *   client.run(name, args)     the same, but shows the error as a toast and resolves to null
 *   client.edit(kind, ops)     edit_brick, edit_build or edit_story, visible at once (prediction); an error is
 *                              shown as a toast, the prediction is taken back, and it resolves to null
 *   client.doc(kind)           the working copy as it should be shown, predictions included
 *   client.lib                 bricks and builds by id. A saved build that is not here yet is fetched, and
 *                              'library' is emitted again when it has arrived
 *   client.load(kind, id)      any item with all builds inside it; id null = the working copy
 *   client.bricks/builds/stories   the infos of everything in the library, built-in ones first
 *   client.player, client.positionMs()   what everybody is watching, and the time inside the scene now
 *   client.fetch(path, init)   an address of the server that is no command: large files. Rejects with an Error to show
 *   client.narrate(key, speaking)        see narrationKey() in the protocol. Say true when reading aloud begins and
 *                              false when it is over. A pause makes the server forget who reads: when `playing`
 *                              becomes true again with the same key, begin again and say true again. At the end
 *                              of a scene the server waits half a second for that
 *   client.on(event, listener) returns a function that removes the listener. Events:
 *     'doc' (kind)  the working copy or one of its flags has changed      'library'   anything in it has changed
 *     'player'      new player state                                      'status'    the connection
 *     'notice' (text)  to be shown as a toast (main.ts does it)
 */
import {
  applyBrickOps,
  applyBuildOps,
  applyStoryOps,
  BUILTIN,
  childBuilds,
  docDigest,
  UNSAVED,
  type BrickDef,
  type BrickInfo,
  type BuildDef,
  type BuildInfo,
  type ClientMessage,
  type CommandArgs,
  type CommandData,
  type CommandMessage,
  type CommandName,
  type DocChange,
  type DocKind,
  type DocTypes,
  type EditResult,
  type Library,
  type OpTypes,
  type PlayerState,
  type ResultImage,
  type ServerMessage,
  type ShotRequest,
  type StoryDef,
  type StoryInfo,
} from '../engine/index.js';

export type Status = 'connecting' | 'online' | 'offline' | 'denied';

export interface Transport {
  /** Returns false if there is no connection. */
  send(message: ClientMessage): boolean;
}

export interface Doc<K extends DocKind = DocKind> {
  item: DocTypes[K];
  /** Of the server's copy, for expect_revision. */
  revision: number;
  dirty: boolean;
  canUndo: boolean;
  canRedo: boolean;
  undoLabel: string | null;
  /** Who made the last change. */
  by: 'page' | 'mcp';
}

interface ClientEvents {
  status: [Status];
  library: [];
  doc: [DocKind];
  player: [];
  notice: [string];
}
type Listener<E extends keyof ClientEvents> = (...args: ClientEvents[E]) => void;

export interface Result<K extends CommandName> {
  text: string;
  data: CommandData[K];
  images?: ResultImage[];
}

/** An edit that the server has not answered yet. */
interface Prediction {
  id: number;
  ops: OpTypes[DocKind][];
  /** docDigest() of what it leads to, or null if it does not fit (any more). */
  digest: string | null;
}

interface Copy<K extends DocKind = DocKind> {
  /** What the server has. */
  confirmed: Doc<K>;
  /** With the predictions; the same object as long as there are none. */
  shown: DocTypes[K];
  predictions: Prediction[];
  /** The highest number given out, to predict ids. */
  lastId: number;
  /** The full copy has been asked for. */
  reloading: boolean;
}

/** Applies ops like the server does. Throws if they do not fit. */
function applyOps<K extends DocKind>(kind: K, item: DocTypes[K], ops: OpTypes[K][], lib: Library, lastId: number): { item: DocTypes[K]; lastId: number } {
  let result: { item: DocTypes[DocKind]; lastId?: number };
  if (kind === 'brick') result = applyBrickOps(item as BrickDef, ops as OpTypes['brick'][], { lastId });
  else if (kind === 'build') result = applyBuildOps(item as BuildDef, ops as OpTypes['build'][], lib, { lastId });
  else result = applyStoryOps(item as StoryDef, ops as OpTypes['story'][], lib);
  return { item: result.item as DocTypes[K], lastId: result.lastId ?? 0 };
}

const EDITS = { brick: 'edit_brick', build: 'edit_build', story: 'edit_story' } as const;
const GETS = { brick: 'get_brick', build: 'get_build', story: 'get_story' } as const;

const IDLE: PlayerState = {
  revision: 0, show: null, mode: 'view', step: 0, stepCount: 0, auto: false, stepSeconds: 6,
  scene: 0, sceneCount: 0, playing: false, holding: false, loop: false, positionMs: 0, lights: 0.8,
};

/** So many pieces of fetched builds are kept, on top of those that are shown. */
const KEPT_PIECES = 1_500_000;
/** So many builds and stories are asked for at the same time. */
const FETCHES = 32;

export class Client {
  status: Status = 'connecting';
  bricks: readonly BrickInfo[] = [];
  builds: readonly BuildInfo[] = [];
  stories: readonly StoryInfo[] = [];
  player: PlayerState = IDLE;
  /** Draws what the server asks for. Set by main.ts. */
  onShot: ((id: string, request: ShotRequest) => void) | null = null;
  /** fetch() with the token. Set by connect.ts, missing without a server. */
  onFetch: ((path: string, init: RequestInit) => Promise<Response>) | null = null;
  private playerSince = 0;
  private transport: Transport | null = null;
  private nextId = 1;
  private readonly waiting = new Map<number, { resolve(result: Result<CommandName>): void; reject(error: Error): void }>();
  private readonly listeners = new Map<string, Set<(...args: never[]) => void>>();
  private readonly copies: { [K in DocKind]: Copy<K> };
  private readonly savedBricks = new Map<string, BrickDef>();
  /** Fetched on demand. `revision` is that of the info for which it was fetched. */
  private readonly fetched = { build: new Map<string, { def: BuildDef; revision: number }>(), story: new Map<string, { def: StoryDef; revision: number }>() };
  private readonly fetching = new Map<string, Promise<unknown>>();

  /** Always the same object, as the engine uses it as a cache key. */
  readonly lib: Library = {
    brick: (id) => BUILTIN.brick(id) ?? this.savedBricks.get(id),
    build: (id) => {
      const known = BUILTIN.build(id) ?? this.fetched.build.get(id)?.def;
      if (!known) void this.fetchItem('build', id);
      return known;
    },
  };

  constructor(private readonly now: () => number = () => performance.now()) {
    const fresh = <K extends DocKind>(item: DocTypes[K]): Copy<K> => ({
      confirmed: { item, revision: 0, dirty: false, canUndo: false, canRedo: false, undoLabel: null, by: 'page' },
      shown: item, predictions: [], lastId: 0, reloading: false,
    });
    this.copies = {
      brick: fresh<'brick'>({ id: UNSAVED, name: 'New brick', size: [2, 2, 3], color: 4, accent: 15, parts: [] }),
      build: fresh<'build'>({ id: UNSAVED, name: 'New build', pieces: [] }),
      story: fresh<'story'>({ id: UNSAVED, name: 'New story', scenes: [] }),
    };
  }

  // -------------------------------------------------------------------------------------------
  // Events
  // -------------------------------------------------------------------------------------------

  on<E extends keyof ClientEvents>(event: E, listener: Listener<E>): () => void {
    let set = this.listeners.get(event);
    if (!set) this.listeners.set(event, (set = new Set()));
    set.add(listener as (...args: never[]) => void);
    return () => set.delete(listener as (...args: never[]) => void);
  }

  private emit<E extends keyof ClientEvents>(event: E, ...args: ClientEvents[E]): void {
    for (const listener of [...(this.listeners.get(event) ?? [])]) (listener as Listener<E>)(...args);
  }

  // -------------------------------------------------------------------------------------------
  // Connection
  // -------------------------------------------------------------------------------------------

  setStatus(status: Status): void {
    if (this.status === status) return;
    this.status = status;
    this.emit('status', status);
  }

  /** A new connection; the server sends everything again. */
  connected(transport: Transport): void {
    this.transport = transport;
    for (const cache of [this.fetched.build, this.fetched.story]) for (const entry of cache.values()) entry.revision = NaN;
    this.setStatus('online');
  }

  disconnected(): void {
    this.transport = null;
    const lost = [...this.waiting.values()];
    this.waiting.clear();
    this.fetching.clear();
    for (const { reject } of lost) reject(new Error('The connection to the server was lost'));
    for (const kind of ['brick', 'build', 'story'] as const) {
      this.copies[kind].reloading = false;
      this.dropPredictions(kind);
    }
  }

  // -------------------------------------------------------------------------------------------
  // Commands
  // -------------------------------------------------------------------------------------------

  cmd<K extends CommandName>(name: K, args: CommandArgs[K]): Promise<Result<K>> {
    return this.command(this.nextId++, name, args);
  }

  /** The same without the text, which for a whole item is all of it once more. */
  private get<K extends CommandName>(name: K, args: CommandArgs[K]): Promise<Result<K>> {
    return this.command(this.nextId++, name, args, true);
  }

  async run<K extends CommandName>(name: K, args: CommandArgs[K]): Promise<Result<K> | null> {
    try {
      return await this.cmd(name, args);
    } catch (e) {
      this.emit('notice', (e as Error).message);
      return null;
    }
  }

  /** For files that are too large for a command. */
  async fetch(path: string, init: RequestInit = {}): Promise<Response> {
    if (!this.onFetch) throw new Error('There is no connection to the server');
    let response: Response;
    try {
      response = await this.onFetch(path, init);
    } catch {
      throw new Error('The connection to the server was lost');
    }
    if (!response.ok) throw new Error((await response.text()).slice(0, 300) || `The server has answered with ${response.status}`);
    return response;
  }

  private command<K extends CommandName>(id: number, name: K, args: CommandArgs[K], brief = false): Promise<Result<K>> {
    return new Promise<Result<K>>((resolve, reject) => {
      this.waiting.set(id, { resolve: resolve as (r: Result<CommandName>) => void, reject });
      if (this.transport?.send({ type: 'cmd', id, name, args, ...(brief ? { brief } : {}) } as CommandMessage)) return;
      this.waiting.delete(id);
      reject(new Error('There is no connection to the server'));
    });
  }

  /** Shows the change at once. `predict: false` for ops that would take long or that nobody watches. */
  async edit<K extends DocKind>(kind: K, ops: OpTypes[K][], { predict = true }: { predict?: boolean } = {}): Promise<EditResult | null> {
    if (!ops.length) return null;
    const args = { ops } as unknown as CommandArgs[(typeof EDITS)[K]];
    // Working out the prediction may send a command of its own, to fetch a build.
    const id = this.nextId++;
    // The prediction comes first: a demo or test server may answer before command() returns.
    const prediction: Prediction = { id, ops, digest: null };
    if (predict && this.transport) {
      this.copies[kind].predictions.push(prediction);
      if (this.predict(kind)) this.emit('doc', kind);
    }
    try {
      return ((await this.command(id, EDITS[kind], args)) as Result<'edit_build'>).data;
    } catch (e) {
      this.emit('notice', (e as Error).message);
      return null;
    } finally {
      this.settle(kind, id);
    }
  }

  narrate(key: string, speaking: boolean): void {
    this.transport?.send({ type: 'narration', key, speaking });
  }

  hello(visible: boolean): void {
    this.transport?.send({ type: 'hello', visible });
  }

  // -------------------------------------------------------------------------------------------
  // Working copies
  // -------------------------------------------------------------------------------------------

  doc<K extends DocKind>(kind: K): Doc<K> {
    const { confirmed, shown } = this.copies[kind] as unknown as Copy<K>;
    return shown === confirmed.item ? confirmed : { ...confirmed, item: shown };
  }

  /**
   * Works out what the predictions lead to, and whether that is something new. One that does not fit is
   * skipped: the server will say why.
   */
  private predict<K extends DocKind>(kind: K): boolean {
    const copy = this.copies[kind] as unknown as Copy<K>;
    const before = copy.shown;
    let state = { item: copy.confirmed.item, lastId: copy.lastId };
    for (const prediction of copy.predictions) {
      try {
        state = applyOps(kind, state.item, prediction.ops as OpTypes[K][], this.lib, state.lastId);
        prediction.digest = docDigest(state.item);
      } catch {
        prediction.digest = null;
      }
    }
    copy.shown = state.item;
    return copy.shown !== before;
  }

  private settle(kind: DocKind, id: number): void {
    const { predictions } = this.copies[kind];
    const i = predictions.findIndex((p) => p.id === id);
    if (i < 0) return;
    predictions.splice(i, 1);
    if (this.predict(kind)) this.emit('doc', kind);
  }

  private dropPredictions(kind: DocKind): void {
    if (!this.copies[kind].predictions.length) return;
    this.copies[kind].predictions = [];
    if (this.predict(kind)) this.emit('doc', kind);
  }

  private receiveDoc<K extends DocKind>(change: DocChange & { kind: K }): void {
    const copy = this.copies[change.kind] as unknown as Copy<K>;
    const { revision, prev, by, dirty, canUndo, canRedo, undoLabel } = change;
    const flags = { by, dirty, canUndo, canRedo, undoLabel };
    if (change.ops === undefined) {
      copy.reloading = false;
      return this.confirm(change.kind, { item: change.doc as DocTypes[K], revision, ...flags }, change.lastId);
    }
    if (copy.reloading) {
      // The full copy that is on its way has this change already.
      copy.confirmed = { ...copy.confirmed, ...flags };
      return;
    }
    if (copy.confirmed.revision === prev) {
      try {
        const next = applyOps(change.kind, copy.confirmed.item, change.ops as OpTypes[K][], this.lib, change.lastId);
        if (docDigest(next.item) === change.digest) {
          return this.confirm(change.kind, { item: next.item, revision, ...flags }, next.lastId, change.digest);
        }
      } catch {
        // Something in it is not here yet, such as a build that has just been saved.
      }
    }
    copy.confirmed = { ...copy.confirmed, ...flags };
    void this.reload(change.kind);
  }

  private confirm<K extends DocKind>(kind: K, doc: Doc<K>, lastId: number, digest?: string): void {
    const copy = this.copies[kind] as unknown as Copy<K>;
    copy.lastId = lastId;
    // The change is one that has been shown already, and must not be shown twice until its result comes.
    if (digest !== undefined && copy.predictions[0]?.digest === digest) copy.predictions.shift();
    // The same as predicted stays the same object, so that nothing has to be drawn again.
    const known = digest !== undefined && !copy.predictions.length && docDigest(copy.shown) === digest;
    copy.confirmed = known ? { ...doc, item: copy.shown } : doc;
    this.predict(kind);
    this.emit('doc', kind);
  }

  /** Asks for the full copy. Changes that come before it are part of it. */
  private async reload(kind: DocKind): Promise<void> {
    const copy = this.copies[kind];
    copy.reloading = true;
    try {
      const { data } = await this.get(GETS[kind], {});
      // An open or undo may have brought the full copy in the meantime.
      if (!copy.reloading) return;
      copy.reloading = false;
      const item = (data as Record<string, unknown>)[kind] as DocTypes[typeof kind];
      const revision = data.revision ?? copy.confirmed.revision;
      this.confirm(kind, { ...copy.confirmed, item, revision } as Doc<typeof kind>, data.lastId ?? copy.lastId);
    } catch {
      copy.reloading = false;
    }
  }

  // -------------------------------------------------------------------------------------------
  // Library
  // -------------------------------------------------------------------------------------------

  /** An item that is here already, or undefined. */
  item<K extends DocKind>(kind: K, id: string | null): DocTypes[K] | undefined {
    if (id === null) return this.doc(kind).item;
    let found: unknown;
    if (kind === 'brick') found = this.lib.brick(id);
    else if (kind === 'build') found = BUILTIN.build(id) ?? this.fetched.build.get(id)?.def;
    else found = [...BUILTIN.stories()].find((s) => s.id === id) ?? this.fetched.story.get(id)?.def;
    return found as DocTypes[K] | undefined;
  }

  /** An item with everything inside it, fetched if necessary. */
  async load<K extends DocKind>(kind: K, id: string | null): Promise<DocTypes[K] | undefined> {
    if (id !== null && kind !== 'brick' && !this.item(kind, id)) await this.fetchItem(kind as 'build' | 'story', id);
    const item = this.item(kind, id);
    const inside =
      kind === 'build' && item
        ? childBuilds(item as BuildDef)
        : kind === 'story' && item
          ? new Set((item as StoryDef).scenes.flatMap((s) => s.actors.flatMap((a) => (a.build === undefined ? [] : [a.build]))))
          : [];
    const seen = new Set<string>();
    await this.loadBuilds(inside, seen);
    this.forget(kind === 'build' && id !== null ? seen.add(id) : seen);
    return item;
  }

  /** Drops builds that were not needed for the longest time, if there are too many pieces. Never those in `needed`. */
  private forget(needed: ReadonlySet<string>): void {
    const { build } = this.fetched;
    for (const id of needed) {
      const entry = build.get(id);
      if (!entry) continue;
      // The order of the map is that of the last use.
      build.delete(id);
      build.set(id, entry);
    }
    let pieces = 0;
    for (const { def } of build.values()) pieces += def.pieces.length;
    if (pieces <= KEPT_PIECES) return;
    const open = new Set<string>();
    const keep = (id: string) => {
      if (open.has(id)) return;
      open.add(id);
      const def = build.get(id)?.def;
      if (def) childBuilds(def).forEach(keep);
    };
    childBuilds(this.doc('build').item).forEach(keep);
    for (const { actors } of this.doc('story').item.scenes) for (const a of actors) if (a.build !== undefined) keep(a.build);
    const { show } = this.player;
    if (show?.kind === 'build' && show.id !== null) keep(show.id);
    if (show?.kind === 'story') for (const { actors } of this.item('story', show.id)?.scenes ?? []) for (const a of actors) if (a.build !== undefined) keep(a.build);
    for (const [id, { def }] of build) {
      if (pieces <= KEPT_PIECES) break;
      if (needed.has(id) || open.has(id)) continue;
      build.delete(id);
      pieces -= def.pieces.length;
    }
  }

  /** How many bricks an item (or one scene of a story) has, if not everything in it is here yet; otherwise 0. */
  async missingBricks(kind: DocKind, id: string | null, scene: number): Promise<number> {
    if (kind === 'brick') return 0;
    const infos = this.infosById();
    const complete = (build: string, seen = new Set<string>()): boolean => {
      if (seen.has(build)) return true;
      seen.add(build);
      const info = infos.get(build);
      return !info || (this.item('build', build) !== undefined && info.children.every((c) => complete(c, seen)));
    };
    if (kind === 'build') return id === null || complete(id) ? 0 : (infos.get(id)?.pieces ?? 0);
    if (id !== null && !this.item('story', id)) await this.fetchItem('story', id);
    const actors = this.item('story', id)?.scenes[scene]?.actors ?? [];
    const seen = new Set<string>();
    if (actors.every((a) => a.build === undefined || complete(a.build, seen))) return 0;
    return actors.reduce((sum, a) => sum + (a.build === undefined ? 1 : (infos.get(a.build)?.pieces ?? 1)), 0);
  }

  private infosFor: readonly BuildInfo[] | null = null;
  private infoMap = new Map<string, BuildInfo>();
  private infosById(): ReadonlyMap<string, BuildInfo> {
    if (this.infosFor !== this.builds) {
      this.infosFor = this.builds;
      this.infoMap = new Map(this.builds.map((b) => [b.id, b]));
    }
    return this.infoMap;
  }

  /** Runs one after another, up to FETCHES at once: a story can have ten thousand builds, which the server would all keep until they are sent. */
  private async inTurn<T>(run: () => Promise<T>): Promise<T> {
    if (this.running < FETCHES) this.running++;
    else await new Promise<void>((resolve) => this.queued.push(resolve));
    try {
      return await run();
    } finally {
      const next = this.queued.shift();
      if (next) next();
      else this.running--;
    }
  }
  private running = 0;
  private readonly queued: (() => void)[] = [];

  private async loadBuilds(ids: Iterable<string>, seen: Set<string>): Promise<void> {
    await Promise.all(
      [...ids].map(async (id) => {
        if (seen.has(id)) return;
        seen.add(id);
        if (!this.item('build', id)) await this.fetchItem('build', id);
        const def = this.item('build', id);
        if (def) await this.loadBuilds(childBuilds(def), seen);
      }),
    );
  }

  /** Gets a saved build or story, once at a time. Does nothing for an id that the library does not have. */
  private fetchItem(kind: 'build' | 'story', id: string): Promise<unknown> {
    const key = `${kind} ${id}`;
    const running = this.fetching.get(key);
    if (running) return running;
    const infos: readonly { id: string; revision: number }[] = kind === 'build' ? this.builds : this.stories;
    const info = kind === 'build' ? this.infosById().get(id) : infos.find((i) => i.id === id);
    if (!info || !this.transport) return Promise.resolve();
    const { revision } = info;
    const done = this.inTurn(() => this.get(GETS[kind], { id }))
      .then(({ data }) => {
        const def = (data as Record<string, unknown>)[kind];
        (this.fetched[kind] as Map<string, { def: unknown; revision: number }>).set(id, { def, revision });
      })
      .catch(() => {
        // Deleted in the meantime, or the connection is gone; both are followed by a new library.
      })
      .finally(() => {
        if (this.fetching.get(key) !== done) return;
        this.fetching.delete(key);
        // It may have been saved again while it was on its way.
        if (infos !== (kind === 'build' ? this.builds : this.stories)) this.refresh();
        // Once for all that were on their way: everything that is shown is worked out again.
        if (!this.fetching.size) this.emit('library');
      });
    this.fetching.set(key, done);
    return done;
  }

  /** Fetches again what is here in an old version. The old one stays until then. */
  private refresh(): void {
    for (const kind of ['build', 'story'] as const) {
      const infos = new Map<string, number>((kind === 'build' ? this.builds : this.stories).map((i) => [i.id, i.revision]));
      for (const [id, { revision }] of this.fetched[kind]) {
        const now = infos.get(id);
        if (now === undefined) this.fetched[kind].delete(id);
        else if (now !== revision) void this.fetchItem(kind, id);
      }
    }
  }

  // -------------------------------------------------------------------------------------------
  // Player
  // -------------------------------------------------------------------------------------------

  /** Milliseconds inside the scene (or automatic step) at this moment. */
  positionMs(): number {
    const { positionMs, playing, holding } = this.player;
    return positionMs + (playing && !holding ? this.now() - this.playerSince : 0);
  }

  // -------------------------------------------------------------------------------------------

  receive(message: ServerMessage): void {
    switch (message.type) {
      case 'hello':
        break;
      case 'library': {
        this.bricks = message.bricks;
        this.builds = message.builds;
        this.stories = message.stories;
        const gone = new Set(this.savedBricks.keys());
        for (const { id, def } of message.bricks) {
          if (!def) continue;
          gone.delete(id);
          // The same object as long as nothing has changed: it is the key of all caches.
          const known = this.savedBricks.get(id);
          if (!known || JSON.stringify(known) !== JSON.stringify(def)) this.savedBricks.set(id, def);
        }
        for (const id of gone) this.savedBricks.delete(id);
        this.refresh();
        this.emit('library');
        break;
      }
      case 'doc':
        this.receiveDoc(message);
        break;
      case 'player':
        this.player = message.state;
        this.playerSince = this.now();
        this.emit('player');
        break;
      case 'result': {
        const waiting = this.waiting.get(message.id);
        this.waiting.delete(message.id);
        if (message.ok) waiting?.resolve({ text: message.text, data: message.data as CommandData[CommandName], ...(message.images ? { images: message.images } : {}) });
        else waiting?.reject(new Error(message.error));
        break;
      }
      case 'shot':
        this.onShot?.(message.id, message.request);
        break;
      case 'notice':
        this.emit('notice', message.text);
        break;
    }
  }
}
