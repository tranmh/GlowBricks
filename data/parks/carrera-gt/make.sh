#!/bin/sh
# Makes the park again, from nothing to the saved builds, story and pictures:
#   sh make.sh <work folder> [<address of a server> <its data folder> [--replace]]
# *.raw, meta.json, out.json, final/ (580 MB) and story.json go to the work folder, pictures to its shots/. Without an address nothing is saved.
# The car has exactly 9,500,000 bricks. --replace deletes the story and all builds of this park on that server first (see import.mjs).
# Needs dist/ of the repository, python3 with numpy and Pillow, the font DejaVu Sans Bold and 4 GB of memory.
set -e
P=$(cd "$(dirname "$0")" && pwd); [ -z "$3" ] || D=$(cd "$3" && pwd); mkdir -p "$1"; cd "$1"; export PYTHONDONTWRITEBYTECODE=1
python3 "$P/vox.py"                       # *.raw, meta.json, views.png, open.png: the voxels of every removable part, and the colours
TOTAL=9500000 node --max-old-space-size=8000 "$P/build.mjs" >build.log 2>&1 || { tail -5 build.log; exit 1; } # final/, out.json: bricks, split into builds
grep MODEL build.log
node "$P/story.mjs"                       # story.json, checked by the engine
node --max-old-space-size=6000 "$P/verify.mjs" whole; node --max-old-space-size=6000 "$P/verify.mjs" 0/2; node --max-old-space-size=6000 "$P/verify.mjs" 1/2; node "$P/verify.mjs" format
[ -n "$2" ] || exit 0
GLOWBRICKS_DATA_DIR="$D" node "$P/import.mjs" "$2" $4
GLOWBRICKS_DATA_DIR="$D" node "$P/check.mjs" strict
node "$P/shots.mjs" "$2" shots
