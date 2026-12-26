#!/bin/sh
# Makes the park again, from nothing to the saved builds, story and pictures:
#   sh make.sh <work folder> [<address of a server> <its data folder> [--replace]]
# v.raw (83 MB), meta.json, out.json, final/ (65 MB) and story.json go to the work folder, pictures to its shots/. Without an address nothing is saved.
# --replace deletes the story and all builds of this park on that server first (see import.mjs). Needs dist/ of the repository and 3 GB of memory; about 1 minute. LOST=1 lists the bricks that nothing holds in lost.txt.
set -e
P=$(cd "$(dirname "$0")" && pwd); [ -z "$3" ] || D=$(cd "$3" && pwd); mkdir -p "$1"; cd "$1"
[ -z "$D" ] || export GLOWBRICKS_DATA_DIR="$D"
node "$P/vox.mjs"                             # v.raw, meta.json: the voxels and their colours
node --max-old-space-size=6000 "$P/build.mjs" # out.json, final/: bricks, split into builds
node "$P/story.mjs"                           # story.json and the child, checked by the engine
node "$P/holes.mjs"; node "$P/verify.mjs" whole; node "$P/verify.mjs" sections; node "$P/verify.mjs" format
[ -n "$2" ] || exit 0
node "$P/import.mjs" "$2" $4
node "$P/check.mjs" strict
node "$P/shots.mjs" "$2" shots
