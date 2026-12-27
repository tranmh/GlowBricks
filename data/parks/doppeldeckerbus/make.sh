#!/bin/bash
# Everything from the voxels to the builds in final/. Then: node import.mjs <address of the server>, and node shots.mjs <address>
cd "$(dirname "$0")"
python3 vox.py || exit 1; node build.mjs >build.log 2>&1 || { tail -5 build.log; exit 1; }
grep -E '^(natural|MODEL)' build.log | cut -c1-900; node verify.mjs
