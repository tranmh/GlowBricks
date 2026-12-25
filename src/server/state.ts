import { EventEmitter } from 'node:events';
import {
  applyBrickOps,
  applyBuildOps,
  applyStoryOps,
  BASIC_BRICKS,
  buildBox,
  BUILTIN,
  BUILTIN_BRICKS,
  checkBuild,
  childBuilds,
  childrenOf,
  compileBrick,
  docDigest,
  given,
  headOf,
  importLdraw,
  isBuiltin,
  keepInPlace,
  LIMITS,
  measurer,
  moveFrame,
  normalizeBrick,
  normalizeBuild,
  normalizeStory,
  OpError,
  planSave,
  storyPieces,
  UNSAVED,
  usersOf,
  validateBrick,
  validateStory,
  withFields,
  wouldCycle,
  type BoxChange,
  type BrickDef,
  type BrickInfo,
  type BrickOp,
  type BuildDef,
  type BuildInfo,
  type BuildOp,
  type Catalog,
  type CommandData,
  type DocChange,
  type DocKind,
  type DocTypes,
  type EditResult,
  type LdrawReport,
  type OpTypes,
  type SavePlan,
  type Sel,
  type StoryDef,
  type StoryInfo,
  type StoryOp,
  type Vec3,
} from '../engine/index.js';
import { RequestError } from './errors.js';
import { Uploads } from './ldraw.js';
import { Player, type Shelf } from './player.js';
import { BuildStore, JsonStore, saveAll, toId, WorkbenchFile, type StoredCopy, type StoredWorkbench } from './store.js';

export { RequestError };

export type By = 'page' | 'mcp';
type Travel = { data: CommandData['undo']; label: string };
type OpenResult<K extends DocKind> = { doc: DocTypes[K]; revision: number; warnings: string[] };

/** One state of a working copy. The definition itself is never changed in place. */
interface Snapshot<K extends DocKind> {
  doc: DocTypes[K];
  /** From one open to the next. All its snapshots have the same coordinates and the same `lastId`. */
  session: { lastId: number };
  /** Builds: where the origin of the saved build lies in the coordinates of this one. See SaveOptions.frame. */
  frame?: Vec3;
  /** Equal to what is saved under its id, or empty and new. */
  clean: boolean;
}
interface Entry<K extends DocKind> {
  snapshot: Snapshot<K>;
  /** The change that leads from one to the next: "added 12 pieces". */
  label: string;
  by: By;
}
interface Copy<K extends DocKind> {
  now: Snapshot<K>;
  revision: number;
  /** The last one is the state before the last change. */
  past: Entry<K>[];
  /** The last one is the state after the change that was undone last. */
  future: Entry<K>[];
}

const EMPTY: DocTypes = {
  brick: { id: UNSAVED, name: 'New brick', size: [2, 2, 3], color: 1, accent: 14, parts: [] },
  build: { id: UNSAVED, name: 'New build', pieces: [] },
  story: { id: UNSAVED, name: 'New story', scenes: [] },
};
/** A built-in item as a new one of the user, who may well want to see a copy of a classic brick in the box. */
function copyOf<T extends DocTypes[DocKind]>(item: T): T {
  const { classic: _, ...rest } = item as T & { classic?: boolean };
  return { ...rest, id: UNSAVED } as unknown as T;
}

const SAVE_DELAY_MS = 300;
const PLURALS = { brick: 'bricks', build: 'builds', story: 'stories' } as const;

const who = (by: By, label: string): string => (by === 'mcp' ? `Claude ${label}` : label[0].toUpperCase() + label.slice(1));
const names = (items: readonly { name: string }[]): string => items.map((i) => `"${i.name}"`).join(', ');

/**
 * The one workbench: the library, a working copy each of a brick, a build and a story, and the player. Every
 * MCP session and every page works on this object, one command at a time. Emits
 * - `library` after items were saved or deleted, always before any `doc` of the same command,
 * - `doc` after a working copy has changed, and `player` after the player has changed.
 */
export class Workbench extends EventEmitter<{ library: []; doc: [DocChange]; player: [] }> implements Shelf {
  readonly player: Player;
  /** Everything that exists. The working copies are not part of it. */
  readonly lib: Catalog;
  /** LDraw files that wait for import_ldraw. */
  readonly uploads: Uploads;
  private readonly stores: { brick: JsonStore<'brick'>; build: BuildStore; story: JsonStore<'story'> };
  private readonly file: WorkbenchFile;
  private readonly copies: { [K in DocKind]: Copy<K> };
  private readonly revisions: Record<DocKind, Map<string, number>>;
  private infos: { bricks: BrickInfo[]; builds: BuildInfo[]; stories: StoryInfo[] } | undefined;
  private saveTimer: NodeJS.Timeout | undefined;

  constructor(dataDir: string) {
    super();
    const stores = {
      brick: new JsonStore(dataDir, 'brick'),
      build: new BuildStore(dataDir),
      story: new JsonStore(dataDir, 'story'),
    };
    this.stores = stores;
    this.uploads = new Uploads(dataDir);
    this.lib = {
      brick: (id) => BUILTIN.brick(id) ?? stores.brick.get(id),
      build: (id) => BUILTIN.build(id) ?? stores.build.get(id),
      bricks: () => stores.brick.list(),
      builds: () => [...BUILTIN.builds(), ...stores.build.list()],
      stories: () => [...BUILTIN.stories(), ...stores.story.list()],
      head: (id) => {
        const builtin = BUILTIN.build(id);
        return builtin ? headOf(builtin) : stores.build.head(id);
      },
      heads: () => [...[...BUILTIN.builds()].map(headOf), ...stores.build.heads()],
    };

    this.file = new WorkbenchFile(dataDir);
    const stored = this.file.load();
    const copyOf = <K extends DocKind>(kind: K): Copy<K> => {
      const { doc, revision, lastId, dirty, frame } = (stored[kind] as StoredCopy<K> | undefined) ?? {
        doc: EMPTY[kind], revision: 1, lastId: 0, dirty: false, frame: undefined,
      };
      return { now: { doc, session: { lastId }, clean: !dirty, ...(frame ? { frame } : {}) }, revision, past: [], future: [] };
    };
    this.copies = { brick: copyOf('brick'), build: copyOf('build'), story: copyOf('story') };
    const revisionsOf = (kind: DocKind) =>
      new Map([...(kind === 'build' ? [...stores.build.ids()] : stores[kind].list().map(({ id }) => id)).map((id) => [id, 1] as const), ...Object.entries(stored.revisions?.[kind] ?? {})]);
    this.revisions = { brick: revisionsOf('brick'), build: revisionsOf('build'), story: revisionsOf('story') };

    this.player = new Player(this);
    this.player.on('change', () => this.emit('player'));
  }

  /** From now on steps and scenes go on by themselves. Only for the instance that serves the pages. */
  startTimers(): void {
    this.player.start();
  }

  /** Also writes what has not been written yet. */
  stopTimers(): void {
    this.player.stop();
    if (this.saveTimer) this.remember();
    this.stores.build.flush();
  }

  // --- Reading ---------------------------------------------------------------------------------

  /** A built-in or saved item, or the working copy if the id is null. */
  find<K extends DocKind>(kind: K, id: string | null): DocTypes[K] | undefined {
    if (id === null) return this.copy(kind).now.doc;
    const found = kind === 'story' ? [...BUILTIN.stories()].find((s) => s.id === id) ?? this.stores.story.get(id) : kind === 'brick' ? this.lib.brick(id) : this.lib.build(id);
    return found as DocTypes[K] | undefined;
  }

  /** Like find(), but complains if there is no such item. */
  get<K extends DocKind>(kind: K, id: string | null): DocTypes[K] {
    const item = this.find(kind, id);
    if (item) return item;
    throw new RequestError(`There is no ${kind} "${String(id).slice(0, 80)}". list_${PLURALS[kind]} shows all`);
  }

  revision(kind: DocKind): number {
    return this.copies[kind].revision;
  }

  private copy<K extends DocKind>(kind: K): Copy<K> {
    return this.copies[kind] as unknown as Copy<K>;
  }

  /** Everything wrong with an item, in words. */
  warnings<K extends DocKind>(kind: K, doc: DocTypes[K]): string[] {
    return this.apply(kind, doc, [], 0).warnings;
  }

  get library(): { bricks: BrickInfo[]; builds: BuildInfo[]; stories: StoryInfo[] } {
    return (this.infos ??= this.makeInfos());
  }

  private makeInfos(): NonNullable<Workbench['infos']> {
    const heads = [...this.lib.heads!()];
    const measure = measurer(this.lib);
    const parents = new Map<string, string[]>();
    const pieces = new Map<string, number>();
    for (const head of heads) {
      for (const child of childrenOf(head)) {
        const users = parents.get(child);
        if (users) users.push(head.id);
        else parents.set(child, [head.id]);
      }
    }
    return {
      bricks: [...BUILTIN_BRICKS, ...this.stores.brick.list()].map((def): BrickInfo => {
        const { id, name, description, size } = def;
        const group = !isBuiltin('brick', id) ? 'saved' : BASIC_BRICKS.includes(def) ? 'basic' : 'special';
        return {
          id, name, ...(description ? { description } : {}), group, size,
          studs: compileBrick(def).studs.length,
          ...this.saved('brick', id),
          ...(group === 'saved' ? { def } : def.classic ? { classic: true } : {}),
        };
      }),
      builds: heads.map((head): BuildInfo => {
        const { id, name, description } = head;
        const { size, count } = measure(head);
        pieces.set(id, Math.min(count, LIMITS.resolvedPieces + 1));
        return {
          id, name, ...(description ? { description } : {}),
          builtin: isBuiltin('build', id),
          size,
          pieces: pieces.get(id)!,
          children: [...childrenOf(head)],
          parents: parents.get(id) ?? [],
          ...this.saved('build', id),
        };
      }),
      // After the builds, whose bricks are known by now.
      stories: [...this.lib.stories()].map((story): StoryInfo => {
        const { id, name, description, scenes } = story;
        return {
          id, name, ...(description ? { description } : {}),
          builtin: isBuiltin('story', id),
          scenes: scenes.length,
          pieces: storyPieces(story, (build) => pieces.get(build)),
          ...this.saved('story', id),
        };
      }),
    };
  }

  private saved(kind: DocKind, id: string): { revision: number; savedAt?: number } {
    const time = isBuiltin(kind, id) ? undefined : this.stores[kind].savedAt(id);
    return { revision: this.savedRevision(kind, id), ...(time === undefined ? {} : { savedAt: Math.round(time) }) };
  }

  private savedRevision(kind: DocKind, id: string): number {
    return this.revisions[kind].get(id) ?? 1;
  }

  /** The full copy, for pages that connect or have lost track. */
  fullChange(kind: DocKind, by: By = 'page'): DocChange {
    const { now, revision } = this.copies[kind];
    return { ...this.head(kind, by, revision), doc: now.doc, lastId: now.session.lastId } as DocChange;
  }

  private head(kind: DocKind, by: By, prev: number) {
    const { now, past, future, revision } = this.copies[kind];
    const last = past.at(-1);
    return {
      kind, revision, prev, by,
      dirty: !now.clean,
      canUndo: past.length > 0,
      canRedo: future.length > 0,
      undoLabel: last ? who(last.by, last.label) : null,
    };
  }

  /** What is written to workbench.json. */
  export(): StoredWorkbench {
    const stored = <K extends DocKind>(kind: K): StoredCopy<K> => {
      const { now, revision } = this.copy(kind);
      const { doc, session, frame, clean } = now;
      return { doc, revision, lastId: session.lastId, dirty: !clean, ...(frame ? { frame } : {}) };
    };
    const { brick, build, story } = this.revisions;
    return {
      brick: stored('brick'),
      build: stored('build'),
      story: stored('story'),
      revisions: { brick: Object.fromEntries(brick), build: Object.fromEntries(build), story: Object.fromEntries(story) },
    };
  }

  private remember(): void {
    clearTimeout(this.saveTimer);
    this.saveTimer = undefined;
    this.file.save(this.export());
  }

  private rememberSoon(): void {
    if (this.saveTimer) return;
    this.saveTimer = setTimeout(() => this.remember(), SAVE_DELAY_MS);
    this.saveTimer.unref();
  }

  // --- Changing working copies -----------------------------------------------------------------

  private apply<K extends DocKind>(kind: K, doc: DocTypes[K], ops: readonly OpTypes[K][], lastId: number) {
    if (kind === 'brick') return applyBrickOps(doc as BrickDef, ops as readonly OpTypes[DocKind][] as readonly BrickOp[], { lastId });
    if (kind === 'build') return applyBuildOps(doc as BuildDef, ops as readonly OpTypes[DocKind][] as readonly BuildOp[], this.lib, { lastId });
    return { ...applyStoryOps(doc as StoryDef, ops as readonly OpTypes[DocKind][] as readonly StoryOp[], this.lib), lastId: 0, size: undefined };
  }

  private expect(kind: DocKind, revision: number | undefined): void {
    const now = this.copies[kind].revision;
    if (revision === undefined || revision === now) return;
    throw new RequestError(`The ${kind} has changed since revision ${revision} and is now at ${now}: read it again with get_${kind}`);
  }

  /** Makes a change that can be undone. */
  private commit<K extends DocKind>(kind: K, next: Snapshot<K>, label: string, by: By): void {
    const copy = this.copy(kind);
    copy.past.push({ snapshot: copy.now, label, by });
    if (copy.past.length > LIMITS.historyEntries) copy.past.shift();
    copy.future = [];
    copy.now = next;
    copy.revision++;
  }

  /** Tells everybody about a working copy: the ops that lead to it, or all of it. */
  private announce<K extends DocKind>(kind: K, by: By, delta?: { prev: number; ops: OpTypes[K][]; lastId: number }): void {
    this.rememberSoon();
    if (!delta) return void this.emit('doc', this.fullChange(kind, by));
    const { prev, ops, lastId } = delta;
    this.emit('doc', { ...this.head(kind, by, prev), ops, lastId, digest: docDigest(this.copies[kind].now.doc) } as unknown as DocChange);
  }

  edit<K extends DocKind>(kind: K, ops: readonly OpTypes[K][], by: By, expected?: number): EditResult & { summary: string } {
    this.expect(kind, expected);
    const copy = this.copy(kind);
    const { now, revision: prev } = copy;
    const { lastId } = now.session;
    const result = this.apply(kind, now.doc, ops, lastId);
    now.session.lastId = result.lastId;
    this.commit(kind, { ...now, doc: result.item as DocTypes[K], clean: false }, result.summary, by);
    this.announce(kind, by, { prev, ops: result.ops as OpTypes[K][], lastId });
    this.player.refresh(kind);
    const { created, size, warnings, summary } = result;
    return { revision: copy.revision, created, ...(size ? { size } : {}), warnings, summary };
  }

  /** Puts a saved or built-in item, the given one, or an empty one on the workbench. */
  open<K extends DocKind>(kind: K, from: { id?: string; item?: Omit<DocTypes[K], 'id'> & { id?: string } }, by: By): OpenResult<K> {
    const { id, item } = from;
    if (id !== undefined && item) throw new RequestError(`Give either id or ${kind}, not both`);
    const left = this.copy(kind).now;
    let doc = EMPTY[kind] as DocTypes[K];
    let label = `started a new ${kind}`;
    let warnings: string[] = [];
    const snapshot: Snapshot<K> = { doc, session: { lastId: 0 }, clean: true };
    if (id !== undefined) {
      const found = this.get(kind, id);
      const own = !isBuiltin(kind, id);
      doc = own ? found : copyOf(found);
      if (own && kind === 'build') snapshot.frame = buildBox(found as BuildDef, this.lib).origin;
      label = `opened "${doc.name}"`;
      warnings = this.warnings(kind, doc);
    } else if (item) {
      doc = this.imported(kind, { ...withFields(item, given(item)), id: UNSAVED } as unknown as DocTypes[K]);
      snapshot.clean = false;
      label = `opened "${doc.name}"`;
      warnings = this.warnings(kind, doc);
    }
    if (!left.clean) warnings.unshift(`"${left.doc.name}" was not saved; undo brings it back`);
    this.commit(kind, { ...snapshot, doc }, label, by);
    this.announce(kind, by);
    this.player.refresh(kind);
    return { doc, revision: this.copies[kind].revision, warnings };
  }

  private imported<K extends DocKind>(kind: K, doc: DocTypes[K]): DocTypes[K] {
    const problems =
      kind === 'brick' ? validateBrick(doc as BrickDef, true)
      : kind === 'build' ? checkBuild(doc as BuildDef, this.lib, true).problems
      : validateStory(doc as StoryDef, this.lib, true);
    if (problems.length) throw new RequestError(`This ${kind} cannot be opened:\n${some(problems)}`);
    const plain =
      kind === 'brick' ? normalizeBrick(doc as BrickDef)
      : kind === 'build' ? normalizeBuild(doc as BuildDef)
      : normalizeStory(doc as StoryDef);
    return plain as DocTypes[K];
  }

  /** The label in the data does not say whose change it was, the other one does. */
  undo(kind: DocKind, by: By): Travel {
    return this.travel(kind, by, 'past', 'future', 'undo');
  }

  redo(kind: DocKind, by: By): Travel {
    return this.travel(kind, by, 'future', 'past', 'redo');
  }

  private travel(kind: DocKind, by: By, from: 'past' | 'future', to: 'past' | 'future', verb: string): Travel {
    const copy = this.copy(kind);
    const entry = copy[from].pop();
    if (!entry) throw new RequestError(`There is nothing to ${verb} for the ${kind}`);
    copy[to].push({ ...entry, snapshot: copy.now });
    copy.now = entry.snapshot;
    copy.revision++;
    this.announce(kind, by);
    this.player.refresh(kind);
    const data = { kind, revision: copy.revision, label: entry.label, warnings: this.warnings(kind, copy.now.doc) };
    return { data, label: who(entry.by, entry.label) };
  }

  // --- The library -----------------------------------------------------------------------------

  /**
   * The id for a new item. `earlier` is the item that it replaces. One that was renamed since it got its id has nothing
   * to do with the name any more, so that it stays, and the new item gets another id.
   */
  private newId(kind: DocKind, name: string): { id: string; earlier?: DocTypes[DocKind] } {
    const id = toId(kind, name);
    const earlier = this.find(kind, id);
    if (!earlier || toId(kind, earlier.name) === id) return { id, earlier };
    let n = 2;
    while (this.find(kind, `${id}-${n}`)) n++;
    return { id: `${id}-${n}` };
  }

  /**
   * Saves the working copy. Without a name, or with the one that it has here or in the library, over the item that was
   * opened, which takes over the name; otherwise as a new item.
   */
  save(kind: DocKind, name: string | undefined, by: By): CommandData['save_brick'] & { name: string } {
    const copy = this.copy(kind);
    const { frame, session } = copy.now;
    const doc: DocTypes[DocKind] = copy.now.doc;
    const opened = doc.id !== UNSAVED;
    if (name === undefined && !opened && doc.name === EMPTY[kind].name) throw new RequestError(`Give the ${kind} a name to save it`);
    const title = (name ?? doc.name).trim();
    const same = opened && (title === doc.name.trim() || title === this.find(kind, doc.id)?.name);
    const { id, earlier } = same ? { id: doc.id, earlier: undefined } : this.newId(kind, title);
    const warnings: string[] = [];
    if (earlier && id !== doc.id) {
      if (name === undefined) throw new RequestError(`There is a ${kind} "${earlier.name}" already. Give the name to replace it, or another one`);
      warnings.push(`This replaces the earlier ${kind} "${earlier.name}"`);
    }

    const item = (id === doc.id && title === doc.name ? doc : { ...doc, id, name: title }) as DocTypes[DocKind];
    const problems =
      kind === 'brick' ? validateBrick(item as BrickDef)
      : kind === 'build' ? checkBuild(item as BuildDef, this.lib).problems
      : validateStory(item as StoryDef, this.lib);
    if (problems.length) throw new RequestError(`The ${kind} cannot be saved yet:\n${some(problems)}`);

    const build = this.copy('build');
    let shifted = false;
    let origin: Vec3 | undefined;
    if (kind === 'story') {
      this.stores.story.save(item as StoryDef);
      this.count('story', id);
      warnings.push(...this.warnings<DocKind>(kind, item));
    } else {
      const plan: SavePlan<BrickDef | BuildDef> =
        kind === 'brick'
          ? planSave({ brick: item as BrickDef }, this.lib, { open: [{ build: build.now.doc, frame: build.now.frame }] })
          : planSave({ build: item as BuildDef }, this.lib, {
              // Another build is replaced so that the lowest corners are in the same place.
              frame: id === doc.id && frame ? frame : buildBox(item as BuildDef, this.lib).origin,
            });
      if (plan.problems.length) throw new RequestError(plan.problems.join('\n'));
      const before = this.storyProblems();
      this.write(kind, plan.item, plan.parents);
      shifted = this.correct(plan.changes);
      origin = plan.frame;
      warnings.push(...this.warnings<DocKind>(kind, item), ...plan.warnings, ...this.newStoryProblems(before));
    }

    // The history of this copy belongs to the saved item from now on, whatever it was before.
    const renamed = item !== doc;
    for (const snapshot of this.snapshots(kind)) {
      const cycle = () => kind === 'build' && [...childBuilds(snapshot.doc as BuildDef)].some((child) => wouldCycle(child, id, this.lib));
      if (snapshot.session === session && (snapshot.doc.id === id || !cycle())) {
        if (snapshot.doc.id !== id) snapshot.doc = { ...snapshot.doc, id, name: title } as DocTypes[DocKind];
        if (origin) snapshot.frame = origin;
      }
      // Something else than this has been saved under the id.
      if (snapshot.doc.id === id) snapshot.clean = false;
    }
    copy.now = { ...copy.now, doc: item, clean: true, ...(origin ? { frame: origin } : {}) };

    if (renamed) copy.revision++;
    if (shifted && kind === 'brick') build.revision++;
    // Written at once: the frame in it must fit the saved builds.
    this.remember();
    this.changed();
    // Nothing but the flags may have changed: then these are no ops, from this revision to itself.
    this.announce(kind, by, renamed ? undefined : { prev: copy.revision, ops: [], lastId: session.lastId });
    if (shifted && kind === 'brick') this.announce('build', by);
    this.player.refresh();
    return { id, name: title, revision: copy.revision, warnings };
  }

  /**
   * Puts the model of an LDraw file on the workbench, like open(). The bricks and builds that it is made of are saved,
   * all or none, and never in the place of anything else. Undo takes back only the opening.
   */
  importLdraw(text: string, name: string | undefined, by: By): { doc: BuildDef; revision: number; warnings: string[]; report: LdrawReport; bricks: string[]; builds: string[] } {
    const given = { brick: new Set<string>(), build: new Set<string>() };
    // An id that something had once may still be in the undo history, and a file that cannot be read belongs to somebody.
    const isTaken = (kind: 'brick' | 'build', id: string) =>
      given[kind].has(id) || this.revisions[kind].has(id) || this.stores[kind].hasFile(id) || this.find(kind, id) !== undefined;
    const newId = (kind: 'brick' | 'build', wanted: string) => {
      let id = wanted;
      const [, stem, last = '1'] = /^(.+?)(?:-(\d{1,6}))?$/.exec(wanted)!;
      for (let n = Number(last) + 1; isTaken(kind, id); n++) id = `${stem.slice(0, LIMITS.idLength - 8).replace(/-+$/, '')}-${n}`;
      given[kind].add(id);
      return id;
    };
    const { build, bricks, builds, report } = importLdraw(text, this.lib, { name, newId });
    // The very same build may be there already.
    const known = this.find('build', build.id) !== undefined;
    if (bricks.length || builds.length) {
      saveAll([
        [this.stores.brick as unknown as JsonStore<DocKind>, bricks],
        [this.stores.build as unknown as JsonStore<DocKind>, builds],
      ]);
      for (const { id } of bricks) this.count('brick', id);
      for (const { id } of builds) this.count('build', id);
      this.changed();
    }
    const opened = this.open('build', known ? { id: build.id } : { item: build }, by);
    return { ...opened, report, bricks: bricks.map((b) => b.id), builds: builds.map((b) => b.id) };
  }

  /** Saves pieces of the open build as a build of their own and puts a reference to it in their place. */
  extract({ pieces, name: wanted, expect_revision }: { pieces: Sel; name: string; expect_revision?: number }, by: By): CommandData['extract_build'] {
    this.expect('build', expect_revision);
    const { doc, session } = this.copies.build.now;
    const name = wanted.trim();
    const { id, earlier } = this.newId('build', name);
    if (earlier) throw new RequestError(`There is a build "${earlier.name}" already. Choose another name`);

    const chosen = this.selected(doc, pieces);
    const steps = doc.steps
      ?.map((s) => ({ ...s, pieces: s.pieces.filter((p) => chosen.has(p)) }))
      .filter((s) => s.pieces.length);
    const child: BuildDef = { id, name, pieces: doc.pieces.filter((p) => chosen.has(p.id)), ...(steps ? { steps } : {}) };
    const { problems } = checkBuild(child, this.lib);
    if (problems.length) throw new RequestError(`These pieces cannot become a build:\n${some(problems)}`);
    const plan = planSave({ build: child }, this.lib);
    if (plan.problems.length) throw new RequestError(plan.problems.join('\n'));

    // Tried out with the new build before anything is written.
    const lib: Catalog = { ...this.lib, head: undefined, heads: undefined, build: (b) => (b === id ? plan.item : this.lib.build(b)) };
    const swap = (): ReturnType<typeof applyBuildOps> & { piece: string } => {
      const first = applyBuildOps(doc, [{ op: 'remove', pieces: [...chosen] }, { op: 'add', build: id, at: plan.frame! }], lib, session);
      const [piece] = first.created;
      if (!doc.steps) return { ...first, piece };
      // It goes where the last of its pieces was: then everything that holds it is there.
      const last = Math.max(...doc.steps.map((s, i) => (s.pieces.some((p) => chosen.has(p)) ? i : -1)));
      const order = doc.steps
        .map((s, i) => ({ ...s, pieces: [...s.pieces.filter((p) => !chosen.has(p)), ...(i === last ? [piece] : [])] }))
        .filter((s) => s.pieces.length);
      return { ...applyBuildOps(first.item, [{ op: 'steps', steps: order }], lib, { lastId: first.lastId }), piece };
    };
    let result: ReturnType<typeof swap>;
    try {
      result = swap();
    } catch (e) {
      throw e instanceof OpError ? new RequestError(e.reason) : e;
    }

    const before = this.storyProblems();
    this.write('build', plan.item, plan.parents);
    this.correct(plan.changes);
    const { now } = this.copies.build;
    session.lastId = result.lastId;
    this.commit('build', { ...now, doc: result.item, clean: false }, `made "${name}" a build of its own`, by);
    this.remember();
    this.changed();
    this.announce('build', by);
    this.player.refresh();
    const warnings = [...result.warnings, ...plan.warnings, ...this.newStoryProblems(before)];
    return { id, piece: result.piece, revision: this.copies.build.revision, warnings };
  }

  private selected(doc: BuildDef, pieces: Sel): Set<string> {
    try {
      const left = new Set(applyBuildOps(doc, [{ op: 'remove', pieces }], this.lib).item.pieces.map((p) => p.id));
      return new Set(doc.pieces.map((p) => p.id).filter((id) => !left.has(id)));
    } catch (e) {
      throw e instanceof OpError ? new RequestError(e.reason) : e;
    }
  }

  delete(kind: DocKind, id: string, by: By): string {
    if (isBuiltin(kind, id)) throw new RequestError(`"${id}" is built in and cannot be deleted`);
    const { name } = this.get(kind, id);
    if (kind !== 'story') {
      const users = usersOf(kind, id, this.lib);
      const open = usersOf(kind, id, { ...this.lib, heads: undefined, builds: () => [this.copies.build.now.doc], stories: () => [this.copies.story.now.doc] });
      const where = [
        users.builds.length && `the builds ${names(users.builds.map((b) => this.get('build', b)))}`,
        users.stories.length && `the stories ${names(users.stories.map((s) => this.get('story', s)))}`,
        open.builds.length && `the open build "${this.copies.build.now.doc.name}"`,
        open.stories.length && `the open story "${this.copies.story.now.doc.name}"`,
      ].filter(Boolean);
      if (where.length) {
        const way = kind === 'build' ? 'Take it out there first, or use the op ungroup, which leaves its pieces' : 'Replace it there first';
        throw new RequestError(`"${name}" cannot be deleted, because it is used in ${where.join(' and ')}. ${way}`);
      }
    }
    this.stores[kind].delete(id);
    const copy = this.copies[kind];
    const { clean } = copy.now;
    for (const snapshot of this.snapshots(kind)) if (snapshot.doc.id === id) snapshot.clean = false;
    this.changed();
    if (clean !== copy.now.clean) this.announce(kind, by, { prev: copy.revision, ops: [], lastId: copy.now.session.lastId });
    this.player.refresh();
    return name;
  }

  private count(kind: DocKind, id: string): void {
    this.revisions[kind].set(id, (this.revisions[kind].get(id) ?? 0) + 1);
  }

  /** Writes an item and the builds that had to be corrected for it. */
  private write(kind: 'brick' | 'build', item: BrickDef | BuildDef, parents: readonly BuildDef[]): void {
    saveAll([
      [this.stores[kind] as JsonStore<DocKind>, [item]],
      [this.stores.build as unknown as JsonStore<DocKind>, parents],
    ]);
    this.count(kind, item.id);
    for (const parent of parents) this.count('build', parent.id);
  }

  private changed(): void {
    this.infos = undefined;
    this.emit('library');
  }

  private snapshots<K extends DocKind>(kind: K): Snapshot<K>[] {
    const { now, past, future } = this.copy(kind);
    return [now, ...past.map((e) => e.snapshot), ...future.map((e) => e.snapshot)];
  }

  /** Keeps everything in place in the open build and its history. Returns whether the open build has changed. */
  private correct(changes: readonly BoxChange[]): boolean {
    const { doc } = this.copies.build.now;
    if (!changes.length) return false;
    for (const snapshot of this.snapshots('build')) {
      const frame = moveFrame(snapshot.doc.id, snapshot.frame, changes);
      if (frame) snapshot.frame = frame;
      snapshot.doc = keepInPlace(snapshot.doc, changes);
    }
    return this.copies.build.now.doc !== doc;
  }

  /** What is wrong with each story, to find out what a save adds: a build that grows can be too much for a scene. */
  private storyProblems(): { label: string; problems: string[] }[] {
    const { doc: open, clean } = this.copies.story.now;
    const out = this.stores.story.list().map((s) => ({ label: `The story "${s.name}"`, problems: validateStory(s, this.lib) }));
    // Without changes it is the saved one.
    return clean ? out : [...out, { label: `The open story "${open.name}"`, problems: validateStory(open, this.lib, true) }];
  }

  private newStoryProblems(before: { label: string; problems: string[] }[]): string[] {
    return this.storyProblems().flatMap(({ label, problems }, i) =>
      problems.filter((p) => !before[i].problems.includes(p)).map((p) => `${label} now has a problem. ${p}`),
    );
  }
}

const some = (lines: readonly string[]): string =>
  lines.slice(0, 5).join('\n') + (lines.length > 5 ? `\nand ${lines.length - 5} more problems` : '');
