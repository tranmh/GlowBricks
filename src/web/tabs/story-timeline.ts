/** The timeline below the picture: a row for each actor, with a block for everything it does. */
import { actionSeconds, sceneSeconds, type Action, type Scene } from '../../engine/index.js';
import { el } from '../ui.js';
import { ACTION_LABELS, round, seconds } from './story-actions.js';

export interface TimelineEvents {
  /** The time was chosen on the ruler. */
  seek(time: number): void;
  pickActor(id: string): void;
  pickAction(index: number): void;
  /** `before` is the action as it was when the change began. */
  changeAction(index: number, action: Action, before: Action): void;
  removeAction(index: number): void;
}

/** Below this, blocks are too narrow for a finger. */
const MIN_PIXELS_PER_SECOND = 46;
const LANE = 48;
const EDGE = 22;

const placed = (node: HTMLElement, at: number): HTMLElement => {
  node.style.setProperty('--at', String(at));
  return node;
};

export class Timeline {
  readonly node = el('div', { className: 'timeline' });
  private readonly ruler = el('div', { className: 'ruler', tabIndex: 0 });
  private readonly head = el('div', { className: 'playhead' });
  private readonly rows = el('div', { className: 'rows' });
  private readonly tracks = el('div', { className: 'tracks' }, this.ruler, this.rows, this.head);
  /** Seconds that fit on it. */
  private length = 10;
  private time = 0;
  private dragging = false;
  /** What was brought into view last. */
  private seen = '';

  constructor(private readonly events: TimelineEvents) {
    this.node.append(this.tracks);
    this.ruler.setAttribute('role', 'slider');
    this.ruler.setAttribute('aria-label', 'Time in the scene');
    this.ruler.setAttribute('aria-valuemin', '0');
    const seek = (e: PointerEvent) => {
      const { left, width } = this.ruler.getBoundingClientRect();
      events.seek(round(Math.max(0, Math.min(1, (e.clientX - left) / width)) * this.length, 0.1));
    };
    this.ruler.addEventListener('pointerdown', (e) => {
      this.ruler.setPointerCapture(e.pointerId);
      seek(e);
    });
    this.ruler.addEventListener('pointermove', (e) => this.ruler.hasPointerCapture(e.pointerId) && seek(e));
    this.ruler.addEventListener('keydown', (e) => {
      const step = { ArrowRight: 0.1, ArrowLeft: -0.1, PageUp: 1, PageDown: -1, Home: -Infinity }[e.key];
      if (step === undefined) return;
      e.preventDefault();
      events.seek(Math.max(0, Math.min(this.length, round(Math.max(0, this.time + step), 0.1))));
    });
  }

  /** Moves only the line, which is cheap. */
  setTime(time: number): void {
    this.time = time;
    this.head.style.setProperty('--at', String(Math.min(1, time / this.length)));
    this.ruler.setAttribute('aria-valuenow', time.toFixed(1));
    this.ruler.setAttribute('aria-valuetext', seconds(time));
  }

  show(scene: Scene, actor: string | null, action: number | null): void {
    // It is drawn again when the block has been let go.
    if (this.dragging) return;
    const total = sceneSeconds(scene);
    this.length = Math.max(6, Math.ceil(total * 1.12));
    this.tracks.style.setProperty('--length', String(this.length));
    this.tracks.style.setProperty('--min', `${this.length * MIN_PIXELS_PER_SECOND}px`);
    this.ruler.setAttribute('aria-valuemax', String(this.length));
    this.ruler.replaceChildren(
      placed(el('i', { className: 'scene-length' }), total / this.length),
      ...Array.from({ length: this.length }, (_, i) => placed(el('span', { textContent: String(i) }), i / this.length)),
    );
    const { activeElement } = document;
    const focused = this.rows.contains(activeElement) ? (activeElement as HTMLElement).dataset.key : undefined;
    this.rows.replaceChildren(...scene.actors.map(({ id }) => this.row(scene, id, id === actor, action)));
    if (focused) this.rows.querySelector<HTMLElement>(`[data-key="${focused}"]`)?.focus({ preventScroll: true });
    this.setTime(this.time);
    const chosen = action === null ? (actor === null ? '' : `actor ${actor}`) : `action ${action}`;
    if (chosen !== this.seen) {
      this.seen = chosen;
      this.reveal(chosen);
    }
  }

  /** Scrolls so far that something is not below the ruler or outside. */
  private reveal(key: string): void {
    const target = key && this.rows.querySelector<HTMLElement>(`[data-key="${key}"]`);
    if (!target) return;
    const [box, frame] = [target.getBoundingClientRect(), this.node.getBoundingClientRect()];
    const top = frame.top + this.ruler.offsetHeight;
    const bottom = Math.min(box.bottom, box.top + LANE);
    if (box.top < top) this.node.scrollTop -= top - box.top;
    else if (bottom > frame.bottom) this.node.scrollTop += bottom - frame.bottom + 4;
    if (key.startsWith('action')) {
      const left = frame.left + this.ruler.offsetLeft;
      if (box.left < left) this.node.scrollLeft -= left - box.left;
      else if (box.left > frame.right - LANE) this.node.scrollLeft += box.left - frame.right + LANE * 2;
    }
  }

  private row(scene: Scene, id: string, chosen: boolean, picked: number | null): HTMLElement {
    const label = el('button', { type: 'button', className: 'row-label', title: id }, el('span', { textContent: id }));
    label.dataset.key = `actor ${id}`;
    label.setAttribute('aria-pressed', String(chosen));
    label.addEventListener('click', () => this.events.pickActor(id));
    // What happens at the same time goes below each other. Short blocks are wider than their time.
    const ends: number[] = [];
    const mine = scene.actions.map((action, i) => ({ action, i })).filter(({ action }) => action.actor === id).sort((a, b) => a.action.at - b.action.at);
    const blocks = mine.map(({ action, i }) => {
      const end = action.at + Math.max(actionSeconds(action), LANE / MIN_PIXELS_PER_SECOND);
      let lane = ends.findIndex((e) => e <= action.at + 1e-6);
      if (lane < 0) lane = ends.length;
      ends[lane] = end;
      return this.block(action, i, lane, i === picked);
    });
    const track = el('div', { className: 'film-track' }, ...blocks);
    track.style.height = `${Math.max(1, ends.length) * LANE}px`;
    return el('div', { className: `film-row${chosen ? ' chosen' : ''}` }, label, track);
  }

  private block(action: Action, index: number, lane: number, chosen: boolean): HTMLElement {
    const text = action.do === 'say' ? `“${action.text}”` : ACTION_LABELS[action.do];
    const node = el('button', { type: 'button', className: `film-block do-${action.do}`, title: `${ACTION_LABELS[action.do]}: drag to move it in time` }, el('span', { textContent: text }), el('i', { className: 'edge' }));
    node.dataset.key = `action ${index}`;
    node.setAttribute('aria-pressed', String(chosen));
    node.setAttribute('aria-label', `${text}, starts after ${seconds(action.at)}, takes ${seconds(actionSeconds(action))}`);
    const place = (a: Action) => {
      node.style.cssText = `--at: ${a.at / this.length}; --dur: ${actionSeconds(a) / this.length}; top: ${lane * LANE + 2}px`;
    };
    place(action);

    node.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return;
      const box = node.getBoundingClientRect();
      const perSecond = this.ruler.getBoundingClientRect().width / this.length;
      // The end can be pulled, except on blocks that are hardly wider than a finger.
      const longer = box.right - e.clientX < EDGE && box.width > EDGE * 2.5;
      const from = e.clientX;
      let now = action;
      const move = (m: PointerEvent) => {
        if (m.pointerId !== e.pointerId) return;
        const by = (m.clientX - from) / perSecond;
        if (!this.dragging && Math.abs(m.clientX - from) < 6) return;
        this.dragging = true;
        if (longer) now = { ...action, dur: Math.max(0.1, round(Math.min(this.length - action.at, actionSeconds(action) + by), 0.1)) };
        else now = { ...action, at: Math.max(0, round(Math.min(this.length - 0.5, action.at + by), 0.1)) };
        place(now);
      };
      const up = (u: PointerEvent) => {
        if (u.pointerId !== e.pointerId) return;
        for (const [type, f] of [['pointermove', move], ['pointerup', up], ['pointercancel', up]] as const) window.removeEventListener(type, f);
        const moved = this.dragging && u.type === 'pointerup';
        this.dragging = false;
        if (moved && (now.at !== action.at || now.dur !== action.dur)) this.events.changeAction(index, now, action);
        else {
          place(action);
          this.events.pickAction(index);
        }
      };
      window.addEventListener('pointermove', move);
      window.addEventListener('pointerup', up);
      window.addEventListener('pointercancel', up);
    });
    // Only from the keyboard: the pointer has been dealt with.
    node.addEventListener('click', (e) => e.detail === 0 && this.events.pickAction(index));
    node.addEventListener('keydown', (e) => {
      if (e.key === 'Delete' || e.key === 'Backspace') this.events.removeAction(index);
      else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        this.events.changeAction(index, { ...action, at: Math.max(0, round(action.at + (e.key === 'ArrowLeft' ? -0.1 : 0.1), 0.1)) }, action);
      } else return;
      e.preventDefault();
      e.stopPropagation();
    });
    return node;
  }
}
