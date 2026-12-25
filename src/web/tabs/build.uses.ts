import type { CommandUse } from '../../engine/index.js';

/** What the Build tab has a control for. See tests/coverage.test.ts. */
export const uses: readonly CommandUse[] = [
  'list_builds', 'get_build', 'open_build', 'edit_build', 'save_build', 'delete_build', 'extract_build',
  'export_ldraw', 'import_ldraw',
  'undo', 'redo', 'play',
  'edit_build:add', 'edit_build:layer', 'edit_build:fill', 'edit_build:move', 'edit_build:turn', 'edit_build:mirror',
  'edit_build:repeat', 'edit_build:paint', 'edit_build:replace', 'edit_build:remove', 'edit_build:ungroup',
  'edit_build:steps', 'edit_build:step', 'edit_build:set',
];
