# builds everything and restarts a private test server with only Athens in it: bash test.sh <scratch folder>
set -e; S=$1; mkdir -p $S/shots; node --max-old-space-size=8000 build.mjs; node story.mjs
[ -f $S/pid ] && kill $(cat $S/pid) 2>/dev/null && sleep 1 || true
rm -rf $S/data; mkdir -p $S/data/{builds,stories,bricks}; cp final/*.json $S/data/builds/; cp story.json $S/data/stories/das-alte-athen.json
cd /home/tranmh/work/GlowBricks; GLOWBRICKS_PORT=3877 GLOWBRICKS_DATA_DIR=$S/data nohup node dist/server/index.js >$S/server.log 2>&1 </dev/null & echo $! >$S/pid
for i in $(seq 100); do curl -s -o /dev/null http://127.0.0.1:3877/ && break; sleep .3; done; cat $S/server.log | tail -3
