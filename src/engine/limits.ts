import type { BackdropId, BasicFamily, BrickOp, BuildOp, Effect, PartKind, StoryOp, Vec3 } from './types.js';

/** Upper bounds on what people and Claude can make. The engine's validators and the server enforce them. */
export const LIMITS = {
  /** Cells, cells, layers. */
  brickSize: [8, 8, 24] as Readonly<Vec3>,
  partsPerBrick: 32,

  piecesPerBuild: 2000,
  /** Bricks in a build after all child builds are resolved. */
  resolvedPieces: 10_000_000,
  /** Builds on the longest chain, the outermost included. */
  nestingDepth: 6,
  /** Cells, cells, layers. */
  buildExtent: [128, 128, 256] as Readonly<Vec3>,
  /** Largest x, y or z, positive or negative, of a piece in a working copy or an actor in a story. */
  coordinate: 1000,

  scenesPerStory: 40,
  actorsPerScene: 64,
  actionsPerScene: 400,
  resolvedPiecesPerScene: 10_000_000,
  /** Longest `duration`, `at` and `dur`, in seconds. */
  sceneSeconds: 120,
  actorScale: 20,

  opsPerCall: 500,
  historyEntries: 100,
  mcpBodyBytes: 2 * 1024 * 1024,
  wsMessageBytes: 2 * 1024 * 1024,
  pngBytes: 3 * 1024 * 1024,

  nameLength: 60,
  idLength: 64,
  /** Descriptions, step notes, captions and what actors say. */
  textLength: 300,

  minStepSeconds: 2,
  maxStepSeconds: 30,
} as const;

/** The keys of an object that must list every member of a union, so that no list can miss one. */
const all = <T extends string>(members: Record<T, true>) => Object.keys(members) as unknown as readonly T[];

export const PART_KINDS = all<PartKind>({
  box: true, slope: true, wedge: true, cylinder: true, cone: true, dome: true, ring: true, arch: true,
});
/** The classic ones come last. */
export const BASIC_FAMILIES = all<BasicFamily>({ brick: true, plate: true, tile: true, 'round-brick': true, block: true, round: true });
export const EFFECTS = all<Effect>({ steady: true, pulse: true, blink: true, flicker: true, rainbow: true });
export const BACKDROPS = all<BackdropId>({
  night: true, space: true, day: true, sunset: true, underwater: true, cave: true, snow: true, meadow: true,
});
export const BRICK_OPS = all<BrickOp['op']>({ add_part: true, set_part: true, remove_part: true, copy_part: true, set: true });
export const BUILD_OPS = all<BuildOp['op']>({
  add: true, layer: true, fill: true, move: true, turn: true, mirror: true, repeat: true, paint: true, replace: true,
  remove: true, ungroup: true, steps: true, step: true, set: true,
});
export const STORY_OPS = all<StoryOp['op']>({
  add_scene: true, set_scene: true, remove_scene: true, move_scene: true, add_actor: true, set_actor: true,
  remove_actor: true, add_action: true, set_action: true, remove_action: true, set: true,
});
