# the whole car from the finished files, independent of build.mjs: overlaps between all parts, and whether every part hangs together
import json,numpy as np
o=json.load(open('out.json')); occ=np.zeros((256,640,300),np.uint8); n=over=0; groups={}
for name,p in o['parts'].items(): groups.setdefault(p['group'],[]).append(p)
for g,ps in groups.items():
    own=np.full((256,640,300),-1,np.int32); tile=[]; k=0
    for p in ps:
        r=json.load(open(f"final/{p['id']}.json")); kids=[(json.load(open(f"final/{q['build']}.json")),q['pos']) for q in r['pieces']] if 'build' in r['pieces'][0] else [(r,[0,0,0])]
        for b,a in kids:
            for q in b['pieces']:
                f,s=q['brick'].split('-'); w,d=map(int,s.split('x')); 
                if q.get('rot'): w,d=d,w
                x,y,z=(p['lo'][i]+a[i]+q['pos'][i] for i in range(3)); c=own[x:x+w,y:y+d,z]; assert c.size==w*d; over+=int((c>=0).sum())+int(occ[x:x+w,y:y+d,z].sum()); c[...]=k; occ[x:x+w,y:y+d,z]=1; tile.append(f=='tile'); k+=1
    n+=k; t=np.array(tile); lo=own[:,:,:-1].ravel(); hi=own[:,:,1:].ravel(); m=(lo>=0)&(hi>=0); lo,hi=lo[m],hi[m]; m=~t[lo]; lo,hi=lo[m],hi[m]; lab=np.arange(k)
    while True: # smallest label along the studs
        old=lab.copy(); q=np.minimum(lab[lo],lab[hi]); np.minimum.at(lab,lo,q); np.minimum.at(lab,hi,q); lab=lab[lab]
        if (lab==old).all(): break
    bottom=np.argwhere(own>=0)[:,2].min(); base=np.unique(lab[own[:,:,bottom][own[:,:,bottom]>=0]]); print(g,k,'not held',int((~np.isin(lab,base)).sum()),flush=True)
print('TOTAL',n,'overlaps',over)
