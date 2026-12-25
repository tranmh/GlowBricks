// Draws the own stories and builds of the running server, and writes the pages that show them: docs/user-gallery.md
// and the marked parts of README.md. It only reads from the server.
//
//   node scripts/user-gallery.mjs                    everything
//   node scripts/user-gallery.mjs titanic burger     draws only these again
//   node scripts/user-gallery.mjs titanic:3          draws only scene 4 of this story again (scenes count from 0)
//   node scripts/user-gallery.mjs --pages            draws nothing, writes only the pages
//   --without <id>       leaves this story or build out of the pages, can be given several times
//   --url <address>      another server than http://127.0.0.1:3841/
//   --workers <number>   browsers at the same time; a scene with a million bricks needs much memory
//   --software           draws without the graphics card
import { existsSync } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { parseArgs } from 'node:util';
import { launch, openPage, ROOT } from './browser.mjs';

/** The three at the top of README.md, the first one large. */
const TOP = ['korallenriff-bei-australien', 'gorch-fock', 'oper-von-sydney'];
/** Stories with more bricks than this come first in the gallery. */
const LARGE = 900_000;
/** The scene that stands for a story, if it is not the first one. */
const MAIN = { 'golden-gate-bridge': 2, 'korallenriff-bei-australien': 7, 'oper-von-sydney': 6 };
/** When a scene is drawn, as a part of its length, if not in the middle: { story: { scene: 0.8 } }. */
const MOMENT = {};

const PICTURES = 'docs/screenshots/user';
const PAGE = 'docs/user-gallery.md';

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    url: { type: 'string', default: 'http://127.0.0.1:3841/' },
    workers: { type: 'string', default: '3' },
    pages: { type: 'boolean' },
    without: { type: 'string', multiple: true, default: [] },
    software: { type: 'boolean' },
  },
});

const GPU = ['--use-gl=angle', '--use-angle=gl-egl', '--ignore-gpu-blocklist', '--mute-audio'];
const mainOf = (id) => MAIN[id] ?? 0;
const pictureOf = (item, scene) =>
  item.kind === 'build' ? `${PICTURES}/builds/${item.id}.jpg` : `${PICTURES}/${item.id}/${String(scene + 1).padStart(2, '0')}.jpg`;

/** A browser with the page of the server, when the library has arrived. */
async function open() {
  const browser = await launch(values.software ? {} : { args: GPU });
  try {
    const { page, errors } = await openPage(browser, new URL('?debug&quality=0', values.url).href, {
      width: 480, height: 300,
      // Waiting for something in the page needs eval, which the server forbids.
      bypassCSP: true,
    });
    page.setDefaultTimeout(180_000);
    await page.waitForFunction("window.glowbricks?.client.status === 'online' && window.glowbricks.client.builds.length > 0");
    return { browser, page, errors };
  } catch (e) {
    await browser.close();
    throw e;
  }
}

/** The own stories, those with the most bricks first, and the own builds that are in nothing else. */
const collect = (page) =>
  page.evaluate(async () => {
    const { client } = window.glowbricks;
    const byBricks = (a, b) => b.pieces - a.pieces || a.name.localeCompare(b.name);
    const used = new Set();
    const stories = await Promise.all(
      client.stories.filter((s) => !s.builtin).map(async ({ id, name, description = '', pieces }) => {
        // Gets the story without the builds in it.
        await client.missingBricks('story', id, 0);
        const { scenes } = client.item('story', id);
        for (const { actors } of scenes) for (const { build } of actors) if (build !== undefined) used.add(build);
        return { kind: 'story', id, name, description, pieces, scenes: scenes.map(({ title = '', caption = '' }) => ({ title, caption })) };
      }),
    );
    const builds = client.builds
      .filter((b) => !b.builtin && !b.parents.length && !used.has(b.id))
      .map(({ id, name, description = '', pieces }) => ({ kind: 'build', id, name, description, pieces }));
    return { stories: stories.sort(byBricks), builds: builds.sort(byBricks) };
  });

/** One picture as a JPEG. Drawn larger than it is saved, which makes small bricks smoother. */
const draw = (page, request, moment, width, height) =>
  page.evaluate(async ([request, moment, width, height]) => {
    const { client, stage, sceneSeconds } = window.glowbricks;
    const { kind, id, scene } = request;
    // A build that could not be fetched is missing without an error. Loading again gets only what is missing.
    let item;
    for (let i = 0; i < 10 && (!item || (await client.missingBricks(kind, id, scene ?? 0))); i++) item = await client.load(kind, id);
    if (!item || (await client.missingBricks(kind, id, scene ?? 0))) throw new Error(`Not everything in ${kind} ${id} could be loaded`);
    const time = kind === 'story' ? sceneSeconds(item.scenes[scene]) * moment : undefined;
    const [w, h] = width < 1280 ? [width * 2, height * 2] : [width, height];
    const picture = stage.picture({ ...request, time }, w, h);
    const canvas = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });
    const full = canvas(w, h);
    full.getContext('2d').putImageData(picture, 0, 0);
    const small = canvas(width, height);
    const g = small.getContext('2d');
    g.imageSmoothingQuality = 'high';
    g.drawImage(full, 0, 0, width, height);
    return small.toDataURL('image/jpeg', 0.84).split(',')[1];
  }, [request, moment, width, height]);

/**
 * While an item is drawn, the page keeps all builds. Otherwise a large story that the server shows at the moment fills
 * the memory for builds alone, and those of the item are dropped before they are drawn.
 */
const keepBuilds = (page, keep) =>
  page.evaluate((keep) => {
    const { client } = window.glowbricks;
    if (keep) client.forget = () => {};
    else {
      delete client.forget;
      client.forget(new Set());
    }
  }, keep);

async function drawItem(page, item, only) {
  const scenes = item.kind === 'build' ? [undefined] : [...item.scenes.keys()].filter((n) => only === undefined || n === only);
  for (const scene of scenes) {
    const start = Date.now();
    const [width, height] = item.kind === 'build' ? [640, 480] : scene === mainOf(item.id) ? [1280, 720] : [640, 360];
    const request = item.kind === 'build' ? { kind: 'build', id: item.id, angle: 'iso' } : { kind: 'story', id: item.id, scene };
    const data = await draw(page, request, MOMENT[item.id]?.[scene] ?? 0.5, width, height);
    const file = join(ROOT, pictureOf(item, scene));
    await mkdir(dirname(file), { recursive: true });
    await writeFile(file, Buffer.from(data, 'base64'));
    console.log(`${pictureOf(item, scene)}  ${((Date.now() - start) / 1000).toFixed(1)} s`);
  }
}

// -------------------------------------------------------------------------------------------
// The pages
// -------------------------------------------------------------------------------------------

const escape = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]).replace(/\s+/g, ' ').trim();
const bricks = (n) => `${n.toLocaleString('en-US')} bricks`;
const anchor = (item) => `${item.kind}-${item.id}`;

/** `from` is the folder of the page that shows the picture. */
const image = (item, scene, width, from = '') => {
  const text = scene === undefined ? item.name : `${item.name}: ${item.scenes[scene].title || `scene ${scene + 1}`}`;
  return `<img src="${pictureOf(item, scene).slice(from.length)}" width="${width}" alt="${escape(text)}">`;
};

function table(cells, columns) {
  const rows = [];
  for (let i = 0; i < cells.length; i += columns) {
    rows.push('  <tr>', ...cells.slice(i, i + columns).map((c) => `    <td width="${Math.floor(100 / columns)}%" valign="top">${c}</td>`), '  </tr>');
  }
  return ['<table>', ...rows, '</table>'].join('\n');
}

function storySection(story) {
  const main = mainOf(story.id);
  const others = [...story.scenes.keys()].filter((n) => n !== main);
  const text = (n) => [story.scenes[n].title && `<b>${escape(story.scenes[n].title)}</b>`, escape(story.scenes[n].caption)].filter(Boolean).join('<br>');
  return [
    `<a id="${anchor(story)}"></a>`,
    `### ${story.name}`,
    `${escape(story.description)}`,
    `*${bricks(story.pieces)}, ${story.scenes.length} scenes*`,
    `<p align="center">${image(story, main, 960, 'docs/')}<br>${text(main)}</p>`,
    ...(others.length ? [table(others.map((n) => `${image(story, n, 300, 'docs/')}<br>${text(n)}`), 3)] : []),
    '<p align="right"><a href="#user-gallery">Up</a></p>',
  ].join('\n\n');
}

function galleryPage({ stories, builds }) {
  const large = stories.filter((s) => s.pieces > LARGE);
  const small = stories.filter((s) => s.pieces <= LARGE);
  const list = (items) => items.map((i) => `[${i.name}](#${anchor(i)})`).join(' ·\n');
  return `${[
    '<!-- Written by scripts/user-gallery.mjs. Changes made here are lost. -->',
    '# User gallery',
    'Stories and builds that were made with GlowBricks. Names and texts are in the language in which they were written.\nThe number of bricks of a story is that of its largest scene. [Back to the README](../README.md)',
    `**Stories with more than ${LARGE.toLocaleString('en-US')} bricks:** ${list(large)}`,
    `**Smaller stories:** ${list(small)}`,
    '**Builds:** [Single builds](#single-builds)',
    `## Stories with more than ${LARGE.toLocaleString('en-US')} bricks`,
    ...large.map(storySection),
    '## Smaller stories',
    ...small.map(storySection),
    '## Single builds',
    table(builds.map((b) => `<a id="${anchor(b)}"></a>${image(b, undefined, 300, 'docs/')}<br><b>${escape(b.name)}</b><br>${b.description ? `${escape(b.description)}<br>` : ''}<i>${bricks(b.pieces)}</i>`), 3),
  ].join('\n\n')}\n`;
}

function readmeParts({ stories, builds }) {
  const large = stories.filter((s) => s.pieces > LARGE);
  const link = (item, inner) => `<a href="${PAGE}#${anchor(item)}">${inner}</a>`;
  const top = TOP.map((id) => {
    const story = large.find((s) => s.id === id);
    if (!story) throw new Error(`There is no story ${id} with more than ${LARGE} bricks`);
    return story;
  });
  const title = (s) => `<b>${escape(s.name)}</b>, ${bricks(s.pieces)}`;
  return {
    top: [
      `<p align="center">${link(top[0], image(top[0], mainOf(top[0].id), 820))}<br>${title(top[0])}</p>`,
      table(top.slice(1).map((s) => `${link(s, image(s, mainOf(s.id), 400))}<br>${title(s)}`), 2),
      `<p align="center"><b><a href="${PAGE}">User gallery: all ${large.length} stories with more than ${LARGE.toLocaleString('en-US')} bricks</a></b></p>`,
    ].join('\n\n'),
    all: table(
      [...stories, ...builds].map((item) =>
        `${link(item, image(item, item.kind === 'story' ? mainOf(item.id) : undefined, 200))}<br><b>${escape(item.name)}</b><br><i>${bricks(item.pieces)}${item.kind === 'story' ? `, ${item.scenes.length} scenes` : ''}</i>`),
      4,
    ),
  };
}

async function writePages(items) {
  const missing = [...items.stories.flatMap((s) => s.scenes.map((_, n) => pictureOf(s, n))), ...items.builds.map((b) => pictureOf(b))]
    .filter((file) => !existsSync(join(ROOT, file)));
  if (missing.length) throw new Error(`The pages were not written, because pictures are missing:\n${missing.join('\n')}`);
  await writeFile(join(ROOT, PAGE), galleryPage(items));
  const path = join(ROOT, 'README.md');
  let readme = await readFile(path, 'utf8');
  for (const [name, text] of Object.entries(readmeParts(items))) {
    const [start, end] = [`<!-- user-gallery:${name} -->`, `<!-- /user-gallery:${name} -->`];
    const [from, to] = [readme.indexOf(start), readme.indexOf(end)];
    if (from < 0 || to < from) throw new Error(`README.md has no ${start} … ${end}`);
    readme = `${readme.slice(0, from + start.length)}\n${text}\n${readme.slice(to)}`;
  }
  await writeFile(path, readme);
  console.log(`${PAGE} and README.md written`);
}

const first = await open();
const failures = [];
let items;
try {
  items = await collect(first.page);
  for (const id of values.without) {
    if (![...items.stories, ...items.builds].some((i) => i.id === id)) throw new Error(`There is nothing of your own called ${id}`);
  }
  const shown = (i) => !values.without.includes(i.id);
  items = { stories: items.stories.filter(shown), builds: items.builds.filter(shown) };
  const all = [...items.stories, ...items.builds];
  const wanted = positionals.map((text) => {
    const [id, scene] = text.split(':');
    const item = all.find((i) => i.id === id);
    if (!item || (scene !== undefined && !item.scenes?.[scene])) throw new Error(`There is nothing of your own called ${text}`);
    return { item, only: scene === undefined ? undefined : Number(scene) };
  });
  const queue = values.pages ? [] : wanted.length ? wanted : all.map((item) => ({ item }));

  const work = async (tab) => {
    for (let job = queue.shift(); job; job = queue.shift()) {
      try {
        await keepBuilds(tab.page, true);
        await drawItem(tab.page, job.item, job.only);
        await keepBuilds(tab.page, false);
      } catch (e) {
        failures.push(`${job.item.id}: ${e.message}`);
      }
    }
    failures.push(...tab.errors);
  };
  const workers = Math.max(1, Math.min(Number(values.workers) || 1, queue.length));
  await Promise.all([
    work(first),
    ...Array.from({ length: workers - 1 }, async () => {
      const tab = await open();
      try {
        await work(tab);
      } finally {
        await tab.browser.close();
      }
    }),
  ]);
} finally {
  await first.browser.close();
}
if (failures.length) {
  console.error(`Problems:\n${failures.join('\n')}`);
  process.exit(1);
}
await writePages(items);
