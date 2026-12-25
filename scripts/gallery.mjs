// Draws every built-in brick, build and story, and contact sheets with all of them, so that somebody can look
// at them. Needs neither a build nor a server.
//
//   node scripts/gallery.mjs                    everything to docs/screenshots/presets, the basic bricks only as a sheet
//   node scripts/gallery.mjs rocket flame       only these ids (no contact sheets)
//   node scripts/gallery.mjs --sheet rocket     the 2 x 2 sheet that Claude gets: iso, front, right side, top
//   node scripts/gallery.mjs --steps castle     the building steps of a build
//   --out <folder>                              somewhere else
import { mkdir, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { launch, openPage, ROOT, serveWeb } from './browser.mjs';

const { values, positionals: wanted } = parseArgs({
  allowPositionals: true,
  options: { out: { type: 'string' }, sheet: { type: 'boolean' }, steps: { type: 'boolean' } },
});
const out = values.out ? resolve(values.out) : join(ROOT, 'docs/screenshots/presets');
await mkdir(out, { recursive: true });

const web = await serveWeb();
const browser = await launch();
let failed = false;
try {
  const { page, errors } = await openPage(browser, `${web.url}?demo&quality=0`, { width: 480, height: 360 });
  await page.waitForFunction('window.glowbricks?.client.bricks.length', null, { timeout: 60_000 });

  /** A PNG of one ShotRequest. A scene without an angle is seen through its own camera. */
  const shot = async (request) => {
    const base64 = await page.evaluate(async (r) => {
      if (r.kind === 'story') {
        const picture = window.glowbricks.stage.picture(r, 640, 480);
        const canvas = Object.assign(document.createElement('canvas'), { width: 640, height: 480 });
        canvas.getContext('2d').putImageData(picture, 0, 0);
        return canvas.toDataURL('image/png').split(',')[1];
      }
      const bytes = new Uint8Array(await (await window.glowbricks.stage.shot(r)).arrayBuffer());
      let text = '';
      for (let i = 0; i < bytes.length; i += 8192) text += String.fromCharCode(...bytes.subarray(i, i + 8192));
      return btoa(text);
    }, request);
    return Buffer.from(base64, 'base64');
  };

  const items = await page.evaluate(() => {
    const { client, playbackSteps, sceneSeconds } = window.glowbricks;
    return {
      brick: client.bricks.map(({ id, name, group, classic }) => ({ id, name, group, classic })),
      build: client.builds.map(({ id, name }) => ({ id, name, group: 'build', steps: playbackSteps(client.item('build', id), client.lib).length })),
      story: client.stories.map(({ id, name }) => ({
        id, name, group: 'story', scenes: client.item('story', id).scenes.map((s) => ({ caption: s.caption, seconds: sceneSeconds(s) })),
      })),
    };
  });

  const all = ['brick', 'build', 'story'].flatMap((kind) => items[kind].map((item) => ({ kind, ...item })));
  const unknown = wanted.filter((id) => !all.some((item) => item.id === id));
  if (unknown.length) throw new Error(`There is nothing built in with the id ${unknown.join(', ')}`);

  /** As a JPEG, scaled to a width. */
  const jpeg = async (png, width) =>
    Buffer.from(
      await page.evaluate(async ([data, width]) => {
        const image = await createImageBitmap(await (await fetch(`data:image/png;base64,${data}`)).blob());
        const canvas = Object.assign(document.createElement('canvas'), { width, height: Math.round((width * image.height) / image.width) });
        const context = canvas.getContext('2d');
        context.imageSmoothingQuality = 'high';
        context.drawImage(image, 0, 0, canvas.width, canvas.height);
        return canvas.toDataURL('image/jpeg', 0.86).split(',')[1];
      }, [png.toString('base64'), width]),
      'base64',
    );

  /** Cards for the contact sheets, by group. */
  const cards = new Map();
  const ids = new Set();
  for (const item of all) {
    // Classic bricks are only there for old models.
    if (wanted.length ? !wanted.includes(item.id) : item.classic) continue;
    const { kind, id, name, group } = item;
    // A brick and a build may have the same id.
    const file = ids.has(id) ? `${id}-${kind}` : id;
    ids.add(id);
    const add = (label, png, to = group) => cards.set(to, [...(cards.get(to) ?? []), { label, png }]);
    if (kind === 'story') {
      const strip = [];
      for (const [scene, { caption, seconds }] of item.scenes.entries()) {
        for (const part of [0.15, 0.55, 0.95]) {
          const png = await shot({ kind, id, scene, time: seconds * part });
          strip.push({ label: `${scene + 1}: ${caption}`, png });
        }
      }
      await sheet(file, name, strip, 3);
      continue;
    }
    if (values.steps && kind === 'build') {
      const frames = [];
      for (let step = 0; step < item.steps; step++) frames.push({ label: `Step ${step + 1}`, png: await shot({ kind, id, step, angle: 'iso' }) });
      await sheet(`${file}-steps`, `${name}: steps`, frames, 5);
      continue;
    }
    const png = await shot({ kind, id, ...(values.sheet ? {} : { angle: 'iso' }) });
    if (wanted.length || group !== 'basic') await writeFile(join(out, `${file}${values.sheet ? '-sheet' : ''}.jpg`), await jpeg(png, values.sheet ? 1024 : 480));
    add(name, png);
    console.log(`${kind} ${id}`);
  }

  if (!wanted.length && !values.sheet && !values.steps) {
    for (const [group, list] of cards) await sheet(`contact-${group}`, `GlowBricks: ${group}`, list, group === 'basic' ? 8 : 5);
  }

  async function sheet(file, title, list, columns) {
    const { page: paper } = await openPage(browser, 'about:blank', { width: 1600, height: 900 });
    const escape = (s) => s.replace(/[&<>]/g, (c) => `&#${c.charCodeAt(0)};`);
    await paper.setContent(`<body style="margin:0;padding:20px;background:#0b0a1a;color:#fff;font:600 15px system-ui,sans-serif">
      <h1 style="margin:0 0 14px;font-size:22px">${escape(title)}</h1>
      <div style="display:grid;grid-template-columns:repeat(${columns},1fr);gap:10px">${list
        .map(({ label, png }) => `<figure style="margin:0"><img style="width:100%;display:block;border-radius:8px" src="data:image/png;base64,${png.toString('base64')}"><figcaption style="padding:4px 2px">${escape(label)}</figcaption></figure>`)
        .join('')}</div>`);
    await paper.screenshot({ path: join(out, `${file}.jpg`), type: 'jpeg', quality: 82, fullPage: true });
    await paper.close();
    console.log(`sheet ${file}`);
  }

  if (errors.length) {
    failed = true;
    console.error('Errors in the page:\n' + errors.join('\n'));
  }
} finally {
  await browser.close();
  await web.close();
}
if (failed) process.exit(1);
