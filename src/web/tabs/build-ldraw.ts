/** Models from and for other brick programs, as LDraw files. */
import { EXPORT_HEADERS, LDRAW_LIMITS, LIMITS, type CommandData, type SkipReason } from '../../engine/index.js';
import type { Client } from '../client.js';
import { ask, el, pickFile, saveFile, toast } from '../ui.js';
import { count } from './build-shared.js';

export type Imported = CommandData['import_ldraw'];

/** Bytes that surely fit into a message, even if each of them needs six in JSON. Larger files are uploaded. */
const SMALL = Math.floor(LIMITS.wsMessageBytes / 8);

/** Why something is missing, in words for kids. */
const WHY: Readonly<Record<SkipReason, string>> = {
  unknown: 'GlowBricks has no such brick',
  turned: 'tilted, and bricks stand straight here',
  mirrored: 'the wrong way round, like in a mirror',
  stretched: 'pulled longer or shorter than the real brick',
  'off-grid': 'between two places where bricks can sit',
  overlap: 'inside another brick',
  cycle: 'a model that is inside itself',
  'too-many': 'too many bricks in a model that does not fit in',
  unreadable: 'lines in the file that nobody can read',
  drawing: 'drawn lines, which are no bricks',
};

/** Lets the user choose a file. What it resolves to reads the file and opens the model, or shows why that is impossible. */
export async function pickLdraw(client: Client): Promise<(() => Promise<Imported | null>) | null> {
  const file = await pickFile('.ldr,.mpd,.dat');
  if (!file) return null;
  if (file.size > LDRAW_LIMITS.textLength) {
    toast(`This file is too large. It can have ${LDRAW_LIMITS.textLength / 1024 / 1024} MB at most.`);
    return null;
  }
  const name = file.name.replace(/\.[^.]*$/, '').trim().slice(0, LIMITS.nameLength).trim();
  return async () => {
    try {
      let from: { text: string } | { file: string };
      if (file.size <= SMALL) from = { text: await file.text() };
      else {
        toast('Reading the file …');
        from = (await (await client.fetch('/api/ldraw', { method: 'POST', body: file })).json()) as { file: string };
      }
      return (await client.cmd('import_ldraw', { ...from, ...(name ? { name } : {}) })).data;
    } catch (e) {
      toast((e as Error).message);
      return null;
    }
  };
}

/** Says what is there now, and above all what is not. */
export async function showReport({ name, builds, bricks, report }: Imported): Promise<void> {
  const { pieces, skipped, reasons, parts, colors, notes } = report;
  const inBox = [builds.length && count(builds.length, 'build'), bricks.length && count(bricks.length, 'brick')].filter(Boolean).join(' and ');
  const lines = [
    `${count(pieces, 'brick')} ${pieces === 1 ? 'is' : 'are'} here.`,
    inBox && `${inBox} that it is made of ${builds.length + bricks.length === 1 ? 'is' : 'are'} in the box now.`,
  ].filter(Boolean);
  const reasonsShown = (Object.keys(WHY) as SkipReason[]).filter((r) => reasons[r]);
  if (!reasonsShown.length && !colors.length && !notes.length) return toast(`“${name}” is open. ${lines.join(' ')}`);
  const item = (reason: SkipReason) => {
    const own = parts.filter((p) => p.reason === reason);
    const some = own.slice(0, 6).map((p) => `${p.count} × ${p.description || p.part || 'in the model'}`).join(', ');
    return el('li', {}, `${reasons[reason]} × ${WHY[reason]}`, el('small', { textContent: `${some}${own.length > 6 ? ' and more' : ''}` }));
  };
  await ask(
    `“${name}” is open`,
    [
      el('p', { textContent: lines.join(' ') }),
      el(
        'div',
        { className: 'ldraw-report' },
        reasonsShown.length > 0 && el('h3', { textContent: skipped ? `${count(skipped, 'part')} could not come along` : 'Not everything could come along' }),
        el('ul', {}, ...reasonsShown.map(item)),
        colors.length > 0 && el('p', { textContent: 'Some colours do not exist here. These bricks have their usual colour.' }),
        ...notes.slice(0, 10).map((text) => el('p', { textContent: text })),
      ),
    ],
    [{ value: 'ok', label: 'All right', kind: 'primary' }],
  );
}

/** Saves the open build as a file for other programs. */
export async function exportLdraw(client: Client): Promise<void> {
  // The file is made when it is fetched, and only once: what is to be said about it comes with it.
  const result = await client.run('export_ldraw', { link: true });
  if (!result) return;
  const { url, file } = result.data;
  try {
    // This page may know the server by another name than the address says.
    const response = await client.fetch(new URL(url).pathname);
    saveFile(file, await response.blob());
    const missing = Number(response.headers.get(EXPORT_HEADERS.missing));
    const notes = [
      missing > 0 && `${count(missing, 'brick')} could not be put into the file, because they do not exist any more.`,
      response.headers.get(EXPORT_HEADERS.importable) === 'false' && 'This file is too large to be read back by GlowBricks. Other brick programs may open it. To keep the model for GlowBricks, save it here.',
    ].filter(Boolean);
    if (notes.length) toast(notes.join(' '));
  } catch (e) {
    toast((e as Error).message);
  }
}
