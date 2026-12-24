import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { reading, type PlayerState, type Scene } from '../src/engine/index.js';
import { linesOf, Reader, type Voice } from '../src/web/speech.js';

const scene = (more: Partial<Scene> = {}): Scene => ({
  backdrop: 'day', lights: 1, caption: 'Once upon a time', camera: { target: [0, 0, 0], yaw: 0, pitch: 0, distance: 10 },
  actors: [{ id: 'a', brick: 'x', at: [0, 0, 0] }],
  actions: [{ actor: 'a', at: 6, do: 'say', text: 'second' }, { actor: 'a', at: 5, do: 'say', text: 'first' }, { actor: 'a', at: 0, do: 'hop' }],
  ...more,
});

class FakeVoice implements Voice {
  spoken: string[] = [];
  cancelled = 0;
  /** Ends what is being said. */
  done: (() => void) | null = null;
  speak(text: string, done: () => void) {
    this.spoken.push(text);
    this.done = done;
  }
  cancel() {
    this.cancelled++;
  }
}

describe('reading aloud', () => {
  let voice: FakeVoice;
  let sent: [string, boolean][];
  let reader: Reader;
  let start: number;
  let state: PlayerState;
  const follow = (change: Partial<PlayerState>, shown: Scene | null = current) => {
    state = { ...state, ...change };
    current = shown;
    reader.update(state, shown);
  };
  let current: Scene | null;
  const end = () => voice.done!();

  beforeEach(() => {
    vi.useFakeTimers();
    voice = new FakeVoice();
    sent = [];
    start = Date.now();
    reader = new Reader(voice, (key, speaking) => sent.push([key, speaking]), () => (Date.now() - start) / 1000);
    state = {
      revision: 7, show: { kind: 'story', id: 's' }, mode: 'story', step: 0, stepCount: 0, auto: false, stepSeconds: 6,
      scene: 2, sceneCount: 4, playing: true, holding: false, loop: false, positionMs: 0, lights: 0.8,
    };
    current = scene();
  });
  afterEach(() => vi.useRealTimers());

  it('takes the caption first and then what is said, in the order of time', () => {
    expect(linesOf(scene()).map((l) => l.text)).toEqual(['Once upon a time', 'first', 'second']);
    expect(linesOf(scene({ caption: '  ' })).map((l) => l.text)).toEqual(['first', 'second']);
  });

  it('is silent until it is switched on', () => {
    follow({});
    expect([voice.spoken, sent]).toEqual([[], []]);
    reader.on = true;
    expect([voice.spoken, sent]).toEqual([['Once upon a time'], [['7:2', true]]]);
  });

  it('waits for each line, and says that it is done after the last one only', () => {
    reader.on = true;
    follow({});
    vi.advanceTimersByTime(1000);
    end();
    vi.advanceTimersByTime(3900);
    expect(voice.spoken).toHaveLength(1);
    vi.advanceTimersByTime(200);
    expect(voice.spoken).toEqual(['Once upon a time', 'first']);
    // The next one was due while this was read, and follows at once.
    vi.advanceTimersByTime(1500);
    expect(voice.spoken).toHaveLength(2);
    end();
    expect(voice.spoken).toEqual(['Once upon a time', 'first', 'second']);
    expect(sent).toEqual([['7:2', true]]);
    end();
    expect(sent).toEqual([['7:2', true], ['7:2', false]]);
  });

  it('does not begin again when options change or the scene waits for it', () => {
    reader.on = true;
    follow({});
    follow({ lights: 0.1 });
    follow({ holding: true });
    expect([voice.spoken.length, voice.cancelled, sent.length]).toEqual([1, 0, 1]);
  });

  it('gives up a voice that never says that it is done after 1.5 times the reading time', () => {
    reader.on = true;
    follow({}, scene({ actions: [] }));
    vi.advanceTimersByTime(reading('Once upon a time') * 1500 - 10);
    expect(sent).toHaveLength(1);
    vi.advanceTimersByTime(20);
    expect(voice.cancelled).toBe(1);
    expect(sent).toEqual([['7:2', true], ['7:2', false]]);
    // Should it say so after all, nothing happens any more.
    end();
    expect(sent).toHaveLength(2);
  });

  it('stops for a pause, and then reads the interrupted line again and reports it', () => {
    reader.on = true;
    follow({});
    end();
    vi.advanceTimersByTime(5100);
    expect(voice.spoken).toEqual(['Once upon a time', 'first']);
    const stale = voice.done!;
    follow({ playing: false });
    expect(voice.cancelled).toBe(1);
    stale();
    vi.advanceTimersByTime(60_000);
    expect(voice.spoken).toHaveLength(2);
    sent.length = 0;
    follow({ playing: true });
    expect(voice.spoken).toEqual(['Once upon a time', 'first', 'first']);
    expect(sent).toEqual([['7:2', true]]);
  });

  it('says nothing after a pause when all has been read', () => {
    reader.on = true;
    follow({}, scene({ actions: [] }));
    end();
    follow({ playing: false });
    sent.length = 0;
    follow({ playing: true });
    expect([voice.spoken.length, sent]).toEqual([1, []]);
  });

  it('changes to the next scene at once', () => {
    reader.on = true;
    follow({});
    const stale = voice.done!;
    start = Date.now();
    follow({ revision: 8, scene: 3 }, scene({ caption: 'Next', actions: [] }));
    expect(voice.cancelled).toBe(1);
    expect(voice.spoken).toEqual(['Once upon a time', 'Next']);
    expect(sent).toEqual([['7:2', true], ['7:2', false], ['8:3', true]]);
    stale();
    expect(sent).toHaveLength(3);
  });

  it('reads a scene again that begins again', () => {
    reader.on = true;
    follow({}, scene({ actions: [] }));
    end();
    follow({ revision: 8 });
    expect(voice.spoken).toHaveLength(2);
    expect(sent.at(-1)).toEqual(['8:2', true]);
  });

  it('leaves out what is over when it is switched on in the middle', () => {
    follow({});
    vi.advanceTimersByTime(7500);
    reader.on = true;
    end();
    expect(voice.spoken).toEqual(['Once upon a time', 'second']);
  });

  it('stops when it is switched off or the player is left, and reports again after a lost connection', () => {
    reader.on = true;
    follow({});
    reader.reconnected();
    expect(sent).toEqual([['7:2', true], ['7:2', true]]);
    reader.on = false;
    expect(sent.at(-1)).toEqual(['7:2', false]);
    reader.on = true;
    reader.update(null, null);
    expect(voice.cancelled).toBe(2);
    expect(sent.at(-1)).toEqual(['7:2', false]);
  });

  it('has nothing to do in a scene without words', () => {
    reader.on = true;
    follow({}, scene({ caption: '', actions: [] }));
    expect([voice.spoken, sent]).toEqual([[], []]);
  });
});
