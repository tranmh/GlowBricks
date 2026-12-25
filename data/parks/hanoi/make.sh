#!/bin/bash
# Everything from the voxels to story.json, then the checks. make.sh [folder of the engine]
E=${1:-/home/tranmh/work/GlowBricks}; cd "$(dirname "$0")"; python3 extras.py >/dev/null & python3 vox.py >vox.log 2>&1 & wait; grep -E "meet|water|Error" vox.log
node --max-old-space-size=9000 build.mjs >build.log 2>&1 || { tail -5 build.log; exit 1; }
grep MODEL build.log | cut -c1-80; node story.mjs $E & node --max-old-space-size=6000 verify.mjs $E & node verify.mjs $E 0/3 >v0.log 2>&1 & node verify.mjs $E 1/3 >v1.log 2>&1 & node verify.mjs $E 2/3 >v2.log 2>&1 & wait; grep -hE "BAD|sections|Error" v?.log
