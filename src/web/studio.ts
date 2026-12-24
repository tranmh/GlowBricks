/** Pictures that are drawn off screen: for `shot` requests, thumbnails and the preset gallery. */
import type { BrickDef, BuildDef, DocKind, DocTypes, FlatPiece, Library, Look, ShotAngle, ShotRequest, StoryDef } from '../engine/index.js';
import { World, type Renderer } from './renderer.js';
import { afterStep, ANGLES, Show } from './show.js';

/** Where the stage gets things from. The client has it. */
export interface Shelf {
  lib: Library;
  /** A saved or built-in item, or with null the working copy. */
  item<K extends DocKind>(kind: K, id: string | null): DocTypes[K] | undefined;
}

const SHOT_WIDTH = 1024;
const SHOT_HEIGHT = 768;
const SHEET: readonly ShotAngle[] = ['iso', 'front', 'side', 'top'];
/** The first view of a scene is that of its own camera. */
const SCENE_SHEET: readonly ShotAngle[] = ['camera', 'front', 'side', 'top'];
/** Flat views are seen from far away through a long lens, almost without perspective. */
const LENS = 30;
const LONG_LENS = 7;

export class Studio {
  private readonly world = new World();
  private readonly show: Show;

  constructor(
    private readonly renderer: Renderer,
    private readonly shelf: Shelf,
  ) {
    this.show = new Show(this.world, shelf.lib);
    this.show.eager = true;
    // Always the same moment, so that the same thing gives the same picture. A lamp that blinks must not be off in
    // it, or it would look as if it did not glow.
    this.world.time = 0.35;
    this.world.lit = true;
  }

  brick(def: BrickDef, width: number, height: number, look?: Look): ImageData {
    this.room();
    this.show.brick(def, look);
    return this.draw('iso', width, height);
  }

  /** Null if there is no such item. */
  picture(request: ShotRequest, width: number, height: number): ImageData | null {
    if (!this.fill(request)) return null;
    const picture = this.draw(request.angle ?? (request.kind === 'story' ? 'camera' : 'iso'), width, height);
    // What is large must not stay in memory for a thumbnail.
    this.show.clear();
    this.world.pieces.tidy();
    return picture;
  }

  async shot(request: ShotRequest): Promise<Blob> {
    if (!this.fill(request)) throw new Error(`There is no ${request.kind} "${request.id ?? ''}"`);
    const canvas = document.createElement('canvas');
    canvas.width = SHOT_WIDTH;
    canvas.height = SHOT_HEIGHT;
    const g = canvas.getContext('2d')!;
    if (request.angle !== undefined) g.putImageData(this.draw(request.angle, SHOT_WIDTH, SHOT_HEIGHT), 0, 0);
    else {
      const [w, h] = [SHOT_WIDTH / 2, SHOT_HEIGHT / 2];
      (request.kind === 'story' ? SCENE_SHEET : SHEET).forEach((angle, i) => {
        const [x, y] = [(i % 2) * w, Math.floor(i / 2) * h];
        g.putImageData(this.draw(angle, w, h), x, y);
        g.font = '600 15px system-ui, sans-serif';
        g.fillStyle = '#000a';
        const text = angle === 'side' ? 'right side' : angle;
        g.fillRect(x + 8, y + 8, g.measureText(text).width + 16, 24);
        g.fillStyle = '#fff';
        g.fillText(text, x + 16, y + 25);
      });
      g.fillStyle = '#4a4570';
      g.fillRect(w - 1, 0, 2, SHOT_HEIGHT);
      g.fillRect(0, h - 1, SHOT_WIDTH, 2);
    }
    this.show.clear();
    return new Promise((resolve, reject) => canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('The picture could not be made'))), 'image/png'));
  }

  private room(lights = 0.8): void {
    this.world.setSurroundings('studio', lights);
    this.world.clock = 0;
  }

  private fill({ kind, id, layer, step, scene = 0, time, lights }: ShotRequest): boolean {
    this.show.libraryChanged();
    const item = this.shelf.item(kind, id);
    if (!item) return false;
    if (kind === 'story') {
      const { scenes } = item as StoryDef;
      const moment = scenes[Math.min(scene, scenes.length - 1)];
      if (!moment) return false;
      this.show.scene(lights === undefined ? moment : { ...moment, lights }, time ?? 0);
      return true;
    }
    this.room(lights);
    if (kind === 'brick') {
      this.show.brick(item as BrickDef);
      return true;
    }
    const build = item as BuildDef;
    const frame = step === undefined ? undefined : afterStep(build, step, this.shelf.lib);
    const only = layer === undefined ? undefined : ({ pos, brickId }: FlatPiece) => pos[2] <= layer && layer < pos[2] + (this.shelf.lib.brick(brickId)?.size[2] ?? 2);
    if (frame) this.show.step(build, frame, undefined, only);
    else this.show.build(build, only);
    return true;
  }

  private draw(angle: ShotAngle, width: number, height: number): ImageData {
    const { camera } = this.world;
    camera.fov = angle === 'camera' || angle === 'iso' ? LENS : LONG_LENS;
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    this.show.look(angle === 'camera' ? this.show.frame!.camera : this.show.fit(ANGLES[angle], 1.02));
    return this.renderer.picture8(this.world, width, height);
  }
}
