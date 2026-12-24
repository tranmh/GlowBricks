/** An RGB triple, each channel 0-255. */
export type RGB = [number, number, number];

/** Anything accepted as a colour: `[r,g,b]` (0-255), `#rrggbb`, `#rgb` or a colour name. */
export type ColorInput = readonly [number, number, number] | readonly number[] | string;

export const COLOR_NAMES: Readonly<Record<string, string>> = {
  black: '#000000',
  off: '#000000',
  white: '#ffffff',
  gray: '#808080',
  grey: '#808080',
  red: '#ff0000',
  green: '#00ff00',
  blue: '#0000ff',
  yellow: '#ffff00',
  cyan: '#00ffff',
  magenta: '#ff00ff',
  orange: '#ff8000',
  purple: '#8000ff',
  violet: '#a040ff',
  pink: '#ff4090',
  gold: '#ffb400',
  lime: '#80ff00',
  teal: '#00a0a0',
  turquoise: '#20e0c0',
  navy: '#000080',
  brown: '#8b4513',
};

const channel = (v: number): number => (v > 0 ? (v < 255 ? Math.round(v) : 255) : 0);

function parseString(input: string): RGB | null {
  const s = input.trim().toLowerCase();
  const hex = Object.hasOwn(COLOR_NAMES, s) ? COLOR_NAMES[s] : s;
  const m = /^#?([0-9a-f]{6}|[0-9a-f]{3})$/.exec(hex);
  if (!m) return null;
  const h = m[1].length === 3 ? m[1].replace(/./g, '$&$&') : m[1];
  const n = parseInt(h, 16);
  return [n >> 16, (n >> 8) & 255, n & 255];
}

const cache = new Map<string, RGB>();

/** Like parseColor, but may return a shared array that must not be modified. */
export function resolveColor(input: ColorInput): Readonly<RGB> {
  if (typeof input === 'string') {
    let rgb = cache.get(input);
    if (!rgb) {
      const parsed = parseString(input);
      if (!parsed) {
        throw new Error(
          `Invalid colour "${input.slice(0, 40)}": use [r,g,b] (0-255), "#rrggbb" or one of ${Object.keys(COLOR_NAMES).join(', ')}`,
        );
      }
      if (cache.size > 2048) cache.clear();
      cache.set(input, (rgb = parsed));
    }
    return rgb;
  }
  if (Array.isArray(input) && input.length === 3) {
    return [channel(input[0]), channel(input[1]), channel(input[2])];
  }
  throw new Error('Invalid colour: expected [r,g,b] (0-255), "#rrggbb" or a colour name');
}

/** Parses any accepted colour to a fresh `[r,g,b]` of integers 0-255. Throws on invalid input. */
export function parseColor(input: ColorInput): RGB {
  const c = resolveColor(input);
  return [c[0], c[1], c[2]];
}

export function isColor(input: unknown): input is ColorInput {
  try {
    resolveColor(input as ColorInput);
    return true;
  } catch {
    return false;
  }
}

export function toHex(color: ColorInput): string {
  return '#' + resolveColor(color).map((c) => c.toString(16).padStart(2, '0')).join('');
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
