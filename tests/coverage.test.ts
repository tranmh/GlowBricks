import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { BRICK_OPS, BUILD_OPS, COMMAND_NAMES, COMMAND_USES, STORY_OPS, type CommandUse } from '../src/engine/index.js';
import { uses as brick } from '../src/web/tabs/brick.uses.js';
import { uses as build } from '../src/web/tabs/build.uses.js';
import { uses as play } from '../src/web/tabs/play.uses.js';
import { uses as story } from '../src/web/tabs/story.uses.js';

// The editor can do everything that MCP can: each tab lists the commands and ops that it has a control for, and
// together they must be all that there are. Whether a control works is checked by scripts/e2e.mjs.

const TABS: Readonly<Record<string, readonly CommandUse[]>> = { play, build, brick, story };
const FOLDER = fileURLToPath(new URL('../src/web/tabs/', import.meta.url));
/** <tab>.ts and the files that belong to it, <tab>-*.ts. */
const sourceOf = (tab: string) =>
  readdirSync(FOLDER)
    .filter((file) => file === `${tab}.ts` || (file.startsWith(`${tab}-`) && file.endsWith('.ts')))
    .map((file) => readFileSync(FOLDER + file, 'utf8'))
    .join('\n');

/**
 * Whether the source has a call for this use, with the name written out:
 * client.cmd('open_brick', ...) or client.run('open_brick', ...), and for ops client.edit('brick', ...) with
 * op: 'add_part' somewhere.
 */
function hasCall(source: string, use: string): boolean {
  const code = source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
  const [command, op] = use.split(':');
  const kind = /^edit_(\w+)$/.exec(command)?.[1];
  const direct = new RegExp(`\\.(cmd|run)\\(\\s*'${command}'`).test(code);
  if (!kind) return direct;
  const edits = direct || new RegExp(`\\.edit\\(\\s*'${kind}'`).test(code);
  return edits && (op === undefined || new RegExp(`\\bop: '${op}'`).test(code));
}

describe('what the editor can do', () => {
  it('knows every command and every op', () => {
    expect(new Set(COMMAND_USES).size).toBe(COMMAND_USES.length);
    expect(COMMAND_USES).toHaveLength(COMMAND_NAMES.length + BRICK_OPS.length + BUILD_OPS.length + STORY_OPS.length);
  });

  it.each(Object.keys(TABS))('the %s tab has a call for everything that it lists', (tab) => {
    const source = sourceOf(tab);
    const listed = TABS[tab];
    expect(listed.filter((use) => !COMMAND_USES.includes(use))).toEqual([]);
    expect(listed.filter((use, i) => listed.indexOf(use) !== i)).toEqual([]);
    expect(listed.filter((use) => !hasCall(source, use))).toEqual([]);
  });

  it('notices calls and their absence', () => {
    const source = `
      // client.run('undo', { kind: 'brick' })
      client.edit('build', [{ op: 'turn', pieces, quarter: 1 }]);
      void client.run(
        'save_build', {});`;
    expect(['edit_build', 'edit_build:turn', 'save_build'].every((use) => hasCall(source, use))).toBe(true);
    expect(['edit_build:move', 'edit_brick', 'edit_brick:turn', 'undo', 'save'].some((use) => hasCall(source, use))).toBe(false);
  });

  it('the four tabs together offer every command and every op', () => {
    const offered = new Set(Object.values(TABS).flat());
    expect(COMMAND_USES.filter((use) => !offered.has(use))).toEqual([]);
  });
});
