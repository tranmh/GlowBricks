/**
 * Reads a data folder with the engine as it is now, and reports everything in it that is no longer valid. It only reads:
 * neither the folder nor the index in it is changed, also while a server uses it.
 *
 *   node scripts/check-data.mjs                      ./data: all bricks and stories, all builds with builds inside that no
 *                                                    other build uses, and 500 of the others
 *   node scripts/check-data.mjs /path/to/data --sample 2000
 *   node scripts/check-data.mjs --all                all builds
 *   --old <commit>                                   whose rules count as the old ones, by default the last commit before
 *                                                    bricks got the heights of real ones
 *
 * Files are read as the store of the server reads them, and then checked with the library around them, as when something is
 * saved. What was wrong by the old rules already is listed apart. Ends with code 1 if there is anything else.
 */
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, symlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';
import { register } from 'tsx/esm/api';

register();
const ROOT = fileURLToPath(new URL('..', import.meta.url));
const { BUILTIN, checkBuild, headOf, validateBrick, validateStory } = await import('../src/engine/index.ts');
const { readItem } = await import('../src/server/store.ts');

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: { sample: { type: 'string', default: '500' }, all: { type: 'boolean' }, old: { type: 'string', default: 'c865c7a' } },
});
const DATA = resolve(positionals[0] ?? join(ROOT, 'data'));
const sample = Number(values.sample);
if (!Number.isInteger(sample) || sample < 0) throw new Error('--sample needs a number');
statSync(DATA);

const FOLDERS = { brick: 'bricks', build: 'builds', story: 'stories' };
const pathOf = (kind, id) => join(DATA, FOLDERS[kind], `${id}.json`);
function idsOf(kind) {
  try {
    return readdirSync(join(DATA, FOLDERS[kind])).filter((f) => f.endsWith('.json')).sort().map((f) => f.slice(0, -5));
  } catch (e) {
    if (e.code !== 'ENOENT') throw e;
    return [];
  }
}

/** Why a file was refused, by kind and id. */
const refused = new Map();
function read(kind, id) {
  const key = `${kind} ${id}`;
  if (refused.has(key)) return undefined;
  try {
    return readItem(kind, pathOf(kind, id));
  } catch (e) {
    refused.set(key, e.message);
    return undefined;
  }
}

/** So many pieces are kept in memory, as in the store: all builds might not fit. */
const KEPT_PIECES = 400_000;
const recent = new Map();
let recentPieces = 0;
let filesRead = 0;
function buildOf(id) {
  let build = recent.get(id);
  if (build) recent.delete(id);
  else {
    if (!buildIds.has(id)) return undefined;
    build = read('build', id);
    filesRead++;
    if (!build) return undefined;
    heads.set(id, headOf(build));
    recentPieces += build.pieces.length;
  }
  recent.set(id, build);
  for (const [old, { pieces }] of recent) {
    if (recentPieces <= KEPT_PIECES) break;
    recent.delete(old);
    recentPieces -= pieces.length;
  }
  return build;
}

const start = performance.now();
const seconds = () => `${((performance.now() - start) / 1000).toFixed(1)} s`;
const bricks = new Map(idsOf('brick').map((id) => [id, read('brick', id)]));
const stories = new Map(idsOf('story').map((id) => [id, read('story', id)]));
const buildIds = new Set(idsOf('build'));

// The index of the server spares reading all builds only to find out which ones are used. What it says is taken only for
// files that have not changed since.
const heads = new Map();
try {
  const { builds } = JSON.parse(readFileSync(join(DATA, 'builds-index.json'), 'utf8'));
  for (const [id, { time, bytes, head }] of Object.entries(builds)) {
    if (!buildIds.has(id)) continue;
    const { mtimeMs, size } = statSync(pathOf('build', id));
    if (mtimeMs === time && size === bytes) heads.set(id, head);
  }
} catch {
  // Then they are read.
}
const fromIndex = heads.size;
const headFor = (id) => {
  if (!heads.has(id)) buildOf(id);
  return heads.get(id);
};

const lib = {
  brick: (id) => BUILTIN.brick(id) ?? bricks.get(id),
  build: (id) => BUILTIN.build(id) ?? buildOf(id),
  head: (id) => {
    const builtin = BUILTIN.build(id);
    return builtin ? headOf(builtin) : headFor(id);
  },
};

const used = new Set();
for (const id of buildIds) for (const child of headFor(id)?.builds ?? []) used.add(child.id);
const roots = [...buildIds].filter((id) => !used.has(id) && heads.get(id)?.builds.length);
const isRoot = new Set(roots);
const others = [...buildIds].filter((id) => !isRoot.has(id));
// Evenly from all of them, and the same ones each time.
const some = values.all || others.length <= sample ? others : Array.from({ length: sample }, (_, i) => others[Math.floor((i * others.length) / sample)]);
console.log(`${DATA}: ${bricks.size} bricks, ${stories.size} stories, ${buildIds.size} builds (the heads of ${fromIndex} from the index), ${roots.length} of them roots, ${seconds()}`);

/** Problems by kind and id. */
const problems = new Map();
const note = (kind, id, list) => list.length && problems.set(`${kind} ${id}`, list);
for (const [id, def] of bricks) if (def) note('brick', id, validateBrick(def));
for (const [id, def] of stories) if (def) note('story', id, validateStory(def, lib));
let checked = 0;
for (const id of [...some, ...roots]) {
  const def = buildOf(id);
  if (def) note('build', id, checkBuild(def, lib).problems);
  if (++checked % 250 === 0) console.log(`  ${checked} of ${some.length + roots.length} builds, ${seconds()}`);
}
// Also those that were only read because they are inside others.
for (const [key, why] of refused) problems.set(key, [`refused: ${why}`]);

console.log(`Checked: ${bricks.size} bricks, ${stories.size} stories, ${roots.length} roots and ${some.length} other builds; ${filesRead} times a file of a build was read, ${seconds()}`);

// ---------------------------------------------------------------------------------------------
// What the old rules said about the same
// ---------------------------------------------------------------------------------------------

const fresh = [];
const known = [];
if (problems.size) {
  const folder = mkdtempSync(join(tmpdir(), 'glowbricks-old-'));
  try {
    const archive = execFileSync('git', ['archive', values.old, 'src', 'package.json', 'tsconfig.json'], { cwd: ROOT, maxBuffer: 1 << 28 });
    mkdirSync(join(folder, 'old'));
    execFileSync('tar', ['-x', '-C', join(folder, 'old')], { input: archive });
    symlinkSync(join(ROOT, 'node_modules'), join(folder, 'old/node_modules'));
    const from = (file) => import(pathToFileURL(join(folder, 'old/src', file)).href);
    const [old, { itemSchemas, describeIssues }] = [await from('engine/index.ts'), await from('server/schemas.ts')];
    const schemas = itemSchemas(false);
    const readOld = (kind, id) => {
      const parsed = schemas[kind].safeParse(JSON.parse(readFileSync(pathOf(kind, id), 'utf8')));
      if (!parsed.success) throw new Error(describeIssues(parsed.error));
      if (parsed.data.id !== id || old.isBuiltin(kind, id)) throw new Error('its id cannot be used');
      return parsed.data;
    };
    const orNothing = (kind, id) => {
      try {
        return readOld(kind, id);
      } catch {
        return undefined;
      }
    };
    const oldBuilds = new Map();
    const oldLib = {
      brick: (id) => old.BUILTIN.brick(id) ?? (bricks.has(id) ? orNothing('brick', id) : undefined),
      build: (id) => {
        const builtin = old.BUILTIN.build(id);
        if (builtin || !buildIds.has(id)) return builtin;
        if (!oldBuilds.has(id)) oldBuilds.set(id, orNothing('build', id));
        return oldBuilds.get(id);
      },
    };
    for (const [key, list] of problems) {
      const [kind, id] = key.split(' ');
      let before;
      try {
        const def = readOld(kind, id);
        before = kind === 'brick' ? old.validateBrick(def) : kind === 'story' ? old.validateStory(def, oldLib) : old.checkBuild(def, oldLib).problems;
      } catch (e) {
        before = [`refused: ${e.message}`];
      }
      oldBuilds.clear();
      // One that was refused before cannot be worse now.
      const more = before.some((p) => p.startsWith('refused: ')) ? [] : list.filter((p) => !before.includes(p));
      if (more.length) fresh.push(`${key}: ${more.join('; ')}`);
      else known.push(`${key}: ${list.join('; ')}`);
    }
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
}

for (const line of known.slice(0, 20)) console.log(`  as before: ${line.slice(0, 300)}`);
for (const line of fresh.slice(0, 50)) console.error(`  ${line.slice(0, 500)}`);
console.log(`${known.length} with problems that they had before, ${fresh.length} with new ones, ${seconds()}`);
if (fresh.length) process.exit(1);
