/** Where things are and where they land. Pure, so that it can be tested without a browser. */
import { Matrix4 } from 'three';
import {
  analysisWarnings,
  brickOf,
  compileBrick,
  Grid,
  LAYER_HEIGHT,
  ownId,
  partShape,
  raycast,
  resolveBuild,
  toScene,
  turnBrick,
  type ActorPose,
  type BrickDef,
  type BuildAnalysis,
  type FlatPiece,
  type Library,
  type Piece,
  type Placed,
  type RayHit,
  type StepFrame,
  type Vec3,
} from '../engine/index.js';

/** In build coordinates: cells, cells, layers. */
export interface Ray {
  origin: Vec3;
  dir: Vec3;
}

export const pointOn = ({ origin, dir }: Ray, distance: number): Vec3 => [
  origin[0] + dir[0] * distance,
  origin[1] + dir[1] * distance,
  origin[2] + dir[2] * distance,
];

/** Where a ray meets the horizontal plane at layer z, or null if it does not. */
export function onPlane(ray: Ray, z: number): Vec3 | null {
  const distance = (z - ray.origin[2]) / ray.dir[2];
  return Number.isFinite(distance) && distance > 0 ? pointOn(ray, distance) : null;
}

/** The coordinate on `axis` where a line through `through`, parallel to that axis, comes closest to the ray. */
export function alongAxis(ray: Ray, through: Vec3, axis: 0 | 1 | 2): number {
  // Lengths count in cells: a layer is only half as high.
  const unit = (a: number) => (a === 2 ? LAYER_HEIGHT : 1);
  const d = ray.dir.map((v, a) => v * unit(a));
  const w = ray.origin.map((v, a) => (v - through[a]) * unit(a));
  const dd = d[0] * d[0] + d[1] * d[1] + d[2] * d[2];
  const dw = d[0] * w[0] + d[1] * w[1] + d[2] * w[2];
  const across = dd - d[axis] * d[axis];
  // Along the line of sight there is no telling.
  if (across < dd * 1e-4) return through[axis];
  return through[axis] + (dd * w[axis] - d[axis] * dw) / across / unit(axis);
}

// ---------------------------------------------------------------------------------------------
// The handles of a part
// ---------------------------------------------------------------------------------------------

export interface HandleSpot {
  axis: 0 | 1 | 2;
  /** 0 = the low side, 1 = the high side. */
  side: 0 | 1;
  /** The middle of the face that it pulls. */
  foot: Vec3;
  /** Where the ball is: straight out from there. */
  at: Vec3;
  /** False if one looks almost along the axis: the ball would cover the part, and there is no telling how far it is pulled. */
  shown: boolean;
}

interface Pixels {
  x: number;
  y: number;
}

/** Pixels from a point to a quad that is seen in perspective, 0 inside of it. */
function awayFrom(p: Pixels, quad: readonly Pixels[]): number {
  let away = Infinity;
  let [left, right] = [false, false];
  quad.forEach((a, i) => {
    const b = quad[(i + 1) % 4];
    const [dx, dy, px, py] = [b.x - a.x, b.y - a.y, p.x - a.x, p.y - a.y];
    const k = Math.min(1, Math.max(0, (px * dx + py * dy) / (dx * dx + dy * dy || 1)));
    away = Math.min(away, Math.hypot(px - k * dx, py - k * dy));
    const turn = dx * py - dy * px;
    if (turn > 0) left = true;
    if (turn < 0) right = true;
  });
  return left && right ? away : 0;
}

/**
 * Where the six handles of a box are, so that each is at least `gap` pixels away from the whole box on the screen, and
 * all of the box can be pressed. `project` gives the pixels of a point, or null if it is behind the camera.
 */
export function handleSpots(min: Readonly<Vec3>, max: Readonly<Vec3>, project: (p: Vec3) => Pixels | null, gap: number): HandleSpot[] {
  const axes = [0, 1, 2] as const;
  const sides = [0, 1] as const;
  const middle = axes.map((a) => (min[a] + max[a]) / 2) as Vec3;
  const cells = (a: number) => (max[a] - min[a]) * (a === 2 ? LAYER_HEIGHT : 1);
  const quads = axes.flatMap((axis) => {
    const [u, v] = axes.filter((a) => a !== axis);
    return sides.flatMap((side) => {
      const corners = [[0, 0], [1, 0], [1, 1], [0, 1]].map(([i, j]) => {
        const p: Vec3 = [...middle];
        p[axis] = side ? max[axis] : min[axis];
        p[u] = i ? max[u] : min[u];
        p[v] = j ? max[v] : min[v];
        return project(p);
      });
      return corners.every((c) => c !== null) ? [corners] : [];
    });
  });
  const at = (p: Readonly<Vec3>, by: number, axis: number): Vec3 => {
    const out: Vec3 = [...p];
    out[axis] += axis === 2 ? by / LAYER_HEIGHT : by;
    return out;
  };
  const here = project(middle);
  // One cell in pixels where the box is, at the angle at which it looks longest.
  const cell = here ? Math.max(...axes.map((a) => { const p = project(at(middle, 0.1, a)); return p ? Math.hypot(p.x - here.x, p.y - here.y) * 10 : 0; })) : 0;
  const furthest = 2 * Math.max(...axes.map(cells)) + (4 * gap) / Math.max(1, cell);

  return axes.flatMap((axis) =>
    sides.map((side): HandleSpot => {
      const foot: Vec3 = [...middle];
      foot[axis] = side ? max[axis] : min[axis];
      const out = (by: number) => at(foot, side ? by : -by, axis);
      const clear = (by: number) => {
        const p = project(out(by));
        return p !== null && quads.every((quad) => awayFrom(p, quad) >= gap);
      };
      let [low, high] = [0, 0.35];
      while (!clear(high) && high < furthest) [low, high] = [high, high * 1.5];
      const shown = clear(high);
      for (let i = 0; shown && low && i < 8; i++) {
        const half = (low + high) / 2;
        if (clear(half)) high = half;
        else low = half;
      }
      return { axis, side, foot, at: out(shown ? high : 0.35), shown };
    }),
  );
}

/** Scene matrix of an actor for bricks that are where their build says; the same as actorPoint() of the engine. */
export function actorMatrix({ at, size, turn, tilt, scale }: ActorPose, origin: Readonly<Vec3>, out = new Matrix4()): Matrix4 {
  const [x, y, z] = toScene(at);
  const rad = Math.PI / 180;
  const [ct, st] = [Math.cos(turn * rad) * scale, Math.sin(turn * rad) * scale];
  const [cl, sl] = [Math.cos(tilt * rad), Math.sin(tilt * rad)];
  // Turn about the vertical axis after leaning to the right, about the axis that points to the viewer.
  const [xx, xy, xz] = [ct * cl, -sl * scale, -st * cl];
  const [yx, yy, yz] = [ct * sl, cl * scale, -st * sl];
  const [zx, zz] = [st, ct];
  // The middle of the underside goes to the origin first.
  const [mx, my, mz] = toScene([-(origin[0] + size[0] / 2), -(origin[1] + size[1] / 2), -origin[2]]);
  return out.set(
    xx, yx, zx, x + xx * mx + yx * my + zx * mz,
    xy, yy, 0, y + xy * mx + yy * my,
    xz, yz, zz, z + xz * mx + yz * my + zz * mz,
    0, 0, 0, 1,
  );
}

export const placedOf = (pieces: readonly FlatPiece[], lib: Library): Placed[] =>
  pieces.map(({ path, brickId, pos, rot }) => ({ path, brick: compileBrick(brickOf(lib, brickId)), pos, rot }));

/** The parts of a brick in a grid whose cells are lattice steps, to find the part under the pointer. */
export function partGrid(def: BrickDef): Grid {
  const grid = new Grid();
  for (const part of def.parts) {
    const { size, solid } = partShape(part);
    const cells = new Uint8Array(size[0] * size[1] * size[2]);
    for (let i = 0; i < cells.length; i++) {
      cells[i] = Number(solid(i % size[0], Math.floor(i / size[0]) % size[1], Math.floor(i / (size[0] * size[1]))));
    }
    if (!grid.has(part.id)) grid.add({ path: part.id, brick: { size, cells, studs: [], sockets: [] }, pos: part.pos, rot: 0 });
  }
  return grid;
}

export interface Spot {
  /** The pieces in their new place. */
  pieces: Piece[];
  /** How far they have moved from the places that were given. */
  by: Vec3;
  /** Lowest corner and extent of all of them. */
  pos: Vec3;
  size: Vec3;
  /** Nothing is in the way. */
  fits: boolean;
  /** They stand on the ground or on a stud. */
  held: boolean;
}

export interface SpotOptions {
  /** The cell of the group, from its lowest corner, that is under the pointer. Default: the middle. */
  grab?: Readonly<Vec3>;
  /** Stays on this layer, whether it fits or not. */
  z?: number;
}

/**
 * Where pieces land that are held at the pointer: next to or on top of what it points at, from there up
 * until they fit, or down until they rest on something. Null if it points at nothing.
 */
export function landing(grid: Grid, pieces: readonly Piece[], lib: Library, ray: Ray, options: SpotOptions = {}): Spot | null {
  const { pieces: flat, origin, size } = resolveBuild({ id: 'held', name: '', pieces: [...pieces] }, lib);
  if (!flat.length) return null;
  const items = placedOf(flat, lib);
  let hit: RayHit | null = raycast(grid, ray.origin, ray.dir);
  if (options.z !== undefined) {
    const point = onPlane(ray, options.z);
    if (!point) return null;
    hit = { path: null, cell: [Math.floor(point[0]), Math.floor(point[1]), options.z], face: [0, 0, 1], distance: 0 };
  }
  if (!hit) return null;

  const { cell, face, path } = hit;
  const point = options.z === undefined ? pointOn(ray, hit.distance) : onPlane(ray, options.z)!;
  const pos: Vec3 = [0, 0, 0];
  for (const a of [0, 1] as const) {
    if (path !== null && face[a]) pos[a] = face[a] > 0 ? cell[a] + 1 : cell[a] - size[a];
    else {
      const wanted = options.grab ? cell[a] - options.grab[a] : Math.round(point[a] - size[a] / 2);
      // It covers the cell that is pointed at.
      pos[a] = Math.min(cell[a], Math.max(cell[a] - size[a] + 1, wanted));
    }
  }
  pos[2] = path === null ? cell[2] : face[2] > 0 ? cell[2] + 1 : face[2] < 0 ? Math.max(0, cell[2] - size[2]) : cell[2];

  const shift = (z: number): Vec3 => [pos[0] - origin[0], pos[1] - origin[1], z - origin[2]];
  const at = (item: Placed, by: Vec3): Placed => ({ ...item, path: `held ${item.path}`, pos: [item.pos[0] + by[0], item.pos[1] + by[1], item.pos[2] + by[2]] });
  const free = (z: number) => items.every((item) => !grid.collisions(at(item, shift(z))).length);
  if (options.z === undefined) {
    const top = Math.max(pos[2], grid.bounds()?.max[2] ?? 0);
    while (pos[2] < top && !free(pos[2])) pos[2]++;
    while (pos[2] > 0 && free(pos[2] - 1)) pos[2]--;
  }
  const by = shift(pos[2]);
  const held = items.some((item) => {
    const { pos: p, brick, rot } = at(item, by);
    return turnBrick(brick, rot).sockets.some(([x, y, z]) => p[2] + z === 0 || grid.studAt(p[0] + x, p[1] + y, p[2] + z - 1));
  });
  return {
    pieces: pieces.map((p) => ({ ...p, pos: [p.pos[0] + by[0], p.pos[1] + by[1], p.pos[2] + by[2]] })),
    by,
    pos,
    size,
    fits: pos[2] >= 0 && free(pos[2]),
    held,
  };
}

// ---------------------------------------------------------------------------------------------
// What is wrong with a build
// ---------------------------------------------------------------------------------------------

export interface Problems {
  /** Own pieces that nothing holds, or in which nothing holds a brick. For mark({ loose }). */
  loose: string[];
  /** Own pieces that are in the way of each other. Happens only if a build inside has changed. */
  overlapping: string[];
  /** All of it and more in words, e.g. that a build is missing. */
  warnings: string[];
}

export function problemsOf(analysis: BuildAnalysis): Problems {
  const own = (paths: readonly string[]) => [...new Set(paths.map(ownId))];
  return {
    loose: own(analysis.loose),
    overlapping: own(analysis.overlaps.flatMap(({ a, b }) => [a, b])),
    warnings: analysisWarnings(analysis),
  };
}

// ---------------------------------------------------------------------------------------------
// Pieces that fly in
// ---------------------------------------------------------------------------------------------

const FLIGHT_SECONDS = 0.5;
const FLIGHT_LAYERS = 12;
/** Time from the first piece of a step to the last one, at most. */
const SPREAD_SECONDS = 1.2;

/** The first `n` ids of a path. */
export function pathStart(path: string, n: number): string {
  let end = -1;
  for (let i = 0; i < n; i++) {
    end = path.indexOf('/', end + 1);
    if (end < 0) return path;
  }
  return n ? path.slice(0, end) : '';
}

export interface Flight {
  seconds: number;
  /** For PieceSet.lift(): layers above its place for each brick, -1 for those that are not shown (yet). */
  at(seconds: number, out: Float32Array): void;
}

/** The new pieces of a step come down one after the other; a finished child build comes down as one. */
export function flight(pieces: readonly FlatPiece[], frame: StepFrame): Flight {
  const depth = frame.repeat === undefined ? frame.path.length : frame.path.length - 1;
  const shown = new Set(frame.shown);
  const fresh = new Set(frame.newPieces);
  const turns = new Map<string, number>();
  const order = pieces.map(({ path }) => {
    if (!fresh.has(path)) return shown.has(path) ? -1 : -2;
    const unit = pathStart(path, depth);
    if (!turns.has(unit)) turns.set(unit, turns.size);
    return turns.get(unit)!;
  });
  const gap = turns.size > 1 ? Math.min(0.16, SPREAD_SECONDS / (turns.size - 1)) : 0;
  return {
    seconds: turns.size ? FLIGHT_SECONDS + gap * (turns.size - 1) : 0,
    at(seconds, out) {
      for (let i = 0; i < order.length; i++) {
        const turn = order[i];
        const k = turn < 0 ? 1 : (seconds - turn * gap) / FLIGHT_SECONDS;
        const left = 1 - Math.min(1, k);
        out[i] = turn === -2 || k < 0 ? -1 : FLIGHT_LAYERS * left * left;
      }
    },
  };
}
