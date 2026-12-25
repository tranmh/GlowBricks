// The data model. These types are pinned: server, page, presets and saved files all rely on them.

export type Vec3 = [number, number, number];
/** Quarter turns counter-clockwise, seen from above. */
export type Turn = 0 | 1 | 2 | 3;
/**
 * An LDraw colour code (see ldraw/colors.ts), or a direct colour 0x2000000 + 0xrrggbb. All new data has these numbers. A
 * string is either '#rrggbb' in a file from before there were codes, which means the direct colour, or input: ops accept
 * names and hex as well and turn them into codes. See color.ts.
 */
export type Color = number | string;
export type Effect = 'steady' | 'pulse' | 'blink' | 'flicker' | 'rainbow';
export type PartKind = 'box' | 'slope' | 'wedge' | 'cylinder' | 'cone' | 'dome' | 'ring' | 'arch';

// ---------------------------------------------------------------------------------------------
// Bricks
// ---------------------------------------------------------------------------------------------

export interface Part {
  id: string;
  kind: PartKind;
  /** Lowest corner, in half-cell steps: 2 per cell in x and y, 1 per layer in z. */
  pos: Vec3;
  /** In the same steps. The box as placed, i.e. after `turn`. */
  size: Vec3;
  turn?: Turn;
  tip?: 'up' | 'down' | 'side';
  /** A slot of the piece, or a fixed colour. */
  color: 'main' | 'accent' | Color;
  /** 0-1, default 0. */
  glow?: number;
  /** Default true. */
  studs?: boolean;
}

export interface BrickDef {
  id: string;
  name: string;
  description?: string;
  /** Cells, cells, layers. The parts must lie inside. */
  size: Vec3;
  /** Defaults for the two colour slots. */
  color: Color;
  accent: Color;
  parts: Part[];
  /** Id of the mirror-image brick, if the shape is chiral. */
  mirror?: string;
  /** Only there for old models: it has the height of no real brick. Boxes of bricks do not offer it. */
  classic?: boolean;
}

// ---------------------------------------------------------------------------------------------
// Builds
// ---------------------------------------------------------------------------------------------

/** One brick or one other build in a build: exactly one of `brick` and `build` is set. */
export interface Piece {
  id: string;
  brick?: string;
  build?: string;
  /** Lowest corner of the space taken AFTER turning: whole cells in x and y, whole layers in z. */
  pos: Vec3;
  rot?: Turn;
  /** Brick pieces only. */
  color?: Color;
  accent?: Color;
  glow?: number;
  glowColor?: Color;
  effect?: Effect;
}

export interface Step {
  title?: string;
  note?: string;
  /** Piece ids. */
  pieces: string[];
}

export interface BuildDef {
  id: string;
  name: string;
  description?: string;
  pieces: Piece[];
  steps?: Step[];
}

// ---------------------------------------------------------------------------------------------
// Stories
// ---------------------------------------------------------------------------------------------

export type BackdropId = 'night' | 'space' | 'day' | 'sunset' | 'underwater' | 'cave' | 'snow' | 'meadow';

export interface Actor {
  id: string;
  build?: string;
  brick?: string;
  at: Vec3;
  /** Degrees, counter-clockwise from above. */
  turn?: number;
  scale?: number;
  hidden?: boolean;
  /** Only for a brick, like those of a piece. Without them it has its own. */
  color?: Color;
  accent?: Color;
  glow?: number;
  effect?: Effect;
}

/** Times are in seconds from the start of the scene. */
export type Action = { actor: string; at: number; dur?: number } & (
  | { do: 'move'; to: Vec3; arc?: number }
  | { do: 'turn'; by: number }
  | { do: 'hop'; height?: number; times?: number }
  | { do: 'wobble' }
  | { do: 'spin'; turns?: number }
  | { do: 'scale'; to: number }
  | { do: 'show' }
  | { do: 'hide' }
  | { do: 'glow'; to: number; effect?: Effect }
  /** The actor's pieces fly in, in step order. */
  | { do: 'build' }
  | { do: 'say'; text: string }
);

export interface Camera {
  target: Vec3;
  yaw: number;
  pitch: number;
  distance: number;
  /** Where the camera is at the end of the scene. */
  to?: Partial<Omit<Camera, 'to' | 'follow'>>;
  /** Id of an actor. */
  follow?: string;
}

export interface Scene {
  title?: string;
  backdrop: BackdropId;
  /** Room light, 0-1. */
  lights: number;
  caption: string;
  /** Seconds; the scene lasts longer if its actions or its text need it. */
  duration?: number;
  camera: Camera;
  actors: Actor[];
  actions: Action[];
}

export interface StoryDef {
  id: string;
  name: string;
  description?: string;
  scenes: Scene[];
}

// ---------------------------------------------------------------------------------------------
// Ops: the changes that edit_brick, edit_build and edit_story accept
// ---------------------------------------------------------------------------------------------

/** Pieces of a build: all, by id, or all that touch a box of cells (both corners included). */
export type Sel = 'all' | string[] | { box: { from: Vec3; to: Vec3 } };
export type Look = { color?: Color; accent?: Color; glow?: number; glowColor?: Color | null; effect?: Effect };

/** Families of straight and round bricks that a drawing can be made of. 'block' and 'round' are classic. */
export type BasicFamily = 'brick' | 'plate' | 'tile' | 'round-brick' | 'block' | 'round';

export type BuildOp =
  | ({
      op: 'add';
      brick?: string;
      build?: string;
      /** [x, y] drops the piece from above; three numbers are the exact position. */
      at: [number, number] | Vec3;
      /** Id of a piece: `at` is then relative to its lowest corner, and z is its top. */
      on?: string;
      rot?: Turn;
      id?: string;
      step?: number;
    } & Look)
  | {
      op: 'layer';
      z: number;
      at?: [number, number];
      /** rows[0] is the back row; '.' and space are empty. */
      rows: string[];
      legend: Record<string, ({ family: BasicFamily } | { brick: string }) & Look>;
    }
  | ({ op: 'fill'; brick: string; from: Vec3; to: Vec3; rot?: Turn } & Look)
  | { op: 'move'; pieces: Sel; by: Vec3 }
  | { op: 'turn'; pieces: Sel; quarter: 1 | 2 | 3 }
  /** The plane is x = at or y = at: n lies between cells, n + 0.5 goes through a column. `copy` defaults to true. */
  | { op: 'mirror'; pieces: Sel; axis: 'x' | 'y'; at: number; copy?: boolean }
  | { op: 'repeat'; pieces: Sel; count: number; by: Vec3 }
  | ({ op: 'paint'; pieces: Sel } & Look)
  | { op: 'replace'; pieces: Sel; brick: string }
  | { op: 'remove'; pieces: Sel }
  | { op: 'ungroup'; pieces: Sel }
  | { op: 'steps'; steps: Step[] | 'auto' }
  | { op: 'step'; pieces: Sel; step: number }
  /** In all three kinds: the name is trimmed, an empty description removes it, and the id stays. */
  | { op: 'set'; name?: string; description?: string };

export type BrickOp =
  | { op: 'add_part'; part: Omit<Part, 'id'> & { id?: string } }
  | { op: 'set_part'; id: string; set: Partial<Part> }
  | { op: 'remove_part'; id: string }
  | { op: 'copy_part'; id: string; by: Vec3 }
  | { op: 'set'; name?: string; description?: string; size?: Vec3; color?: Color; accent?: Color };

export type StoryOp =
  /** `continue` starts the scene with every actor at its end state from the previous one. */
  | { op: 'add_scene'; at?: number; scene?: Partial<Scene>; continue?: boolean }
  | { op: 'set_scene'; scene: number; set: Partial<Scene> }
  | { op: 'remove_scene'; scene: number }
  | { op: 'move_scene'; from: number; to: number }
  | { op: 'add_actor'; scene: number; actor: Actor }
  | { op: 'set_actor'; scene: number; id: string; set: Partial<Actor> }
  | { op: 'remove_actor'; scene: number; id: string }
  | { op: 'add_action'; scene: number; action: Action }
  | { op: 'set_action'; scene: number; index: number; action: Action }
  | { op: 'remove_action'; scene: number; index: number }
  | { op: 'set'; name?: string; description?: string };
