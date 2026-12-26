#!/bin/sh
# Makes the park again, from nothing to the saved builds, story and pictures:
#   sh make.sh <work folder> [<address of a server> <its data folder> [--replace]]
# v.raw (140 MB), meta.json, out.json, final/ (70 MB) and story.json go to the work folder, pictures to its shots/. Without an address nothing is saved.
# --replace deletes the story and all builds of this park on that server first (see import.mjs). Needs dist/ of the repository, python3 with numpy and Pillow, 4 GB of memory,
# and the map data next to this script: dem/ and osm/ (not under version control; nothing is downloaded here).
set -e
P=$(cd "$(dirname "$0")" && pwd); [ -z "$3" ] || D=$(cd "$3" && pwd); mkdir -p "$1"; cd "$1"; export PYTHONDONTWRITEBYTECODE=1
for f in osm/bld.json osm/area.json osm/road.json osm/tree.json $(sed 's|\(.*\) \(.*\)|dem/\1_\2.png|' "$P/tiles.txt"); do [ -s "$P/$f" ] || { echo "missing map data: $P/$f"; exit 1; }; done
python3 "$P/vox.py"                       # v.raw, meta.json: the voxels and their colours, places of trees, cars and people, from the map data
node "$P/build.mjs"                       # out.json, final/: bricks, split into builds
node "$P/story.mjs"                       # story.json, checked by the engine
node "$P/verify.mjs" whole; node "$P/verify.mjs" sections; node "$P/verify.mjs" format
[ -n "$2" ] || exit 0
GLOWBRICKS_DATA_DIR="$D" node "$P/import.mjs" "$2" $4
GLOWBRICKS_DATA_DIR="$D" node "$P/check.mjs" strict
node "$P/shots.mjs" "$2" shots
