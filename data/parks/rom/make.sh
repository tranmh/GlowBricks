#!/bin/bash
# Everything from the voxels to story.json. make.sh [folder of the engine]
cd "$(dirname "$0")"; python3 extras.py >/dev/null & python3 vox.py >vox.log & wait
node --max-old-space-size=14000 build.mjs >build.log 2>&1 || { tail -5 build.log; exit 1; }
grep MODEL build.log | cut -c1-80; node story.mjs $1 & node --max-old-space-size=8000 verify.mjs $1 & wait
