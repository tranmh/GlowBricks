#!/bin/bash
# rebuild for the test server and take pictures: round.sh 0:8,1:7
SP=/tmp/claude-1000/s/689136293094/scratchpad; cd "$(dirname "$0")"; ./make.sh $SP/gb | grep -E "MODEL|problems|WHOLE|bad" ; kill $(cat $SP/gb/srv.pid); sleep 1; cp story.json $SP/data/stories/das-alte-rom.json
cd $SP/gb; GLOWBRICKS_PORT=3899 GLOWBRICKS_DATA_DIR=$SP/data GLOWBRICKS_NO_OPEN=1 nohup node dist/server/index.js > srv.log 2>&1 & echo $! > $SP/gb/srv.pid; for i in $(seq 60); do curl -sf localhost:3899/api/health >/dev/null && break; sleep .5; done
cd "$(dirname "$0")" 2>/dev/null; cd /home/tranmh/work/GlowBricks/data/parks/rom; timeout 100 node shots.mjs http://127.0.0.1:3899/ $1 gpu | grep -iE "err|scene 13" 
python3 - $1 <<'P'
import sys; from PIL import Image
n=[a.replace(':','-') for a in sys.argv[1].split(',')]
for k in range(0,len(n),4):
    s=Image.new('RGB',(1600,900))
    for i,f in enumerate(n[k:k+4]): s.paste(Image.open(f'shots/s{f}.jpg').resize((800,450)),(i%2*800,i//2*450))
    s.save(f'shots/sheet{k//4}.jpg')
P
