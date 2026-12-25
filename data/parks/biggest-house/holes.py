# cells of the model without a brick; also writes b.npy, the house as it is really built
import numpy as np,json
m=json.load(open('meta.json'));W=np.load('w.npy');o=json.load(open('out.json'));B=np.zeros(W.shape,np.uint8);g=lambda i:json.load(open(f'final/{i}.json'));n=0;bad=0
for v in o.values():
    if 'lo' not in v: continue
    for t in g(v['id'])['pieces']:
        for p in g(t['build'])['pieces']:
            a,b=map(int,p['brick'].split('-')[1].split('x'))
            if p.get('rot'):a,b=b,a
            x,y,z=[v['lo'][k]+t['pos'][k]+p['pos'][k]-(m['o'][k] if k<2 else 0) for k in range(3)];B[x:x+a,y:y+b,z]+=1;n+=1
M=(W>0)&(B==0);print('bricks',n,'double or wrong',int(((B>1)|((B>0)&(W==0))).sum()),'missing cells',int(M.sum()))
H={}
for x,y,z in np.argwhere(M):H.setdefault((x//32,y//19,z//27),[]).append((int(x),int(y),int(z),m['pal'][W[x,y,z]]['color']))
for k,l in sorted(H.items(),key=lambda q:-len(q[1]))[:16]:print(len(l),l[0],l[-1])
np.save('b.npy',np.where(B>0,W,0))
