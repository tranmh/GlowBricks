/**
 * Compares our bricks with the parts of the LDraw library that they stand for.
 *
 *   LDRAWDIR=~/ldraw node scripts/ldraw-check.mjs
 *
 * For each brick in LDRAW_FILES, each other number of the same part and each one with a pattern or a sticker: the box of the part, without
 * studs above its top, must be that of the brick where src/engine/ldraw/parts.ts puts it, for all four turns. The heights of
 * the part, seen from above and from below, must also be most like those of our brick as it is turned, so that a slope
 * does not have its high side at the front. The same for the shapes that are written for bricks without a part.
 * Ends with code 1 if something is different.
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { register } from 'tsx/esm/api';

register();
const { BUILTIN, BUILTIN_BRICKS, exportLdraw, LDRAW_FILES, ldrawNames, ldrawPart, PART_KINDS, partOfFile, turnSize } = await import('../src/engine/index.ts');

const DIR = process.env.LDRAWDIR?.replace(/^~(?=\/)/, homedir());
if (!DIR || !existsSync(join(DIR, 'parts'))) throw new Error('Set LDRAWDIR to the folder of the LDraw library');

// ---------------------------------------------------------------------------------------------
// Reading parts
// ---------------------------------------------------------------------------------------------

const embedded = new Map();
function source(name) {
  if (embedded.has(name)) return embedded.get(name);
  for (const folder of ['parts', 'p']) {
    const path = join(DIR, folder, name.replaceAll('\\', '/'));
    if (existsSync(path)) return readFileSync(path, 'utf8');
  }
  throw new Error(`${name} is not in the library`);
}

const primitives = new Map();
/** Triangles of a file with everything inside: nine numbers, and whether it belongs to a stud. */
function triangles(name) {
  const file = name.toLowerCase();
  const known = primitives.get(file);
  if (known) return known;
  const out = [];
  let [clockwise, invert] = [false, false];
  /** Counter-clockwise, seen from outside. */
  const add = (p, stud, back) => out.push({ p: back ? [...p.slice(0, 3), ...p.slice(6, 9), ...p.slice(3, 6)] : p, stud });
  for (const line of source(file).split(/\r?\n/)) {
    const words = line.trim().split(/\s+/);
    if (words[0] === '0' && words[1] === 'BFC') {
      if (words.includes('CW')) clockwise = true;
      if (words.includes('CCW')) clockwise = false;
      if (words.includes('INVERTNEXT')) invert = true;
    } else if (words[0] === '1') {
      const [x, y, z, a, b, c, d, e, f, g, h, i] = words.slice(2, 14).map(Number);
      const inner = words.slice(14).join(' ').toLowerCase();
      const isStud = /^(\d+\\)?(stud|stug)/.test(inner);
      for (const t of triangles(inner)) {
        const p = [];
        for (let k = 0; k < 9; k += 3) p.push(a * t.p[k] + b * t.p[k + 1] + c * t.p[k + 2] + x, d * t.p[k] + e * t.p[k + 1] + f * t.p[k + 2] + y, g * t.p[k] + h * t.p[k + 1] + i * t.p[k + 2] + z);
        add(p, isStud || t.stud, invert !== (a * (e * i - f * h) - b * (d * i - f * g) + c * (d * h - e * g) < 0));
      }
      invert = false;
    } else if (words[0] === '3' || words[0] === '4') {
      const p = words.slice(2).map(Number);
      add(p.slice(0, 9), false, clockwise);
      if (words[0] === '4') add([...p.slice(0, 3), ...p.slice(6, 12)], false, clockwise);
    }
  }
  // Keeping whole parts would take a lot of memory; what they have in common is small.
  if (/^(\d+\\)?[^\\]*$/.test(file) && existsSync(join(DIR, 'p', file.replaceAll('\\', '/')))) primitives.set(file, out);
  return out;
}

/** Without the studs on top, which stick out of the box. The top of all parts with studs is at 0. */
const body = (name) => triangles(name).filter((t) => !(t.stud && Math.min(t.p[1], t.p[4], t.p[7]) < -0.01)).map((t) => t.p);

/** Puts the triangles where a line of type 1 says. */
function placed(list, line) {
  const [x, y, z, a, b, c, d, e, f, g, h, i] = line.split(' ').slice(2, 14).map(Number);
  return list.map((t) => [0, 3, 6].flatMap((k) => [a * t[k] + b * t[k + 1] + c * t[k + 2] + x, d * t[k] + e * t[k + 1] + f * t[k + 2] + y, g * t[k] + h * t[k + 1] + i * t[k + 2] + z]));
}

function boxOf(list) {
  const box = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity];
  for (const t of list) for (let k = 0; k < 9; k++) {
    if (t[k] < box[k % 3]) box[k % 3] = t[k];
    if (t[k] > box[3 + (k % 3)]) box[3 + (k % 3)] = t[k];
  }
  return box;
}

const CELL = 5;
/** What one sees in each square of 5 x 5 units from above and from below: lists of heights above the ground. */
function heights(list, w, d) {
  const [nx, nz] = [w / CELL, d / CELL];
  const top = new Float64Array(nx * nz).fill(-20);
  const bottom = new Float64Array(nx * nz).fill(100);
  for (const [ax, ay, az, bx, by, bz, cx, cy, cz] of list) {
    const det = (bx - ax) * (cz - az) - (cx - ax) * (bz - az);
    if (Math.abs(det) < 1e-9) continue;
    const range = (n, ...v) => [Math.max(0, Math.floor(Math.min(...v) / CELL)), Math.min(n - 1, Math.floor(Math.max(...v) / CELL))];
    const [[i0, i1], [j0, j1]] = [range(nx, ax, bx, cx), range(nz, az, bz, cz)];
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) {
      // Not quite the middle, where many edges are.
      const [x, z] = [(i + 0.503) * CELL, (j + 0.504) * CELL];
      const u = ((x - ax) * (cz - az) - (cx - ax) * (z - az)) / det;
      const v = ((bx - ax) * (z - az) - (x - ax) * (bz - az)) / det;
      if (u < -1e-9 || v < -1e-9 || u + v > 1 + 1e-9) continue;
      const height = -(ay + u * (by - ay) + v * (cy - ay));
      const n = i + j * nx;
      if (height > top[n]) top[n] = height;
      if (height < bottom[n]) bottom[n] = height;
    }
  }
  return { top, bottom };
}
const difference = (a, b) => a.top.reduce((sum, v, i) => sum + Math.abs(v - b.top[i]) + Math.abs(a.bottom[i] - b.bottom[i]), 0) / a.top.length;

// ---------------------------------------------------------------------------------------------
// Comparing
// ---------------------------------------------------------------------------------------------

const failures = [];
const fail = (what) => failures.push(what);
/** The library has 0.02 units here and there. Some wings have their tip cut by a unit, and a pattern may lie on its part. */
const slack = (id, patterned) => (patterned || /^wedge-\dx\d-/.test(id) ? 1.01 : 0.1);

/** One brick alone at the origin, as exportLdraw() writes it. */
function written(def, rot) {
  const { text } = exportLdraw({ id: 'x', name: 'x', pieces: [{ id: 'p1', brick: def.id, pos: [0, 0, 0], rot }] }, { brick: () => def, build: () => undefined });
  return text;
}
const placing = (text) => text.split('\n').find((line) => line.startsWith('1 '));

/** The shape that we write for a brick when it has no part: what the brick is like for us. */
function ownShape(def) {
  const file = `own-${def.id}.dat`;
  if (!embedded.has(file)) {
    const other = { ...def, id: `own-${def.id}` };
    const lines = written(other, 0).split('0 FILE ')[2];
    embedded.set(file, lines);
  }
  return body(file);
}

const near = (box, want, by) => box.every((v, i) => Math.abs(v - want[i]) <= by);
const text = (box) => box.map((v) => Math.round(v * 100) / 100).join(' ');

const mirrored = (list, w) => list.map((t) => t.map((v, i) => (i % 3 ? v : w - v)));
let turnsChecked = 0;
let sidesChecked = 0;

/** `line` places the part so that its lowest corner should be at the origin. */
function compare(def, name, list, rots, patterned = false) {
  for (const rot of rots) {
    const [w, d, h] = turnSize(def.size, rot);
    const want = [0, -h * 8, 0, w * 20, 0, d * 20];
    const at = placed(list, placing(written(def, rot)));
    const box = boxOf(at);
    turnsChecked++;
    if (!near(box, want, slack(def.id, patterned))) fail(`${def.id} turned by ${rot}: the box of ${name} is ${text(box)}, not ${text(want)}`);
    if (patterned) continue;
    // Our own shape in all ways that have the same footprint: the one that is most like the part must be the right one.
    const seen = heights(at, w * 20, d * 20);
    const own = ownShape(def);
    const ways = [];
    for (const other of [0, 1, 2, 3]) {
      const [ow, od] = turnSize(def.size, other);
      if (ow !== w || od !== d) continue;
      const line = placing(written({ ...def, id: `own-${def.id}` }, other));
      const there = placed(own, line);
      ways.push({ rot: other, flip: false, seen: heights(there, w * 20, d * 20) }, { rot: other, flip: true, seen: heights(mirrored(there, w * 20), w * 20, d * 20) });
    }
    const right = ways.find((way) => way.rot === rot && !way.flip);
    const own1 = difference(seen, right.seen);
    for (const way of ways) {
      // Ways in which our brick looks the same are as good.
      if (difference(way.seen, right.seen) < 0.5) continue;
      sidesChecked++;
      if (difference(seen, way.seen) <= own1) fail(`${def.id} turned by ${rot}: ${name} is more like the brick turned by ${way.rot}${way.flip ? ' and mirrored' : ''}`);
    }
  }
}

const ALL = [0, 1, 2, 3];
const names = [...ldrawNames()];
const missing = names.filter((n) => !existsSync(join(DIR, 'parts', `${n}.dat`)));
if (missing.length) fail(`Not in the library: ${missing.join(', ')}`);

for (const id of Object.keys(LDRAW_FILES)) {
  const def = BUILTIN.brick(id);
  const { file } = ldrawPart(id);
  compare(def, file, body(file), ALL);
}
let variants = 0;
for (const name of names) {
  const part = partOfFile(`${name}.dat`);
  if (part.file === `${name}.dat` || missing.includes(name)) continue;
  variants++;
  compare(BUILTIN.brick(part.brick), `${name}.dat`, body(`${name}.dat`), [0]);
}
// Patterns and stickers change neither the box nor the way a part lies.
let patterned = 0;
let stickers = 0;
for (const file of readdirSync(join(DIR, 'parts'))) {
  const name = file.slice(0, -4);
  if (!/^\d+[a-z]?(p[0-9a-z]+|d[0-9][0-9a-z]*)\.dat$/.test(file) || names.includes(name)) continue;
  const part = partOfFile(file);
  if (!part) continue;
  if (/^\d+[a-z]?d\d/.test(file)) stickers++;
  else patterned++;
  compare(BUILTIN.brick(part.brick), file, body(file), [0], true);
}

// Bricks without a part: the shape that we write must not stick out of the box.
for (const def of BUILTIN_BRICKS) {
  const box = boxOf(ownShape(def));
  const [w, d, h] = def.size;
  const want = [-w * 10, 0, -d * 10, w * 10, h * 8, d * 10];
  if (want.some((v, i) => (i < 3 ? box[i] < v - 0.01 : box[i] > v + 0.01))) fail(`${def.id}: what is written for it sticks out: ${text(box)}`);
}

// Each kind of part, lying in all ways: it must fill its box, be closed, and have its faces to the outside.
let shapes = 0;
const TIPS = { slope: ['up', 'down'], cylinder: ['up', 'down', 'side'], cone: ['up', 'down', 'side'], dome: ['up', 'down', 'side'], ring: ['up', 'down', 'side'] };
/** Of the box; round shapes have 16 corners, and what is small is solid. */
const VOLUME = { box: 1, wedge: 1 / 2, cylinder: Math.PI / 4, cone: Math.PI / 12, dome: Math.PI / 6, ring: (Math.PI / 4) * 0.75, slope: [0.45, 1.001], arch: [0.3, 1.001] };
for (const kind of PART_KINDS) for (const tip of TIPS[kind] ?? ['up']) for (const turn of ALL) for (const size of [[6, 4, 5], [2, 2, 3], [3, 8, 9]]) {
  shapes++;
  const name = `${kind}-${tip}-${turn}-${size.join('x')}`;
  const def = { id: `own-${name}`, name, size: [4, 4, 10], color: 4, accent: 4, parts: [{ id: 'a', kind, tip, turn, pos: [0, 0, 0], size, color: 'main', studs: false }] };
  const list = ownShape(def);
  const box = boxOf(list);
  const want = [-40, 80 - size[2] * 8, -40, size[0] * 10 - 40, 80, size[1] * 10 - 40];
  if (!near(box, want, 0.01)) fail(`${name}: the box of what is written is ${text(box)}, not ${text(want)}`);
  const sum = [0, 0, 0];
  let volume = 0;
  for (const [ax, ay, az, bx, by, bz, cx, cy, cz] of list) {
    const [px, py, pz, qx, qy, qz] = [bx - ax, by - ay, bz - az, cx - ax, cy - ay, cz - az];
    const n = [py * qz - pz * qy, pz * qx - px * qz, px * qy - py * qx];
    n.forEach((v, i) => (sum[i] += v));
    volume += (ax * n[0] + ay * n[1] + az * n[2]) / 6;
  }
  const part = volume / (size[0] * size[1] * size[2] * 800);
  const [least, most] = [VOLUME[kind]].flat().length > 1 ? VOLUME[kind] : [VOLUME[kind] * 0.9, VOLUME[kind] * 1.01];
  if (sum.some((v) => Math.abs(v) > 1)) fail(`${name}: what is written has a hole or a face that looks inside`);
  if (part < least || part > most) fail(`${name}: what is written fills ${part.toFixed(3)} of its box`);
}

console.log(`${Object.keys(LDRAW_FILES).length} bricks in 4 turns, ${variants} other numbers, ${patterned} patterned parts and ${stickers} with stickers: ${turnsChecked} boxes and ${sidesChecked} other ways to lie compared`);
console.log(`${BUILTIN_BRICKS.length} bricks and ${shapes} single shapes, as they are written without a part, compared with their boxes`);
for (const f of failures.slice(0, 50)) console.error(`  ${f}`);
if (failures.length) {
  console.error(`${failures.length} differences`);
  process.exit(1);
}
console.log('All fit');
