#!/bin/sh
# Makes the park again, from nothing to the saved builds, story and pictures:
#   sh make.sh <work folder> [<address of a server> <its data folder> [--replace]]
# The voxels (75 MB), final/ (80 MB) and story.json go to the work folder, pictures to its shots/. Without an address nothing is saved.
# --replace deletes the story and all builds of this park on that server first (see import.mjs). Needs dist/ of the repository, python3 with numpy
# and 4 GB of memory. LOST=1 lists the bricks that nothing holds in lost.txt.
set -e
P=$(cd "$(dirname "$0")" && pwd); [ -z "$3" ] || D=$(cd "$3" && pwd); mkdir -p "$1"; cd "$1"; export PYTHONDONTWRITEBYTECODE=1
[ -z "$D" ] || export GLOWBRICKS_DATA_DIR="$D"
python3 "$P/kugel.py"                     # kugel.raw, kugel.json: the silver sphere with the roller coaster in it
python3 "$P/haus.py"                      # haus, fluegel-0 to 9, hecke: the mill and the buildings, its sails in ten positions, the hedge
python3 "$P/land.py"                      # ground, square with visitors, trains; land.json names what is not counted
node --max-old-space-size=6000 "$P/build.mjs" # out.json, final/: bricks, split into builds
node "$P/story.mjs"                       # story.json, checked by the engine
node "$P/verify.mjs" whole; node "$P/verify.mjs" land; node "$P/verify.mjs" sections; node "$P/verify.mjs" format
[ -n "$2" ] || exit 0
node "$P/import.mjs" "$2" $4
node "$P/check.mjs" strict
node "$P/shots.mjs" "$2" shots
