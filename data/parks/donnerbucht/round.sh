#!/bin/bash
# test server with its own data folder, and pictures: round.sh <temporary folder> 0:8,1:7 [gpu]
D=$1/gb-data; PORT=${PORT:-3877}; cd "$(dirname "$0")"; mkdir -p shots $D/builds $D/stories $D/bricks; rm -f $D/builds/donnerbucht-*.json; cp final/*.json $D/builds/; cp story.json $D/stories/donnerbucht.json
GLOWBRICKS_PORT=$PORT GLOWBRICKS_DATA_DIR=$D GLOWBRICKS_NO_OPEN=1 node ../../../dist/server/index.js >$1/srv.log 2>&1 & S=$!; trap "kill $S" EXIT
for i in $(seq 100); do curl -sf --noproxy '*' localhost:$PORT/api/health >/dev/null && break; sleep .3; done
node shots.mjs http://127.0.0.1:$PORT/ $2 $3; A=(${2//,/ }); F=(); for a in "${A[@]}"; do F+=(shots/s${a/:/-}.jpg); done
for ((k=0;k<${#F[@]};k+=4)); do python3 sheet.py shots/sheet$((k/4)).jpg "${F[@]:k:4}"; done
