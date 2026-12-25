/**
 * The Play tab: a gallery of everything there is, and the player for one thing of it. What the player shows is the
 * state of the server, so that all pages and Claude see the same; only reading aloud and the large picture belong
 * to this page.
 */
import {
  LIGHTS_OUT,
  LIMITS,
  playbackSteps,
  sceneSeconds,
  type BuildDef,
  type CommandArgs,
  type DocKind,
  type PlayerState,
  type Scene,
  type StepFrame,
  type StoryDef,
} from '../../engine/index.js';
import type { App, Tab } from '../app.js';
import { BrowserVoice, Reader } from '../speech.js';
import { ask, button, cardBox, el, icon, iconButton, setIcon, slider, toast, toggle, type Control } from '../ui.js';
import { myThings } from './play-mine.js';
import { copyText, download, edit, entry, menu } from './play-open.js';
import { neededFor } from './play-parts.js';
import { SceneWords } from './play-words.js';
import './play.css';

const NOUN: Readonly<Record<DocKind, string>> = { story: 'Story', build: 'Build', brick: 'Brick' };
const NORMAL_LIGHTS = 0.7;
const isDark = (lights: number) => lights <= LIGHTS_OUT + 0.02;

export function create(app: App): Tab {
  const { client, stage, thumbs } = app;
  let open = false;

  const control = (action: CommandArgs['control_player']['action'], to?: number) =>
    void client.run('control_player', { action, ...(to === undefined ? {} : { to }) });
  const play = (kind: DocKind, id: string | null, mode?: 'view' | 'steps') =>
    void client.run('play', { kind, ...(id === null ? {} : { id }), ...(mode ? { mode } : {}) });

  // -------------------------------------------------------------------------------------------
  // Gallery
  // -------------------------------------------------------------------------------------------


  const card = (kind: DocKind, id: string | null, name: string, note?: string) => {
    const node = el(
      'button',
      { type: 'button', className: `card big-card of-${kind}` },
      thumbs.big(kind, id),
      el('span', { className: 'card-name', textContent: name }),
      el('span', { className: 'card-note' }, icon(kind), note ?? NOUN[kind]),
    );
    node.addEventListener('click', () => play(kind, id));
    return node;
  };

  const amount = (n: number, one: string) => `${n.toLocaleString()} ${one}${n === 1 ? '' : 's'}`;
  const noteOf = (kind: DocKind, { scenes = 0, pieces }: { scenes?: number; pieces: number }) =>
    kind === 'story' ? `${amount(scenes, 'scene')}, ${amount(pieces, 'brick')}` : kind === 'build' ? `Build, ${amount(pieces, 'brick')}` : NOUN.brick;

  // My things stay on the page all the time, so that nobody loses the place in the search field.
  const unsaved = el('div', { className: 'gallery-part' });
  const mine = myThings(app, (thing) => card(thing.kind, thing.id, thing.name, noteOf(thing.kind, thing)));
  const readyMade = el('div', { className: 'gallery-part' });
  const gallery = el('div', { className: 'play-gallery' }, unsaved, mine.node, readyMade);
  let listed = '';

  function showGallery(): void {
    const copies = (['story', 'build', 'brick'] as const).filter((kind) => {
      const { item, dirty } = client.doc(kind);
      const content = 'scenes' in item ? item.scenes : 'pieces' in item ? item.pieces : item.parts;
      return dirty && content.length > 0;
    });
    const key = JSON.stringify([
      copies.map((k) => [k, client.doc(k).item.name]),
      client.stories.map((s) => [s.id, s.name, s.description, s.scenes, s.pieces, s.savedAt]),
      client.builds.map((b) => [b.id, b.name, b.description, b.pieces, b.savedAt, b.parents.length > 0]),
      client.bricks.map((b) => [b.id, b.name, b.description, b.savedAt]),
    ]);
    if (key === listed) return;
    listed = key;
    type Make = () => HTMLElement;
    const bricks = (group: 'basic' | 'special') => client.bricks.filter((b) => b.group === group).map((b): Make => () => card('brick', b.id, b.name));
    const section = (title: string, cards: Make[], hint = '') =>
      cards.length > 0 && el('section', {}, el('h2', { textContent: title }), hint && el('p', { className: 'soft', textContent: hint }), cardBox(cards, (make) => make()));
    const fill = (node: HTMLElement, sections: (HTMLElement | false)[]) => node.replaceChildren(...sections.filter((n) => n !== false));
    const basics = bricks('basic');
    fill(unsaved, [section('On the workbench', copies.map((k): Make => () => card(k, null, client.doc(k).item.name, `${NOUN[k]}, not saved yet`)))]);
    mine.refresh();
    fill(readyMade, [
      section('Stories', client.stories.filter((s) => s.builtin).map((s): Make => () => card('story', s.id, s.name, noteOf('story', s))), 'Press one to watch it.'),
      section('Builds', client.builds.filter((b) => b.builtin).map((b): Make => () => card('build', b.id, b.name, noteOf('build', b))), 'Look at them from all sides, and learn how to build them.'),
      section('Special bricks', bricks('special')),
      basics.length > 0 && el('details', {}, el('summary', { textContent: `All the plain bricks (${basics.length})` }), cardBox(basics, (make) => make())),
    ]);
  }

  // -------------------------------------------------------------------------------------------
  // Player: what there is on the page
  // -------------------------------------------------------------------------------------------

  const slot = el('div', { className: 'stage-slot' });
  const words = new SceneWords(stage);
  const title = el('h2', { className: 'play-title' });
  const banner = el('div', { className: 'step-banner' });
  const theEnd = el(
    'div',
    { className: 'the-end', hidden: true },
    el('strong', { textContent: 'The end' }),
    button('Watch again', () => control('play'), { icon: 'restart', kind: 'primary' }),
    button('More to see', () => control('stop'), { icon: 'back' }),
  );
  slot.append(words.node, banner, theEnd);

  // --- Along the top

  const all = button('All', () => control('stop'), { icon: 'back', title: 'Back to everything there is' });
  const dark = button('Lights out', () => void setLights(isDark(client.player.lights) ? before : LIGHTS_OUT), { icon: 'dark' });
  const aloud = button('Read aloud', () => void readAloud(), { icon: 'mute' });
  const large = iconButton('fit', 'Large picture', () => setLarge(!document.body.classList.contains('large')));
  const change = button('Change it', () => changeIt(), { icon: 'paint' });
  all.classList.add('all');
  change.classList.add('change');
  let before = NORMAL_LIGHTS;

  const setLights = (lights: number) => client.run('set_options', { lights });
  const light = slider('Room light', { min: 0, max: 1, step: 0.05, format: (v) => `${Math.round(v * 100)}%`, onInput: (lights) => stage.setRoom({ lights }), onChange: (v) => void setLights(v) });
  const again = toggle('Again and again', (loop) => void client.run('set_options', { loop }), 'restart');
  const pace = slider('Seconds for each step', {
    min: LIMITS.minStepSeconds, max: LIMITS.maxStepSeconds, onChange: (stepSeconds) => void client.run('set_options', { stepSeconds }),
  });
  const more = menu(
    iconButton('more', 'More', () => {}),
    light.node,
    pace.node,
    again.node,
    entry('Save picture', () => (more.close(), void savePicture()), { icon: 'camera' }),
    entry('Open on another device', () => (more.close(), void showAddress()), { icon: 'export' }),
  );
  const top = el('div', { className: 'play-top' }, all, title, change, aloud, dark, large, more.node);

  // --- Beside the picture

  const about = el('div', { className: 'about' });
  const need = el('div', { className: 'need' });
  const side = el('aside', { className: 'side play-side' }, about, need);

  // --- Below it

  const restart = iconButton('restart', 'From the start', () => control('restart'));
  const back = button('Back', () => control('back'), { icon: 'back' });
  back.setAttribute('aria-label', 'Back');
  const next = button('Next', () => forward(), { icon: 'next', kind: 'primary' });
  const run = iconButton('play', 'Play', () => control(client.player.playing ? 'pause' : 'play'), { kind: 'primary' });
  const auto = button('By itself', () => control(client.player.auto ? 'pause' : 'play'), { icon: 'play' });
  back.classList.add('huge');
  next.classList.add('huge');
  run.classList.add('huge');
  const progress = el('div', { className: 'progress' });
  let bar: { count: number; control: Control<number> } | null = null;
  const strip = el('ol', { className: 'play-strip' });
  const bottom = el('div', { className: 'play-bottom' }, el('div', { className: 'transport' }, restart, back, run, next, auto), progress, strip);

  const view = el('div', { className: 'play-view', hidden: true }, top, el('div', { className: 'play-middle' }, slot, side), bottom);
  const root = el('section', { className: 'tab-panel play-tab' }, gallery, view);

  // -------------------------------------------------------------------------------------------
  // What the controls do
  // -------------------------------------------------------------------------------------------

  function forward(): void {
    const { mode, step, stepCount, show } = client.player;
    // After the last step the whole build is there to be looked at.
    if (mode === 'steps' && step + 1 >= stepCount && show) return play(show.kind, show.id, 'view');
    control('next');
  }

  function changeIt(): void {
    const { show } = client.player;
    if (show) void edit(app, show.kind, show.id);
  }

  async function savePicture(): Promise<void> {
    const { show, lights, scene, mode } = client.player;
    if (!show) return;
    const file = `${client.item(show.kind, show.id)?.name ?? 'GlowBricks'}.png`;
    const id = show.id === null ? {} : { id: show.id };
    const result = await client.run('get_snapshot', mode === 'story'
      // Lights out also darkens the scenes; otherwise they have their own light.
      ? { view: 'png', kind: 'story', ...id, scene, time: client.positionMs() / 1000, angle: 'camera', ...(isDark(lights) ? { lights } : {}) }
      : { view: 'png', angle: 'iso', lights });
    if (!result) return;
    const [image] = result.images ?? [];
    if (!image) return toast('The picture could not be made. Try again.');
    download(file, `data:${image.mimeType};base64,${image.data}`);
    toast('The picture is saved.');
  }

  async function showAddress(): Promise<void> {
    const result = await client.run('get_viewer_url', {});
    if (!result) return;
    const { others, viewers } = result.data;
    const [url, ...more] = others.length ? others : [result.data.url];
    const local = ['localhost', '127.0.0.1', '[::1]'].includes(new URL(url).hostname);
    const input = el('input', { type: 'text', value: url, readOnly: true });
    input.setAttribute('aria-label', 'Address');
    const copy = button('Copy the address', () => {
      void copyText(input).then((ok) => copy.querySelector('span')!.replaceChildren(ok ? 'Copied' : 'Press Ctrl+C to copy'));
    }, { icon: 'copy', kind: 'primary' });
    await ask(
      'Open on another device',
      [
        el('p', { textContent: local
          ? 'This address works in every browser on this computer. For a tablet or a phone, a grown-up has to start GlowBricks for the home network, and this computer has to be connected to it; the README says how.'
          : 'Open this address in a browser on a tablet, a phone or another computer. All pages show the same.' }),
        input,
        el('div', { className: 'field' }, copy),
        more.length > 0 && el('p', { className: 'field', textContent: 'If it does not work, try:' }),
        ...more.map((other) => {
          const field = el('input', { type: 'text', value: other, readOnly: true });
          field.setAttribute('aria-label', 'Another address');
          field.addEventListener('focus', () => field.select());
          return field;
        }),
        el('p', { className: 'field', textContent: viewers === 1 ? 'Now it is open on 1 page: this one.' : `Now it is open on ${viewers} pages.` }),
      ],
      [{ value: '', label: 'Close' }],
    );
  }

  // --- Large picture

  function setLarge(on: boolean): void {
    document.body.classList.toggle('large', on);
    setIcon(large, on ? 'close' : 'fit', on ? 'Normal size' : 'Large picture');
    // Without full screen, as on a phone, the picture at least gets all of the page.
    if (on && !document.fullscreenElement) document.documentElement.requestFullscreen?.().catch(() => {});
    if (!on && document.fullscreenElement) void document.exitFullscreen();
  }
  document.addEventListener('fullscreenchange', () => {
    if (!document.fullscreenElement && document.body.classList.contains('large')) setLarge(false);
  });

  // --- Reading aloud

  const NO_VOICE = 'This browser has no voice to read with. You can still read the words yourself.';
  let warned = false;
  const voice = new BrowserVoice(document.documentElement.lang || 'en', () => {
    if (!warned) toast('Reading aloud does not work here right now. You can still read the words yourself.');
    warned = true;
  });
  const reader = new Reader(voice, (key, speaking) => client.narrate(key, speaking), () => client.positionMs() / 1000);
  function showReader(): void {
    aloud.setAttribute('aria-pressed', String(reader.on));
    aloud.querySelector('.icon')!.replaceWith(icon(reader.on ? 'speak' : 'mute'));
  }
  async function readAloud(): Promise<void> {
    warned = false;
    if (!reader.on && !voice.ready) {
      voice.unlock();
      if (!(await voice.load())) return toast(NO_VOICE);
    }
    reader.on = !reader.on;
    showReader();
  }
  showReader();

  // --- Keys

  document.addEventListener('keydown', (event) => {
    const { mode, show } = client.player;
    if (!open || !show || event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey) return;
    if (event.key === 'Escape' && document.body.classList.contains('large')) return setLarge(false);
    const target = event.target as HTMLElement;
    // Fields, tabs and the picture use these keys themselves.
    if (mode === 'view' || target.closest('input, textarea, select, dialog, canvas, [role=tablist]')) return;
    if (event.key === 'ArrowRight') {
      if (!next.disabled) forward();
    } else if (event.key === 'ArrowLeft') {
      if (!back.disabled) control('back');
    } else if (event.key === ' ' && !target.closest('button, summary')) control(client.player.playing ? 'pause' : 'play');
    else return;
    event.preventDefault();
  });

  // -------------------------------------------------------------------------------------------
  // Following the state of the server
  // -------------------------------------------------------------------------------------------

  let ticket = 0;
  /** What is on the stage, to change it only when there is something new. */
  let staged: readonly unknown[] = [];
  let framesOf: { build: BuildDef; library: number; frames: StepFrame[] } | null = null;
  /** Rises when the library changes: builds inside others are looked up in it. */
  let library = 0;
  const darkened = new WeakMap<Scene, Scene>();

  const isNew = (...now: unknown[]): boolean => {
    if (now.length === staged.length && now.every((v, i) => v === staged[i])) return false;
    staged = now;
    return true;
  };

  async function refresh(): Promise<void> {
    if (!open) return;
    const mine = ++ticket;
    const { show } = client.player;
    gallery.hidden = show !== null;
    if (!show) {
      if (!view.hidden) {
        view.hidden = true;
        words.clear();
        stage.showNothing();
        staged = [];
        if (document.body.classList.contains('large')) setLarge(false);
      }
      reader.update(null, null);
      showGallery();
      return;
    }
    const item = await client.load(show.kind, show.id);
    if (mine !== ticket) return;
    const state = client.player;
    if (view.hidden) {
      view.hidden = false;
      stage.mount(slot);
    }
    view.dataset.mode = state.mode;
    title.textContent = item?.name ?? 'This is not here any more';
    if (!item) {
      stage.showNothing();
      staged = [];
      return;
    }
    showOptions(state);
    if ('scenes' in item) showStory(item, state);
    else {
      words.clear();
      theEnd.hidden = true;
      reader.update(null, null);
      if ('parts' in item) {
        stage.setRoom({ lights: state.lights });
        if (isNew('brick', item)) stage.showBrick(item);
        showAbout('brick', item.description, `${item.size[0]} x ${item.size[1]} studs wide and deep`);
      } else if (state.mode === 'steps') showSteps(item, state);
      else {
        stage.setRoom({ lights: state.lights });
        if (isNew('build', item, library)) stage.showBuild(item);
        const info = client.builds.find((b) => b.id === item.id);
        showAbout('build', item.description, info && show.id !== null ? `Made of ${info.pieces} bricks` : '');
      }
    }
  }

  function showOptions({ lights, loop, stepSeconds, mode }: PlayerState): void {
    if (!isDark(lights)) before = lights;
    dark.setAttribute('aria-pressed', String(isDark(lights)));
    light.set(lights);
    light.node.hidden = mode === 'story';
    again.set(loop);
    again.node.hidden = mode === 'view';
    pace.set(stepSeconds);
    pace.node.hidden = mode !== 'steps';
    aloud.hidden = mode !== 'story';
    banner.hidden = mode !== 'steps';
    side.hidden = mode === 'story';
    bottom.hidden = mode === 'view';
    need.hidden = mode !== 'steps';
    change.hidden = mode !== 'story';
    run.hidden = strip.hidden = mode !== 'story';
    auto.hidden = progress.hidden = mode !== 'steps';
  }

  let aboutKey = '';
  function showAbout(kind: 'brick' | 'build', description: string | undefined, facts: string): void {
    const { show, mode } = client.player;
    const key = JSON.stringify([kind, show?.id, mode, description, facts]);
    if (key === aboutKey) return;
    aboutKey = key;
    const steps = button('Show me how to build it', () => show && play('build', show.id, 'steps'), { icon: 'layers', kind: 'primary' });
    const self = button('Build it yourself', () => void edit(app, 'build', null, true), { icon: 'build', title: 'Starts with an empty plate' });
    const free = button('Go building', () => app.open('build'), { icon: 'build' });
    const alter = button(kind === 'brick' ? 'Change this brick' : 'Change it', changeIt, { icon: 'paint', title: 'Opens it to make your own version' });
    about.replaceChildren(
      ...[
        mode !== 'steps' && description && el('p', { className: 'description', textContent: description }),
        mode !== 'steps' && facts && el('p', { className: 'soft', textContent: facts }),
        kind === 'build' && mode !== 'steps' && steps,
        kind === 'build' ? self : free,
        alter,
      ].filter((n) => n !== false && n !== '' && n !== undefined),
    );
  }

  function showSteps(build: BuildDef, state: PlayerState): void {
    if (framesOf?.build !== build || framesOf.library !== library) framesOf = { build, library, frames: playbackSteps(build, client.lib) };
    const { frames } = framesOf;
    const index = Math.min(state.step, frames.length - 1);
    const frame = frames[index];
    if (!frame) return;
    stage.setRoom({ lights: state.lights });
    const same = staged[0] === 'steps' && staged[4] === state.revision;
    if (isNew('steps', build, library, index, state.revision)) {
      const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
      stage.showStep(build, frame, { fly: !calm && !same });
      const inner = frame.mode === 'sub';
      banner.className = `step-banner${inner ? ' inner' : ''}`;
      banner.replaceChildren(
        // A step without a title of its own is called by its number, which would be there twice.
        ...(!inner && /^Step \d+$/.test(frame.title)
          ? [el('strong', { textContent: `Step ${index + 1} of ${frames.length}` })]
          : [el('span', { className: 'step-count', textContent: `Step ${index + 1} of ${frames.length}` }), el('strong', { textContent: frame.title })]),
        ...(frame.note ? [el('p', { textContent: frame.note })] : []),
      );
      need.replaceChildren(
        el('h2', { textContent: 'You need' }),
        el(
          'ul',
          {},
          ...neededFor(build, frame, client.lib).map(({ kind, id, name, count, look }) =>
            el('li', {}, thumbs.canvas(kind, id, look), el('span', { className: 'count', textContent: `${count} x` }), el('span', { textContent: name })),
          ),
        ),
      );
    }
    showAbout('build', build.description, '');

    const last = index === frames.length - 1;
    back.disabled = restart.disabled = index === 0;
    next.disabled = false;
    setLabel(next, last ? 'Done!' : 'Next', last ? 'check' : 'next');
    setLabel(auto, state.auto ? 'Stop' : 'By itself', state.auto ? 'pause' : 'play');
    auto.setAttribute('aria-pressed', String(state.auto));
    if (bar?.count !== frames.length) {
      const bars = slider('Step', { min: 1, max: Math.max(2, frames.length), format: (v) => `${v} of ${frames.length}`, onChange: (v) => control('goto', Math.min(v, frames.length) - 1) });
      bar = { count: frames.length, control: bars };
      progress.replaceChildren(bars.node);
    }
    bar.control.set(index + 1);
  }

  function setLabel(node: HTMLButtonElement, text: string, name: Parameters<typeof icon>[0]): void {
    const label = node.querySelector('span')!;
    if (label.textContent === text) return;
    label.textContent = text;
    node.querySelector('.icon')!.replaceWith(icon(name));
  }

  let stripKey = '';
  function showStory(story: StoryDef, state: PlayerState): void {
    const { show, playing } = state;
    const index = Math.min(state.scene, story.scenes.length - 1);
    const scene = story.scenes[index];
    if (!scene) return;
    let shown = scene;
    if (isDark(state.lights)) {
      // The same object each time, because it is what the engine remembers a scene by.
      shown = darkened.get(scene) ?? { ...scene, lights: Math.min(scene.lights, LIGHTS_OUT) };
      darkened.set(scene, shown);
    }
    const seconds = sceneSeconds(scene);
    if (isNew('story', shown, index)) {
      stage.playScene(shown, () => client.positionMs() / 1000, (frame) => {
        words.show(scene.caption, frame);
        strip.style.setProperty('--time', String(Math.min(1, frame.time / seconds)));
      });
    }
    const over = !playing && index === story.scenes.length - 1 && state.positionMs >= seconds * 1000 - 20;
    theEnd.hidden = !over;
    reader.update(state, scene);

    setIcon(run, playing ? 'pause' : 'play', playing ? 'Pause' : 'Play');
    back.disabled = index === 0;
    restart.disabled = false;
    next.disabled = index === story.scenes.length - 1;
    setLabel(next, 'Next', 'next');
    const key = JSON.stringify([show?.id, story.scenes.map((s) => s.title ?? '')]);
    if (key !== stripKey) {
      stripKey = key;
      strip.replaceChildren(
        ...story.scenes.map((s, i) => {
          const name = s.title || `Scene ${i + 1}`;
          const node = el('button', { type: 'button', className: 'card', title: name }, thumbs.scene(show!.id, i), el('span', { textContent: name }));
          node.addEventListener('click', () => control('goto', i));
          return el('li', {}, node);
        }),
      );
    }
    [...strip.children].forEach((li, i) => {
      const node = li.firstElementChild!;
      const chosen = i === index;
      if (chosen && node.getAttribute('aria-current') !== 'true') {
        // Only the strip scrolls, not the page.
        strip.scrollTo({ left: (li as HTMLElement).offsetLeft - strip.clientWidth / 2 + (li as HTMLElement).offsetWidth / 2, behavior: 'smooth' });
      }
      node.setAttribute('aria-current', String(chosen));
    });
  }

  client.on('player', () => void refresh());
  client.on('library', () => {
    library++;
    void refresh();
  });
  client.on('doc', (kind) => {
    const { show } = client.player;
    if (!show || (show.id === null && show.kind === kind)) void refresh();
  });
  client.on('status', (status) => status === 'online' && reader.reconnected());

  return {
    id: 'play',
    label: 'Play',
    icon: 'play',
    root,
    enter() {
      open = true;
      staged = [];
      stage.mount(slot);
      void refresh();
    },
    leave() {
      open = false;
      ticket++;
      words.clear();
      reader.update(null, null);
      if (document.body.classList.contains('large')) setLarge(false);
    },
  };
}
