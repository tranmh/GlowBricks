import { compileBrick } from '../brick.js';
import { DIRECT, isDirect, storedColor } from '../color.js';
import { archFrame, slopeRidge, studPart, turnSize } from '../parts.js';
import type { BrickDef, Color, Part, Vec3 } from '../types.js';
import { UNITS } from './parts.js';

/** LDraw units for a lattice step of a part: half a cell in x and y, a layer in z. */
const STEP: Readonly<Vec3> = [10, 10, 8];
/** Thickness of the thin end of a slope, as the page draws it. */
const LIP = 3;

/** At most four digits after the point, which is what the library has, and never "-0". */
export const num = (v: number): string => String(Math.round(v * 1e4) / 1e4 || 0);

/** A colour as LDraw files have it: a decimal code, or 0x2RRGGBB. */
export function colorText(color: Color): string {
  const n = storedColor(color);
  return isDirect(n) ? `0x2${(n - DIRECT).toString(16).toUpperCase().padStart(6, '0')}` : String(n);
}

type P2 = readonly [number, number];
/** From the frame of a part (x right, y back, z up, in LDraw units) to that of the file (y down, z back). */
type Map3 = (x: number, y: number, z: number) => Vec3;

/** Collects the lines of a part. */
class Lines {
  readonly out: string[] = [];
  color = '16';

  constructor(
    private readonly point: Map3,
    private readonly direction: Map3,
  ) {}

  /**
   * A primitive whose origin is put at `base` and whose x, y and z axis become `u`, `t` and `v`. The round ones have y as
   * their axis and are the same on both sides, so that `v` may be turned round where the primitive would be mirrored.
   */
  primitive(file: string, base: Vec3, u: Vec3, t: Vec3, v: Vec3): void {
    const [a, b] = [this.direction(...u), this.direction(...t)];
    let c = this.direction(...v);
    const det = a[0] * (b[1] * c[2] - b[2] * c[1]) - b[0] * (a[1] * c[2] - a[2] * c[1]) + c[0] * (a[1] * b[2] - a[2] * b[1]);
    if (det < 0) c = [-c[0], -c[1], -c[2]];
    const rows = [0, 1, 2].flatMap((i) => [a[i], b[i], c[i]]);
    this.out.push(`1 ${this.color} ${[...this.point(...base), ...rows].map(num).join(' ')} ${file}`);
  }

  private flat(type: 3 | 4, points: Vec3[]): void {
    this.out.push(`${type} ${this.color} ${points.flat().map(num).join(' ')}`);
  }

  /** Pulls a convex outline, counter-clockwise in u and v, along w. `at` must map u, v, w to a right-handed frame. */
  prism(outline: readonly P2[], length: number, at: Map3): void {
    const n = outline.length;
    const [bottom, top] = [0, length].map((w) => outline.map((p) => this.point(...at(...p, w))));
    // Counter-clockwise, seen from outside.
    const cap = (p: Vec3[]) => {
      for (let i = 1; i < n - 1; i += 2) {
        if (i + 2 < n) this.flat(4, [p[0], p[i], p[i + 1], p[i + 2]]);
        else this.flat(3, [p[0], p[i], p[i + 1]]);
      }
    };
    cap(top);
    cap([...bottom].reverse());
    // The sides are primitives, because those bring their edges along in the colour that belongs to their own: a line of type 2
    // here could only have that of the whole part. This one has all edges but the one at its -x, which the next side has.
    for (let i = 0; i < n; i++) {
      const [[a, b], [c, d]] = [outline[i], outline[(i + 1) % n]];
      const far = Math.hypot(c - a, d - b);
      const base = at((a + c) / 2, (b + d) / 2, length / 2);
      // Like a disc it faces against its y axis.
      this.primitive('rect3.dat', base, at((a - c) / 2, (b - d) / 2, 0), at((b - d) / far, (c - a) / far, 0), at(0, 0, length / 2));
    }
  }

  box([x, y, z]: Vec3, [w, d, h]: Vec3): void {
    this.primitive('box.dat', [x + w / 2, y + d / 2, z + h / 2], [w / 2, 0, 0], [0, 0, h / 2], [0, d / 2, 0]);
  }
}

/** Adds a part in its canonical frame (see parts.ts). `steps` is its size in lattice steps, before turning. */
function addShape(out: Lines, { kind, tip }: Pick<Part, 'kind' | 'tip'>, steps: Vec3): void {
  const [w, d, h] = steps.map((s, a) => s * STEP[a]);
  switch (kind) {
    case 'box':
      return out.box([0, 0, 0], [w, d, h]);
    case 'wedge':
      return out.prism([[0, 0], [w, 0], [0, d]], h, (x, y, z) => [x, y, z]);
    case 'slope': {
      const flat = d - slopeRidge(steps[1], tip) * STEP[1];
      const lip = Math.min(LIP, h / 2);
      const outline: P2[] =
        tip === 'down'
          ? [[0, h - lip], [flat, 0], [d, 0], [d, h], [0, h]]
          : [[0, 0], [d, 0], [d, h], [flat < d ? flat : d - 2.5, h], [0, lip]];
      const sides = outline.filter((p, i) => p[0] !== outline.at(i - 1)![0] || p[1] !== outline.at(i - 1)![1]);
      return out.prism(sides, w, (y, z, x) => [x, y, z]);
    }
    case 'arch': {
      const frame = archFrame(steps[0], steps[2]);
      const pillar = frame.pillar * STEP[0];
      const top = h - frame.lintel * STEP[2];
      if (w <= 2 * pillar || top <= 0) return out.box([0, 0, 0], [w, d, h]);
      out.box([0, 0, 0], [pillar, d, top]);
      out.box([w - pillar, 0, 0], [pillar, d, top]);
      return out.box([0, 0, top], [w, d, h - top]);
    }
    default: {
      // The base, and the way from there to the tip: up, down or to the front.
      const side = tip === 'side';
      const [base, t]: [Vec3, Vec3] = side
        ? [[w / 2, d, h / 2], [0, -d, 0]]
        : [[w / 2, d / 2, tip === 'down' ? h : 0], [0, 0, tip === 'down' ? -h : h]];
      const u: Vec3 = [w / 2, 0, 0];
      const v: Vec3 = side ? [0, 0, h / 2] : [0, d / 2, 0];
      const far: Vec3 = [base[0] + t[0], base[1] + t[1], base[2] + t[2]];
      const back: Vec3 = [-t[0], -t[1], -t[2]];
      const half = (p: Vec3): Vec3 => [p[0] / 2, p[1] / 2, p[2] / 2];
      out.primitive('4-4edge.dat', base, u, t, v);
      if (kind === 'ring') {
        for (const [at, inwards] of [[base, t], [far, back]] as const) out.primitive('4-4ring1.dat', at, half(u), inwards, half(v));
        out.out.push('0 BFC INVERTNEXT');
        out.primitive('4-4cyli.dat', base, half(u), t, half(v));
      } else {
        // A disc faces against its y axis.
        out.primitive('4-4disc.dat', base, u, t, v);
      }
      if (kind === 'cone') return out.primitive('4-4con0.dat', base, u, t, v);
      if (kind === 'dome') return out.primitive('4-8sphe.dat', base, u, t, v);
      if (kind === 'cylinder') out.primitive('4-4disc.dat', far, u, back, v);
      out.primitive('4-4edge.dat', far, u, back, v);
      return out.primitive('4-4cyli.dat', base, u, t, v);
    }
  }
}

/**
 * The lines that draw a brick with the primitives of the LDraw library. Its origin is in the middle of the top, as that
 * of most parts there. The main colour stays open (16); that of the accent is `accent`.
 */
export function drawBrick(def: BrickDef, accent: Color): string[] {
  const [w, d, h] = def.size.map((s, a) => s * UNITS[a]);
  const toFile: Map3 = (x, y, z) => [x - w / 2, h - z, y - d / 2];
  const text = (color: Part['color']) => (color === 'main' ? '16' : colorText(color === 'accent' ? accent : color));
  const lines: string[] = [];
  for (const part of def.parts) {
    const turn = part.turn ?? 0;
    const size = turnSize(part.size, turn);
    const [c, s] = [[1, 0], [0, 1], [-1, 0], [0, -1]][turn];
    const [px, py, pz] = part.pos.map((v, a) => v * STEP[a]);
    // The canonical box is turned about its middle, so that it fills the box as placed.
    const [mx, my] = [px + (part.size[0] * STEP[0]) / 2, py + (part.size[1] * STEP[1]) / 2];
    const out = new Lines(
      (x, y, z) => {
        const [u, v] = [x - (size[0] * STEP[0]) / 2, y - (size[1] * STEP[1]) / 2];
        return toFile(mx + u * c - v * s, my + u * s + v * c, pz + z);
      },
      (x, y, z) => [x * c - y * s, -z, x * s + y * c],
    );
    out.color = text(part.color);
    addShape(out, part, size);
    lines.push(...out.out);
  }
  for (const stud of compileBrick(def).studs) {
    const [x, y, z] = toFile((stud[0] + 0.5) * UNITS[0], (stud[1] + 0.5) * UNITS[1], (stud[2] + 1) * UNITS[2]);
    lines.push(`1 ${text(studPart(def, stud).color)} ${num(x)} ${num(y)} ${num(z)} 1 0 0 0 1 0 0 0 1 stud.dat`);
  }
  return lines;
}
