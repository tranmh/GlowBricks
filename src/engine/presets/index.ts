import { moveToOrigin, type Catalog } from '../resolve.js';
import type { BrickDef, BuildDef } from '../types.js';
import { BASIC_BRICKS } from './basics.js';
import { SPECIAL_BRICKS } from './bricks.js';
import { BUILD_PRESETS } from './builds/index.js';
import { PRESET_STORIES } from './stories.js';

export * from './basics.js';
export * from './bricks.js';
export * from './builds/index.js';
export * from './ldraw-files.js';
export * from './stories.js';

/** All built-in bricks in palette order. */
export const BUILTIN_BRICKS: readonly BrickDef[] = [...BASIC_BRICKS, ...SPECIAL_BRICKS];

const bricks = new Map(BUILTIN_BRICKS.map((b) => [b.id, b]));
const presets = new Map(BUILD_PRESETS.map((p) => [p.id, p]));
const made = new Map<string, BuildDef>();

function builtinBuild(id: string): BuildDef | undefined {
  const preset = presets.get(id);
  if (!preset) return undefined;
  let build = made.get(id);
  if (!build) made.set(id, (build = moveToOrigin(preset.make(BUILTIN), BUILTIN)));
  return build;
}

/** Everything that ships with GlowBricks. */
export const BUILTIN: Catalog = {
  brick: (id) => bricks.get(id),
  build: builtinBuild,
  builds: () => BUILD_PRESETS.map((p) => builtinBuild(p.id)!),
  stories: () => PRESET_STORIES,
};

/** Whether an id belongs to a built-in item. Does not make any build. */
export function isBuiltin(kind: 'brick' | 'build' | 'story', id: string): boolean {
  if (kind === 'story') return PRESET_STORIES.some((s) => s.id === id);
  return (kind === 'brick' ? bricks : presets).has(id);
}
