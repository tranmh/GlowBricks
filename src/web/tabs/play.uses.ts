import type { CommandUse } from '../../engine/index.js';

/** What the Play tab has a control for. See tests/coverage.test.ts. */
export const uses: readonly CommandUse[] = ['play', 'control_player', 'set_options', 'get_snapshot', 'get_viewer_url'];
