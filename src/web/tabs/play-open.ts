/** Opening things to change them, and small helpers that the Play and the Story tab share. */
import type { DocKind } from '../../engine/index.js';
import { TAB_OF, type App } from '../app.js';
import type { Client } from '../client.js';
import { button, el, toast } from '../ui.js';

/** Runs what puts something else on the workbench, and offers to go back if unsaved work was there. */
export async function replacing(client: Client, kind: DocKind, open: () => Promise<unknown>): Promise<boolean> {
  const { dirty, item } = client.doc(kind);
  if (!(await open())) return false;
  if (dirty) {
    toast(`“${item.name}” was not saved. You can still get it back.`, {
      label: 'Bring it back',
      run: () => void client.run('undo', { kind }),
    });
  }
  return true;
}

/** Goes to the tab where something can be changed. `id` null is the working copy, 'new' starts with nothing. */
export async function edit({ client, open }: App, kind: DocKind, id: string | null, fresh = false): Promise<void> {
  // What is open already stays as it is, with all changes that are not saved.
  const here = !fresh && (id === null || client.doc(kind).item.id === id);
  const args = fresh || id === null ? {} : { id };
  const done =
    here ||
    (await replacing(client, kind, () =>
      kind === 'brick' ? client.run('open_brick', args) : kind === 'build' ? client.run('open_build', args) : client.run('open_story', args),
    ));
  if (done) open(TAB_OF[kind]);
}

/** A button with a small panel below it. It closes with Escape and with a click somewhere else. */
export function menu(trigger: HTMLButtonElement, ...content: HTMLElement[]): { node: HTMLElement; close(): void } {
  const panel = el('div', { className: 'menu-panel', hidden: true }, ...content);
  const node = el('div', { className: 'menu' }, trigger, panel);
  const set = (open: boolean) => {
    panel.hidden = !open;
    trigger.setAttribute('aria-expanded', String(open));
  };
  set(false);
  trigger.addEventListener('click', () => set(!!panel.hidden));
  node.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || panel.hidden) return;
    e.stopPropagation();
    set(false);
    trigger.focus();
  });
  document.addEventListener('pointerdown', (e) => {
    if (!panel.hidden && !node.contains(e.target as Node)) set(false);
  });
  return { node, close: () => set(false) };
}

/** An entry of a menu, which closes it. */
export const entry = (...args: Parameters<typeof button>): HTMLButtonElement => {
  const node = button(...args);
  node.classList.add('entry');
  return node;
};

export function download(name: string, url: string): void {
  el('a', { href: url, download: name }).click();
}

export async function copyText(input: HTMLInputElement): Promise<boolean> {
  input.select();
  try {
    await navigator.clipboard.writeText(input.value);
    return true;
  } catch {
    // Only pages with HTTPS or on this computer may use the clipboard.
    return document.execCommand('copy');
  }
}
