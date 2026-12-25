/** The Brick tab: shapes become a brick of one's own. */
import {
  applyBrickOps,
  BUILTIN_BRICKS,
  compileBrick,
  LIGHTS_OUT,
  LIMITS,
  OpError,
  toHex,
  UNSAVED,
  type BrickDef,
  type BrickInfo,
  type BrickOp,
  type Part,
  type PartKind,
  type Vec3,
} from '../../engine/index.js';
import type { App, Tab } from '../app.js';
import type { Drag, Ray, StageHit } from '../stage.js';
import { askName, button, choices, colorPicker, el, glowSlider, iconButton, pickJson, saveJson, toast, toggle, type Control } from '../ui.js';
import { addShape, copyOps, placePart, pullSide, SHAPES, shapeName, shrinkOps, STEPS, tipsOf, turnPart } from './brick-shapes.js';
import {
  arrowOf, cameraBar, count, fileBar, frameAll, friendly, gallery, handOver, hintLine, leaveUnsaved, localChoices, mayReplace, panelSwitch, press, screenAxis, stepper,
  toolButton, typing, type Entry,
} from './build-shared.js';
import './build-shared.css';
import './brick.css';

const toEntry = ({ id, name, group, description, studs }: BrickInfo): Entry => ({
  id, name, own: group === 'saved', detail: `${description ?? name} (${count(studs, 'stud')})`,
});
const AXES = [
  { place: 'From the left', size: 'Wide' }, { place: 'From the front', size: 'Deep' }, { place: 'From the ground', size: 'High' },
] as const;

/** The handles are outside of the box, and must not be behind the buttons. */
const MARGIN = 1.45;

export function create(app: App): Tab {
  const { client, stage } = app;
  let open = false;
  let chosen: string | null = null;
  let below = false;
  let dark = false;
  /** Shown instead of the working copy while something is pulled. */
  let draft: BrickDef | null = null;
  /** Size of the box that the camera shows. */
  let framed = '';
  let docId = client.doc('brick').item.id;

  const def = (): BrickDef => client.doc('brick').item;
  const part = (): Part | undefined => def().parts.find((p) => p.id === chosen);

  // -------------------------------------------------------------------------------------------
  // Changing the brick
  // -------------------------------------------------------------------------------------------

  function tried(ops: BrickOp[]): BrickDef | null {
    try {
      return applyBrickOps(def(), ops).item;
    } catch {
      return null;
    }
  }

  async function change(ops: BrickOp[]) {
    draft = null;
    try {
      applyBrickOps(def(), ops);
    } catch (e) {
      toast(e instanceof OpError ? friendly(e.reason) : (e as Error).message);
      refresh();
      return null;
    }
    return client.edit('brick', ops);
  }

  /** While something is pulled or slid: only on this page. */
  function preview(ops: BrickOp[]): void {
    draft = tried(ops);
    show();
  }

  /** The new part is chosen at once. */
  async function changeAndChoose(ops: BrickOp[]): Promise<void> {
    const result = await change(ops);
    if (!result?.created.length) return;
    choose(result.created[0]);
  }

  function choose(id: string | null): void {
    chosen = id;
    if (id) about.set((page = 'part'), true);
    refresh();
  }

  function set(change1: Partial<Part>): void {
    if (chosen) void change([{ op: 'set_part', id: chosen, set: change1 }]);
  }

  function add(kind: PartKind): void {
    if (def().parts.length >= LIMITS.partsPerBrick) return toast(`A brick can have ${LIMITS.partsPerBrick} shapes. That is all!`);
    void changeAndChoose(addShape(def(), kind, part()));
  }

  function copy(): void {
    const p = part();
    if (!p) return;
    if (def().parts.length >= LIMITS.partsPerBrick) return toast(`A brick can have ${LIMITS.partsPerBrick} shapes. That is all!`);
    void changeAndChoose(copyOps(def(), p));
  }

  function remove(): void {
    const id = chosen;
    if (!id) return;
    choose(null);
    void change([{ op: 'remove_part', id }]);
  }

  function turn(quarter: 1 | 3): void {
    const p = part();
    if (p) void change(turnPart(def(), p, quarter));
  }

  function move(by: Vec3): void {
    const p = part();
    if (!p) return;
    const to = p.pos.map((v, a) => v + by[a]) as Vec3;
    if (to.some((v, a) => v < 0 || v + p.size[a] > LIMITS.brickSize[a] * STEPS[a])) return toast('It does not go any further.');
    void change(placePart(def(), p, to));
  }

  // -------------------------------------------------------------------------------------------
  // Pointer and keys
  // -------------------------------------------------------------------------------------------

  function pull(ops: (ray: Ray) => BrickOp[] | null): Drag {
    let last: BrickOp[] | null = null;
    return {
      move(ray) {
        const next = ops(ray);
        if (JSON.stringify(next) === JSON.stringify(last)) return;
        last = next;
        if (next) preview(next);
        else {
          draft = null;
          show();
        }
      },
      end(_ray, _event, cancelled) {
        if (last && !cancelled) void change(last);
        else {
          draft = null;
          refresh();
        }
      },
    };
  }

  const input = {
    down(hit: StageHit) {
      const p = part();
      if (!p) return undefined;
      const start = hit.ray;
      if (hit.kind === 'handle' && hit.handle) {
        const { axis, side } = hit.handle;
        const from = def();
        return pull((ray) => {
          const steps = stage.handleSteps({ axis, side }, start, ray);
          return steps ? pullSide(from, p, axis, side, steps) : null;
        });
      }
      if (hit.kind !== 'part' || hit.id !== chosen || !hit.point) return undefined;
      const from = def();
      const at = hit.point;
      return pull((ray) => {
        const now = stage.onPlane(ray, at[2]);
        if (!now) return null;
        const by = [0, 1].map((a) => Math.round((now[a] - at[a]) * 2));
        return by.some(Boolean) ? placePart(from, p, [p.pos[0] + by[0], p.pos[1] + by[1], p.pos[2]]) : null;
      });
    },
    tap(hit: StageHit) {
      if (hit.kind !== 'handle') choose(hit.kind === 'part' ? hit.id : null);
    },
    hover(hit: StageHit | null) {
      stage.canvas.style.cursor = hit?.kind === 'handle' || (hit?.kind === 'part' && hit.id === chosen) ? 'grab' : hit?.kind === 'part' ? 'pointer' : '';
    },
  };

  function key(event: KeyboardEvent): void {
    if (!open || typing(event) || document.querySelector('dialog[open]')) return;
    const letter = event.key.toLowerCase();
    const run = ((): (() => void) | undefined => {
      if (event.ctrlKey || event.metaKey) {
        return { z: () => (event.shiftKey ? files.redo() : files.undo()), y: files.redo, s: files.save, d: copy }[letter];
      }
      if (event.altKey || !chosen) return undefined;
      const arrow = event.target === stage.canvas ? arrowOf(event) : undefined;
      if (arrow) return () => move(screenAxis(stage.camera.yaw, ...arrow));
      return {
        r: () => turn(event.shiftKey ? 3 : 1), delete: remove, backspace: remove, escape: () => choose(null),
        pageup: () => move([0, 0, 1]), pagedown: () => move([0, 0, -1]),
      }[letter];
    })();
    if (!run) return;
    run();
    event.preventDefault();
    event.stopPropagation();
  }
  document.addEventListener('keydown', key, true);

  // -------------------------------------------------------------------------------------------
  // Files
  // -------------------------------------------------------------------------------------------

  /** Resolves to the id of the saved brick. */
  async function save(asNew = false, quiet = false): Promise<string | null> {
    const item = def();
    if (!item.parts.length) {
      toast('There is nothing to save yet. Add a shape first!');
      return null;
    }
    let result;
    if (!asNew && item.id !== UNSAVED) result = await client.run('save_brick', {});
    else {
      const taken = asNew || BUILTIN_BRICKS.some((b) => b.name === item.name);
      const suggestion = item.name === 'New brick' ? '' : taken ? `My ${item.name.replace(/^My /, '')}` : item.name;
      const name = await askName('What is it called?', suggestion, { text: 'You find it in the box of bricks then, under “Mine”.' });
      if (!name || !(await mayReplace(client.bricks.map(toEntry), name, item.id))) return null;
      result = await client.run('save_brick', { name });
    }
    if (result && !quiet) toast(`“${def().name}” is saved.`, { label: 'Use it in a build', run: () => void use() });
    return result?.data.id ?? null;
  }

  async function use(): Promise<void> {
    const { dirty, item } = client.doc('brick');
    const id = dirty || item.id === UNSAVED ? await save(false, true) : item.id;
    if (!id) return;
    handOver.brick = id;
    app.open('build');
  }

  async function replaceWith(load: () => Promise<{ text: string } | null>): Promise<void> {
    const answer = await leaveUnsaved(client, 'brick');
    if (!answer || (answer === 'save' && !(await save()))) return;
    const left = client.doc('brick');
    const lost = left.dirty && left.item.parts.length > 0;
    if (!(await load())) return;
    choose(null);
    about.set((page = 'brick'), true);
    setBelow(false);
    if (lost) toast(`“${left.item.name}” was not saved.`, { label: 'Bring it back', run: files.undo });
  }

  const files = {
    kind: 'brick' as const,
    undo: () => void client.run('undo', { kind: 'brick' }),
    redo: () => void client.run('redo', { kind: 'brick' }),
    create: () => void replaceWith(() => client.run('open_brick', {})),
    save: () => void save(),
    saveAs: () => void save(true),
    rename: (fields: { name?: string; description?: string }) => void change([{ op: 'set', ...fields }]),
    open: () => void openOther(),
    exportFile: () => void exportFile(),
    importFile: () => void importFile(),
  };

  async function openOther(): Promise<void> {
    const list = await client.run('list_bricks', {});
    if (!list) return;
    const order = ['saved', 'special', 'basic'];
    const bricks = list.data.bricks.filter((b) => !b.classic).sort((a, b) => order.indexOf(a.group) - order.indexOf(b.group));
    const answer = await gallery(app, 'brick', 'Open a brick', bricks.map(toEntry), ({ id }) => client.cmd('delete_brick', { id }));
    if (answer === 'new') files.create();
    else if (answer === 'file') files.importFile();
    else if (answer) await replaceWith(() => client.run('open_brick', { id: answer }));
  }

  async function exportFile(): Promise<void> {
    const result = await client.run('get_brick', {});
    if (result) saveJson(result.data.brick.name, result.data.brick);
  }

  async function importFile(): Promise<void> {
    try {
      const brick = (await pickJson()) as BrickDef | null;
      if (!brick) return;
      if (typeof brick !== 'object' || !Array.isArray(brick.parts)) throw new Error('There is no brick in this file');
      await replaceWith(() => client.run('open_brick', { brick }));
    } catch (e) {
      toast((e as Error).message);
    }
  }

  // -------------------------------------------------------------------------------------------
  // The page
  // -------------------------------------------------------------------------------------------

  // Left: shapes to add, and those that are there.
  const shapeCards = SHAPES.map(({ kind, label }) => {
    const canvas = el('canvas', { className: 'thumb', width: 168, height: 132 });
    const node = el('button', { type: 'button', className: 'card', title: `Add: ${label}` }, canvas, el('span', { textContent: label }));
    node.addEventListener('click', () => add(kind));
    return { kind, canvas, node };
  });
  let drawn = false;
  function drawShapes(): void {
    if (drawn) return;
    drawn = true;
    for (const { kind, canvas } of shapeCards) {
      const flat = kind === 'wedge';
      const size: Vec3 = kind === 'arch' ? [3, 1, 3] : flat ? [2, 2, 1] : [2, 2, 3];
      const picture: BrickDef = {
        id: `shape-${kind}`, name: kind, size, color: 11, accent: 15,
        parts: [{ id: 'shape', kind, pos: [0, 0, 0], size: [size[0] * 2, size[1] * 2, size[2]], color: 'main', studs: false }],
      };
      canvas.getContext('2d')!.putImageData(stage.brickPicture(picture, canvas.width, canvas.height), 0, 0);
      canvas.classList.add('ready');
    }
  }
  const partList = el('div', { className: 'part-list' });
  const useButton = button('Use it in a build', () => void use(), { icon: 'build', kind: 'primary' });
  const left = el('aside', { className: 'side palette shapes' },
    el('div', { className: 'palette-list' },
      el('h3', { textContent: 'Add a shape' }), el('div', { className: 'cards' }, ...shapeCards.map((s) => s.node)),
      el('h3', { textContent: 'Shapes in this brick' }), partList),
    useButton);
  left.setAttribute('aria-label', 'Shapes');

  // On top of the picture.
  const bar = fileBar(client, files);
  const hint = hintLine();
  const view = cameraBar(app, () => frameAll(stage, MARGIN), (on) => {
    dark = on;
    refresh();
  });
  const belowButton = iconButton('below', 'Look from below: where it holds on to other bricks', () => setBelow(!below));
  view.node.append(belowButton);
  const studs = el('div', { className: 'stud-count' });
  studs.setAttribute('role', 'status');
  const actionBar = el('div', { className: 'floating bottom action-bar' },
    toolButton('turn', 'Turn', () => turn(1), 'Turn (R)'),
    toolButton('copy', 'Copy', copy, 'Copy (Ctrl+D)'),
    toolButton('up', 'Up', () => move([0, 0, 1]), 'One layer up (Page up)'),
    toolButton('down', 'Down', () => move([0, 0, -1]), 'One layer down (Page down)'),
    toolButton('trash', 'Delete', remove, 'Delete (Del)'),
    toolButton('close', 'Done', () => choose(null), 'Done (Esc)'));
  actionBar.setAttribute('role', 'toolbar');
  actionBar.setAttribute('aria-label', 'With the chosen shape');
  const slot = el('div', { className: 'stage-slot' }, ...bar.nodes, view.node, studs, el('div', { className: 'under' }, hint.node, actionBar));

  // Right: the chosen shape, or the whole brick.
  let page: 'part' | 'brick' = 'brick';
  const about = localChoices<'part' | 'brick'>('Settings of', [{ value: 'part', label: 'This shape' }, { value: 'brick', label: 'Whole brick' }], page, (v) => {
    page = v;
    refresh();
  });
  about.node.classList.add('groups');

  const partColor = colorPicker('Colour', (v) => set({ color: v }), {
    extra: [{ value: 'main', label: 'Main', color: 71 }, { value: 'accent', label: 'Second', color: 71 }],
  });
  const colorNote = el('p', { className: 'quiet', textContent: 'Main and Second can be painted later in a build. All other colours stay as they are.' });
  const glow = glowSlider({
    onInput: (v) => chosen && preview([{ op: 'set_part', id: chosen, set: { glow: v } }]),
    onChange: (v) => set({ glow: v }),
  });
  const studToggle = toggle('Studs on top', (on) => set({ studs: on }), 'brick');
  const tipHolder = el('div');
  let tip: { kind: PartKind; control: Control<NonNullable<Part['tip']> | null> | null } | null = null;
  const place = AXES.map(({ place: label }, a) => stepper(label, { min: 0, max: 48, onChange: (v) => {
    const p = part();
    if (p) void change(placePart(def(), p, p.pos.map((old, i) => (i === a ? v : old)) as Vec3));
  } }));
  const extent = AXES.map(({ size: label }, a) => stepper(label, { min: 1, max: 48, onChange: (v) => {
    const p = part();
    if (p) void change(pullSide(def(), p, a as 0 | 1 | 2, 1, v - p.size[a]));
  } }));
  const partPage = el('section', {}, partColor.node, colorNote, glow.node, studToggle.node, tipHolder,
    el('h3', { textContent: 'Size' }), el('p', { className: 'quiet', textContent: 'In half squares and in layers. You can also pull the coloured balls.' }), ...extent.map((s) => s.node),
    el('h3', { textContent: 'Place' }), ...place.map((s) => s.node));
  const noPart = el('p', { className: 'quiet', textContent: 'Press a shape in the picture to change it.' });

  const room = AXES.map(({ size: label }, a) => stepper(label, { min: 1, max: LIMITS.brickSize[a], onChange: (v) => {
    void change([{ op: 'set', size: def().size.map((old, i) => (i === a ? v : old)) as Vec3 }]);
  } }));
  const shrink = button('Fit the box to the shapes', () => void change(shrinkOps(def())), { icon: 'fit' });
  const mainColor = colorPicker('Main colour', (v) => void change([{ op: 'set', color: v }]));
  const accentColor = colorPicker('Second colour', (v) => void change([{ op: 'set', accent: v }]));
  const brickPage = el('section', {}, el('h3', { textContent: 'Box' }), el('p', { className: 'quiet', textContent: 'The space that the brick takes, in squares and layers.' }),
    ...room.map((s) => s.node), shrink, mainColor.node, accentColor.node);
  const right = el('aside', { className: 'side looks-panel' }, about.node, partPage, noPart, brickPage);
  right.setAttribute('aria-label', 'Settings');

  const root = el('section', { className: 'tab-panel editor brick-tab' });
  const panels = panelSwitch(root, ['Shapes', 'Colours and size']);
  root.append(left, slot, right, panels.node);

  function setBelow(on: boolean): void {
    below = on;
    refresh();
    frameAll(stage, MARGIN, true, on ? { yaw: 28, pitch: -35 } : { yaw: 32, pitch: 26 });
  }

  // -------------------------------------------------------------------------------------------
  // Showing
  // -------------------------------------------------------------------------------------------

  /** The picture and what is derived from the shapes. */
  function show(): void {
    if (!open) return;
    const item = draft ?? def();
    stage.setRoom({ grid: !below, lights: dark ? LIGHTS_OUT : 0.8 });
    stage.showBrick(item, { room: true, part: chosen, below });
    const { studs: tops, sockets } = compileBrick(item);
    const under = sockets.filter(([, , z]) => z === 0).length;
    studs.textContent = item.parts.length ? `${count(tops.length, 'stud')} on top · holds on at ${count(under, 'place')} below` : '';
    studs.hidden = !item.parts.length;
    if (!item.parts.length) hint.set('Add a shape from the box to begin.');
    else if (!tops.length && !sockets.length) hint.set('Nothing can hold on to this brick yet. Give it studs or a flat bottom.', undefined, true);
    else if (below) hint.set('The green rings show where it holds on to studs.');
    else if (part()) hint.set('Pull it to move it. Pull a ball to make it bigger.');
    else hint.set('Press a shape to change it.');
  }

  function refresh(): void {
    const item = def();
    if (item.id !== docId) {
      docId = item.id;
      chosen = null;
    }
    if (chosen && !item.parts.some((p) => p.id === chosen)) chosen = null;
    if (!open) return;
    show();
    const box = `${item.id} ${item.size.join()}`;
    if (box !== framed) {
      frameAll(stage, MARGIN, framed !== '');
      framed = box;
    }
    bar.update();
    const p = part();
    actionBar.hidden = !p;
    press(belowButton, below);
    useButton.disabled = !item.parts.length;

    partList.replaceChildren(
      ...(item.parts.length
        ? item.parts.map((q) => {
            const dot = el('i');
            dot.style.background = toHex(q.color === 'main' ? item.color : q.color === 'accent' ? item.accent : q.color);
            if (q.glow) dot.classList.add('lit');
            const node = el('button', { type: 'button', className: 'button' }, dot, shapeName(q.kind));
            press(node, q.id === chosen);
            node.addEventListener('click', () => choose(q.id === chosen ? null : q.id));
            return node;
          })
        : [el('p', { className: 'quiet', textContent: 'None yet.' })]),
    );

    partPage.hidden = page !== 'part' || !p;
    noPart.hidden = page !== 'part' || !!p;
    brickPage.hidden = page !== 'brick';
    if (p) {
      partColor.set(p.color);
      for (const slotName of ['main', 'accent'] as const) {
        const swatch = partColor.node.querySelector<HTMLElement>(`label:has(input[value="${slotName}"])`);
        swatch?.style.setProperty('--color', toHex(slotName === 'main' ? item.color : item.accent));
      }
      glow.set(p.glow ?? 0);
      studToggle.set(p.studs !== false);
      if (tip?.kind !== p.kind) {
        const tips = tipsOf(p.kind);
        const control = tips.length > 1 ? choices('How it stands', tips, (v) => set({ tip: v })) : null;
        tip = { kind: p.kind, control };
        tipHolder.replaceChildren(control?.node ?? '');
      }
      tip.control?.set(p.tip ?? 'up');
      for (const a of [0, 1, 2] as const) {
        const most = LIMITS.brickSize[a] * STEPS[a];
        place[a].limit(0, most - p.size[a]);
        place[a].set(p.pos[a]);
        extent[a].limit(1, most - p.pos[a]);
        extent[a].set(p.size[a]);
      }
    }
    for (const a of [0, 1, 2]) {
      // It cannot become smaller than the shapes in it.
      const needed = Math.max(1, ...item.parts.map((q) => Math.ceil((q.pos[a] + q.size[a]) / STEPS[a])));
      room[a].limit(needed, LIMITS.brickSize[a]);
      room[a].set(item.size[a]);
    }
    shrink.disabled = !shrinkOps(item).length;
    mainColor.set(item.color);
    accentColor.set(item.accent);
  }

  client.on('doc', (kind) => kind === 'brick' && refresh());
  client.on('library', refresh);

  return {
    id: 'brick',
    label: 'Brick',
    icon: 'brick',
    root,
    enter() {
      open = true;
      below = dark = false;
      framed = '';
      view.reset();
      stage.mount(slot);
      stage.input = input;
      refresh();
      // After the first picture, so that the page is there at once.
      setTimeout(() => open && drawShapes(), 50);
    },
    leave() {
      open = false;
      draft = null;
      stage.canvas.style.cursor = '';
    },
  };
}
