/** What the panel with the colours sets. */
import type { Look } from '../../engine/index.js';

/** A colour 'own' is that of the brick. */
export type Paint = { [K in keyof Look]?: Look[K] | 'own' };

/** The look with these changes. What says nothing is left out: no glow and a steady light, but not 0, which is black, as a colour. */
export function withLook<T extends Look>(on: T, set: Paint): T {
  const out = { ...on };
  for (const [key, value] of Object.entries(set) as [keyof Look, never][]) {
    if (value === 'own' || value === null || (key === 'glow' && value === 0) || (key === 'effect' && value === 'steady')) delete out[key];
    else out[key] = value;
  }
  return out;
}
