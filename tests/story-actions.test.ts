import { describe, expect, it } from 'vitest';
import { BUILTIN, newScene, reading, type Scene } from '../src/engine/index.js';
import { goTo, newAction } from '../src/web/tabs/story-actions.js';

const scene = (more: Partial<Scene> = {}): Scene => ({ ...newScene(), actors: [{ id: 'a', brick: 'block-1x1', at: [0, 0, 0] }], ...more });

describe('a new "Say"', () => {
  const caption = 'Once upon a time there was a brick that could not sleep.';
  const say = (at: number, text: string) => ({ actor: 'a', do: 'say' as const, at, text });
  const startOf = (now: Scene, time: number) => newAction('say', now, 'a', time, BUILTIN).at;

  it('begins when the caption has been read', () => {
    expect(startOf(scene({ caption }), 0)).toBeGreaterThanOrEqual(reading(caption));
    expect(startOf(scene({ caption }), 0)).toBeLessThan(reading(caption) + 0.11);
    expect(startOf(scene({ caption }), 20)).toBe(20);
    expect(startOf(scene(), 0)).toBe(0);
  });

  it('begins when the one before is over', () => {
    const first = say(7, 'Hello, is anybody there who can sing?');
    const end = 7 + reading(first.text);
    expect(startOf(scene({ caption, actions: [first] }), 0)).toBeLessThan(end);
    expect(startOf(scene({ caption, actions: [first] }), 8)).toBeGreaterThanOrEqual(end);
    // One after the other, whatever their order in the list.
    const second = say(end, 'Yes!');
    expect(startOf(scene({ caption, actions: [second, first] }), 8)).toBeGreaterThanOrEqual(end + reading(second.text));
    expect(startOf(scene({ caption, actions: [first] }), 30)).toBe(30);
  });

  it('leaves all other actions at the chosen time', () => {
    expect(newAction('hop', scene({ caption }), 'a', 1, BUILTIN).at).toBe(1);
  });
});

describe('another backdrop', () => {
  it('brings its own light', () => {
    const meadow = scene({ backdrop: 'meadow', lights: 0.8 });
    expect(goTo(meadow, 'night')).toEqual({ backdrop: 'night', lights: 0.3 });
    expect(goTo(meadow, 'space')).toEqual({ backdrop: 'space', lights: 0.3 });
    expect(goTo(meadow, 'cave')).toEqual({ backdrop: 'cave', lights: 0.15 });
    expect(goTo(meadow, 'underwater')).toEqual({ backdrop: 'underwater', lights: 0.5 });
    expect(goTo(scene({ backdrop: 'cave', lights: 0.15 }), 'snow')).toEqual({ backdrop: 'snow', lights: 0.8 });
  });

  it('leaves a light that somebody has set', () => {
    expect(goTo(scene({ backdrop: 'meadow', lights: 0.7 }), 'night')).toEqual({ backdrop: 'night' });
  });
});
