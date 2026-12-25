import { randomUUID } from 'node:crypto';
import { mkdirSync, readdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { exportLdraw, LDRAW_LIMITS, UNSAVED, type BuildDef, type LdrawExport } from '../engine/index.js';
import { log } from './config.js';
import { RequestError } from './errors.js';
import type { Workbench } from './state.js';
import { toId } from './store.js';

/** Bytes of an uploaded file: as many as importLdraw() takes. */
export const MAX_UPLOAD_BYTES: number = LDRAW_LIMITS.textLength;
/** Nobody wants to import a file any more that was sent longer ago. */
const KEEP_MS = 60 * 60 * 1000;
/** With a new one the oldest goes. */
const MAX_UPLOADS = 8;
/** What this server calls an upload. No other name is ever looked for in the folder. */
const UPLOAD = /^ldraw-[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;

/** `<dataDir>/ldraw/`: files that were sent to POST /api/ldraw and not imported yet. */
export class Uploads {
  private readonly dir: string;

  constructor(dataDir: string) {
    this.dir = join(dataDir, 'ldraw');
    this.tidy(MAX_UPLOADS);
  }

  /** Returns the name under which read() finds it. */
  add(content: Buffer): string {
    mkdirSync(this.dir, { recursive: true });
    this.tidy(MAX_UPLOADS - 1);
    const name = `ldraw-${randomUUID()}`;
    writeFileSync(`${this.file(name)}.tmp`, content);
    renameSync(`${this.file(name)}.tmp`, this.file(name));
    return name;
  }

  read(name: string): string {
    if (UPLOAD.test(name)) {
      try {
        return readFileSync(this.file(name), 'utf8');
      } catch (e) {
        if ((e as NodeJS.ErrnoException).code !== 'ENOENT') throw e;
      }
    }
    throw new RequestError(`There is no upload "${name.slice(0, 80)}". Send the file to POST /api/ldraw, which answers with its name; it is kept for an hour or until it is imported`);
  }

  remove(name: string): void {
    if (UPLOAD.test(name)) rmSync(this.file(name), { force: true });
  }

  private file(name: string): string {
    return join(this.dir, `${name}.mpd`);
  }

  /** Deletes old ones, and more if there would be more than `max`. */
  private tidy(max: number): void {
    try {
      const files = readdirSync(this.dir)
        .filter((file) => UPLOAD.test(file.replace(/\.mpd(\.tmp)?$/, '')))
        .map((file) => ({ path: join(this.dir, file), time: statSync(join(this.dir, file)).mtimeMs }))
        .sort((a, b) => b.time - a.time);
      files.forEach(({ path, time }, i) => {
        if (i >= max || Date.now() - time > KEEP_MS) rmSync(path, { force: true });
      });
    } catch (e) {
      if ((e as NodeJS.ErrnoException).code !== 'ENOENT') log(`Cannot tidy up the uploaded LDraw files: ${(e as Error).message}`);
    }
  }
}

/**
 * Characters of an export. The whole file is in memory until it is sent, for a moment twice: this many need about 1.2 GB,
 * which is what the largest import needs as well. It is room for more than 2 million different bricks; a build that is used
 * many times is in the file only once.
 */
export const MAX_EXPORT_LENGTH = 200_000_000;

/** What exportBuild() makes a file of. It is not empty, and its id is fit for a file name. */
export function toExport(bench: Workbench, id: string | null): BuildDef {
  const build = bench.get('build', id);
  if (!build.pieces.length) throw new RequestError('There is nothing to export yet: the build has no pieces');
  if (build.id !== UNSAVED) return build;
  // The file needs an id that nothing else has, or it could not contain a saved build of the same name.
  const wanted = toId('build', build.name);
  let free = wanted;
  for (let n = 2; bench.find('build', free); n++) free = `${wanted}-${n}`;
  return { ...build, id: free };
}

/** A saved or built-in build as an LDraw file, or the working copy if the id is null. */
export const exportBuild = (bench: Workbench, id: string | null): LdrawExport =>
  exportLdraw(toExport(bench, id), bench.lib, { maxLength: MAX_EXPORT_LENGTH });

/** A long text in parts, so that it is not in memory twice while it is sent. */
export function* slices(text: string, length = 1 << 20): Generator<Buffer> {
  for (let from = 0; from < text.length; ) {
    let to = Math.min(text.length, from + length);
    // Both halves of a character outside of the basic plane stay together.
    const last = text.charCodeAt(to - 1);
    if (to < text.length && last >= 0xd800 && last < 0xdc00) to++;
    yield Buffer.from(text.slice(from, to));
    from = to;
  }
}
