/** Moving, growing and turning the shape parts of a brick, within the limits. No page in here. */
import { addTurns, isRound, LIMITS, type BrickDef, type BrickOp, type Part, type PartKind, type Turn, type Vec3 } from '../../engine/index.js';

export const SHAPES: readonly { kind: PartKind; label: string }[] = [
  { kind: 'box', label: 'Box' }, { kind: 'slope', label: 'Ramp' }, { kind: 'wedge', label: 'Corner' }, { kind: 'cylinder', label: 'Round' },
  { kind: 'cone', label: 'Cone' }, { kind: 'dome', label: 'Dome' }, { kind: 'ring', label: 'Ring' }, { kind: 'arch', label: 'Arch' },
];
export const shapeName = (kind: PartKind): string => SHAPES.find((s) => s.kind === kind)?.label ?? kind;

/** The ways in which a shape can stand; one means that there is no choice. */
export function tipsOf(kind: PartKind): readonly { value: NonNullable<Part['tip']>; label: string }[] {
  const up = { value: 'up', label: 'Upright' } as const;
  const down = { value: 'down', label: 'Upside down' } as const;
  const side = { value: 'side', label: 'Lying down' } as const;
  if (kind === 'slope') return [up, down];
  if (kind === 'cylinder' || kind === 'ring') return [up, side];
  return isRound(kind) ? [up, down, side] : [up];
}

/** Lattice steps in a cell or layer. */
export const STEPS: Readonly<Vec3> = [2, 2, 1];
const most = (a: number) => LIMITS.brickSize[a] * STEPS[a];

/** The space of the brick, grown as far as something needs it. */
export const roomFor = (def: BrickDef, pos: Vec3, size: Vec3): Vec3 =>
  def.size.map((s, a) => Math.min(LIMITS.brickSize[a], Math.max(s, Math.ceil((pos[a] + size[a]) / STEPS[a])))) as Vec3;

const growth = (def: BrickDef, room: Vec3): BrickOp[] => (room.some((v, a) => v !== def.size[a]) ? [{ op: 'set', size: room }] : []);

/** Puts a part where it is wanted, or as near as possible. The brick grows with it, to the right, back and up. */
export function placePart(def: BrickDef, part: Part, wanted: Vec3, more: Partial<Part> = {}): BrickOp[] {
  const size = more.size ?? part.size;
  const pos = wanted.map((v, a) => Math.max(0, Math.min(most(a) - size[a], v))) as Vec3;
  return [...growth(def, roomFor(def, pos, size)), { op: 'set_part', id: part.id, set: { ...more, ...(pos.some((v, a) => v !== part.pos[a]) || more.size ? { pos } : {}) } }];
}

/** Pulls one side outwards by so many steps. */
export function pullSide(def: BrickDef, part: Part, axis: 0 | 1 | 2, side: 0 | 1, steps: number): BrickOp[] {
  const pos: Vec3 = [...part.pos];
  const size: Vec3 = [...part.size];
  if (side) size[axis] = Math.max(1, Math.min(most(axis) - pos[axis], size[axis] + steps));
  else {
    const low = Math.max(0, Math.min(pos[axis] + size[axis] - 1, pos[axis] - steps));
    size[axis] += pos[axis] - low;
    pos[axis] = low;
  }
  return [...growth(def, roomFor(def, pos, size)), { op: 'set_part', id: part.id, set: { pos, size } }];
}

/** A quarter turn about its middle. */
export function turnPart(def: BrickDef, part: Part, quarter: 1 | 3): BrickOp[] {
  const size: Vec3 = [part.size[1], part.size[0], part.size[2]];
  const middle = (a: 0 | 1) => Math.ceil(part.pos[a] + part.size[a] / 2) - Math.ceil(size[a] / 2);
  return placePart(def, part, [middle(0), middle(1), part.pos[2]], { turn: addTurns(part.turn ?? 0, quarter as Turn), size });
}

/** A new part: the whole box at first, later on top of the chosen or the highest one. */
export function addShape(def: BrickDef, kind: PartKind, under: Part | undefined): BrickOp[] {
  if (!def.parts.length) {
    const part = { kind, pos: [0, 0, 0] as Vec3, size: def.size.map((s, a) => s * STEPS[a]) as Vec3, color: 'main' };
    return [{ op: 'add_part', part }];
  }
  const top = (p: Part) => p.pos[2] + p.size[2];
  const base = under ?? def.parts.reduce((a, b) => (top(b) > top(a) ? b : a));
  const size: Vec3 = kind === 'arch' ? [4, 2, 2] : [2, 2, 2];
  const pos = base.pos.map((p, a) => (a === 2 ? top(base) : Math.max(0, Math.floor((p + base.size[a] / 2 - size[a] / 2) / 2) * 2))) as Vec3;
  for (const a of [0, 1, 2]) pos[a] = Math.min(pos[a], most(a) - size[a]);
  return [...growth(def, roomFor(def, pos, size)), { op: 'add_part', part: { kind, pos, size, color: 'accent' } }];
}

/** A copy beside the part, or where there is room for it. */
export function copyOps(def: BrickDef, part: Part): BrickOp[] {
  const fits = (by: Vec3) => part.pos.every((p, a) => p + by[a] + part.size[a] <= most(a) && p + by[a] >= 0);
  const [w, d, h] = part.size;
  const by = ([[w, 0, 0], [-w, 0, 0], [0, d, 0], [0, -d, 0], [0, 0, h], [0, 0, -h]] as Vec3[]).find(fits) ?? [0, 0, 0];
  const pos = part.pos.map((p, a) => p + by[a]) as Vec3;
  return [...growth(def, roomFor(def, pos, part.size)), { op: 'copy_part', id: part.id, by }];
}

/** Makes the box as small as the parts allow, or nothing if it is already. */
export function shrinkOps(def: BrickDef): BrickOp[] {
  if (!def.parts.length) return [];
  const low = [0, 1, 2].map((a) => Math.floor(Math.min(...def.parts.map((p) => p.pos[a])) / STEPS[a]) * STEPS[a]);
  const size = [0, 1, 2].map((a) => Math.ceil((Math.max(...def.parts.map((p) => p.pos[a] + p.size[a])) - low[a]) / STEPS[a])) as Vec3;
  const moved = low.some(Boolean) ? def.parts.map((p): BrickOp => ({ op: 'set_part', id: p.id, set: { pos: p.pos.map((v, a) => v - low[a]) as Vec3 } })) : [];
  return size.some((v, a) => v !== def.size[a]) ? [...moved, { op: 'set', size }] : moved;
}
