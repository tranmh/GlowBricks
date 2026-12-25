#!/bin/bash
# private test server on port 3897 with only this model: serve.sh <scratch folder that holds gb/ (copy of dist)>
SP=$1; cd "$(dirname "$0")"; [ -f $SP/srv.pid ] && kill $(cat $SP/srv.pid) 2>/dev/null; rm -rf $SP/data; mkdir -p $SP/data/stories; ln -s "$PWD/final" $SP/data/builds; cp story.json $SP/data/stories/frankfurt-skyline.json
cd $SP/gb; GLOWBRICKS_PORT=3897 GLOWBRICKS_DATA_DIR=$SP/data GLOWBRICKS_NO_OPEN=1 nohup node dist/server/index.js >$SP/srv.log 2>&1 & echo $! >$SP/srv.pid
for i in $(seq 100); do curl -sf localhost:3897/api/health && break; sleep .5; done; echo
