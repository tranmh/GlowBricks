/**
 * Small pictures of bricks, builds and stories for palettes and galleries. They are drawn when they
 * come into view, one per frame, by the renderer of the stage, and kept until the item changes.
 *
 *   thumbs.canvas(kind, id, look?)    `look` as in a build, only for bricks: a palette in the chosen colour
 *   thumbs.setLook(canvas, look?)     paints it again in another one; the old picture stays until then
 *   thumbs.big(kind, id)              the same in a higher resolution, for large cards
 *   thumbs.scene(id, index)           one scene of a story
 * `id` null is the working copy; its pictures follow each change.
 */
import { sceneSeconds, type BuildDef, type DocKind, type DocTypes, type Look } from '../engine/index.js';
import type { Client } from './client.js';
import type { Stage } from './stage.js';

interface Job {
  canvas: HTMLCanvasElement;
  kind: DocKind;
  id: string | null;
  look: Look | undefined;
  scene: number;
}

/** Pictures are drawn at this size and scaled down by the browser. */
const WIDTH = 224;
const HEIGHT = 176;
const BIG = 1.5;
const KEPT = 400;
/** So many new canvases later, those that have left the page are forgotten. */
const SWEEP = 100;

export class Thumbs {
  /** By item, with all definitions that it was made from, to notice when one of them is replaced. */
  private readonly pictures = new Map<string, { defs: readonly unknown[]; picture: ImageData }>();
  private readonly jobs = new Map<HTMLCanvasElement, Job>();
  private readonly queue = new Set<Job>();
  private timer = 0;
  /** How many jobs were left after the last sweep. */
  private swept = 0;
  private readonly seen = new IntersectionObserver((entries) => {
    for (const { target, isIntersecting } of entries) {
      const job = this.jobs.get(target as HTMLCanvasElement);
      if (!job) continue;
      if (isIntersecting) this.want(job);
      else this.queue.delete(job);
    }
  });

  constructor(
    private readonly stage: Stage,
    private readonly client: Client,
  ) {
    client.on('doc', (kind) => {
      for (const job of this.jobs.values()) if (job.id === null && job.kind === kind && job.canvas.isConnected) this.again(job);
    });
    client.on('library', () => {
      // Whatever is on the page may look different now; what has not changed is found at once.
      this.sweep();
      for (const job of this.jobs.values()) this.again(job);
    });
  }

  private sweep(): void {
    for (const job of this.jobs.values()) {
      if (job.canvas.isConnected) continue;
      this.seen.unobserve(job.canvas);
      this.jobs.delete(job.canvas);
      this.queue.delete(job);
    }
    this.swept = this.jobs.size;
  }

  /** A canvas with the picture of a saved or built-in item. It fills itself; its size comes from CSS (.thumb). */
  canvas(kind: DocKind, id: string | null, look?: Look): HTMLCanvasElement {
    return this.make({ kind, id, look, scene: 0 });
  }

  big(kind: DocKind, id: string | null): HTMLCanvasElement {
    return this.make({ kind, id, look: undefined, scene: 0 }, BIG);
  }

  scene(id: string | null, scene: number): HTMLCanvasElement {
    return this.make({ kind: 'story', id, look: undefined, scene });
  }

  private make(job: Omit<Job, 'canvas'>, scale = 1): HTMLCanvasElement {
    const canvas = document.createElement('canvas');
    canvas.width = WIDTH * scale;
    canvas.height = HEIGHT * scale;
    canvas.className = 'thumb';
    canvas.setAttribute('aria-hidden', 'true');
    this.jobs.set(canvas, { ...job, canvas });
    // Later, because whoever asks for a canvas puts it on the page only afterwards.
    if (this.jobs.size === this.swept + SWEEP) window.setTimeout(() => this.sweep(), 0);
    this.seen.observe(canvas);
    return canvas;
  }

  setLook(canvas: HTMLCanvasElement, look?: Look): void {
    const job = this.jobs.get(canvas);
    if (!job) return;
    job.look = look;
    this.again(job);
  }

  /** It is drawn as soon as it is in view. */
  private again({ canvas }: Job): void {
    this.seen.unobserve(canvas);
    this.seen.observe(canvas);
  }

  private want(job: Job): void {
    this.queue.add(job);
    // Not in an animation frame, so that the page stays responsive between two pictures.
    this.timer ||= window.setTimeout(() => void this.next(), 0);
  }

  private async next(): Promise<void> {
    const [job] = this.queue;
    if (job) {
      this.queue.delete(job);
      try {
        await this.draw(job);
      } catch (e) {
        console.warn(`No thumbnail of ${job.kind} ${job.id}:`, e);
      }
    }
    this.timer = this.queue.size ? window.setTimeout(() => void this.next(), 0) : 0;
  }

  private async draw({ canvas, kind, id, look, scene: index }: Job): Promise<void> {
    const def = await this.client.load(kind, id);
    if (!def) return;
    const brick = 'parts' in def && look ? def : undefined;
    const { width, height } = canvas;
    const key = `${kind} ${id} ${index} ${width}${brick ? ` ${JSON.stringify(look)}` : ''}`;
    let known = this.pictures.get(key);
    const defs = this.definitions(kind, def, index);
    if (!known || known.defs.length !== defs.length || known.defs.some((d, i) => d !== defs[i])) {
      const scene = 'scenes' in def ? def.scenes[index] : undefined;
      if ('scenes' in def && !scene) return;
      // The middle of a scene, where something is going on.
      const picture = brick
        ? this.stage.brickPicture(brick, width, height, look)
        : this.stage.picture({ kind, id, ...(scene ? { scene: index, time: sceneSeconds(scene) / 2 } : {}) }, width, height);
      if (!picture) return;
      this.pictures.delete(key);
      this.pictures.set(key, (known = { defs, picture }));
      if (this.pictures.size > KEPT) this.pictures.delete(this.pictures.keys().next().value!);
    }
    canvas.getContext('2d')!.putImageData(known.picture, 0, 0);
    canvas.classList.add('ready');
  }

  /** An item and everything inside it. */
  private definitions(kind: DocKind, def: DocTypes[DocKind], index: number): unknown[] {
    const { lib } = this.client;
    // A story changes with each edit, its other scenes do not.
    const scene = 'scenes' in def ? def.scenes[index] : undefined;
    const found = new Set<unknown>([scene ?? def]);
    const visit = ({ brick, build }: { brick?: string; build?: string }) => {
      const inside = build === undefined ? lib.brick(brick ?? '') : lib.build(build);
      if (found.has(inside)) return;
      found.add(inside);
      if (inside && 'pieces' in inside) inside.pieces.forEach(visit);
    };
    if (kind === 'build') (def as BuildDef).pieces.forEach(visit);
    if (kind === 'story') scene?.actors.forEach(visit);
    return [...found];
  }
}
