/** What main.ts gives to each tab, and what a tab gives back. */
import type { DocKind, PlayerState } from '../engine/index.js';
import type { Client } from './client.js';
import type { Stage } from './stage.js';
import type { Thumbs } from './thumbs.js';
import type { IconName } from './ui.js';

export type TabId = 'play' | 'build' | 'brick' | 'story';

export interface App {
  client: Client;
  stage: Stage;
  thumbs: Thumbs;
  /** Opens a tab. Does nothing if it is open already. */
  open(tab: TabId): void;
}

/**
 * `src/web/tabs/<id>.ts` exports `create(app): Tab`; its CSS is imported there, and `<id>.uses.ts` exports `uses`,
 * the commands and ops that the tab has a control for (see tests/coverage.test.ts).
 *
 * A tab is made once and stays. `root` fills the page below the header. It contains an element for the stage
 * (class "stage-slot", which takes the free space), to be passed to stage.mount() in enter(). Listeners of the
 * client may stay on while the tab is closed, but must not touch the stage then.
 */
export interface Tab {
  id: TabId;
  label: string;
  icon: IconName;
  root: HTMLElement;
  /** The tab is opened. The stage has been reset. */
  enter(): void;
  leave(): void;
}

export type CreateTab = (app: App) => Tab;

export const VERBS: Readonly<Record<PlayerState['mode'], string>> = { view: 'showing', steps: 'building', story: 'telling' };
export const TAB_OF: Readonly<Record<DocKind, TabId>> = { brick: 'brick', build: 'build', story: 'story' };
