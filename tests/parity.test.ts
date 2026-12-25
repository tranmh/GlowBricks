import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js';
import { afterAll, afterEach, describe, expect, it } from 'vitest';
import WebSocket from 'ws';
import { z } from 'zod';
import {
  applyBrickOps,
  applyBuildOps,
  applyStoryOps,
  COMMAND_NAMES,
  COMMAND_USES,
  docDigest,
  EXAMPLE_OPS,
  type BrickDef,
  type BuildDef,
  type CommandArgs,
  type CommandName,
  type DocChange,
  type DocKind,
  type DocTypes,
  type ServerMessage,
  type StoryDef,
} from '../src/engine/index.js';
import { COMMANDS } from '../src/server/commands.js';
import { loadConfig } from '../src/server/config.js';
import { startServer } from '../src/server/http.js';
import { DATA_KEY } from '../src/server/mcp.js';
import { Workbench } from '../src/server/state.js';

const tmp = mkdtempSync(join(tmpdir(), 'glowbricks-parity-'));
afterAll(() => rmSync(tmp, { recursive: true, force: true }));
const cleanups: (() => unknown)[] = [];
afterEach(async () => {
  for (const cleanup of cleanups.splice(0).reverse()) await cleanup();
});

const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2, 3]);

type Line = { [K in CommandName]: [K, CommandArgs[K]] }[CommandName];
/** Marks a command that must be refused, by both in the same words. */
const refused = (...line: Line) => ({ line, refused: true });
const does = (...line: Line) => ({ line, refused: false });

const brickJson = { name: 'Lamp', size: [1, 1, 2], color: 'gold', accent: 'white', parts: [{ id: 'a', kind: 'box', pos: [0, 0, 0], size: [2, 2, 2], color: 'main', glow: 0.5 }] } satisfies Omit<BrickDef, 'id'>;
const buildJson = { name: 'Import', pieces: [{ id: 'p1', brick: 'block-2x2', pos: [3, 1, 0], color: 'red' }] } satisfies Omit<BuildDef, 'id'>;
const camera = { target: [0, 0, 4], yaw: 10, pitch: 20, distance: 20 } satisfies StoryDef['scenes'][0]['camera'];
const storyJson = {
  name: 'Tale',
  scenes: [{ backdrop: 'day', lights: 1, caption: 'Hi.', camera, actors: [{ id: 'a', brick: 'block-1x1', at: [0, 0, 0] }], actions: [] }],
} satisfies Omit<StoryDef, 'id'>;

/** Two walls with a tile on them, one wrong part, and one that is tilted. */
const ldraw = `0 FILE main.ldr
0 Two walls
1 4 40 0 0 1 0 0 0 1 0 0 0 1 wall.ldr
1 4 -40 0 0 1 0 0 0 1 0 0 0 1 wall.ldr
1 15 0 -32 0 1 0 0 0 1 0 0 0 1 973.dat
1 15 0 -80 0 0.7 0 0.7 0 1 0 -0.7 0 0.7 3005.dat
0 FILE wall.ldr
0 Wall piece
1 16 0 0 0 1 0 0 0 1 0 0 0 1 3001.dat
1 16 0 -24 0 1 0 0 0 1 0 0 0 1 3001.dat
0 !GLOWBRICKS {"glow":0.5}
1 14 0 -32 0 1 0 0 0 1 0 0 0 1 3068b.dat
`;

/** Every command, and every op of the edit commands. */
const SESSION = [
  // A brick, from nothing to the library.
  does('get_viewer_url', {}),
  does('open_brick', {}),
  does('edit_brick', {
    ops: [
      { op: 'set', name: 'Blinky', size: [2, 2, 3], color: 'teal', accent: 'yellow' },
      { op: 'add_part', part: { kind: 'box', pos: [0, 0, 0], size: [4, 4, 2], color: 'main' } },
      { op: 'add_part', part: { id: 'eye', kind: 'dome', pos: [0, 0, 2], size: [2, 2, 1], color: 'accent', glow: 1 } },
    ],
    view: true,
  }),
  does('edit_brick', { ops: [{ op: 'copy_part', id: 'eye', by: [2, 2, 0] }, { op: 'set_part', id: 'eye', set: { color: 'red' } }], expect_revision: 3 }),
  does('edit_brick', { ops: [{ op: 'remove_part', id: 'eye' }] }),
  refused('edit_brick', { ops: [{ op: 'remove_part', id: 'eye' }] }),
  refused('edit_brick', { ops: [{ op: 'set', name: 'Late' }], expect_revision: 2 }),
  does('undo', { kind: 'brick' }),
  does('redo', { kind: 'brick' }),
  does('undo', { kind: 'brick' }),
  refused('undo', { kind: 'build' }),
  does('save_brick', {}),
  does('get_brick', {}),
  does('get_brick', { id: 'blinky' }),
  does('open_brick', { brick: brickJson }),
  does('save_brick', { name: 'Lamp two' }),
  does('open_brick', { id: 'block-2x4' }),
  refused('open_brick', { id: 'nope' }),
  does('save_brick', { name: 'Spare' }),
  does('list_bricks', {}),
  does('delete_brick', { id: 'spare' }),

  // A build with it.
  does('open_build', {}),
  does('edit_build', { ops: [...EXAMPLE_OPS], view: true }),
  does('edit_build', {
    ops: [
      { op: 'add', brick: 'blinky', at: [10, 0], glow: 0.4, id: 'b' },
      { op: 'repeat', pieces: ['b'], count: 2, by: [0, 3, 0] },
      { op: 'fill', brick: 'block-1x2', from: [14, 0, 0], to: [17, 1, 3], color: 'pink' },
      { op: 'move', pieces: ['b'], by: [0, -1, 0] },
      { op: 'turn', pieces: ['b'], quarter: 1 },
      { op: 'paint', pieces: { box: { from: [14, 0, 0], to: [17, 1, 0] } }, color: 'navy', effect: 'pulse', glow: 1, glowColor: 'cyan' },
      { op: 'add', brick: 'block-1x1', at: [20, 0, 0], id: 'x' },
      { op: 'replace', pieces: ['x'], brick: 'lamp-two' },
    ],
  }),
  does('edit_build', { ops: [{ op: 'step', pieces: ['x', 'tree'], step: 0 }] }),
  refused('edit_build', { ops: [{ op: 'remove', pieces: ['x'] }, { op: 'add', brick: 'block-1x1', at: [0, 0, 0] }] }),
  does('extract_build', { pieces: { box: { from: [14, 0, 0], to: [17, 1, 3] } }, name: 'Wall' }),
  refused('extract_build', { pieces: ['x'], name: 'Wall' }),
  refused('save_build', {}),
  does('save_build', { name: 'House' }),
  refused('delete_brick', { id: 'blinky' }),
  refused('delete_build', { id: 'wall' }),
  does('get_build', {}),

  // A bigger one with that.
  does('open_build', {}),
  does('edit_build', { ops: [{ op: 'add', build: 'house', at: [0, 0] }, { op: 'add', build: 'wall', at: [0, 12], rot: 1, id: 'w' }, { op: 'add', build: 'wall', at: [30, 12], id: 'v' }] }),
  does('edit_build', { ops: [{ op: 'ungroup', pieces: ['v'] }, { op: 'remove', pieces: { box: { from: [30, 12, 0], to: [40, 20, 0] } } }] }),
  does('edit_build', { ops: [{ op: 'steps', steps: 'auto' }, { op: 'set', name: 'Old town', description: 'Two walls.' }] }),
  does('save_build', { name: 'Town' }),
  refused('edit_build', { ops: [{ op: 'add', build: 'town', at: [0, 50] }] }),
  does('get_snapshot', { kind: 'build', id: 'town', view: 'text' }),
  does('open_build', { id: 'wall' }),
  does('edit_build', { ops: [{ op: 'add', brick: 'tile-1x1', at: [0, 0] }] }),
  does('save_build', {}),
  does('open_build', { build: buildJson }),
  does('get_build', { id: 'town' }),
  does('list_builds', {}),

  // From and for other programs.
  does('export_ldraw', { id: 'town' }),
  does('export_ldraw', {}),
  refused('export_ldraw', { id: 'nope' }),
  refused('import_ldraw', {}),
  refused('import_ldraw', { text: ldraw, file: 'x' }),
  refused('import_ldraw', { file: '../../workbench.json' }),
  refused('import_ldraw', { text: 'no bricks' }),
  does('import_ldraw', { text: ldraw, name: 'From elsewhere' }),
  does('undo', { kind: 'build' }),

  // A story with both.
  does('open_story', {}),
  does('edit_story', {
    ops: [
      { op: 'set', name: 'Moving day', description: 'A house moves.' },
      { op: 'add_scene', scene: { caption: 'A house.', backdrop: 'day' } },
      { op: 'add_actor', scene: 0, actor: { id: 'h', build: 'house', at: [0, 0, 0] } },
      { op: 'add_actor', scene: 0, actor: { id: 'l', brick: 'lamp-two', at: [9, 0, 0] } },
      { op: 'add_action', scene: 0, action: { actor: 'h', at: 0, do: 'move', to: [5, 0, 0] } },
      { op: 'add_action', scene: 0, action: { actor: 'h', at: 1, do: 'say', text: 'Bye' } },
      { op: 'set_action', scene: 0, index: 1, action: { actor: 'l', at: 1, do: 'glow', to: 1 } },
      { op: 'set_actor', scene: 0, id: 'l', set: { scale: 2, color: 'gold', accent: '#112233' } },
      { op: 'add_scene', continue: true, scene: { caption: 'It moved.' } },
      { op: 'set_scene', scene: 1, set: { lights: 0.1, title: 'Night' } },
      { op: 'move_scene', from: 1, to: 0 },
    ],
    view: true,
  }),
  refused('edit_story', { ops: [{ op: 'set_actor', scene: 1, id: 'h', set: { color: 'red' } }] }),
  does('edit_story', { ops: [{ op: 'remove_action', scene: 1, index: 1 }, { op: 'remove_actor', scene: 1, id: 'l' }] }),
  does('edit_story', { ops: [{ op: 'remove_scene', scene: 0 }] }),
  does('undo', { kind: 'story' }),
  does('save_story', {}),
  refused('delete_build', { id: 'house' }),
  does('get_story', {}),
  does('open_story', { story: storyJson }),
  does('save_story', { name: 'Short' }),
  does('list_stories', {}),

  // The player.
  does('set_options', { lights: 0.08, loop: true, stepSeconds: 20 }),
  refused('set_options', { stepSeconds: 1 }),
  does('play', { kind: 'story', id: 'moving-day', scene: 1 }),
  does('control_player', { action: 'pause' }),
  does('get_snapshot', { kind: 'story', id: 'moving-day', view: 'both', scene: 1, time: 1.5 }),
  does('get_snapshot', { kind: 'story', view: 'png', scene: 0, time: 1, angle: 'camera', lights: 0.08 }),
  refused('get_snapshot', { kind: 'build', view: 'png', angle: 'camera' }),
  does('play', { kind: 'build', id: 'town', mode: 'steps' }),
  does('control_player', { action: 'next' }),
  does('get_snapshot', { view: 'text' }),
  does('get_snapshot', { kind: 'brick', id: 'blinky', view: 'png', angle: 'iso' }),
  does('get_snapshot', { kind: 'build', step: 0, layer: 0, lights: 0.08 }),
  refused('get_snapshot', { kind: 'build', lights: 2 }),
  refused('control_player', { action: 'goto', to: 999 }),
  does('delete_story', { id: 'short' }),
  does('save_story', { name: 'Again' }),
  // It is on show, so that the player stops.
  does('delete_build', { id: 'town' }),
  does('set_options', {}),
];

interface Reply {
  text: string;
  data?: unknown;
  images?: { mimeType: string; data: string }[];
  ok: boolean;
}

async function launch(name: string) {
  const dataDir = join(tmp, name);
  let bench!: Workbench;
  const config = { ...loadConfig({ GLOWBRICKS_DATA_DIR: dataDir }), port: 0 };
  const server = await startServer(config, () => (bench = new Workbench(dataDir)));
  cleanups.push(server.close);

  const ws = new WebSocket(`${server.url.replace('http', 'ws')}/ws`);
  const messages: ServerMessage[] = [];
  const waiting = new Map<number, (reply: Reply) => void>();
  ws.on('message', (raw) => {
    const message = JSON.parse(String(raw)) as ServerMessage;
    messages.push(message);
    if (message.type === 'result') {
      waiting.get(message.id)!(message.ok ? { ok: true, text: message.text, data: message.data, ...(message.images ? { images: message.images } : {}) } : { ok: false, text: message.error });
    }
    if (message.type === 'shot') void fetch(`${server.url}/api/shot/${message.id}`, { method: 'POST', body: PNG });
  });
  await new Promise((done, fail) => ws.once('open', done).once('error', fail));

  let last = 0;
  const viaPage = (command: string, args: unknown) =>
    new Promise<Reply>((done) => {
      waiting.set(++last, done);
      ws.send(JSON.stringify({ type: 'cmd', id: last, name: command, args }));
    });

  const client = new Client({ name: 'parity', version: '1' });
  await client.connect(new StreamableHTTPClientTransport(new URL(`${server.url}/mcp`)));
  cleanups.push(() => client.close());
  const viaMcp = async (command: string, args: unknown): Promise<Reply> => {
    const result = await client.callTool({ name: command, arguments: args as Record<string, unknown> });
    const [content, image] = result.content as { type: string; text: string; data: string; mimeType: string }[];
    return { ok: !result.isError, text: content.text, ...(result.isError ? {} : { data: result._meta?.[DATA_KEY] }), ...(image ? { images: [{ mimeType: image.mimeType, data: image.data }] } : {}) };
  };

  /** Everything that the server has at the end, on disk and in memory. */
  const everything = () => {
    const files = Object.fromEntries(
      ['bricks', 'builds', 'stories'].flatMap((dir) =>
        existsSync(join(dataDir, dir)) ? readdirSync(join(dataDir, dir)).map((f) => [`${dir}/${f}`, readFileSync(join(dataDir, dir, f), 'utf8')]) : [],
      ),
    );
    return { files, bench: JSON.parse(JSON.stringify(bench.export())), library: bench.library, player: { ...bench.player.state, positionMs: 0 } };
  };
  return { server, client, messages, viaPage, viaMcp, everything, lib: () => bench.lib };
}

/** The same without the times at which things were saved. */
const timeless = <T>(value: T): T => JSON.parse(JSON.stringify(value).replace(/"savedAt":\d+/g, '"savedAt":0')) as T;

/** Takes out what must differ: the port, who did it, when it was saved, and how long the player has been running. */
const plain = (reply: Reply): Reply =>
  JSON.parse(JSON.stringify(reply).replace(/127\.0\.0\.1:\d+/g, 'HOST').replace(/"positionMs":\d+/g, '"positionMs":0').replace(/"savedAt":\d+/g, '"savedAt":0').replace(/: Claude (\w)/g, (_, c: string) => `: ${c.toUpperCase()}`));

describe('parity of pages and MCP clients', () => {
  it('offers exactly the commands as tools, with the same schemas', async () => {
    const { client } = await launch('tools');
    const { tools } = await client.listTools();
    expect(tools.map((t) => t.name).sort()).toEqual([...COMMAND_NAMES].sort());
    expect(Object.keys(COMMANDS).sort()).toEqual([...COMMAND_NAMES].sort());
    for (const { name, inputSchema, description } of tools) {
      const command = COMMANDS[name as CommandName];
      expect(inputSchema, name).toEqual(JSON.parse(JSON.stringify(z.toJSONSchema(command.input as z.ZodType, { io: 'input' }))));
      expect(inputSchema.type).toBe('object');
      expect(description).toBe(command.description);
      // What some clients cut off.
      expect(description!.length, name).toBeLessThanOrEqual(2048);
    }
  });

  it('covers every command and every op in the session below', () => {
    const uses = new Set<string>();
    for (const { line, refused } of SESSION) {
      if (refused) continue;
      const [name, args] = line;
      uses.add(name);
      if ('ops' in args) for (const { op } of args.ops) uses.add(`${name}:${op}`);
    }
    expect([...uses].sort()).toEqual([...COMMAND_USES].sort());
  });

  it('gives the same results and the same workbench over a WebSocket and over MCP', async () => {
    const page = await launch('page');
    const mcp = await launch('mcp');
    for (const [i, { line, refused }] of SESSION.entries()) {
      const [name, args] = line;
      const label = `${i}: ${name} ${JSON.stringify(args).slice(0, 200)}`;
      const a = plain(await page.viaPage(name, args));
      const b = plain(await mcp.viaMcp(name, args));
      expect(a.ok, `${label}\n${a.text}`).toBe(!refused);
      if (!refused) expect(a.data, label).toBeDefined();
      expect(b, label).toEqual(a);
      // Both get the picture that the open page has drawn.
      const wanted = !refused && name === 'get_snapshot' && args.view !== 'text';
      expect(a.images, label).toEqual(wanted ? [{ mimeType: 'image/png', data: PNG.toString('base64') }] : undefined);
    }
    const [a, b] = [timeless(page.everything()), timeless(mcp.everything())];
    expect(b).toEqual(a);
    expect(Object.keys(a.files).sort()).toEqual([
      'bricks/blinky.json', 'bricks/lamp-two.json', 'builds/house.json', 'builds/wall-piece-red.json', 'builds/wall.json', 'stories/again.json', 'stories/moving-day.json',
    ]);
    expect(a.bench.brick!.revision).toBeGreaterThan(5);

    // The pages were told the same as well.
    const told = ({ messages }: typeof page) =>
      messages.filter((m) => m.type === 'doc' || m.type === 'library').map((m) => (m.type === 'doc' ? { ...m, by: '', undoLabel: m.undoLabel?.replace(/^Claude /, '').toLowerCase() } : m));
    await expect.poll(() => told(mcp).length).toBe(told(page).length);
    expect(timeless(told(mcp))).toEqual(timeless(told(page)));
  }, 30_000);

  it('sends changes from which a page can follow every working copy', async () => {
    const { messages, viaMcp, lib } = await launch('replica');
    const copies = new Map<DocKind, { doc: DocTypes[DocKind]; revision: number }>();
    let replayed = 0;
    const follow = () => {
      for (const message of messages.splice(0)) {
        if (message.type !== 'doc') continue;
        const change = message as DocChange;
        if (change.doc) {
          copies.set(change.kind, { doc: change.doc, revision: change.revision });
          continue;
        }
        const copy = copies.get(change.kind)!;
        expect(change.prev).toBe(copy.revision);
        const options = { lastId: change.lastId };
        const doc =
          change.kind === 'brick' ? applyBrickOps(copy.doc as BrickDef, change.ops, options).item
          : change.kind === 'build' ? applyBuildOps(copy.doc as BuildDef, change.ops, lib(), options).item
          : applyStoryOps(copy.doc as StoryDef, change.ops, lib()).item;
        expect(docDigest(doc)).toBe(change.digest);
        copies.set(change.kind, { doc, revision: change.revision });
        replayed++;
      }
    };
    for (const { line } of SESSION) {
      await viaMcp(line[0], line[1]);
      // The library is that of the moment, as in a page.
      const kind = line[0].split('_')[1] as DocKind;
      if (line[0].startsWith('edit_')) await expect.poll(() => (follow(), copies.get(kind)?.revision)).toBe(((await viaMcp(`get_${kind}`, {})).data as { revision: number }).revision);
      else follow();
    }
    expect(replayed).toBeGreaterThan(10);
  }, 30_000);

  it('has no other way to change something in the WebSocket handler', () => {
    const source = readFileSync(new URL('../src/server/http.ts', import.meta.url), 'utf8');
    const used = new Set([...source.matchAll(/\bbench!?\.(\w+(?:\.\w+)?)/g)].map((m) => m[1]));
    expect([...used].sort()).toEqual([
      // Listening and life cycle, what is sent to pages, and the two sensors.
      ...['off', 'on', 'startTimers', 'stopTimers'],
      ...['fullChange', 'library', 'player.state'],
      // An LDraw file goes out, or waits until import_ldraw reads it.
      ...['lib.build', 'uploads.add'],
      ...['player.narrate', 'player.silence'],
    ].sort());
    // One place each: pages here, MCP clients in mcp.ts.
    expect(source.match(/runCommand\(/g)).toHaveLength(1);
    const mcp = readFileSync(new URL('../src/server/mcp.ts', import.meta.url), 'utf8');
    expect(mcp.match(/runCommand\(\{/g)).toHaveLength(1);
    expect(mcp).not.toMatch(/bench\./);
  });
});
