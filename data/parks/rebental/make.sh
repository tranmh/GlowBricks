#!/bin/sh
# Makes the park again, from nothing to the saved builds and pictures:
#   sh make.sh <work folder> [<address of a server> <its data folder> [--replace]]
# out/ and final/ (45 MB) go to the work folder, pictures to its shots/. Without an address nothing is saved.
# --replace deletes all builds of this park on that server first (see import.mjs; the ids are listed in check.mjs). The park has no story. Needs dist/ of the repository.
set -e
P=$(cd "$(dirname "$0")" && pwd); [ -z "$3" ] || D=$(cd "$3" && pwd); mkdir -p "$1"; cd "$1"
node --max-old-space-size=8000 "$P/park.mjs"   # out/: exactly 1,000,000 bricks, split into builds
node --max-old-space-size=8000 "$P/finish.mjs" # final/: the same with the ids of the server, checked by the engine
node "$P/verify.mjs" whole; node "$P/verify.mjs" sections; node "$P/verify.mjs" format
[ -n "$2" ] || exit 0
GLOWBRICKS_DATA_DIR="$D" node "$P/import.mjs" "$2" $4
GLOWBRICKS_DATA_DIR="$D" node "$P/check.mjs" strict
node "$P/shots.mjs" "$2" shots
