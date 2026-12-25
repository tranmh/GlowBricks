import { BACKDROPS, EFFECTS, LIMITS, PART_KINDS } from './limits.js';
import { BASIC_BRICKS, SPECIAL_BRICKS } from './presets/index.js';
import { colorName, COMMON_CODES, DIRECT } from './color.js';
import type { BuildOp } from './types.js';

// What an MCP client needs to know. Clients may cut long instructions short, so that the most important
// things come first in INSTRUCTIONS, and the ops are described with the tools that take them.

/** A small house with a glowing chimney. The tests build it. */
export const EXAMPLE_OPS: readonly BuildOp[] = [
  { op: 'layer', z: 0, rows: ['GGGGGG', 'GGGGGG', 'GGGGGG', 'GGGGGG', 'GGGGGG', 'GGGGGG'], legend: { G: { family: 'plate', color: 2 } } },
  { op: 'layer', z: 1, at: [1, 1], rows: ['WWWW', 'W..W', 'W..W', 'W..W'], legend: { W: { family: 'brick', color: 15 } } },
  { op: 'layer', z: 4, at: [1, 1], rows: ['WWWW', 'W..W', 'W..W', 'WWWW'], legend: { W: { family: 'brick', color: 15 } } },
  { op: 'layer', z: 7, at: [1, 1], rows: ['RRRR', 'RRRR', 'RRRR', 'RRRR'], legend: { R: { family: 'plate', color: 4 } } },
  { op: 'add', brick: 'round-brick-1x1', at: [2, 3], color: 25, glow: 1, effect: 'flicker', id: 'chimney' },
  { op: 'add', brick: 'cone-brick-1x1', at: [0, 0], color: 27, id: 'tree' },
  { op: 'mirror', pieces: ['tree'], axis: 'x', at: 3 },
];

/** 'brick-2x4' is listed as 2x4 under brick. */
function basicTable(): string {
  const families = new Map<string, { height: Set<number>; sizes: string[] }>();
  for (const { id, size, classic } of BASIC_BRICKS) {
    if (classic) continue;
    const [, name, footprint] = /^(.*?)-(\d+x\d+.*)$/.exec(id)!;
    const family = families.get(name) ?? { height: new Set(), sizes: [] };
    families.set(name, family);
    family.height.add(size[2]);
    family.sizes.push(footprint);
  }
  return [...families]
    .map(([name, { height, sizes }]) => `  ${name.padEnd(16)} ${`${[...height].join('/')} high`.padEnd(9)} ${sizes.join(' ')}`)
    .join('\n');
}

const specialTable = (): string =>
  SPECIAL_BRICKS.filter((b) => !b.classic).map(({ id, size, description }) => `  ${id} ${size.join('x')}${description ? `: ${description}` : ''}`).join('\n');

/** The common colours for the instructions, some in each line. */
const commonColors = Array.from({ length: Math.ceil(COMMON_CODES.length / 7) }, (_, i) =>
  `  ${COMMON_CODES.slice(i * 7, i * 7 + 7).map((code) => `${code} ${colorName(code)}`).join(', ')}`).join('\n');

export const INSTRUCTIONS = `GlowBricks is a virtual box of glowing building bricks that the user, often a child, watches in a browser. Design
bricks, build models from bricks and from other builds, and tell stories with them. The page and these tools share
one working copy each of a brick, a build and a story, with one undo history: changes show at once.

ROUTINE FOR A BUILD
1. open_build without arguments for a new one (or with an id to go on with one). Look for reusable parts with list_builds.
2. edit_build: the silhouette first, layer by layer, with the op layer. Set view to true and look at the picture.
3. Then colours, one or two glow accents, eyes and other details with add, mirror and paint.
4. Correct what the warnings name (loose pieces, steps that nothing holds). Look again with get_snapshot.
5. Set the building steps with the op steps, save_build with a name, then play to show it.
Changes are applied all or none. Undo reverts the last one, whoever made it. Do not replace unsaved work without need.

SPACE
x runs right, y runs BACK (the front is y = 0), z runs up. The ground is z = 0. Positions are whole cells in x and y and
whole LAYERS in z. The proportions are those of real bricks: a layer is 0.4 of a cell high, a brick is 3 layers high and a
plate 1, so on a brick at z = 0 the next piece is at z = 3. 5 layers are as high as 2 cells are wide. pos is always the
lowest corner of the space that a piece takes after turning. rot counts quarter turns counter-clockwise from above.
"brick-2x4" is 2 wide (x) and 4 deep (y); with rot 1 it is 4 wide.
Pieces must not overlap. A piece holds if a stud under it fits a socket, or on the ground; side by side is no
connection. Tiles, cones, domes and the falling side of a slope have no studs, so nothing holds on them.
Round bricks of 4x4 and larger have no studs on their corner cells.

COLOURS
color and accent are LDraw colour codes or names. The common ones:
${commonColors}
Any other LDraw code or name works too, such as Dark_Nougat. Clear and shiny ones are drawn as plain ones; use glow for light.
A string of digits is a code; hex needs a "#". In ops, hex becomes the nearest common colour, unless the build or story has
that very colour already. In a whole document given to open_brick, open_build or open_story it is kept. Numbers from
${DIRECT} are such direct colours: 0x2000000 + 0xrrggbb. glowColor is light and takes any colour as it is, also hex and [r, g, b]; the short
names are bright there: "red" is #ff0000.

LDRAW FILES
import_ldraw makes a build of a model from another brick program (.ldr, .mpd) and reports what is left out: tell the user.
export_ldraw gives any build as such a file; glow and own bricks come back when it is imported again.

EXAMPLE (a small house; send it as the ops of edit_build after open_build)
${JSON.stringify(EXAMPLE_OPS)}

BRICKS (width x depth; list_bricks has all, also those that the user made)
${basicTable()}
A slope is high at the back and falls to the front; slope-brick-down is wide at the top. One looks through an arch along y.
A wedge has its right angle at the front left; the left and right ones are mirror images.
Bricks named block-, slope-, slope-down-, round-, cone-, dome- or arch- plus a size, and wheel, exist only for old models.
${specialTable()}`;

export const BUILD_OPS_DOC = `Ops, applied in order. Pieces are chosen by "all", a list of ids, or {box: {from: [x,y,z], to: [x,y,z]}} (both corners
included; all pieces that touch it).
Look (optional in add, legends, fill, paint): color, accent (LDraw code or name; hex becomes a common one),
glow 0-1, glowColor (any colour, also hex; null = own colour), effect (${EFFECTS.join(', ')}). A build inside a build keeps its colours.
- add: {brick or build, at, on?, rot?, id?, step?}. at [x, y] drops it from above onto what is there; [x, y, z] is exact.
  With on: "id", at [x, y] counts from the lowest corner of that piece, and it goes on its top.
- layer: {z, at?, rows, legend}. A drawing from above: rows[0] is the BACK row, "." is empty, at is the front left
  corner of the drawing. legend: {"R": {family: "brick"|"plate"|"tile"|"round-brick", color: 4}} joins neighbours with
  the same letter to large bricks and staggers the joints; {"D": {brick: "id"}} covers the cells with that brick.
- fill: {brick, from, to, rot?}. Fills the box like a wall; bricks, plates and tiles are cut to fit.
- move: {pieces, by}. turn: {pieces, quarter: 1-3} turns them together around their middle.
- mirror: {pieces, axis: "x"|"y", at, copy?}. The plane is x = at (or y = at): 3 lies between the cells 2 and 3, 3.5 goes
  through cell 3. Copies unless copy is false.
- repeat: {pieces, count, by}. Adds count copies, each moved by "by" from the one before.
- paint: {pieces, ...look}. replace: {pieces, brick}. remove: {pieces}.
- ungroup: {pieces}. Replaces builds inside this one by their pieces.
- steps: {steps: [{title?, note?, pieces: [ids]}] or "auto"}. Each piece in exactly one step, from the ground up.
- step: {pieces, step}. Moves pieces to a step, counted from 0; the number after the last makes a new one.
- set: {name?, description?}. An empty description removes it.`;

export const BRICK_OPS_DOC = `Ops, applied in order. A brick is made of shape parts on a finer grid: positions and sizes of parts are in HALF cells in x
and y and in layers in z. A brick of size [2, 1, 3] (cells, cells, layers) has room for parts from [0, 0, 0] to [4, 2, 3].
Part: {kind, pos, size, color, turn?, tip?, glow?, studs?, id?}
  kind: ${PART_KINDS.join(', ')}; size is the box after turning
  color: "main" or "accent" (chosen per piece in a build), or a fixed colour (LDraw code or name)
  turn 0-3: a slope is high at the back, a wedge has its right angle at the front left, one looks through an arch along y
  tip: "down" for upside-down slopes, cones and domes; "side" lays round parts along y (turn 1: along x)
  glow 0-1; studs: false for a smooth top. A whole cell with a flat top gets a stud, one with a flat bottom a socket.
- add_part: {part}. set_part: {id, set}. remove_part: {id}. copy_part: {id, by}.
- set: {name?, description?, size?, color?, accent?}. At most ${LIMITS.brickSize.join(' x ')}, ${LIMITS.partsPerBrick} parts.`;

export const STORY_OPS_DOC = `Ops, applied in order. Scenes and actions count from 0, times are seconds from the start of the scene.
Scene: {title?, backdrop, lights 0-1, caption, duration?, camera, actors, actions}. The caption is shown and read aloud: one or two
short sentences. The scene lasts as long as its texts and actions need, or longer with duration.
  backdrop: ${BACKDROPS.join(', ')}
Camera: {target: [x, y, z], yaw, pitch, distance, to?, follow?}. Yaw 0 looks from the front, 90 from the right; pitch looks
down; all in degrees. to: where it is at the end of the scene. follow: an actor that it goes along with.
Actor: {id, build or brick, at, turn? (degrees), scale?, hidden?, color?, accent?, glow?, effect?}. at is the middle of its
underside in cells and layers, and need not be whole. color and accent are only for a brick; a build keeps its own. Builds face the front, so turn 90 looks right and 270 left.
Action: {actor, at, dur?, do, ...}
  move {to, arc? (layers)}, turn {by (degrees)}, hop {height? (layers), times?}, wobble, spin {turns?}, scale {to}, show, hide,
  glow {to, effect?}, build (its pieces fly in, step by step), say {text}
- add_scene: {at?, scene?, continue?}. continue: true starts with all actors as they are at the end of the scene before.
- set_scene: {scene, set}. remove_scene: {scene}. move_scene: {from, to}.
- add_actor: {scene, actor}. set_actor: {scene, id, set}. remove_actor: {scene, id}, with its actions.
- add_action: {scene, action}. set_action: {scene, index, action}. remove_action: {scene, index}.
- set: {name?, description?}.`;
