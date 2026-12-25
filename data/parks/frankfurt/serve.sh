#!/bin/sh
# A private server with only this model: serve.sh <work folder of make.sh> <new data folder> [port]. Ends with Ctrl+C.
set -e
P=$(cd "$(dirname "$0")" && pwd); mkdir -p "$2"; D=$(cd "$2" && pwd); cd "$1"; GLOWBRICKS_DATA_DIR="$D" node "$P/write.mjs"
GLOWBRICKS_NO_OPEN=1 GLOWBRICKS_PORT="${3:-3897}" GLOWBRICKS_DATA_DIR="$D" exec node "$P/../../../dist/server/index.js"
