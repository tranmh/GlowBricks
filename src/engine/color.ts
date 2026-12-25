import { LDRAW_COLORS, type LdrawColor } from './ldraw/colors.js';
import type { Color } from './types.js';

/** An RGB triple, each channel 0-255. */
export type RGB = [number, number, number];

/** Anything accepted as a colour: an LDraw code or name, a direct colour, `#rrggbb`, `#rgb` or `[r,g,b]` (0-255). */
export type ColorInput = Color | readonly number[];

/** As in LDraw files, a colour that has no code is this number plus 0xrrggbb. Old models have such colours. */
export const DIRECT = 0x2000000;
export const isDirect = (color: number): boolean => color >= DIRECT && color <= DIRECT + 0xffffff;

/** "The colour of the whole part" and "its edge": they say nothing about a brick of its own, so that none can have them. */
const INHERITED: ReadonlySet<number> = new Set([16, 24]);
const isInherited = (input: unknown): boolean =>
  typeof input === 'string' && !/^\s*\d+\s*$/.test(input)
    ? LDRAW_COLORS.some((c) => INHERITED.has(c.code) && plainName(c.name) === plainName(input))
    : (typeof input === 'number' || typeof input === 'string') && INHERITED.has(Number(input));
const byCode = new Map(LDRAW_COLORS.filter((c) => !INHERITED.has(c.code)).map((c) => [c.code, c]));

/**
 * Short names that GlowBricks has always known, with the LDraw colour that comes closest to what each one means. A name
 * that LDraw has as well means what it means there.
 */
export const COLOR_NAMES: Readonly<Record<string, number>> = {
  black: 0,
  off: 0,
  white: 15,
  gray: 71,
  grey: 71,
  red: 4,
  green: 2,
  blue: 1,
  yellow: 14,
  cyan: 322,
  magenta: 26,
  orange: 25,
  purple: 22,
  violet: 110,
  pink: 13,
  gold: 191,
  lime: 27,
  teal: 3,
  turquoise: 11,
  navy: 272,
  brown: 6,
};

/**
 * What the short names meant before there were codes. They still do for light, which is no plastic: it can have any
 * colour, and that of a lamp is brighter than that of a brick.
 */
const LIGHT_NAMES: Readonly<Record<keyof typeof COLOR_NAMES, number>> = {
  black: 0x000000, off: 0x000000, white: 0xffffff, gray: 0x808080, grey: 0x808080, red: 0xff0000, green: 0x00ff00,
  blue: 0x0000ff, yellow: 0xffff00, cyan: 0x00ffff, magenta: 0xff00ff, orange: 0xff8000, purple: 0x8000ff,
  violet: 0xa040ff, pink: 0xff4090, gold: 0xffb400, lime: 0x80ff00, teal: 0x00a0a0, turquoise: 0x20e0c0,
  navy: 0x000080, brown: 0x8b4513,
};

/** LDraw colours that go well together, for the page to offer first. */
export const PICKER_CODES: readonly number[] = [4, 25, 191, 14, 27, 10, 2, 3, 322, 1, 272, 22, 30, 26, 5, 29, 70, 84, 19, 15, 71, 72, 0];
/** Those and more colours that are common for bricks. Hex values become one of these, and Claude is told about them. */
export const COMMON_CODES: readonly number[] = [
  ...PICKER_CODES, 320, 484, 226, 330, 288, 378, 323, 321, 73, 212, 379, 31, 13, 308, 28, 78, 151,
];

/** Case, spaces, hyphens and underscores do not matter in a name. */
const plainName = (name: string): string => name.toLowerCase().replace(/[\s_-]+/g, '');
const byName = new Map([...Object.entries(COLOR_NAMES), ...[...byCode.values()].map((c) => [c.name, c.code] as const)].map(([name, code]) => [plainName(name), code]));

/** The definition of an LDraw code; undefined for a direct colour, for 16 and 24, and for a number that is no colour. */
export const ldrawColor = (color: Color): LdrawColor | undefined => (typeof color === 'number' ? byCode.get(color) : undefined);

const channel = (v: number): number => (v > 0 ? (v < 255 ? Math.round(v) : 255) : 0);
const isNumber = (v: number): boolean => byCode.has(v) || (Number.isInteger(v) && isDirect(v));

function parseString(input: string): number | null {
  const s = input.trim().toLowerCase();
  const named = byName.get(plainName(s));
  if (named !== undefined) return named;
  // Digits are always a number, also if they could be hex. The form with 0x2 is that of LDraw files.
  if (/^\d+$/.test(s)) return isNumber(Number(s)) ? Number(s) : null;
  const m = /^(?:#|0x2(?=.{6}$))([0-9a-f]{6}|[0-9a-f]{3})$/.exec(s);
  if (!m) return null;
  return DIRECT + parseInt(m[1].length === 3 ? m[1].replace(/./g, '$&$&') : m[1], 16);
}

const parsed = new Map<string, number | null>();

/** The colour as a number, or null if it is none. */
function read(input: unknown): number | null {
  if (typeof input === 'number') return isNumber(input) ? input : null;
  if (typeof input === 'string') {
    let color = parsed.get(input);
    if (color === undefined) {
      if (parsed.size > 2048) parsed.clear();
      parsed.set(input, (color = parseString(input)));
    }
    return color;
  }
  if (Array.isArray(input) && input.length === 3 && input.every((v) => typeof v === 'number')) {
    const [r, g, b] = input.map(channel);
    return DIRECT + r * 0x10000 + g * 0x100 + b;
  }
  return null;
}

/** How many letters must change to get from one name to the other. */
function distance(a: string, b: string): number {
  let row = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) next.push(Math.min(next[j - 1] + 1, row[j] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)));
    row = next;
  }
  return row[b.length];
}

function nearestNames(input: string): string[] {
  const wanted = plainName(input.slice(0, 40));
  const score = ({ name }: LdrawColor): number => {
    const plain = plainName(name);
    return distance(wanted, plain) - (wanted.length > 2 && (plain.includes(wanted) || wanted.includes(plain)) ? 10 : 0);
  };
  // The plain colours come first in the table, and so among names that are equally near.
  return LDRAW_COLORS.filter((c) => byCode.has(c.code)).map((c) => [score(c), c.name] as const).sort((a, b) => a[0] - b[0]).slice(0, 5).map(([, name]) => name);
}

/** What to say about something that is not a colour. */
export function colorProblem(input: unknown): string {
  const what = `"${String(input).slice(0, 40)}"`;
  if (isInherited(input)) return `${what} stands for the colour of a whole part in LDraw files and cannot be the colour of a brick`;
  const near = typeof input === 'string' && /[a-z]/i.test(input) && !input.trim().startsWith('#') ? `. The nearest names are ${nearestNames(input).join(', ')}` : '';
  return `${what} is no colour: use an LDraw code such as 4, an LDraw name such as Dark_Red, or "#rrggbb"${near}`;
}

/**
 * The colour as a number, as whole documents keep it: a code, or a direct colour for hex and rgb. Throws if it is none.
 */
export function storedColor(input: ColorInput): number {
  const color = read(input);
  if (color === null) throw new Error(`Invalid colour: ${colorProblem(input)}`);
  return color;
}

const rgbs = new Map<number, Readonly<RGB>>();

/** Like parseColor, but may return a shared array that must not be modified. */
export function resolveColor(input: ColorInput): Readonly<RGB> {
  const color = storedColor(input);
  let rgb = rgbs.get(color);
  if (!rgb) {
    if (rgbs.size > 4096) rgbs.clear();
    const n = byCode.get(color)?.rgb ?? color - DIRECT;
    rgbs.set(color, (rgb = [n >> 16, (n >> 8) & 255, n & 255]));
  }
  return rgb;
}

/** Parses any accepted colour to a fresh `[r,g,b]` of integers 0-255. Throws on invalid input. */
export function parseColor(input: ColorInput): RGB {
  const c = resolveColor(input);
  return [c[0], c[1], c[2]];
}

export const isColor = (input: unknown): input is ColorInput => read(input) !== null;

export function toHex(color: ColorInput): string {
  return '#' + resolveColor(color).map((c) => c.toString(16).padStart(2, '0')).join('');
}

/** For people: 'Dark Red', or '#rrggbb' for a direct colour. */
export const colorName = (color: Color): string => ldrawColor(storedColor(color))?.name.replaceAll('_', ' ') ?? toHex(color);

/** Lightness and two colour axes in which equal distances look about equal. */
function oklab(rgb: Readonly<RGB>): RGB {
  const [r, g, b] = rgb.map((v) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4));
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ];
}

/** What the page and the bricks had before there were codes, with the code that is in its place now. */
const FORMER: readonly (readonly [code: number, ...rgbs: number[]])[] = [
  [0, 0x1c1f2b, 0x101018, 0x23252f, 0x2b2d3a],
  [1, 0x2f6bff, 0x2f7bff, 0x2f7de1],
  [2, 0x2f9e44, 0x43a047],
  [3, 0x16c3a8],
  [4, 0xe53935, 0xff2d55, 0xff2020, 0xff4b3a, 0xff3b30],
  [5, 0xff4f9a, 0xff4090],
  [10, 0x2fa84f, 0x8bd44a],
  [14, 0xffe53b, 0xffd000, 0xffcc00, 0xffd23a, 0xffd23c],
  [15, 0xf2f2f2, 0xf7f7f2],
  [18, 0xffd060],
  [19, 0xd9b27c, 0xfff2c0],
  [22, 0x8e44ff, 0xa040ff],
  [25, 0xfb7a00, 0xfb8c00],
  [27, 0x8bd93f],
  [28, 0xa1887f],
  [29, 0xffb3c7],
  [30, 0xd64bf0],
  [70, 0x8a5a34],
  [71, 0xa5adbd, 0xaab0c0],
  [72, 0x596175, 0x4a5164, 0x4a4f63],
  [84, 0xa9743f],
  [180, 0xc98a00],
  [191, 0xffc040],
  [272, 0x22308f],
  [322, 0x2ec4f1, 0x20c0e0, 0x20d8ff, 0x38d6ff],
  [351, 0xff5fa8],
  [402, 0xff5a00],
  [462, 0xff7a00],
  [484, 0xa0622d],
];
const EXACT: ReadonlyMap<number, number> = new Map([
  ...Object.entries(LIGHT_NAMES).map(([name, rgb]) => [rgb, COLOR_NAMES[name]] as const),
  // These count: what 'violet' and 'pink' looked like is not what LDraw means by the names.
  ...FORMER.flatMap(([code, ...values]) => values.map((rgb) => [rgb, code] as const)),
]);

const labs = (codes: readonly number[]) => codes.map((code) => ({ code, lab: oklab(resolveColor(code)) }));
const COMMON = labs(COMMON_CODES);
const NEUTRAL = labs([0, 72, 71, 151, 15]);
/** Below this distance from the grey axis one sees hardly any hue. */
const GREYISH = 0.03;
/** The lightness counts less than the hue: bricks are duller than pure colours, and a bright red should still be red. */
const LIGHTNESS = 0.3;
const snapped = new Map<number, number>();

/**
 * The LDraw code for whatever comes in as the colour of a brick: codes and names are what they are, and everything else
 * becomes the common colour that looks most like it. Throws if it is no colour.
 */
export function colorCode(input: ColorInput): number {
  const color = storedColor(input);
  if (!isDirect(color)) return color;
  let code = EXACT.get(color - DIRECT) ?? snapped.get(color);
  if (code === undefined) {
    const [l, a, b] = oklab(resolveColor(color));
    const grey = Math.hypot(a, b) < GREYISH;
    let least = Infinity;
    for (const { code: other, lab } of grey ? NEUTRAL : COMMON) {
      const away = LIGHTNESS * (l - lab[0]) ** 2 + (grey ? 0 : (a - lab[1]) ** 2 + (b - lab[2]) ** 2);
      if (away < least) [least, code] = [away, other];
    }
    if (snapped.size > 4096) snapped.clear();
    snapped.set(color, code!);
  }
  return code!;
}

/** The colour of light as a number. It is never changed to that of a brick, and the short names are as bright as ever. */
export function lightColor(input: ColorInput): number {
  const name = typeof input === 'string' ? plainName(input.trim()) : '';
  return Object.hasOwn(LIGHT_NAMES, name) ? DIRECT + LIGHT_NAMES[name] : storedColor(input);
}

/** HSV to RGB. All inputs are 0-1; the hue wraps (0 = red, 1/3 = green, 2/3 = blue). */
export function hsv(h: number, s = 1, v = 1): RGB {
  const hue = (h - Math.floor(h)) * 6;
  const sat = clamp(s);
  const val = clamp(v) * 255;
  return [hsvChannel(5 + hue, sat, val), hsvChannel(3 + hue, sat, val), hsvChannel(1 + hue, sat, val)];
}

function hsvChannel(n: number, sat: number, val: number): number {
  const k = n % 6;
  return Math.round(val * (1 - sat * Math.max(0, Math.min(k, 4 - k, 1)))) || 0;
}

/** Linear blend: k = 0 gives a, k = 1 gives b. */
export function mix(a: ColorInput, b: ColorInput, k: number): RGB {
  const p = resolveColor(a);
  const q = resolveColor(b);
  const u = clamp(k);
  return [
    Math.round(p[0] + (q[0] - p[0]) * u),
    Math.round(p[1] + (q[1] - p[1]) * u),
    Math.round(p[2] + (q[2] - p[2]) * u),
  ];
}

/** Multiplies the brightness of a colour by k (result clamped to 0-255). */
export function scale(color: ColorInput, k: number): RGB {
  const c = resolveColor(color);
  return [channel(c[0] * k), channel(c[1] * k), channel(c[2] * k)];
}

export function clamp(v: number, lo = 0, hi = 1): number {
  return v < lo ? lo : v > hi ? hi : v;
}

export function lerp(a: number, b: number, k: number): number {
  return a + (b - a) * k;
}
