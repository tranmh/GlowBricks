#!/bin/sh
# A private server with only Athens in it, without an import: sh test.sh <work folder of make.sh> <new data folder> [port]. Ends with Ctrl+C.
set -e
P=$(cd "$(dirname "$0")" && pwd); mkdir "$2"; D=$(cd "$2" && pwd); mkdir "$D/builds" "$D/stories"; cp "$1"/final/*.json "$D/builds/"; cp "$1/story.json" "$D/stories/das-alte-athen.json"
GLOWBRICKS_NO_OPEN=1 GLOWBRICKS_PORT="${3:-3877}" GLOWBRICKS_DATA_DIR="$D" exec node "$P/../../../dist/server/index.js"
