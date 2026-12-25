/** What the Build and the Brick tab have in common. */
import { UNSAVED, type DocKind, type Vec3 } from '../../engine/index.js';
import type { App } from '../app.js';
import type { Client } from '../client.js';
import type { Stage } from '../stage.js';
import { ask, button, choices, confirm, el, icon, iconButton, setIcon, textField, type Choice, type Control, type IconName } from '../ui.js';

export const capital = (text: string): string => text.charAt(0).toUpperCase() + text.slice(1);
export const count = (n: number, noun: string): string => `${n} ${noun}${n === 1 ? '' : 's'}`;

/** What went wrong, in words for kids. `reason` is that of an OpError. */
export function friendly(reason: string): string {
  if (/would overlap/.test(reason)) return 'There is no room for that: another brick is in the way.';
  if (/below the ground/.test(reason)) return 'That is as low as it goes: the ground is in the way.';
  if (/has no mirror image/.test(reason)) return 'One of these looks different in every mirror. Leave it out, or take it apart first.';
  if (/cannot be filled/.test(reason)) return 'This brick does not fit into the box without gaps. Try another size or another brick.';
  if (/contains this build/.test(reason)) return 'A build cannot be put inside itself.';
  if (/sticks out of the brick/.test(reason)) return 'That would stick out of the box. Make the brick bigger first.';
  return capital(reason);
}

/** Choices that belong to this page only, and that no answer of the server ever sets. */
export function localChoices<T>(label: string, list: readonly Choice<T>[], first: T, onChange: (value: T) => void): Control<T | null> {
  const control = choices<T>(label, list, (value) => {
    // Or it would go back to the value that was set last.
    control.set(value);
    onChange(value);
  });
  control.set(first, true);
  return control;
}

/** Minus, a number and plus. */
export function stepper(
  label: string,
  { min, max, format = String, onChange }: { min: number; max: number; format?: (v: number) => string; onChange: (value: number) => void },
): { node: HTMLElement; value: number; set(value: number): void; limit(min: number, max: number): void } {
  const output = el('output');
  const go = (by: number) => {
    const value = Math.min(max, Math.max(min, control.value + by));
    if (value === control.value) return;
    control.set(value);
    onChange(value);
  };
  const less = iconButton('minus', `${label}: less`, () => go(-1));
  const more = iconButton('plus', `${label}: more`, () => go(1));
  const control = {
    node: el('div', { className: 'stepper' }, el('span', { textContent: label }), less, output, more),
    value: min,
    set(value: number) {
      control.value = value;
      output.value = format(value);
      less.disabled = value <= min;
      more.disabled = value >= max;
    },
    limit(low: number, high: number) {
      [min, max] = [low, high];
      control.set(control.value);
    },
  };
  control.node.setAttribute('role', 'group');
  control.node.setAttribute('aria-label', label);
  control.set(min);
  return control;
}

/** An icon with a word below it, for the tools. */
export function toolButton(name: IconName, label: string, onClick: () => void, title = label): HTMLButtonElement {
  const node = el('button', { type: 'button', className: 'tool', title }, icon(name), el('span', { textContent: label }));
  node.addEventListener('click', onClick);
  return node;
}

export const press = (node: HTMLElement, on: boolean): void => node.setAttribute('aria-pressed', String(on));

export interface Entry {
  id: string;
  name: string;
  /** Made by the user, so that it can be deleted. */
  own: boolean;
  /** For the tooltip and below the name. */
  detail: string;
}

/** A dialog with pictures to choose from. Resolves to an id, 'new', 'file' or null. */
export async function gallery(
  { thumbs }: App,
  kind: DocKind,
  title: string,
  entries: readonly Entry[],
  /** Rejects with the reason if it cannot be deleted. */
  remove: (entry: Entry) => Promise<unknown>,
): Promise<string | null> {
  const card = (entry: Entry) => {
    const open = el(
      'button',
      { type: 'submit', value: `id:${entry.id}`, className: 'card', title: entry.detail },
      thumbs.canvas(kind, entry.id),
      el('span', { textContent: entry.name }),
    );
    if (!entry.own) return open;
    const holder = el('div', { className: 'own-card' }, open);
    holder.append(
      iconButton('trash', `Delete ${entry.name}`, () => {
        void (async () => {
          if (!(await confirm(`Delete “${entry.name}”?`, 'It is gone for good then. Undo does not bring it back.', 'Delete'))) return;
          try {
            await remove(entry);
            holder.remove();
            problem.textContent = '';
          } catch (e) {
            const { message } = e as Error;
            problem.textContent = / is used in /.test(message) ? `“${entry.name}” is still needed: it is part of something else that you have made.` : message;
          }
        })();
      }, { kind: 'quiet' }),
    );
    return holder;
  };
  const problem = el('p', { className: 'problem' });
  problem.setAttribute('role', 'alert');
  const mine = entries.filter((e) => e.own);
  const ready = entries.filter((e) => !e.own);
  const answer = await ask(
    title,
    [
      problem,
      el(
        'div',
        { className: 'gallery' },
        el('h3', { textContent: 'Made by you' }),
        mine.length ? el('div', { className: 'cards' }, ...mine.map(card)) : el('p', { textContent: 'Nothing yet. What you save shows up here.' }),
        el('h3', { textContent: 'Ready-made' }),
        el('div', { className: 'cards' }, ...ready.map(card)),
      ),
    ],
    [{ value: 'file', label: 'Open a file' }, { value: 'new', label: 'Start a new one' }, { value: '', label: 'Cancel' }],
  );
  if (answer.startsWith('id:')) return answer.slice(3);
  return answer || null;
}

/** Before something else is opened. 'save', 'go' (it is not needed any more) or null to stay. */
export async function leaveUnsaved(client: Client, kind: DocKind): Promise<'save' | 'go' | null> {
  const { dirty, item } = client.doc(kind);
  const empty = 'pieces' in item ? !item.pieces.length : 'parts' in item && !item.parts.length;
  if (!dirty || empty) return 'go';
  const answer = await ask(
    `Save “${item.name}” first?`,
    [el('p', { textContent: `${item.id === UNSAVED ? 'It is not saved yet.' : 'You have changed it since it was saved.'} If you go on without saving, the Undo button can still bring it back.` })],
    [{ value: 'save', label: 'Save it', kind: 'primary' }, { value: 'go', label: 'Go on without' }, { value: '', label: 'Stay here' }],
  );
  return answer === 'save' || answer === 'go' ? answer : null;
}

/** Asks before another saved item with this name is replaced. */
export async function mayReplace(entries: readonly Entry[], name: string, ownId: string): Promise<boolean> {
  const other = entries.find((e) => e.own && e.id !== ownId && e.name.trim().toLowerCase() === name.trim().toLowerCase());
  return !other || confirm(`Replace “${other.name}”?`, 'You have made something with this name already. The new one takes its place, everywhere where it is used.', 'Replace it');
}

export interface FileActions {
  kind: DocKind;
  undo(): void;
  redo(): void;
  create(): void;
  open(): void;
  save(): void;
  saveAs(): void;
  exportFile(): void;
  importFile(): void;
  rename(set: { name?: string; description?: string }): void;
  /** More buttons below those for files. */
  more?: readonly { label: string; icon: IconName; title: string; run(): void }[];
}

/** Undo and redo, the name, and new, open and save, on top of the picture. */
export function fileBar(client: Client, actions: FileActions): { nodes: HTMLElement[]; update(): void } {
  const undo = iconButton('undo', 'Undo', actions.undo);
  const redo = iconButton('redo', 'Redo', actions.redo);
  const name = el('button', { type: 'button', className: 'name-chip', title: 'Name and more' });
  const noun = actions.kind;
  const about = async () => {
    const { item } = client.doc(noun);
    const title = textField('Name', { max: 60, onChange: (v) => v.trim() && actions.rename({ name: v }) });
    const text = textField('What is it?', { max: 300, long: true, placeholder: 'You can write something about it here', onChange: (v) => actions.rename({ description: v }) });
    title.set(item.name, true);
    text.set(item.description ?? '', true);
    const answer = await ask(
      `About this ${noun}`,
      [
        title.node,
        text.node,
        el(
          'div',
          { className: 'more-files' },
          // Not submit buttons, or Enter in the name would press the first one.
          ...([['as', 'copy', 'Save as a new one'], ['export', 'export', 'Keep as a file'], ['import', 'open', 'Open a file']] as const).map(([value, symbol, label]) => {
            const node: HTMLButtonElement = button(label, () => node.closest('dialog')!.close(value), { icon: symbol });
            return node;
          }),
          ...(actions.more ?? []).map(({ label, icon: symbol, title: tip }, i) => {
            const node: HTMLButtonElement = button(label, () => node.closest('dialog')!.close(`more:${i}`), { icon: symbol, title: tip });
            return node;
          }),
        ),
      ],
      [{ value: 'ok', label: 'Done', kind: 'primary' }],
    );
    if (answer === 'as') actions.saveAs();
    if (answer === 'export') actions.exportFile();
    if (answer === 'import') actions.importFile();
    if (answer.startsWith('more:')) actions.more?.[Number(answer.slice(5))].run();
  };
  name.addEventListener('click', () => void about());
  const save = button('Save', actions.save, { icon: 'save', kind: 'primary', title: 'Save (Ctrl+S)' });
  const left = el('div', { className: 'floating top-left' }, undo, redo);
  const right = el(
    'div',
    { className: 'floating top-right files' },
    iconButton('plus', `New ${noun}`, actions.create),
    iconButton('open', `Open a ${noun}`, actions.open),
    save,
    iconButton('more', 'Name, files and more', () => void about()),
  );
  return {
    nodes: [left, name, right],
    update() {
      const doc = client.doc(noun);
      undo.disabled = !doc.canUndo;
      redo.disabled = !doc.canRedo;
      undo.title = doc.canUndo && doc.undoLabel ? `Undo: ${doc.undoLabel}` : 'Undo';
      name.replaceChildren(el('span', { textContent: doc.item.name }), doc.dirty ? ' •' : '');
      name.title = doc.dirty ? 'Not saved yet. Press for the name and more' : 'Press for the name and more';
      save.classList.toggle('calm', !doc.dirty);
    },
  };
}

/** Shows everything, with room around it for the buttons on top of the picture. */
export function frameAll(stage: Stage, margin: number, smooth = true, angle?: { yaw: number; pitch: number }): void {
  const before = stage.camera;
  stage.fit(angle, false);
  const { distance, ...pose } = stage.camera;
  if (smooth) stage.camera = before;
  const wide = { ...pose, distance: distance * margin };
  if (smooth) stage.flyTo(wide);
  else stage.camera = wide;
}

/** Buttons for the camera, for everybody who cannot or does not want to drag. */
export function cameraBar({ stage }: App, fit: () => void, setLights: (dark: boolean) => void): { node: HTMLElement; reset(): void } {
  const turn = (by: number) => {
    const pose = stage.camera;
    stage.flyTo({ ...pose, yaw: pose.yaw + by });
  };
  let dark = false;
  const light = iconButton('dark', 'Lights out', () => {
    dark = !dark;
    show();
    setLights(dark);
  });
  const show = () => {
    setIcon(light, dark ? 'light' : 'dark', dark ? 'Lights on' : 'Lights out');
    press(light, dark);
  };
  const node = el(
    'div',
    { className: 'floating view' },
    iconButton('back', 'Look from further left', () => turn(-45)),
    iconButton('next', 'Look from further right', () => turn(45)),
    iconButton('fit', 'Show everything', fit),
    light,
  );
  return {
    node,
    reset() {
      dark = false;
      show();
    },
  };
}

/** A line of text on the picture: what to do next, or what is wrong. */
export function hintLine(): { node: HTMLElement; set(text: string, action?: { label: string; run: () => void }, warning?: boolean): void } {
  const node = el('div', { className: 'hint' });
  node.setAttribute('role', 'status');
  let shown = '';
  return {
    node,
    set(text, action, warning = false) {
      const key = `${text}|${action?.label ?? ''}|${warning}`;
      node.hidden = !text;
      node.classList.toggle('warning', warning);
      if (key !== shown) {
        shown = key;
        const act = action && el('button', { type: 'button', textContent: action.label });
        node.replaceChildren(el('span', { textContent: text }), act ?? '');
      }
      const act = node.querySelector('button');
      if (act && action) act.onclick = action.run;
    },
  };
}

/** For narrow screens: which of the two panels is to be seen. */
export function panelSwitch(root: HTMLElement, labels: readonly [string, string]): { node: HTMLElement; show(i: 0 | 1): void } {
  const buttons = labels.map((label, i) => button(label, () => show(i as 0 | 1)));
  const show = (i: 0 | 1) => {
    root.dataset.panel = String(i);
    buttons.forEach((b, j) => press(b, i === j));
  };
  show(0);
  return { node: el('div', { className: 'panel-switch' }, ...buttons), show };
}

/** From a direction on the screen to one along the axes, seen from where the camera is. */
export function screenAxis(yaw: number, right: number, away: number): Vec3 {
  const quarter = ((Math.round(yaw / 90) % 4) + 4) % 4;
  const [cos, sin] = ([[1, 0], [0, 1], [-1, 0], [0, -1]] as const)[quarter];
  return [right * cos - away * sin || 0, right * sin + away * cos || 0, 0];
}

const ARROWS: Readonly<Record<string, readonly [number, number]>> = {
  ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1],
};
export const arrowOf = (event: KeyboardEvent): readonly [number, number] | undefined => ARROWS[event.key];
/** Whether keys go into a field and not to the editor. */
export const typing = (event: KeyboardEvent): boolean =>
  event.target instanceof HTMLElement && !!event.target.closest('input:not([type=checkbox],[type=radio],[type=range]), textarea, select, dialog');

/** What the Build tab holds in its hand when it is opened next. Set by "Use it in a build". */
export const handOver: { brick: string | null } = { brick: null };
