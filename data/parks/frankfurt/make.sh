#!/bin/bash
# Everything from the voxels to story.json with exactly 10,000,000 bricks in the first scene. make.sh [folder of the engine]
cd "$(dirname "$0")"; mkdir -p shots; python3 extras.py & python3 vox.py >vox.log & wait
TOTAL=10000000 node --max-old-space-size=13000 build.mjs >build.log 2>&1 || { tail -5 build.log; exit 1; }
grep MODEL build.log | cut -c1-80; node story.mjs "${1:-/home/tranmh/work/GlowBricks}" quick
