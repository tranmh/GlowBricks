import { EventEmitter } from 'node:events';
import {
  LIMITS,
  narrationKey,
  countSteps,
  sceneSeconds,
  type CommandArgs,
  type DocKind,
  type DocTypes,
  type Library,
  type PlayerState,
} from '../engine/index.js';
import { RequestError } from './errors.js';

/** The scene waits this long for pages that are still reading aloud when its time is up. */
export const MAX_HOLD_MS = 8000;
/** After a pause a scene lasts at least this long, so that pages can say that they are reading aloud again. */
export const RESUME_WAIT_MS = 500;

/** Where the player finds what it shows. */
export interface Shelf {
  readonly lib: Library;
  /** Without an id: the working copy. */
  find<K extends DocKind>(kind: K, id: string | null): DocTypes[K] | undefined;
}

type Fields = Omit<PlayerState, 'positionMs'>;

/**
 * What all pages show on their Play tab. Scenes and automatic steps go on here and nowhere else, so that all
 * pages change at the same moment. Emits `change` after everything that pages must know about; the state then
 * has the position of that moment.
 *
 * `revision` rises whenever a step or scene begins, also when the same one begins again. It stays the same
 * for a pause, for options, and while a scene waits for its readers. In mode 'steps' `playing` equals `auto`.
 */
export class Player extends EventEmitter<{ change: [] }> {
  private fields: Fields = {
    revision: 1,
    show: null,
    mode: 'view',
    step: 0,
    stepCount: 0,
    auto: false,
    stepSeconds: 6,
    scene: 0,
    sceneCount: 0,
    playing: false,
    holding: false,
    loop: false,
    lights: 0.7,
  };
  /** Position in the step or scene up to `since`; from there on the clock runs, unless a story stands still. */
  private position = 0;
  private since = Date.now();
  /** Length of the current scene. */
  private sceneMs = 0;
  /** When the next automatic step is due, or a scene that waits goes on at the latest. */
  private due = 0;
  /** A scene that goes on after a pause does not end before this time. */
  private resumed = 0;
  private readonly readers = new Set<unknown>();
  private timer: NodeJS.Timeout | undefined;
  /** Only the instance that serves the pages runs the timer: see start(). */
  private running = false;

  constructor(private readonly shelf: Shelf) {
    super();
  }

  get state(): PlayerState {
    return { ...this.fields, positionMs: Math.round(this.now()) };
  }

  /** Lets steps and scenes go on by themselves from now on. */
  start(): void {
    this.running = true;
    this.schedule();
  }

  stop(): void {
    this.running = false;
    clearTimeout(this.timer);
  }

  private now(): number {
    const { mode, playing, holding } = this.fields;
    if (mode !== 'story') return this.position + Math.max(0, Date.now() - this.since);
    if (!playing || holding) return this.position;
    return Math.min(this.sceneMs, this.position + Math.max(0, Date.now() - this.since));
  }

  /** Changes something without starting the step or scene again. */
  private set(change: Partial<Fields>): void {
    this.position = this.now();
    this.since = Date.now();
    this.fields = { ...this.fields, ...change };
    this.schedule();
    this.emit('change');
  }

  /** Begins a step or scene. */
  private begin(change: Partial<Fields>): void {
    this.fields = { ...this.fields, ...change, holding: false, revision: this.fields.revision + 1 };
    this.position = 0;
    this.since = Date.now();
    this.due = this.since + this.fields.stepSeconds * 1000;
    this.resumed = 0;
    this.readers.clear();
    this.measure();
    this.schedule();
    this.emit('change');
  }

  /** Counts the steps or scenes of what is shown, and takes the time of the scene. */
  private measure(): boolean {
    const { show, mode } = this.fields;
    if (!show) return true;
    const item = this.shelf.find(show.kind, show.id);
    if (!item) return false;
    if (mode === 'steps') {
      const stepCount = this.stepsOf(item as DocTypes['build']);
      this.fields = { ...this.fields, stepCount, step: Math.max(0, Math.min(this.fields.step, stepCount - 1)) };
    } else if (mode === 'story') {
      const { scenes } = item as DocTypes['story'];
      const scene = Math.max(0, Math.min(this.fields.scene, scenes.length - 1));
      this.fields = { ...this.fields, sceneCount: scenes.length, scene };
      this.sceneMs = scenes.length ? sceneSeconds(scenes[scene]) * 1000 : 0;
    }
    return true;
  }

  /** Counting the steps of a large build takes a while, and each step asks for it. */
  private stepsOf(build: DocTypes['build']): number {
    if (this.counted?.build !== build) this.counted = { build, steps: countSteps(build, this.shelf.lib) };
    return this.counted.steps;
  }
  private counted: { build: DocTypes['build']; steps: number } | null = null;

  private schedule(): void {
    clearTimeout(this.timer);
    const { mode, playing, holding } = this.fields;
    if (!this.running || !playing) return;
    const left = mode === 'story' && !holding ? Math.max(this.sceneMs - this.now(), this.resumed - Date.now()) : this.due - Date.now();
    this.timer = setTimeout(() => this.timeUp(), Math.max(0, left));
    this.timer.unref();
  }

  private timeUp(): void {
    if (this.fields.mode === 'story' && !this.fields.holding && this.readers.size) {
      this.due = Date.now() + MAX_HOLD_MS;
      this.set({ holding: true });
    } else {
      this.advance();
    }
  }

  /** Goes on to the next step or scene by itself, or stops after the last one. */
  private advance(): void {
    const { mode, step, stepCount, scene, sceneCount, loop } = this.fields;
    const [index, count] = mode === 'story' ? [scene, sceneCount] : [step, stepCount];
    if (index + 1 < count || loop) this.goTo(index + 1 < count ? index + 1 : 0);
    else this.set({ playing: false, auto: false, holding: false });
  }

  private goTo(index: number): void {
    this.begin(this.fields.mode === 'story' ? { scene: index } : { step: index });
  }

  /** The library has changed, or only the working copy of this kind. */
  refresh(kind?: DocKind): void {
    this.counted = null;
    const before = { ...this.fields, sceneMs: this.sceneMs };
    if (!before.show || (kind && (before.show.kind !== kind || before.show.id !== null))) return;
    if (!this.measure()) return this.clear();
    const { mode, sceneCount, stepCount } = this.fields;
    if ((mode === 'story' && !sceneCount) || (mode === 'steps' && !stepCount)) return this.clear();
    if (before.scene !== this.fields.scene || before.step !== this.fields.step) return this.begin({});
    if (before.sceneCount !== sceneCount || before.stepCount !== stepCount || before.sceneMs !== this.sceneMs) this.set({});
  }

  /** Shows nothing any more. */
  private clear(): void {
    this.begin({ show: null, mode: 'view', step: 0, stepCount: 0, scene: 0, sceneCount: 0, playing: false, auto: false });
  }

  // --- Commands --------------------------------------------------------------------------------

  play({ kind, id = null, mode, step, scene }: Omit<CommandArgs['play'], 'id'> & { id?: string | null }): void {
    const item = this.shelf.find(kind, id);
    if (!item) throw new RequestError(`There is no ${kind} "${id}"`);
    if (kind !== 'build' && (mode !== undefined || step !== undefined)) throw new RequestError(`mode and step are only for builds, not for a ${kind}`);
    if (kind !== 'story' && scene !== undefined) throw new RequestError('scene is only for stories');
    if (mode === 'view' && step !== undefined) throw new RequestError('step needs mode "steps"');

    const show = { kind, id };
    const none = { step: 0, stepCount: 0, scene: 0, sceneCount: 0, playing: false, auto: false };
    if (kind === 'story') {
      const { length } = (item as DocTypes['story']).scenes;
      if (!length) throw new RequestError('The story has no scenes yet');
      this.begin({ ...none, show, mode: 'story', scene: within(scene ?? 0, length, 'scene'), playing: true });
    } else if (mode === 'steps' || step !== undefined) {
      const length = this.stepsOf(item as DocTypes['build']);
      if (!length) throw new RequestError('The build has no pieces yet');
      this.begin({ ...none, show, mode: 'steps', step: within(step ?? 0, length, 'step') });
    } else {
      this.begin({ ...none, show, mode: 'view' });
    }
  }

  control({ action, to }: CommandArgs['control_player']): void {
    const { show, mode, step, stepCount, scene, sceneCount, playing } = this.fields;
    if ((action === 'goto') !== (to !== undefined)) {
      throw new RequestError(to === undefined ? 'goto needs "to": the step or scene, from 0' : '"to" is only for goto');
    }
    if (!show) throw new RequestError('The player shows nothing. Use play first');
    if (action === 'stop') return this.clear();
    if (mode === 'view') {
      throw new RequestError(
        show.kind === 'build'
          ? 'The player shows the whole build. Use play with mode "steps" to go through its steps'
          : 'The player shows a brick, which has no steps',
      );
    }
    const isStory = mode === 'story';
    const [noun, index, count] = isStory ? ['scene', scene, sceneCount] : ['step', step, stepCount];
    const run = (on: boolean) => ({ playing: on, auto: on && !isStory });
    switch (action) {
      case 'play': {
        if (playing) return;
        const over = index === count - 1 && (!isStory || this.now() >= this.sceneMs);
        if (over && count > 1) return this.begin({ ...run(true), ...(isStory ? { scene: 0 } : { step: 0 }) });
        if (over && isStory) return this.begin(run(true));
        this.due = Date.now() + this.fields.stepSeconds * 1000;
        this.resumed = Date.now() + RESUME_WAIT_MS;
        return this.set(run(true));
      }
      case 'pause':
        // Whoever was reading aloud stops, and begins again when the story goes on.
        this.readers.clear();
        return this.set({ ...run(false), holding: false });
      case 'restart':
        return this.begin({ ...(isStory ? { scene: 0, playing: true } : { step: 0 }) });
      case 'next':
        if (index + 1 >= count) throw new RequestError(`This is the last ${noun}`);
        return this.goTo(index + 1);
      case 'back':
        if (index === 0) throw new RequestError(`This is the first ${noun}`);
        return this.goTo(index - 1);
      case 'goto':
        return this.goTo(within(to!, count, noun));
    }
  }

  setOptions({ lights, loop, stepSeconds }: CommandArgs['set_options']): void {
    if (lights !== undefined && !(lights >= 0 && lights <= 1)) throw new RequestError('lights must be from 0 to 1');
    const { minStepSeconds: min, maxStepSeconds: max } = LIMITS;
    if (stepSeconds !== undefined && !(stepSeconds >= min && stepSeconds <= max)) {
      throw new RequestError(`stepSeconds must be from ${min} to ${max}`);
    }
    const change: Partial<Fields> = {};
    if (lights !== undefined) change.lights = lights;
    if (loop !== undefined) change.loop = loop;
    if (stepSeconds !== undefined && stepSeconds !== this.fields.stepSeconds) {
      change.stepSeconds = stepSeconds;
      if (this.fields.mode === 'steps') this.due = Date.now() + stepSeconds * 1000;
    }
    if (Object.keys(change).length) this.set(change);
  }

  // --- Sensors ---------------------------------------------------------------------------------

  /** A page has begun or finished reading a scene aloud. Reports about other scenes are ignored. */
  narrate(page: unknown, key: string, speaking: boolean): void {
    if (key !== narrationKey(this.fields)) return;
    if (!speaking) this.silence(page);
    else if (this.fields.mode === 'story' && this.fields.playing) this.readers.add(page);
  }

  /** A page is done with reading, or gone. */
  silence(page: unknown): void {
    if (this.readers.delete(page) && !this.readers.size && this.fields.holding) this.advance();
  }
}

function within(index: number, count: number, noun: string): number {
  if (!Number.isInteger(index) || index < 0 || index >= count) throw new RequestError(`There is no ${noun} ${index}: use 0 to ${count - 1}`);
  return index;
}
