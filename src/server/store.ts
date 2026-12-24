import { createHash } from 'node:crypto';
import { mkdirSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import type { z } from 'zod';
import { isBuiltin, LIMITS, UNSAVED, type DocKind, type DocTypes, type Vec3 } from '../engine/index.js';
import { log } from './config.js';
import { describeIssues, itemSchemas, workbenchSchemas } from './schemas.js';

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

/** A folder with one JSON file per item, named after its id. */
export class JsonStore<K extends DocKind> {
  private readonly items = new Map<string, DocTypes[K]>();
  private readonly dir: string;

  constructor(
    dataDir: string,
    private readonly kind: K,
  ) {
    this.dir = join(dataDir, kind === 'story' ? 'stories' : `${kind}s`);
    const schema = itemSchemas(false)[kind] as unknown as z.ZodType<DocTypes[K]>;
    let files: string[] = [];
    try {
      files = readdirSync(this.dir).filter((f) => f.endsWith('.json')).sort();
    } catch (e) {
      if ((e as NodeJS.ErrnoException).code !== 'ENOENT') throw e;
    }
    for (const file of files) {
      try {
        const parsed = schema.safeParse(JSON.parse(readFileSync(join(this.dir, file), 'utf8')));
        if (!parsed.success) throw new Error(describeIssues(parsed.error));
        this.assertUsableId(parsed.data.id);
        if (`${parsed.data.id}.json` !== file) throw new Error(`its id "${parsed.data.id}" does not match the file name`);
        this.items.set(parsed.data.id, parsed.data);
      } catch (e) {
        log(`Ignoring saved ${kind} ${file}: ${(e as Error).message}`);
      }
    }
  }

  /** In the order of their names. */
  list(): DocTypes[K][] {
    return [...this.items.values()].sort((a, b) => a.name.localeCompare(b.name) || (a.id < b.id ? -1 : 1));
  }

  get(id: string): DocTypes[K] | undefined {
    return this.items.get(id);
  }

  /** Creates the item or replaces the one with the same id. */
  save(item: DocTypes[K]): void {
    saveAll([[this, [item]]]);
  }

  /** For saveAll(). */
  files(items: readonly DocTypes[K][]): { file: string; value: unknown }[] {
    return items.map((value) => {
      this.assertUsableId(value.id);
      return { file: this.file(value.id), value };
    });
  }

  /** For saveAll(). */
  keep(items: readonly DocTypes[K][]): void {
    for (const item of items) this.items.set(item.id, item);
  }

  /** Returns false if there is no such item. */
  delete(id: string): boolean {
    if (!this.items.has(id)) return false;
    rmSync(this.file(id), { force: true });
    return this.items.delete(id);
  }

  private file(id: string): string {
    return join(this.dir, `${id}.json`);
  }

  private assertUsableId(id: string): void {
    if (!isSafeId(id)) {
      throw new Error(`Invalid ${this.kind} id "${id.slice(0, 80)}": use lower-case letters, digits and hyphens`);
    }
    if (isReserved(this.kind, id)) throw new Error(`"${id}" is a built-in ${this.kind} and cannot be replaced`);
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
