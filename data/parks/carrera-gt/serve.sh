#!/bin/bash
# private test server on port 3898 with only this model: serve.sh <scratch folder that holds gb/ (copy of dist)>
SP=$1; cd "$(dirname "$0")"; [ -f $SP/srv.pid ] && kill $(cat $SP/srv.pid) 2>/dev/null;  mkdir -p $SP/data/stories; ln -sfn "$PWD/final" $SP/data/builds; cp story.json $SP/data/stories/carrera-gt.json
cd $SP/gb; GLOWBRICKS_PORT=3898 GLOWBRICKS_DATA_DIR=$SP/data GLOWBRICKS_NO_OPEN=1 nohup node dist/server/index.js >$SP/srv.log 2>&1 & echo $! >$SP/srv.pid
for i in $(seq 100); do curl -sf localhost:3898/api/health && break; sleep .5; done; echo
