#!/bin/bash
# Everything from the voxels to story.json
cd "$(dirname "$0")"; mkdir -p shots; python3 vox.py >vox.log || exit 1; python3 extras.py >extras.log || exit 1
TOTAL=${TOTAL:-1000000} node --max-old-space-size=10000 build.mjs >build.log 2>&1 || { tail -5 build.log; exit 1; }
grep -E "^natural [0-9]{6}" build.log | cut -c1-400; grep MODEL build.log | cut -c1-120; node story.mjs || exit 1; node --max-old-space-size=8000 verify.mjs >verify.log; grep -E 'BAD|sections|WHOLE' verify.log
