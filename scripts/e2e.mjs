// Checks the built page in a real browser, and MCP over all three transports. Every part has a server of its own on a
// free port, with a temporary data folder. The exit code is 1 if a part has failed.
//
//   npm run build && npm run e2e
//   npm run e2e -- path https      only these parts: page, path, stdio, http, https
//
// GLOWBRICKS_DIST is the folder with the build, if it is not dist/, for example while a server runs from there. It needs
// package.json and node_modules beside it:
//   B=$(mktemp -d); ln -s "$PWD"/{package.json,node_modules} "$B"
//   npx vite build --outDir "$B/dist/web" && npx tsc -p tsconfig.build.json --outDir "$B/dist"
//   GLOWBRICKS_DIST="$B/dist" npm run e2e
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { getDefaultEnvironment, StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { launch, openPage, ROOT } from './browser.mjs';

const DIST = resolve(process.env.GLOWBRICKS_DIST || join(ROOT, 'dist'));
const built = (file) => import(pathToFileURL(join(DIST, 'server', file)).href);
const { COMMANDS } = await built('commands.js');
const { loadConfig } = await built('config.js');
const { startServer } = await built('http.js');
const { createProxyServer } = await built('proxy.js');
const { Workbench } = await built('state.js');

// ---------------------------------------------------------------------------------------------
// Tools for all parts
// ---------------------------------------------------------------------------------------------

let last = '';
function ok(what) {
  last = what;
  console.log(`ok: ${what}`);
}

const newClient = async (transport) => {
  const client = new Client({ name: 'e2e', version: '1' });
  await client.connect(transport);
  return client;
};
const overHttp = (url) => newClient(new StreamableHTTPClientTransport(new URL(url)));

// The other side of the part "https", see there: an MCP client in a process that trusts the certificate from its start.
const bridge = process.argv.indexOf('--bridge');
if (bridge > 0) {
  const connect = () => overHttp(process.argv[bridge + 1]);
  await createProxyServer(await connect(), connect).connect(new StdioServerTransport());
  await once(process.stdin, 'end');
  process.exit(0);
}

/** What one does with a page all the time. It must have been opened with ?debug. */
function tools(page) {
  const run = (name, args) => page.evaluate(([name, args]) => window.glowbricks.client.cmd(name, args).then(() => undefined), [name, args]);
  const item = (kind) => page.evaluate((kind) => window.glowbricks.client.doc(kind).item, kind);
  const open = async (tab) => {
    await page.evaluate((tab) => window.glowbricks.open(tab), tab);
    await page.waitForTimeout(500);
  };
  const visible = (selector) => page.locator(selector).filter({ visible: true });
  /** Waits until a condition holds for what `read` gives. */
  const until = async (read, holds, what, seconds = 6) => {
    for (let i = 0; i < seconds * 10; i++) {
      if (holds(await read())) return;
      await page.waitForTimeout(100);
    }
    assert.fail(`${what}: ${JSON.stringify(await read())}`);
  };
  /** Where a point is on the page. */
  const pixels = (point) => page.evaluate((point) => {
    const { stage } = window.glowbricks;
    const box = stage.canvas.getBoundingClientRect();
    const { x, y } = stage.project(point);
    return { x: x + box.left, y: y + box.top };
  }, point);
  /** Answers the dialog that asks for a name. */
  const giveName = async (name, verb) => {
    await page.locator('dialog[open] input').fill(name);
    await page.locator('dialog[open] button', { hasText: verb }).click();
    await page.locator('dialog[open]').waitFor({ state: 'detached' });
  };
  return { run, item, open, visible, until, pixels, giveName };
}
/** A function and not a string, which would be evaluated again and again; the page does not allow that. */
const ready = (page) => page.waitForFunction(() => window.glowbricks?.client.bricks.length, null, { timeout: 60_000 });

const wanted = process.argv.slice(2);
const PARTS = ['page', 'path', 'stdio', 'http', 'https'];
const unknown = wanted.filter((name) => !PARTS.includes(name));
if (unknown.length) throw new Error(`There is no part ${unknown.join(', ')}: use ${PARTS.join(', ')}`);
const failed = [];
let browser;

/** Runs a part. What it gives to `later` is called at its end, the last one first. */
async function part(name, title, run) {
  if (wanted.length && !wanted.includes(name)) return;
  console.log(`\n${title}`);
  last = '';
  const cleanups = [];
  const later = (cleanup) => cleanups.push(cleanup);
  try {
    const dataDir = await mkdtemp(join(tmpdir(), 'glowbricks-e2e-'));
    later(() => rm(dataDir, { recursive: true, force: true }));
    await run({ dataDir, later });
  } catch (e) {
    failed.push(name);
    console.log(`failed: ${name}${last ? `, after "${last}"` : ''}\n${e.stack ?? e}`);
  }
  for (const cleanup of cleanups.reverse()) await Promise.resolve().then(cleanup).catch((e) => console.log(`cleaning up: ${e.message}`));
}

/** A server in this process. */
async function serve({ dataDir, later }) {
  const server = await startServer({ ...loadConfig({ GLOWBRICKS_DATA_DIR: dataDir }), port: 0 }, () => new Workbench(dataDir));
  later(() => server.close());
  return server;
}

// ---------------------------------------------------------------------------------------------
// The page, piece by piece
// ---------------------------------------------------------------------------------------------

async function checkPage(part) {
  const server = await serve(part);
  const mcp = await overHttp(`${server.url}/mcp`);
  part.later(() => mcp.close());
  await mcp.callTool({ name: 'play', arguments: { kind: 'build', id: 'rocket' } });
  await mcp.callTool({ name: 'set_options', arguments: { lights: 0.7 } });
  const { page, errors } = await openPage(browser, `${server.url}/?debug#build`, { width: 900, height: 600 });
  part.later(() => page.close());
  await ready(page);

  // Whoever opens a page is not told what has been started before.
  await page.waitForFunction(() => window.glowbricks.client.player.show !== null);
  await page.waitForTimeout(500);
  assert.equal(await page.locator('#toast.visible').count(), 0);
  ok('no toast for what was started long ago');

  // When Claude shows something, a page on another tab offers to go there.
  await mcp.callTool({ name: 'play', arguments: { kind: 'brick', id: 'cone-brick-2x2' } });
  const watch = page.locator('#toast button', { hasText: 'Watch' });
  await watch.waitFor();
  // Nothing else may take its place.
  await page.waitForTimeout(500);
  assert.match(await page.locator('#toast').textContent(), /The Play tab is showing/);
  await watch.click();
  await page.waitForFunction(() => location.hash === '#play');
  ok('the toast leads to the Play tab');

  // A page gets the picture that it asks for.
  const picture = await page.evaluate(async () => {
    const { text, images } = await window.glowbricks.client.cmd('get_snapshot', {});
    return { text, start: images?.[0].data.slice(0, 8), type: images?.[0].mimeType };
  });
  assert.deepEqual([picture.type, picture.start], ['image/png', 'iVBORw0K'], picture.text);
  ok('a page gets the picture of a snapshot');

  // -------------------------------------------------------------------------------------------
  // The tabs, with a real mouse, keyboard and finger
  // -------------------------------------------------------------------------------------------

  const { run, item, open, visible, until, pixels } = tools(page);
  await page.setViewportSize({ width: 1280, height: 800 });

  // A small shape can be moved: the balls are beside it.
  await open('brick');
  await run('open_brick', {
    brick: {
      name: 'Small', size: [6, 6, 3], color: '#2f7de1', accent: '#ffd23c',
      parts: [
        { id: 'base', kind: 'box', pos: [0, 0, 0], size: [12, 12, 1], color: 'main' },
        { id: 'top', kind: 'box', pos: [4, 4, 1], size: [2, 2, 2], color: 'accent' },
      ],
    },
  });
  await page.waitForTimeout(1200);
  const topOf = ({ pos: [x, y, z], size: [w, d, h] }) => pixels([(x + w / 2) / 2, (y + d / 2) / 2, z + h]);
  const small = async () => (await item('brick')).parts[1];
  const start = await topOf(await small());
  await page.mouse.click(start.x, start.y);
  await page.waitForTimeout(400);
  for (const touch of [false, true]) {
    const hit = await page.evaluate(([x, y, touch]) => window.glowbricks.stage.hitAt(x, y, touch), [start.x, start.y, touch]);
    assert.deepEqual([hit.kind, hit.id], ['part', 'top']);
  }
  const beside = await pixels([3.5, 2.5, 3]);
  await page.mouse.move(start.x, start.y);
  await page.mouse.down();
  await page.mouse.move(beside.x, beside.y, { steps: 5 });
  await page.mouse.up();
  await until(small, (p) => p.pos.join() === '6,4,1' && p.size.join() === '2,2,2', 'the shape has not moved by one cell');
  // A ball still changes the size.
  const ball = await page.evaluate(() => {
    const { stage } = window.glowbricks;
    const box = stage.canvas.getBoundingClientRect();
    for (let y = box.top; y < box.bottom; y += 3) {
      for (let x = box.left; x < box.right; x += 3) {
        const { kind, handle } = stage.hitAt(x, y);
        if (kind === 'handle' && handle.axis === 2 && handle.side === 1) return { x: x + 4, y: y + 8 };
      }
    }
  });
  await page.mouse.move(ball.x, ball.y);
  await page.mouse.down();
  await page.mouse.move(ball.x, ball.y - 90, { steps: 5 });
  await page.mouse.up();
  await until(small, (p) => p.size[2] > 2 && p.pos.join() === '6,4,1', 'the ball has not made the shape higher');
  ok('a small shape is moved by pulling it, and made higher with its ball');

  // The most important tools are in view, and an effect is offered only for what glows.
  await open('build');
  await run('open_build', {});
  await run('edit_build', { ops: [{ op: 'add', brick: 'brick-2x4', at: [0, 0] }, { op: 'add', brick: 'brick-2x2', at: [0, 0] }, { op: 'add', brick: 'cone-brick-2x2', at: [0, 0] }] });
  const panel = await visible('.build-tab .looks-panel').boundingBox();
  assert.equal(await page.evaluate(() => document.querySelector('.build-tab .looks-panel').scrollTop), 0);
  for (const name of ['Make reusable', 'Steps']) {
    const tool = await visible('.tool-grid .tool').filter({ hasText: name }).boundingBox();
    assert.ok(tool.y >= panel.y && tool.y + tool.height <= panel.y + panel.height, `${name} is not in view`);
  }
  const effects = page.locator('.build-tab .looks .effect').first();
  const glow = page.locator('.build-tab .looks input[type=range]');
  assert.equal(await effects.isVisible(), false);
  await glow.focus();
  await page.keyboard.press('End');
  await effects.waitFor();
  await glow.focus();
  await page.keyboard.press('Home');
  await effects.waitFor({ state: 'hidden' });
  ok('the tools are in view, and the light effects are there only while something glows');

  // Pieces can be chosen with the keyboard, in the order of building.
  await page.locator('.build-tab .stage-slot canvas').focus();
  const hints = [];
  for (const press of ['Tab', 'Tab', 'Shift+Tab']) {
    await page.keyboard.press(press);
    hints.push((await visible('.build-tab .hint').textContent()).split(':')[0]);
  }
  assert.deepEqual(hints, ['Brick 2x4', 'Brick 2x2', 'Brick 2x4']);
  await page.keyboard.press('Escape');
  await page.keyboard.press('Tab');
  assert.notEqual(await page.evaluate(() => document.activeElement.tagName), 'CANVAS');
  ok('Tab chooses the pieces one after the other, and Escape ends it');

  // The dialog says that something new has never been saved.
  await page.getByRole('button', { name: 'New build', exact: true }).click();
  await page.locator('dialog[open]', { hasText: 'It is not saved yet. If you go on without saving, the Undo button can still bring it back.' }).waitFor();
  await page.locator('dialog[open] button', { hasText: 'Stay here' }).click();

  // Why something cannot be deleted.
  await run('save_build', { name: 'Post' });
  await run('open_build', {});
  await run('edit_build', { ops: [{ op: 'add', build: 'post', at: [0, 0] }] });
  await run('save_build', { name: 'Street' });
  await page.getByRole('button', { name: 'Open a build', exact: true }).click();
  await page.getByRole('button', { name: 'Delete Post' }).click();
  await page.locator('dialog[open] button', { hasText: /^Delete$/ }).click();
  await page.locator('dialog[open] .problem', { hasText: '“Post” is still needed: it is part of something else that you have made.' }).waitFor();
  await mcp.callTool({ name: 'open_build', arguments: {} });
  await mcp.callTool({ name: 'delete_build', arguments: { id: 'street' } });
  await page.getByRole('button', { name: 'Delete Street' }).click();
  await page.locator('dialog[open] button', { hasText: /^Delete$/ }).click();
  await page.locator('dialog[open] .problem', { hasText: 'street' }).waitFor();
  assert.doesNotMatch(await page.locator('dialog[open] .problem').textContent(), /still needed/);
  await page.locator('dialog[open] button', { hasText: 'Cancel' }).click();
  ok('a refused delete says why');

  // A step without a title is not announced twice.
  const banner = visible('.step-banner');
  await run('open_build', {});
  await run('edit_build', { ops: [{ op: 'add', brick: 'brick-2x2', at: [0, 0] }, { op: 'add', brick: 'brick-2x2', at: [0, 0] }, { op: 'steps', steps: [{ pieces: ['p1'] }, { title: 'Roof', pieces: ['p2'] }] }] });
  await run('play', { kind: 'build', mode: 'steps' });
  await open('play');
  await until(() => banner.innerText(), (t) => t.trim() === 'Step 1 of 2', 'the banner');
  await run('control_player', { action: 'next' });
  await until(() => banner.innerText(), (t) => /^Step 2 of 2\s+Roof$/.test(t.trim()), 'the banner');
  ok('a step says its number once');

  // The story tab: a line waits until the caption has been read, a place brings its light, and bricks can be painted.
  await open('story');
  await run('open_story', {});
  await visible('.no-scenes button').filter({ hasText: 'Make the first scene' }).click();
  await until(() => item('story'), (s) => s.scenes.length === 1, 'the first scene');
  await run('edit_story', { ops: [{ op: 'add_actor', scene: 0, actor: { id: 'cone', brick: 'cone-brick-2x2', at: [0, 0, 0] } }, { op: 'set_scene', scene: 0, set: { caption: 'A cone stands all alone in the dark and waits for its friends.' } }] });
  const side = page.locator('.story-side');
  await side.locator('.kinds label', { hasText: 'Scene' }).click();
  await side.locator('.backdrop', { hasText: 'Night' }).click();
  await until(() => item('story'), ({ scenes: [s] }) => s.backdrop === 'night' && s.lights === 0.3, 'the light of the night');
  await page.locator('.film .row-label', { hasText: 'cone' }).click();
  await side.locator('fieldset', { hasText: /^Colour/ }).locator('label[title="Red"], label.swatch:not(.named)').first().click();
  await until(() => item('story'), ({ scenes: [s] }) => Number.isInteger(s.actors[0].color), 'the colour of the actor');
  await side.locator('fieldset', { hasText: /^Colour/ }).locator('label', { hasText: 'As it is' }).click();
  await until(() => item('story'), ({ scenes: [s] }) => s.actors[0].color === undefined, 'its own colour');
  await side.locator('.doing', { hasText: 'Say' }).click();
  await until(() => item('story'), ({ scenes: [s] }) => s.actions[0]?.at > 6, 'when it speaks');
  ok('the story tab sets the light, the colour and the time to speak');

  // The picture of a story is what its camera sees, in full size.
  await run('play', { kind: 'story', id: 'first-flight' });
  await open('play');
  await visible('.play-top').getByRole('button', { name: 'More', exact: true }).click();
  const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Save picture' }).click()]);
  const png = await readFile(await download.path());
  assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [1024, 768]);
  // The message about it leaves the controls free.
  await page.locator('#toast.visible').waitFor();
  await page.waitForTimeout(300);
  const edges = await page.evaluate(() => ['#toast', '.play-bottom'].map((s) => document.querySelector(s).getBoundingClientRect()).map(({ top, bottom }) => ({ top, bottom })));
  assert.ok(edges[0].bottom <= edges[1].top, JSON.stringify(edges));
  ok('a story is saved as a picture, and the toast is above the controls');

  // A phone on its side: the picture stays large, and the page scrolls.
  const phone = await openPage(browser, `${server.url}/?debug#build`, { width: 844, height: 390, hasTouch: true, isMobile: true });
  part.later(() => phone.page.close());
  await ready(phone.page);
  const measure = async (what) => {
    await phone.page.waitForTimeout(600);
    const { height, scrolls, wide } = await phone.page.evaluate(() => ({
      height: window.glowbricks.stage.canvas.getBoundingClientRect().height,
      scrolls: document.documentElement.scrollHeight > innerHeight,
      wide: document.documentElement.scrollWidth > innerWidth,
    }));
    assert.ok(height >= 220 && scrolls && !wide, `${what}: the canvas is ${height} px high, scrolls ${scrolls}, too wide ${wide}`);
  };
  for (const tab of ['build', 'brick', 'story', 'play']) {
    await phone.page.evaluate((tab) => window.glowbricks.open(tab), tab);
    await measure(tab);
  }
  await run('play', { kind: 'build', id: 'rocket', mode: 'steps' });
  await measure('steps');
  ok('the picture is large on a phone on its side');

  // A usual laptop has a window of this size: everything is in view at once, with a large picture.
  const laptop = await openPage(browser, `${server.url}/?debug#build`, { width: 1366, height: 633 });
  part.later(() => laptop.page.close());
  await ready(laptop.page);
  for (const [tab, least] of [['build', 500], ['brick', 500], ['play', 380], ['story', 290]]) {
    await laptop.page.evaluate((tab) => window.glowbricks.open(tab), tab);
    await laptop.page.waitForTimeout(600);
    const { height, scrolls } = await laptop.page.evaluate(() => ({
      height: window.glowbricks.stage.canvas.getBoundingClientRect().height,
      scrolls: document.documentElement.scrollHeight > innerHeight,
    }));
    assert.ok(height >= least && !scrolls, `${tab}: the canvas is ${height} px high, scrolls ${scrolls}`);
  }
  const tryIt = await laptop.page.getByRole('button', { name: 'Try it' }).filter({ visible: true }).boundingBox();
  assert.ok(tryIt.y + tryIt.height <= 633 - 20, `"Try it" ends at ${tryIt.y + tryIt.height} px`);
  ok('the picture is large on a laptop, and the page does not scroll');

  // A phone held upright shows the name.
  await phone.page.setViewportSize({ width: 390, height: 844 });
  for (const tab of ['build', 'brick']) {
    await phone.page.evaluate((tab) => window.glowbricks.open(tab), tab);
    await phone.page.waitForTimeout(500);
    const [chip, undo, view, slot] = await Promise.all(
      ['.name-chip', '.floating.top-left', '.floating.view', '.stage-slot'].map((s) => phone.page.locator(`.${tab}-tab ${s}`).boundingBox()),
    );
    assert.ok(chip.width > 40 && chip.width <= slot.width * 0.4 && chip.x + chip.width <= view.x, JSON.stringify({ chip, view, slot }));
    assert.ok(Math.abs(chip.x - undo.x) < 3 && chip.y >= undo.y + undo.height, JSON.stringify({ chip, undo }));
  }
  ok('the name is there on a phone');

  assert.deepEqual([...errors, ...phone.errors], []);
}

// ---------------------------------------------------------------------------------------------
// The whole way: a brick, builds out of it, their steps, a story; and a second page that follows
// ---------------------------------------------------------------------------------------------

async function checkPath(part) {
  const server = await serve(part);
  const { page, errors } = await openPage(browser, `${server.url}/?debug`);
  part.later(() => page.close());
  await ready(page);
  const second = await openPage(browser, `${server.url}/?debug`, { width: 1024, height: 768 });
  part.later(() => second.page.close());
  await ready(second.page);
  const { item, visible, until, pixels, giveName } = tools(page);
  const button = (name) => page.getByRole('button', { name, exact: true });
  const saved = async (kind, id) => JSON.parse(await readFile(join(part.dataDir, kind, `${id}.json`), 'utf8'));
  const toast = (text) => page.locator('#toast.visible', { hasText: text }).waitFor();

  // A brick out of two shapes.
  await page.click('#tab-brick');
  await page.locator('.brick-tab .shapes .card[title="Add: Box"]').click();
  await until(() => item('brick'), (b) => b.parts.length === 1, 'the first shape');
  await page.locator('.brick-tab .shapes .card[title="Add: Dome"]').click();
  await until(() => item('brick'), (b) => b.parts.length === 2, 'the second shape');
  await visible('.brick-tab label.swatch[title="Yellow"]').click();
  await visible('.brick-tab .looks-panel input[type=range]').first().focus();
  await page.keyboard.press('End');
  await until(() => item('brick'), ({ parts }) => parts[1].kind === 'dome' && parts[1].color === 14 && parts[1].glow === 1, 'the glowing dome');
  await visible('.brick-tab .files .button').filter({ hasText: 'Save' }).click();
  await giveName('Night light', 'Save');
  await toast('“Night light” is saved.');
  assert.equal((await saved('bricks', 'night-light')).parts.length, 2);
  ok('a brick is made of two shapes, glows and is saved');

  // It goes into a build, first from the Brick tab and then out of the box.
  await page.locator('#toast button', { hasText: 'Use it in a build' }).click();
  await page.waitForFunction(() => location.hash === '#build');
  const pieces = async () => (await item('build')).pieces;
  /** Presses in the middle of a cell, at some height, and waits for the piece. */
  const placeAt = async (x, y, z = 0) => {
    const before = (await pieces()).length;
    const at = await pixels([x + 0.5, y + 0.5, z]);
    await page.mouse.move(at.x, at.y, { steps: 3 });
    await page.mouse.click(at.x, at.y);
    await until(pieces, (all) => all.length === before + 1, `a piece at ${x}, ${y}, ${z}`);
  };
  const take = async (group, name) => {
    await page.locator('.build-tab .palette .groups label', { hasText: group }).click();
    await page.locator('.build-tab .palette .card').filter({ has: page.getByText(name, { exact: true }) }).click();
  };
  const letGo = () => page.keyboard.press('Escape');
  await page.waitForTimeout(500);
  await placeAt(-4, -2);
  await letGo();
  await take('Basic', 'Brick 2x2');
  await placeAt(0, 0);
  await letGo();
  await take('Mine', 'Night light');
  await placeAt(0, 0, 3);
  await letGo();
  const [, brick, light] = await pieces();
  assert.deepEqual([brick.brick, light.brick, light.pos[2]], ['brick-2x2', 'night-light', 3]);
  ok('the brick is placed in a build, also on top of another one');

  // Two of the pieces become a build of their own.
  await page.mouse.move(5, 5);
  const onBrick = await pixels([brick.pos[0] + 1, brick.pos[1], 1]);
  await page.mouse.click(onBrick.x, onBrick.y);
  await visible('.build-tab .action-bar .tool').filter({ hasText: 'Several' }).click();
  const onLight = await pixels([light.pos[0] + 0.5, light.pos[1], light.pos[2] + 1]);
  await page.mouse.click(onLight.x, onLight.y);
  await visible('.build-tab .hint').filter({ hasText: '2 chosen' }).waitFor();
  await page.locator('.build-tab .tool-grid .tool', { hasText: 'Make reusable' }).click();
  await giveName('Lamp post', 'Make it');
  await until(pieces, (all) => all.length === 2 && all[1].build === 'lamp-post', 'the build inside the build');
  assert.deepEqual((await saved('builds', 'lamp-post')).pieces.map((p) => p.brick), ['brick-2x2', 'night-light']);
  await page.keyboard.press('Escape');
  await page.keyboard.press('Control+s');
  await giveName('Garden', 'Save');
  await toast('“Garden” is saved.');
  ok('a part of the build is made reusable');

  // A bigger build out of builds.
  await button('New build').click();
  await until(pieces, (all) => all.length === 0, 'an empty build');
  await page.waitForTimeout(800);
  await take('Builds', 'Lamp post');
  await placeAt(-4, 0);
  await placeAt(3, 0);
  await letGo();
  await take('Builds', 'Garden');
  await placeAt(-1, -3);
  await letGo();
  assert.deepEqual((await pieces()).map((p) => p.build), ['lamp-post', 'lamp-post', 'garden']);
  await page.keyboard.press('Control+s');
  await giveName('Street', 'Save');
  await toast('“Street” is saved.');
  const { builds } = await page.evaluate(() => window.glowbricks.client);
  const street = builds.find((b) => b.id === 'street');
  assert.deepEqual([street.pieces, street.children.toSorted()], [7, ['garden', 'lamp-post']]);
  ok('a bigger build contains it twice, and once more inside another build');

  // Out into a file, and in again.
  await button('Name, files and more').click();
  const [download] = await Promise.all([page.waitForEvent('download'), page.locator('dialog[open] button', { hasText: 'Keep as a file' }).click()]);
  assert.equal(download.suggestedFilename(), 'Street.json');
  const file = join(part.dataDir, 'Street.json');
  await download.saveAs(file);
  const before = await pieces();
  await button('New build').click();
  await until(pieces, (all) => all.length === 0, 'an empty build');
  await button('Name, files and more').click();
  const [chooser] = await Promise.all([page.waitForEvent('filechooser'), page.locator('dialog[open] button', { hasText: 'Open a file' }).click()]);
  await chooser.setFiles(file);
  await until(pieces, (all) => all.length === 3, 'the build from the file');
  assert.deepEqual(await pieces(), before);
  ok('a build is kept as a file and opened again');

  // From another program: a small file as text, and a large one as an upload. What is missing is said.
  const more = async (label) => {
    await button('Name, files and more').click();
    await page.locator('dialog[open] button', { hasText: label }).click();
  };
  const choose = async (path) => {
    const [chooser] = await Promise.all([page.waitForEvent('filechooser'), more('Import LDraw')]);
    await chooser.setFiles(path);
  };
  const at = (file, x, y = 0, turn = '1 0 0 0 1 0 0 0 1') => `1 14 ${x} ${y} 0 ${turn} ${file}`;
  const model = [at('3001.dat', 0), at('3001.dat', 0, -24), at('973.dat', 200), at('3005.dat', 0, -80, '0.707107 0 0.707107 0 1 0 -0.707107 0 0.707107')];
  const report = page.locator('dialog[open]', { hasText: '2 parts could not come along' });
  for (const [name, text] of [['Small tower', model.join('\n')], ['Large tower', [...model, ...Array(20_000).fill('0 // nothing but a comment')].join('\n')]]) {
    const path = join(part.dataDir, `${name}.ldr`);
    await writeFile(path, text);
    await choose(path);
    // What came out of a file before is not saved.
    await page.locator('dialog[open] button', { hasText: 'Go on without' }).click();
    await report.waitFor();
    assert.match(await report.innerText(), new RegExp(`“${name}” is open[^]*2 bricks are here[^]*no such brick[^]*973\\.dat[^]*tilted`));
    await report.locator('button', { hasText: 'All right' }).click();
    assert.deepEqual((await pieces()).map((p) => [p.brick, p.color, p.pos[2]]), [['brick-2x4', 14, 0], ['brick-2x4', 14, 3]]);
  }
  for (let i = 0; i < 2; i++) await button('Undo').click();
  await until(pieces, (all) => all.length === 3, 'the build from before');
  assert.deepEqual(await pieces(), before);
  ok('models from other programs are imported, with a list of what is missing, and undo takes them back');

  // Out as an LDraw file, and in again: it is the saved build.
  const [mpd] = await Promise.all([page.waitForEvent('download'), more('Export LDraw')]);
  assert.match(mpd.suggestedFilename(), /^street(-2)?\.mpd$/);
  const ldraw = join(part.dataDir, 'street.mpd');
  await mpd.saveAs(ldraw);
  const written = await readFile(ldraw, 'utf8');
  for (const line of [/^0 FILE lamp-post\.ldr$/m, /^0 FILE garden\.ldr$/m, /^1 \d+ .* 3003\.dat$/m, /^0 FILE glowbricks-night-light.*\.dat$/m]) assert.match(written, line);
  await page.evaluate(() => window.glowbricks.client.cmd('open_build', {}).then(() => undefined));
  await choose(ldraw);
  await until(pieces, (all) => all.length === 3, 'the build from the LDraw file');
  // Its lowest corner is at 0, 0, 0 now.
  const moved = (await pieces())[0].pos.map((v, a) => v - before[0].pos[a]);
  assert.deepEqual(await pieces(), before.map((p) => ({ ...p, pos: p.pos.map((v, a) => v + moved[a]) })));
  await toast('“Street” is open. 7 bricks are here.');
  ok('a build is exported as an LDraw file and comes back the same');

  // Its steps, on both pages. The lamp post and the garden are built first, each once.
  await page.locator('.build-tab .tool-grid .tool', { hasText: 'Steps' }).click();
  await page.locator('.build-tab .step-panel button', { hasText: 'Watch' }).click();
  await page.waitForFunction(() => location.hash === '#play');
  const banner = (p) => p.locator('.step-banner').innerText();
  const { stepCount } = await page.evaluate(() => window.glowbricks.client.player);
  assert.ok(stepCount >= 4, `only ${stepCount} steps`);
  const titles = [];
  for (let step = 1; step <= stepCount; step++) {
    for (const p of [page, second.page]) await until(() => banner(p), (t) => t.startsWith(`Step ${step} of ${stepCount}`), `step ${step}`);
    assert.equal(await banner(second.page), await banner(page));
    titles.push(await banner(page));
    // Either page can go on.
    if (step < stepCount) await (step % 2 ? page : second.page).locator('.play-bottom button', { hasText: 'Next' }).click();
  }
  for (const name of ['Lamp post', 'Garden']) assert.ok(titles.some((t) => t.includes(name)), `${name} is not built first: ${titles}`);
  await page.locator('.play-bottom button', { hasText: 'Done!' }).click();
  await until(() => second.page.evaluate(() => window.glowbricks.client.player.mode), (mode) => mode === 'view', 'the whole build');
  ok(`both pages go through the ${stepCount} steps together, those of the builds inside first`);

  // A story with two scenes.
  await page.click('#tab-story');
  await visible('.no-scenes button').filter({ hasText: 'Make the first scene' }).click();
  await page.locator('.story-side .pick-list .card').filter({ has: page.getByText('Street', { exact: true }) }).click();
  const scenes = async () => (await item('story')).scenes;
  await until(scenes, ([s]) => s?.actors[0]?.build === 'street', 'the actor');
  await page.locator('.story-side .doing', { hasText: 'Hop' }).click();
  await until(scenes, ([s]) => s.actions[0]?.do === 'hop', 'the hop');
  const tell = async (index, text) => {
    await page.locator('.story-side .kinds label', { hasText: 'Scene' }).click();
    await page.locator('.story-side').getByLabel('What is told').fill(text);
    await page.keyboard.press('Tab');
    await until(scenes, (all) => all[index]?.caption === text, 'the caption');
  };
  const captions = ['It is getting dark in the street.', 'Then all the lights go on!'];
  await tell(0, captions[0]);
  await page.locator('.story-tab button', { hasText: 'Go on from here' }).click();
  await until(scenes, (all) => all.length === 2 && all[1].actors[0].build === 'street', 'the second scene');
  await tell(1, captions[1]);
  await page.locator('.story-side .backdrop', { hasText: 'Night' }).click();
  await until(scenes, (all) => all[1].backdrop === 'night', 'the night');
  await page.locator('.story-bar .button.primary').click();
  await giveName('Lights on', 'Save');
  await toast('“Lights on” is saved.');
  assert.deepEqual((await saved('stories', 'lights-on')).scenes.map((s) => s.caption), captions);
  ok('a story with two scenes is made of the build');

  await page.locator('.scenes .play-strip .card').first().click();
  await page.locator('.story-tab button', { hasText: 'Watch from here' }).click();
  for (const [scene, caption] of captions.entries()) {
    for (const p of [page, second.page]) await p.locator('.play-tab .caption', { hasText: caption }).waitFor({ timeout: 30_000 });
    const [here, there] = await Promise.all([page, second.page].map((p) => p.evaluate(() => {
      const { client } = window.glowbricks;
      return { scene: client.player.scene, ms: client.positionMs() };
    })));
    assert.deepEqual([here.scene, there.scene], [scene, scene]);
    assert.ok(Math.abs(here.ms - there.ms) < 700, `the pages are ${Math.abs(here.ms - there.ms)} ms apart`);
  }
  for (const p of [page, second.page]) await p.locator('.the-end', { hasText: 'The end' }).waitFor({ timeout: 30_000 });
  ok('both pages show the same scene at the same time, until the end');

  await page.locator('.play-top button', { hasText: 'Lights out' }).click();
  await second.page.locator('.play-top button[aria-pressed=true]', { hasText: 'Lights out' }).waitFor();
  ok('the light goes out on both pages');

  assert.deepEqual([...errors, ...second.errors], []);
  ok('no errors in the console of either page');
}

// ---------------------------------------------------------------------------------------------
// MCP over the three transports
// ---------------------------------------------------------------------------------------------

/** Calls a tool, which must succeed. */
async function call(mcp, name, args = {}) {
  const { content, isError, _meta } = await mcp.callTool({ name, arguments: args });
  const text = content.filter((c) => c.type === 'text').map((c) => c.text).join('\n');
  assert.ok(!isError, `${name}: ${text}`);
  return { text, data: _meta?.['glowbricks/data'], images: content.filter((c) => c.type === 'image') };
}

/** The same for every transport. `options` are for the page. */
async function checkMcp(part, mcp, options = {}) {
  const { tools: list } = await mcp.listTools();
  assert.deepEqual(list.map((t) => t.name).sort(), Object.keys(COMMANDS).sort());
  assert.match(mcp.getInstructions(), /GlowBricks is a virtual box/);
  ok(`${list.length} tools and the instructions arrive`);

  const { url } = (await call(mcp, 'get_viewer_url')).data;
  const alone = await call(mcp, 'get_snapshot', { kind: 'build', id: 'rocket' });
  assert.equal(alone.images.length, 0);
  assert.ok(alone.text.includes('no page is open') && alone.text.includes(url), alone.text);
  ok('without a page a snapshot is text, and says where the page is');

  const { page, errors } = await openPage(browser, `${url}?debug#build`, options);
  part.later(() => page.close());
  await ready(page);
  /** The text views, and a PNG with more in it than an empty background. */
  const snapshot = async (args, pattern) => {
    const { text, images } = await call(mcp, 'get_snapshot', args);
    assert.match(text, pattern);
    assert.equal(images[0]?.mimeType, 'image/png', text);
    const { width, height, colors } = await page.evaluate(async (data) => {
      const image = Object.assign(new Image(), { src: `data:image/png;base64,${data}` });
      await image.decode();
      const { width, height } = image;
      const g = Object.assign(document.createElement('canvas'), { width, height }).getContext('2d');
      g.drawImage(image, 0, 0);
      return { width, height, colors: new Set(new Uint32Array(g.getImageData(0, 0, width, height).data.buffer)).size };
    }, images[0].data);
    assert.deepEqual([width, height], [1024, 768]);
    assert.ok(colors > 200, `only ${colors} colours in the picture`);
  };

  await call(mcp, 'open_brick');
  await call(mcp, 'edit_brick', { ops: [
    { op: 'set', size: [2, 2, 3], color: 'gray', accent: 'yellow' },
    { op: 'add_part', part: { kind: 'box', pos: [0, 0, 0], size: [4, 4, 1], color: 'main' } },
    { op: 'add_part', part: { kind: 'dome', pos: [0, 0, 1], size: [4, 4, 2], color: 'accent', glow: 1 } },
  ] });
  await call(mcp, 'save_brick', { name: 'Lamp' });
  await snapshot({ kind: 'brick', id: 'lamp' }, /The brick "Lamp" \(lamp\)/);
  ok('a brick is made, with a snapshot as text and as a picture');

  await call(mcp, 'open_build');
  await call(mcp, 'edit_build', { ops: [
    { op: 'add', brick: 'brick-2x2', at: [0, 0], color: 'navy' },
    { op: 'add', brick: 'brick-2x2', at: [0, 0], color: 'navy' },
    { op: 'add', brick: 'lamp', at: [0, 0] },
  ] });
  await call(mcp, 'save_build', { name: 'Lamp post' });
  await snapshot({ kind: 'build', id: 'lamp-post' }, /The build "Lamp post"/);
  await call(mcp, 'open_build');
  await call(mcp, 'edit_build', { ops: [
    { op: 'layer', z: 0, rows: Array(4).fill('GGGGGGGGGGGG'), legend: { G: { family: 'plate', color: 'green' } } },
    { op: 'add', build: 'lamp-post', at: [0, 1], id: 'post' },
    { op: 'repeat', pieces: ['post'], count: 2, by: [5, 0, 0] },
  ] });
  await call(mcp, 'save_build', { name: 'Street' });
  await snapshot({ kind: 'build', id: 'street' }, /The build "Street"/);
  const { builds } = (await call(mcp, 'list_builds')).data;
  assert.deepEqual(builds.find((b) => b.id === 'lamp-post').parents, ['street']);
  ok('the brick is used in a build, and that three times in a bigger one');

  await call(mcp, 'open_story');
  await call(mcp, 'edit_story', { ops: [
    { op: 'add_scene', scene: { backdrop: 'sunset', lights: 0.7, caption: 'Evening comes.', camera: { target: [0, 0, 4], yaw: 20, pitch: 15, distance: 36 } } },
    { op: 'add_actor', scene: 0, actor: { id: 'street', build: 'street', at: [0, 0, 0] } },
    { op: 'add_scene', continue: true },
    { op: 'set_scene', scene: 1, set: { backdrop: 'night', lights: 0.1, caption: 'The lamps shine.' } },
    { op: 'add_action', scene: 1, action: { actor: 'street', do: 'hop', at: 1 } },
  ] });
  await call(mcp, 'save_story', { name: 'Evening' });
  await snapshot({ kind: 'story', id: 'evening', scene: 1 }, /The story "Evening"/);
  await snapshot({ kind: 'story', id: 'evening', scene: 0, angle: 'camera' }, /The story "Evening"/);
  await call(mcp, 'play', { kind: 'story', id: 'evening', scene: 1 });
  await page.locator('#toast button', { hasText: 'Watch' }).click();
  await page.locator('.play-tab .caption', { hasText: 'The lamps shine.' }).waitFor();
  ok('a story is told with it, and the page shows it');

  // One and the same build, for the page and for Claude.
  const { visible, until } = tools(page);
  await page.click('#tab-build');
  await page.waitForTimeout(500);
  await page.locator('.build-tab .stage-slot canvas').focus();
  await page.keyboard.press('Tab');
  const color = async () => (await call(mcp, 'get_build')).data.build.pieces[0].color;
  const red = visible('.build-tab label.swatch[title="Red"]').locator('input');
  const [before, revision] = [await color(), (await call(mcp, 'get_build')).data.revision];
  assert.equal(await red.isChecked(), false);
  await visible('.build-tab label.swatch[title="Red"]').click();
  await until(color, (now) => now === 4, 'the red piece, read through MCP');
  const now = await call(mcp, 'get_build');
  assert.equal(now.data.revision, revision + 1);
  assert.ok(/"color": ?4\b/.test(now.text));
  ok('what is painted in the page is read back through MCP');
  assert.equal(await red.isChecked(), true);
  const { text } = await call(mcp, 'undo', { kind: 'build' });
  assert.match(text, /^Undone: /);
  assert.equal(await color(), before);
  await until(() => red.isChecked(), (on) => !on, 'the page after the undo');
  await until(() => tools(page).item('build'), (b) => b.pieces[0].color === before, 'the build in the page');
  ok('undo through MCP is seen in the page');

  assert.deepEqual(errors, []);
  ok('no errors in the console');
  return { page, url };
}

/** Starts the server like `npm start`, and gives its address. */
async function startProcess({ dataDir, later }, env = {}) {
  const child = spawn(process.execPath, [join(DIST, 'server/index.js')], {
    cwd: dataDir,
    env: { ...getDefaultEnvironment(), GLOWBRICKS_PORT: '0', GLOWBRICKS_DATA_DIR: dataDir, GLOWBRICKS_NO_OPEN: '1', ...env },
    stdio: ['ignore', 'ignore', 'pipe'],
  });
  const exit = once(child, 'exit');
  later(async () => {
    child.kill('SIGTERM');
    await exit;
  });
  let output = '';
  return new Promise((done, fail) => {
    child.stderr.on('data', (data) => {
      output += data;
      const url = /MCP over HTTP: (\S+)\/mcp/.exec(output)?.[1];
      if (url) done(url);
    });
    child.on('exit', (code) => fail(new Error(`The server has ended with ${code}: ${output}`)));
  });
}

async function checkStdio(part) {
  const { command, args } = JSON.parse(await readFile(join(ROOT, '.mcp.json'), 'utf8')).mcpServers.glowbricks;
  // As Claude Code fills it in.
  const filled = args.map((arg) => arg.replace('${CLAUDE_PROJECT_DIR:-.}/dist', DIST));
  const start = (port) => newClient(new StdioClientTransport({
    command, args: filled, cwd: part.dataDir, stderr: 'ignore',
    env: { ...getDefaultEnvironment(), GLOWBRICKS_PORT: String(port), GLOWBRICKS_DATA_DIR: part.dataDir, GLOWBRICKS_NO_OPEN: '1' },
  }));
  const mcp = await start(0);
  part.later(() => mcp.close());
  const { page, url } = await checkMcp(part, mcp);

  // Another session of Claude Code finds the port taken, and works with the same bricks.
  const other = await start(new URL(url).port);
  part.later(() => other.close());
  assert.equal((await call(other, 'get_viewer_url')).data.url, url);
  assert.equal((await call(other, 'get_build')).data.build.name, 'Street');
  assert.equal((await call(other, 'get_snapshot', { kind: 'build', id: 'street' })).images.length, 1);
  ok('a second process passes everything on to the first one, pictures too');
  await mcp.close();
  const { builds } = (await call(other, 'list_builds')).data;
  assert.ok(builds.some((b) => b.id === 'street'));
  await page.waitForFunction(() => window.glowbricks.client.status === 'online', null, { timeout: 20_000 });
  assert.equal((await call(other, 'get_viewer_url')).data.url, url);
  ok('it takes over when the first one ends, and the page comes back');
}

async function checkHttp(part) {
  const url = await startProcess(part);
  const mcp = await overHttp(`${url}/mcp`);
  part.later(() => mcp.close());
  await checkMcp(part, mcp);
}

async function checkHttps(part) {
  // The command of `npm run cert`, but in the temporary folder.
  const { scripts } = JSON.parse(await readFile(join(ROOT, 'package.json'), 'utf8'));
  const openssl = spawn('sh', ['-c', scripts.cert], { cwd: part.dataDir, stdio: 'ignore' });
  const [code] = await once(openssl, 'exit');
  assert.equal(code, 0, 'openssl has failed');
  const cert = join(part.dataDir, 'certs/localhost-cert.pem');
  const url = await startProcess(part, { GLOWBRICKS_TLS_CERT: cert, GLOWBRICKS_TLS_KEY: join(part.dataDir, 'certs/localhost-key.pem') });
  assert.match(url, /^https:\/\/localhost:/);
  await assert.rejects(overHttp(`${url}/mcp`));
  ok('a client that does not know the certificate refuses it');

  // Node reads NODE_EXTRA_CA_CERTS only when it starts, so that the client is a process of its own.
  const mcp = await newClient(new StdioClientTransport({
    command: process.execPath, args: [fileURLToPath(import.meta.url), '--bridge', `${url}/mcp`],
    env: { ...getDefaultEnvironment(), NODE_EXTRA_CA_CERTS: cert },
  }));
  part.later(() => mcp.close());
  await checkMcp(part, mcp, { ignoreHTTPSErrors: true });
}

// ---------------------------------------------------------------------------------------------

browser = await launch();
try {
  await part('page', 'The page', checkPage);
  await part('path', 'From a brick to a story, with a second page', checkPath);
  await part('stdio', 'MCP over stdio, started as in .mcp.json', checkStdio);
  await part('http', 'MCP over HTTP', checkHttp);
  await part('https', 'MCP over HTTPS, with a certificate like that of npm run cert', checkHttps);
} finally {
  await browser.close();
}
console.log(failed.length ? `\nfailed: ${failed.join(', ')}` : '\nEverything is ok');
process.exit(failed.length ? 1 : 0);
