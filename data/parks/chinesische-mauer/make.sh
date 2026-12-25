# model -> bricks -> checks -> test server on port 3899; ./make.sh <scratch folder> <shots>
set -e
SP=$1; python3 vox.py; node --max-old-space-size=8000 build.mjs > build.log 2>&1; grep -E "natural|MODEL" build.log | cut -c1-120
node verify.mjs & node story.mjs & wait
[ -f $SP/srv.pid ] && kill $(cat $SP/srv.pid) && sleep 1
rm -rf $SP/srv; mkdir -p $SP/srv/builds $SP/srv/stories; cp final/*.json $SP/srv/builds/; cp story.json $SP/srv/stories/chinesische-mauer.json
D=$PWD; cd ../../..; GLOWBRICKS_PORT=3899 GLOWBRICKS_DATA_DIR=$SP/srv nohup node dist/server/index.js > $SP/srv.log 2>&1 & echo $! > $SP/srv.pid
cd $D; for i in $(seq 60); do curl -sf localhost:3899/api/health >/dev/null && break; sleep .5; done; node shots.mjs http://127.0.0.1:3899/ $2 gpu
