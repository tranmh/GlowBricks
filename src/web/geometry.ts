/**
 * The shape of a brick as triangles. Pure: no WebGL and no DOM, so that the tests can compare it with what
 * the engine says a brick occupies.
 *
 * Parts are made in their canonical frame (see engine/parts.ts) in lattice steps, x right, y back, z up. A
 * step is half a cell on every axis. They are then turned and put into the frame of the brick: scene
 * coordinates (y up), with the origin in the middle of the underside.
 */
import { BufferAttribute, BufferGeometry, ShapeUtils, Vector2 } from 'three';
import { archFrame, compileBrick, partShape, resolveColor, slopeRidge, turnSize, type BrickDef, type Part, type Vec3 } from '../engine/index.js';

/** Length of a lattice step in cells. */
const STEP = 0.5;
/** In steps, like everything below. */
const BEVEL = 0.04 / STEP;
/** Thickness of the thin end of a slope. */
const LIP = 0.3;
/** Across the flats, and how far a stud rises above the brick, in cells. */
export const STUD_WIDTH = 0.56;
export const STUD_HEIGHT = 0.16;

/** 'coarse' is for bricks that are only a few pixels large: no studs, no bevels, and round parts with few corners. */
export type StudDetail = 'full' | 'low' | 'none' | 'coarse';

/** Triangles with one set of values per vertex. */
export interface MeshData {
  position: Float32Array;
  normal: Float32Array;
  /** Linear rgb of a fixed colour, and the slot: 0 main, 1 accent, 2 fixed. */
  part: Float32Array;
  /** Glow of the part, and 1 on the ring of a stud. */
  light: Float32Array;
  index: Uint32Array;
}

type P3 = readonly [number, number, number];
type P2 = readonly [number, number];
type Map3 = (x: number, y: number, z: number) => P3;

const linear = (c: number): number => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
/** Colours are stored as sRGB, shading is linear. */
export const toLinear = (color: string): Vec3 => {
  const [r, g, b] = resolveColor(color);
  return [linear(r / 255), linear(g / 255), linear(b / 255)];
};

/** Set while a coarse brick is made. */
let coarse = false;

class Builder {
  private readonly positions: number[] = [];
  private readonly normals: number[] = [];
  private readonly parts: number[] = [];
  private readonly lights: number[] = [];
  private readonly indices: number[] = [];
  /** Applied to all points and, without the shift, to all normals. Must not mirror. */
  private point: Map3 = (x, y, z) => [x, y, z];
  private direction: Map3 = this.point;
  private look: readonly [number, number, number, number, number] = [0, 0, 0, 0, 0];

  frame(point: Map3, direction: Map3): void {
    this.point = point;
    this.direction = direction;
  }

  paint({ color, glow = 0 }: Pick<Part, 'color' | 'glow'>): void {
    const slot = color === 'main' ? 0 : color === 'accent' ? 1 : 2;
    this.look = [...(slot === 2 ? toLinear(color) : ([0, 0, 0] as Vec3)), slot, glow];
  }

  vertex(p: P3, n: P3, ring = 0): number {
    this.positions.push(...this.point(...p));
    const [x, y, z] = this.direction(...n);
    const length = Math.hypot(x, y, z) || 1;
    this.normals.push(x / length, y / length, z / length);
    const [r, g, b, slot, glow] = this.look;
    this.parts.push(r, g, b, slot);
    this.lights.push(glow, ring);
    return this.positions.length / 3 - 1;
  }

  triangle(a: number, b: number, c: number): void {
    this.indices.push(a, b, c);
  }

  /** Counter-clockwise, seen from outside. */
  quad(a: number, b: number, c: number, d: number): void {
    this.indices.push(a, b, c, a, c, d);
  }

  data(): MeshData {
    return {
      position: new Float32Array(this.positions),
      normal: new Float32Array(this.normals),
      part: new Float32Array(this.parts),
      light: new Float32Array(this.lights),
      index: new Uint32Array(this.indices),
    };
  }
}

/** Where the shapes put their triangles. */
type Target = Pick<Builder, 'vertex' | 'triangle' | 'quad'>;

// ---------------------------------------------------------------------------------------------
// Prisms with bevelled edges
// ---------------------------------------------------------------------------------------------

const minus = (a: P2, b: P2): P2 => [a[0] - b[0], a[1] - b[1]];
const cross = (a: P2, b: P2): number => a[0] * b[1] - a[1] * b[0];
const unit = (a: P2): P2 => {
  const l = Math.hypot(...a) || 1;
  return [a[0] / l, a[1] / l];
};

/** Cuts the convex corners off a counter-clockwise outline. `cut[i]` tells whether edge i is such a cut. */
function chamfer(outline: readonly P2[], by: number): { points: P2[]; cut: boolean[] } {
  const points: P2[] = [];
  const cut: boolean[] = [];
  outline.forEach((p, i) => {
    const before = unit(minus(p, outline.at(i - 1)!));
    const after = unit(minus(outline[(i + 1) % outline.length], p));
    if (cross(before, after) <= 1e-6) {
      points.push(p);
      cut.push(false);
      return;
    }
    // Sharp corners lose more, or nothing would be left of the cut when the outline is inset.
    const angle = Math.PI - Math.acos(Math.max(-1, Math.min(1, before[0] * after[0] + before[1] * after[1])));
    const c = by * Math.max(1, (1.1 * Math.tan((Math.PI - angle) / 4)) / Math.sin(angle / 2));
    points.push([p[0] - before[0] * c, p[1] - before[1] * c], [p[0] + after[0] * c, p[1] + after[1] * c]);
    cut.push(true, false);
  });
  return { points, cut };
}

/** Moves all edges of a counter-clockwise outline inwards. */
function inset(points: readonly P2[], by: number): P2[] {
  return points.map((p, i) => {
    const a = unit(minus(p, points.at(i - 1)!));
    const b = unit(minus(points[(i + 1) % points.length], p));
    // Both edges, moved to their left, meet here.
    const k = by / (1 + a[0] * b[0] + a[1] * b[1]);
    return [p[0] - (a[1] + b[1]) * k, p[1] + (a[0] + b[0]) * k];
  });
}

/**
 * Pulls an outline (counter-clockwise in u, v) along w, from 0 to `length`. `at` must map u, v, w to a
 * right-handed frame. The normals go from face to face across the bevels, which makes the edges look round.
 */
function prism(out: Target, outline: readonly P2[], length: number, at: Map3): void {
  if (coarse) return plainPrism(out, outline, length, at);
  const { points, cut } = chamfer(outline, BEVEL);
  const inner = inset(points, BEVEL);
  const n = points.length;
  const normals = points.map((p, i): P2 => {
    const [x, y] = unit(minus(points[(i + 1) % n], p));
    return [y, -x];
  });
  const vertex = (p: P2, w: number, [x, y]: P2, z: number) => out.vertex(at(...p, w), at(x, y, z));

  const caps = ShapeUtils.triangulateShape(inner.map((p) => new Vector2(...p)), []);
  for (const top of [false, true]) {
    const ids = inner.map((p) => vertex(p, top ? length : 0, [0, 0], top ? 1 : -1));
    for (const [a, b, c] of caps) {
      if (top) out.triangle(ids[a], ids[b], ids[c]);
      else out.triangle(ids[a], ids[c], ids[b]);
    }
  }
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    const from = cut[i] ? normals.at(i - 1)! : normals[i];
    const to = cut[i] ? normals[j] : normals[i];
    const rows = [
      [vertex(inner[i], 0, [0, 0], -1), vertex(inner[j], 0, [0, 0], -1)],
      [vertex(points[i], BEVEL, from, 0), vertex(points[j], BEVEL, to, 0)],
      [vertex(points[i], length - BEVEL, from, 0), vertex(points[j], length - BEVEL, to, 0)],
      [vertex(inner[i], length, [0, 0], 1), vertex(inner[j], length, [0, 0], 1)],
    ];
    for (let r = 0; r < 3; r++) out.quad(rows[r][0], rows[r][1], rows[r + 1][1], rows[r + 1][0]);
  }
}

/** The same without bevels. */
function plainPrism(out: Target, outline: readonly P2[], length: number, at: Map3): void {
  const vertex = (p: P2, w: number, x: number, y: number, z: number) => out.vertex(at(...p, w), at(x, y, z));
  const caps = ShapeUtils.triangulateShape(outline.map((p) => new Vector2(...p)), []);
  const [bottom, top] = [0, 1].map((k) => outline.map((p) => vertex(p, k * length, 0, 0, k ? 1 : -1)));
  for (const [a, b, c] of caps) {
    out.triangle(top[a], top[b], top[c]);
    out.triangle(bottom[a], bottom[c], bottom[b]);
  }
  outline.forEach((p, i) => {
    const q = outline[(i + 1) % outline.length];
    const [x, y] = unit(minus(q, p));
    out.quad(vertex(p, 0, y, -x, 0), vertex(q, 0, y, -x, 0), vertex(q, length, y, -x, 0), vertex(p, length, y, -x, 0));
  });
}

// ---------------------------------------------------------------------------------------------
// Round shapes
// ---------------------------------------------------------------------------------------------

/** A line of the profile that goes around the axis: from the outside of the shape by `inset`, `k` of the radius. */
interface Ring {
  k: number;
  inset: number;
  t: number;
  /** Outwards and along the axis. */
  normal: P2;
}

/** Turns a profile around the t axis. The rings go from the base up, along the outside; `ru`, `rv` are the radii. */
function lathe(out: Target, rings: readonly Ring[], ru: number, rv: number, at: Map3): void {
  const segments = coarse ? 8 : Math.min(48, Math.max(24, Math.round(18 + 5 * Math.max(ru, rv))));
  let previous: number[] = [];
  rings.forEach(({ k, inset: i, t, normal: [side, along] }, r) => {
    const ids: number[] = [];
    for (let s = 0; s <= segments; s++) {
      const a = (s / segments) * 2 * Math.PI;
      const [c, d] = [Math.cos(a), Math.sin(a)];
      const [pu, pv] = [Math.max(0, ru * k - i), Math.max(0, rv * k - i)];
      ids.push(out.vertex(at(pu * c, pv * d, t), at((c / ru) * side * Math.min(ru, rv), (d / rv) * side * Math.min(ru, rv), along)));
    }
    // Two rings in the same place are a crease: only the normals differ.
    const last = rings[r - 1];
    if (last && !(last.k === k && last.t === t && last.inset === i)) {
      for (let s = 0; s < segments; s++) {
        if (last.k > 0) out.triangle(previous[s], previous[s + 1], ids[s + 1]);
        if (k > 0) out.triangle(previous[s], ids[s + 1], ids[s]);
      }
    }
    previous = ids;
  });
}

const ring = (k: number, insetBy: number, t: number, side: number, along: number): Ring => ({ k, inset: insetBy, t, normal: [side, along] });
const DOWN = [0, -1] as const;
const UP = [0, 1] as const;

function roundRings(kind: Part['kind'], radius: number, length: number, solidTop: boolean): Ring[] {
  const base = [ring(0, 0, 0, ...DOWN), ring(1, BEVEL, 0, ...DOWN), ring(1, 0, BEVEL, 1, 0)];
  switch (kind) {
    case 'cone': {
      const tip = 0.14;
      const slope = (radius * (1 - tip)) / length;
      const foot = Math.min(0.24, length * 0.2);
      return [
        ...base,
        ring(1, 0, foot, 1, 0),
        ring(1, 0, foot, 1, slope),
        ring(tip, 0, length - 0.06, 1, slope),
        ring(tip * 0.55, 0, length, ...UP),
        ring(0, 0, length, ...UP),
      ];
    }
    case 'dome': {
      const foot = Math.min(0.2, length * 0.15);
      const rings = [...base, ring(1, 0, foot, 1, 0)];
      const steps = coarse ? 3 : 9;
      for (let s = 1; s <= steps; s++) {
        const a = (s / steps) * (Math.PI / 2);
        rings.push(ring(s === steps ? 0 : Math.cos(a), 0, foot + (length - foot) * Math.sin(a), Math.cos(a), (Math.sin(a) * radius) / length));
      }
      return rings;
    }
    case 'ring': {
      // With studs on top there must be something for them to stand on.
      const hole = solidTop ? 0.4 : 0.55;
      return [
        ring(hole, -BEVEL, 0, ...DOWN),
        ...base.slice(1),
        ring(1, 0, length - BEVEL, 1, 0),
        ring(1, BEVEL, length, ...UP),
        ring(hole, -BEVEL, length, ...UP),
        ring(hole, 0, length - BEVEL, -1, 0),
        ring(hole, 0, BEVEL, -1, 0),
        ring(hole, -BEVEL, 0, ...DOWN),
      ];
    }
    default:
      return [...base, ring(1, 0, length - BEVEL, 1, 0), ring(1, BEVEL, length, ...UP), ring(0, 0, length, ...UP)];
  }
}

// ---------------------------------------------------------------------------------------------
// Parts
// ---------------------------------------------------------------------------------------------

/** Adds a part in its canonical frame. `size` is that of the frame, i.e. before turning. */
function addShape(out: Target, { kind, tip, studs }: Pick<Part, 'kind' | 'tip' | 'studs'>, [w, d, h]: Vec3): void {
  switch (kind) {
    case 'box':
      return prism(out, [[0, 0], [w, 0], [w, d], [0, d]], h, (x, y, z) => [x, y, z]);
    case 'wedge':
      return prism(out, [[0, 0], [w, 0], [0, d]], h, (x, y, z) => [x, y, z]);
    case 'slope': {
      const flat = d - slopeRidge(d, tip);
      const lip = Math.min(LIP, h / 2);
      const outline: P2[] =
        tip === 'down'
          ? [[0, h - lip], [flat, 0], [d, 0], [d, h], [0, h]]
          : flat < d
            ? [[0, 0], [d, 0], [d, h], [flat, h], [0, lip]]
            : [[0, 0], [d, 0], [d, h], [d - 0.25, h], [0, lip]];
      const sides = outline.filter((p, i) => p[0] !== outline.at(i - 1)![0] || p[1] !== outline.at(i - 1)![1]);
      return prism(out, sides, w, (y, z, x) => [x, y, z]);
    }
    case 'arch': {
      const { pillar, lintel } = archFrame(w, h);
      const top = h - lintel;
      const outline: P2[] =
        w <= 2 * pillar || top <= 0
          ? [[0, 0], [w, 0], [w, h], [0, h]]
          : [[0, 0], [pillar, 0], [pillar, top], [w - pillar, top], [w - pillar, 0], [w, 0], [w, h], [0, h]];
      // x, z and then the depth towards the front, which is right-handed.
      const shift = (x: number, z: number, y: number): P3 => [x, -y, z];
      return prism(moved(out, [0, d, 0]), outline, d, shift);
    }
    default: {
      const side = tip === 'side';
      const [ru, rv, length] = side ? [w / 2, h / 2, d] : [w / 2, d / 2, h];
      const rings = roundRings(kind, Math.min(ru, rv), length, studs !== false && !side);
      // The apex points to the front, down or up.
      const shift: P3 = side ? [w / 2, d, h / 2] : tip === 'down' ? [w / 2, d / 2, h] : [w / 2, d / 2, 0];
      const axes: Map3 = side ? (u, v, t) => [u, -t, v] : tip === 'down' ? (u, v, t) => [u, -v, -t] : (u, v, t) => [u, v, t];
      return lathe(moved(out, shift), rings, ru, rv, axes);
    }
  }
}

/** The same target with all points shifted, but not the normals. */
function moved(out: Target, [dx, dy, dz]: P3): Target {
  return {
    vertex: ([x, y, z], n, r) => out.vertex([x + dx, y + dy, z + dz], n, r),
    triangle: (a, b, c) => out.triangle(a, b, c),
    quad: (a, b, c, d) => out.quad(a, b, c, d),
  };
}

// ---------------------------------------------------------------------------------------------
// Studs
// ---------------------------------------------------------------------------------------------

/** A hexagon with its corners cut a little, as unit vectors from the middle; flats face the front and the back. */
const HEXAGON: readonly P2[] = Array.from({ length: 6 }, (_, i): P2[] => {
  const a = (i * Math.PI) / 3;
  const r = 1 / Math.cos(Math.PI / 6);
  const corner = (k: number): P2 => [r * Math.cos(k), r * Math.sin(k)];
  const mix = (p: P2, q: P2, k: number): P2 => [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k];
  const next = corner(a + Math.PI / 3);
  const last = corner(a - Math.PI / 3);
  return [mix(corner(a), last, 0.1), mix(corner(a), next, 0.1)];
}).flat();

/**
 * On a wide round part, as of 6x6, a stud can stand so close to the edge that a corner of it sticks out. Such a
 * stud stands on a flat ear that grows out of the round body.
 */
function addEar(out: Target): void {
  const height = 0.5;
  const radius = STUD_WIDTH / 2 / STEP + 0.16;
  lathe(moved(out, [0, 0, -height]), roundRings('cylinder', radius, height, true), radius, radius, (u, v, t) => [u, v, t]);
}

const needsEar = ({ kind, tip, pos, size }: Part, [cx, cy]: Vec3): boolean => {
  if ((kind !== 'cylinder' && kind !== 'ring' && tip !== 'down') || kind === 'slope') return false;
  const [x, y] = [0, 1].map((a) => (2 * [cx, cy][a] + 1 - pos[a] - size[a] / 2) / (size[a] / 2));
  return Math.hypot(x, y) > 0.95;
};

/** A stud with its foot at the origin; sizes in steps. */
function addStud(out: Target, detail: 'full' | 'low'): void {
  const radius = STUD_WIDTH / 2 / STEP;
  const height = STUD_HEIGHT / STEP;
  const outline = detail === 'full' ? HEXAGON : HEXAGON.filter((_, i) => i % 2 === 0).map((p, i): P2 => {
    const q = HEXAGON[i * 2 + 1];
    return [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
  });
  const n = outline.length;
  const strip = (r0: number, z0: number, n0: P2, r1: number, z1: number, n1: P2, ringed = 0) => {
    const row = (r: number, z: number, [side, up]: P2) =>
      outline.map(([x, y]) => out.vertex([x * r, y * r, z], [x * side, y * side, up], ringed));
    const a = row(r0, z0, n0);
    const b = row(r1, z1, n1);
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      out.triangle(a[i], a[j], b[j]);
      out.triangle(a[i], b[j], b[i]);
    }
  };
  const cap = (r: number, z: number) => {
    const ids = outline.map(([x, y]) => out.vertex([x * r, y * r, z], [0, 0, 1]));
    for (let i = 1; i < n - 1; i++) out.triangle(ids[0], ids[i], ids[i + 1]);
  };
  if (detail === 'low') {
    strip(radius, 0, [1, 0], radius, height, [1, 0]);
    return cap(radius, height);
  }
  const bevel = 0.07;
  const [outer, middle, inner] = [radius * 0.74, radius * 0.6, radius * 0.46];
  strip(radius, 0, [1, 0], radius, height - bevel, [1, 0]);
  strip(radius, height - bevel, [1, 0], radius - bevel, height, [0, 1]);
  strip(radius - bevel, height, [0, 1], outer, height, [0, 1]);
  strip(outer, height, [-0.6, 1], middle, height - 0.05, [0, 1], 1);
  strip(middle, height - 0.05, [0, 1], inner, height, [0.6, 1], 1);
  cap(inner, height);
}

// ---------------------------------------------------------------------------------------------
// Bricks
// ---------------------------------------------------------------------------------------------

/** The part whose flat top carries (most of) the stud on this cell. */
function studPart(def: BrickDef, [cx, cy, z]: Vec3): Part {
  const carries = (part: Part) => {
    const shape = partShape(part);
    const [i, j] = [2 * cx - part.pos[0], 2 * cy - part.pos[1]];
    let n = 0;
    for (const [x, y] of [[i, j], [i + 1, j], [i, j + 1], [i + 1, j + 1]]) {
      if (x < 0 || y < 0 || x >= part.size[0] || y >= part.size[1]) continue;
      if (part.studs !== false && part.pos[2] + part.size[2] === z + 1 && shape.topFlat(x, y)) n++;
    }
    return n;
  };
  return def.parts.reduce((best, part) => (carries(part) > carries(best) ? part : best));
}

const cache = new WeakMap<BrickDef, Partial<Record<StudDetail, MeshData>>>();

/** The triangles of a brick. Definitions are never changed in place, so that each is worked out once. */
export function brickMesh(def: BrickDef, detail: StudDetail = 'full'): MeshData {
  let known = cache.get(def);
  if (!known) cache.set(def, (known = {}));
  if (known[detail]) return known[detail];
  coarse = detail === 'coarse';
  try {
    return (known[detail] = makeMesh(def, detail));
  } finally {
    coarse = false;
  }
}

function makeMesh(def: BrickDef, detail: StudDetail): MeshData {
  const out = new Builder();
  const [w, d] = def.size;
  // Steps from the lowest corner of the brick to the scene, with the middle of the underside at the origin.
  const toBrick: Map3 = (x, y, z) => [x * STEP - w / 2, z * STEP, d / 2 - y * STEP];
  const toBrickDirection: Map3 = (x, y, z) => [x, z, -y];

  for (const part of def.parts) {
    const [px, py, pz] = part.pos;
    const [sx, sy] = part.size;
    // The canonical box is turned about its middle, so that it fills the box as placed.
    const size = turnSize(part.size, part.turn ?? 0);
    const [c, s] = [[1, 0], [0, 1], [-1, 0], [0, -1]][part.turn ?? 0];
    out.frame(
      (x, y, z) => {
        const [u, v] = [x - size[0] / 2, y - size[1] / 2];
        return toBrick(px + sx / 2 + u * c - v * s, py + sy / 2 + u * s + v * c, pz + z);
      },
      (x, y, z) => toBrickDirection(x * c - y * s, x * s + y * c, z),
    );
    out.paint(part);
    addShape(out, part, size);
  }

  if (detail !== 'none' && detail !== 'coarse') {
    for (const stud of compileBrick(def).studs) {
      const [cx, cy, z] = stud;
      out.frame((x, y, h) => toBrick(2 * cx + 1 + x, 2 * cy + 1 + y, z + 1 + h), toBrickDirection);
      const part = studPart(def, stud);
      out.paint(part);
      if (needsEar(part, stud)) addEar(out);
      addStud(out, detail);
    }
  }
  return out.data();
}

/** For the GPU. The attributes belong to this geometry alone, so that it can be disposed. */
export function brickGeometry(def: BrickDef, detail: StudDetail = 'full'): BufferGeometry {
  const mesh = brickMesh(def, detail);
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(mesh.position, 3));
  geometry.setAttribute('normal', new BufferAttribute(mesh.normal, 3));
  geometry.setAttribute('aPart', new BufferAttribute(mesh.part, 4));
  geometry.setAttribute('aLight', new BufferAttribute(mesh.light, 2));
  geometry.setIndex(new BufferAttribute(mesh.index, 1));
  return geometry;
}
