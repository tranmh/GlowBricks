/** The builds and bricks that can be actors: press one, or drag it into the picture. */
import type { DocKind } from '../../engine/index.js';
import type { App } from '../app.js';
import { cardBox, el } from '../ui.js';

export type Pick = { build: string } | { brick: string };

export interface PickEvents {
  pick(what: Pick): void;
  /** It is being dragged; null when it is over. */
  drag(what: Pick, x: number, y: number): void;
  drop(what: Pick, x: number, y: number, cancelled: boolean): void;
}

const START = 9;

export function actorPalette({ client, thumbs }: App, events: PickEvents): { node: HTMLElement; refresh(): void } {
  const search = el('input', { type: 'search', placeholder: 'Find…' });
  search.setAttribute('aria-label', 'Find a build or a brick');
  const list = el('div', { className: 'pick-list' });
  const node = el('div', { className: 'actor-palette' }, search, list);
  let listed = '';

  const card = (kind: DocKind, id: string, name: string) => {
    const what: Pick = kind === 'build' ? { build: id } : { brick: id };
    const button = el('button', { type: 'button', className: 'card', title: `${name}: press it, or drag it into the picture` }, thumbs.canvas(kind, id), el('span', { textContent: name }));
    let dragged = false;
    button.addEventListener('click', () => {
      if (!dragged) events.pick(what);
      dragged = false;
    });
    button.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return;
      dragged = false;
      let picture: HTMLElement | null = null;
      const move = (m: PointerEvent) => {
        if (m.pointerId !== e.pointerId) return;
        if (!picture) {
          // Up and down scrolls the list; the browser does that by itself for fingers.
          if (Math.hypot(m.clientX - e.clientX, m.clientY - e.clientY) < START) return;
          dragged = true;
          const from = button.querySelector('canvas')!;
          picture = el('canvas', { className: 'dragged', width: from.width, height: from.height });
          (picture as HTMLCanvasElement).getContext('2d')!.drawImage(from, 0, 0);
          document.body.append(picture);
        }
        picture.style.transform = `translate(${m.clientX}px, ${m.clientY}px) translate(-50%, -50%)`;
        picture.hidden = document.elementFromPoint(m.clientX, m.clientY)?.closest('.stage-slot') != null;
        events.drag(what, m.clientX, m.clientY);
      };
      const up = (u: PointerEvent) => {
        if (u.pointerId !== e.pointerId) return;
        window.removeEventListener('pointermove', move);
        window.removeEventListener('pointerup', up);
        window.removeEventListener('pointercancel', up);
        if (!picture) return;
        picture.remove();
        events.drop(what, u.clientX, u.clientY, u.type === 'pointercancel');
      };
      window.addEventListener('pointermove', move);
      window.addEventListener('pointerup', up);
      window.addEventListener('pointercancel', up);
    });
    return button;
  };

  function refresh(): void {
    const wanted = search.value.trim().toLowerCase();
    const key = JSON.stringify([wanted, client.builds.map((b) => [b.id, b.name]), client.bricks.map((b) => [b.id, b.name])]);
    if (key === listed) return;
    listed = key;
    const found = <T extends { name: string }>(items: readonly T[]) => items.filter((i) => i.name.toLowerCase().includes(wanted));
    const group = (title: string, cards: (() => HTMLElement)[]) => (cards.length ? [el('h3', { textContent: title }), cardBox(cards, (make) => make())] : []);
    const builds = (mine: boolean) => found(client.builds.filter((b) => b.builtin !== mine)).map((b) => () => card('build', b.id, b.name));
    const bricks = (own: boolean) => found(client.bricks.filter((b) => (b.group === 'saved') === own && !b.classic));
    const groups = [
      ...group('My things', [...builds(true), ...bricks(true).map((b) => () => card('brick', b.id, b.name))]),
      ...group('Builds', builds(false)),
      ...group('Bricks', bricks(false).sort((a, b) => Number(a.group === 'basic') - Number(b.group === 'basic')).map((b) => () => card('brick', b.id, b.name))),
    ];
    list.replaceChildren(...(groups.length ? groups : [el('p', { className: 'soft', textContent: 'There is nothing with that name.' })]));
  }
  search.addEventListener('input', refresh);
  return { node, refresh };
}
