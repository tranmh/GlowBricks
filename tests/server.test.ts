import { execFileSync, spawn, type ChildProcess } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, utimesSync, writeFileSync } from 'node:fs';
import http from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js';
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js';
import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import WebSocket from 'ws';
import {
  BUILTIN,
  createCatalog,
  DIRECT,
  exportLdraw,
  LIMITS,
  narrationKey,
  resolveBuild,
  sceneSeconds,
  type BuildDef,
  type BuildOp,
  type ClientMessage,
  type CommandArgs,
  type CommandData,
  type CommandName,
  type DocChange,
  type Scene,
  type ServerMessage,
  type StoryDef,
  type Turn,
  type Vec3,
} from '../src/engine/index.js';
import { MAX_EXPORT_TEXT, runCommand, type Ctx } from '../src/server/commands.js';
import { clearTextWarning, loadConfig, networkUrls, type Config } from '../src/server/config.js';
import { startServer } from '../src/server/http.js';
import { exportBuild, MAX_UPLOAD_BYTES, slices } from '../src/server/ldraw.js';
import { createMcpServer, DATA_KEY } from '../src/server/mcp.js';
import { MAX_HOLD_MS, RESUME_WAIT_MS } from '../src/server/player.js';
import { connectToRunning, createProxyServer, isGlowBricksRunning } from '../src/server/proxy.js';
import { Workbench } from '../src/server/state.js';
import { isSafeId, JsonStore, toId } from '../src/server/store.js';
import { withLimits } from './limits.js';

const tmp = mkdtempSync(join(tmpdir(), 'glowbricks-test-'));
afterAll(() => rmSync(tmp, { recursive: true, force: true }));

const cleanups: (() => unknown)[] = [];
afterEach(async () => {
  for (const cleanup of cleanups.splice(0).reverse()) await cleanup();
});

let dataDir: string;
let bench: Workbench;
beforeEach(() => {
  dataDir = mkdtempSync(join(tmp, 'data-'));
  bench = new Workbench(dataDir);
});

const PNG = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.from('picture')]);

function config(extra: Partial<Config> = {}): Config {
  return { ...loadConfig({ GLOWBRICKS_NO_OPEN: '1', GLOWBRICKS_DATA_DIR: dataDir }), port: 0, ...extra };
}

async function start(extra: Partial<Config> = {}) {
  const server = await startServer(config(extra), () => bench);
  cleanups.push(server.close);
  return server;
}

/** Runs a command without any connection and expects it to work. */
async function run<K extends CommandName>(name: K, args: CommandArgs[K], ctx: Partial<Ctx> = {}): Promise<CommandData[K]> {
  const outcome = await attempt(name, args, ctx);
  if (!outcome.ok) throw new Error(outcome.error);
  return outcome.data as CommandData[K];
}
const attempt = (name: string, args: unknown, ctx: Partial<Ctx> = {}) =>
  runCommand({ bench, by: 'mcp', viewerUrl: () => 'http://viewer/', viewerCount: () => 0, requestShot: async () => null, ...ctx }, name, args);
const errorOf = async (name: string, args: unknown) => {
  const outcome = await attempt(name, args);
  return outcome.ok ? 'no error' : outcome.error;
};

const add = (brick: string, at: [number, number] | [number, number, number], more: object = {}): BuildOp => ({ op: 'add', brick, at, ...more });
/** Makes a new build of the given ops and saves it. */
async function makeBuild(name: string, ops: BuildOp[]) {
  await run('open_build', {});
  await run('edit_build', { ops });
  return run('save_build', { name });
}

const scene = (more: Partial<Scene> = {}): Scene => ({
  backdrop: 'night',
  lights: 0.5,
  caption: '',
  camera: { target: [0, 0, 0], yaw: 0, pitch: 10, distance: 20 },
  actors: [{ id: 'a', brick: 'block-1x1', at: [0, 0, 0] }],
  actions: [],
  ...more,
});

async function connect(transport: Parameters<Client['connect']>[0]): Promise<Client> {
  const client = new Client({ name: 'test', version: '1' });
  await client.connect(transport);
  cleanups.push(() => client.close());
  return client;
}

const connectHttp = (url: string, token?: string) =>
  connect(
    new StreamableHTTPClientTransport(new URL(`${url}/mcp`), {
      requestInit: token ? { headers: { authorization: `Bearer ${token}` } } : undefined,
    }),
  );

async function call(client: Client, name: string, args: Record<string, unknown> = {}) {
  const result = await client.callTool({ name, arguments: args });
  const content = result.content as { type: string; text: string; data?: string }[];
  return { text: content[0].text, isError: result.isError === true, content, data: result._meta?.[DATA_KEY] as any };
}

/** Raw request, because fetch() does not allow setting Host. */
function request(url: string, options: http.RequestOptions = {}, body?: string | Buffer) {
  return new Promise<{ status: number; body: string; headers: http.IncomingHttpHeaders }>((done, fail) => {
    const req = http.request(url, options, (res) => {
      let text = '';
      res.setEncoding('utf8').on('data', (d) => (text += d));
      res.on('end', () => done({ status: res.statusCode!, body: text, headers: res.headers }));
    });
    req.on('error', fail);
    req.end(body);
  });
}

/** A page that collects messages. */
async function openPage(url: string, options: WebSocket.ClientOptions = {}, query = '') {
  const ws = new WebSocket(`${url.replace('http', 'ws')}/ws${query}`, options);
  cleanups.push(() => ws.terminate());
  const messages: ServerMessage[] = [];
  ws.on('message', (data) => messages.push(JSON.parse(String(data))));
  await new Promise((done, fail) => ws.once('open', done).once('error', fail));
  let last = 0;
  type Of<T extends ServerMessage['type']> = Extract<ServerMessage, { type: T }>;
  const find = <T extends ServerMessage['type']>(type: T, match: (m: Of<T>) => boolean = () => true) =>
    messages.find((m): m is Of<T> => m.type === type && match(m as Of<T>));
  const waitFor = async <T extends ServerMessage['type']>(type: T, match?: (m: Of<T>) => boolean) => {
    await expect.poll(() => find(type, match) !== undefined, { timeout: 5000 }).toBe(true);
    return find(type, match)!;
  };
  return {
    ws,
    messages,
    waitFor,
    send: (message: ClientMessage) => ws.send(JSON.stringify(message)),
    sendRaw: (text: string) => ws.send(text),
    cmd: async <K extends CommandName>(name: K, args: CommandArgs[K]) => {
      const id = ++last;
      ws.send(JSON.stringify({ type: 'cmd', id, name, args }));
      return waitFor('result', (m) => m.id === id);
    },
  };
}

const connectionError = (url: string, options?: WebSocket.ClientOptions, query?: string) =>
  openPage(url, options, query).then(
    () => 'connected',
    (e: Error) => e.message,
  );

const INITIALIZE = JSON.stringify({
  jsonrpc: '2.0',
  id: 1,
  method: 'initialize',
  params: { protocolVersion: '2025-03-26', capabilities: {}, clientInfo: { name: 't', version: '1' } },
});
const MCP_HEADERS = { 'content-type': 'application/json', accept: 'application/json, text/event-stream' };

describe('config', () => {
  it('refuses a non-loopback host without a token', async () => {
    expect(() => loadConfig({ GLOWBRICKS_HOST: '0.0.0.0' })).toThrow(/GLOWBRICKS_TOKEN/);
    expect(loadConfig({ GLOWBRICKS_HOST: '0.0.0.0', GLOWBRICKS_TOKEN: 'x' }).host).toBe('0.0.0.0');
    await expect(startServer(config({ host: '0.0.0.0' }), () => bench)).rejects.toThrow(/Refusing/);
  });

  it('warns about clear text on the network', () => {
    expect(clearTextWarning(config())).toBeNull();
    expect(clearTextWarning(config({ host: '0.0.0.0', token: 'x' }))).toMatch(/unencrypted/);
    expect(clearTextWarning(config({ host: '0.0.0.0', token: 'x', tls: { cert: '', key: '' } }))).toBeNull();
  });

  it('names the addresses for other devices only if it listens on all of them', () => {
    const at = (address: string, internal = false) => ({ address, internal, family: 'IPv4', netmask: '', mac: '', cidr: null }) as const;
    const interfaces = {
      lo: [at('127.0.0.1', true)],
      wlan0: [at('192.168.1.20'), { ...at('fe80::1'), family: 'IPv6', scopeid: 0 } as const],
      docker0: [at('172.17.0.1')],
      'vEthernet (WSL)': [at('172.20.0.1')],
      bridge100: [at('192.168.64.1')],
      br0: [at('192.168.1.21')],
      eth0: [at('10.0.0.5')],
    };
    expect(networkUrls({ host: '0.0.0.0' }, 3841, interfaces)).toEqual(['http://192.168.1.20:3841', 'http://192.168.1.21:3841', 'http://10.0.0.5:3841']);
    expect(networkUrls({ host: '::', tls: { cert: '', key: '' } }, 1, { eth0: [at('10.0.0.5')] })).toEqual(['https://10.0.0.5:1']);
    expect(networkUrls({ host: '192.168.1.20' }, 3841, interfaces)).toEqual([]);
    expect(networkUrls({ host: '127.0.0.1' }, 3841, interfaces)).toEqual([]);
  });

  it('has its own port and rejects a bad one and incomplete TLS settings', () => {
    expect(loadConfig({}).port).toBe(3841);
    expect(() => loadConfig({ GLOWBRICKS_PORT: 'abc' })).toThrow(/GLOWBRICKS_PORT/);
    expect(() => loadConfig({ GLOWBRICKS_TLS_CERT: 'cert.pem' })).toThrow(/both/);
  });
});

describe('store', () => {
  const piece = { id: 'p1', brick: 'block-1x1', pos: [0, 0, 0] as [number, number, number] };
  const mine: BuildDef = { id: 'mine', name: 'Mine', pieces: [piece] };

  it('accepts only safe ids and never shadows a built-in', () => {
    const store = new JsonStore(dataDir, 'brick');
    const brick = bench.lib.brick('block-1x1')!;
    for (const id of ['../evil', 'a/b', 'a\\b', '', '.', 'A', 'a.json', 'a'.repeat(65), 'block-2x4', 'unsaved']) {
      expect(() => store.save({ ...brick, id }), id).toThrow();
    }
    expect(readdirSync(dataDir)).toEqual([]);
  });

  it('derives safe ids from names', () => {
    expect(toId('brick', 'Red Comet!')).toBe('red-comet');
    expect(toId('brick', 'Block 2x4')).toBe('custom-block-2x4');
    expect(toId('build', 'Unsaved')).toBe('custom-unsaved');
    expect(toId('story', 'Grün')).toBe('grun');
    for (const name of ['../../etc/passwd', '炎', '---', 'x'.repeat(60)]) expect(isSafeId(toId('build', name)), name).toBe(true);
    expect(toId('build', '炎')).not.toBe(toId('build', '水'));
  });

  it('ignores broken files, but keeps builds with missing parts', () => {
    const dir = join(dataDir, 'builds');
    mkdirSync(dir);
    const write = (file: string, value: unknown) => writeFileSync(join(dir, `${file}.json`), typeof value === 'string' ? value : JSON.stringify(value));
    write('mine', mine);
    write('broken', '{');
    write('renamed', mine);
    write('low', { ...mine, id: 'low', pieces: [{ ...piece, pos: [0, 0, -1] }] });
    write('twice', { ...mine, id: 'twice', pieces: [piece, piece] });
    write('torn', { ...mine, id: 'torn', pieces: [{ ...piece, brick: 'gone' }, { id: 'p2', build: 'gone', pos: [2, 0, 0] }] });
    bench = new Workbench(dataDir);
    expect([...bench.lib.builds()].filter((b) => !bench.library.builds.find((i) => i.id === b.id)!.builtin).map((b) => b.id)).toEqual(['mine', 'torn']);
    expect(bench.warnings('build', bench.lib.build('torn')!).join()).toMatch(/no brick "gone"[^]*no build "gone"/);
  });
});

describe('commands', () => {
  it('names the op and the field in a wrong list of ops, and nothing else', async () => {
    const error = await errorOf('edit_build', { ops: [add('block-1x1', [0, 0]), { op: 'add', brick: 'block-1x1', at: 'here', colour: 'red' }] });
    expect(error.split('\n')).toEqual([expect.stringMatching(/^Op 2 \(add\): at: expected array/), 'Op 2 (add): Unrecognized key: "colour"']);
    expect(await errorOf('edit_build', { ops: [{ op: 'fly' }] })).toMatch(/^Op 1 \(fly\): there is no op "fly"; use one of add, layer/);
    expect(await errorOf('edit_build', { ops: [{ op: 'move', pieces: 7 }] })).toBe(
      'Op 1 (move): pieces: use "all", a list of piece ids, or {box: {from: [x, y, z], to: [x, y, z]}}\nOp 1 (move): by is missing',
    );
    expect(await errorOf('edit_story', { ops: [{ op: 'add_action', scene: 0, action: { actor: 'a', at: 0, do: 'jump' } }] })).toMatch(
      /^Op 1 \(add_action\): action: there is no action "jump"; use one of move/,
    );
    expect(await errorOf('edit_brick', { ops: [{ op: 'add_part', part: { kind: 'box' } }] })).toMatch(/^Op 1 \(add_part\): part.pos is missing\n/);
    expect(await errorOf('edit_build', { ops: Array(501).fill({ op: 'steps', steps: 'auto' }) })).toMatch(/^ops: Too big/);
    expect(await errorOf('edit_build', {})).toBe('ops is missing');
    expect(await errorOf('save_build', { nmae: 'x' })).toBe('Unrecognized key: "nmae"');
    expect(await errorOf('constructor', {})).toMatch(/no command/);
    expect(bench.revision('build')).toBe(1);
  });

  it('applies all ops of a call or none', async () => {
    expect(await errorOf('edit_build', { ops: [add('block-1x1', [0, 0]), add('nope', [0, 0])] })).toMatch(/^Op 2 \(add\): there is no brick "nope"[^]*Nothing was changed/);
    expect((await run('get_build', {})).build.pieces).toEqual([]);
  });

  it('refuses a stale expect_revision', async () => {
    const { revision } = await run('edit_build', { ops: [add('block-1x1', [0, 0])] });
    await run('edit_build', { ops: [add('block-1x1', [2, 0])], expect_revision: revision });
    expect(await errorOf('edit_build', { ops: [add('block-1x1', [4, 0])], expect_revision: revision })).toMatch(/has changed since revision 2 and is now at 3/);
    expect(await errorOf('extract_build', { pieces: 'all', name: 'X', expect_revision: revision })).toMatch(/has changed since/);
    expect((await run('get_build', {})).build.pieces).toHaveLength(2);
  });

  it('never gives out the id of a removed piece again', async () => {
    await run('edit_build', { ops: [add('block-1x1', [0, 0]), add('block-1x1', [2, 0])] });
    await run('edit_build', { ops: [{ op: 'remove', pieces: ['p2'] }] });
    expect((await run('edit_build', { ops: [add('block-1x1', [4, 0])] })).created).toEqual(['p3']);
    await run('undo', { kind: 'build' });
    expect((await run('edit_build', { ops: [add('block-1x1', [4, 0])] })).created).toEqual(['p4']);
    // Another copy counts for itself, and the first one goes on when it comes back.
    await run('open_build', {});
    expect((await run('edit_build', { ops: [add('block-1x1', [4, 0])] })).created).toEqual(['p1']);
    await run('undo', { kind: 'build' });
    await run('undo', { kind: 'build' });
    expect((await run('edit_build', { ops: [add('block-1x1', [6, 0])] })).created).toEqual(['p5']);
  });

  it('imports what it exports, and refuses broken items', async () => {
    await makeBuild('Wall', [{ op: 'fill', brick: 'block-1x2', from: [0, 0, 0], to: [3, 0, 3], color: 'red' }, { op: 'step', pieces: ['p1'], step: 0 }]);
    const { build } = await run('get_build', {});
    const back = await run('open_build', { build });
    expect(back.build).toEqual({ ...build, id: 'unsaved' });
    expect(await errorOf('open_build', { build: { ...build, steps: undefined, pieces: [build.pieces[0], { ...build.pieces[0], id: 'q' }] } })).toMatch(/cannot be opened[^]*overlap/);
    expect(await errorOf('open_build', { build, id: 'wall' })).toMatch(/either id or build/);
    expect(await errorOf('open_build', { id: 'nope' })).toMatch(/no build "nope"/);
    expect((await run('get_build', {})).build).toEqual(back.build);
  });

  it('saves copies of built-in items under a new name only', async () => {
    const { brick } = await run('open_brick', { id: 'block-1x1' });
    expect(brick).toMatchObject({ id: 'unsaved', name: 'Block 1x1' });
    expect((await run('save_brick', {})).id).toBe('custom-block-1x1');
    await run('open_brick', { id: 'block-1x1' });
    expect(await errorOf('save_brick', {})).toMatch(/already/);
    expect((await run('save_brick', { name: 'Block 1x1' })).warnings.join()).toMatch(/replaces the earlier/);
    expect(await errorOf('delete_brick', { id: 'block-1x1' })).toMatch(/built in/);
  });

  it('renames what was opened, and never replaces something that has another name now', async () => {
    const make = {
      brick: async () => run('edit_brick', { ops: [{ op: 'add_part', part: { kind: 'box', pos: [0, 0, 0], size: [2, 2, 2], color: 'main' } }] }),
      build: async () => run('edit_build', { ops: [add('block-1x1', [0, 0, 0])] }),
      story: async () => run('edit_story', { ops: [{ op: 'add_scene', scene: scene() }] }),
    };
    for (const kind of ['brick', 'build', 'story'] as const) {
      const fresh = async () => {
        await run(`open_${kind}`, {});
        await make[kind]();
      };
      const save = async (name?: string) => {
        const { id, warnings } = await run(`save_${kind}`, name === undefined ? {} : { name });
        return [id, bench.find(kind, id)!.name, warnings.length];
      };
      const rename = (name: string) => run(`edit_${kind}`, { ops: [{ op: 'set', name }] });
      const saved = () => readdirSync(join(dataDir, { brick: 'bricks', build: 'builds', story: 'stories' }[kind])).sort();

      await fresh();
      // With the name of the copy, of the saved item, or without one it is the same item.
      expect(await save('Testing')).toEqual(['testing', 'Testing', 0]);
      await rename('Renamed');
      expect(await save()).toEqual(['testing', 'Renamed', 0]);
      await rename('Third');
      expect(await save(' Third ')).toEqual(['testing', 'Third', 0]);
      await rename('Fourth');
      expect(await save('Third')).toEqual(['testing', 'Third', 0]);
      expect(saved()).toEqual(['testing.json']);

      // Its first name is free again, and its id stays its own.
      await fresh();
      await rename('Testing');
      expect(await save()).toEqual(['testing-2', 'Testing', 0]);
      await fresh();
      expect(await save('Testing')).toEqual(['testing-3', 'Testing', 0]);
      expect(bench.find(kind, 'testing')!.name).toBe('Third');

      // One that still has its name is replaced only by whoever says the name.
      await fresh();
      expect(await save('Other')).toEqual(['other', 'Other', 0]);
      await fresh();
      await rename('Other');
      expect(await errorOf(`save_${kind}`, {})).toMatch(/already/);
      expect(await save('Other')).toEqual(['other', 'Other', 1]);

      // A copy of its own under another name.
      await run(`open_${kind}`, { id: 'testing' });
      expect(await save('Testing')).toEqual(['testing-4', 'Testing', 0]);
      expect(saved()).toEqual(['other.json', 'testing-2.json', 'testing-3.json', 'testing-4.json', 'testing.json']);
    }
  });

  it('names a build with an op, which undo takes back', async () => {
    await makeBuild('Before', [add('block-1x1', [2, 0, 0])]);
    const { build } = await run('get_build', {});
    await run('edit_build', { ops: [{ op: 'set', name: ' After ', description: 'New' }] });
    expect((await run('get_build', {})).build).toEqual({ ...build, name: 'After', description: 'New' });
    expect(bench.fullChange('build')).toMatchObject({ dirty: true, undoLabel: 'Claude changed the build' });
    await run('undo', { kind: 'build' });
    expect((await run('get_build', {})).build).toEqual(build);
    expect(bench.fullChange('build').dirty).toBe(false);
  });

  it('tidies the names of what is imported and extracted', async () => {
    const pieces = [{ id: 'p1', brick: 'block-1x1', pos: [0, 0, 0] as Vec3 }];
    expect((await run('open_build', { build: { name: '  Import ', description: ' ', pieces } })).build).toStrictEqual({ id: 'unsaved', name: 'Import', pieces });
    // Extracting never replaces, and takes another id if the name is free again.
    await makeBuild('Part', [add('block-1x1', [0, 0, 0])]);
    await run('edit_build', { ops: [{ op: 'set', name: 'Else' }] });
    await run('save_build', {});
    await run('open_build', {});
    await run('edit_build', { ops: [add('block-1x1', [0, 0, 0])] });
    expect((await run('extract_build', { pieces: 'all', name: 'Part' })).id).toBe('part-2');
    expect(bench.lib.build('part')!.name).toBe('Else');
    expect(await errorOf('extract_build', { pieces: 'all', name: 'Else' })).toBe('no error');
  });

  it('needs a name for something new and a content to save', async () => {
    expect(await errorOf('save_build', {})).toMatch(/Give the build a name/);
    expect(await errorOf('save_build', { name: 'X' })).toMatch(/cannot be saved yet:\nA build needs at least one piece/);
    expect(await errorOf('save_build', { name: '  ' })).toMatch(/^name: /);
    expect(existsSync(join(dataDir, 'builds'))).toBe(false);
  });

  it('keeps the hex colours of an old build as direct ones, and snaps those of ops', async () => {
    const old = { name: 'Old', pieces: [{ id: 'a', brick: 'block-1x1', pos: [0, 0, 0] as [number, number, number], color: '#F2F9FC', accent: 'gold' }] };
    expect((await run('open_build', { build: old })).build.pieces[0]).toMatchObject({ color: DIRECT + 0xf2f9fc, accent: 191 });
    await run('edit_build', { ops: [add('brick-1x1', [2, 0], { color: '#f2f9fd', glow: 1, glowColor: [1, 2, 3] as never }), add('brick-1x1', [4, 0], { color: '#f2f9fc' })] });
    const { build } = await run('get_build', {});
    expect(build.pieces.map((p) => p.color)).toEqual([DIRECT + 0xf2f9fc, 15, DIRECT + 0xf2f9fc]);
    expect(build.pieces[1].glowColor).toBe(DIRECT + 0x010203);
  });

  it('sets the classic bricks apart, and makes a copy of one an ordinary brick', async () => {
    const outcome = await attempt('list_bricks', {});
    if (!outcome.ok) throw new Error(outcome.error);
    const { text } = outcome;
    const { bricks } = outcome.data as CommandData['list_bricks'];
    expect(bricks.find((b) => b.id === 'block-2x4')).toMatchObject({ classic: true });
    expect(bricks.find((b) => b.id === 'brick-2x4')).not.toHaveProperty('classic');
    expect(text.split('CLASSIC BRICKS')[0]).not.toContain('block-2x4');
    expect(text.split('CLASSIC BRICKS')[1]).toContain('block-2x4');
    const { brick } = await run('open_brick', { id: 'block-2x4' });
    expect(brick).not.toHaveProperty('classic');
    // Nor can a file say it.
    expect((await run('open_brick', { brick: { ...brick, classic: true } })).brick).not.toHaveProperty('classic');
  });

  it('stores the colours of actors as numbers when a story is opened', async () => {
    const actors = [{ id: 'a', brick: 'block-1x1', at: [0, 0, 0] as [number, number, number], color: 'Gold', accent: '#ABCDEF' }];
    const result = await run('open_story', { story: { name: 'Paint', scenes: [scene({ actors })] } });
    expect(result.story.scenes[0].actors[0]).toMatchObject({ color: 191, accent: DIRECT + 0xabcdef });
    const built = [{ id: 'a', build: 'rocket', at: [0, 0, 0] as [number, number, number], color: 'gold' }];
    expect(await errorOf('open_story', { story: { name: 'Paint', scenes: [scene({ actors: built })] } })).toMatch(/a build keeps its own colours/);
  });

  it('takes snapshots of bricks, builds, steps and scenes', async () => {
    await makeBuild('Post', [add('block-1x1', [0, 0], { color: 'red' }), add('block-1x1', [0, 0], { color: 'blue', glow: 1 })]);
    await run('edit_build', { ops: [{ op: 'step', pieces: ['p2'], step: 1 }] });
    await run('save_build', {});
    const text = async (args: Omit<CommandArgs['get_snapshot'], 'view'>) => (await run('get_snapshot', { view: 'text', ...args })).text;
    expect(await text({ kind: 'build', id: 'post' })).toMatch(/z=3 B\nz=2 B\nz=1 r\nz=0 r\n[^]*2 bricks, 1 glowing/);
    expect(await text({ kind: 'build', step: 0 })).toMatch(/Picture 0 .*\n[^]*1 brick, 0 glowing/);
    expect(await text({ kind: 'build', layer: 3 })).toMatch(/LAYER z=3/);
    expect(await text({ kind: 'brick', id: 'block-1x1' })).toContain('Studs on top');
    await run('edit_story', { ops: [{ op: 'add_scene', scene: scene({ actors: [{ id: 'a', build: 'post', at: [0, 0, 0] }] }) }] });
    expect(await text({ kind: 'story', scene: 0, time: 1 })).toMatch(/^The story[^]*1 of 3 seconds/);

    for (const [args, message] of [
      [{}, /player shows nothing/],
      [{ id: 'post' }, /needs a kind/],
      [{ kind: 'build', step: 2 }, /no step 2: use 0 to 1/],
      [{ kind: 'build', layer: 9 }, /no layer 9/],
      [{ kind: 'story', scene: 1 }, /no scene 1/],
      [{ kind: 'story', step: 1 }, /only for builds/],
      [{ kind: 'brick', id: 'block-1x1', time: 1 }, /only for stories/],
      [{ kind: 'brick', id: 'block-1x1', lights: 1.1 }, /lights must be from 0 to 1/],
      [{ kind: 'build', angle: 'camera' }, /angle camera is only for stories/],
      [{ kind: 'brick', id: 'block-1x1', angle: 'camera' }, /angle camera is only for stories/],
    ] as const) {
      expect(await errorOf('get_snapshot', { view: 'text', ...args }), JSON.stringify(args)).toMatch(message);
    }
    // The step and the layer both count.
    expect(await text({ kind: 'build', step: 0, layer: 1 })).toMatch(/LAYER z=1[^]*1 brick, 0 glowing/);
    expect(await errorOf('get_snapshot', { kind: 'build', step: 0, layer: 3 })).toMatch(/no layer 3/);
    // Without a view it is both.
    const asked: unknown[] = [];
    const both = await attempt('get_snapshot', { kind: 'build', lights: 0.08 }, { requestShot: async (request) => (asked.push(request), PNG) });
    expect(both).toMatchObject({ ok: true, text: expect.stringContaining('FRONT VIEW'), images: [{ mimeType: 'image/png' }] });
    expect(asked).toEqual([{ kind: 'build', id: null, lights: 0.08 }]);
    // Through the camera of the scene; as text these are the usual views.
    await attempt('get_snapshot', { view: 'png', kind: 'story', scene: 0, time: 1, angle: 'camera' }, { requestShot: async (request) => (asked.push(request), PNG) });
    expect(asked[1]).toEqual({ kind: 'story', id: null, scene: 0, time: 1, angle: 'camera' });
    expect(await text({ kind: 'story', angle: 'camera' })).toMatch(/FRONT VIEW[^]*SIDE VIEW[^]*TOP VIEW/);
    await run('play', { kind: 'build', id: 'post', step: 0 });
    expect(await text({})).toMatch(/^The player shows the build "Post" \(post\), step 0[^]*1 brick, 0 glowing/);
  });
});

describe('saving and undo', () => {
  /** Where each brick of a build is, by its path. */
  const cells = (id: string) => Object.fromEntries(resolveBuild(bench.lib.build(id)!, bench.lib).pieces.map((p) => [p.path, p.pos.join()]));

  it('keeps everything in place when a build inside grows to the left, for all turns', async () => {
    await makeBuild('Child', [add('block-1x2', [0, 0, 0], { id: 'a' })]);
    for (const rot of [0, 1, 2, 3] as Turn[]) {
      await makeBuild(`Parent ${rot}`, [{ op: 'add', build: 'child', at: [0, 0, 0], rot, id: 'c' }, add('block-1x1', [6, 6, 0], { id: 'far' })]);
    }
    const before = [0, 1, 2, 3].map((r) => cells(`parent-${r}`));
    await run('open_build', { id: 'child' });
    await run('edit_build', { ops: [add('block-1x1', [-1, 0, 0], { id: 'b' })] });
    await run('save_build', {});
    before.forEach((was, r) => {
      const now = cells(`parent-${r}`);
      // Seen from the piece that has not changed, everything is where it was.
      const shift = (all: Record<string, string>) => {
        const [x, y] = all.far.split(',').map(Number);
        return Object.fromEntries(['c/a', 'far'].map((k) => [k, all[k].split(',').map(Number).map((v, i) => v - [x, y, 0][i])]));
      };
      expect(shift(now), `turn ${r}`).toEqual(shift(was));
    });
  });

  it('knows which frame belongs to which copy when another one was open in between', async () => {
    await makeBuild('A', [add('block-1x1', [0, 0, 0], { id: 'a' })]);
    await makeBuild('P', [{ op: 'add', build: 'a', at: [5, 5, 0], id: 'c' }, add('block-1x1', [0, 0, 0], { id: 'far' })]);
    await run('open_build', { id: 'a' });
    await run('edit_build', { ops: [add('block-1x1', [-2, 0, 0], { id: 'b' })] });
    await run('save_build', {});
    expect(cells('p')).toMatchObject({ 'c/a': '5,5,0', 'c/b': '3,5,0' });

    await run('open_build', {});
    await run('edit_build', { ops: [add('block-1x1', [9, 9, 0])] });
    await run('undo', { kind: 'build' });
    await run('undo', { kind: 'build' });
    // A is back, two cells to the left of its origin.
    await run('edit_build', { ops: [{ op: 'paint', pieces: 'all', color: 'red' }] });
    await run('save_build', {});
    expect(cells('p')).toMatchObject({ 'c/a': '5,5,0', 'c/b': '3,5,0', far: '0,0,0' });
    // The version before the piece on the left was added.
    await run('undo', { kind: 'build' });
    await run('undo', { kind: 'build' });
    expect((await run('get_build', {})).build.pieces).toHaveLength(1);
    await run('save_build', {});
    expect(cells('p')).toEqual({ 'c/a': '5,5,0', far: '0,0,0' });
  });

  it('corrects a parent in the undo history when a child moves its origin', async () => {
    await makeBuild('C', [add('block-1x1', [0, 0, 0], { id: 'a' })]);
    await makeBuild('P', [{ op: 'add', build: 'c', at: [0, 0, 0], id: 'c' }, add('block-1x1', [4, 0, 0], { id: 'x' })]);
    await makeBuild('G', [{ op: 'add', build: 'p', at: [10, 10, 0], id: 'p' }, add('block-1x1', [0, 0, 0], { id: 'far' })]);
    await run('open_build', { id: 'p' });
    await run('open_build', { id: 'c' });
    await run('edit_build', { ops: [add('block-1x1', [-3, 0, 0], { id: 'b' })] });
    await run('save_build', {});
    const g = cells('g');
    expect(g).toMatchObject({ 'p/c/a': '10,10,0', 'p/c/b': '7,10,0', 'p/x': '14,10,0' });
    // Back to P, which was opened before C grew.
    await run('undo', { kind: 'build' });
    await run('undo', { kind: 'build' });
    const { build } = await run('get_build', {});
    expect(build).toMatchObject({ id: 'p', pieces: [{ id: 'c', pos: [-3, 0, 0] }, { id: 'x', pos: [4, 0, 0] }] });
    await run('edit_build', { ops: [{ op: 'paint', pieces: ['x'], color: 'red' }] });
    await run('save_build', {});
    expect(cells('g')).toEqual(g);
  });

  it('refuses to save a build that no longer fits into another, and says where', async () => {
    await makeBuild('Child', [add('block-1x1', [0, 0, 0])]);
    await makeBuild('Parent', [{ op: 'add', build: 'child', at: [0, 0, 0] }, add('block-1x1', [1, 0, 0])]);
    await run('open_build', { id: 'child' });
    await run('edit_build', { ops: [add('block-1x1', [1, 0, 0])] });
    expect(await errorOf('save_build', {})).toMatch(/"Parent".*overlap[^]*new name/);
    expect(bench.lib.build('child')!.pieces).toHaveLength(1);
    expect((await run('save_build', { name: 'Child 2' })).id).toBe('child-2');
    // From now on this is the open one.
    await run('edit_build', { ops: [add('block-1x1', [2, 0, 0])] });
    expect((await run('save_build', {})).id).toBe('child-2');
  });

  it('checks the open build when a brick grows, and moves nothing else', async () => {
    await run('open_brick', { id: 'block-1x1' });
    await run('save_brick', { name: 'Bit' });
    await run('edit_build', { ops: [add('bit', [0, 0, 0]), add('block-1x1', [1, 0, 0])] });
    await run('edit_brick', { ops: [{ op: 'set', size: [2, 1, 2] }, { op: 'add_part', part: { kind: 'box', pos: [2, 0, 0], size: [2, 2, 2], color: 'main' } }] });
    expect(await errorOf('save_brick', {})).toMatch(/open build "New build".*overlap/);
    await run('undo', { kind: 'build' });
    expect((await run('save_brick', {})).id).toBe('bit');
  });

  it('refuses builds inside themselves', async () => {
    await makeBuild('A', [add('block-1x1', [0, 0, 0])]);
    await makeBuild('B', [{ op: 'add', build: 'a', at: [0, 0, 0] }]);
    await run('open_build', { id: 'a' });
    expect(await errorOf('edit_build', { ops: [{ op: 'add', build: 'b', at: [5, 0] }] })).toMatch(/contains this build/);
    await run('open_build', {});
    await run('edit_build', { ops: [{ op: 'add', build: 'b', at: [0, 0] }] });
    expect(await errorOf('save_build', { name: 'A' })).toMatch(/contain/);
  });

  it('warns if a story no longer has room for a build that grows', async () => {
    await makeBuild('Tile', [{ op: 'fill', brick: 'tile-1x1', from: [0, 0, 0], to: [39, 24, 0] }]);
    await run('edit_story', { ops: [{ op: 'add_scene', scene: scene({ actors: Array.from({ length: 20 }, (_, i) => ({ id: `t${i}`, build: 'tile', at: [0, 0, 0] })) }) }] });
    expect((await run('save_story', { name: 'Full' })).warnings).toEqual([]);
    await run('edit_build', { ops: [{ op: 'repeat', pieces: { box: { from: [0, 0, 0], to: [39, 9, 0] } }, count: 1, by: [0, 25, 0] }] });
    const { warnings } = await withLimits({ resolvedPiecesPerScene: 24000 }, () => run('save_build', {}));
    expect(warnings).toEqual([expect.stringMatching(/^The story "Full" now has a problem\. Scene 1: more than 24000 bricks/)]);
  });

  it('refuses to delete what is in use, and names the users', async () => {
    await makeBuild('A', [add('block-1x1', [0, 0, 0])]);
    await makeBuild('B', [{ op: 'add', build: 'a', at: [0, 0, 0] }]);
    await run('edit_story', { ops: [{ op: 'add_scene', scene: scene({ actors: [{ id: 'x', build: 'a', at: [0, 0, 0] }] }) }] });
    expect(await errorOf('delete_build', { id: 'a' })).toMatch(/used in the builds "B" and the open build "B" and the open story "New story"/);
    expect(await errorOf('delete_build', { id: 'zz' })).toMatch(/no build "zz"/);
    await run('undo', { kind: 'story' });
    await run('open_build', {});
    await run('delete_build', { id: 'b' });
    await run('delete_build', { id: 'a' });
    expect(readdirSync(join(dataDir, 'builds'))).toEqual([]);
    // Undo brings the reference to it back, with a warning.
    const { warnings } = await run('undo', { kind: 'build' });
    expect(warnings.join()).toMatch(/there is no build "a"/);
    expect(await errorOf('save_build', {})).toMatch(/cannot be saved yet[^]*there is no build "a"/);
  });

  it('extracts pieces in place, with their steps, and undoes it', async () => {
    await run('edit_build', {
      ops: [
        add('plate-4x4', [2, 2, 0], { id: 'base' }), add('block-2x2', [2, 3, 1], { id: 'low' }), add('block-2x2', [2, 3, 3], { id: 'top' }),
        add('block-1x1', [2, 3, 5], { id: 'hat' }),
        { op: 'steps', steps: [{ title: 'Base', pieces: ['base'] }, { title: 'Tower', pieces: ['low'] }, { pieces: ['top'] }, { title: 'Hat', pieces: ['hat'] }] },
      ],
    });
    const before = (await run('get_build', {})).build;
    const all = () => resolveBuild(bench.find('build', null)!, bench.lib).pieces.map((p) => `${p.brickId} ${p.pos}`).sort();
    const places = all();
    const { id, piece, warnings } = await run('extract_build', { pieces: ['low', 'top'], name: 'Test tower' });
    expect(warnings).toEqual([]);
    expect(bench.lib.build(id)).toMatchObject({ name: 'Test tower', pieces: [{ id: 'low', pos: [0, 0, 0] }, { id: 'top', pos: [0, 0, 2] }], steps: [{ title: 'Tower', pieces: ['low'] }, { pieces: ['top'] }] });
    const { build } = await run('get_build', {});
    expect(build.pieces.find((p) => p.id === piece)).toEqual({ id: piece, build: 'test-tower', pos: [2, 3, 1] });
    expect(build.steps).toEqual([{ title: 'Base', pieces: ['base'] }, { pieces: [piece] }, { title: 'Hat', pieces: ['hat'] }]);
    expect(all()).toEqual(places);
    expect(await errorOf('extract_build', { pieces: ['hat'], name: 'Test tower' })).toMatch(/already/);
    expect(await errorOf('extract_build', { pieces: ['zz'], name: 'Z' })).toMatch(/no piece "zz"/);
    await run('undo', { kind: 'build' });
    expect((await run('get_build', {})).build).toEqual(before);
  });

  it('has one history for everybody, with who did what', async () => {
    const label = () => (bench.fullChange('build') as DocChange).undoLabel;
    await run('edit_build', { ops: [add('block-1x1', [0, 0]), add('block-1x1', [2, 0])] });
    expect(label()).toBe('Claude added 2 pieces');
    await run('edit_build', { ops: [{ op: 'remove', pieces: ['p1'] }] }, { by: 'page' });
    expect(label()).toBe('Removed 1 piece');
    expect(await run('undo', { kind: 'build' })).toMatchObject({ label: 'removed 1 piece', revision: 4 });
    expect(bench.fullChange('build')).toMatchObject({ canUndo: true, canRedo: true, dirty: true });
    await run('undo', { kind: 'build' }, { by: 'page' });
    expect(bench.fullChange('build')).toMatchObject({ canUndo: false, dirty: false, undoLabel: null });
    await run('redo', { kind: 'build' });
    await run('redo', { kind: 'build' });
    expect(await errorOf('redo', { kind: 'build' })).toMatch(/nothing to redo/);
    expect((await run('get_build', {})).build.pieces.map((p) => p.id)).toEqual(['p2']);
  });

  it('keeps 100 changes', async () => {
    for (let i = 0; i < 110; i++) await run('edit_brick', { ops: [{ op: 'set', name: `N${i}` }] });
    let n = 0;
    while ((await attempt('undo', { kind: 'brick' })).ok) n++;
    expect(n).toBe(LIMITS.historyEntries);
    expect((await run('get_brick', {})).brick.name).toBe('N9');
  });

  it('knows what is saved', async () => {
    const dirty = () => bench.fullChange('build').dirty;
    await run('edit_build', { ops: [add('block-1x1', [0, 0])] });
    expect(dirty()).toBe(true);
    await run('save_build', { name: 'A' });
    expect(dirty()).toBe(false);
    await run('edit_build', { ops: [add('block-1x1', [2, 0])] });
    await run('undo', { kind: 'build' });
    expect(dirty()).toBe(false);
    await run('redo', { kind: 'build' });
    await run('save_build', {});
    await run('undo', { kind: 'build' });
    expect(dirty()).toBe(true);
    expect((await run('open_build', {})).warnings.join()).toMatch(/"A" was not saved/);
    await run('undo', { kind: 'build' });
    await run('save_build', {});
    await run('open_build', {});
    await run('delete_build', { id: 'a' });
    await run('undo', { kind: 'build' });
    expect(dirty()).toBe(true);

    // After it was saved as another one, the version before is not what has been saved as that.
    await makeBuild('One', [add('block-1x1', [0, 0])]);
    await run('edit_build', { ops: [add('block-1x1', [2, 0])] });
    expect((await run('save_build', { name: 'Two' })).id).toBe('two');
    await run('undo', { kind: 'build' });
    expect(dirty()).toBe(true);
    expect((await attempt('get_build', {}) as { text: string }).text).toMatch(/with unsaved changes/);
    await run('redo', { kind: 'build' });
    expect(dirty()).toBe(false);
  });

  it('survives a restart, with the working copies', async () => {
    await makeBuild('A', [add('block-1x1', [3, 3, 0], { id: 'p7' })]);
    await run('edit_build', { ops: [add('block-1x1', [1, 3, 0])] });
    await run('edit_brick', { ops: [{ op: 'set', name: 'Half done' }] });
    await run('edit_story', { ops: [{ op: 'add_scene', scene: scene({ actors: [{ id: 'x', build: 'a', at: [0, 0, 0] }] }) }] });
    bench.stopTimers();
    const before = bench.export();
    expect(before.build).toMatchObject({ frame: [3, 3, 0], lastId: 8, dirty: true });
    bench = new Workbench(dataDir);
    expect(bench.export()).toEqual(before);
    expect(bench.library.builds.find((b) => b.id === 'a')).toMatchObject({ pieces: 1, revision: 1 });
    expect((await run('get_brick', {})).brick.name).toBe('Half done');
    expect((await run('edit_build', { ops: [add('block-1x1', [8, 3])] })).created).toEqual(['p9']);

    // What cannot be read is left out, the rest stays.
    const file = join(dataDir, 'workbench.json');
    const stored = JSON.parse(readFileSync(file, 'utf8'));
    writeFileSync(file, JSON.stringify({ ...stored, build: { ...stored.build, doc: { id: 'a' } } }));
    bench = new Workbench(dataDir);
    expect((await run('get_build', {})).build).toMatchObject({ id: 'unsaved', pieces: [] });
    expect((await run('get_brick', {})).brick.name).toBe('Half done');
  });

  it('imports an LDraw file with all that it needs, and replaces nothing', async () => {
    // A lamp of the user's own, twice in a post, and that twice in a street.
    await run('open_brick', { brick: { name: 'Lamp', size: [1, 1, 1], color: 4, accent: 15, parts: [{ id: 'a', kind: 'box', pos: [0, 0, 0], size: [2, 2, 1], color: 'main', glow: 1 }] } });
    await run('save_brick', {});
    await makeBuild('Post', [add('lamp', [0, 0]), add('lamp', [0, 0], { glow: 0.5, effect: 'blink' })]);
    await makeBuild('Street', [{ op: 'add', build: 'post', at: [0, 0] }, { op: 'add', build: 'post', at: [5, 0], rot: 1 }]);
    const { text } = exportBuild(bench, 'street');
    const street = (await run('get_build', { id: 'street' })).build;

    // The very same is there already: it is opened, and nothing is saved.
    await run('open_build', {});
    expect(await run('import_ldraw', { text })).toMatchObject({ bricks: [], builds: [], report: { skipped: 0, pieces: 4 } });
    expect((await run('get_build', {})).build).toEqual(street);
    expect(bench.fullChange('build')).toMatchObject({ dirty: false });

    // Now others have these names, one of them a file that the server could not read.
    await run('open_brick', { id: 'lamp' });
    await run('edit_brick', { ops: [{ op: 'set', color: 1 }] });
    await run('save_brick', {});
    await run('open_build', { id: 'street' });
    await run('edit_build', { ops: [{ op: 'remove', pieces: ['p2'] }] });
    await run('save_build', {});
    writeFileSync(join(dataDir, 'builds/post-2.json'), 'the notes of somebody');
    const files = () => Object.fromEntries(['bricks', 'builds'].flatMap((dir) => readdirSync(join(dataDir, dir)).map((f) => [`${dir}/${f}`, readFileSync(join(dataDir, dir, f), 'utf8')])));
    const before = files();
    const open = add('brick-2x4', [0, 0]);
    await run('open_build', {});
    await run('edit_build', { ops: [open, { op: 'set', name: 'Half done' }] });
    const library = vi.fn();
    bench.on('library', library);
    const result = await run('import_ldraw', { text });
    expect(library).toHaveBeenCalledTimes(1);
    expect(result).toMatchObject({ name: 'Street 2', bricks: ['lamp-2'], builds: ['post-3'], report: { skipped: 0, pieces: 4 } });
    expect(result.warnings).toContain('"Half done" was not saved; undo brings it back');
    expect(files()).toMatchObject(before);
    expect(Object.keys(files()).filter((f) => !(f in before))).toEqual(['bricks/lamp-2.json', 'builds/post-3.json']);
    // It looks like the one that was exported.
    const look = (build: BuildDef) => resolveBuild(build, bench.lib).pieces.map((p) => [p.pos, p.rot, p.color, p.glow, p.effect]);
    const { build } = await run('get_build', {});
    expect(build).toMatchObject({ id: 'unsaved', pieces: [{ build: 'post-3' }, { build: 'post-3', rot: 1 }] });
    expect(look(build)).toEqual(look({ ...street, pieces: street.pieces.map((p) => ({ ...p, build: 'post-3' })) }));

    // Undo brings back what was open; what was saved stays, and a restart finds it.
    await run('undo', { kind: 'build' });
    expect((await run('get_build', {})).build).toMatchObject({ name: 'Half done', pieces: [{ brick: 'brick-2x4' }] });
    await run('redo', { kind: 'build' });
    await run('save_build', { name: 'Street two' });
    const again = new Workbench(dataDir);
    expect([again.lib.brick('lamp-2'), again.lib.build('post-3'), again.lib.build('street-two')]).not.toContain(undefined);

    // An id that was given before is not used again, because the history still knows it.
    await run('open_build', {});
    await run('delete_build', { id: 'street-two' });
    await run('delete_build', { id: 'post-3' });
    expect(await run('import_ldraw', { text })).toMatchObject({ bricks: [], builds: ['post-4'] });
    // From then on everything is there.
    expect(await run('import_ldraw', { text })).toMatchObject({ bricks: [], builds: [] });
  });

  it('imports nothing at all if a part of it cannot be saved', async () => {
    const wall = '0 FILE a.ldr\n0 A\n1 4 0 0 0 1 0 0 0 1 0 0 0 1 b.ldr\n0 FILE b.ldr\n0 B\n1 16 0 0 0 1 0 0 0 1 0 0 0 1 3001.dat';
    await run('edit_build', { ops: [add('brick-1x1', [0, 0])] });
    const before = await run('get_build', {});
    writeFileSync(join(dataDir, 'builds'), 'a file in the place of the folder');
    expect(await errorOf('import_ldraw', { text: wall })).toMatch(/^import_ldraw failed: /);
    expect(await run('get_build', {})).toEqual(before);
    expect(bench.library.builds.filter((b) => !b.builtin)).toEqual([]);
    rmSync(join(dataDir, 'builds'));
    expect(await run('import_ldraw', { text: wall })).toMatchObject({ builds: ['b-red'] });
  });

  it('changes nothing if a file cannot be written', async () => {
    await run('edit_build', { ops: [add('block-1x1', [0, 0])] });
    writeFileSync(join(dataDir, 'builds'), 'in the way');
    expect(await errorOf('save_build', { name: 'A' })).toMatch(/save_build failed/);
    expect(bench.lib.build('a')).toBeUndefined();
    expect(bench.fullChange('build')).toMatchObject({ dirty: true, doc: { id: 'unsaved' } });
  });
});

describe('player', () => {
  const state = () => bench.player.state;
  const wait = (seconds: number) => vi.advanceTimersByTime(seconds * 1000);
  const story = (...scenes: Scene[]): Omit<StoryDef, 'id'> => ({ name: 'Tale', scenes });
  /** Two scenes of 5 and 3 seconds. */
  const open = (scenes = [scene({ duration: 5 }), scene()]) => bench.open('story', { item: story(...scenes) }, 'page');
  const page = {};

  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date'] });
    bench.startTimers();
    cleanups.push(() => {
      bench.stopTimers();
      vi.useRealTimers();
    });
  });

  it('goes from scene to scene and stops at the end', async () => {
    open();
    await run('play', { kind: 'story' });
    const { revision } = state();
    wait(4.9);
    expect(state()).toMatchObject({ revision, scene: 0, positionMs: 4900 });
    wait(0.1);
    expect(state()).toMatchObject({ revision: revision + 1, scene: 1, positionMs: 0, playing: true });
    wait(10);
    expect(state()).toMatchObject({ revision: revision + 1, scene: 1, playing: false, positionMs: 3000 });
    await run('control_player', { action: 'play' });
    expect(state()).toMatchObject({ scene: 0, playing: true, positionMs: 0 });
    await run('set_options', { loop: true });
    wait(8);
    expect(state()).toMatchObject({ scene: 0, playing: true });
  });

  it('stands still while it is paused', async () => {
    open();
    await run('play', { kind: 'story' });
    wait(2);
    const { revision } = state();
    await run('control_player', { action: 'pause' });
    wait(100);
    expect(state()).toMatchObject({ revision, positionMs: 2000, playing: false });
    await run('control_player', { action: 'play' });
    await run('set_options', { lights: 0.1 });
    wait(2.9);
    expect(state()).toMatchObject({ revision, scene: 0, lights: 0.1 });
    wait(0.1);
    expect(state().scene).toBe(1);
  });

  it('waits for pages that read aloud, but not for ever', async () => {
    open();
    await run('play', { kind: 'story' });
    const key = narrationKey(state());
    bench.player.narrate(page, key, true);
    bench.player.narrate('other', key, true);
    bench.player.narrate('late', '0:0', true);
    wait(6);
    expect(state()).toMatchObject({ scene: 0, holding: true, playing: true, positionMs: 5000 });
    bench.player.narrate(page, key, false);
    expect(state().holding).toBe(true);
    // A page that is gone is done.
    bench.player.silence('other');
    expect(state()).toMatchObject({ scene: 1, holding: false });
    // An old report has no effect.
    bench.player.narrate(page, key, true);
    wait(3);
    expect(state()).toMatchObject({ scene: 1, holding: false, playing: false });

    await run('play', { kind: 'story' });
    bench.player.narrate(page, narrationKey(state()), true);
    wait(5 + MAX_HOLD_MS / 1000 - 0.1);
    expect(state()).toMatchObject({ scene: 0, holding: true });
    // Options do not make it longer.
    await run('set_options', { lights: 1 });
    wait(0.1);
    expect(state()).toMatchObject({ scene: 1, holding: false });
    expect(MAX_HOLD_MS).toBe(8000);
  });

  it('can be paused while it waits', async () => {
    open();
    await run('play', { kind: 'story' });
    bench.player.narrate(page, narrationKey(state()), true);
    wait(6);
    await run('control_player', { action: 'pause' });
    wait(100);
    expect(state()).toMatchObject({ scene: 0, holding: false, playing: false });
    await run('control_player', { action: 'play' });
    // Nobody reads aloud again.
    wait(RESUME_WAIT_MS / 1000 - 0.01);
    expect(state()).toMatchObject({ scene: 0, holding: false, playing: true, positionMs: 5000 });
    wait(0.01);
    expect(state().scene).toBe(1);
  });

  it('gives pages the time to go on reading aloud after a pause', async () => {
    open();
    const pauseInHold = async () => {
      await run('play', { kind: 'story' });
      bench.player.narrate(page, narrationKey(state()), true);
      wait(6);
      expect(state().holding).toBe(true);
      await run('control_player', { action: 'pause' });
      wait(10);
      await run('control_player', { action: 'play' });
      wait(0.3);
      bench.player.narrate(page, narrationKey(state()), true);
      // Options do not make it shorter.
      await run('set_options', { lights: 0.2 });
      wait(0.1);
      expect(state()).toMatchObject({ scene: 0, holding: false });
    };
    await pauseInHold();
    wait(0.1);
    expect(state()).toMatchObject({ scene: 0, holding: true });
    bench.player.narrate(page, narrationKey(state()), false);
    expect(state()).toMatchObject({ scene: 1, holding: false });

    await pauseInHold();
    wait(0.1 + MAX_HOLD_MS / 1000 - 0.1);
    expect(state()).toMatchObject({ scene: 0, holding: true });
    wait(0.1);
    expect(state()).toMatchObject({ scene: 1, holding: false });

    // The same shortly before the end of the scene.
    await run('play', { kind: 'story' });
    wait(4.99);
    await run('control_player', { action: 'pause' });
    await run('control_player', { action: 'play' });
    wait(0.2);
    bench.player.narrate(page, narrationKey(state()), true);
    wait(0.3);
    expect(state()).toMatchObject({ scene: 0, holding: true });
    expect(RESUME_WAIT_MS).toBe(500);
  });

  it('goes through the steps, by hand and by itself', async () => {
    await run('edit_build', { ops: [0, 2, 4].map((x, i) => add('block-1x1', [x, 0], { step: i })) });
    await run('play', { kind: 'build', mode: 'steps' });
    expect(state()).toMatchObject({ mode: 'steps', step: 0, stepCount: 3, auto: false, playing: false });
    wait(100);
    await run('control_player', { action: 'next' });
    expect(state().step).toBe(1);
    await run('set_options', { stepSeconds: 4 });
    await run('control_player', { action: 'play' });
    wait(3.9);
    expect(state()).toMatchObject({ step: 1, auto: true, playing: true });
    wait(0.1);
    expect(state().step).toBe(2);
    expect(await errorOf('control_player', { action: 'next' })).toMatch(/last step/);
    wait(4);
    expect(state()).toMatchObject({ step: 2, auto: false, playing: false });
    await run('control_player', { action: 'play' });
    expect(state()).toMatchObject({ step: 0, auto: true });
    await run('control_player', { action: 'goto', to: 2 });
    await run('control_player', { action: 'back' });
    expect(state()).toMatchObject({ step: 1, auto: true });
    await run('control_player', { action: 'stop' });
    expect(state()).toMatchObject({ show: null, mode: 'view', auto: false });
  });

  it('follows the working copy and the library', async () => {
    await run('edit_build', { ops: [0, 2, 4].map((x, i) => add('block-1x1', [x, 0], { step: i })) });
    await run('play', { kind: 'build', step: 2 });
    let told = 0;
    bench.on('player', () => told++);
    await run('edit_brick', { ops: [{ op: 'set', name: 'Else' }] });
    await run('edit_build', { ops: [{ op: 'paint', pieces: 'all', color: 'red' }] });
    expect(told).toBe(0);
    await run('edit_build', { ops: [{ op: 'remove', pieces: ['p3'] }] });
    expect(state()).toMatchObject({ step: 1, stepCount: 2 });
    expect(told).toBe(1);
    await run('save_build', { name: 'A' });
    await run('open_build', {});
    expect(state().show).toBeNull();
    await run('play', { kind: 'build', id: 'a' });
    await run('delete_build', { id: 'a' });
    expect(state().show).toBeNull();
  });

  it('takes a longer scene into account', async () => {
    open([scene(), scene()]);
    await run('play', { kind: 'story' });
    wait(2);
    await run('edit_story', { ops: [{ op: 'set_scene', scene: 0, set: { duration: 10 } }] });
    wait(7.9);
    expect(state()).toMatchObject({ scene: 0, positionMs: 9900 });
    wait(0.1);
    expect(state().scene).toBe(1);
    expect(sceneSeconds(scene())).toBe(3);
  });

  it('refuses what makes no sense', async () => {
    open([]);
    for (const [name, args, message] of [
      ['play', { kind: 'story' }, /no scenes/],
      ['play', { kind: 'build', mode: 'steps' }, /no pieces/],
      ['play', { kind: 'build', id: 'zz' }, /no build "zz"/],
      ['play', { kind: 'build', mode: 'view', step: 1 }, /mode "steps"/],
      ['play', { kind: 'brick', id: 'block-1x1', scene: 1 }, /only for stories/],
      ['control_player', { action: 'next' }, /Use play first/],
      ['control_player', { action: 'goto' }, /needs "to"/],
      ['control_player', { action: 'next', to: 1 }, /only for goto/],
      ['set_options', { lights: 2 }, /from 0 to 1/],
      ['set_options', { stepSeconds: 31, lights: 0 }, /from 2 to 30/],
    ] as const) {
      expect(await errorOf(name, args), JSON.stringify(args)).toMatch(message);
    }
    expect(state()).toMatchObject({ show: null, lights: 0.7 });
    await run('play', { kind: 'brick', id: 'block-1x1' });
    expect(await errorOf('control_player', { action: 'next' })).toMatch(/no steps/);
  });

  it('runs only in the instance that serves the pages', async () => {
    open();
    bench.stopTimers();
    await run('play', { kind: 'story' });
    wait(100);
    expect(state()).toMatchObject({ scene: 0, positionMs: 5000 });
  });
});

describe('HTTP server', () => {
  it('identifies itself and serves only page files', async () => {
    const webDir = join(dataDir, 'web');
    mkdirSync(join(webDir, 'assets'), { recursive: true });
    writeFileSync(join(webDir, 'index.html'), '<p>page</p>');
    writeFileSync(join(webDir, 'assets/a.js'), '1');
    writeFileSync(join(dataDir, 'secret.txt'), 'secret');
    const { url } = await start({ webDir });
    expect(JSON.parse((await request(`${url}/api/health`)).body)).toEqual({ name: 'glowbricks', version: expect.any(String) });

    const page = await request(`${url}/?token=ignored`);
    expect(page).toMatchObject({ status: 200, body: '<p>page</p>' });
    const policy = page.headers['content-security-policy'];
    expect(policy).toMatch(/script-src 'self';.*ws:\/\/127/);
    expect(policy).not.toMatch(/unsafe-eval|worker-src/);
    expect((await request(`${url}/assets/a.js`)).headers['content-type']).toMatch(/javascript/);
    for (const path of ['/../secret.txt', '/%2e%2e/secret.txt', '/..%2fsecret.txt', '/assets/../../secret.txt', '/nope', '/assets']) {
      const { hostname, port } = new URL(url);
      expect((await request(url, { hostname, port, path })).status, path).toBe(404);
    }
    expect((await request(`${url}/%`)).status).toBe(400);
  });

  it('explains that the page is not built', async () => {
    const { url } = await start({ webDir: join(dataDir, 'missing') });
    expect(await request(url)).toMatchObject({ status: 503, body: expect.stringContaining('npm run build') });
  });

  it('tells a new page everything', async () => {
    await run('edit_build', { ops: [add('block-1x1', [0, 0])] });
    const { url } = await start();
    const page = await openPage(url);
    await page.waitFor('player');
    expect(page.messages.map((m) => (m.type === 'doc' ? `doc ${m.kind}` : m.type))).toEqual(['hello', 'library', 'doc brick', 'doc build', 'doc story', 'player']);
    expect(page.messages[0]).toMatchObject({ limits: LIMITS });
    expect(await page.waitFor('doc', (m) => m.kind === 'build')).toMatchObject({ doc: { pieces: [{ id: 'p1' }] }, revision: 2, dirty: true, canUndo: true });
  });

  it('answers what it does not understand', async () => {
    const { url } = await start();
    const page = await openPage(url);
    page.sendRaw('{');
    await page.waitFor('notice', (m) => /not JSON/.test(m.text));
    page.sendRaw('{"type":"edit_build","ops":[]}');
    await page.waitFor('notice', (m) => /^Invalid message/.test(m.text));
    page.sendRaw('{"type":"cmd","id":7,"name":"nope"}');
    expect(await page.waitFor('result', (m) => m.id === 7)).toMatchObject({ ok: false, error: expect.stringMatching(/no command "nope"/) });
    page.sendRaw('{"type":"cmd","id":8,"name":"list_builds"}');
    expect(await page.waitFor('result', (m) => m.id === 8)).toMatchObject({ ok: true });
  });

  it('merges changes of two pages and an MCP client, and shares the undo', async () => {
    const { url } = await start();
    const [a, b, claude] = [await openPage(url), await openPage(url), await connectHttp(url)];
    await a.cmd('edit_build', { ops: [add('block-1x1', [0, 0]), add('block-1x1', [2, 0]), add('block-1x1', [4, 0])] });
    // Different pieces, at the same time.
    await Promise.all([
      a.cmd('edit_build', { ops: [{ op: 'paint', pieces: ['p1'], color: 'red' }] }),
      b.cmd('edit_build', { ops: [{ op: 'paint', pieces: ['p2'], color: 'lime' }] }),
      call(claude, 'edit_build', { ops: [{ op: 'paint', pieces: ['p3'], color: 'blue' }] }),
    ]);
    const { build, revision } = (await call(claude, 'get_build')).data;
    expect(build.pieces.map((p: { color: number }) => p.color)).toEqual([4, 27, 1]);
    expect(revision).toBe(5);

    // The same piece: whoever comes second is refused, with the reason.
    const [first, second] = await Promise.all([
      a.cmd('edit_build', { ops: [{ op: 'remove', pieces: ['p3'] }] }),
      a.cmd('edit_build', { ops: [{ op: 'move', pieces: ['p3'], by: [1, 0, 0] }] }),
    ]);
    expect(first.ok).toBe(true);
    expect(second).toMatchObject({ ok: false, error: expect.stringMatching(/no piece "p3"/) });
    expect((await call(claude, 'edit_build', { ops: [add('block-1x1', [0, 0, 0])] })).text).toMatch(/would overlap p1/);

    // Claude undoes what the page did, and the other page sees it.
    expect((await call(claude, 'undo', { kind: 'build' })).text).toMatch(/^Undone: Removed 1 piece/);
    const undone = await b.waitFor('doc', (m) => m.kind === 'build' && m.revision === 7);
    expect(undone).toMatchObject({ by: 'mcp', doc: { pieces: [{ id: 'p1' }, { id: 'p2' }, { id: 'p3' }] }, canRedo: true });
    const docs = (page: typeof a) => page.messages.filter((m) => m.type === 'doc' && m.kind === 'build').map((m) => (m as DocChange).revision);
    await a.waitFor('doc', (m) => m.kind === 'build' && m.revision === 7);
    expect(docs(a)).toEqual([1, 2, 3, 4, 5, 6, 7]);
    expect(docs(b)).toEqual(docs(a));
  });

  it('sends the library before the copies that need it, and the result last', async () => {
    const { url } = await start();
    const page = await openPage(url);
    await page.cmd('edit_build', { ops: [add('block-1x1', [0, 0])] });
    page.messages.length = 0;
    const result = await page.cmd('extract_build', { pieces: 'all', name: 'Dot' });
    expect(result).toMatchObject({ ok: true, data: { id: 'dot', piece: 'p2' } });
    expect(page.messages.map((m) => m.type)).toEqual(['library', 'doc', 'result']);
    expect(page.messages[0]).toMatchObject({ builds: expect.arrayContaining([expect.objectContaining({ id: 'dot', builtin: false, pieces: 1 })]) });
    page.messages.length = 0;
    // Saving changes the flags alone, once the copy has its name.
    await page.cmd('save_build', { name: 'Box' });
    await page.cmd('save_build', {});
    const saved = page.messages.filter((m) => m.type === 'doc') as unknown as DocChange[];
    expect(saved).toMatchObject([{ doc: { id: 'box' }, revision: 4, dirty: false }, { ops: [], prev: 4, revision: 4, dirty: false }]);
  });

  it('answers commands that come at once in their order, each before the next change', async () => {
    const { url } = await start();
    const page = await openPage(url);
    await page.cmd('edit_build', { ops: [add('block-1x1', [0, 0])] });
    page.messages.length = 0;
    const edit = (x: number) => page.cmd('edit_build', { ops: [add('block-1x1', [x, 0])] });
    await Promise.all([edit(2), page.cmd('get_build', {}), edit(4), page.cmd('get_build', {}), edit(6)]);
    const seen = page.messages.map((m) => (m.type === 'doc' ? `doc ${m.revision}` : m.type === 'result' ? `result ${(m as unknown as { data: { revision: number } }).data.revision}` : m.type));
    expect(seen).toEqual(['doc 3', 'result 3', 'result 3', 'doc 4', 'result 4', 'result 4', 'doc 5', 'result 5']);
  });

  it('tells pages what Claude plays, and stops waiting for a page that closes', async () => {
    const { url } = await start();
    const [page, other, claude] = [await openPage(url), await openPage(url), await connectHttp(url)];
    await call(claude, 'edit_story', { ops: [{ op: 'add_scene', scene: scene() }, { op: 'add_scene', scene: scene() }] });
    await call(claude, 'play', { kind: 'story' });
    const { state } = await page.waitFor('player', (m) => m.state.playing);
    expect(state.positionMs).toBeLessThan(500);
    // The page has its own toast for this, with a button; a notice would cover it.
    expect(page.messages.filter((m) => m.type === 'notice')).toEqual([]);
    page.send({ type: 'narration', key: narrationKey(state), speaking: true });
    await other.waitFor('player', (m) => m.state.holding);
    expect(state.scene).toBe(0);
    page.ws.terminate();
    expect((await other.waitFor('player', (m) => m.state.scene === 1)).state).toMatchObject({ holding: false, playing: true });
  }, 10_000);

  it('gets pictures from the page that is most likely seen', async () => {
    const { url } = await start();
    const claude = await connectHttp(url);
    await call(claude, 'edit_build', { ops: [add('block-1x1', [0, 0])] });
    const alone = await call(claude, 'get_snapshot', { kind: 'build', view: 'png' });
    expect(alone).toMatchObject({ isError: false, text: expect.stringMatching(/no page is open[^]*http:\/\/127[^]*FRONT VIEW/) });
    expect(alone.content).toHaveLength(1);

    const [hidden, visible] = [await openPage(url), await openPage(url)];
    visible.send({ type: 'hello', visible: true });
    hidden.send({ type: 'hello', visible: false });
    await hidden.cmd('list_stories', {});
    const answer = call(claude, 'get_snapshot', { kind: 'build', view: 'both', angle: 'iso' });
    const { id, request: wanted } = await visible.waitFor('shot');
    expect(wanted).toEqual({ kind: 'build', id: null, angle: 'iso' });
    const post = (path: string, body: Buffer, headers = {}) => request(`${url}/api/shot/${path}`, { method: 'POST', headers }, body).then((r) => r.status);
    expect(await post('00000000-0000-0000-0000-000000000000', PNG)).toBe(404);
    expect(await post(id, PNG, { origin: 'https://evil.example' })).toBe(403);
    expect(await post(id, PNG)).toBe(204);
    const { content, text } = await answer;
    expect(content[1]).toEqual({ type: 'image', mimeType: 'image/png', data: PNG.toString('base64') });
    expect(text).toContain('FRONT VIEW');
    expect(await post(id, PNG)).toBe(404);
    expect(hidden.messages.some((m) => m.type === 'shot')).toBe(false);

    // Without the text, and with an upload that is no picture, or too large.
    const again = async (body: Buffer) => {
      visible.messages.length = 0;
      const result = call(claude, 'get_snapshot', { kind: 'build', view: 'png' });
      const status = await post((await visible.waitFor('shot')).id, body).catch(() => 'cut off');
      return { status, ...(await result) };
    };
    const picture = await again(PNG);
    expect(picture.content).toHaveLength(2);
    expect(picture.text).not.toContain('FRONT VIEW');
    expect(await again(Buffer.from('<script>'))).toMatchObject({ status: 400, content: [{ text: expect.stringMatching(/has not answered[^]*FRONT VIEW/) }] });
    const large = await again(Buffer.concat([PNG, Buffer.alloc(LIMITS.pngBytes)]));
    expect([413, 'cut off']).toContain(large.status);
    expect(large.content).toHaveLength(1);

    // The page goes away instead of answering.
    visible.messages.length = 0;
    const last = call(claude, 'get_snapshot', { kind: 'build', view: 'png' });
    await visible.waitFor('shot');
    visible.ws.terminate();
    expect((await last).content).toHaveLength(1);
  });

  it('waits 5 seconds for a picture', async () => {
    const { url, requestShot } = await start();
    const page = await openPage(url);
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    cleanups.push(() => vi.useRealTimers());
    let answer: Buffer | 'busy' | null | undefined;
    void requestShot({ kind: 'build', id: null }).then((png) => (answer = png));
    await vi.advanceTimersByTimeAsync(4900);
    expect(answer).toBeUndefined();
    await vi.advanceTimersByTimeAsync(200);
    expect(answer).toBeNull();
    page.ws.terminate();
  });

  it('says so when too many pictures are being drawn, and sends pictures to pages as well', async () => {
    const { url } = await start();
    const page = await openPage(url);
    await page.cmd('edit_build', { ops: [add('block-1x1', [0, 0])] });
    const all = Promise.all(Array.from({ length: 9 }, () => page.cmd('get_snapshot', { kind: 'build', view: 'png' })));
    const shots = () => page.messages.filter((m) => m.type === 'shot');
    await expect.poll(() => shots().length).toBe(8);
    for (const { id } of shots()) await request(`${url}/api/shot/${id}`, { method: 'POST' }, PNG);
    const results = await all;
    const image = { mimeType: 'image/png', data: PNG.toString('base64') };
    expect(results.filter((r) => r.ok && r.images)).toMatchObject(Array(8).fill({ images: [image] }));
    const [busy] = results.filter((r) => r.ok && !r.images);
    expect(busy).toMatchObject({ text: expect.stringMatching(/too many pictures are being drawn, try again[^]*FRONT VIEW/) });
    expect(busy).toMatchObject({ text: expect.not.stringMatching(/not answered/) });
  });

  it('rejects foreign hosts and origins', async () => {
    const { url, port } = await start();
    const init = (headers: http.OutgoingHttpHeaders) =>
      request(`${url}/mcp`, { method: 'POST', headers: { ...MCP_HEADERS, ...headers } }, INITIALIZE).then((r) => r.status);
    expect(await init({})).toBe(200);
    expect(await init({ host: `localhost:${port}`, origin: `http://localhost:${port}` })).toBe(200);
    expect(await init({ host: `evil.example:${port}` })).toBe(403);
    expect(await init({ origin: 'https://evil.example' })).toBe(403);
    expect(await init({ origin: 'http://127.0.0.1:1' })).toBe(403);
    expect(await init({ origin: 'null' })).toBe(403);
    expect(await connectionError(url, { headers: { host: 'evil.example' } })).toMatch(/403/);
    expect(await connectionError(url, { origin: 'https://evil.example' })).toMatch(/403/);
    expect(await connectionError(url, { origin: url })).toBe('connected');
  });

  it('caps the request size and rejects unknown sessions', async () => {
    const { url } = await start();
    const post = (headers: object, body: string) =>
      request(`${url}/mcp`, { method: 'POST', headers: { ...MCP_HEADERS, ...headers } }, body).then((r) => r.status);
    expect(await post({}, ' '.repeat(LIMITS.mcpBodyBytes + 1))).toBe(413);
    expect(await post({ 'mcp-session-id': 'nope' }, INITIALIZE)).toBe(404);
    expect(await post({}, '{"jsonrpc":"2.0","id":1,"method":"tools/list"}')).toBe(400);
    const page = await openPage(url);
    // Pages may send as much as MCP clients, for an import.
    expect(LIMITS.wsMessageBytes).toBe(LIMITS.mcpBodyBytes);
    page.sendRaw(JSON.stringify({ type: 'cmd', id: 1, name: 'list_builds', args: {} }) + ' '.repeat(1.5 * 1024 * 1024));
    expect(await page.waitFor('result')).toMatchObject({ ok: true });
    const closed = new Promise<number>((done) => page.ws.once('close', done));
    page.sendRaw(' '.repeat(LIMITS.wsMessageBytes + 1));
    expect(await closed).toBe(1009);
  });

  describe('LDraw files', () => {
    const part = (file: string, x = 0, y = 0) => `1 4 ${x} ${y} 0 1 0 0 0 1 0 0 0 1 ${file}`;
    const model = ['0 FILE main.ldr', '0 A street', part('house.ldr'), part('house.ldr', 100), part('973.dat', 0, 200), '0 FILE house.ldr', '0 House', part('3001.dat'), part('3001.dat', 0, -24)].join('\n');
    const upload = (url: string, body: string | Buffer, headers: http.OutgoingHttpHeaders = {}) => request(`${url}/api/ldraw`, { method: 'POST', headers }, body);
    const folder = () => (existsSync(join(dataDir, 'ldraw')) ? readdirSync(join(dataDir, 'ldraw')) : []);

    it('sends saved and built-in builds and the working copy', async () => {
      await makeBuild('Post', [add('brick-1x1', [0, 0], { color: 4, glow: 1 })]);
      await run('open_build', {});
      await run('edit_build', { ops: [{ op: 'add', build: 'post', at: [0, 0] }, { op: 'set', name: 'Post' }] });
      const { url } = await start();
      const saved = await request(`${url}/api/ldraw/post.mpd`);
      expect(saved).toMatchObject({ status: 200, headers: { 'content-disposition': 'attachment; filename="post.mpd"', 'content-length': String(Buffer.byteLength(saved.body)) } });
      expect(saved.body).toBe(exportBuild(bench, 'post').text);
      expect(saved.headers).toMatchObject({ 'x-ldraw-missing': '0', 'x-ldraw-importable': 'true' });
      expect((await request(`${url}/api/ldraw/castle.mpd`)).body).toMatch(/^0 FILE castle\.ldr/);
      // It has the name of what is inside it, and is another build all the same.
      const open = await request(`${url}/api/ldraw/unsaved.mpd`);
      expect(open.headers['content-disposition']).toContain('"post-2.mpd"');
      expect(open.body).toMatch(/^0 FILE post-2\.ldr\n0 Post\n/);
      for (const path of ['nope.mpd', 'Castle.mpd', '..%2fworkbench.mpd', '../builds/post.mpd', 'post.json', 'post.mpd/x']) {
        const { hostname, port } = new URL(url);
        expect((await request(url, { hostname, port, path: `/api/ldraw/${path}` })).status, path).toBe(404);
      }
      expect((await request(`${url}/api/ldraw/post.mpd`, { method: 'POST' })).status).toBe(405);
      await run('open_build', {});
      expect(await request(`${url}/api/ldraw/unsaved.mpd`)).toMatchObject({ status: 400, body: expect.stringMatching(/nothing to export/) });
    });

    it('gives the text of a file once, and only while it is small', async () => {
      const answer = async (args: object) => {
        const outcome = await attempt('export_ldraw', args);
        if (!outcome.ok) throw new Error(outcome.error);
        return outcome as { text: string; data: CommandData['export_ldraw'] };
      };
      // Every plate has a line, and the description makes up for what is missing to a round number.
      const field = (n: number, extra: number) => ({
        name: 'Field', description: 'x'.repeat(extra),
        pieces: Array.from({ length: n }, (_, i) => ({ id: `p${i + 1}`, brick: 'plate-1x1', pos: [i % 100, Math.floor(i / 100), 0] as Vec3 })),
      });
      const make = async (bytes: number) => {
        const missing = (n: number) => bytes - exportLdraw({ id: 'field', ...field(n, 1) }, bench.lib).bytes;
        let n = 1000;
        while (missing(n) > 200) n++;
        await run('open_build', { build: field(n, 1 + missing(n)) });
        expect(exportBuild(bench, null).bytes).toBe(bytes);
      };
      await make(MAX_EXPORT_TEXT);
      const file = exportBuild(bench, null).text;
      const small = await answer({});
      expect(small.text.split(file)).toHaveLength(2);
      expect(JSON.stringify(small.data)).not.toContain('0 FILE');
      expect(small.data).toMatchObject({ file: 'field.mpd', counts: { bytes: MAX_EXPORT_TEXT, importable: true, missing: [] } });
      expect(small.text).not.toMatch(/too large/);
      await make(MAX_EXPORT_TEXT + 1);
      const large = await answer({});
      expect(large.text).toMatch(/more than 64 KB/);
      expect(large.text).toContain(large.data.url);
      expect(large.text).not.toContain('0 FILE');
      expect(large.text.length).toBeLessThan(1000);
    });

    it('makes no file for the link alone', async () => {
      await run('open_build', {});
      expect(await errorOf('export_ldraw', { link: true })).toMatch(/nothing to export/);
      expect(await errorOf('export_ldraw', { id: 'nope', link: true })).toMatch(/There is no build/);
      const { url, file, counts } = await run('export_ldraw', { id: 'castle', link: true });
      expect([new URL(url).pathname, file, counts]).toEqual(['/api/ldraw/castle.mpd', 'castle.mpd', undefined]);
    });

    it('says that a file is too large to come back', async () => {
      const fields = Array.from({ length: 260 }, (_, i): BuildDef => ({ id: `f${i}`, name: `f${i}`, pieces: Array.from({ length: 2000 }, (_, k) => ({ id: `p${k + 1}`, brick: 'plate-1x1', pos: [k % 50, Math.floor(k / 50), 0] })) }));
      const lib = createCatalog({ builds: fields }, BUILTIN);
      const big: BuildDef = { id: 'big', name: 'Big', pieces: fields.map(({ id }, i) => ({ id, build: id, pos: [(i % 2) * 50, 0, Math.floor(i / 2)] })) };
      // The server would take a while to save all of it.
      Object.assign(bench.lib, { build: (id: string) => (id === 'big' ? big : lib.build(id)), head: undefined });
      const outcome = await attempt('export_ldraw', { id: 'big' });
      expect(outcome).toMatchObject({ ok: true, data: { counts: { importable: false, pieces: 520_000 } } });
      expect((outcome as { text: string }).text).toMatch(/too large to be read back by GlowBricks, which takes at most 32 MB, 500,000 lines/);
      const { url } = await start();
      expect((await request(`${url}/api/ldraw/big.mpd`)).headers['x-ldraw-importable']).toBe('false');
    });

    it('makes no file for other web sites', async () => {
      const { url } = await start();
      const get = (path: string, site?: string) => request(url + path, { headers: site ? { 'sec-fetch-site': site } : {} }).then((r) => r.status);
      expect(await get('/api/ldraw/castle.mpd', 'cross-site')).toBe(403);
      for (const site of ['same-origin', 'none', undefined]) expect([site, await get('/api/ldraw/castle.mpd', site)]).toEqual([site, 200]);
      // A link from elsewhere to the page is fine.
      expect(await get('/', 'cross-site')).not.toBe(403);
    });

    it('sends text in parts without breaking a character', () => {
      const text = 'a🧱b🧱🧱ü';
      for (let n = 1; n < 8; n++) expect(Buffer.concat([...slices(text, n)]).toString()).toBe(text);
    });

    it('keeps an upload until it is imported', async () => {
      const { url } = await start();
      const answer = await upload(url, model);
      expect(answer.status).toBe(201);
      const { file } = JSON.parse(answer.body) as { file: string };
      expect(folder()).toEqual([`${file}.mpd`]);
      const result = await run('import_ldraw', { file, name: 'Mine' });
      expect(result).toMatchObject({ name: 'Mine', builds: ['house'], report: { pieces: 4, skipped: 1, reasons: { unknown: 1 } } });
      expect(folder()).toEqual([]);
      expect(await errorOf('import_ldraw', { file })).toMatch(/There is no upload/);
      // One that is no model stays, so that one can try again.
      const other = JSON.parse((await upload(url, 'hello')).body) as { file: string };
      expect(await errorOf('import_ldraw', other)).toMatch(/no parts/);
      expect(folder()).toEqual([`${other.file}.mpd`]);
    });

    it('never takes a name from outside as a path', async () => {
      const { url } = await start();
      await upload(url, model, { 'content-disposition': 'attachment; filename="../../evil.mpd"', 'x-file-name': '../evil' });
      expect(folder()).toEqual([expect.stringMatching(/^ldraw-[0-9a-f-]{36}\.mpd$/)]);
      writeFileSync(join(dataDir, 'ldraw/other.mpd'), model);
      const [name] = folder().filter((f) => f.startsWith('ldraw-')).map((f) => f.slice(0, -4));
      for (const file of ['other', '../workbench.json', `../ldraw/${name}`, `${name}.mpd`, `${name}\n`, `${name}\0`, '/etc/passwd', '']) {
        expect(await errorOf('import_ldraw', { file }), file).toMatch(/There is no upload/);
      }
      for (const path of ['/api/ldraw/', '/api/ldraw/evil', '/api/ldraw/../../evil.mpd']) {
        const { hostname, port } = new URL(url);
        expect((await request(url, { hostname, port, path, method: 'POST' }, model)).status, path).not.toBe(201);
      }
      expect(folder()).toHaveLength(2);
    });

    it('refuses what is too large or empty, and lets old ones go', async () => {
      const { url } = await start();
      expect((await upload(url, '')).status).toBe(400);
      // Refused after the headers, before anything is read.
      const refused = await new Promise<number>((done, fail) => {
        const req = http.request(`${url}/api/ldraw`, { method: 'POST', headers: { 'content-length': MAX_UPLOAD_BYTES + 1 } }, (res) => (done(res.statusCode!), req.destroy()));
        req.on('error', fail);
        req.write('0');
      });
      expect(refused).toBe(413);
      expect(folder()).toEqual([]);
      for (let i = 0; i < 10; i++) await upload(url, model);
      expect(folder()).toHaveLength(8);
      const long = new Date(Date.now() - 2 * 60 * 60 * 1000);
      for (const file of folder()) utimesSync(join(dataDir, 'ldraw', file), long, long);
      const { file } = JSON.parse((await upload(url, model)).body) as { file: string };
      expect(folder()).toEqual([`${file}.mpd`]);
      utimesSync(join(dataDir, 'ldraw', `${file}.mpd`), long, long);
      new Workbench(dataDir);
      expect(folder()).toEqual([]);
    });

    it('is for those with access only', async () => {
      const token = 'secret';
      const { url } = await start({ token });
      const authorization = `Bearer ${token}`;
      expect((await upload(url, model)).status).toBe(401);
      expect((await upload(url, model, { authorization: 'Bearer wrong' })).status).toBe(401);
      expect((await upload(url, model, { authorization, origin: 'https://evil.example' })).status).toBe(403);
      expect((await upload(url, model, { authorization, host: 'evil.example' })).status).toBe(403);
      expect(folder()).toEqual([]);
      const get = (headers: http.OutgoingHttpHeaders, query = '') => request(`${url}/api/ldraw/castle.mpd${query}`, { headers }).then((r) => r.status);
      expect(await get({})).toBe(401);
      // As with the pictures, only the header counts.
      expect(await get({}, `?token=${token}`)).toBe(401);
      expect(await get({ authorization, origin: 'https://evil.example' })).toBe(403);
      expect(await get({ authorization })).toBe(200);
      expect((await upload(url, model, { authorization })).status).toBe(201);
    });
  });

  it('requires the token when one is set, and never logs it', async () => {
    const written: string[] = [];
    vi.spyOn(process.stderr, 'write').mockImplementation((text) => (written.push(String(text)), true));
    cleanups.push(() => vi.restoreAllMocks());
    const token = 'secret & more';
    const encoded = encodeURIComponent(token);
    const { url, viewerUrl } = await start({ token });
    const init = (authorization?: string) =>
      request(`${url}/mcp`, { method: 'POST', headers: { ...MCP_HEADERS, ...(authorization && { authorization }) } }, INITIALIZE).then((r) => r.status);
    expect(await init()).toBe(401);
    expect(await init('Bearer wrong')).toBe(401);
    expect(await init(`Bearer ${token}`)).toBe(200);
    expect((await request(`${url}/mcp?token=${encoded}`, { method: 'POST', headers: MCP_HEADERS }, INITIALIZE)).status).toBe(401);
    await expect(connectHttp(url)).rejects.toThrow();
    expect((await call(await connectHttp(url, token), 'list_builds')).isError).toBe(false);

    const auth = (path: string, headers: http.OutgoingHttpHeaders) => request(`${url}${path}`, { headers }).then((r) => r.status);
    expect(await auth('/api/auth', {})).toBe(401);
    expect(await auth('/api/auth', { authorization: 'Bearer wrong' })).toBe(401);
    expect(await auth('/api/auth', { authorization: `Bearer ${token}` })).toBe(204);
    expect(await auth('/api/auth', { authorization: `Bearer ${token}`, host: 'evil.example' })).toBe(403);
    expect(await auth('/api/auth', { authorization: `Bearer ${token}`, origin: 'https://evil.example' })).toBe(403);
    expect(await auth('/api/shot/x', {})).toBe(401);
    expect(await auth('/api/shot/x', { authorization: `Bearer ${token}` })).toBe(405);
    expect((await request(`${url}/api/health`)).status).toBe(200);

    expect(await connectionError(url)).toMatch(/401/);
    expect(await connectionError(url, {}, '?token=wrong')).toMatch(/401/);
    expect(await connectionError(url, {}, `?token=${encoded}`)).toBe('connected');
    expect(await connectionError(url, { headers: { authorization: `Bearer ${token}` } })).toBe('connected');
    expect(new URL(viewerUrl()).searchParams.get('token')).toBe(token);
    expect(written.join('')).not.toMatch(/secret/);
  });
});

function createCert(name: string) {
  const [certFile, keyFile] = [join(tmp, `${name}.pem`), join(tmp, `${name}-key.pem`)];
  execFileSync(
    'openssl',
    ['req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-days', '2', '-subj', '/CN=localhost', '-addext', 'subjectAltName=DNS:localhost', '-keyout', keyFile, '-out', certFile],
    { stdio: 'ignore' },
  );
  return loadConfig({ GLOWBRICKS_TLS_CERT: certFile, GLOWBRICKS_TLS_KEY: keyFile }).tls!;
}

describe('HTTPS', () => {
  it('serves MCP and WebSocket over TLS and pins the certificate', async () => {
    const tls = createCert('a');
    const token = 'secret';
    const { url, port } = await start({ tls, token });
    expect(url).toBe(`https://localhost:${port}`);

    const own = config({ tls, token, port });
    expect(await isGlowBricksRunning(own)).toBe(true);
    const client = await connectToRunning(own);
    cleanups.push(() => client.close());
    expect((await call(client, 'edit_build', { ops: [add('block-1x1', [0, 0])] })).isError).toBe(false);
    expect(bench.revision('build')).toBe(2);
    expect(await connectionError(`https://localhost:${port}`, { ca: tls.cert }, '?token=secret')).toBe('connected');

    expect(await isGlowBricksRunning(config({ tls: createCert('b'), port }))).toBe(false);
    expect(await isGlowBricksRunning(config({ port }))).toBe(false);
  });
});

describe('proxy', () => {
  it('forwards to the running instance, pictures included, and reconnects when it restarts', async () => {
    let server = await startServer(config(), () => bench);
    const running = config({ port: server.port });
    const proxy = createProxyServer(await connectToRunning(running), () => connectToRunning(running));
    const [a, b] = InMemoryTransport.createLinkedPair();
    await proxy.connect(b);
    const client = await connect(a);
    expect(client.getInstructions()).toContain('ROUTINE FOR A BUILD');
    expect((await client.listTools()).tools).toHaveLength(28);
    expect((await call(client, 'edit_build', { ops: [add('block-1x1', [0, 0])] })).data).toMatchObject({ created: ['p1'] });
    expect((await call(client, 'open_build', { id: 'nope' })).isError).toBe(true);
    const page = await openPage(server.url);
    const answer = call(client, 'get_snapshot', { kind: 'build', view: 'png' });
    await request(`${server.url}/api/shot/${(await page.waitFor('shot')).id}`, { method: 'POST' }, PNG);
    expect((await answer).content[1]).toEqual({ type: 'image', mimeType: 'image/png', data: PNG.toString('base64') });
    const huge = await call(client, 'open_build', { id: 'x'.repeat(LIMITS.mcpBodyBytes) });
    expect(huge).toMatchObject({ isError: true, text: expect.stringMatching(/too large.*several calls/) });

    await server.close();
    expect(await call(client, 'list_builds')).toMatchObject({ isError: true, text: expect.stringMatching(/cannot be reached/) });
    server = await startServer(running, () => new Workbench(dataDir));
    cleanups.push(() => server.close());
    expect((await call(client, 'get_build')).data).toMatchObject({ revision: 2, build: { pieces: [{ id: 'p1' }] } });
  });

  it('runs commands of a client in the same process as well', async () => {
    const [a, b] = InMemoryTransport.createLinkedPair();
    await createMcpServer({ bench, viewerUrl: () => 'http://viewer/', viewerCount: () => 2, requestShot: async () => null }).connect(b);
    expect((await call(await connect(a), 'get_viewer_url')).text).toBe('http://viewer/\n2 pages are open.');
    const all = { bench, by: 'mcp' as const, viewerUrl: () => 'http://viewer/', networkUrls: () => ['http://10.0.0.5/'], viewerCount: () => 1, requestShot: async () => null };
    expect(await runCommand(all, 'get_viewer_url', {})).toMatchObject({
      text: 'http://viewer/\nOn other devices in the network: http://10.0.0.5/\n1 page is open.',
      data: { url: 'http://viewer/', others: ['http://10.0.0.5/'], viewers: 1 },
    });
  });
});

describe('glowbricks command', () => {
  const entry = fileURLToPath(new URL('../src/server/index.ts', import.meta.url));
  const args = ['--import', import.meta.resolve('tsx'), entry];
  const environment = (port: number) => ({
    ...(process.env as Record<string, string>),
    GLOWBRICKS_NO_OPEN: '1',
    GLOWBRICKS_DATA_DIR: dataDir,
    GLOWBRICKS_PORT: String(port),
  });

  async function freePort(): Promise<number> {
    for (;;) {
      const probe = http.createServer().listen(0, '127.0.0.1');
      await new Promise((done) => probe.once('listening', done));
      const { port } = probe.address() as AddressInfo;
      await new Promise((done) => probe.close(done));
      if (![3839, 3840, 3841].includes(port)) return port;
    }
  }

  const connectStdio = (port: number) =>
    connect(new StdioClientTransport({ command: process.execPath, args: [...args, '--stdio'], env: environment(port), stderr: 'ignore' }));

  const exited = (child: ChildProcess) =>
    new Promise<{ code: number | null; stderr: string }>((done) => {
      let stderr = '';
      child.stderr!.on('data', (d) => (stderr += d));
      child.on('close', (code) => done({ code, stderr }));
    });

  it('shares one workbench between stdio instances and takes over when the first one ends', async () => {
    const port = await freePort();
    const first = await connectStdio(port);
    const second = await connectStdio(port);
    await call(second, 'edit_build', { ops: [add('block-1x1', [0, 0])] });
    expect((await call(first, 'get_build')).data).toMatchObject({ revision: 2, build: { pieces: [{ id: 'p1' }] } });
    // The last change before the end must not be lost.
    await call(first, 'edit_build', { ops: [add('block-1x1', [2, 0])] });
    await first.close();
    await expect.poll(() => isGlowBricksRunning(config({ port })), { timeout: 5000 }).toBe(false);
    expect((await call(second, 'edit_build', { ops: [add('block-1x1', [4, 0])] })).data).toMatchObject({ revision: 4, created: ['p3'] });
    expect(await isGlowBricksRunning(config({ port }))).toBe(true);
  }, 30_000);

  it('exits with a clear error if the port is taken by something else', async () => {
    const other = http.createServer((_req, res) => res.end('hello')).listen(0, '127.0.0.1');
    await new Promise((done) => other.once('listening', done));
    cleanups.push(() => new Promise((done) => (other.close(done), other.closeAllConnections())));
    const { port } = other.address() as AddressInfo;
    const result = await exited(spawn(process.execPath, [...args, '--stdio'], { env: environment(port), stdio: ['pipe', 'ignore', 'pipe'] }));
    expect(result.code).toBe(1);
    expect(result.stderr).toMatch(/in use by another program/);
    // The workbench of whoever has the port is not touched.
    expect(readdirSync(dataDir)).toEqual([]);
  }, 30_000);

  it('refuses to start on a public address without a token', async () => {
    const env = { ...environment(0), GLOWBRICKS_HOST: '0.0.0.0', GLOWBRICKS_TOKEN: '' };
    const result = await exited(spawn(process.execPath, args, { env, stdio: ['ignore', 'ignore', 'pipe'] }));
    expect(result.code).toBe(1);
    expect(result.stderr).toMatch(/Refusing to listen/);
  }, 30_000);
});
