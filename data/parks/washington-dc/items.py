# ---- trees, cars and people: small builds that stand on studs
items=[]; used=np.zeros((NX,NY),bool); GL=C('#69a84b',stud=1); STUDS=np.array([0]+[p.get('stud',0) for p in PAL[1:]]+[0]*(256-len(PAL)))
top=lambda i,j:V[i,j,L[i,j]-1]
def tree(x,y,big,kind):
    n=4 if big else 2; i,j=int(round(x-n/2)),int(round(y-n/2))
    if i<0 or j<0 or i+n>NX or j+n>NY or i//128!=(i+n-1)//128 or j//128!=(j+n-1)//128: return False
    q=(slice(i,i+n),slice(j,j+n))
    if used[q].any(): return False
    t=(slice(i+1,i+3),slice(j+1,j+3)) if big else (slice(i,i+1),slice(j,j+1)); z=L[t]
    if (z!=z.flat[0]).any() or road[t].any() or water[t].any() or bmask[t].any() or rail[t].any() or deck[t].any(): return False
    z=int(z.flat[0]); h=9 if big else 6 if kind=='tanne1' else 5; k=4 if big else 2
    if V[t][...,z:z+k].any() or V[q][...,z+k:z+h].any(): return False
    a=V[t]; s=a[...,z-1]; s[STUDS[s]==0]=DIRT; used[q]=True; items.append((kind,i,j,z,0)); return True
tb=paint(shape([e for e in AREA if e['id']==26755238][0])[0]); near=tb.copy()
for _ in range(3): near=blur(near.astype(float),6)>.01
near&=~tb; cnt=dict(big=0,small=0,cherry=0)
def plant(x,y,p):
    i,j=int(x),int(y)
    if not(0<=i<NX and 0<=j<NY): return
    if near[i,j]: k=tree(x,y,False,'kirsche'+str(rng.integers(1,3))); cnt['cherry']+=k; return
    if rng.random()<p and tree(x,y,True,'baum'+str(rng.integers(1,4))): cnt['big']+=1
    elif tree(x,y,False,('tanne1' if rng.random()<.07 else 'busch'+str(rng.integers(1,4)))): cnt['small']+=1
N=[cell(e['lon'],e['lat']) for e in TREE if e['type']=='node']; rng.shuffle(N)
for x,y in N: plant(x,y,.8 if green[min(NX-1,max(0,int(x))),min(NY-1,max(0,int(y)))] else .15)
for e in TREE:
    if e['type']=='way':
        p=pts(e['geometry'])
        for a,b in zip(p,p[1:]):
            n=int(math.hypot(b[0]-a[0],b[1]-a[1])/4)+1
            for k in range(n): plant(a[0]+(b[0]-a[0])*k/n,a[1]+(b[1]-a[1])*k/n,.5)
print('mapped trees',cnt)
cand=np.nonzero(near&land&~busy&~bmask); o=rng.permutation(len(cand[0]))
for k in o[:2600]: plant(cand[0][k]+1,cand[1][k]+1,0)
cand=np.nonzero(wood&land&~busy&~bmask); o=rng.permutation(len(cand[0]))
for k in o[:len(o)//7]: plant(cand[0][k]+1,cand[1][k]+1,.6)
mx,my=XY['monument']; open_=(abs(Y-my)<26)|((abs(X-XY['white'][0])<40)&(Y<XY['white'][1])&(Y>my))
cand=np.nonzero(green&~lawn&land&~busy&~bmask&~open_); o=rng.permutation(len(cand[0]))
for k in o[:len(o)//60]: plant(cand[0][k]+1,cand[1][k]+1,.4)
cand=np.nonzero(lawn&land&~busy&~bmask&~open_); o=rng.permutation(len(cand[0]))
for k in o[:len(o)//45]: plant(cand[0][k]+1,cand[1][k]+1,.3)
cars=0; I,J=np.nonzero(road&land&~deck&~rim); gx=blur(road.astype(float),0)
for k in rng.permutation(len(I)):
    if cars>=4600: break
    i,j=int(I[k]),int(J[k]); ew=road[max(0,i-5):i+6,j].sum()>=road[i,max(0,j-5):j+6].sum(); q=(slice(i,i+2),slice(j,j+1)) if ew else (slice(i,i+1),slice(j,j+2))
    if i+2>NX or j+2>NY or i//128!=(i+1)//128 or j//128!=(j+1)//128 or used[max(0,i-1):i+3,max(0,j-1):j+3].any() or not road[q].all() or water[q].any() or bmask[q].any(): continue
    if 352<i<462 and 423<=j<=427: continue # free for the bus
    z=int(L[i,j])
    if (L[q]!=z).any() or V[q][...,z:z+3].any() or (V[q][...,z-1]==LINE).any(): continue
    V[q][...,z-1]=ASPH_S; used[q]=True; items.append(('auto'+str(int(rng.integers(1,7))),i,j,z,1 if ew else 0)); cars+=1
ppl=0; I,J=np.nonzero(foot&green&land&~road&~bmask&~rim)
w=np.exp(-abs(J-my)/50.)*(I<XY['capitol'][0])+.12; o=rng.choice(len(I),size=min(len(I),9000),replace=False,p=w/w.sum())
for k in o:
    if ppl>=4200: break
    i,j=int(I[k]),int(J[k]); z=int(L[i,j])
    if used[i,j] or V[i,j,z:z+3].any(): continue
    V[i,j,z-1]=C('#dccfb2',stud=1); used[i,j]=True; items.append(('mensch'+str(int(rng.integers(1,7))),i,j,z,0)); ppl+=1
print('trees',cnt,'cars',cars,'people',ppl,round(time.time()-T0,1),'s')
assert len(PAL)<256
V.transpose(2,1,0).tofile('v.raw'); json.dump(dict(pal=PAL,dim=[NX,NY,NZ],items=items,L={k:v for k,v in G.items()},xy=XY,xt=XT),open('meta.json','w'))
tz=NZ-1-(V[:,:,::-1]>0).argmax(2); print('voxels',int((V>0).sum()),'colours',len(PAL)-1,'top',tz.max())
rgb=np.array([[0,0,0]]+[[int(p['color'][i:i+2],16) for i in(1,3,5)] for p in PAL[1:]],float); im=rgb[np.take_along_axis(V,tz[:,:,None],2)[:,:,0]]
for k,i,j,z,r in items:
    if k[:4] in('baum','busc','kirs','tann'): n=4 if k[:4]=='baum' else 2; im[i:i+n,j:j+n]=(255,170,200) if k[0]=='k' else (50,110,45)
g=np.gradient(tz.astype(float),axis=0)+np.gradient(tz.astype(float),axis=1); im*=np.clip(1-.04*g,.5,1.3)[...,None]; Image.fromarray(im.clip(0,255).astype(np.uint8).transpose(1,0,2)[::-1]).save('top.png'); print(round(time.time()-T0,1),'s')
