import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';
import type { z } from 'zod';
import { headOf, isBuiltin, LIMITS, UNSAVED, type BuildDef, type BuildHead, type DocKind, type DocTypes, type Vec3 } from '../engine/index.js';
import { log, VERSION } from './config.js';
import { describeIssues, isPlainBuild, itemSchemas, workbenchSchemas } from './schemas.js';

const SAFE_ID = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/** Whether saved items cannot have this id. */
const isReserved = (kind: DocKind, id: string): boolean => id === UNSAVED || isBuiltin(kind, id);

/** Ids double as file names, so only lower-case letters, digits and single hyphens are allowed. */
export function isSafeId(id: string): boolean {
  return id.length <= LIMITS.idLength && SAFE_ID.test(id);
}

/** Derives a valid id from a display name. It never equals the id of a built-in item. */
export function toId(kind: DocKind, name: string): string {
  const slug = name
    .normalize('NFKD')
    .toLowerCase()
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .slice(0, 50)
    .replace(/^-+|-+$/g, '');
  // Names without any Latin letter or digit still need a stable, distinct id.
  const id = slug || `${kind}-${createHash('sha256').update(name).digest('hex').slice(0, 8)}`;
  return isReserved(kind, id) ? `custom-${id}` : id;
}

/** Writes files one after the other, but each to one side first, so that no crash can leave half a file. */
function writeJson(files: readonly { file: string; value: unknown }[]): void {
  const made: string[] = [];
  try {
    for (const { file, value } of files) {
      mkdirSync(dirname(file), { recursive: true });
      made.push(`${file}.tmp`);
      writeFileSync(`${file}.tmp`, `${JSON.stringify(value, null, 2)}\n`);
    }
  } catch (e) {
    for (const file of made) rmSync(file, { force: true });
    throw e;
  }
  for (const { file } of files) renameSync(`${file}.tmp`, file);
}

/** In the order of their names. */
const byName = <T extends { id: string; name: string }>(items: Iterable<T>): T[] =>
  [...items].sort((a, b) => collator.compare(a.name, b.name) || (a.id < b.id ? -1 : 1));
const collator = new Intl.Collator();

function assertUsableId(kind: DocKind, id: string): void {
  if (!isSafeId(id)) throw new Error(`Invalid ${kind} id "${id.slice(0, 80)}": use lower-case letters, digits and hyphens`);
  if (isReserved(kind, id)) throw new Error(`"${id}" is a built-in ${kind} and cannot be replaced`);
}

const schemas = itemSchemas(false);

/** The item in a file of the data folder. Throws if it is none that the server would take, with the reason. */
export function readItem<K extends DocKind>(kind: K, path: string): DocTypes[K] {
  const content: unknown = JSON.parse(readFileSync(path, 'utf8'));
  let item: DocTypes[K];
  if (kind === 'build' && isPlainBuild(content)) item = content as DocTypes[K];
  else {
    const parsed = (schemas[kind] as unknown as z.ZodType<DocTypes[K]>).safeParse(content);
    if (!parsed.success) throw new Error(describeIssues(parsed.error));
    item = parsed.data;
  }
  assertUsableId(kind, item.id);
  if (`${item.id}.json` !== basename(path)) throw new Error(`its id "${item.id}" does not match the file name`);
  return item;
}

/** A folder with one JSON file per item, named after its id. */
export class JsonStore<K extends DocKind> {
  private readonly items = new Map<string, DocTypes[K]>();
  private readonly times = new Map<string, number>();
  private sorted: readonly DocTypes[K][] | undefined;
  protected readonly dir: string;

  constructor(
    dataDir: string,
    protected readonly kind: K,
  ) {
    this.dir = join(dataDir, kind === 'story' ? 'stories' : `${kind}s`);
    this.readAll();
  }

  protected readAll(): void {
    for (const file of this.fileNames()) {
      const item = this.read(file);
      if (item) this.set(item);
    }
  }

  protected fileNames(): string[] {
    try {
      return readdirSync(this.dir).filter((f) => f.endsWith('.json')).sort();
    } catch (e) {
      if ((e as NodeJS.ErrnoException).code !== 'ENOENT') throw e;
      return [];
    }
  }

  private set(item: DocTypes[K]): void {
    this.items.set(item.id, item);
    this.times.set(item.id, statSync(this.file(item.id)).mtimeMs);
  }

  /** When an item was saved, in milliseconds since 1970. */
  savedAt(id: string): number | undefined {
    return this.times.get(id);
  }

  /** What is in a file, or undefined if that is no valid item. */
  protected read(file: string): DocTypes[K] | undefined {
    try {
      return readItem(this.kind, join(this.dir, file));
    } catch (e) {
      log(`Ignoring saved ${this.kind} ${file}: ${(e as Error).message}`);
      return undefined;
    }
  }

  /** In the order of their names. */
  list(): readonly DocTypes[K][] {
    return (this.sorted ??= byName(this.items.values()));
  }

  get(id: string): DocTypes[K] | undefined {
    return this.items.get(id);
  }

  /** Whether there is a file for the id, also one that could not be read and is not in the list. */
  hasFile(id: string): boolean {
    return existsSync(this.file(id));
  }

  /** Creates the item or replaces the one with the same id. */
  save(item: DocTypes[K]): void {
    saveAll([[this, [item]]]);
  }

  /** For saveAll(). */
  files(items: readonly DocTypes[K][]): { file: string; value: unknown }[] {
    return items.map((value) => {
      assertUsableId(this.kind, value.id);
      return { file: this.file(value.id), value };
    });
  }

  /** For saveAll(). */
  keep(items: readonly DocTypes[K][]): void {
    for (const item of items) this.set(item);
    this.sorted = undefined;
  }

  /** Returns false if there is no such item. */
  delete(id: string): boolean {
    if (!this.items.has(id)) return false;
    rmSync(this.file(id), { force: true });
    this.sorted = undefined;
    this.times.delete(id);
    return this.items.delete(id);
  }

  protected file(id: string): string {
    return join(this.dir, `${id}.json`);
  }
}

interface StoredHead {
  /** Of the file, to notice when it has been changed by somebody else. */
  time: number;
  bytes: number;
  head: BuildHead;
}
/** So many pieces are kept in memory, in the builds that were used last. */
const KEPT_PIECES = 400_000;
/** From this many builds on the heads are kept in a file: reading them all takes a while. */
const INDEX_FROM = 200;
const INDEX_DELAY_MS = 5000;

/**
 * The builds. A library can have millions of pieces, which would not fit into memory, so that only the heads of the
 * builds stay there. The builds themselves are read when they are needed. As long as anybody holds one, get() returns
 * the same object, which is what caches go by.
 */
export class BuildStore extends JsonStore<'build'> {
  // Not initialized here: the constructor of JsonStore calls readAll() before that would happen.
  private declare entries: Map<string, StoredHead>;
  private declare inOrder: readonly BuildHead[] | undefined;
  private declare known: Map<string, WeakRef<BuildDef>>;
  /** The last ones are those that were used last. */
  private declare recent: Map<string, BuildDef>;
  private declare recentPieces: number;
  private declare indexTimer: NodeJS.Timeout | undefined;

  constructor(dataDir: string) {
    super(dataDir, 'build');
  }

  private get indexFile(): string {
    return join(dirname(this.dir), 'builds-index.json');
  }

  /** The rules by which the builds were checked. */
  private get rules(): string {
    return JSON.stringify([2, VERSION, LIMITS]);
  }

  protected override readAll(): void {
    this.entries = new Map();
    this.known = new Map();
    this.recent = new Map();
    this.recentPieces = 0;
    const files = this.fileNames();
    let index: Record<string, StoredHead> = {};
    if (files.length >= INDEX_FROM) {
      try {
        const content = JSON.parse(readFileSync(this.indexFile, 'utf8')) as { rules: string; builds: Record<string, StoredHead> };
        if (content.rules === this.rules) index = content.builds;
      } catch {
        // It is made again.
      }
    }
    const entries = new Map(Object.entries(index));
    let stale = files.length !== entries.size;
    for (const file of files) {
      const id = file.slice(0, -'.json'.length);
      const { mtimeMs: time, size: bytes } = statSync(join(this.dir, file));
      let entry = entries.get(id);
      if (entry?.time !== time || entry.bytes !== bytes) {
        const build = this.read(file);
        if (!build) continue;
        entry = { time, bytes, head: headOf(build) };
        stale = true;
      }
      this.entries.set(id, entry);
    }
    if (stale) this.writeIndex();
  }

  private writeIndex(): void {
    clearTimeout(this.indexTimer);
    this.indexTimer = undefined;
    if (this.entries.size < INDEX_FROM) return;
    try {
      const temporary = `${this.indexFile}.tmp`;
      writeFileSync(temporary, JSON.stringify({ rules: this.rules, builds: Object.fromEntries(this.entries) }));
      renameSync(temporary, this.indexFile);
    } catch (e) {
      log(`Cannot write the index of the builds: ${(e as Error).message}`);
    }
  }

  private changed(): void {
    this.inOrder = undefined;
    this.indexTimer ??= setTimeout(() => this.writeIndex(), INDEX_DELAY_MS).unref();
  }

  /** Writes what has not been written yet. */
  flush(): void {
    if (this.indexTimer) this.writeIndex();
  }

  ids(): IterableIterator<string> {
    return this.entries.keys();
  }

  head(id: string): BuildHead | undefined {
    return this.entries.get(id)?.head;
  }

  override savedAt(id: string): number | undefined {
    return this.entries.get(id)?.time;
  }

  /** In the order of their names. */
  heads(): readonly BuildHead[] {
    return (this.inOrder ??= byName([...this.entries.values()].map((e) => e.head)));
  }

  /** Reads all of them. */
  override list(): readonly BuildDef[] {
    return this.heads().flatMap(({ id }) => this.get(id) ?? []);
  }

  override get(id: string): BuildDef | undefined {
    const entry = this.entries.get(id);
    if (!entry) return undefined;
    let build = this.recent.get(id) ?? this.known.get(id)?.deref();
    if (!build) {
      build = this.read(`${id}.json`);
      if (!build) return undefined;
      // The file may have been changed by hand since the start.
      const { mtimeMs: time, size: bytes } = statSync(this.file(id));
      if (time !== entry.time || bytes !== entry.bytes) {
        this.entries.set(id, { time, bytes, head: headOf(build) });
        this.changed();
      }
    }
    this.use(build);
    return build;
  }

  private use(build: BuildDef): void {
    const before = this.recent.get(build.id);
    if (before) {
      this.recent.delete(build.id);
      this.recentPieces -= before.pieces.length;
    }
    if (before !== build) this.known.set(build.id, new WeakRef(build));
    this.recent.set(build.id, build);
    this.recentPieces += build.pieces.length;
    for (const [id, { pieces }] of this.recent) {
      if (this.recentPieces <= KEPT_PIECES) break;
      this.recent.delete(id);
      this.recentPieces -= pieces.length;
    }
  }

  override keep(items: readonly BuildDef[]): void {
    for (const build of items) {
      const { mtimeMs: time, size: bytes } = statSync(this.file(build.id));
      this.entries.set(build.id, { time, bytes, head: headOf(build) });
      this.use(build);
    }
    if (items.length) this.changed();
  }

  override delete(id: string): boolean {
    if (!this.entries.has(id)) return false;
    rmSync(this.file(id), { force: true });
    this.recentPieces -= this.recent.get(id)?.pieces.length ?? 0;
    this.recent.delete(id);
    this.known.delete(id);
    this.entries.delete(id);
    this.changed();
    return true;
  }
}

/** Creates or replaces items in several stores. If one of them cannot be written, nothing changes. */
export function saveAll<K extends DocKind>(items: readonly (readonly [JsonStore<K>, readonly DocTypes[K][]])[]): void {
  writeJson(items.flatMap(([store, list]) => store.files(list)));
  for (const [store, list] of items) store.keep(list);
}

/** A working copy as it survives a restart. Its history does not. */
export interface StoredCopy<K extends DocKind = DocKind> {
  doc: DocTypes[K];
  revision: number;
  lastId: number;
  dirty: boolean;
  /** See SaveOptions.frame. */
  frame?: Vec3;
}
export type StoredWorkbench = { [K in DocKind]?: StoredCopy<K> } & {
  /** How often each saved item has been saved, deleted ones included. */
  revisions?: Record<DocKind, Record<string, number>>;
};

/** `<dataDir>/workbench.json`: the three working copies. */
export class WorkbenchFile {
  private readonly file: string;

  constructor(dataDir: string) {
    this.file = join(dataDir, 'workbench.json');
  }

  load(): StoredWorkbench {
    let content: unknown;
    try {
      content = JSON.parse(readFileSync(this.file, 'utf8'));
    } catch (e) {
      if ((e as NodeJS.ErrnoException).code !== 'ENOENT') log(`Ignoring workbench.json: ${(e as Error).message}`);
      return {};
    }
    const out: Record<string, unknown> = {};
    for (const [key, schema] of Object.entries(workbenchSchemas)) {
      const value = (content as Record<string, unknown> | null)?.[key];
      if (value === undefined) continue;
      const parsed = schema.safeParse(value);
      if (parsed.success) out[key] = parsed.data;
      else log(`Ignoring "${key}" in workbench.json: ${describeIssues(parsed.error)}`);
    }
    return out as StoredWorkbench;
  }

  /** A failure is only logged: the working copies still work until the server ends. */
  save(content: StoredWorkbench): void {
    try {
      writeJson([{ file: this.file, value: content }]);
    } catch (e) {
      log(`Cannot remember the working copies: ${(e as Error).message}`);
    }
  }
}
