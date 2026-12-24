import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const BRANDS = /lego|duplo|minifig/i;
/** The one line that may name the company, once, in README.md. */
const DISCLAIMER = 'GlowBricks is not affiliated with, sponsored or endorsed by the LEGO Group.';
const BINARY = /\.(png|jpe?g|gif|webp|ico|woff2?)$/i;

/** All files under a path, or none if it does not exist (yet). */
function files(path: string): string[] {
  if (!existsSync(path)) return [];
  if (!statSync(path).isDirectory()) return [path];
  return readdirSync(path).flatMap((name) => files(join(path, name)));
}

/** Lines that name a brand, apart from the disclaimer in the README. */
function hits(file: string, text: string): string[] {
  let allowed = file === 'README.md' ? 1 : 0;
  return text.split('\n').flatMap((line, i) => {
    if (!BRANDS.test(line) || (line.trim() === DISCLAIMER && allowed-- > 0)) return [];
    return [`${file}:${i + 1}: ${line.trim()}`];
  });
}

describe('trademarks', () => {
  const found = ['src', 'README.md', 'docs'].flatMap((p) => files(join(ROOT, p)));

  it('are not used in the source, the README or the docs', () => {
    expect(found.length).toBeGreaterThan(10);
    const bad = found.flatMap((path) => {
      const name = relative(ROOT, path).replaceAll('\\', '/');
      return [
        ...(BRANDS.test(name) ? [`${name}: file name`] : []),
        ...(BINARY.test(name) ? [] : hits(name, readFileSync(path, 'utf8'))),
      ];
    });
    expect(bad).toEqual([]);
  });

  it('would be noticed', () => {
    expect(hits('src/a.ts', 'fine\nlike LEGO bricks')).toEqual(['src/a.ts:2: like LEGO bricks']);
    expect(hits('README.md', `# GlowBricks\n${DISCLAIMER}`)).toEqual([]);
    expect(hits('README.md', `${DISCLAIMER}\n${DISCLAIMER}`)).toHaveLength(1);
    expect(hits('docs/a.md', DISCLAIMER)).toHaveLength(1);
    expect(hits('README.md', `${DISCLAIMER} And minifigures.`)).toHaveLength(1);
  });
});
