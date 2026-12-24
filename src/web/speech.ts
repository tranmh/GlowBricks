/**
 * Reading aloud, with the voice of the browser.
 *
 * `Reader` decides what is read when, and tells the server, so that a scene waits for slow voices:
 *   - it says `speaking: true` when it begins with a scene, and `false` when there is nothing left to read in it;
 *   - each text is given up after 1.5 times its reading time, because some voices never say that they are done;
 *   - a pause or another scene silences it at once. When the scene goes on, it begins again with the text that was
 *     interrupted, and says `true` again.
 * It knows nothing about browsers, so that it can be tested with a fake voice.
 */
import { narrationKey, reading, type PlayerState, type Scene } from '../engine/index.js';

export interface Voice {
  /** Calls `done` once when it is over, however it ends, unless it was cancelled. */
  speak(text: string, done: () => void): void;
  cancel(): void;
}

/** How long a text may take, as a multiple of reading(). */
const PATIENCE = 1.5;

interface Line {
  text: string;
  /** Seconds in the scene before which it is not read. */
  at: number;
}

/** What is read in a scene: the caption, then what the actors say. */
export function linesOf({ caption, actions }: Pick<Scene, 'caption' | 'actions'>): Line[] {
  const says = actions.flatMap((a) => (a.do === 'say' ? [{ text: a.text.trim(), at: a.at }] : [])).sort((a, b) => a.at - b.at);
  return [{ text: caption.trim(), at: 0 }, ...says].filter((l) => l.text);
}

export class Reader {
  private enabled = false;
  private player: PlayerState | null = null;
  private scene: Scene | null = null;
  /** The scene that `queue` is for. */
  private key = '';
  /** What is still to be read, the current line first. */
  private queue: Line[] = [];
  private running = false;
  /** What the server has been told last. */
  private said = false;
  /** Rises when what is being said does not count any more. */
  private turn = 0;
  private timer: ReturnType<typeof setTimeout> | undefined;

  constructor(
    private readonly voice: Voice,
    private readonly narrate: (key: string, speaking: boolean) => void,
    /** Seconds in the scene now. */
    private readonly position: () => number,
  ) {}

  get on(): boolean {
    return this.enabled;
  }

  set on(on: boolean) {
    if (on === this.enabled) return;
    this.enabled = on;
    if (on) this.key = '';
    this.follow();
  }

  /** What the player shows now, or null if it is not to be seen on this page. Call it on every change. */
  update(player: PlayerState | null, scene: Scene | null): void {
    this.player = player;
    this.scene = scene;
    this.follow();
  }

  /** The server has forgotten who was reading. */
  reconnected(): void {
    if (this.running && this.queue.length) this.narrate(this.key, true);
  }

  private follow(): void {
    const { player, scene } = this;
    const story = this.enabled && player?.mode === 'story' && scene ? player : null;
    const key = story ? narrationKey(story) : '';
    const wanted = story !== null && story.playing;
    if (wanted && this.running && key === this.key) return;
    this.silence();
    if (!story || !scene) return;
    if (key !== this.key) {
      this.key = key;
      const now = this.position();
      // For someone who switches it on in the middle, what has been said is over.
      this.queue = linesOf(scene).filter((l, i) => i === 0 || l.at + reading(l.text) > now);
    }
    if (!wanted) return;
    this.running = true;
    if (!this.queue.length) return;
    this.tell(true);
    this.next();
  }

  private silence(): void {
    this.turn++;
    clearTimeout(this.timer);
    if (!this.running) return;
    this.running = false;
    this.voice.cancel();
    this.tell(false);
  }

  private tell(speaking: boolean): void {
    if (this.said === speaking) return;
    this.said = speaking;
    this.narrate(this.key, speaking);
  }

  private next(): void {
    const [line] = this.queue;
    if (!line) return this.tell(false);
    const wait = line.at - this.position();
    if (wait > 0) {
      this.timer = setTimeout(() => this.next(), Math.max(10, wait * 1000));
      return;
    }
    const turn = ++this.turn;
    const done = () => {
      if (turn !== this.turn) return;
      this.turn++;
      clearTimeout(this.timer);
      this.queue.shift();
      this.next();
    };
    this.timer = setTimeout(() => {
      this.voice.cancel();
      done();
    }, reading(line.text) * PATIENCE * 1000);
    this.voice.speak(line.text, done);
  }
}

// ---------------------------------------------------------------------------------------------
// The browser
// ---------------------------------------------------------------------------------------------

/** Voices may come a moment after the page. */
const VOICES_MS = 1500;

export class BrowserVoice implements Voice {
  private readonly synth: SpeechSynthesis | undefined = globalThis.speechSynthesis;
  /** Kept, because Chromium forgets to say `end` when nobody holds the utterance. */
  private current: SpeechSynthesisUtterance | null = null;

  /** `onFail`: the browser refused to speak. */
  constructor(
    private readonly language: string,
    private readonly onFail: () => void = () => {},
  ) {
    // Some browsers only begin to load them when they are asked.
    this.voices();
  }

  private voices(): SpeechSynthesisVoice[] {
    return this.synth?.getVoices() ?? [];
  }

  /** Whether it can speak right now. */
  get ready(): boolean {
    return this.voices().length > 0;
  }

  /** Resolves to false if this browser has no voice. */
  async load(): Promise<boolean> {
    const { synth } = this;
    if (!synth || this.ready) return this.ready;
    await new Promise<void>((resolve) => {
      synth.addEventListener?.('voiceschanged', () => resolve(), { once: true });
      setTimeout(resolve, VOICES_MS);
    });
    return this.ready;
  }

  /** Call it in a click: browsers let a page speak only after one. */
  unlock(): void {
    if (!this.synth || typeof SpeechSynthesisUtterance === 'undefined') return;
    const silent = new SpeechSynthesisUtterance(' ');
    silent.volume = 0;
    this.synth.speak(silent);
  }

  speak(text: string, done: () => void): void {
    const { synth } = this;
    if (!synth || typeof SpeechSynthesisUtterance === 'undefined') return void setTimeout(done, 0);
    const words = new SpeechSynthesisUtterance(text);
    const base = this.language.split('-')[0].toLowerCase();
    words.lang = this.language;
    words.rate = 0.9;
    words.voice = this.voices().find((v) => v.lang.toLowerCase().split(/[-_]/)[0] === base) ?? null;
    words.onend = done;
    words.onerror = ({ error }) => {
      // These two are our own cancel().
      if (error !== 'interrupted' && error !== 'canceled') this.onFail();
      done();
    };
    this.current = words;
    synth.speak(words);
  }

  cancel(): void {
    if (this.current) {
      this.current.onend = this.current.onerror = null;
      this.current = null;
    }
    this.synth?.cancel();
  }
}
