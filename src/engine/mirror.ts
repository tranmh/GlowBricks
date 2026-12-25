import { compileBrick, occupiedCells, turnBrick } from './brick.js';
import { isColor, toHex } from './color.js';
import { addTurns, turnBox, turnSize } from './parts.js';
import { brickOf, type FlatPiece, type Library } from './resolve.js';
import type { Color, Part, Piece, Turn, Vec3 } from './types.js';

export type Axis = 'x' | 'y';
/** Bricks from the lowest corner of the piece that they belong to. */
export interface Solid {
  size: Vec3;
  pieces: readonly FlatPiece[];
}
type What = Pick<Piece, 'brick' | 'build'>;

/** Turns that give the mirror image of a part which points along its turn, and of a wedge. */
const flipped = (kind: Part['kind'], turn: Turn, axis: Axis): Turn => {
  if (kind === 'wedge') return (axis === 'x' ? [1, 0, 3, 2] : [3, 2, 1, 0])[turn] as Turn;
  return ((axis === 'x' ? 4 - turn : 6 - turn) % 4) as Turn;
};

/** Leaves out turns that make no difference to the shape. */
function plainTurn({ kind, tip }: Part, turn: Turn): number {
  if (kind === 'slope' || kind === 'wedge') return turn;
  if (kind === 'arch') return turn % 2;
  if (kind === 'box' || tip !== 'side') return 0;
  return kind === 'cone' || kind === 'dome' ? turn : turn % 2;
}

/** A code, a direct colour and old hex may all be the same colour. */
const shade = (color: Color): string => (isColor(color) ? toHex(color) : String(color));

/** What it looks like, part by part, or its mirror image. `colors` false compares the shape alone. */
function look({ size, pieces }: Solid, lib: Library, axis: Axis | null, colors: boolean): string {
  const out: string[] = [];
  for (const piece of pieces) {
    const def = brickOf(lib, piece.brickId);
    const space: Vec3 = [def.size[0] * 2, def.size[1] * 2, def.size[2]];
    for (const part of def.parts) {
      const box = turnSize(part.size, piece.rot);
      const at = turnBox(part.pos, part.size, space, piece.rot);
      const pos: Vec3 = [at[0] + piece.pos[0] * 2, at[1] + piece.pos[1] * 2, at[2] + piece.pos[2]];
      let turn = addTurns(part.turn ?? 0, piece.rot);
      if (axis) {
        const a = axis === 'x' ? 0 : 1;
        pos[a] = size[a] * 2 - pos[a] - box[a];
        turn = flipped(part.kind, turn, axis);
      }
      const round = part.kind === 'cylinder' || part.kind === 'ring';
      const tip = part.tip === undefined || (round && part.tip === 'down') ? 'up' : part.tip;
      const words: (string | number | boolean | Vec3)[] = [part.kind, tip, plainTurn(part, turn), pos, box, part.studs !== false];
      if (colors) {
        const glow = Math.max(part.glow ?? 0, piece.glow);
        words.push(shade(part.color === 'main' ? piece.color : part.color === 'accent' ? piece.accent : part.color));
        words.push(glow, glow > 0 && piece.glowColor !== undefined ? shade(piece.glowColor) : '', piece.effect);
      }
      out.push(words.join());
    }
  }
  return out.sort().join(' ');
}

/** The cells that it takes, and with `connections` also its studs and sockets, or those of its mirror image. */
function cells({ size, pieces }: Solid, lib: Library, axis: Axis | null, connections: boolean): string {
  const out = new Set<string>();
  for (const { brickId, pos, rot } of pieces) {
    const brick = turnBrick(compileBrick(brickOf(lib, brickId)), rot);
    const add = (kind: string, list: Vec3[]) => {
      for (const c of list) {
        let x = pos[0] + c[0];
        let y = pos[1] + c[1];
        if (axis === 'x') x = size[0] - 1 - x;
        if (axis === 'y') y = size[1] - 1 - y;
        out.add(`${kind}${x},${y},${pos[2] + c[2]}`);
      }
    };
    add('', occupiedCells(brick));
    if (!connections) continue;
    add('stud', brick.studs);
    add('socket', brick.sockets);
  }
  return [...out].sort().join(' ');
}

/** Whether two solids with the same lowest corner take exactly the same cells. */
export const sameCells = (a: Solid, b: Solid, lib: Library): boolean => cells(a, lib, null, false) === cells(b, lib, null, false);

export interface MirrorImage {
  what: What;
  rot: Turn;
  /** It is its own mirror image, so that it stays as it is on the plane. */
  same: boolean;
}

/**
 * How to place the mirror image of a piece: the same brick or build after some turn, or else the mirror
 * partner of the brick. The closest match wins: one that looks the same, then one of the same shape in
 * other colours, then one with the same cells and connections, and at last one with the same cells.
 */
export function mirrorImage(what: What, rot: Turn, axis: Axis, lib: Library, solid: (what: What, rot: Turn) => Solid): MirrorImage | null {
  const original = solid(what, rot);
  const natural = ((axis === 'x' ? 4 - rot : 6 - rot) % 4) as Turn;
  const partner = what.brick === undefined ? undefined : lib.brick(what.brick)?.mirror;
  const others: What[] = partner !== undefined && lib.brick(partner) ? [{ brick: partner }] : [];

  const levels: { precise: boolean; key: (s: Solid, a: Axis | null) => string }[] = [
    { precise: true, key: (s, a) => look(s, lib, a, true) },
    { precise: true, key: (s, a) => look(s, lib, a, false) },
    { precise: false, key: (s, a) => cells(s, lib, a, true) },
    { precise: false, key: (s, a) => cells(s, lib, a, false) },
  ];
  for (const { precise, key } of levels) {
    const target = key(original, axis);
    const fits = (candidate: What, turn: Turn) => {
      const s = solid(candidate, turn);
      return s.size.every((v, a) => v === original.size[a]) && key(s, null) === target;
    };
    const turns = [...new Set<Turn>([...(precise ? [rot, natural] : [natural, rot]), 0, 1, 2, 3])];
    for (const candidate of [what, ...others]) {
      const turn = turns.find((t) => fits(candidate, t));
      if (turn === undefined) continue;
      return { what: candidate, rot: turn, same: candidate === what && (turn === rot || fits(what, rot)) };
    }
  }
  return null;
}
