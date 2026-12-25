#!/bin/bash
# Everything from the voxels to story.json
cd "$(dirname "$0")"; python3 extras.py >/dev/null & python3 vox.py >vox.log & wait
node --max-old-space-size=12000 build.mjs >build.log 2>&1 || { tail -5 build.log; exit 1; }
grep -E "^natural [0-9]{6}" build.log | cut -c1-600; grep MODEL build.log; node story.mjs & node --max-old-space-size=8000 verify.mjs & wait
