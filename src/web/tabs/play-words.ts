/** The words of a story on top of the picture: the caption and the speech bubbles. For the Play and the Story tab. */
import type { SceneFrame } from '../../engine/index.js';
import type { Stage } from '../stage.js';
import { el } from '../ui.js';

const EDGE = 8;

export class SceneWords {
  /** Put it into the stage slot. */
  readonly node = el('div', { className: 'scene-words' });
  private readonly caption = el('p', { className: 'caption' });
  private readonly bubbles = new Map<string, { node: HTMLElement; text: string; width: number; height: number }>();

  constructor(private readonly stage: Stage) {
    this.caption.setAttribute('aria-live', 'polite');
    this.node.append(this.caption);
  }

  /** The bubbles follow the actors: call it for each frame. */
  show(caption: string, frame: SceneFrame): void {
    if (this.caption.textContent !== caption) this.caption.textContent = caption;
    this.caption.hidden = !caption.trim();
    const speaking = new Set<string>();
    const taken: { left: number; top: number; right: number; bottom: number }[] = [];
    const { clientWidth, clientHeight } = this.node;
    const floor = this.caption.hidden ? clientHeight : this.caption.offsetTop;
    for (const { id, say } of frame.actors) {
      const at = say === undefined ? null : this.stage.actorTop(id);
      if (say === undefined || !at) continue;
      speaking.add(id);
      const { node, width, height } = this.bubble(id, say);
      const left = Math.max(EDGE, Math.min(clientWidth - width - EDGE, at.x - width / 2));
      let top = Math.max(EDGE, Math.min(floor - height - 24, at.y - height - 14));
      // Those of actors side by side are stacked.
      for (const other of taken) {
        if (left < other.right && left + width > other.left && top < other.bottom && top + height > other.top) {
          top = other.top - height - 6 >= EDGE ? other.top - height - 6 : other.bottom + 6;
        }
      }
      taken.push({ left, top, right: left + width, bottom: top + height });
      node.style.transform = `translate(${left.toFixed(1)}px, ${top.toFixed(1)}px)`;
      node.style.setProperty('--tail', `${Math.max(18, Math.min(width - 18, at.x - left)).toFixed(1)}px`);
    }
    for (const [id, { node }] of this.bubbles) {
      if (speaking.has(id)) continue;
      node.remove();
      this.bubbles.delete(id);
    }
  }

  clear(): void {
    this.caption.hidden = true;
    this.caption.textContent = '';
    for (const { node } of this.bubbles.values()) node.remove();
    this.bubbles.clear();
  }

  private bubble(id: string, text: string) {
    let bubble = this.bubbles.get(id);
    if (!bubble) {
      const node = el('p', { className: 'bubble' });
      node.setAttribute('aria-live', 'polite');
      this.node.append(node);
      this.bubbles.set(id, (bubble = { node, text: '', width: 0, height: 0 }));
    }
    if (bubble.text !== text) {
      bubble.text = bubble.node.textContent = text;
      // Measured once: reading it for each frame would be slow.
      bubble.width = bubble.node.offsetWidth;
      bubble.height = bubble.node.offsetHeight;
    }
    return bubble;
  }
}
