import type { CommandUse } from '../../engine/index.js';

/** What the Story tab has a control for. See tests/coverage.test.ts. */
export const uses: readonly CommandUse[] = [
  'list_stories', 'get_story', 'open_story', 'edit_story', 'save_story', 'delete_story', 'undo', 'redo', 'play',
  'edit_story:add_scene', 'edit_story:set_scene', 'edit_story:remove_scene', 'edit_story:move_scene',
  'edit_story:add_actor', 'edit_story:set_actor', 'edit_story:remove_actor',
  'edit_story:add_action', 'edit_story:set_action', 'edit_story:remove_action', 'edit_story:set',
];
