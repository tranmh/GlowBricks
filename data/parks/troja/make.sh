#!/bin/sh
# Makes the park again, from nothing to the saved builds, story and pictures:
#   sh make.sh <work folder> [<address of a server> <its data folder> [--replace]]
# The voxels, extras, final/ (65 MB) and story.json go to the work folder, pictures to its shots/. Without an address nothing is saved.
# --replace deletes the story and all builds of this park on that server first (see import.mjs). Needs dist/ of the repository, python3 with numpy, 4 GB of memory.
set -e
P=$(cd "$(dirname "$0")" && pwd); [ -z "$3" ] || D=$(cd "$3" && pwd); mkdir -p "$1"; cd "$1"; export PYTHONDONTWRITEBYTECODE=1
python3 "$P/vox.py"                       # v.raw, meta.json: the voxels of the town and their colours; war.raw: which of them are armies, camp and fleet
python3 "$P/extras.py"                    # horse.raw, horseOpen.raw, ship.raw and extras.json
node --max-old-space-size=8000 "$P/build.mjs" # out.json, final/: bricks, split into builds
node "$P/story.mjs"                       # story.json, checked by the engine
node "$P/verify.mjs" whole; node "$P/verify.mjs" sections; node "$P/verify.mjs" format
[ -n "$2" ] || exit 0
GLOWBRICKS_DATA_DIR="$D" node "$P/import.mjs" "$2" $4
GLOWBRICKS_DATA_DIR="$D" node "$P/check.mjs" strict
node "$P/shots.mjs" "$2" shots
