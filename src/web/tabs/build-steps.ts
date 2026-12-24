/** The list of building steps: name them, move bricks between them, change their order. */
import { LIMITS, stepsOf, type Piece, type Step } from '../../engine/index.js';
import type { App } from '../app.js';
import { button, el, iconButton, textField } from '../ui.js';
import { count } from './build-shared.js';

export interface StepActions {
  selected(): readonly string[];
  select(ids: readonly string[]): void;
  /** Op `steps`: the whole list, or 'auto'. */
  setSteps(steps: Step[] | 'auto'): void;
  /** Op `step`: these pieces go into this step; the number after the last makes a new one. */
  putInto(pieces: string[], step: number): void;
  watch(step: number): void;
}

const PULL_PIXELS = 8;

export function stepList({ client, thumbs }: App, actions: StepActions): { node: HTMLElement; update(): void } {
  const list = el('ol', { className: 'steps' });
  const add = button('New step with these', () => actions.putInto([...actions.selected()], stepsOf(client.doc('build').item).length), { icon: 'plus' });
  const auto = button('Sort by itself', () => actions.setSteps('auto'), { icon: 'restart', title: 'Makes the steps from the bottom to the top' });
  const watch = button('Watch', () => actions.watch(0), { icon: 'play', title: 'Shows the steps in the Play tab' });
  const about = el('p', { className: 'quiet' });
  const node = el('div', { className: 'step-panel' }, about, list, el('div', { className: 'step-actions' }, add, auto, watch));
  let open = 0;
  let made = '';

  const nameOf = (piece: Piece) =>
    (piece.build === undefined ? client.bricks.find((b) => b.id === piece.brick) : client.builds.find((b) => b.id === piece.build))?.name ?? piece.brick ?? piece.build ?? '';

  /** A brick in a step. Pull it onto another step, or press it to choose it. */
  function chip(piece: Piece): HTMLElement {
    const look = piece.brick === undefined ? undefined : { color: piece.color, accent: piece.accent, glow: piece.glow };
    const plain = look && JSON.parse(JSON.stringify(look));
    const canvas = piece.build === undefined ? thumbs.canvas('brick', piece.brick!, Object.keys(plain).length ? plain : undefined) : thumbs.canvas('build', piece.build);
    const chipNode = el('button', { type: 'button', className: 'step-chip', title: `${nameOf(piece)}: pull it onto another step` }, canvas);
    chipNode.setAttribute('aria-label', nameOf(piece));
    chipNode.dataset.piece = piece.id;
    let start: { x: number; y: number } | null = null;
    let pulled: HTMLElement | null = null;
    let skipClick = false;
    const under = (event: PointerEvent) => document.elementsFromPoint(event.clientX, event.clientY).find((n) => n instanceof HTMLElement && n.dataset.step !== undefined) as HTMLElement | undefined;
    const clear = () => {
      start = null;
      pulled?.remove();
      pulled = null;
      for (const n of list.querySelectorAll('.target')) n.classList.remove('target');
    };
    chipNode.addEventListener('pointerdown', (event) => {
      skipClick = false;
      if (event.button === 0) start = { x: event.clientX, y: event.clientY };
    });
    chipNode.addEventListener('pointermove', (event) => {
      if (!start) return;
      if (!pulled) {
        if (Math.hypot(event.clientX - start.x, event.clientY - start.y) < PULL_PIXELS) return;
        chipNode.setPointerCapture(event.pointerId);
        const copy = el('canvas', { className: 'pulled small', width: canvas.width, height: canvas.height });
        copy.getContext('2d')!.drawImage(canvas, 0, 0);
        document.body.append((pulled = copy));
      }
      pulled.style.translate = `${event.clientX}px ${event.clientY}px`;
      const target = under(event);
      for (const n of list.children) n.classList.toggle('target', n === target);
    });
    chipNode.addEventListener('pointerup', (event) => {
      const target = pulled && under(event);
      const was = pulled !== null;
      clear();
      if (!was) return;
      skipClick = true;
      if (target && target !== chipNode.closest('li')) {
        // With the others that are chosen, if it is one of them.
        const chosen = actions.selected();
        actions.putInto(chosen.includes(piece.id) ? [...chosen] : [piece.id], Number(target.dataset.step));
      }
    });
    chipNode.addEventListener('pointercancel', clear);
    chipNode.addEventListener('click', () => skipClick || actions.select([piece.id]));
    return chipNode;
  }

  function render(): void {
    const { item } = client.doc('build');
    const steps = stepsOf(item);
    const pieces = new Map(item.pieces.map((p) => [p.id, p]));
    open = Math.min(open, Math.max(0, steps.length - 1));
    about.textContent = !steps.length
      ? 'There are no bricks yet.'
      : item.steps
        ? 'Pull a brick onto another step to move it there.'
        : 'These steps are made by themselves, from the bottom to the top. Change one, and they stay as you want them.';
    const change = (edit: (steps: Step[]) => Step[]) => actions.setSteps(edit(steps.map((s) => ({ ...s, pieces: [...s.pieces] }))));
    list.replaceChildren(
      ...steps.map((step, i) => {
        const head = el(
          'button',
          { type: 'button', className: 'step-head' },
          el('b', { textContent: String(i + 1) }),
          el('span', { textContent: step.title ?? `Step ${i + 1}` }),
          el('small', { textContent: count(step.pieces.length, 'piece') }),
        );
        head.setAttribute('aria-expanded', String(i === open));
        head.addEventListener('click', () => {
          open = i;
          made = '';
          actions.select(step.pieces);
          update();
        });
        const row = el('li', {}, head);
        row.dataset.step = String(i);
        if (i !== open) return row;
        row.classList.add('open');
        const title = textField('Name of this step', { max: LIMITS.nameLength, placeholder: `Step ${i + 1}`, onChange: (v) => change((all) => {
          all[i] = { ...all[i], title: v.trim() };
          return all;
        }) });
        title.set(step.title ?? '', true);
        const note = textField('Tip for the builder', { max: LIMITS.textLength, placeholder: 'For example: the red ones go in front', onChange: (v) => change((all) => {
          all[i] = { ...all[i], note: v.trim() };
          return all;
        }) });
        note.set(step.note ?? '', true);
        const move = (to: number) => () => {
          open = to;
          change((all) => {
            const [one] = all.splice(i, 1);
            all.splice(to, 0, one);
            return all;
          });
        };
        const here = button('Put chosen bricks here', () => actions.putInto([...actions.selected()], i), { icon: 'down' });
        here.classList.add('put-here');
        row.append(
          el('div', { className: 'chips' }, ...step.pieces.flatMap((id) => (pieces.has(id) ? [chip(pieces.get(id)!)] : []))),
          here,
          title.node,
          note.node,
          el('div', { className: 'step-actions' },
            iconButton('up', 'Do this step earlier', move(i - 1), { disabled: i === 0 }),
            iconButton('down', 'Do this step later', move(i + 1), { disabled: i === steps.length - 1 }),
            button('Join with the one before', () => {
              open = i - 1;
              change((all) => {
                const [one] = all.splice(i, 1);
                all[i - 1].pieces.push(...one.pieces);
                return all;
              });
            }, { disabled: i === 0 }),
          ),
        );
        return row;
      }),
    );
  }

  function update(): void {
    const { item } = client.doc('build');
    const now = JSON.stringify([item.pieces.map((p) => [p.id, p.brick, p.build, p.pos, p.color, p.accent, p.glow]), item.steps, open]);
    if (now !== made) {
      made = now;
      // Whoever is writing in a field goes on writing.
      if (!list.contains(document.activeElement) || !(document.activeElement instanceof HTMLInputElement)) render();
      else made = '';
    }
    const chosen = new Set(actions.selected());
    add.disabled = !chosen.size;
    watch.disabled = auto.disabled = !item.pieces.length;
    for (const n of list.querySelectorAll<HTMLButtonElement>('.put-here')) n.disabled = !chosen.size;
    for (const n of list.querySelectorAll<HTMLElement>('.step-chip')) n.setAttribute('aria-pressed', String(chosen.has(n.dataset.piece!)));
  }
  list.addEventListener('focusout', () => setTimeout(() => made === '' && update()));
  return { node, update };
}
