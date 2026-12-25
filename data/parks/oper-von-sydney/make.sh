#!/bin/sh
# Makes the park again, from nothing to the saved builds, story and pictures:
#   sh make.sh <work folder> [<address of a server> <its data folder> [--replace]]
# v.raw (118 MB), meta.json, out.json, final/ (80 MB) and story.json go to the work folder, pictures to its shots/. Without an address nothing is saved.
# --replace deletes the story and all builds of this park on that server first (see import.mjs). Needs dist/ of the repository, python3 with numpy, 1 GB of memory.
set -e
P=$(cd "$(dirname "$0")" && pwd); mkdir -p "$1"; cd "$1"
python3 "$P/vox.py"                       # v.raw, meta.json: the voxels of the house and its colours
node "$P/build.mjs" go                    # out.json, final/: bricks, split into builds, with the scenery of extras.mjs
node "$P/story.mjs"                       # story.json
node "$P/verify.mjs" whole; node "$P/verify.mjs" 0/1; node "$P/verify.mjs" format
[ -n "$2" ] || exit 0
GLOWBRICKS_DATA_DIR="$3" node "$P/import.mjs" "$2" $4
GLOWBRICKS_DATA_DIR="$3" node "$P/check.mjs"
node "$P/shots.mjs" "$2" shots
