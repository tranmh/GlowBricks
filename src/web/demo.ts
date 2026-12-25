/**
 * `?demo`: the page without a server. Shows everything that is built in, and lets one edit without saving.
 * Also used by scripts/gallery.mjs. Steps and scenes do not go on by themselves here.
 */
import {
  applyBrickOps,
  applyBuildOps,
  applyStoryOps,
  BASIC_BRICKS,
  buildBox,
  BUILTIN,
  BUILTIN_BRICKS,
  childBuilds,
  compileBrick,
  countPieces,
  docDigest,
  playbackSteps,
  storyPieces,
  UNSAVED,
  type BrickDef,
  type BuildDef,
  type ClientMessage,
  type CommandArgs,
  type CommandMessage,
  type DocKind,
  type DocTypes,
  type EditArgs,
  type OpTypes,
  type PlayerState,
  type ServerMessage,
  type StoryDef,
} from '../engine/index.js';
import type { Client } from './client.js';

/** A build of `count` small bricks that glow here and there, for `?stress=5000`. */
export function stressBuild(count: number): BuildDef {
  const colors = [4, 191, 2, 1, 22, 322, 5];
  const kinds = ['brick-1x1', 'brick-2x2', 'slope-brick-2x2', 'round-brick-2x2', 'plate-2x2'];
  const side = Math.ceil(Math.sqrt(count / 6));
  const pieces: BuildDef['pieces'] = Array.from({ length: count }, (_, i) => {
    const [x, y, level] = [i % side, Math.floor(i / side) % side, Math.floor(i / side ** 2)];
    const n = (x * 7 + y * 13 + level * 5 + ((x * y) % 5)) % 35;
    return {
      id: `p${i + 1}`, brick: kinds[n % 5], pos: [x * 2 - side, y * 2 - side, level * 3], color: colors[n % 7],
      ...(n < 5 ? { glow: 1, effect: (['steady', 'pulse', 'blink', 'flicker', 'rainbow'] as const)[n] } : {}),
    };
  });
  return { id: 'stress', name: `${count} bricks`, pieces };
}

export function startDemo(client: Client): void {
  const docs: { [K in DocKind]: DocTypes[K] } = {
    brick: { id: UNSAVED, name: 'New brick', size: [2, 2, 3], color: 4, accent: 15, parts: [] },
    build: { id: UNSAVED, name: 'New build', pieces: [] },
    story: { id: UNSAVED, name: 'New story', scenes: [] },
  };
  const revisions = { brick: 1, build: 1, story: 1 };
  let player: PlayerState = { ...client.player, revision: 1 };
  const send = (message: ServerMessage) => client.receive(message);

  const state = { by: 'page' as const, dirty: false, canUndo: false, canRedo: false, undoLabel: null };
  const full = (kind: DocKind) => send({ type: 'doc', kind, revision: revisions[kind], prev: revisions[kind] - 1, ...state, doc: docs[kind], lastId: 0 } as ServerMessage);
  const show = (set: Partial<PlayerState>) => {
    player = { ...player, ...set, positionMs: 0, revision: player.revision + 1 };
    send({ type: 'player', state: player });
    return { player };
  };

  const edit = (kind: DocKind, { ops }: EditArgs<OpTypes[DocKind]>) => {
    const { item, ops: done, created, warnings } = (
      kind === 'brick'
        ? applyBrickOps(docs.brick, ops as OpTypes['brick'][])
        : kind === 'build'
          ? applyBuildOps(docs.build, ops as OpTypes['build'][], client.lib)
          : applyStoryOps(docs.story, ops as OpTypes['story'][], client.lib)
    ) as { item: DocTypes[DocKind]; ops: unknown[]; created: string[]; warnings: string[] };
    const prev = revisions[kind]++;
    (docs as Record<DocKind, unknown>)[kind] = item;
    const change = { kind, revision: revisions[kind], prev, ...state, dirty: true, ops: done, lastId: 0, digest: docDigest(item) };
    send({ type: 'doc', ...change } as unknown as ServerMessage);
    return { revision: revisions[kind], created, warnings };
  };
  const open = (kind: DocKind, args: { id?: string } & Record<string, unknown>) => {
    const given = args[kind] as DocTypes[DocKind] | undefined;
    const found = given ?? (args.id === undefined ? { ...docs[kind], id: UNSAVED, ...(kind === 'brick' ? { parts: [] } : kind === 'build' ? { pieces: [], steps: undefined } : { scenes: [] }) } : client.item(kind, args.id));
    if (!found) throw new Error(`There is no ${kind} "${args.id}"`);
    // A copy of a classic brick is the user's own.
    const { classic: _, ...item } = found as BrickDef;
    (docs as Record<DocKind, unknown>)[kind] = JSON.parse(JSON.stringify(item));
    revisions[kind]++;
    full(kind);
    return { [kind]: docs[kind], revision: revisions[kind], warnings: [] };
  };

  const answer = ({ name, args }: CommandMessage): unknown => {
    const [verb, noun] = name.split('_');
    if (verb === 'edit') return edit(noun as DocKind, args as EditArgs<OpTypes[DocKind]>);
    if (verb === 'open') return open(noun as DocKind, args as { id?: string });
    if (name === 'get_brick' || name === 'get_build' || name === 'get_story') {
      const id = (args as { id?: string }).id;
      return { [noun]: client.item(noun as DocKind, id ?? null), ...(id === undefined ? { revision: revisions[noun as DocKind] } : {}) };
    }
    if (name === 'play') {
      const { kind, id = null, mode, step = 0, scene = 0 } = args as CommandArgs['play'];
      const item = client.item(kind, id);
      if (!item) throw new Error(`There is no ${kind} "${id}"`);
      const steps = kind === 'build' && mode === 'steps';
      return show({
        show: { kind, id }, mode: kind === 'story' ? 'story' : steps ? 'steps' : 'view', step, scene,
        stepCount: steps ? playbackSteps(item as BuildDef, client.lib).length : 0,
        sceneCount: kind === 'story' ? (item as StoryDef).scenes.length : 0, playing: kind === 'story', auto: false,
      });
    }
    if (name === 'control_player') {
      const { action, to = 0 } = args as CommandArgs['control_player'];
      if (action === 'stop') return show({ show: null, mode: 'view', playing: false });
      if (action === 'play' || action === 'pause') return show({ playing: action === 'play' });
      const story = player.mode === 'story';
      const [at, count] = story ? [player.scene, player.sceneCount] : [player.step, player.stepCount];
      const wanted = action === 'goto' ? to : action === 'restart' ? 0 : at + (action === 'next' ? 1 : -1);
      const index = Math.max(0, Math.min(count - 1, wanted));
      return show(story ? { scene: index } : { step: index });
    }
    if (name === 'set_options') return show(args as CommandArgs['set_options']);
    throw new Error('This is the demo: that needs the GlowBricks server');
  };

  client.connected({
    send(message: ClientMessage) {
      if (message.type !== 'cmd') return true;
      try {
        const data = answer(message);
        send({ type: 'result', id: message.id, ok: true, text: '', data });
      } catch (e) {
        send({ type: 'result', id: message.id, ok: false, error: (e as Error).message });
      }
      return true;
    },
  });

  const basics = new Set<BrickDef>(BASIC_BRICKS);
  const builds = [...BUILTIN.builds()];
  send({
    type: 'library',
    bricks: BUILTIN_BRICKS.map((b) => ({
      id: b.id, name: b.name, ...(b.description ? { description: b.description } : {}),
      group: basics.has(b) ? 'basic' : 'special', size: b.size, studs: compileBrick(b).studs.length, revision: 0,
      ...(b.classic ? { classic: true } : {}),
    })),
    builds: builds.map((b) => ({
      id: b.id, name: b.name, ...(b.description ? { description: b.description } : {}), builtin: true,
      size: buildBox(b, BUILTIN).size, pieces: countPieces(b, BUILTIN), children: [...childBuilds(b)],
      parents: builds.filter((p) => childBuilds(p).has(b.id)).map((p) => p.id), revision: 0,
    })),
    stories: [...BUILTIN.stories()].map((s) => ({
      id: s.id, name: s.name, ...(s.description ? { description: s.description } : {}), builtin: true, scenes: s.scenes.length,
      pieces: storyPieces(s, (id) => builds.filter((b) => b.id === id).map((b) => countPieces(b, BUILTIN))[0]), revision: 0,
    })),
  });
  for (const kind of ['brick', 'build', 'story'] as const) full(kind);
  send({ type: 'player', state: player });
}
