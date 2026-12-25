/** The box of bricks and builds on the left of the Build tab. */
import type { BrickInfo, BuildInfo, Look } from '../../engine/index.js';
import type { App } from '../app.js';
import { cardBox, el } from '../ui.js';
import { localChoices } from './build-shared.js';

export interface Pick {
  kind: 'brick' | 'build';
  id: string;
  name: string;
}

export interface PaletteActions {
  /** Clicked, or chosen with the keyboard. */
  pick(what: Pick, byKey: boolean): void;
  /** Pulled out of the box: from now on follow() and drop() tell where the pointer is. */
  pull(what: Pick): void;
  follow(event: PointerEvent): boolean;
  drop(event: PointerEvent, cancelled: boolean): void;
}

type Group = 'basic' | 'special' | 'saved' | 'builds';

const FAMILIES: readonly (readonly [string, RegExp])[] = [
  ['Bricks', /^brick-/],
  ['Plates', /^plate-/],
  ['Round', /^(round|cone|dome)/],
  ['Slopes', /^slope-brick/],
  ['Smooth tiles', /^tile-/],
  ['Arches and wedges', /^(arch|wedge)/],
];
/** A press that moves less than this, in pixels, is a click. */
const PULL_PIXELS = 9;

export function palette({ client, thumbs }: App, actions: PaletteActions) {
  const list = el('div', { className: 'palette-list' });
  const search = el('input', { type: 'search', placeholder: 'Find a brick', autocomplete: 'off' });
  search.setAttribute('aria-label', 'Find a brick or build');
  const node = el('aside', { className: 'side palette' });
  node.setAttribute('aria-label', 'Bricks and builds');
  let group: Group = 'basic';
  let chosen = '';
  let look: Look | undefined;
  let made = '';
  let cards: { key: string; node: HTMLButtonElement; canvas: HTMLCanvasElement; brick: boolean }[] = [];

  const groups = localChoices<Group>('Box', [
    { value: 'basic', label: 'Basic' },
    { value: 'special', label: 'Special' },
    { value: 'saved', label: 'Mine' },
    { value: 'builds', label: 'Builds' },
  ], group, (value) => {
    group = value;
    search.value = '';
    render();
    list.scrollTo(0, 0);
  });
  groups.node.classList.add('groups');
  search.addEventListener('input', () => render());
  node.append(groups.node, search, list);

  const card = (what: Pick, title: string): HTMLButtonElement => {
    const key = `${what.kind} ${what.id}`;
    const canvas = thumbs.canvas(what.kind, what.id, what.kind === 'brick' ? look : undefined);
    const button = el('button', { type: 'button', className: 'card', title }, canvas, el('span', { textContent: what.name }));
    button.setAttribute('aria-pressed', String(key === chosen));
    button.addEventListener('dragstart', (e) => e.preventDefault());
    pullable(button, canvas, what);
    cards.push({ key, node: button, canvas, brick: what.kind === 'brick' });
    return button;
  };

  /** A click takes the brick; pulling it onto the picture places it where it is let go. */
  function pullable(button: HTMLButtonElement, canvas: HTMLCanvasElement, what: Pick): void {
    let start: { x: number; y: number; pointer: number } | null = null;
    let pulled: HTMLCanvasElement | null = null;
    let skipClick = false;
    const place = (event: PointerEvent) => {
      const over = actions.follow(event);
      pulled!.style.translate = `${event.clientX}px ${event.clientY}px`;
      pulled!.classList.toggle('over', over);
    };
    const finish = (event: PointerEvent, cancelled: boolean) => {
      start = null;
      if (!pulled) return;
      pulled.remove();
      pulled = null;
      actions.drop(event, cancelled);
    };
    button.addEventListener('pointerdown', (event) => {
      skipClick = false;
      if (event.button === 0) start = { x: event.clientX, y: event.clientY, pointer: event.pointerId };
    });
    button.addEventListener('pointermove', (event) => {
      if (start?.pointer !== event.pointerId) return;
      if (!pulled) {
        if (Math.hypot(event.clientX - start.x, event.clientY - start.y) < PULL_PIXELS) return;
        button.setPointerCapture(event.pointerId);
        pulled = el('canvas', { className: 'pulled', width: canvas.width, height: canvas.height });
        pulled.getContext('2d')!.drawImage(canvas, 0, 0);
        document.body.append(pulled);
        skipClick = true;
        actions.pull(what);
      }
      place(event);
    });
    button.addEventListener('pointerup', (event) => finish(event, false));
    // Also when the browser takes the finger to scroll the list.
    button.addEventListener('pointercancel', (event) => finish(event, true));
    button.addEventListener('click', (event) => {
      if (skipClick) skipClick = false;
      else actions.pick(what, event.detail === 0);
    });
  }

  const brickCard = ({ id, name, description, size, studs }: BrickInfo) =>
    card({ kind: 'brick', id, name }, `${description ?? name} (${size[0]} x ${size[1]}, ${size[2] === 1 ? '1 layer' : `${size[2]} layers`} high, ${studs} studs)`);
  const buildCard = ({ id, name, description, pieces }: BuildInfo) =>
    card({ kind: 'build', id, name }, `${description ?? name} (${pieces} bricks)`);
  const section = <T>(title: string, items: readonly T[], make: (item: T) => HTMLElement) =>
    items.length ? [el('h3', { textContent: title }), cardBox(items, make)] : [];

  /** Builds that contain the open one cannot be put into it. */
  function possible(): BuildInfo[] {
    const own = client.doc('build').item.id;
    const inside = new Map(client.builds.map((b) => [b.id, b.children]));
    const known = new Map<string, boolean>([[own, true]]);
    const contains = (id: string): boolean => {
      let found = known.get(id);
      if (found === undefined) known.set(id, (found = (inside.get(id) ?? []).some(contains)));
      return found;
    };
    return client.builds.filter((b) => !contains(b.id));
  }

  function render(): void {
    cards = [];
    // Old models have them, but nothing new should be made of them.
    const offered = client.bricks.filter((b) => !b.classic);
    const words = search.value.trim().toLowerCase();
    const matches = ({ name, id }: { name: string; id: string }) => !words || name.toLowerCase().includes(words) || id.includes(words);
    const builds = possible().filter(matches);
    let content: HTMLElement[];
    if (words) {
      // Everywhere, not only in the open group.
      content = [...section('Bricks', offered.filter(matches), brickCard), ...section('Builds', builds, buildCard)];
      if (!content.length) content = [el('p', { className: 'empty', textContent: 'There is no brick with this name.' })];
    } else if (group === 'builds') {
      content = [
        ...section('Made by you', builds.filter((b) => !b.builtin), buildCard),
        ...section('Ready-made', builds.filter((b) => b.builtin), buildCard),
      ];
    } else if (group === 'basic') {
      const basic = offered.filter((b) => b.group === 'basic');
      content = FAMILIES.flatMap(([title, pattern]) => section(title, basic.filter((b) => pattern.test(b.id)), brickCard));
    } else {
      const bricks = offered.filter((b) => b.group === group);
      content = bricks.length
        ? [cardBox(bricks, brickCard)]
        : [el('p', { className: 'empty', textContent: 'You have no bricks of your own yet. Make one in the Brick tab!' })];
    }
    list.replaceChildren(...content);
  }

  return {
    node,
    /** Again if the library or what may be in it has changed. */
    update(): void {
      const now = JSON.stringify([client.doc('build').item.id, client.bricks.map((b) => [b.id, b.name, b.revision]), client.builds.map((b) => [b.id, b.name, b.revision, b.children])]);
      if (now === made) return;
      made = now;
      const { scrollTop, scrollLeft } = list;
      render();
      list.scrollTo(scrollLeft, scrollTop);
    },
    choose(what: { kind: string; id: string } | null): void {
      chosen = what ? `${what.kind} ${what.id}` : '';
      for (const c of cards) c.node.setAttribute('aria-pressed', String(c.key === chosen));
    },
    /** The pictures show the bricks in the chosen colour. */
    setLook(next: Look | undefined): void {
      look = next;
      for (const c of cards) if (c.brick) thumbs.setLook(c.canvas, look);
    },
    show(next: Group): void {
      group = next;
      groups.set(group, true);
      search.value = '';
      render();
      list.scrollTo(0, 0);
    },
  };
}
