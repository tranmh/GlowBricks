/** The Build tab: bricks and builds from the box on the left become a new build. */
import {
  applyBuildOps,
  BUILTIN,
  LIGHTS_OUT,
  LIMITS,
  OpError,
  compactBuild,
  resolveBuild,
  stepsOf,
  UNSAVED,
  type BuildDef,
  type BuildInfo,
  type BuildOp,
  type EditResult,
  type Look,
  type Piece,
  type Turn,
  type Vec3,
} from '../../engine/index.js';
import type { App, Tab } from '../app.js';
import type { Drag, Ray, Spot, StageHit } from '../stage.js';
import { askName, button, colorPicker, effectPicker, el, glowSlider, iconButton, pickJson, saveJson, toast } from '../ui.js';
import { paintLayer } from './build-layer.js';
import { exportLdraw, pickLdraw, showReport, type Imported } from './build-ldraw.js';
import { withLook, type Paint } from './build-look.js';
import { palette, type Pick } from './build-palette.js';
import {
  arrowOf, cameraBar, count, fileBar, frameAll, friendly, gallery, handOver, hintLine, leaveUnsaved, localChoices, mayReplace, panelSwitch, press, screenAxis, stepper,
  toolButton, typing, type Entry,
} from './build-shared.js';
import { stepList } from './build-steps.js';
import { copiesTool, mirrorTool, type Tool } from './build-tools.js';
import './build-shared.css';
import './build.css';

/** What is at the pointer, to be placed. */
interface Held {
  pieces: Piece[];
  name: string;
  /** The card in the box that it comes from. */
  from: { kind: 'brick' | 'build'; id: string } | null;
}
type Mode = 'normal' | 'fill' | 'box' | 'swap';
type ToolName = 'copies' | 'mirror' | 'fill' | 'steps';

/** How far above the finger a brick is held, in pixels, so that one can see it. */
const LIFT = 70;
/** What a new brick is filled with if none has been chosen. */
const FILL_BRICK = 'brick-2x4';
const COLOR_KEYS = ['color', 'accent', 'glowColor'] as const;

const toEntry = ({ id, name, builtin, pieces, description }: BuildInfo): Entry => ({ id, name, own: !builtin, detail: `${description ?? name} (${count(pieces, 'brick')})` });

export function create(app: App): Tab {
  const { client, stage } = app;
  let open = false;
  let held: Held | null = null;
  let spot: Spot | null = null;
  let selected = new Set<string>();
  /** For new bricks. A colour that is missing is the brick's own. */
  let look: Look = {};
  let mode: Mode = 'normal';
  let several = false;
  let tool: ToolName | null = null;
  /** Only the layers up to this one are shown, and new bricks go onto it. */
  let layer: number | null = null;
  let dark = false;
  let hover: string | null = null;
  /** Shown instead of the working copy while a slider is moved. */
  let draft: BuildDef | null = null;
  let busy = false;
  let pointer: { x: number; y: number } | null = null;
  let docId = client.doc('build').item.id;

  const doc = (): BuildDef => client.doc('build').item;
  const chosen = (): Piece[] => doc().pieces.filter((p) => selected.has(p.id));
  const nameOf = ({ brick, build }: Piece): string =>
    (build === undefined ? client.bricks.find((b) => b.id === brick) : client.builds.find((b) => b.id === build))?.name ?? brick ?? build ?? '';

  // -------------------------------------------------------------------------------------------
  // Changing the build
  // -------------------------------------------------------------------------------------------

  /** Tries the ops here first, to say in simple words what is wrong. */
  async function change(ops: BuildOp[]): Promise<EditResult | null> {
    try {
      applyBuildOps(doc(), ops, client.lib);
    } catch (e) {
      // A build may still be on its way to this page; then the server decides.
      if (!(e instanceof OpError) || !/there is no (brick|build)/.test(e.reason)) {
        toast(e instanceof OpError ? friendly(e.reason) : (e as Error).message);
        return null;
      }
    }
    return client.edit('build', ops);
  }

  const addOp = ({ brick, build, pos, rot = 0, color, accent, glow, glowColor, effect }: Piece): BuildOp => ({
    op: 'add', ...(build === undefined ? { brick } : { build }), at: pos, rot,
    ...(color === undefined ? {} : { color }), ...(accent === undefined ? {} : { accent }), ...(glow === undefined ? {} : { glow }),
    ...(glowColor === undefined ? {} : { glowColor }), ...(effect === undefined ? {} : { effect }),
  });

  function place(at: Spot | null): boolean {
    if (!at || !held) return false;
    if (!at.fits) {
      toast('It does not fit there. Look for a place where it is not red.');
      return false;
    }
    if (at.pieces.length > LIMITS.opsPerCall) {
      toast('These are too many bricks for one copy. Choose “Make reusable” first, then place the new build.');
      return false;
    }
    void change(at.pieces.map(addOp));
    return true;
  }

  function turn(quarter: 1 | 3): void {
    if (held) {
      held.pieces = applyBuildOps({ id: 'held', name: 'held', pieces: held.pieces }, [{ op: 'turn', pieces: 'all', quarter }], client.lib).item.pieces;
      aimAgain();
    } else if (selected.size) void change([{ op: 'turn', pieces: [...selected], quarter }]);
  }

  function move(by: Vec3): void {
    if (selected.size) void change([{ op: 'move', pieces: [...selected], by }]);
  }

  function remove(): void {
    if (!selected.size) return;
    const pieces = [...selected];
    select([]);
    void change([{ op: 'remove', pieces }]);
  }

  /** For the brick at the pointer, the chosen bricks, or else those to come. */
  function paint(set: Paint, preview = false): void {
    if (held || !selected.size) {
      if (!held || held.from?.kind === 'brick') {
        look = withLook(look, set);
        box.setLook(Object.keys(look).length ? look : undefined);
      }
      if (held) held.pieces = held.pieces.map((p) => dressed(p, withLook(p, set)));
      aimAgain();
      if (!preview) refresh();
      return;
    }
    const ops: BuildOp[] = [];
    const paintAll = (pieces: Piece[], how: Look) => pieces.length && ops.push({ op: 'paint', pieces: pieces.map((p) => p.id), ...how });
    const pieces = chosen();
    const bricks = pieces.filter((p) => p.brick !== undefined);
    for (const [key, value] of Object.entries(set) as [keyof Look, string | number | null][]) {
      if (key !== 'color' && key !== 'accent') paintAll(pieces, { [key]: value === 'own' ? null : value });
      else if (value !== 'own') paintAll(bricks, { [key]: value });
      else for (const id of new Set(bricks.map((p) => p.brick!))) paintAll(bricks.filter((p) => p.brick === id), { [key]: client.lib.brick(id)?.[key] });
    }
    if (!ops.length) return toast('This is a whole build. Take it apart to paint its bricks.');
    if (!preview) {
      draft = null;
      void change(ops);
      return;
    }
    try {
      draft = applyBuildOps(doc(), ops, client.lib).item;
      refresh();
    } catch {
      draft = null;
    }
  }

  /** The look belongs to the piece; whole builds have only glow. */
  function dressed(piece: Piece, { color, accent, glow, glowColor, effect }: Look): Piece {
    const { id, brick, build, pos, rot } = piece;
    return {
      id, ...(build === undefined ? { brick } : { build }), pos, ...(rot ? { rot } : {}),
      ...(color !== undefined && build === undefined ? { color } : {}), ...(accent !== undefined && build === undefined ? { accent } : {}),
      ...(glow ? { glow } : {}), ...(glowColor !== undefined && glowColor !== null ? { glowColor } : {}), ...(effect !== undefined ? { effect } : {}),
    };
  }

  // -------------------------------------------------------------------------------------------
  // Holding and choosing
  // -------------------------------------------------------------------------------------------

  async function hold(what: Pick, byKey = false): Promise<void> {
    if (what.kind === 'build') await client.load('build', what.id);
    if (!open) return;
    // In the tool that fills, the chosen brick is what it fills with.
    if (mode !== 'fill' || what.kind === 'build') setTool(null);
    selected = new Set();
    several = false;
    held = {
      pieces: [dressed({ id: 'new', ...(what.kind === 'brick' ? { brick: what.id } : { build: what.id }), pos: [0, 0, 0] }, look)],
      name: what.name,
      from: { kind: what.kind, id: what.id },
    };
    spot = null;
    box.choose(what);
    if (byKey) {
      // Without a pointer the brick starts in the middle of the picture, and the arrow keys move it.
      stage.canvas.focus();
      const { target } = stage.camera;
      show(aimFrom([target[0], target[1]]));
    }
    refresh();
  }

  function letGo(): void {
    held = null;
    show(null);
    box.choose(null);
    refresh();
  }

  function select(ids: Iterable<string>): void {
    if (held) letGo();
    selected = new Set(ids);
    refresh();
  }

  /** Out of whatever is going on, one thing after the other. */
  function done(): void {
    if (mode !== 'normal' || tool) return setTool(null);
    if (held) return letGo();
    several = false;
    select([]);
  }

  function copy(): void {
    const pieces = chosen();
    if (!pieces.length) return;
    held = { pieces: pieces.map((p) => ({ ...p })), name: pieces.length === 1 ? nameOf(pieces[0]) : count(pieces.length, 'brick'), from: null };
    selected = new Set();
    several = false;
    setTool(null);
    box.choose(null);
    aimAgain();
    refresh();
  }

  // -------------------------------------------------------------------------------------------
  // The ghost
  // -------------------------------------------------------------------------------------------

  const limit = () => (layer === null ? {} : { z: layer });

  function show(next: Spot | null): void {
    spot = next;
    stage.ghost(next?.pieces, next?.fits);
    updateHint();
  }

  function aimAt(x: number, y: number): Spot | null {
    const ray = held && stage.rayAt(x, y);
    return ray ? stage.aim(ray, held!.pieces, limit()) : null;
  }

  /** Straight from above, for the keyboard. */
  function aimFrom([x, y]: readonly [number, number]): Spot | null {
    return held && stage.aim({ origin: [x, y, 4 * LIMITS.coordinate], dir: [0, 0, -1] }, held.pieces, limit());
  }

  /** After the build, the brick or the camera has changed. */
  function aimAgain(): void {
    if (!held || !open || mode !== 'normal') return;
    if (pointer) show(aimAt(pointer.x, pointer.y));
    else if (spot) show(aimFrom([spot.pos[0] + spot.size[0] / 2, spot.pos[1] + spot.size[1] / 2]));
  }

  /**
   * Fingers hide what is below them: once a finger moves, the brick is held above it. A tap still means the very
   * place that was touched.
   */
  function lifted(event: PointerEvent, start: { x: number; y: number }): { x: number; y: number } {
    if (event.pointerType === 'mouse') return { x: event.clientX, y: event.clientY };
    const moved = Math.hypot(event.clientX - start.x, event.clientY - start.y);
    return { x: event.clientX, y: event.clientY - Math.min(LIFT, moved < 8 ? 0 : moved * 2) };
  }

  // -------------------------------------------------------------------------------------------
  // Drags on the picture
  // -------------------------------------------------------------------------------------------

  function drag(run: { move(event: PointerEvent, ray: Ray): void; end(event: PointerEvent, cancelled: boolean): void }): Drag {
    busy = true;
    return {
      move: (ray, event) => run.move(event, ray),
      end: (_ray, event, cancelled) => {
        busy = false;
        run.end(event, cancelled);
        refresh();
      },
    };
  }

  /** With a finger: the brick follows, and is placed where it is let go. */
  function placeDrag(event: PointerEvent): Drag {
    const start = { x: event.clientX, y: event.clientY };
    pointer = null;
    show(aimAt(start.x, start.y));
    return drag({
      move(e) {
        const { x, y } = lifted(e, start);
        show(aimAt(x, y));
      },
      end(_e, cancelled) {
        const at = spot;
        show(null);
        if (!cancelled) place(at);
      },
    });
  }

  function moveDrag(hit: StageHit, event: PointerEvent): Drag {
    const start = { x: event.clientX, y: event.clientY };
    const ids = [...selected];
    const pieces = chosen();
    const { origin } = resolveBuild({ id: 'moved', name: '', pieces }, client.lib);
    const cell = hit.cell!;
    const grab: Vec3 = [cell[0] - origin[0], cell[1] - origin[1], 0];
    // The ray goes through the foot of the column that was grabbed. It would otherwise pass over what is below the
    // bricks, and they would jump away from the pointer.
    const shift = [cell[0] + 0.5 - hit.point![0], cell[1] + 0.5 - hit.point![1], origin[2] - hit.point![2]];
    let to: Spot | null = null;
    let moved = false;
    return drag({
      move(e) {
        if (!moved && Math.hypot(e.clientX - start.x, e.clientY - start.y) < 6) return;
        moved = true;
        const { x, y } = lifted(e, start);
        const ray = stage.rayAt(x, y);
        to = ray && stage.aim({ origin: ray.origin.map((v, a) => v + shift[a]) as Vec3, dir: ray.dir }, pieces, {
          without: ids, grab, ...(layer === null ? {} : { z: origin[2] }),
        });
        stage.hide([...above(), ...(to ? ids : [])]);
        stage.ghost(to?.pieces, to?.fits);
      },
      end(e, cancelled) {
        stage.ghost(null);
        if (!moved && !cancelled) return tapPiece(hit.id!, e.shiftKey);
        if (cancelled || !to) return;
        if (!to.fits) return toast('It does not fit there.');
        // Somebody else may have taken some of them away in the meantime.
        const there = ids.filter((id) => selected.has(id));
        if (!there.length) return toast('This brick is not there any more.');
        if (to.by.some(Boolean)) void change([{ op: 'move', pieces: there, by: to.by }]);
      },
    });
  }

  /** Pulls up a box on the ground or on a brick, to fill it or to choose everything in it. */
  function boxDrag(hit: StageHit, event: PointerEvent): Drag {
    const from: Vec3 = [...hit.cell!];
    // On top of the brick that was touched, or on the chosen layer.
    from[2] = layer ?? (hit.kind === 'ground' ? 0 : hit.cell![2] + 1);
    const filling = mode === 'fill';
    const plane = filling ? from[2] : hit.point![2];
    let to: Vec3 = [...from];
    let ops: BuildOp[] | null = null;
    const update = (ray: Ray | null) => {
      const point = ray && stage.onPlane(ray, plane);
      if (point) to = [Math.floor(point[0]), Math.floor(point[1]), from[2]];
      for (const a of [0, 1]) to[a] = Math.min(from[a] + LIMITS.buildExtent[a] - 1, Math.max(from[a] - LIMITS.buildExtent[a] + 1, to[a]));
      if (!filling) return stage.outline({ from: [from[0], from[1], 0], to: [to[0], to[1], Math.max(2, stackTop())] });
      ops = fillOps(from, to);
      stage.outline({ from, to: (ops[0] as { to: Vec3 }).to });
      const result = tryOps(ops);
      stage.ghost(result.pieces, true);
      hint.set(result.problem ? friendly(result.problem) : count(result.pieces.length, 'brick'), undefined, result.problem !== '');
    };
    update(stage.rayAt(event.clientX, event.clientY));
    return drag({
      move: (_e, ray) => update(ray),
      end(e, cancelled) {
        stage.outline(null);
        stage.ghost(null);
        if (cancelled) return;
        if (filling) return void change(ops!);
        const inside = (v: number, a: number, size: number) => v <= Math.max(from[a], to[a]) && v + size > Math.min(from[a], to[a]);
        const found = new Set(e.shiftKey ? selected : []);
        const { count, defs, def, pos, rot, own, ids } = compactBuild(doc(), client.lib);
        for (let i = 0; i < count; i++) {
          const { size } = defs[def[i]];
          const odd = rot[i] % 2;
          const [x, y, z] = [pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]];
          if (inside(x, 0, size[odd]) && inside(y, 1, size[1 - odd]) && (layer === null || z <= layer)) found.add(ids[own[i]]);
        }
        mode = 'normal';
        several = found.size > 0;
        select(found);
      },
    });
  }

  function stackTop(): number {
    const { origin, size } = resolveBuild(doc(), client.lib);
    return origin[2] + size[2] - 1;
  }

  function fillOps(from: Vec3, to: Vec3): BuildOp[] {
    const piece = held?.pieces[0];
    const brick = piece?.brick ?? FILL_BRICK;
    const height = client.lib.brick(brick)?.size[2] ?? 3;
    const rot = piece?.rot as Turn | undefined;
    const { color, accent, glow, glowColor, effect } = piece ?? look;
    const how = Object.fromEntries(Object.entries({ color, accent, glow, glowColor, effect }).filter(([, v]) => v !== undefined)) as Look;
    return [{ op: 'fill', brick, from, to: [to[0], to[1], from[2] + height * fillRows.value - 1], ...(rot ? { rot } : {}), ...how }];
  }

  /** What ops would add. */
  function tryOps(ops: BuildOp[]): { pieces: Piece[]; problem: string } {
    try {
      const { item, created } = applyBuildOps(doc(), ops, client.lib);
      const fresh = new Set(created);
      return { pieces: item.pieces.filter((p) => fresh.has(p.id)), problem: '' };
    } catch (e) {
      return { pieces: [], problem: e instanceof OpError ? e.reason : (e as Error).message };
    }
  }

  // -------------------------------------------------------------------------------------------
  // Pointer and keys
  // -------------------------------------------------------------------------------------------

  function tapPiece(id: string, more: boolean): void {
    if (several || more) {
      const next = new Set(selected);
      if (!next.delete(id)) next.add(id);
      select(next);
    } else select([id]);
  }

  const input = {
    down(hit: StageHit, event: PointerEvent) {
      if (mode === 'fill' || mode === 'box') return hit.cell && hit.point ? boxDrag(hit, event) : undefined;
      if (held) return event.pointerType !== 'mouse' && hit.kind !== 'none' ? placeDrag(event) : undefined;
      // Only what is chosen can be pulled away, so that turning the view never breaks anything.
      if (hit.kind === 'piece' && hit.cell && hit.point && selected.has(hit.id!) && !event.shiftKey) return moveDrag(hit, event);
      return undefined;
    },
    tap(hit: StageHit, event: PointerEvent) {
      if (held) {
        pointer = { x: event.clientX, y: event.clientY };
        place(aimAt(pointer.x, pointer.y));
      } else if (hit.kind === 'piece') tapPiece(hit.id!, event.shiftKey);
      else if (!several && selected.size) select([]);
    },
    hover(hit: StageHit | null, event: PointerEvent) {
      pointer = hit && { x: event.clientX, y: event.clientY };
      if (held && mode === 'normal') return show(pointer && aimAt(pointer.x, pointer.y));
      const next = hit?.kind === 'piece' && mode === 'normal' ? hit.id : null;
      stage.canvas.style.cursor = next ? (selected.has(next) ? 'grab' : 'pointer') : '';
      if (next === hover) return;
      hover = next;
      mark();
    },
  };

  function key(event: KeyboardEvent): void {
    if (!open || typing(event) || document.querySelector('dialog[open]')) return;
    const claim = () => {
      event.preventDefault();
      event.stopPropagation();
    };
    const letter = event.key.toLowerCase();
    if (event.ctrlKey || event.metaKey) {
      const shortcuts: Record<string, () => void> = {
        z: () => (event.shiftKey ? files.redo() : files.undo()), y: files.redo, s: files.save, d: copy, a: () => select(doc().pieces.map((p) => p.id)),
      };
      if (!shortcuts[letter]) return;
      shortcuts[letter]();
      return claim();
    }
    if (event.altKey) return;
    if (event.key === 'Tab') {
      if (event.target === stage.canvas && !held && mode === 'normal' && !tabbed && chooseNext(event.shiftKey ? -1 : 1)) claim();
      return;
    }
    const arrow = event.target === stage.canvas ? arrowOf(event) : undefined;
    if (arrow && held && mode === 'normal') {
      const [dx, dy] = screenAxis(stage.camera.yaw, ...arrow);
      pointer = null;
      const { target } = stage.camera;
      const [x, y] = spot ? [spot.pos[0] + spot.size[0] / 2 + dx, spot.pos[1] + spot.size[1] / 2 + dy] : target;
      show(aimFrom([x, y]));
    } else if (arrow && selected.size) move(screenAxis(stage.camera.yaw, ...arrow));
    else if (event.key === 'Enter' && event.target === stage.canvas && held && spot) place(spot);
    else if (letter === 'r') turn(event.shiftKey ? 3 : 1);
    else if ((event.key === 'Delete' || event.key === 'Backspace') && selected.size) remove();
    else if (event.key === 'PageUp' && selected.size) move([0, 0, 1]);
    else if (event.key === 'PageDown' && selected.size) move([0, 0, -1]);
    else if (event.key === 'Escape') {
      done();
      tabbed = true;
    } else return;
    claim();
  }

  /** After Escape, Tab goes on to the next button again, until the picture gets the focus anew. */
  let tabbed = false;
  stage.canvas.addEventListener('focus', () => (tabbed = false));

  /** Chooses the piece after or before the chosen one, in the order of building. False at the end, where Tab leaves the picture. */
  function chooseNext(by: 1 | -1): boolean {
    const hidden = new Set(above());
    const order = stepsOf(doc()).flatMap((s) => s.pieces).filter((id) => !hidden.has(id));
    const places = order.flatMap((id, i) => (selected.has(id) ? [i] : []));
    const next = places.length ? (by > 0 ? places.at(-1)! : places[0]) + by : by > 0 ? 0 : order.length - 1;
    if (!order[next]) return false;
    several = false;
    select([order[next]]);
    return true;
  }
  // Before the stage, which turns the camera with the arrow keys.
  document.addEventListener('keydown', key, true);

  // -------------------------------------------------------------------------------------------
  // Files
  // -------------------------------------------------------------------------------------------

  async function save(asNew = false): Promise<boolean> {
    const { item } = client.doc('build');
    if (!item.pieces.length) {
      toast('There is nothing to save yet. Put some bricks together first!');
      return false;
    }
    let result;
    if (!asNew && item.id !== UNSAVED) result = await client.run('save_build', {});
    else {
      const taken = asNew || [...BUILTIN.builds()].some((b) => b.name === item.name);
      const suggestion = item.name === 'New build' ? '' : taken ? `My ${item.name.replace(/^My /, '')}` : item.name;
      const name = await askName('What is it called?', suggestion, { text: 'You find it in the box of bricks then, under “Builds”.' });
      if (!name || !(await mayReplace(client.builds.map(toEntry), name, item.id))) return false;
      result = await client.run('save_build', { name });
    }
    if (result) toast(`“${client.doc('build').item.name}” is saved. You can use it in other builds now.`);
    return result !== null;
  }

  /** Whatever is on the table stays in the history, so that undo brings it back. */
  async function replaceWith(load: () => Promise<unknown>): Promise<void> {
    const answer = await leaveUnsaved(client, 'build');
    if (!answer || (answer === 'save' && !(await save()))) return;
    const left = client.doc('build');
    const lost = left.dirty && left.item.pieces.length > 0;
    letGo();
    setTool(null);
    selected = new Set();
    several = false;
    setLayer(null);
    if (!(await load())) return;
    frame();
    if (lost) toast(`“${left.item.name}” was not saved.`, { label: 'Bring it back', run: files.undo });
  }

  const files = {
    kind: 'build' as const,
    undo: () => void client.run('undo', { kind: 'build' }),
    redo: () => void client.run('redo', { kind: 'build' }),
    create: () => void replaceWith(() => client.run('open_build', {})),
    save: () => void save(),
    saveAs: () => void save(true),
    rename: (set: { name?: string; description?: string }) => void change([{ op: 'set', ...set }]),
    open: () => void openOther(),
    exportFile: () => void exportFile(),
    importFile: () => void importFile(),
    more: [
      { label: 'Import LDraw', icon: 'open' as const, title: 'Open a model from another brick program (.ldr or .mpd)', run: () => void importModel() },
      { label: 'Export LDraw', icon: 'export' as const, title: 'Keep it as a file for other brick programs (.mpd)', run: () => void exportLdraw(client) },
    ],
  };

  async function openOther(): Promise<void> {
    const list = await client.run('list_builds', {});
    if (!list) return;
    const answer = await gallery(app, 'build', 'Open a build', list.data.builds.map(toEntry), ({ id }) => client.cmd('delete_build', { id }));
    if (answer === 'new') files.create();
    else if (answer === 'file') files.importFile();
    else if (answer) await replaceWith(() => client.run('open_build', { id: answer }));
  }

  async function exportFile(): Promise<void> {
    const result = await client.run('get_build', {});
    if (result) saveJson(result.data.build.name, result.data.build);
  }

  async function importFile(): Promise<void> {
    try {
      const build = (await pickJson()) as BuildDef | null;
      if (!build) return;
      if (typeof build !== 'object' || !Array.isArray(build.pieces)) throw new Error('There is no build in this file');
      await replaceWith(() => client.run('open_build', { build }));
    } catch (e) {
      toast((e as Error).message);
    }
  }

  async function importModel(): Promise<void> {
    const load = await pickLdraw(client);
    if (!load) return;
    let result: Imported | null = null;
    await replaceWith(async () => (result = await load()));
    if (result) await showReport(result);
  }

  // -------------------------------------------------------------------------------------------
  // Reusing
  // -------------------------------------------------------------------------------------------

  async function makeReusable(): Promise<void> {
    const pieces = [...selected];
    const name = await askName('Make it reusable', '', { text: 'The chosen bricks become a build of their own. You can then place it again and again. What is it called?', verb: 'Make it' });
    if (!name) return;
    const result = await client.run('extract_build', { pieces, name });
    if (!result) return;
    several = false;
    select([result.data.piece]);
    box.show('builds');
    toast(`“${name}” is in the box now, under “Builds”.`);
  }

  function takeApart(): void {
    const pieces = chosen().filter((p) => p.build !== undefined).map((p) => p.id);
    void change([{ op: 'ungroup', pieces }]).then((result) => {
      if (!result) return;
      several = true;
      select(result.created);
    });
  }

  async function paintSquares(): Promise<void> {
    letGo();
    const op = await paintLayer(doc(), client.lib, look.color);
    const result = op && (await change([op]));
    if (result) toast(`${count(result.created.length, 'brick')} added.`);
  }

  // -------------------------------------------------------------------------------------------
  // The page
  // -------------------------------------------------------------------------------------------

  const box = palette(app, {
    pick(what, byKey) {
      if (mode === 'swap' && what.kind === 'brick') {
        const pieces = [...selected];
        setTool(null);
        void change([{ op: 'replace', pieces, brick: what.id }]);
      } else if (held?.from?.kind === what.kind && held.from.id === what.id && !byKey) letGo();
      else void hold(what, byKey);
    },
    pull(what) {
      pointer = null;
      if (mode !== 'normal') setTool(null);
      void hold(what);
    },
    follow(event) {
      const y = event.clientY - (event.pointerType === 'mouse' ? 0 : LIFT);
      show(aimAt(event.clientX, y));
      return spot !== null;
    },
    drop(_event, cancelled) {
      const at = spot;
      show(null);
      if (!cancelled) place(at);
      letGo();
    },
  });

  // On top of the picture.
  const bar = fileBar(client, files);
  const hint = hintLine();
  const view = cameraBar(app, () => frame(), (on) => {
    dark = on;
    refresh();
  });
  const layerButton = iconButton('layers', 'Look inside, layer by layer', () => setLayer(layer === null ? Math.max(0, stackTop()) : null));
  view.node.append(layerButton);
  const layerStep = stepper('Up to layer', { min: 0, max: LIMITS.buildExtent[2] - 1, format: (v) => String(v + 1), onChange: (v) => setLayer(v) });
  const layerNode = el('div', { className: 'floating layer-bar' }, layerStep.node, iconButton('close', 'Show all layers', () => setLayer(null)));

  const turnButton = toolButton('turn', 'Turn', () => turn(1), 'Turn (R)');
  const copyButton = toolButton('copy', 'Copy', copy, 'Copy (Ctrl+D)');
  const upButton = toolButton('up', 'Up', () => move([0, 0, 1]), 'One layer up (Page up)');
  const downButton = toolButton('down', 'Down', () => move([0, 0, -1]), 'One layer down (Page down)');
  const deleteButton = toolButton('trash', 'Delete', remove, 'Delete (Del)');
  const doneButton = toolButton('close', 'Done', done, 'Done (Esc)');
  const severalButton = toolButton('plus', 'Several', () => {
    several = !several;
    refresh();
  }, 'Choose several bricks, one after the other');
  const boxButton = toolButton('select', 'In a box', () => {
    setTool(null);
    mode = 'box';
    refresh();
  }, 'Pull up a box and choose everything in it');
  const allButton = toolButton('check', 'All', () => {
    several = true;
    select(doc().pieces.map((p) => p.id));
  }, 'Choose all bricks (Ctrl+A)');
  const actionBar = el('div', { className: 'floating bottom action-bar' },
    turnButton, copyButton, upButton, downButton, deleteButton, severalButton, boxButton, allButton, doneButton);
  actionBar.setAttribute('role', 'toolbar');
  actionBar.setAttribute('aria-label', 'With the chosen bricks');
  const slot = el('div', { className: 'stage-slot' }, ...bar.nodes, view.node, layerNode, el('div', { className: 'under' }, hint.node, actionBar));

  // The panel on the right: colours, and below them the tools.
  let colorOf: (typeof COLOR_KEYS)[number] = 'color';
  const pickers = {
    color: colorPicker('Colour', (v) => paint({ color: v }), { extra: [{ value: 'own', label: 'As it is' }] }),
    accent: colorPicker('Second colour', (v) => paint({ accent: v }), { extra: [{ value: 'own', label: 'As it is' }] }),
    glowColor: colorPicker('Colour of the light', (v) => paint({ glowColor: v }), { light: true, extra: [{ value: 'own', label: 'Same as brick' }] }),
  };
  const which = localChoices<(typeof COLOR_KEYS)[number]>('What to colour', [
    { value: 'color', label: 'Brick' }, { value: 'accent', label: 'Extras' }, { value: 'glowColor', label: 'Light' },
  ], colorOf, (v) => {
    colorOf = v;
    updatePanel();
  });
  which.node.classList.add('groups');
  const glow = glowSlider({
    onInput: (v) => {
      paint({ glow: v }, true);
      effect.node.hidden = !v;
    },
    onChange: (v) => paint({ glow: v }),
  });
  // Only for what glows.
  const effect = effectPicker((v) => paint({ effect: v }));
  const looks = el('section', { className: 'looks' }, which.node, pickers.color.node, pickers.accent.node, pickers.glowColor.node, glow.node, effect.node);

  const toolButtons = {
    reuse: toolButton('star', 'Make reusable', () => void makeReusable(), 'The chosen bricks become a build that you can place again and again'),
    steps: toolButton('steps', 'Steps', () => setTool('steps'), 'The steps in which it is built'),
    copies: toolButton('copy', 'Many copies', () => setTool('copies'), 'Copies of the chosen bricks in a row'),
    mirror: toolButton('mirror', 'Mirror', () => setTool('mirror'), 'A mirror image of the chosen bricks'),
    swap: toolButton('swap', 'Swap', () => {
      setTool(null);
      mode = 'swap';
      refresh();
    }, 'Put another brick in the place of the chosen ones'),
    apart: toolButton('apart', 'Take apart', takeApart, 'The chosen build becomes single bricks again'),
    fill: toolButton('fill', 'Fill a box', () => setTool('fill'), 'Fills a box with bricks: walls and floors in one go'),
    layer: toolButton('paint', 'Paint a layer', () => void paintSquares(), 'Paint bricks from above, square by square'),
  };
  const toolGrid = el('section', {}, el('h2', { textContent: 'More' }), el('div', { className: 'tool-grid' }, ...Object.values(toolButtons)));

  const toolActions = {
    lib: client.lib,
    pieces: chosen,
    yaw: () => stage.camera.yaw,
    preview(ops: BuildOp[] | null): boolean {
      if (!ops) {
        stage.ghost(null);
        hint.set('Choose some bricks first: press them.');
        return false;
      }
      const { pieces, problem } = tryOps(ops);
      stage.ghost(pieces, true);
      hint.set(problem ? friendly(problem) : '', undefined, problem !== '');
      return !problem;
    },
    apply: (ops: BuildOp[]) => {
      void change(ops).then((result) => {
        if (!result) return;
        setTool(null);
        if (!result.created.length) return;
        several = true;
        select([...selected, ...result.created]);
      });
    },
  };
  const fillRows = stepper('How many rows high?', { min: 1, max: 30, onChange: () => undefined });
  const fillTool: Tool = {
    node: el('div', { className: 'tool-form' },
      el('p', { textContent: 'Press on the ground or on a brick and pull up a box. It is filled with the brick that you choose on the left.' }),
      fillRows.node, button('Turn the bricks', () => turn(1), { icon: 'turn' })),
    update: () => undefined,
  };
  const steps = stepList(app, {
    selected: () => [...selected],
    select: (ids) => select(ids),
    setSteps: (list) => void change([{ op: 'steps', steps: list }]),
    putInto: (pieces, step) => void change([{ op: 'step', pieces, step }]),
    watch(step) {
      void client.run('play', { kind: 'build', mode: 'steps', step }).then((result) => result && app.open('play'));
    },
  });
  const tools: Readonly<Record<ToolName, Tool & { title: string }>> = {
    copies: { title: 'Many copies', ...copiesTool(toolActions) },
    mirror: { title: 'Mirror', ...mirrorTool(toolActions) },
    fill: { title: 'Fill a box', ...fillTool },
    steps: { title: 'Building steps', ...steps },
  };
  const toolTitle = el('h2');
  const toolBody = el('div');
  const toolPanel = el('section', { className: 'open-tool' }, el('div', { className: 'tool-head' }, iconButton('back', 'Back to the colours', () => setTool(null)), toolTitle), toolBody);
  const side = el('aside', { className: 'side looks-panel' }, toolPanel, looks, toolGrid);
  side.setAttribute('aria-label', 'Colours and tools');

  const root = el('section', { className: 'tab-panel editor build-tab' });
  const panels = panelSwitch(root, ['Bricks', 'Colours and tools']);
  root.append(box.node, slot, side, panels.node);

  function setTool(next: ToolName | null): void {
    const changed = tool !== next;
    tool = next;
    mode = next === 'fill' ? 'fill' : 'normal';
    stage.outline(null);
    if (changed || !next) stage.ghost(null);
    if (next && next !== 'fill' && held) letGo();
    if (next && changed) {
      toolTitle.textContent = tools[next].title;
      toolBody.replaceChildren(tools[next].node);
      side.scrollTo(0, 0);
    }
    if (next === 'fill' && !held) void hold({ kind: 'brick', id: FILL_BRICK, name: 'Brick 2x4' });
    refresh();
  }

  function setLayer(next: number | null): void {
    layer = next;
    if (next !== null) layerStep.set(next);
    refresh();
    aimAgain();
  }

  // -------------------------------------------------------------------------------------------
  // Showing
  // -------------------------------------------------------------------------------------------

  /** Pieces that are out of sight, so that they are not in the way of the pointer. */
  const above = (): string[] => (layer === null ? [] : doc().pieces.filter((p) => p.pos[2] > layer!).map((p) => p.id));

  /** On an empty ground there should be space to build. */
  const frame = (smooth = true) => frameAll(stage, doc().pieces.length ? 1.15 : 1.6, smooth);

  function mark(): void {
    const { loose, overlapping } = stage.problems(doc());
    stage.mark({ selected, loose: [...loose, ...overlapping], hover });
  }

  function refresh(): void {
    const { item } = client.doc('build');
    if (item.id !== docId) {
      docId = item.id;
      selected = new Set();
      draft = null;
    }
    const there = new Set(item.pieces.map((p) => p.id));
    for (const id of selected) if (!there.has(id)) selected.delete(id);
    if (hover && !there.has(hover)) hover = null;
    if (mode === 'swap' && !selected.size) mode = 'normal';
    if (!open) return;
    stage.setRoom({ grid: true, lights: dark ? LIGHTS_OUT : 0.8 });
    stage.showBuild(draft ?? item, layer === null ? {} : { layer });
    // The drag has hidden what it is moving.
    if (!busy) stage.hide(above());
    mark();
    bar.update();
    box.update();
    updatePanel();
    updateBar();
    updateHint();
    if (tool) tools[tool].update();
  }

  function updateBar(): void {
    const some = selected.size > 0 && !held && mode === 'normal';
    const none = !held && mode === 'normal';
    turnButton.hidden = !(some || held);
    for (const b of [copyButton, upButton, downButton, deleteButton]) b.hidden = !some;
    severalButton.hidden = !none || !doc().pieces.length;
    boxButton.hidden = allButton.hidden = !none || some || !doc().pieces.length;
    doneButton.hidden = none && !some;
    actionBar.hidden = [...actionBar.children].every((b) => (b as HTMLElement).hidden);
    press(severalButton, several);
    press(layerButton, layer !== null);
    layerNode.hidden = layer === null;
    root.classList.toggle('holding', held !== null);
  }

  function updateHint(): void {
    if (busy && mode === 'fill') return;
    const { item } = client.doc('build');
    const size = selected.size;
    if (mode === 'swap') return hint.set('Now press the new brick in the box.');
    if (mode === 'box') return hint.set('Pull up a box around the bricks.');
    if (mode === 'fill') return hint.set('Press and pull up a box.');
    if (held && spot && !spot.fits) return hint.set('Something is in the way there.', undefined, true);
    if (held && spot && !spot.held) return hint.set('Nothing holds it there: it would hang loose.', undefined, true);
    if (held) return hint.set(item.pieces.length > 3 ? '' : `Press where the ${held.name} goes.`);
    if (!item.pieces.length) return hint.set('Choose a brick, then press where it goes.');
    if (tool === 'copies' || tool === 'mirror') return;
    if (size) return hint.set(size === 1 ? `${nameOf(chosen()[0])}: pull it to move it.` : `${size} chosen. Pull them to move them.`);
    const { loose, overlapping, warnings } = stage.problems(item);
    if (overlapping.length) return hint.set('Some bricks are inside each other.', { label: 'Show them', run: () => select(overlapping) }, true);
    if (loose.length) {
      const text = loose.length === 1 ? 'One brick with orange stripes hangs loose: nothing holds it.' : `${loose.length} bricks with orange stripes hang loose: nothing holds them.`;
      return hint.set(text, { label: loose.length === 1 ? 'Choose it' : 'Choose them', run: () => {
        several = loose.length > 1;
        select(loose);
      } }, true);
    }
    hint.set(several ? 'Press the bricks that you want.' : (warnings[0] ?? ''), undefined, !several && warnings.length > 0);
  }

  function updatePanel(): void {
    toolPanel.hidden = !tool;
    looks.hidden = tool === 'copies' || tool === 'mirror' || tool === 'steps';
    toolGrid.hidden = tool !== null;
    const pieces = held ? held.pieces : chosen();
    const first = pieces.find((p) => p.brick !== undefined) ?? pieces[0];
    const now: Look = first ?? look;
    const def = first?.brick === undefined ? undefined : client.lib.brick(first.brick);
    // Of what is there already one sees the colour itself.
    const own = !held && def ? { color: def.color, accent: def.accent } : { color: 'own', accent: 'own' };
    for (const key of COLOR_KEYS) pickers[key].node.hidden = key !== colorOf;
    pickers.color.set(now.color ?? own.color);
    pickers.accent.set(now.accent ?? own.accent);
    pickers.glowColor.set(now.glowColor ?? 'own');
    if (!draft) {
      glow.set(now.glow ?? 0);
      effect.node.hidden = !now.glow;
    }
    effect.set(now.effect ?? 'steady');
    const free = !held;
    const some = free && selected.size > 0;
    toolButtons.copies.disabled = toolButtons.mirror.disabled = toolButtons.swap.disabled = toolButtons.reuse.disabled = !some;
    toolButtons.apart.disabled = !some || !chosen().some((p) => p.build !== undefined);
    toolButtons.steps.disabled = !doc().pieces.length;
  }

  client.on('doc', (kind) => {
    if (kind !== 'build') return;
    draft = null;
    refresh();
    if (open && !busy) aimAgain();
  });
  client.on('library', refresh);

  return {
    id: 'build',
    label: 'Build',
    icon: 'build',
    root,
    enter() {
      open = true;
      dark = false;
      view.reset();
      stage.mount(slot);
      stage.input = input;
      refresh();
      frame(false);
      const { brick } = handOver;
      handOver.brick = null;
      if (!brick) return;
      box.show('saved');
      void hold({ kind: 'brick', id: brick, name: client.lib.brick(brick)?.name ?? brick });
    },
    leave() {
      open = false;
      held = spot = null;
      busy = false;
      box.choose(null);
      stage.canvas.style.cursor = '';
      if (mode !== 'normal') {
        mode = 'normal';
        tool = null;
      }
    },
  };
}
