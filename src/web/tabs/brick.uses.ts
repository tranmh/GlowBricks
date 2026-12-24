import type { CommandUse } from '../../engine/index.js';

/** What the Brick tab has a control for. See tests/coverage.test.ts. */
export const uses: readonly CommandUse[] = [
  'list_bricks', 'get_brick', 'open_brick', 'edit_brick', 'save_brick', 'delete_brick', 'undo', 'redo',
  'edit_brick:add_part', 'edit_brick:set_part', 'edit_brick:remove_part', 'edit_brick:copy_part', 'edit_brick:set',
];
