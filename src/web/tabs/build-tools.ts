/** Copies in a row and mirror images of the chosen bricks, with a preview. */
import { resolveBuild, type BuildOp, type Library, type Piece, type Vec3 } from '../../engine/index.js';
import { button, el, type IconName } from '../ui.js';
import { localChoices, screenAxis, stepper } from './build-shared.js';

export interface ToolActions {
  lib: Library;
  /** The chosen pieces. */
  pieces(): Piece[];
  /** Of the camera, as left and right are meant as one sees them. */
  yaw(): number;
  /** Shows what would come; tells whether it fits. */
  preview(ops: BuildOp[] | null): boolean;
  apply(ops: BuildOp[]): void;
}

export interface Tool {
  node: HTMLElement;
  /** The choice of pieces or the build has changed. */
  update(): void;
}

type Side = 'right' | 'left' | 'back' | 'front' | 'up';
const SIDES: readonly { value: Side; label: string; icon: IconName }[] = [
  { value: 'left', label: 'Left', icon: 'back' },
  { value: 'right', label: 'Right', icon: 'next' },
  { value: 'back', label: 'Behind', icon: 'up' },
  { value: 'front', label: 'In front', icon: 'down' },
];
/** On the screen: right, away. */
const DIRECTIONS: Readonly<Record<Exclude<Side, 'up'>, readonly [number, number]>> = { right: [1, 0], left: [-1, 0], back: [0, 1], front: [0, -1] };

export function copiesTool(actions: ToolActions): Tool {
  let side: Side = 'right';
  const where = localChoices<Side>('Where?', [...SIDES, { value: 'up', label: 'On top', icon: 'layers' }], side, (v) => {
    side = v;
    update();
  });
  const number = stepper('How many?', { min: 1, max: 50, onChange: () => update() });
  number.set(3);
  const gap = stepper('Space between', { min: 0, max: 20, onChange: () => update() });
  const go = button('Make the copies', () => {
    const list = ops();
    if (list) actions.apply(list);
  }, { icon: 'check', kind: 'primary' });
  const node = el('div', { className: 'tool-form' }, where.node, number.node, gap.node, go);

  function ops(): BuildOp[] | null {
    const pieces = actions.pieces();
    if (!pieces.length) return null;
    const { size } = resolveBuild({ id: 'chosen', name: '', pieces }, actions.lib);
    const axis: Vec3 = side === 'up' ? [0, 0, 1] : screenAxis(actions.yaw(), ...DIRECTIONS[side]);
    const by = axis.map((v, a) => v * (size[a] + gap.value)) as Vec3;
    return [{ op: 'repeat', pieces: pieces.map((p) => p.id), count: number.value, by }];
  }
  function update(): void {
    go.disabled = !actions.preview(ops());
  }
  return { node, update };
}

export function mirrorTool(actions: ToolActions): Tool {
  let side: Exclude<Side, 'up'> = 'right';
  const where = localChoices<Exclude<Side, 'up'>>('Where should the mirror image be?', SIDES as readonly { value: Exclude<Side, 'up'>; label: string; icon: IconName }[], side, (v) => {
    side = v;
    update();
  });
  const gap = stepper('Space between', { min: 0, max: 40, onChange: () => update() });
  const go = button('Add the mirror image', () => {
    const list = ops(true);
    if (list) actions.apply(list);
  }, { icon: 'check', kind: 'primary' });
  const flip = button('Only flip it', () => {
    const list = ops(false);
    if (list) actions.apply(list);
  }, { icon: 'mirror', title: 'Turns the chosen bricks into their mirror image, without a copy' });
  const node = el('div', { className: 'tool-form' }, where.node, gap.node, go, flip);

  function ops(copy: boolean): BuildOp[] | null {
    const pieces = actions.pieces();
    if (!pieces.length) return null;
    const { origin, size } = resolveBuild({ id: 'chosen', name: '', pieces }, actions.lib);
    const [dx, dy] = screenAxis(actions.yaw(), ...DIRECTIONS[side]);
    const a = dx ? 0 : 1;
    const up = dx + dy > 0;
    const at = !copy ? origin[a] + size[a] / 2 : up ? origin[a] + size[a] + gap.value / 2 : origin[a] - gap.value / 2;
    return [{ op: 'mirror', pieces: pieces.map((p) => p.id), axis: a ? 'y' : 'x', at, copy }];
  }
  function update(): void {
    go.disabled = !actions.preview(ops(true));
    flip.disabled = !actions.pieces().length;
  }
  return { node, update };
}
