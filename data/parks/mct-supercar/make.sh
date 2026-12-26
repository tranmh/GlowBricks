#!/bin/sh
# Makes the park again, from nothing to the saved builds, story and pictures:
#   sh make.sh <work folder> [<address of a server> <its data folder> [--replace]]
# *.raw, meta.json, out.json, final/ (16 MB) and story.json go to the work folder, pictures to its shots/. Without an address nothing is saved.
# The car has exactly 970,000 bricks. --replace deletes the story and all builds of this park on that server first (see import.mjs).
# Needs dist/ of the repository, python3 with numpy and Pillow, and the font DejaVu Sans Bold or Liberation Sans Bold.
set -e
P=$(cd "$(dirname "$0")" && pwd); [ -z "$3" ] || D=$(cd "$3" && pwd); mkdir -p "$1"; cd "$1"; export PYTHONDONTWRITEBYTECODE=1
python3 "$P/vox.py"                       # *.raw, meta.json: the voxels of every part, and the colours
node "$P/build.mjs"                       # final/, out.json: bricks, split into builds
node "$P/story.mjs"                       # story.json, checked by the engine
node "$P/verify.mjs" whole; node "$P/verify.mjs" builds; node "$P/verify.mjs" format
[ -n "$2" ] || exit 0
GLOWBRICKS_DATA_DIR="$D" node "$P/import.mjs" "$2" $4
GLOWBRICKS_DATA_DIR="$D" node "$P/check.mjs" strict
node "$P/shots.mjs" "$2" shots
