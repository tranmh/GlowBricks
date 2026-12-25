#!/bin/bash
# own server with this model only: try.sh <folder> <scene:time,...>
D=$1/data; rm -rf "$1/data"; mkdir -p $D/builds $D/stories; cp final/*.json $D/builds/; cp story.json $D/stories/korallenriff-bei-australien.json
GLOWBRICKS_PORT=3877 GLOWBRICKS_DATA_DIR=$D GLOWBRICKS_NO_OPEN=1 node /home/tranmh/work/GlowBricks/dist/server/index.js > $1/srv.log 2>&1 & P=$!
for i in $(seq 100); do curl -s -o /dev/null http://127.0.0.1:3877/ && break; sleep .2; done
timeout ${3:-85} node shots.mjs http://127.0.0.1:3877/ $2 gpu $1; kill $P
