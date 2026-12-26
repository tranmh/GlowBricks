#!/bin/sh
# Makes the park again, from nothing to the saved builds, story and pictures:
#   sh make.sh <work folder> [<address of a server> <its data folder> [--replace]]
# The voxels (150 MB), final/ (90 MB) and story.json go to the work folder, pictures to its shots/. Without an address nothing is saved.
# --replace deletes the story and all builds of this park on that server first (see import.mjs). Needs dist/ of the repository, python3 with numpy
# and 5 GB of memory. LOST=1 lists the bricks that nothing holds in lost.txt.
set -e
P=$(cd "$(dirname "$0")" && pwd); [ -z "$3" ] || D=$(cd "$3" && pwd); mkdir -p "$1"; cd "$1"; export PYTHONDONTWRITEBYTECODE=1
[ -z "$D" ] || export GLOWBRICKS_DATA_DIR="$D"
python3 "$P/bahnhof.py"                   # the station with what is inside and its three roofs, the sign, the flag
python3 "$P/zug.py"                       # the engine and two coaches
python3 "$P/umland.py"                    # ground, track, trees, house, rock, bin, visitors
node --max-old-space-size=9000 "$P/build.mjs" # out.json, final/: bricks, split into builds
node "$P/story.mjs"                       # story.json, checked by the engine
node "$P/verify.mjs" whole; node "$P/verify.mjs" sections; node "$P/verify.mjs" format; node "$P/verify.mjs" space
[ -n "$2" ] || exit 0
node "$P/import.mjs" "$2" $4
node "$P/check.mjs" strict
node "$P/shots.mjs" "$2" shots
