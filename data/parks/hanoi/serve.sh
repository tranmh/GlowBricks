#!/bin/sh
# A private server with only this model: serve.sh <work folder of make.sh> <new data folder> [port]. Ends with Ctrl+C.
set -e
P=$(cd "$(dirname "$0")" && pwd); mkdir -p "$2/builds" "$2/stories"; D=$(cd "$2" && pwd); cp "$1"/final/*.json "$D/builds/"; cp "$1/story.json" "$D/stories/hanoi.json"
GLOWBRICKS_NO_OPEN=1 GLOWBRICKS_PORT="${3:-3896}" GLOWBRICKS_DATA_DIR="$D" exec node "$P/../../../dist/server/index.js"
