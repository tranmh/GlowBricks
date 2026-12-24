import { partShape, turnCell, turnSize } from './parts.js';
import type { BrickDef, Turn, Vec3 } from './types.js';

/** What a brick occupies and where it connects, in whole cells and layers from its lowest corner. */
export interface CompiledBrick {
  size: Vec3;
  /** 1 = occupied, indexed by cellIndex(). */
  cells: Uint8Array;
  /** [cx, cy, z]: the stud sits on top of layer z. */
  studs: Vec3[];
  /** [cx, cy, z]: the socket is in the bottom of layer z. */
  sockets: Vec3[];
}

export const cellIndex = (size: Readonly<Vec3>, x: number, y: number, z: number): number => x + size[0] * (y + size[1] * z);

/** Definitions are never changed in place: each revision of a brick is a new object, which makes it the cache key. */
const compiled = new WeakMap<BrickDef, CompiledBrick>();

export function compileBrick(def: BrickDef): CompiledBrick {
  let brick = compiled.get(def);
  if (!brick) compiled.set(def, (brick = derive(def)));
  return brick;
}

function derive(def: BrickDef): CompiledBrick {
  const size: Vec3 = [def.size[0], def.size[1], def.size[2]];
  const [w, d, h] = size;
  const cells = new Uint8Array(w * d * h);
  // One bit for each of the four sub-columns of a cell.
  const tops = new Uint8Array(w * d * h);
  const bottoms = new Uint8Array(w * d * h);

  for (const part of def.parts) {
    const shape = partShape(part);
    const [pw, pd, ph] = shape.size;
    for (let j = 0; j < pd; j++) {
      for (let i = 0; i < pw; i++) {
        const x = part.pos[0] + i;
        const y = part.pos[1] + j;
        if (x < 0 || y < 0 || x >= 2 * w || y >= 2 * d) continue;
        const bit = 1 << ((x & 1) | ((y & 1) << 1));
        const at = (k: number) => cellIndex(size, x >> 1, y >> 1, part.pos[2] + k);
        const inside = (k: number) => part.pos[2] + k >= 0 && part.pos[2] + k < h;
        let low = -1;
        let high = -1;
        for (let k = 0; k < ph; k++) {
          if (!shape.solid(i, j, k)) continue;
          if (low < 0) low = k;
          high = k;
          if (inside(k)) cells[at(k)] = 1;
        }
        if (low < 0) continue;
        if (part.studs !== false && shape.topFlat(i, j) && inside(high)) tops[at(high)] |= bit;
        if (shape.bottomFlat(i, j) && inside(low)) bottoms[at(low)] |= bit;
      }
    }
  }

  const studs: Vec3[] = [];
  const sockets: Vec3[] = [];
  const layer = w * d;
  for (let z = 0; z < h; z++) {
    for (let y = 0; y < d; y++) {
      for (let x = 0; x < w; x++) {
        const i = cellIndex(size, x, y, z);
        if (tops[i] === 15 && !(z + 1 < h && cells[i + layer])) studs.push([x, y, z]);
        if (bottoms[i] === 15 && !(z > 0 && cells[i - layer])) sockets.push([x, y, z]);
      }
    }
  }
  return { size, cells, studs, sockets };
}

const turned = new WeakMap<CompiledBrick, (CompiledBrick | undefined)[]>();

/** The brick after `rot` quarter turns, again from its lowest corner. */
export function turnBrick(brick: CompiledBrick, rot: Turn): CompiledBrick {
  if (rot === 0) return brick;
  let cache = turned.get(brick);
  if (!cache) turned.set(brick, (cache = []));
  return (cache[rot] ??= turnCompiled(brick, rot));
}

function turnCompiled(brick: CompiledBrick, rot: Turn): CompiledBrick {
  const [w, d, h] = brick.size;
  const size = turnSize(brick.size, rot);
  const cells = new Uint8Array(brick.cells.length);
  for (let z = 0; z < h; z++) {
    for (let j = 0; j < d; j++) {
      for (let i = 0; i < w; i++) {
        if (brick.cells[cellIndex(brick.size, i, j, z)]) cells[cellIndex(size, ...turnCell(i, j, w, d, rot), z)] = 1;
      }
    }
  }
  const turn = ([i, j, z]: Vec3): Vec3 => [...turnCell(i, j, w, d, rot), z];
  return { size, cells, studs: brick.studs.map(turn), sockets: brick.sockets.map(turn) };
}

/** The occupied cells as a list. */
export function occupiedCells(brick: CompiledBrick): Vec3[] {
  const [w, d] = brick.size;
  const out: Vec3[] = [];
  brick.cells.forEach((on, i) => {
    if (on) out.push([i % w, Math.floor(i / w) % d, Math.floor(i / (w * d))]);
  });
  return out;
}
