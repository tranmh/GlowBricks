#!/bin/sh
# Makes the park again, from nothing to the saved builds, story and pictures:
#   sh make.sh <work folder> [<address of a server> <its data folder> [--replace]]
# *.raw, meta.json, out.json, final/ (15 MB) and story.json go to the work folder, pictures to its shots/. Without an address nothing is saved.
# --replace deletes the story and all builds of this park on that server first (see import.mjs). Needs dist/ of the repository and python3 with numpy.
set -e
P=$(cd "$(dirname "$0")" && pwd); [ -z "$3" ] || D=$(cd "$3" && pwd); mkdir -p "$1"; cd "$1"; export PYTHONDONTWRITEBYTECODE=1
python3 "$P/model/vox.py"                 # *.raw, meta.json: voxels and colours of every part, and how the parts stand on each other
node "$P/bricks.mjs" "Burj Khalifa" 955000 # out.json, final/: bricks, split into builds
node "$P/model/story.mjs"                 # story.json
node "$P/verify.mjs" whole; node "$P/verify.mjs" 0/1; node "$P/verify.mjs" format
[ -n "$2" ] || exit 0
GLOWBRICKS_DATA_DIR="$D" node "$P/import.mjs" "$2" $4
GLOWBRICKS_DATA_DIR="$D" node "$P/check.mjs" strict
node "$P/shots.mjs" "$2" shots
