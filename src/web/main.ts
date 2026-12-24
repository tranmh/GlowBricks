/** Entry point: connects the server, the stage and the four tabs. */
import { playbackSteps, sceneSeconds } from '../engine/index.js';
import type { App, CreateTab, Tab, TabId } from './app.js';
import { VERBS } from './app.js';
import { Client, type Status } from './client.js';
import { connect } from './connect.js';
import { startDemo, stressBuild } from './demo.js';
import { Stage } from './stage.js';
import { create as createBrick } from './tabs/brick.js';
import { create as createBuild } from './tabs/build.js';
import { create as createPlay } from './tabs/play.js';
import { create as createStory } from './tabs/story.js';
import { Thumbs } from './thumbs.js';
import { byId, tabBar, toast } from './ui.js';

const query = new URLSearchParams(location.search);
const TABS: readonly CreateTab[] = [createPlay, createBuild, createBrick, createStory];
const STATUS: Readonly<Record<Status, string>> = {
  connecting: 'Connecting…', online: 'Connected', offline: 'No connection', denied: 'No access',
};

const client = new Client();
client.on('notice', (text) => toast(text));

function showStatus(): void {
  const node = byId('status');
  node.dataset.status = client.status;
  node.textContent = STATUS[client.status];
  byId('denied').hidden = client.status !== 'denied';
  document.body.classList.toggle('offline', client.status !== 'online');
}
client.on('status', showStatus);
showStatus();

function start(): void {
  let stage: Stage;
  try {
    stage = new Stage(client);
  } catch (e) {
    console.error(e);
    byId('fatal').textContent = 'The bricks cannot be drawn: this browser does not provide WebGL.';
    byId('fatal').hidden = false;
    return;
  }

  let open: Tab | null = null;
  const app: App = {
    client,
    stage,
    thumbs: new Thumbs(stage, client),
    open(id: TabId) {
      const tab = tabs.find((t) => t.id === id);
      if (!tab || tab === open) return;
      open?.leave();
      for (const t of tabs) t.root.hidden = t !== tab;
      open = tab;
      bar.set(id);
      stage.reset();
      tab.enter();
      history.replaceState(history.state, '', `#${id}`);
    },
  };
  // Before the listeners of the tabs, so that they find the new definitions.
  client.on('library', () => stage.libraryChanged());
  const tabs = TABS.map((create) => create(app));
  for (const tab of tabs) tab.root.hidden = true;
  const bar = tabBar(tabs.map((t) => ({ ...t, panel: t.root })), (id) => app.open(id as TabId));
  byId('tabs').append(bar.node);
  byId('main').append(...tabs.map((t) => t.root));

  // Whoever is doing something else is told what there is to see, once for each new thing.
  // What the server says first after connecting may have been started long ago.
  let shown = '';
  let first = true;
  client.on('status', (status) => (first = first || status !== 'online'));
  client.on('player', () => {
    const { show, mode } = client.player;
    const key = show ? `${show.kind} ${show.id}` : '';
    const old = first || key === shown;
    first = false;
    shown = key;
    if (!show || old || open?.id === 'play' || open?.id === undefined) return;
    const infos = { brick: client.bricks, build: client.builds, story: client.stories }[show.kind];
    const name = show.id === null ? client.doc(show.kind).item.name : infos.find((i) => i.id === show.id)?.name;
    toast(`The Play tab is ${VERBS[mode]} “${name ?? show.id}”`, { label: 'Watch', run: () => app.open('play') });
  });

  const wanted = location.hash.slice(1);
  app.open(tabs.some((t) => t.id === wanted) ? (wanted as TabId) : 'play');

  // For the scripts, and for trying things out in the console.
  if (query.has('demo') || query.has('stress') || query.has('debug')) {
    Object.assign(window, { glowbricks: { ...app, playbackSteps, sceneSeconds } });
  }
  const stress = Number(query.get('stress') ?? 0);
  if (query.has('demo') || stress > 0) {
    startDemo(client);
    if (stress > 0) {
      // Over the gallery of the Play tab.
      stage.mount(byId('main'));
      stage.showBuild(stressBuild(Math.min(6000, stress)));
    }
  } else connect(client, (request) => stage.shot(request));
}

start();
