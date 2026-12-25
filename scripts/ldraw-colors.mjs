/**
 * Makes src/engine/ldraw/colors.ts from the colour definitions of the LDraw library.
 *
 *   LDRAWDIR=~/ldraw node scripts/ldraw-colors.mjs
 *
 * Only needed when the library has new colours: the table is checked in, and nothing reads the library at run time.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const { LDRAWDIR } = process.env;
if (!LDRAWDIR) throw new Error('Set LDRAWDIR to the folder of the LDraw library');
const TARGET = fileURLToPath(new URL('../src/engine/ldraw/colors.ts', import.meta.url));

/** What the parameters after the edge colour say. Without any it depends on the section of the file. */
function finishOf(rest, section) {
  const material = /\bMATERIAL (\w+)/.exec(rest)?.[1];
  if (material) return material.toLowerCase();
  if (/\bCHROME\b/.test(rest)) return 'chrome';
  if (/\bPEARLESCENT\b/.test(rest)) return 'pearl';
  if (/\bRUBBER\b/.test(rest)) return 'rubber';
  if (/\bMETAL\b/.test(rest)) return 'metal';
  if (/\bALPHA\b/.test(rest)) return 'transparent';
  return section === 'Solid' ? 'solid' : 'other';
}

let section = '';
let update = '';
const colors = [];
for (const line of readFileSync(join(LDRAWDIR, 'LDConfig.ldr'), 'utf8').split(/\r?\n/)) {
  update ||= /^0 !LDRAW_ORG Configuration UPDATE (\S+)/.exec(line)?.[1] ?? '';
  section = /^0 \/\/ LDraw (.+) Colours\s*$/.exec(line)?.[1] ?? section;
  const found = /^0 !COLOUR (\S+)\s+CODE\s+(\d+)\s+VALUE\s+#([0-9A-F]{6})\s+EDGE\s+#([0-9A-F]{6})(.*)$/i.exec(line);
  if (!found) {
    if (line.startsWith('0 !COLOUR')) throw new Error(`Cannot read: ${line}`);
    continue;
  }
  const [, name, code, value, edge, rest] = found;
  colors.push({ code: Number(code), name, value, edge, alpha: Number(/\bALPHA\s+(\d+)/.exec(rest)?.[1] ?? 255), finish: finishOf(rest, section) });
}
if (colors.length < 200) throw new Error(`Only ${colors.length} colours found`);
if (new Set(colors.map((c) => c.code)).size !== colors.length) throw new Error('A code occurs twice');
if (new Set(colors.map((c) => c.name.toLowerCase())).size !== colors.length) throw new Error('A name occurs twice');

const finishes = [...new Set(colors.map((c) => c.finish))];
const row = ({ code, name, value, edge, alpha, finish }) => `  [${code}, '${name}', 0x${value.toLowerCase()}, 0x${edge.toLowerCase()}, ${alpha}, '${finish}'],`;
writeFileSync(TARGET, `// Made by scripts/ldraw-colors.mjs from LDConfig.ldr of the LDraw library, update ${update}. Do not edit.
// The LDraw library is (c) its authors, https://www.ldraw.org, licensed under CC BY 4.0.

export type LdrawFinish = ${finishes.map((f) => `'${f}'`).join(' | ')};

export interface LdrawColor {
  code: number;
  /** As in LDConfig.ldr, with underscores. */
  name: string;
  /** 0xrrggbb. */
  rgb: number;
  edge: number;
  /** 255 is opaque. */
  alpha: number;
  /** 'solid' are the plain colours of bricks; 'other' is opaque too, but nothing that a brick should get by itself. */
  finish: LdrawFinish;
}

const TABLE: readonly (readonly [code: number, name: string, rgb: number, edge: number, alpha: number, finish: LdrawFinish])[] = [
${colors.map(row).join('\n')}
];

/** All colours in the order of LDConfig.ldr. */
export const LDRAW_COLORS: readonly LdrawColor[] = TABLE.map(([code, name, rgb, edge, alpha, finish]) => ({ code, name, rgb, edge, alpha, finish }));
`);
console.log(`${colors.length} colours: ${finishes.map((f) => `${colors.filter((c) => c.finish === f).length} ${f}`).join(', ')}`);
