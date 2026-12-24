/** What actors can do in a story: how it is called, what a new one looks like, and its controls. */
import { actionSeconds, LIMITS, reading, sceneAt, type Action, type BackdropId, type Effect, type Library, type Scene, type Vec3 } from '../../engine/index.js';
import { effectPicker, el, glowSlider, slider, textField, type Control } from '../ui.js';

export type Doing = Action['do'];

export const ACTION_LABELS: Readonly<Record<Doing, string>> = {
  say: 'Say', move: 'Move', hop: 'Hop', turn: 'Turn', spin: 'Spin', wobble: 'Wobble', scale: 'Grow or shrink',
  glow: 'Glow', show: 'Appear', hide: 'Vanish', build: 'Get built',
};
export const DOINGS = Object.keys(ACTION_LABELS) as readonly Doing[];

export const round = (v: number, step: number): number => Math.round(Math.round(v / step) * step * 1000) / 1000 || 0;
export const seconds = (v: number): string => `${round(v, 0.1).toFixed(1)} s`;

/** Where an actor stands on or above the ground at a moment, without its hops. */
export function placeAt(scene: Scene, actor: string, time: number, lib: Library): Vec3 {
  const still: Scene = { ...scene, actions: scene.actions.filter((a) => a.do !== 'hop') };
  return sceneAt(still, time, lib).actors.find((a) => a.id === actor)?.at ?? [0, 0, 0];
}

/** The move that has brought an actor to where it is at a moment, as an index into the actions, or -1. */
export function moveBefore({ actions }: Scene, actor: string, time: number): number {
  let best = -1;
  actions.forEach((a, i) => {
    if (a.do === 'move' && a.actor === actor && a.at <= time && (best < 0 || a.at >= actions[best].at)) best = i;
  });
  return best;
}

/** The light that suits a place: what glows is seen best in the dark. */
const BACKDROP_LIGHTS: Readonly<Record<BackdropId, number>> = {
  night: 0.3, space: 0.3, cave: 0.15, underwater: 0.5, day: 0.8, sunset: 0.8, snow: 0.8, meadow: 0.8,
};
/** Another place, with the light that suits it, unless somebody has set the light. */
export const goTo = ({ backdrop: from, lights }: Scene, backdrop: BackdropId): Partial<Scene> => ({
  backdrop,
  ...(lights === BACKDROP_LIGHTS[from] ? { lights: BACKDROP_LIGHTS[backdrop] } : {}),
});

/** From `time` on, when a new text can begin: texts are read one after the other, the caption first. */
function freeToSpeak({ caption, actions }: Scene, time: number): number {
  let at = Math.max(time, caption.trim() ? reading(caption) : 0);
  for (const say of actions.filter((a) => a.do === 'say').sort((a, b) => a.at - b.at)) {
    if (say.at <= at) at = Math.max(at, say.at + actionSeconds(say));
  }
  return Math.ceil(Math.round(at * 1000) / 100) / 10;
}

export function newAction(doing: Doing, scene: Scene, actor: string, time: number, lib: Library): Action {
  const base = { actor, at: Math.min(round(time, 0.1), LIMITS.sceneSeconds) };
  switch (doing) {
    case 'move': {
      const [x, y, z] = placeAt(scene, actor, time, lib);
      return { ...base, do: 'move', to: [round(x + 8, 0.25), round(y, 0.25), round(z, 0.25)], dur: 2 };
    }
    case 'say':
      return { ...base, at: Math.min(freeToSpeak(scene, base.at), LIMITS.sceneSeconds), do: 'say', text: 'Hello!' };
    case 'turn':
      return { ...base, do: 'turn', by: 90 };
    case 'hop':
      return { ...base, do: 'hop', times: 2 };
    case 'spin':
      return { ...base, do: 'spin', turns: 1 };
    case 'scale':
      return { ...base, do: 'scale', to: 1.5 };
    case 'glow':
      return { ...base, do: 'glow', to: 1 };
    default:
      return { ...base, do: doing };
  }
}

/**
 * The controls of one action. `show` gets each value while a slider moves, `change` the result. The nodes stay as
 * they are; sync() brings them up to date.
 */
export function actionForm(first: Action, show: (action: Action) => void, change: (action: Action) => void): { nodes: HTMLElement[]; sync(action: Action): void } {
  let now = first;
  const nodes: HTMLElement[] = [];
  const syncs: ((action: Action) => void)[] = [];
  const put = <T>(control: Control<T>, get: (action: Action) => T) => {
    nodes.push(control.node);
    syncs.push((a) => control.set(get(a)));
    control.set(get(first), true);
  };
  const set = (part: object) => ({ ...now, ...part }) as Action;
  const number = (label: string, part: (v: number) => object, get: (a: Action) => number, [min, max, step]: [number, number, number], format?: (v: number) => string) =>
    put(slider(label, { min, max, step, ...(format ? { format } : {}), onInput: (v) => show(set(part(v))), onChange: (v) => change(set(part(v))) }), get);
  const hint = (textContent: string) => nodes.push(el('p', { className: 'soft', textContent }));

  switch (first.do) {
    case 'say':
      put(textField('What it says', { max: LIMITS.textLength, long: true, onChange: (text) => text.trim() && change(set({ text: text.trim() })) }), (a) => (a.do === 'say' ? a.text : ''));
      break;
    case 'move':
      hint('Drag it in the picture to where it should go.');
      number('How high at the end', (v) => ({ to: [...(now as typeof first).to.slice(0, 2), v] }), (a) => (a.do === 'move' ? a.to[2] : 0), [0, 60, 0.5]);
      number('Fly in a curve', (arc) => ({ arc }), (a) => (a.do === 'move' ? (a.arc ?? 0) : 0), [0, 40, 1], (v) => (v ? String(v) : 'no'));
      break;
    case 'turn':
      number('How far', (by) => ({ by }), (a) => (a.do === 'turn' ? a.by : 0), [-360, 360, 15], (v) => `${Math.abs(v)}° ${v < 0 ? 'right' : 'left'}`);
      break;
    case 'hop':
      number('How often', (times) => ({ times }), (a) => (a.do === 'hop' ? (a.times ?? 1) : 1), [1, 10, 1]);
      number('How high', (height) => ({ height }), (a) => (a.do === 'hop' ? (a.height ?? 4) : 4), [1, 24, 1]);
      break;
    case 'spin':
      number('How often around', (turns) => ({ turns }), (a) => (a.do === 'spin' ? (a.turns ?? 1) : 1), [-6, 6, 0.5], (v) => `${Math.abs(v)} ${v < 0 ? 'right' : 'left'}`);
      break;
    case 'scale':
      number('How big', (to) => ({ to }), (a) => (a.do === 'scale' ? a.to : 1), [0.1, 5, 0.1], (v) => `${v} x`);
      break;
    case 'glow':
      put(glowSlider({ onInput: (to) => show(set({ to })), onChange: (to) => change(set({ to })) }), (a) => (a.do === 'glow' ? a.to : 0));
      put(effectPicker((effect) => change(set({ effect }))), (a): Effect | null => (a.do === 'glow' ? (a.effect ?? null) : null));
      break;
  }
  number('Starts after', (at) => ({ at }), (a) => a.at, [0, Math.max(20, Math.ceil(first.at)), 0.1], seconds);
  number('Takes', (dur) => ({ dur }), actionSeconds, [first.do === 'show' || first.do === 'hide' ? 0 : 0.2, Math.max(15, Math.ceil(actionSeconds(first))), 0.1], seconds);
  return {
    nodes,
    sync(action) {
      now = action;
      for (const sync of syncs) sync(action);
    },
  };
}
