#!/bin/sh
# Makes the park again, from nothing to the saved builds, story and pictures:
#   sh make.sh <work folder> [<address of a server> <its data folder> [--replace]]
# The voxels, extras, final/ (620 MB) and story.json go to the work folder (1.2 GB), pictures to its shots/. Without an address nothing is saved.
# The first scene has exactly 10,000,000 bricks. --replace deletes the story and all builds of this park on that server first (see import.mjs).
# Needs dist/ of the repository, python3 with numpy and Pillow, 4 GB of memory.
set -e
P=$(cd "$(dirname "$0")" && pwd); [ -z "$3" ] || D=$(cd "$3" && pwd); mkdir -p "$1"; cd "$1"; export PYTHONDONTWRITEBYTECODE=1
python3 "$P/vox.py"                       # v.raw, meta.json, top.png: the voxels of the town and its colours; river.raw: the surface of the Main (river.py)
python3 "$P/extras.py"                    # *.raw, extras.json: ships, trains, aeroplane, balloon, fireworks
TOTAL=10000000 node --max-old-space-size=8000 "$P/build.mjs" >build.log 2>&1 || { tail -5 build.log; exit 1; } # final/, out.json: bricks, split into builds
grep MODEL build.log | cut -c1-80
node "$P/story.mjs"                       # story.json, checked by the engine
node --max-old-space-size=4000 "$P/verify.mjs" whole; node "$P/verify.mjs" 0/2; node "$P/verify.mjs" 1/2; node "$P/verify.mjs" format
[ -n "$2" ] || exit 0
GLOWBRICKS_DATA_DIR="$D" node "$P/import.mjs" "$2" $4
GLOWBRICKS_DATA_DIR="$D" node "$P/check.mjs" strict
node "$P/shots.mjs" "$2" shots
