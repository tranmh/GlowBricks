/** "My things" in the gallery: everything that was saved here, with a bar to sort and filter it. */
import type { App } from '../app.js';
import { collectMine, pickMine, SIZES, sortFor, sortsFor, type Mine, type MineFilter, type MineKind } from '../mine.js';
import { button, cardBox, choices, el, toggle } from '../ui.js';

const DEFAULTS: Readonly<Omit<MineFilter, 'kind'>> = { sort: 'most', size: 'any', parts: false, search: '' };
const NOUNS: Readonly<Record<MineKind, readonly [one: string, many: string]>> = {
  story: ['story', 'stories'], build: ['build', 'builds'], brick: ['brick', 'bricks'], all: ['thing', 'things'],
};

export function myThings({ client }: App, card: (thing: Mine) => HTMLElement): { node: HTMLElement; refresh(): void } {
  let all: Mine[] = [];
  let filter = { ...DEFAULTS };
  /** Until one is chosen: the stories, or everything as long as there are none. */
  let chosen: MineKind | null = null;
  const kindNow = (): MineKind => chosen ?? (all.some((m) => m.kind === 'story') ? 'story' : 'all');

  const kinds = choices<MineKind>('Show', [
    { value: 'story', label: 'Stories', icon: 'story' },
    { value: 'build', label: 'Builds', icon: 'build' },
    { value: 'brick', label: 'Bricks', icon: 'brick' },
    { value: 'all', label: 'Everything' },
  ], (kind) => {
    chosen = kind;
    show();
  });
  const search = el('input', { type: 'search', placeholder: 'Find…' });
  search.setAttribute('aria-label', 'Find one of my things');
  search.addEventListener('input', () => change({ search: search.value }));
  const sort = el('select', {});
  sort.setAttribute('aria-label', 'Sort');
  sort.addEventListener('change', () => change({ sort: sort.value as MineFilter['sort'] }));
  const size = el('select', {}, ...SIZES.map(({ value, label }) => el('option', { value, textContent: label })));
  size.setAttribute('aria-label', 'Size');
  size.addEventListener('change', () => change({ size: size.value as MineFilter['size'] }));
  const parts = toggle('Parts of other builds', (on) => change({ parts: on }));
  parts.node.title = 'Also show the builds that are inside other builds';

  const count = el('span', { className: 'soft mine-count' });
  count.setAttribute('role', 'status');
  const results = el('div');
  const node = el(
    'section',
    { className: 'mine', hidden: true },
    el('div', { className: 'mine-head' }, el('h2', { textContent: 'My things' }), count),
    el('div', { className: 'mine-bar' }, kinds.node, search, sort, size, parts.node),
    results,
  );

  function change(part: Partial<typeof filter>): void {
    filter = { ...filter, ...part };
    show();
  }

  function reset(): void {
    filter = { ...DEFAULTS };
    chosen = 'all';
    search.value = '';
    show();
  }

  function show(): void {
    const kind = kindNow();
    kinds.set(kind, true);
    sort.replaceChildren(...sortsFor(kind).map(({ value, label }) => el('option', { value, textContent: label })));
    sort.value = sortFor(kind, filter.sort);
    size.value = filter.size;
    size.hidden = kind === 'brick';
    parts.set(filter.parts, true);
    parts.node.hidden = kind === 'story' || kind === 'brick';

    const { found, parts: left } = pickMine(all, { ...filter, kind });
    count.textContent = `${found.length.toLocaleString()} ${NOUNS[kind][found.length === 1 ? 0 : 1]}`;
    results.replaceChildren(
      found.length
        ? cardBox(found, card)
        : el(
            'div',
            { className: 'mine-none' },
            el('p', { className: 'soft', textContent: left ? `Only parts of other builds fit (${left.toLocaleString()}).` : 'There is nothing like that.' }),
            left ? button('Show them', () => change({ parts: true })) : button('Show everything', reset),
          ),
    );
  }

  return {
    node,
    refresh() {
      all = collectMine(client);
      node.hidden = !all.length;
      show();
    },
  };
}
