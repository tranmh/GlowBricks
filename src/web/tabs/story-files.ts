/** Opening, saving, deleting and exchanging stories. */
import { LIMITS, UNSAVED, type StoryDef } from '../../engine/index.js';
import type { App } from '../app.js';
import { askName, button, confirm, el, iconButton, pickJson, saveJson, toast } from '../ui.js';
import { replacing } from './play-open.js';

export function storyFiles({ client, thumbs }: App) {
  const openStory = (args: { id?: string; story?: StoryDef }) => replacing(client, 'story', () => client.run('open_story', args));

  async function save(asNew = false): Promise<void> {
    const { item } = client.doc('story');
    let args: { name?: string } = {};
    if (asNew || item.id === UNSAVED) {
      const name = await askName(asNew ? 'Save as a new story' : 'Save the story', item.name === 'New story' ? '' : item.name, { text: 'What is it called?', max: LIMITS.nameLength });
      if (!name) return;
      args = { name };
    }
    if (await client.run('save_story', args)) toast(`“${client.doc('story').item.name}” is saved. You find it in Play.`);
  }

  /** A dialog with all stories, the own ones first. */
  async function choose(): Promise<void> {
    const result = await client.run('list_stories', {});
    if (!result) return;
    const dialog = el('dialog', { className: 'dialog story-dialog' });
    dialog.setAttribute('aria-label', 'Open a story');
    const close = () => dialog.close();
    const list = el('ul', { className: 'story-list' });
    const problem = el('p', { className: 'problem' });
    problem.setAttribute('role', 'alert');
    const fill = (stories: typeof result.data.stories) =>
      list.replaceChildren(
        ...[...stories].sort((a, b) => Number(a.builtin) - Number(b.builtin)).map(({ id, name, builtin, scenes }) => {
          const open = el(
            'button',
            { type: 'button', className: 'card' },
            thumbs.canvas('story', id),
            el('strong', { textContent: name }),
            el('span', { className: 'soft', textContent: `${builtin ? 'Comes with GlowBricks' : 'My story'}, ${scenes} scene${scenes === 1 ? '' : 's'}` }),
          );
          open.addEventListener('click', () => {
            close();
            void openStory({ id });
          });
          const remove = iconButton('trash', `Delete ${name}`, async () => {
            if (!(await confirm(`Delete “${name}”?`, 'It is gone for good then.', 'Delete'))) return;
            problem.textContent = '';
            try {
              await client.cmd('delete_story', { id });
            } catch (e) {
              // A toast would be behind the dialog.
              problem.textContent = (e as Error).message;
              return;
            }
            const now = await client.run('list_stories', {});
            if (now) fill(now.data.stories);
          });
          return el('li', {}, open, !builtin && remove);
        }),
      );
    fill(result.data.stories);
    dialog.append(el('div', { className: 'dialog-top' }, el('h2', { textContent: 'Open a story' }), iconButton('close', 'Close', close, { kind: 'quiet' })), problem, list);
    dialog.append(el('div', { className: 'actions' }, button('Open a file', () => (close(), void fromFile()), { icon: 'open' })));
    dialog.addEventListener('close', () => dialog.remove());
    document.body.append(dialog);
    dialog.showModal();
  }

  async function fromFile(): Promise<void> {
    let story: unknown;
    try {
      story = await pickJson();
    } catch (e) {
      return toast((e as Error).message);
    }
    if (story === null) return;
    if (JSON.stringify(story).length > LIMITS.wsMessageBytes / 2) return toast('This file is too large.');
    await openStory({ story: story as StoryDef });
  }

  async function toFile(): Promise<void> {
    const result = await client.run('get_story', {});
    if (result) saveJson(result.data.story.name, result.data.story);
  }

  return { save, choose, fromFile, toFile, fresh: () => openStory({}) };
}
