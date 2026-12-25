/**
 * Controls that all tabs share. Everything that can be pressed is at least 44 pixels high and works with
 * the keyboard. The look is in style.css.
 *
 * A control has a `node` to put into the page and `set(value)` to follow the state of the server. While
 * the user is changing it, and for a moment after that, set() waits: what comes from the server then may be an
 * outdated echo. `set(value, true)` does not wait, for when the control now belongs to something else.
 */
import { colorName, DIRECT, EFFECTS, isColor, LDRAW_COLORS, ldrawColor, PICKER_CODES, storedColor, toHex, type Color, type Effect, type LdrawFinish } from '../engine/index.js';

export const byId = <T extends HTMLElement>(id: string): T => document.getElementById(id) as T;

type Child = Node | string | null | undefined | false;

/** el('button', { className: 'button', onclick }, 'Save') */
export function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  props: Partial<HTMLElementTagNameMap[K]> = {},
  ...children: Child[]
): HTMLElementTagNameMap[K] {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children.filter((c): c is Node | string => c !== null && c !== undefined && c !== false));
  return node;
}

// ---------------------------------------------------------------------------------------------
// Icons
// ---------------------------------------------------------------------------------------------

const ICONS = {
  play: '<path d="M7 4.500v15l12-7.500z" fill="currentColor"/>',
  pause: '<path d="M8 5v14M16 5v14" stroke-width="3.500"/>',
  next: '<path d="M9 5l7 7-7 7"/>',
  back: '<path d="M15 5l-7 7 7 7"/>',
  restart: '<path d="M5 12a7 7 0 1 0 2.300-5.200"/><path d="M4.500 4v4.500H9"/>',
  stop: '<rect x="6" y="6" width="12" height="12" rx="2" fill="currentColor"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  minus: '<path d="M5 12h14"/>',
  close: '<path d="M6 6l12 12M18 6L6 18"/>',
  check: '<path d="M5 12.500l4.500 4.500L19 7.500"/>',
  undo: '<path d="M8 5L4 9l4 4"/><path d="M4 9h9.500a5.500 5.500 0 0 1 0 11H9"/>',
  redo: '<path d="M16 5l4 4-4 4"/><path d="M20 9h-9.500a5.500 5.500 0 0 0 0 11H15"/>',
  turn: '<path d="M19 12a7 7 0 1 1-2.300-5.200"/><path d="M19.500 4v4.500H15"/>',
  mirror: '<path d="M12 3v18" stroke-dasharray="2.500 2.500"/><path d="M9 7L3 17h6zM15 7l6 10h-6z"/>',
  copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>',
  trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5"/>',
  save: '<path d="M12 4v11M7 10.500l5 5 5-5"/><path d="M5 20h14"/>',
  open: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2.500h8a2 2 0 0 1 2 2V17a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
  export: '<path d="M12 15V4M7 8.500L12 4l5 4.500"/><path d="M5 13v7h14v-7"/>',
  paint: '<path d="M4 20c0-3 1.500-4.500 4-4.500S12 17 12 18.500 10 21 8 21H4z"/><path d="M11 14L19 4l1.500 1.500L13 16"/>',
  select: '<path d="M5 4l5.500 15 2.300-6.200L19 10.500z"/>',
  layers: '<path d="M12 4l9 5-9 5-9-5zM3 14l9 5 9-5"/>',
  eye: '<path d="M2.500 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12z"/><circle cx="12" cy="12" r="3"/>',
  camera: '<rect x="3" y="7" width="18" height="13" rx="2.500"/><path d="M8 7l1.500-3h5L16 7"/><circle cx="12" cy="13.500" r="3.500"/>',
  fit: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',
  light: '<path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 0-3.500 10.900c.500.400.500 1 .500 1.600h6c0-.600 0-1.200.500-1.600A6 6 0 0 0 12 3z"/>',
  dark: '<path d="M20 14.500A8.500 8.500 0 0 1 9.500 4a8.500 8.500 0 1 0 10.500 10.500z"/>',
  speak: '<path d="M4 9.500v5h3.500L12 19V5L7.500 9.500z"/><path d="M15.500 9a4 4 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11"/>',
  mute: '<path d="M4 9.500v5h3.500L12 19V5L7.500 9.500zM16 9.500l5 5M21 9.500l-5 5"/>',
  brick: '<path d="M4 9h16v10H4zM7 9V6h4v3M13 9V6h4v3"/>',
  build: '<path d="M3 13h9v7H3zM12 13h9v7h-9zM7.500 6h9v7h-9z"/>',
  story: '<path d="M12 6.500C10 5 7 4.500 3.500 4.500v13.500c3.500 0 6.500.500 8.500 2 2-1.500 5-2 8.500-2V4.500c-3.500 0-6.500.500-8.500 2zM12 6.500V20"/>',
  star: '<path d="M12 3.500l2.600 5.500 6 .800-4.400 4.200 1.100 6-5.300-2.900L6.700 20l1.100-6L3.400 9.800l6-.800z"/>',
  up: '<path d="M12 20V5M6 11l6-6 6 6"/>',
  down: '<path d="M12 4v15M6 13l6 6 6-6"/>',
  fill: '<path d="M4 4h16v16H4z" stroke-dasharray="3 2.500"/><path d="M8 8h3.500v3.500H8zM12.500 12.500H16V16h-3.500zM12.500 8H16v3.500h-3.500zM8 12.500h3.500V16H8z" fill="currentColor" stroke="none"/>',
  steps: '<path d="M4 20h5v-5h5v-5h5V5"/>',
  swap: '<path d="M4 9h14M14 5l4 4-4 4M20 15H6M10 11l-4 4 4 4"/>',
  apart: '<path d="M4 13h7v7H4zM13 4h7v7h-7z"/><path d="M14 14l5 5M19 15.500V19h-3.500"/>',
  below: '<path d="M4 6h16v7H4z"/><path d="M12 21v-5M9 18.500l3-3 3 3"/>',
  more: '<circle cx="5" cy="12" r="1.600" fill="currentColor"/><circle cx="12" cy="12" r="1.600" fill="currentColor"/><circle cx="19" cy="12" r="1.600" fill="currentColor"/>',
} as const;
export type IconName = keyof typeof ICONS;

export function icon(name: IconName): SVGSVGElement {
  const holder = document.createElement('div');
  holder.innerHTML = `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">${ICONS[name]}</svg>`;
  return holder.firstElementChild as SVGSVGElement;
}

// ---------------------------------------------------------------------------------------------
// Buttons
// ---------------------------------------------------------------------------------------------

export interface ButtonOptions {
  icon?: IconName;
  kind?: 'primary' | 'danger' | 'quiet';
  title?: string;
  disabled?: boolean;
}

export function button(label: string, onClick: () => void, { icon: name, kind, title, disabled = false }: ButtonOptions = {}): HTMLButtonElement {
  const node = el('button', { type: 'button', className: `button${kind ? ` ${kind}` : ''}`, disabled }, name && icon(name), el('span', { textContent: label }));
  if (title) node.title = title;
  node.addEventListener('click', onClick);
  return node;
}

/** Only an icon. The label is for screen readers and the tooltip. */
export function iconButton(name: IconName, label: string, onClick: () => void, { kind, title, disabled = false }: ButtonOptions = {}): HTMLButtonElement {
  const node = el('button', { type: 'button', className: `button square${kind ? ` ${kind}` : ''}`, title: title ?? label, disabled }, icon(name));
  node.setAttribute('aria-label', label);
  node.addEventListener('click', onClick);
  return node;
}

/** Changes the icon and the label of an icon button, e.g. from play to pause. */
export function setIcon(node: HTMLButtonElement, name: IconName, label: string): void {
  if (node.dataset.icon === name && node.title === label) return;
  node.dataset.icon = name;
  node.replaceChildren(icon(name));
  node.title = label;
  node.setAttribute('aria-label', label);
}

// ---------------------------------------------------------------------------------------------
// Controls with a value
// ---------------------------------------------------------------------------------------------

export interface Control<T> {
  node: HTMLElement;
  set(value: T, force?: boolean): void;
}

/** How long a control ignores incoming values after the user has changed it. */
const HOLD_MS = 600;

/** Lets a control follow incoming values, except while the user is changing it. */
class Hold<T> {
  private latest: { value: T } | null = null;
  private until = 0;
  private timer = 0;
  /** A slider that is being dragged. */
  busy = false;

  constructor(private readonly show: (value: T) => void) {}

  touched(): void {
    this.until = Date.now() + HOLD_MS;
    clearTimeout(this.timer);
    this.timer = window.setTimeout(() => {
      if (this.latest && !this.busy) this.show(this.latest.value);
    }, HOLD_MS + 10);
  }

  set(value: T, force = false): void {
    this.latest = { value };
    if (force) {
      this.until = 0;
      this.busy = false;
    }
    if (!this.busy && Date.now() >= this.until) this.show(value);
  }
}

let nextId = 0;

export interface SliderOptions {
  min: number;
  max: number;
  step?: number;
  format?: (value: number) => string;
  /** While it is dragged; `onChange` comes once at the end. */
  onInput?: (value: number) => void;
  onChange: (value: number) => void;
}

export function slider(label: string, { min, max, step = 1, format = String, onInput, onChange }: SliderOptions): Control<number> {
  const input = el('input', { type: 'range', id: `slider-${nextId++}`, min: String(min), max: String(max), step: String(step) });
  const output = el('output');
  const show = (value: number) => {
    input.value = String(value);
    output.value = format(value);
    input.style.setProperty('--part', String((Number(input.value) - min) / (max - min || 1)));
  };
  const hold = new Hold<number>(show);
  input.addEventListener('input', () => {
    hold.busy = true;
    hold.touched();
    show(Number(input.value));
    onInput?.(Number(input.value));
  });
  const released = () => {
    if (!hold.busy) return;
    hold.busy = false;
    hold.touched();
    onChange(Number(input.value));
  };
  input.addEventListener('change', released);
  input.addEventListener('blur', released);
  show(min);
  return { node: el('div', { className: 'field slider' }, el('label', { htmlFor: input.id, textContent: label }), output, input), set: (v, force) => hold.set(v, force) };
}

/** From off to full glow, 0-1. */
export function glowSlider(options: Pick<SliderOptions, 'onInput' | 'onChange'>, label = 'Glow'): Control<number> {
  const control = slider(label, { min: 0, max: 1, step: 0.05, format: (v) => (v ? `${Math.round(v * 100)}%` : 'off'), ...options });
  control.node.classList.add('glow');
  return control;
}

export interface Choice<T> {
  value: T;
  label: string;
  icon?: IconName;
  /** Class for the button, for choices that are shown as a picture. */
  className?: string;
}

/** A row of buttons of which one is chosen. */
export function choices<T>(label: string, list: readonly Choice<T>[], onChange: (value: T) => void): Control<T | null> {
  const name = `choice-${nextId++}`;
  const inputs = list.map(({ label: text, icon: symbol, className = '' }, i) => {
    const input = el('input', { type: 'radio', name, value: String(i) });
    input.addEventListener('change', () => {
      hold.touched();
      onChange(list[i].value);
    });
    return { input, node: el('label', { className: `choice ${className}`, title: text }, input, symbol && icon(symbol), el('span', { textContent: text })) };
  });
  const hold = new Hold<T | null>((value) => inputs.forEach(({ input }, i) => (input.checked = list[i].value === value)));
  const group = el('div', { className: 'choices' }, ...inputs.map((i) => i.node));
  const node = el('fieldset', { className: 'field' }, el('legend', { textContent: label }), group);
  return { node, set: (v, force) => hold.set(v, force) };
}

const EFFECT_LABELS: Readonly<Record<Effect, string>> = {
  steady: 'Steady', pulse: 'Pulse', blink: 'Blink', flicker: 'Flicker', rainbow: 'Rainbow',
};
export const effectPicker = (onChange: (value: Effect) => void, label = 'Light effect'): Control<Effect | null> =>
  choices(label, EFFECTS.map((e) => ({ value: e, label: EFFECT_LABELS[e], className: `effect effect-${e}` })), onChange);

export function toggle(label: string, onChange: (on: boolean) => void, name?: IconName): Control<boolean> {
  const input = el('input', { type: 'checkbox' });
  input.setAttribute('role', 'switch');
  const hold = new Hold<boolean>((on) => (input.checked = on));
  input.addEventListener('change', () => {
    hold.touched();
    onChange(input.checked);
  });
  return { node: el('label', { className: 'toggle' }, name && icon(name), el('span', { textContent: label }), input), set: (v, force) => hold.set(v, force) };
}

/** LDraw colours that go well together, for kids to choose from. All others are behind the last button. */
export const SWATCHES: readonly { color: number; name: string }[] = PICKER_CODES.map((color) => ({ color, name: colorName(color) }));

/** Light is no plastic: it is brighter than any brick, and there are no codes for it. */
const LIGHTS: readonly { color: number; name: string }[] = ([
  ['Red', 0xe53935], ['Orange', 0xfb7a00], ['Gold', 0xffb400], ['Yellow', 0xffe53b], ['Lime', 0x8bd93f], ['Green', 0x2f9e44],
  ['Turquoise', 0x16c3a8], ['Sky blue', 0x2ec4f1], ['Blue', 0x2f6bff], ['Navy', 0x22308f], ['Violet', 0x8e44ff], ['Purple', 0xd64bf0],
  ['Pink', 0xff4f9a], ['Rose', 0xffb3c7], ['White', 0xf2f2f2],
] as const).map(([name, rgb]) => ({ color: DIRECT + rgb, name }));

const FINISHES: readonly (readonly [title: string, ...finishes: LdrawFinish[]])[] = [
  ['Plain', 'solid'], ['Transparent', 'transparent', 'glitter'], ['Pearl and metal', 'pearl', 'metal', 'chrome', 'speckle'],
  ['Rubber and cloth', 'rubber', 'fabric'], ['Others', 'other'],
];

/** Lets the user choose from the whole table. Resolves to null if they change their mind. */
export async function askColor(title: string): Promise<number | null> {
  const search = el('input', { type: 'search', placeholder: 'Find a colour', autocomplete: 'off' });
  search.setAttribute('aria-label', 'Find a colour');
  // Enter would press the first button, which is some colour.
  search.addEventListener('keydown', (event) => (event as KeyboardEvent).key === 'Enter' && event.preventDefault());
  const sections = FINISHES.map(([name, ...finishes]) => {
    const buttons = LDRAW_COLORS.filter((c) => finishes.includes(c.finish) && ldrawColor(c.code)).map(({ code }) => {
      const text = `${colorName(code)} (${code})`;
      const node = el('button', { type: 'submit', value: String(code), className: 'swatch', title: text });
      node.setAttribute('aria-label', text);
      node.style.setProperty('--color', toHex(code));
      return { node, text: text.toLowerCase() };
    });
    return { buttons, node: el('section', {}, el('h3', { textContent: name }), el('div', { className: 'swatches' }, ...buttons.map((b) => b.node))) };
  });
  search.addEventListener('input', () => {
    const words = search.value.trim().toLowerCase();
    for (const { buttons, node } of sections) {
      for (const b of buttons) b.node.hidden = !b.text.includes(words);
      node.hidden = buttons.every((b) => b.node.hidden);
    }
  });
  const answer = await ask(title, [
    el('p', { textContent: 'These are the colours of real bricks. Clear and shiny ones are drawn as plain ones here.' }), search,
    el('div', { className: 'all-colors' }, ...sections.map((s) => s.node)),
  ], [{ value: '', label: 'Cancel' }]);
  return answer === '' ? null : Number(answer);
}

export interface ColorOptions {
  /** Choices before the swatches, e.g. "Main" and "Accent", or "Own colour" for no glow colour. */
  extra?: readonly { value: string; label: string; color?: Color }[];
  /** For the colour of light: bright swatches, and a field for any other colour instead of the table. */
  light?: boolean;
}

/**
 * Swatches and a button for all other colours. The value is an LDraw code or the value of an extra choice. A direct
 * colour, which only old models have, can be shown but not chosen, except for light.
 */
export function colorPicker(label: string, onChange: (color: Color) => void, { extra = [], light = false }: ColorOptions = {}): Control<Color | null> {
  const name = `color-${nextId++}`;
  const radio = (value: Color, text: string, color?: Color) => {
    const input = el('input', { type: 'radio', name, value: String(value) });
    input.setAttribute('aria-label', text);
    input.addEventListener('change', () => {
      hold.touched();
      onChange(value);
    });
    const node = el('label', { className: color === undefined || extra.some((e) => e.value === value) ? 'swatch named' : 'swatch', title: text }, input);
    if (color !== undefined) node.style.setProperty('--color', toHex(color));
    if (node.className.includes('named')) node.append(el('span', { textContent: text }));
    return { input, node, value };
  };
  const all = [...extra.map((e) => radio(e.value, e.label, e.color)), ...(light ? LIGHTS : SWATCHES).map((s) => radio(s.color, s.name, s.color))];
  const free = light ? el('input', { type: 'color' }) : null;
  const others = free ? el('label', { className: 'swatch custom' }, free, icon('plus')) : el('button', { type: 'button', className: 'swatch custom' }, icon('plus'));
  const rest = free ? 'Any other colour' : 'All colours';
  const hold = new Hold<Color | null>((value) => {
    // A build that was saved before there were codes may still have '#rrggbb'.
    const stored = value !== null && isColor(value) ? storedColor(value) : value;
    const known = all.find((a) => a.value === stored);
    for (const a of all) a.input.checked = a === known;
    const other = !known && value !== null && isColor(value) ? value : null;
    others.classList.toggle('chosen', other !== null);
    if (other !== null) others.style.setProperty('--color', toHex(other));
    others.title = other === null ? rest : `${rest}. This one is ${colorName(other)}`;
    (free ?? others).setAttribute('aria-label', others.title);
    if (free && value !== null && isColor(value)) free.value = toHex(value);
  });
  hold.set(null, true);
  const choose = (color: number | null) => {
    if (color === null) return;
    hold.set(color, true);
    hold.touched();
    onChange(color);
  };
  if (free) free.addEventListener('change', () => choose(storedColor(free.value)));
  else others.addEventListener('click', () => void askColor(label).then(choose));
  const node = el('fieldset', { className: 'field' }, el('legend', { textContent: label }), el('div', { className: 'swatches' }, ...all.map((a) => a.node), others));
  return { node, set: (v, force) => hold.set(v, force) };
}

export interface TextOptions {
  max: number;
  placeholder?: string;
  /** More than one line. */
  long?: boolean;
  onChange: (value: string) => void;
}

/** Tells about the new text when the user leaves the field or presses Enter. */
export function textField(label: string, { max, placeholder = '', long = false, onChange }: TextOptions): Control<string> {
  const input = long ? el('textarea', { rows: 3 }) : el('input', { type: 'text', autocomplete: 'off' });
  Object.assign(input, { id: `text-${nextId++}`, maxLength: max, placeholder });
  let before = '';
  const hold = new Hold<string>((value) => (input.value = before = value));
  input.addEventListener('focus', () => (hold.busy = true));
  input.addEventListener('blur', () => {
    hold.busy = false;
    if (input.value === before) return;
    before = input.value;
    hold.touched();
    onChange(input.value);
  });
  if (!long) input.addEventListener('keydown', (e) => (e as KeyboardEvent).key === 'Enter' && input.blur());
  return { node: el('div', { className: 'field' }, el('label', { htmlFor: input.id, textContent: label }), input), set: (v, force) => hold.set(v, force) };
}

// ---------------------------------------------------------------------------------------------
// Dialogs and messages
// ---------------------------------------------------------------------------------------------

/** Shows a dialog and resolves to the value of the button that closed it, '' for Escape. */
export function ask(title: string, content: Child[], buttons: readonly { value: string; label: string; kind?: 'primary' | 'danger' }[]): Promise<string> {
  const id = `dialog-${nextId++}`;
  const form = el(
    'form',
    { method: 'dialog' },
    el('h2', { id, textContent: title }),
    ...content,
    el(
      'div',
      { className: 'actions' },
      ...buttons.map(({ value, label, kind }) =>
        el('button', { type: 'submit', className: `button${kind ? ` ${kind}` : ''}`, value, textContent: label, formNoValidate: value === '' }),
      ),
    ),
  );
  const dialog = el('dialog', { className: 'dialog' }, form);
  dialog.setAttribute('aria-labelledby', id);
  document.body.append(dialog);
  return new Promise((resolve) => {
    dialog.addEventListener('close', () => {
      dialog.remove();
      resolve(dialog.returnValue);
    });
    dialog.showModal();
  });
}

/** Asks before something is lost. */
export async function confirm(title: string, text: string, verb: string): Promise<boolean> {
  const answer = await ask(title, [el('p', { textContent: text })], [{ value: '', label: 'Cancel' }, { value: 'ok', label: verb, kind: 'danger' }]);
  return answer === 'ok';
}

/** Resolves to null if the user changes their mind. */
export async function askName(title: string, name = '', { text = '', verb = 'Save', max = 60 }: { text?: string; verb?: string; max?: number } = {}): Promise<string | null> {
  const input = el('input', { type: 'text', value: name, maxLength: max, placeholder: 'Name', autocomplete: 'off', required: true, autofocus: true });
  input.setAttribute('aria-label', 'Name');
  input.addEventListener('focus', () => input.select(), { once: true });
  // The first button is the one that Enter presses.
  const answer = await ask(title, [text && el('p', { textContent: text }), input], [{ value: 'ok', label: verb, kind: 'primary' }, { value: '', label: 'Cancel' }]);
  return answer === 'ok' && input.value.trim() ? input.value.trim() : null;
}

const TOAST_MS = 6000;
let toastTimer = 0;

/**
 * At the lower edge of the picture, above the buttons or the caption that are on top of it there. Without a picture at the
 * bottom of the page.
 */
function placeToast(node: HTMLElement): void {
  if (!node.classList.contains('visible')) return;
  const slot = [...document.querySelectorAll('.stage-slot')].find((s) => s.getClientRects().length);
  const over = [...(slot?.querySelectorAll('.under, .caption') ?? [])].filter((e) => e.getClientRects().length && e.textContent);
  const edge = over.length ? Math.min(...over.map((e) => e.getBoundingClientRect().top)) : slot?.getBoundingClientRect().bottom;
  const above = edge === undefined ? 44 : window.innerHeight - edge + 10;
  const max = window.innerHeight - node.offsetHeight - 10;
  node.style.setProperty('--bottom', `${Math.round(Math.max(10, Math.min(above, max)))}px`);
  // The tab may change, and the page may scroll.
  requestAnimationFrame(() => placeToast(node));
}

/** A short message below the picture, with an optional button. */
export function toast(message: string, action?: { label: string; run: () => void }): void {
  const node = byId('toast');
  const hide = () => node.classList.remove('visible');
  node.replaceChildren(el('span', { textContent: message }));
  if (action) {
    node.append(button(action.label, () => {
      hide();
      action.run();
    }, { kind: 'primary' }));
  }
  if (!node.classList.contains('visible')) {
    node.classList.add('visible');
    placeToast(node);
  }
  clearTimeout(toastTimer);
  toastTimer = window.setTimeout(hide, TOAST_MS);
}

// ---------------------------------------------------------------------------------------------
// Files
// ---------------------------------------------------------------------------------------------

/** Lets the user choose a file. Resolves to null if nothing was chosen. */
export function pickFile(accept: string): Promise<File | null> {
  const input = el('input', { type: 'file', accept });
  return new Promise((resolve) => {
    input.addEventListener('cancel', () => resolve(null));
    input.addEventListener('change', () => resolve(input.files?.[0] ?? null));
    input.click();
  });
}

/** The contents of a JSON file. Rejects if it is none, resolves to null if nothing was chosen. */
export async function pickJson(): Promise<unknown> {
  const file = await pickFile('.json,application/json');
  if (!file) return null;
  try {
    return JSON.parse(await file.text());
  } catch {
    throw new Error(`"${file.name}" is not a GlowBricks file`);
  }
}

export function saveFile(name: string, content: Blob): void {
  const url = URL.createObjectURL(content);
  el('a', { href: url, download: name }).click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

export const saveJson = (name: string, data: unknown): void =>
  saveFile(`${name}.json`, new Blob([`${JSON.stringify(data, null, 2)}\n`], { type: 'application/json' }));

// ---------------------------------------------------------------------------------------------
// Tab bar
// ---------------------------------------------------------------------------------------------

export interface TabInfo {
  id: string;
  label: string;
  icon: IconName;
  panel: HTMLElement;
}

/** Tabs as screen readers know them: arrow keys move, only the chosen one is in the tab order. */
export function tabBar(tabs: readonly TabInfo[], onOpen: (id: string) => void): { node: HTMLElement; set(id: string): void } {
  const buttons = tabs.map(({ id, label, icon: name, panel }) => {
    const node = el('button', { type: 'button', id: `tab-${id}`, className: `tab tab-${id}` }, icon(name), el('span', { textContent: label }));
    node.setAttribute('role', 'tab');
    node.setAttribute('aria-controls', (panel.id ||= `panel-${id}`));
    panel.setAttribute('role', 'tabpanel');
    panel.setAttribute('aria-labelledby', node.id);
    node.addEventListener('click', () => onOpen(id));
    return node;
  });
  const node = el('nav', { className: 'tabs' }, ...buttons);
  node.setAttribute('role', 'tablist');
  node.setAttribute('aria-label', 'What to do');
  node.addEventListener('keydown', (event) => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    if (!step) return;
    const i = (buttons.indexOf(document.activeElement as HTMLButtonElement) + step + buttons.length) % buttons.length;
    buttons[i].focus();
    onOpen(tabs[i].id);
  });
  return {
    node,
    set(id) {
      buttons.forEach((b, i) => {
        const chosen = tabs[i].id === id;
        b.setAttribute('aria-selected', String(chosen));
        b.tabIndex = chosen ? 0 : -1;
      });
    },
  };
}

/** So many cards are made at once: a library can have thousands of builds. */
const CARDS_AT_ONCE = 120;

/** A box of cards that makes them only when they are asked for: the first ones, and more with a button at the end. */
export function cardBox<T>(items: readonly T[], make: (item: T) => HTMLElement): HTMLElement {
  const box = el('div', { className: 'cards' });
  let shown = 0;
  const more = button('', () => add(), { icon: 'more' });
  const add = () => {
    more.remove();
    const next = items.slice(shown, shown + CARDS_AT_ONCE);
    box.append(...next.map(make));
    shown += next.length;
    if (shown >= items.length) return;
    more.querySelector('span')!.textContent = `Show more (${(items.length - shown).toLocaleString()} left)`;
    box.append(more);
  };
  add();
  return box;
}
