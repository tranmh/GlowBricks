#!/bin/bash
# test server with its own data folder, and pictures: round.sh <temporary folder> 0:8,1:7
D=$1/gb-data; cd "$(dirname "$0")"; mkdir -p $D/builds $D/stories $D/bricks; rm -f $D/builds/glowropa-*.json; cp final/*.json $D/builds/; cp story.json $D/stories/glowropa.json
GLOWBRICKS_PORT=3877 GLOWBRICKS_DATA_DIR=$D GLOWBRICKS_NO_OPEN=1 node ../../../dist/server/index.js >$1/srv.log 2>&1 & S=$!
for i in $(seq 100); do curl -sf localhost:3877/api/health >/dev/null && break; sleep .3; done
A=(${2//,/ }); H=$(( (${#A[@]}+1)/2 )); j(){ local IFS=,; echo "$*"; }; timeout 170 node shots.mjs http://127.0.0.1:3877/ $(j "${A[@]:0:$H}") gpu & P1=$!; [ ${#A[@]} -gt 1 ] && timeout 170 node shots.mjs http://127.0.0.1:3877/ $(j "${A[@]:$H}") gpu & P2=$!; wait $P1 $P2; kill $S
python3 - $2 <<'P'
import sys; from PIL import Image
n=[a.replace(':','-') for a in sys.argv[1].split(',')]
for k in range(0,len(n),4):
    s=Image.new('RGB',(1600,900))
    for i,f in enumerate(n[k:k+4]): s.paste(Image.open(f'shots/s{f}.jpg').resize((800,450)),(i%2*800,i//2*450))
    s.save(f'shots/sheet{k//4}.jpg')
P
