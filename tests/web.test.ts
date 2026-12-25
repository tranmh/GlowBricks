import { PerspectiveCamera, Vector3 } from 'three';
import { describe, expect, it, vi } from 'vitest';
import {
  actorPoint,
  analyseBuild,
  applyBuildOps,
  BASIC_BRICKS,
  BUILTIN,
  BUILTIN_BRICKS,
  buildBox,
  cameraEye,
  compileBrick,
  docDigest,
  Grid,
  LAYER_HEIGHT,
  partShape,
  PART_KINDS,
  playbackSteps,
  resolveBuild,
  toScene,
  UNSAVED,
  type ActorPose,
  type BrickDef,
  type BuildDef,
  type BuildInfo,
  type BuildOp,
  type ClientMessage,
  type Part,
  type PlayerState,
  type ServerMessage,
  type Turn,
  type Vec3,
} from '../src/engine/index.js';
import { Client } from '../src/web/client.js';
import { withLook } from '../src/web/tabs/build-look.js';
import { brickMesh, STUD_HEIGHT, type MeshData } from '../src/web/geometry.js';
import { actorMatrix, alongAxis, flight, handleSpots, landing, onPlane, partGrid, placedOf, problemsOf, type Ray } from '../src/web/placing.js';

// ---------------------------------------------------------------------------------------------
// Geometry
// ---------------------------------------------------------------------------------------------

type Triangle = [Vec3, Vec3, Vec3];

/** The triangles in lattice steps from the lowest corner of the brick: x right, y back, z up. */
function latticeTriangles({ position, index }: MeshData, [w, d]: Vec3): Triangle[] {
  const at = (i: number): Vec3 => [(position[i * 3] + w / 2) * 2, (d / 2 - position[i * 3 + 2]) * 2, position[i * 3 + 1] / LAYER_HEIGHT];
  return Array.from({ length: index.length / 3 }, (_, t) => [at(index[t * 3]), at(index[t * 3 + 1]), at(index[t * 3 + 2])]);
}

/** Heights at which a vertical line meets the surface. */
function heights(triangles: Triangle[], x: number, y: number): number[] {
  const out: number[] = [];
  for (const [a, b, c] of triangles) {
    const area = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]);
    if (Math.abs(area) < 1e-9) continue;
    const u = ((b[0] - x) * (c[1] - y) - (c[0] - x) * (b[1] - y)) / area;
    const v = ((c[0] - x) * (a[1] - y) - (a[0] - x) * (c[1] - y)) / area;
    const t = 1 - u - v;
    if (u >= 0 && v >= 0 && t >= 0) out.push(u * a[2] + v * b[2] + t * c[2]);
  }
  return out.sort((p, q) => p - q);
}

const cross = (a: Vec3, b: Vec3): Vec3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const minus = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a: Vec3, b: Vec3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

const single = (part: Partial<Part> & Pick<Part, 'kind' | 'size'>, more: Partial<BrickDef> = {}): BrickDef => ({
  id: 'x', name: 'x', color: '#ff0000', accent: '#ffffff',
  size: [Math.ceil(part.size[0] / 2), Math.ceil(part.size[1] / 2), part.size[2]],
  parts: [{ id: 'p1', pos: [0, 0, 0], color: 'main', ...part }], ...more,
});

const ROUND = ['cylinder', 'cone', 'dome', 'ring'];
/** Each kind with every turn and tip, in a box whose sides all differ. */
const VARIANTS: BrickDef[] = PART_KINDS.flatMap((kind) =>
  ([0, 1, 2, 3] as Turn[]).flatMap((turn) =>
    (ROUND.includes(kind) ? (['up', 'down', 'side'] as const) : kind === 'slope' ? (['up', 'down'] as const) : [undefined]).map((tip) =>
      single({ kind, turn, ...(tip ? { tip } : {}), size: turn % 2 ? [4, 8, 6] : [8, 4, 6] }),
    ),
  ),
);

describe('geometry', () => {
  const name = ({ parts: [{ kind, turn, tip }] }: BrickDef) => `${kind} turn ${turn} ${tip ?? ''}`;

  it.each(VARIANTS.map((v) => [name(v), v] as const))('%s is a closed surface that faces outwards and stays in its box', (_, def) => {
    const mesh = brickMesh(def, 'none');
    const triangles = latticeTriangles(mesh, def.size);
    const [part] = def.parts;
    for (const triangle of triangles) {
      for (const p of triangle) p.forEach((v, a) => expect(v).toSatisfy((n: number) => n > -1e-4 && n < part.size[a] + 1e-4));
    }
    // The area vectors of a closed surface cancel out; the volume is positive if it faces outwards.
    const sum: Vec3 = [0, 0, 0];
    let volume = 0;
    for (const [a, b, c] of triangles) {
      const n = cross(minus(b, a), minus(c, a));
      n.forEach((v, i) => (sum[i] += v));
      volume += dot(a, n) / 6;
    }
    expect(Math.hypot(...sum)).toBeLessThan(1e-3);
    const box = part.size[0] * part.size[1] * part.size[2];
    const [least, most] = {
      box: [0.96, 1], arch: [0.6, 0.72], wedge: [0.46, 0.5], slope: [0.6, 0.85], cylinder: [0.74, 0.79], ring: [0.45, 0.68], cone: [0.2, 0.42], dome: [0.45, 0.56],
    }[part.kind];
    expect(volume / box).toBeGreaterThan(least);
    expect(volume / box).toBeLessThan(most);
    // The normals used for shading point to the same side as the triangles.
    for (let t = 0; t < mesh.index.length; t += 3) {
      const [a, b, c] = [0, 1, 2].map((k) => mesh.index[t + k] * 3);
      const at = (i: number): Vec3 => [mesh.position[i], mesh.position[i + 1], mesh.position[i + 2]];
      const n = cross(minus(at(b), at(a)), minus(at(c), at(a)));
      if (Math.hypot(...n) < 1e-7) continue;
      const mean: Vec3 = [0, 1, 2].map((k) => mesh.normal[a + k] + mesh.normal[b + k] + mesh.normal[c + k]) as Vec3;
      expect(dot(n, mean)).toBeGreaterThan(0);
    }
  });

  it.each(VARIANTS.map((v) => [name(v), v] as const))('%s fills what the engine says', (_, def) => {
    const [part] = def.parts;
    const shape = partShape(part);
    const triangles = latticeTriangles(brickMesh(def, 'none'), def.size);
    const [w, d, h] = part.size;
    for (let j = 0; j < d; j++) {
      for (let i = 0; i < w; i++) {
        // Not exactly the middle, which may lie on an edge between two triangles.
        const [x, y] = [i + 0.493, j + 0.487];
        // A round part counts as its whole box; it is compared where it is.
        if (ROUND.includes(part.kind)) {
          if (part.tip === 'side') continue;
          const r = Math.hypot((x - w / 2) / (w / 2), (y - d / 2) / (d / 2));
          if (r > 0.9 || (part.kind === 'ring' && r < 0.5)) continue;
        }
        const solid = Array.from({ length: h }, (_, k) => shape.solid(i, j, k));
        const found = heights(triangles, x, y);
        if (!solid.includes(true)) {
          expect(found).toEqual([]);
          continue;
        }
        expect(found.length % 2).toBe(0);
        expect(found.length).toBeGreaterThan(0);
        if (shape.topFlat(i, j)) expect(found.at(-1)).toBeCloseTo(solid.lastIndexOf(true) + 1, 3);
        else expect(found.at(-1)!).toBeLessThan(h - 1e-3);
        if (shape.bottomFlat(i, j)) expect(found[0]).toBeCloseTo(solid.indexOf(true), 3);
        else expect(found[0]).toBeGreaterThan(1e-3);
      }
    }
  });

  it('puts a stud with a ring exactly where the engine says, and none in the stud-less variant', () => {
    for (const def of [...BUILTIN_BRICKS, ...VARIANTS]) {
      const { studs } = compileBrick(def);
      const { position, light } = brickMesh(def, 'full');
      const rings = new Map<string, number>();
      for (let i = 0; i < light.length / 2; i++) {
        if (!light[i * 2 + 1]) continue;
        const [x, y, z] = [position[i * 3] + def.size[0] / 2, def.size[1] / 2 - position[i * 3 + 2], position[i * 3 + 1]];
        const key = `${Math.floor(x)},${Math.floor(y)},${Math.round((z - STUD_HEIGHT) / LAYER_HEIGHT) - 1}`;
        rings.set(key, (rings.get(key) ?? 0) + 1);
      }
      expect([...rings.keys()].sort()).toEqual(studs.map(String).sort());
      expect(new Set(rings.values()).size).toBeLessThanOrEqual(1);
      expect(brickMesh(def, 'none').light.some((v, i) => i % 2 === 1 && v > 0)).toBe(false);
      if (studs.length) expect(brickMesh(def, 'low').index.length).toBeLessThan(brickMesh(def, 'full').index.length);
    }
  });

  it('has the proportions of real bricks', () => {
    const top = (id: string) => Math.max(...brickMesh(BUILTIN.brick(id)!, 'none').position.filter((_, i) => i % 3 === 1));
    expect(top('brick-2x4')).toBeCloseTo(1.2, 5);
    expect(top('plate-2x4')).toBeCloseTo(0.4, 5);
    // A wheel that lies on its side is round: all of the tyre is as far from the axle.
    const tyre = { ...BUILTIN.brick('wheel-big')!, parts: BUILTIN.brick('wheel-big')!.parts.slice(0, 1) };
    const { position } = brickMesh(tyre, 'none');
    let far = 0;
    let low = Infinity;
    for (let i = 0; i < position.length; i += 3) {
      far = Math.max(far, Math.hypot(position[i + 1] - 2, position[i + 2]));
      low = Math.min(low, position[i + 1]);
    }
    expect(far).toBeCloseTo(2, 5);
    // The outline has a limited number of corners.
    expect(low).toBeGreaterThan(-1e-6);
    expect(low).toBeLessThan(0.01);
  });

  it('keeps slot, fixed colour and glow of each part, also on its studs', () => {
    const def = single({ kind: 'box', size: [2, 2, 1] }, {
      size: [2, 1, 1],
      parts: [
        { id: 'a', kind: 'box', pos: [0, 0, 0], size: [2, 2, 1], color: 'accent', glow: 0.5 },
        { id: 'b', kind: 'box', pos: [2, 0, 0], size: [2, 2, 1], color: '#ff0000' },
      ],
    });
    const { position, part, light } = brickMesh(def);
    for (let i = 0; i < part.length / 4; i++) {
      // Points on the seam belong to either.
      if (Math.abs(position[i * 3]) < 1e-6) continue;
      const left = position[i * 3] < 0;
      expect(part[i * 4 + 3]).toBe(left ? 1 : 2);
      expect(light[i * 2]).toBe(left ? 0.5 : 0);
      if (!left) expect([...part.slice(i * 4, i * 4 + 3)]).toEqual([1, 0, 0]);
    }
  });

  it('is small enough for thousands of pieces', () => {
    // The large dome has the most, because it is curved in both directions.
    for (const def of BASIC_BRICKS) expect(brickMesh(def, 'none').index.length / 3).toBeLessThan(900);
    expect(brickMesh(BUILTIN.brick('brick-2x4')!, 'none').index.length / 3).toBe(60);
    expect(brickMesh(BUILTIN.brick('brick-2x4')!, 'low').index.length / 3).toBe(60 + 8 * 16);
  });
});

// ---------------------------------------------------------------------------------------------
// Placing
// ---------------------------------------------------------------------------------------------

const build = (pieces: BuildDef['pieces'], more: Partial<BuildDef> = {}): BuildDef => ({ id: 'b', name: 'B', pieces, ...more });
const gridOf = (def: BuildDef) => new Grid(placedOf(resolveBuild(def, BUILTIN).pieces, BUILTIN));
const down = (x: number, y: number): Ray => ({ origin: [x, y, 100], dir: [0, 0, -1] });

describe('placing', () => {
  const base = gridOf(build([{ id: 'a', brick: 'block-2x4', pos: [0, 0, 0] }]));

  it('drops a brick on the ground, on top of another one, or beside it', () => {
    const plate = [{ id: 'new', brick: 'plate-2x2', pos: [0, 0, 0] as Vec3 }];
    expect(landing(base, plate, BUILTIN, down(10, 10))).toMatchObject({ pos: [9, 9, 0], fits: true, held: true });
    expect(landing(base, plate, BUILTIN, down(1, 2))).toMatchObject({ pos: [0, 1, 2], fits: true, held: true, pieces: [{ id: 'new', pos: [0, 1, 2] }] });
    // At the front face, looking to the back: it stands in front of the block.
    const front: Ray = { origin: [1, -20, 1.5], dir: [0, 1, 0] };
    expect(landing(base, plate, BUILTIN, front)).toMatchObject({ pos: [0, -2, 0], fits: true, held: true });
    expect(landing(base, plate, BUILTIN, { origin: [0, 0, 5], dir: [0, 0, 1] })).toBeNull();
  });

  it('goes up until it fits, and says when it does not on a fixed layer', () => {
    const wide = [{ id: 'new', brick: 'plate-4x4', pos: [0, 0, 0] as Vec3 }];
    // The cell that is pointed at is free, but the brick is wider than that.
    expect(landing(base, wide, BUILTIN, down(3.5, 2))).toMatchObject({ pos: [2, 0, 0], fits: true });
    expect(landing(base, wide, BUILTIN, down(2.4, 2))).toMatchObject({ pos: [0, 0, 2], fits: true, held: true });
    expect(landing(base, wide, BUILTIN, down(2.4, 2), { z: 1 })).toMatchObject({ pos: [0, 0, 1], fits: false });
    expect(landing(base, wide, BUILTIN, down(20, 2), { z: 5 })).toMatchObject({ fits: true, held: false });
  });

  it('moves a group as a whole, held where it was grabbed', () => {
    const group = [
      { id: 'a', brick: 'block-1x1', pos: [4, 4, 0] as Vec3 },
      { id: 'b', brick: 'block-1x1', pos: [6, 4, 2] as Vec3 },
    ];
    const spot = landing(new Grid(), group, BUILTIN, down(20.5, 10.5), { grab: [2, 0, 0] })!;
    expect(spot).toMatchObject({ by: [14, 6, 0], pos: [18, 10, 0], size: [3, 1, 4] });
    expect(spot.pieces.map((p) => p.pos)).toEqual([[18, 10, 0], [20, 10, 2]]);
  });

  it('finds points on planes and along axes', () => {
    const ray: Ray = { origin: [0, 0, 10], dir: [1, 2, -5] };
    expect(onPlane(ray, 0)).toEqual([2, 4, 0]);
    expect(onPlane(ray, 20)).toBeNull();
    // A ray that passes exactly through a point of the line.
    expect(alongAxis({ origin: [3, -10, 4], dir: [0, 1, 0] }, [0, 0, 4], 0)).toBeCloseTo(3);
    expect(alongAxis({ origin: [1, -10, 7], dir: [0, 1, 0] }, [1, 0, 0], 2)).toBeCloseTo(7);
    // Slanted: where the ray is above x = 6 at the height of the line.
    expect(alongAxis({ origin: [0, 0, 6], dir: [6, 0, -6] }, [0, 0, 0], 0)).toBeCloseTo(6);
  });

  it('draws actors where the engine says that they are', () => {
    const size: Vec3 = [4, 6, 10];
    const pose: ActorPose = { id: 'a', size, at: [3, -2, 5], turn: 37, tilt: 11, scale: 1.7, hidden: false };
    const origin: Vec3 = [2, -1, 3];
    const matrix = actorMatrix(pose, origin);
    for (const p of [[0, 0, 0], [4, 0, 0], [0, 6, 0], [1, 2, 10]] as Vec3[]) {
      const [x, y, z] = toScene([p[0] + origin[0], p[1] + origin[1], p[2] + origin[2]]);
      const drawn = new Vector3(x, y, z).applyMatrix4(matrix);
      toScene(actorPoint(pose, p)).forEach((v, a) => expect(drawn.getComponent(a)).toBeCloseTo(v, 5));
    }
  });

  it('finds the part under the pointer', () => {
    const arch = BUILTIN.brick('arch-3x1')!;
    const grid = partGrid(arch);
    const { size } = arch.parts[0];
    expect(grid.at(0, 0, 0)).toBe(arch.parts[0].id);
    expect(grid.at(Math.floor(size[0] / 2), 0, 0)).toBeUndefined();
    expect(grid.at(Math.floor(size[0] / 2), 0, size[2] - 1)).toBe(arch.parts[0].id);
  });

  it('names the pieces that nothing holds or that are in the way of each other', () => {
    const child = build([{ id: 'x', brick: 'block-1x1', pos: [0, 0, 0] }, { id: 'y', brick: 'block-1x1', pos: [3, 0, 4] }], { id: 'child' });
    const lib = { brick: BUILTIN.brick, build: (id: string) => (id === 'child' ? child : undefined) };
    const def = build([
      { id: 'a', brick: 'block-1x1', pos: [0, 0, 0] }, { id: 'c', build: 'child', pos: [0, 0, 0] },
      { id: 'f', brick: 'block-1x1', pos: [9, 0, 7] }, { id: 'g', brick: 'block-1x1', pos: [9, 0, 9] }, { id: 'ok', brick: 'block-1x1', pos: [12, 0, 0] },
    ]);
    const { loose, overlapping, warnings } = problemsOf(analyseBuild(def, lib));
    expect([loose, overlapping]).toEqual([['c', 'f', 'g'], ['a', 'c']]);
    expect(warnings).toEqual([expect.stringMatching(/^Pieces overlap/), expect.stringMatching(/loose/)]);
    expect(problemsOf(analyseBuild(build([]), lib))).toEqual({ loose: [], overlapping: [], warnings: [] });
  });

  it('lets the pieces of a step fly in one by one, and a child build as one', () => {
    const child: BuildDef = build([{ id: 'x', brick: 'block-1x1', pos: [0, 0, 0] }, { id: 'y', brick: 'block-1x1', pos: [0, 0, 2] }], { id: 'child' });
    const lib = { brick: BUILTIN.brick, build: (id: string) => (id === 'child' ? child : undefined) };
    const def = build(
      [{ id: 'a', brick: 'plate-4x4', pos: [0, 0, 0] }, { id: 'b', build: 'child', pos: [0, 0, 1] }, { id: 'c', build: 'child', pos: [2, 0, 1] }],
      { steps: [{ pieces: ['a'] }, { pieces: ['b', 'c'] }] },
    );
    const { pieces } = resolveBuild(def, lib);
    const frames = playbackSteps(def, lib);
    const { seconds, at } = flight(pieces, frames.at(-1)!);
    const lift = new Float32Array(pieces.length);
    const by = (path: string) => lift[pieces.findIndex((p) => p.path === path)];
    at(0, lift);
    expect(by('a')).toBe(0);
    expect(by('b/x')).toBeGreaterThan(5);
    expect(by('b/y')).toBe(by('b/x'));
    expect(by('c/x')).toBe(-1);
    at(seconds, lift);
    expect([...lift]).toEqual(pieces.map(() => 0));
    // In the first step, the rest is not there.
    flight(pieces, frames[0]).at(Infinity, lift);
    expect(pieces.filter((_, i) => lift[i] >= 0).map((p) => p.path)).toEqual(frames[0].shown);
  });
});

// ---------------------------------------------------------------------------------------------
// Client
// ---------------------------------------------------------------------------------------------

const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

/** A server for the build only. Messages wait in `inbox` until handle() is called. */
class FakeServer {
  readonly client: Client;
  readonly notices: string[] = [];
  readonly docs: BuildDef[] = [];
  time = 0;
  inbox: ClientMessage[] = [];
  saved = new Map<string, BuildDef>();
  item: BuildDef = { id: UNSAVED, name: 'New', pieces: [] };
  revision = 1;
  lastId = 0;

  constructor() {
    this.client = new Client(() => this.time);
    this.client.on('notice', (text) => this.notices.push(text));
    this.client.on('doc', () => this.docs.push(this.client.doc('build').item));
    this.connect();
  }

  connect(): void {
    this.client.connected({ send: (m) => this.inbox.push(JSON.parse(JSON.stringify(m))) > 0 });
    this.library();
    this.full();
    this.docs.length = 0;
  }

  get lib() {
    return { brick: BUILTIN.brick, build: (id: string) => this.saved.get(id) };
  }

  send(message: ServerMessage): void {
    this.client.receive(JSON.parse(JSON.stringify(message)));
  }

  private readonly flags = { by: 'page', dirty: true, canUndo: true, canRedo: false, undoLabel: null } as const;
  full(): void {
    this.send({ type: 'doc', kind: 'build', revision: this.revision, prev: this.revision - 1, ...this.flags, doc: this.item, lastId: this.lastId });
  }

  library(revisions: Record<string, number> = {}): void {
    const builds = [...this.saved.values()].map((b): BuildInfo => ({
      id: b.id, name: b.name, builtin: false, size: buildBox(b, this.lib).size, pieces: b.pieces.length, children: [], parents: [], revision: revisions[b.id] ?? 1,
    }));
    this.send({ type: 'library', bricks: [], builds, stories: [] });
  }

  /** Changes the build like the server does, and tells the page. Throws what the engine throws. */
  edit(ops: BuildOp[], by: 'page' | 'mcp' = 'mcp'): string[] {
    const result = applyBuildOps(this.item, ops, this.lib, { lastId: this.lastId });
    const { lastId } = this;
    this.item = result.item;
    this.lastId = result.lastId;
    const prev = this.revision++;
    this.send({
      type: 'doc', kind: 'build', revision: this.revision, prev, ...this.flags, by, ops: result.ops, lastId, digest: docDigest(result.item),
    });
    return result.created;
  }

  /** Answers the oldest message. */
  handle(): void {
    const message = this.inbox.shift()!;
    if (message.type !== 'cmd') return;
    const { id, name, args } = message;
    try {
      let data: unknown;
      if (name === 'edit_build') data = { created: this.edit(args.ops, 'page'), revision: this.revision, warnings: [] };
      else if (name === 'get_build') data = args.id === undefined ? { build: this.item, revision: this.revision, lastId: this.lastId } : { build: this.saved.get(args.id) };
      else throw new Error('unexpected');
      this.send({ type: 'result', id, ok: true, text: '', data });
    } catch (e) {
      this.send({ type: 'result', id, ok: false, error: (e as Error).message });
    }
  }

  get shown(): BuildDef {
    return this.client.doc('build').item;
  }
}

const add = (x: number, more: object = {}): BuildOp => ({ op: 'add', brick: 'block-1x1', at: [x, 0, 0], ...more });

describe('client', () => {
  it('shows an edit at once, and once only when the server confirms it', async () => {
    const s = new FakeServer();
    const done = s.client.edit('build', [add(0)]);
    expect(s.shown.pieces.map((p) => p.id)).toEqual(['p1']);
    const predicted = s.shown;
    s.handle();
    // Before the result has been looked at: not doubled, and the very same object.
    expect(s.shown).toBe(predicted);
    await expect(done).resolves.toMatchObject({ created: ['p1'], revision: 2 });
    expect(s.client.doc('build')).toMatchObject({ item: s.item, revision: 2, canUndo: true });
    expect(s.docs.every((d) => d.pieces.length === 1)).toBe(true);
    expect(s.inbox).toEqual([]);
  });

  it('shows several edits in a row without going back in between', async () => {
    const s = new FakeServer();
    const all = [0, 2, 4].map((x) => s.client.edit('build', [add(x)]));
    expect(s.shown.pieces).toHaveLength(3);
    s.docs.length = 0;
    for (let i = 0; i < 3; i++) {
      s.handle();
      expect(s.shown.pieces).toHaveLength(3);
      await flush();
    }
    await Promise.all(all);
    expect(s.docs.every((d) => d.pieces.length === 3)).toBe(true);
    expect(s.shown).toEqual(s.item);
  });

  it('takes back an edit that the server refuses, and says why', async () => {
    const s = new FakeServer();
    s.edit([add(0)]);
    // The server has something at x = 5 that the page does not know of yet.
    s.item = { ...s.item, pieces: [...s.item.pieces, { id: 'p9', brick: 'block-1x1', pos: [5, 0, 0] }] };
    const done = s.client.edit('build', [{ op: 'move', pieces: ['p1'], by: [5, 0, 0] }]);
    expect(s.shown.pieces[0].pos).toEqual([5, 0, 0]);
    s.handle();
    await expect(done).resolves.toBeNull();
    expect(s.shown.pieces[0].pos).toEqual([0, 0, 0]);
    expect(s.notices).toHaveLength(1);
  });

  it('puts its prediction on top of a change by somebody else', async () => {
    const s = new FakeServer();
    const done = s.client.edit('build', [add(0)]);
    s.edit([add(5)]);
    expect(s.shown.pieces.map((p) => p.pos[0])).toEqual([5, 0]);
    s.handle();
    expect(s.shown.pieces.map((p) => p.pos[0])).toEqual([5, 0]);
    await expect(done).resolves.toMatchObject({ created: ['p2'] });
    expect(s.shown).toEqual(s.item);
    expect(s.inbox).toEqual([]);
  });

  it('gives out the same ids as the server after something was removed', async () => {
    const s = new FakeServer();
    s.edit([add(0), add(2)]);
    s.edit([{ op: 'remove', pieces: ['p2'] }]);
    const done = s.client.edit('build', [add(4)]);
    expect(s.shown.pieces.map((p) => p.id)).toEqual(['p1', 'p3']);
    s.handle();
    await done;
    expect(s.shown).toEqual(s.item);
    expect(s.inbox).toEqual([]);
  });

  it('gives out the right ids after a full copy, too', async () => {
    const s = new FakeServer();
    s.edit([add(0), add(2), add(4)]);
    s.edit([{ op: 'remove', pieces: ['p3'] }]);
    const later = new FakeServer();
    Object.assign(later, { item: s.item, lastId: s.lastId, revision: s.revision });
    later.connect();
    void later.client.edit('build', [add(6)]);
    expect(later.shown.pieces.map((p) => p.id)).toEqual(['p1', 'p2', 'p4']);
    later.handle();
    expect(later.docs.every((d) => !d.pieces.some((p) => p.id === 'p3' || p.id === 'p5'))).toBe(true);

    // The same if the page had to ask for it.
    const lost = new FakeServer();
    Object.assign(lost, { item: s.item, lastId: s.lastId, revision: s.revision + 1 });
    lost.edit([{ op: 'paint', pieces: 'all', color: 'red' }]);
    lost.handle();
    await flush();
    void lost.client.edit('build', [add(6)]);
    expect(lost.shown.pieces.map((p) => p.id)).toEqual(['p1', 'p2', 'p4']);
  });

  it('takes its prediction back also if a build had to be fetched for it', async () => {
    const s = new FakeServer();
    s.saved.set('custom-kid', build([{ id: 'p1', brick: 'block-1x1', pos: [0, 0, 0] }], { id: 'custom-kid' }));
    s.library();
    const done = s.client.edit('build', [{ op: 'add', build: 'custom-kid', at: [0, 0, 0] }]);
    expect(s.inbox).toMatchObject([{ name: 'get_build', args: { id: 'custom-kid' } }, { name: 'edit_build' }]);
    expect(new Set(s.inbox.map((m) => (m as { id: number }).id)).size).toBe(2);
    while (s.inbox.length) {
      s.handle();
      await flush();
    }
    await done;
    expect(s.shown).toEqual(s.item);
    s.edit([{ op: 'remove', pieces: 'all' }]);
    expect(s.shown.pieces).toEqual([]);
    expect(s.notices).toEqual([]);
  });

  it('hands over the pictures of a result', async () => {
    const s = new FakeServer();
    const answer = s.client.cmd('get_snapshot', {});
    const images = [{ mimeType: 'image/png' as const, data: 'AAAA' }];
    s.send({ type: 'result', id: (s.inbox[0] as { id: number }).id, ok: true, text: 'T', data: { text: 'T' }, images });
    await expect(answer).resolves.toEqual({ text: 'T', data: { text: 'T' }, images });
  });

  it('asks for the full copy if it has missed a change', async () => {
    const s = new FakeServer();
    s.item = applyBuildOps(s.item, [add(7)], s.lib).item;
    s.lastId = 1;
    s.revision++;
    s.edit([add(0)]);
    expect(s.inbox).toMatchObject([{ name: 'get_build', args: {} }]);
    // Whatever comes before the answer is part of it.
    s.edit([add(2)]);
    s.handle();
    await flush();
    expect(s.shown).toEqual(s.item);
    s.edit([add(4)]);
    expect(s.shown).toEqual(s.item);
    expect(s.inbox).toEqual([]);
  });

  it('asks for the full copy if a build inside is out of date, so that the result differs', async () => {
    const s = new FakeServer();
    const child = (brick: string) => build([{ id: 'p1', brick, pos: [0, 0, 0] }], { id: 'custom-c', name: 'C' });
    s.saved.set('custom-c', child('block-2x2'));
    s.library();
    const loading = s.client.load('build', 'custom-c');
    s.handle();
    await expect(loading).resolves.toEqual(child('block-2x2'));
    s.edit([{ op: 'add', build: 'custom-c', at: [0, 0, 0] }]);
    expect(s.shown).toEqual(s.item);
    // Saved again as something longer; the page has not heard of it when the next change comes.
    s.saved.set('custom-c', child('block-2x4'));
    s.edit([{ op: 'turn', pieces: 'all', quarter: 1 }]);
    expect(s.inbox).toMatchObject([{ name: 'get_build' }]);
    s.handle();
    await flush();
    expect(s.shown).toEqual(s.item);
    expect(s.shown.pieces[0].pos).toEqual([-1, 1, 0]);
  });

  it('asks for the full copy if the ops cannot be applied', async () => {
    const s = new FakeServer();
    s.saved.set('custom-new', build([{ id: 'p1', brick: 'block-1x1', pos: [0, 0, 0] }], { id: 'custom-new' }));
    s.edit([{ op: 'add', build: 'custom-new', at: [0, 0, 0] }]);
    s.handle();
    await flush();
    expect(s.shown).toEqual(s.item);
  });

  it('fetches saved builds when they are needed, once, and again after they were saved', async () => {
    const s = new FakeServer();
    s.saved.set('custom-a', build([{ id: 'p1', brick: 'block-1x1', pos: [0, 0, 0] }], { id: 'custom-a', name: 'A' }));
    s.library();
    let changes = 0;
    s.client.on('library', () => changes++);
    expect(s.client.lib.build('custom-a')).toBeUndefined();
    expect(s.client.lib.build('custom-a')).toBeUndefined();
    expect(s.client.lib.build('no-such-build')).toBeUndefined();
    expect(s.inbox).toHaveLength(1);
    s.handle();
    await flush();
    expect(changes).toBe(1);
    const first = s.client.lib.build('custom-a');
    expect(first?.name).toBe('A');
    s.library({ 'custom-a': 1 });
    expect(s.inbox).toEqual([]);
    s.saved.set('custom-a', { ...first!, name: 'B' });
    s.library({ 'custom-a': 2 });
    // The old one stays until the new one is here.
    expect(s.client.lib.build('custom-a')).toBe(first);
    s.handle();
    await flush();
    expect(s.client.lib.build('custom-a')?.name).toBe('B');
    s.saved.clear();
    s.library();
    expect(s.client.lib.build('custom-a')).toBeUndefined();
  });

  it('keeps the object of a saved brick as long as it does not change', () => {
    const s = new FakeServer();
    const def = { ...BUILTIN.brick('block-1x1')!, id: 'custom-b' };
    const info = { id: 'custom-b', name: 'B', group: 'saved' as const, size: def.size, studs: 1, revision: 1 };
    s.send({ type: 'library', bricks: [{ ...info, def }], builds: [], stories: [] });
    const first = s.client.lib.brick('custom-b');
    s.send({ type: 'library', bricks: [{ ...info, def }], builds: [], stories: [] });
    expect(s.client.lib.brick('custom-b')).toBe(first);
    s.send({ type: 'library', bricks: [{ ...info, def: { ...def, color: '#00ff00' } }], builds: [], stories: [] });
    expect(s.client.lib.brick('custom-b')?.color).toBe('#00ff00');
    s.library();
    expect(s.client.lib.brick('custom-b')).toBeUndefined();
  });

  it('counts the time in a scene from when the message came', () => {
    const s = new FakeServer();
    const state: PlayerState = { ...s.client.player, revision: 3, mode: 'story', playing: true, positionMs: 1500 };
    s.time = 100_000;
    s.send({ type: 'player', state });
    s.time += 700;
    expect(s.client.positionMs()).toBe(2200);
    s.send({ type: 'player', state: { ...state, holding: true, positionMs: 9000 } });
    s.time += 5000;
    expect(s.client.positionMs()).toBe(9000);
  });

  it('gives up what is unanswered when the connection is lost', async () => {
    const s = new FakeServer();
    const edit = s.client.edit('build', [add(0)]);
    const command = s.client.cmd('undo', { kind: 'build' });
    const lost = vi.fn();
    command.catch(lost);
    s.client.disconnected();
    await edit;
    await flush();
    expect(lost).toHaveBeenCalledOnce();
    expect(s.shown.pieces).toEqual([]);
    await expect(s.client.cmd('undo', { kind: 'build' })).rejects.toThrow('no connection');
    // Without a connection, nothing is shown that will not happen.
    await expect(s.client.edit('build', [add(0)])).resolves.toBeNull();
    expect(s.shown.pieces).toEqual([]);
    s.inbox = [];
    s.connect();
    expect(s.client.status).toBe('online');
  });
});

// ---------------------------------------------------------------------------------------------
// The handles of a part
// ---------------------------------------------------------------------------------------------

describe('handleSpots', () => {
  const [WIDTH, HEIGHT, GAP] = [690, 700, 26];
  /** Pixels as the stage has them, for a camera that looks at the middle of a box. */
  const looking = (min: Vec3, max: Vec3, yaw: number, pitch: number, distance: number) => {
    const target = min.map((v, a) => (v + max[a]) / 2) as Vec3;
    const camera = new PerspectiveCamera(30, WIDTH / HEIGHT, 0.1, 1000);
    camera.position.set(...toScene(cameraEye({ target, yaw, pitch, distance })));
    camera.lookAt(...toScene(target));
    camera.updateMatrixWorld();
    return (p: Vec3) => {
      const v = new Vector3(...toScene(p)).applyMatrix4(camera.matrixWorldInverse);
      if (v.z > -camera.near) return null;
      v.applyMatrix4(camera.projectionMatrix);
      return { x: ((v.x + 1) / 2) * WIDTH, y: ((1 - v.y) / 2) * HEIGHT };
    };
  };
  /** Points all over the surface of a box. */
  const surface = (min: Vec3, max: Vec3): Vec3[] => {
    const steps = Array.from({ length: 21 }, (_, i) => i / 20);
    return [0, 1, 2].flatMap((axis) => [min[axis], max[axis]].flatMap((v) => steps.flatMap((i) => steps.map((j) => {
      const at = min.map((low, a) => low + (max[a] - low) * (a === (axis + 1) % 3 ? i : j)) as Vec3;
      at[axis] = v;
      return at;
    }))));
  };

  it('keeps the balls off a small part at the default camera', () => {
    // 2 x 2 x 2 lattice steps on a base of 6 x 6 cells.
    const [min, max]: [Vec3, Vec3] = [[2, 2, 1], [3, 3, 3]];
    const project = looking(min, max, 32, 26, 22);
    const spots = handleSpots(min, max, project, GAP);
    expect(spots.every((s) => s.shown)).toBe(true);
    const top = project([2.5, 2.5, 3])!;
    for (const { at } of spots) expect(Math.hypot(project(at)!.x - top.x, project(at)!.y - top.y)).toBeGreaterThanOrEqual(GAP);
  });

  it('does so for all parts, from everywhere and from far and near', () => {
    for (const [min, max] of [[[2, 2, 1], [3, 3, 3]], [[0, 0, 0], [6, 6, 1]], [[0, 0, 0], [0.5, 0.5, 12]], [[1, 1, 0], [1.5, 8, 2]]] as [Vec3, Vec3][]) {
      const points = surface(min, max);
      for (const [yaw, pitch] of [[32, 26], [0, 0], [-77, 45], [180, 80], [0, 89.5], [28, -35]]) {
        for (const distance of [12, 25, 90]) {
          const project = looking(min, max, yaw, pitch, distance);
          const spots = handleSpots(min, max, project, GAP);
          // One can always pull somewhere.
          expect(spots.filter((s) => s.shown).length, `${min} ${yaw} ${pitch} ${distance}`).toBeGreaterThanOrEqual(3);
          for (const { axis, side, foot, at, shown } of spots) {
            expect(foot[axis]).toBe((side ? max : min)[axis]);
            expect(side ? at[axis] > foot[axis] : at[axis] < foot[axis]).toBe(true);
            expect(at.filter((v, a) => a !== axis && v !== foot[a])).toEqual([]);
            if (!shown) continue;
            const ball = project(at)!;
            for (const p of points) {
              const q = project(p);
              if (q) expect(Math.hypot(ball.x - q.x, ball.y - q.y)).toBeGreaterThan(GAP - 0.1);
            }
          }
        }
      }
    }
  }, 30_000);
});

describe('the panel with the colours', () => {
  it('takes away what says nothing, but not black', () => {
    expect(withLook({ color: 4 }, { color: 0, accent: 0, glowColor: 0 })).toEqual({ color: 0, accent: 0, glowColor: 0 });
    expect(withLook({ color: 4, glow: 1, glowColor: 1, effect: 'pulse' }, { color: 'own', glow: 0, glowColor: null, effect: 'steady' })).toEqual({});
  });
});
