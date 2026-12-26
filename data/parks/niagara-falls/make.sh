#!/bin/sh
# Makes the park again, from nothing to the saved builds, story and pictures:
#   sh make.sh <work folder> [<address of a server> <its data folder> [--replace]]
# v.raw (310 MB), meta.json, top.png, out.json, final/ (100 MB) and story.json go to the work folder, pictures to its shots/. Without an address nothing is saved.
# --replace deletes the story and all builds of this park on that server first (see import.mjs). Needs dist/ of the repository, python3 with numpy and Pillow, 4 GB of memory,
# and the map data next to this script: dem/, bld.json, river.json, road.json, water.json (not under version control; nothing is downloaded here).
set -e
P=$(cd "$(dirname "$0")" && pwd); [ -z "$3" ] || D=$(cd "$3" && pwd); mkdir -p "$1"; cd "$1"; export PYTHONDONTWRITEBYTECODE=1
for f in dem/9188_12031.png bld.json river.json road.json water.json; do [ -s "$P/$f" ] || { echo "missing map data: $P/$f"; exit 1; }; done
python3 "$P/vox.py"                       # v.raw, meta.json, top.png: the voxels, from the map data
node "$P/build.mjs"                       # out.json, final/: bricks, split into builds
node "$P/story.mjs"                       # story.json
node "$P/verify.mjs" whole; node "$P/verify.mjs" 0/1; node "$P/verify.mjs" format
[ -n "$2" ] || exit 0
GLOWBRICKS_DATA_DIR="$D" node "$P/import.mjs" "$2" $4
GLOWBRICKS_DATA_DIR="$D" node "$P/check.mjs" strict
node "$P/shots.mjs" "$2" shots
