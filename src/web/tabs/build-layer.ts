/** Painting one layer from above, square by square. The bricks are put together from the squares. */
import { analyseBuild, applyBuildOps, LIMITS, OpError, toHex, type BasicFamily, type BuildDef, type Color, type BuildOp, type Library, type Look } from '../../engine/index.js';
import { ask, colorPicker, el, iconButton, SWATCHES, toggle } from '../ui.js';
import { arrowOf, friendly, localChoices, stepper } from './build-shared.js';

type LayerOp = Extract<BuildOp, { op: 'layer' }>;
type Family = Exclude<BasicFamily, 'block' | 'round'>;
interface Brush {
  family: Family;
  color: Color;
  glow: boolean;
}

const CHARS = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
const HEIGHT: Readonly<Record<Family, number>> = { brick: 3, plate: 1, tile: 1, 'round-brick': 3 };
/** Squares on a side of the sheet. */
const SIDE = 20;
const PIXELS = 800;

/** Resolves to the op that adds the layer, or null. */
export async function paintLayer(build: BuildDef, lib: Library, firstColor: Color | undefined): Promise<LayerOp | null> {
  const { grid, bricks, count, origin, size } = analyseBuild(build, lib);
  const colorAt = (x: number, y: number, z: number): string | undefined => {
    const number = grid.numberAt(x, y, z);
    return number ? `#${bricks.color[number - 1].toString(16).padStart(6, '0')}` : undefined;
  };
  const top = count ? origin[2] + size[2] : 0;
  const cells = new Map<string, Brush>();
  const brush: Brush = { family: 'brick', color: firstColor ?? SWATCHES[0].color, glow: false };
  let erase = false;
  let z = top;
  const corner = [0, 1].map((a) => (count ? Math.round(origin[a] + size[a] / 2) : 0) - SIDE / 2);
  const cursor = { x: corner[0] + SIDE / 2, y: corner[1] + SIDE / 2, shown: false };

  const canvas = el('canvas', { className: 'layer-sheet', width: PIXELS, height: PIXELS, tabIndex: 0 });
  canvas.setAttribute('role', 'application');
  canvas.setAttribute('aria-label', 'The layer from above. Arrow keys move, space paints.');
  const problem = el('p', { className: 'problem' });
  problem.setAttribute('role', 'alert');
  const g = canvas.getContext('2d')!;
  const px = PIXELS / SIDE;

  /** What is there already where a brick of this height would be. */
  const taken = (x: number, y: number, height: number): boolean => {
    for (let k = 0; k < height; k++) if (grid.numberAt(x, y, z + k)) return true;
    return false;
  };

  function draw(): void {
    g.clearRect(0, 0, PIXELS, PIXELS);
    for (let row = 0; row < SIDE; row++) {
      for (let column = 0; column < SIDE; column++) {
        const [x, y] = [corner[0] + column, corner[1] + SIDE - 1 - row];
        const [left, upper] = [column * px, row * px];
        g.fillStyle = (x + y) % 2 ? '#1b1738' : '#1f1a40';
        g.fillRect(left, upper, px, px);
        const under = z > 0 ? colorAt(x, y, z - 1) : undefined;
        if (under !== undefined) {
          g.globalAlpha = 0.35;
          g.fillStyle = under;
          g.fillRect(left, upper, px, px);
          g.globalAlpha = 1;
        }
        const here = colorAt(x, y, z);
        if (here !== undefined || taken(x, y, HEIGHT[brush.family])) {
          g.fillStyle = here ?? '#6a6496';
          g.fillRect(left + 1, upper + 1, px - 2, px - 2);
          g.strokeStyle = '#000a';
          g.lineWidth = 3;
          g.beginPath();
          g.moveTo(left + 9, upper + 9);
          g.lineTo(left + px - 9, upper + px - 9);
          g.moveTo(left + px - 9, upper + 9);
          g.lineTo(left + 9, upper + px - 9);
          g.stroke();
        }
        const cell = cells.get(`${x},${y}`);
        if (!cell) continue;
        g.fillStyle = toHex(cell.color);
        g.beginPath();
        if (cell.family === 'round-brick') g.arc(left + px / 2, upper + px / 2, px / 2 - 2, 0, 7);
        else g.roundRect(left + 1, upper + 1, px - 2, px - 2, 5);
        g.fill();
        if (cell.family !== 'tile') {
          g.fillStyle = cell.glow ? '#fff' : '#ffffff55';
          g.beginPath();
          g.arc(left + px / 2, upper + px / 2, px * (cell.family === 'plate' ? 0.15 : 0.25), 0, 7);
          g.fill();
        }
        if (cell.glow) {
          g.strokeStyle = '#fff6c0';
          g.lineWidth = 4;
          g.stroke();
        }
      }
    }
    g.strokeStyle = '#ffffff1c';
    g.lineWidth = 1;
    g.beginPath();
    for (let i = 0; i <= SIDE; i++) {
      g.moveTo(i * px, 0);
      g.lineTo(i * px, PIXELS);
      g.moveTo(0, i * px);
      g.lineTo(PIXELS, i * px);
    }
    g.stroke();
    if (cursor.shown) {
      g.strokeStyle = '#7fe3ff';
      g.lineWidth = 5;
      g.strokeRect((cursor.x - corner[0]) * px + 2, (corner[1] + SIDE - 1 - cursor.y) * px + 2, px - 4, px - 4);
    }
  }

  function set(x: number, y: number, remove: boolean): void {
    problem.textContent = '';
    if (remove) cells.delete(`${x},${y}`);
    else if (!taken(x, y, HEIGHT[brush.family])) cells.set(`${x},${y}`, { ...brush });
    draw();
  }
  const cellAt = (event: PointerEvent): [number, number] | null => {
    const box = canvas.getBoundingClientRect();
    const column = Math.floor(((event.clientX - box.left) / box.width) * SIDE);
    const row = Math.floor(((event.clientY - box.top) / box.height) * SIDE);
    return column >= 0 && row >= 0 && column < SIDE && row < SIDE ? [corner[0] + column, corner[1] + SIDE - 1 - row] : null;
  };
  let stroke: { remove: boolean; last: [number, number] } | null = null;
  canvas.addEventListener('pointerdown', (event) => {
    const at = cellAt(event);
    if (!at) return;
    canvas.setPointerCapture(event.pointerId);
    cursor.shown = false;
    const same = cells.get(at.join());
    // A second stroke over a square of the same kind takes it away again.
    stroke = { remove: erase || (same !== undefined && JSON.stringify(same) === JSON.stringify(brush)), last: at };
    set(...at, stroke.remove);
  });
  canvas.addEventListener('pointermove', (event) => {
    const at = stroke && cellAt(event);
    if (!stroke || !at) return;
    // No gaps when the pointer is fast.
    const [x0, y0] = stroke.last;
    const n = Math.max(Math.abs(at[0] - x0), Math.abs(at[1] - y0));
    for (let i = 1; i <= n; i++) set(Math.round(x0 + ((at[0] - x0) * i) / n), Math.round(y0 + ((at[1] - y0) * i) / n), stroke.remove);
    stroke.last = at;
  });
  for (const type of ['pointerup', 'pointercancel'] as const) canvas.addEventListener(type, () => (stroke = null));
  canvas.addEventListener('keydown', (event) => {
    const arrow = arrowOf(event);
    if (arrow) {
      cursor.x = Math.min(corner[0] + SIDE - 1, Math.max(corner[0], cursor.x + arrow[0]));
      cursor.y = Math.min(corner[1] + SIDE - 1, Math.max(corner[1], cursor.y + arrow[1]));
    } else if (event.key === ' ') set(cursor.x, cursor.y, cells.has(`${cursor.x},${cursor.y}`));
    else return;
    cursor.shown = true;
    event.preventDefault();
    draw();
  });

  const level = stepper('Layer', { min: 0, max: LIMITS.buildExtent[2] - 1, format: (v) => String(v + 1), onChange: (v) => {
    z = v;
    // What is in the way there cannot stay painted.
    for (const [key, cell] of cells) {
      const [x, y] = key.split(',').map(Number);
      if (taken(x, y, HEIGHT[cell.family])) cells.delete(key);
    }
    draw();
  } });
  level.set(z);
  const family = localChoices<Family>('Kind', [
    { value: 'brick', label: 'Bricks' }, { value: 'plate', label: 'Plates' }, { value: 'tile', label: 'Tiles' }, { value: 'round-brick', label: 'Round' },
  ], brush.family, (v) => {
    brush.family = v;
    draw();
  });
  const eraser = toggle('Rub out', (on) => eraser.set((erase = on)), 'trash');
  const color = colorPicker('Colour', (v) => {
    color.set((brush.color = v));
    erase = false;
    eraser.set(false, true);
  });
  color.set(brush.color, true);
  const glow = toggle('Glow', (on) => glow.set((brush.glow = on)), 'light');
  const shift = (dx: number, dy: number) => () => {
    corner[0] += dx;
    corner[1] += dy;
    cursor.x += dx;
    cursor.y += dy;
    draw();
  };

  function result(): LayerOp | null {
    const at = [...cells.keys()].map((key) => key.split(',').map(Number));
    if (!at.length) return null;
    const [x0, x1, y0, y1] = [Math.min(...at.map((c) => c[0])), Math.max(...at.map((c) => c[0])), Math.min(...at.map((c) => c[1])), Math.max(...at.map((c) => c[1]))];
    const names = new Map<string, string>();
    const legend: LayerOp['legend'] = {};
    const rows: string[] = [];
    for (let y = y1; y >= y0; y--) {
      let row = '';
      for (let x = x0; x <= x1; x++) {
        const cell = cells.get(`${x},${y}`);
        if (!cell) {
          row += '.';
          continue;
        }
        const key = JSON.stringify(cell);
        if (!names.has(key)) {
          const char = CHARS[names.size];
          if (!char) throw new Error('These are too many different colours for one layer. Add this one, then paint the rest.');
          names.set(key, char);
          const look: Look = { color: cell.color, ...(cell.glow ? { glow: 1 } : {}) };
          legend[char] = { family: cell.family, ...look };
        }
        row += names.get(key);
      }
      rows.push(row);
    }
    return { op: 'layer', z, at: [x0, y0], rows, legend };
  }

  const content = el(
    'div',
    { className: 'layer-painter' },
    el(
      'div',
      { className: 'sheet' },
      canvas,
      el('div', { className: 'sheet-moves' },
        iconButton('back', 'Move the sheet left', shift(-4, 0)), iconButton('next', 'Move the sheet right', shift(4, 0)),
        iconButton('up', 'Move the sheet back', shift(0, 4)), iconButton('down', 'Move the sheet to the front', shift(0, -4)),
      ),
    ),
    el('div', { className: 'layer-controls' }, level.node, family.node, color.node, glow.node, eraser.node),
  );
  let op: LayerOp | null = null;
  content.addEventListener('keydown', (event) => event.key === 'Enter' && event.target === canvas && event.preventDefault());
  // Mistakes are shown here, while there is still time to correct them.
  queueMicrotask(() =>
    content.closest('form')?.addEventListener('submit', (event) => {
      if ((event.submitter as HTMLButtonElement | null)?.value !== 'ok') return;
      try {
        op = result();
        if (!op) throw new Error('Paint some squares first.');
        applyBuildOps(build, [op], lib);
      } catch (e) {
        problem.textContent = e instanceof OpError ? friendly(e.reason) : (e as Error).message;
        event.preventDefault();
      }
    }),
  );
  draw();
  const answer = await ask('Paint a layer', [
    el('p', { textContent: 'This is your build from above. Paint squares, and they become bricks.' }), content, problem,
  ], [{ value: '', label: 'Cancel' }, { value: 'ok', label: 'Add these bricks', kind: 'primary' }]);
  return answer === 'ok' ? op : null;
}
