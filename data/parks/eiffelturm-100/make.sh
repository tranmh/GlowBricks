#!/bin/bash
# Everything from the voxels to story.json
cd "$(dirname "$0")"; mkdir -p shots; python3 vox.py >vox.log || exit 1
node --max-old-space-size=7000 build.mjs >build.log 2>&1 || { tail -5 build.log; exit 1; }
grep -E "^natural" build.log | cut -c1-900; grep MODEL build.log; node story.mjs || exit 1; node --max-old-space-size=7000 verify.mjs >verify.log; grep -E 'BAD|sections|WHOLE' verify.log
