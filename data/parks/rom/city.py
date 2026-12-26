# ==== walls, water, houses, gardens and life
from marks import *
# ---- the wall of Aurelian with towers and gates
def citywall(pts,h=16,step=30,towers=True,river=False):
    pts=[tuple(map(float,p)) for p in pts]; d,s,e=line(pts,4); m=(d<2)&~water; m&=~occ_l; T=np.zeros((NX,NY),int); T[m]=(np.round(noise(40,1)*0+0)+L)[m]+h; c=np.where((s.astype(int)//6)%2==0,BRICK[0],BRICK[1]).astype(np.uint8)
    UT,UL=U(T),U(L)
    for k in range(int(UT.max())): q=m&(k<UT)&(k>=UL); V[q,k]=np.where(k==UT-1,TRAV3,np.where((k-UL)%10==9,TRAV3,c))[q]
    o=m&(d>=1)&(e>0)
    for i,j in zip(*np.nonzero(o)): V[i,j,at(T[i,j],T[i,j]+(3 if s[i,j]%4<2 else 1))]=BRICK[0]
    occ[grow8(m,2)]=True; tot=s[m].max() if m.any() else 0
    if towers:
        p=np.array(pts); l=np.r_[0,np.cumsum(np.hypot(*np.diff(p,axis=0).T))]
        for a in np.arange(step/2,l[-1],step):
            x,y=np.interp(a,l,p[:,0]),np.interp(a,l,p[:,1])
            if water[int(min(x,NX-1)),int(min(y,NY-1))] or min(math.hypot(x-g[0],y-g[1]) for g in GATES.values())<18 or occ_l[int(x)-5:int(x)+5,int(y)-5:int(y)+5].any(): continue
            tower(int(x),int(y),h+8)
def tower(x,y,h):
    z=int(L[x-4:x+4,y-4:y+4].min()); A=arr(10,10,h+50); M=np.zeros((10,10),bool); M[1:9,1:9]=True; zt=int(L[x-4:x+4,y-4:y+4].max())-z+h; block(A,M,0,zt,BRICK[0],win=False); windows(A,M,zt-7,every=3,h=3,lit=.4); A[:,:,at(zt-1)][M]=TRAV3
    if rng.random()<.6: hipmask(A,M,zt,ch(TILE),1)
    else: e=M&~shrink(M); i,j=np.indices(M.shape); fill(A,e,zt,zt+1,BRICK[0]); fill(A,e&((i+j)%4<2),zt+1,zt+3,BRICK[0])
    put(A,x,y,z,mark=2)
def gate(x,y,ew,two=False): # ew: the road runs from east to west
    w=30 if two else 24; A=arr(w+4,14,50); z=int(np.median(L[x-3:x+3,y-3:y+3])); m=w//2+2; x_,y_=grid(w+4,14)
    A[2:w+2,3:11,at(0,22)]=TRAV
    for o in((-5,5) if two else (0,)):
        for u in range(-3,3): A[m+o+u,:,at(0,9+2*math.sqrt(max(0,9-(u+.5)**2)))]=0
    for k in range(6,w-2,3): A[k,3,at(16,19)]=LIT; A[k,10,at(16,19)]=LIT
    A[2:w+2,3:11,at(21)]=TRAV3; A[2:w+2,3,at(22)]=TRAV; [A.__setitem__((slice(k,k+2),3,at(23,25)),TRAV) for k in range(2,w+1,4)]
    for s in(-1,1): r=np.hypot(x_-s*(w/2-3),y_); t=r<5.2; fill(A,t,0,30,BRICK[0]); fill(A,t,29,30,TRAV3); e=t&(r>=4); i,j=np.indices(t.shape); fill(A,e,30,31,BRICK[0]); fill(A,e&((i+j)%4<2),31,33,BRICK[0]); windows(A,t,20,every=3,h=3,lit=.6); fill(A,t&(r>=4.2),12,13,TRAV3)
    if ew: A=np.rot90(A,1)
    h=9; q=(slice(max(0,x-A.shape[0]//2),x+A.shape[0]//2),slice(max(0,y-A.shape[1]//2),y+A.shape[1]//2)); V[q][:,:,U(z):]=0; B=V[q][:,:,:U(z)]; f=(B==0)&(np.arange(U(z))[None,None,:]>=U(L[q])[:,:,None]); B[f]=TRAV3; put(A,x,y,z,mark=2); return z
occ_l=np.zeros((NX,NY),bool)
for k in('castra','cest','castr','carac'): a0,a1,b0,b1,_,_=PL[k]; occ_l[a0:a1,b0:b1]=k!='castra' and k!='carac'
citywall(WALL); citywall(WALL2)
for n,(x,y) in GATES.items(): gate(x,y,n in('Tiburtina','Praenestina','Asinaria','Aurelia'),n in('Flaminia','Appia','Praenestina','Ostiensis'))
occ|=line(WALL,8)[0]<4
# ---- quays
qy=grow8(water,1)&~water&~occ&intown
# ---- bridges
def bridge(run,along,fix,wide=7,rise=6,wood=False,h2=None): # run: first and last cell over the water
    a0,a1=run[0]-7,run[1]+8; n=a1-a0; k=max(1,round((run[1]-run[0])/9)); sp=(run[1]-run[0]+1)/k; c1,c2=(WOOD,WOOD2) if wood else (TRAV,TRAV2)
    for a in range(a0,a1):
        i0=a-run[0]; up=min(a-a0,a1-1-a); zd=G+min(rise,int(up*.9)+1); over_=run[0]<=a<=run[1]; u=(i0+.5)%sp-sp/2
        for b in range(wide):
            x,y=(a,fix+b-wide//2) if along=='x' else (fix+b-wide//2,a); e=b in(0,wide-1); lo=0
            if over_:
                r=sp/2-1.2
                if abs(u)<r: lo=max(W,zd-3-(1-math.sqrt(1-(u/r)**2))*6) if not wood else zd-2
                if wood and abs(u)<r: lo=zd-2
                V[x,y,at(W,zd)]=0 if not over_ else V[x,y,at(W,zd)]; V[x,y,at(lo,zd)]=c1
            else: V[x,y,at(min(G,L[x,y]),zd)]=c1
            V[x,y,at(zd-1)]=c1 if e else (WOOD2 if wood else PAVE[(a//2)%2]); V[x,y,at(zd,zd+8)]=0
            if e: V[x,y,at(zd)]=c2; V[x,y,at(zd+1)]=c2 if (a%4==0) else 0
            occ[x,y]=True
        if not wood and not over_: pass
def runs(m): d=np.diff(np.r_[0,m.astype(int),0]); return [(int(a),int(b)-1) for a,b in zip(np.nonzero(d==1)[0],np.nonzero(d==-1)[0]) if b-a>8]
def across(y,**k):
    for r in runs(water[:,y-3:y+4].any(1)): bridge(r,'x',y,**k)
for y in(610,520,350,235): across(y)
across(300,wood=True); across(418)
for r in runs(water[247:254,680:780].any(0)): bridge((r[0]+680,r[1]+680),'y',250)
# ---- Tiber Island, a ship of stone
bow=island&~shrink(island); V[:,:,at(0,G)][island]=TRAV3
for z in(G,G+1): V[:,:,at(z)][bow]=TRAV if z==G else MARB
V[:,:,at(G-1)][shrink(island)]=FORUM
br_=lambda x,y,a:not V[x-a:x+a,y-a:y+a,at(G+2,G+4)].any()
put(obelisk(26,MARB),281,418+9 if V[281,418,at(G+5)].any() else 418,G); put(temple(9,13,11,4,5,pod=4,peri=False,roof=TILE[2]),293,403,G,over=False); A=arr(14,10,30); M=np.zeros((14,10),bool); M[1:13,1:9]=True; block(A,M,0,12,STUC[1]); hipmask(A,M,12,TILE[0],1); put(A,267,435,G,over=False)
# ---- aqueducts: the water runs at the same height everywhere
def aqueduct(pts,z=G+36,tone=(BRICK[0],TRAV3)):
    d,s,e=line(pts,4); m=(d<1.6); g=np.minimum(L,z-4); u=s%7-3.5; tier=g+0
    for k,zz in rise(G,z+2):
        h=z-zz; low=(z-g)>26; mid=z-15
        q=m&(zz>=g)&(V[:,:,k]==0); a1=(np.abs(u)<2.2)&(zz<z-4-(2.2-np.sqrt(np.clip(2.2**2-u*u,0,None)))*2)&((zz>=mid+1)|~low); a2=(np.abs(u)<2.2)&low&(zz<mid-2-(2.2-np.sqrt(np.clip(2.2**2-u*u,0,None)))*2); solid=(z-g)<9
        q&=~((a1|a2)&~solid); q&=~((d<.7)&(int(zz)>z)); c=np.where(zz>=z,np.where(d<.7,POOL2,tone[1]),np.where((int(zz)==z-3)|(low&(int(zz)==mid)),tone[1],tone[0])); V[q,k]=c[q]
    occ[m&((np.abs(u)>=2.2))]=True; occ[m]=True
aqueduct([(1023,392),(992,392),(945,340),(860,318),(700,318),(673,330)]); aqueduct([(1023,612),(992,612),(940,660),(890,700),(872,716)],G+34,(TRAV2,TRAV3))
for x,y,z in((666,330,G+28),(872,718,0)): 
    A=arr(12,12,20); M=np.zeros((12,12),bool); M[1:11,1:11]=True; h=G+38-z if z else G+36-int(L[x,y]); A=arr(12,12,h+12); block(A,M,0,h,TRAV2,win=False); A[4:8,1,at(2,9)]=POOL2; hipmask(A,M,h,TILE[1],1); put(A,x,y,z or L[x,y])
lot(); print('walls and water')
# ---- houses
def cord(A,x0,x1,y,z): 
    for i in range(x0,x1): A[i,y,at(z)]=WOOD2; 
def house(w,d,kind,st=4): # front to the south; one cell of margin around it
    H_=st*6+(1 if kind!='domus' else 0); A=arr(w+4,d+4,H_+18); M=np.zeros((w+4,d+4),bool); M[2:w+2,2:d+2]=True; tone=TILE[int(rng.choice(5,p=[.32,.25,.18,.1,.15]))]; wall=ch(STUC+[STUC[0],STUC[1],STUC[5],BRICK[0]]); base=ch([BRICK[0],BRICK[0],TRAV2,wall,POMP]); lit=.22
    Q=np.zeros_like(M)
    if kind=='domus':
        H_=8; c=w//2+2; Q[c-2:c+3,6:11]=True
        if d>=22: Q[5:w-1,d-8:d-2]=True
        block(A,M&~Q,0,H_,wall,8,lit=.35,band=TRAV2); hipmask(A,M&~Q,H_,tone,1,cap=4); A[Q,at(0,H_)]=0; A[Q,0]=FORUM; A[c-1:c+2,7:10,0]=POOL
        if d>=22: A[5:w-1,d-8:d-2,0]=GRASS[0]; A[c-1:c+2,d-6:d-4,0]=POOL2; A[6,d-7,at(1,5)]=CYP[0]; A[w-3,d-4,at(1,5)]=CYP[0]; A[5:w-1,d-3,at(1,3)]=np.where(np.arange(5,w-1)%2,PINE[1],0)[:,None]
        A[c-1:c+2,2,at(0,6)]=WOOD2; A[c-2,2,at(0,6)]=MARB; A[c+2,2,at(0,6)]=MARB; return A
    if kind=='villa':
        H_=9; Q[7:w-3,7:d-3]=True; Q[8:w-4,2:9]=True; block(A,M&~Q,0,H_,ch([STUC[5],STUC[0],GIALLO]),9,lit=.4); hipmask(A,M&~Q,H_,tone,1); A[Q,at(0,H_)]=0; A[Q,0]=GRASS[1]; c=w//2+2; e=d//2+2; A[c-3:c+3,e-3:e+4,0]=POOL; A[c-1:c+1,e-1:e+1,at(0,3)]=MARB; 
        for i in(8,w-5):
            for j in range(9,d-4,5): A[i,j,at(1,12)]=CYP[i%2]; 
        A[8:w-4,2,at(1,3)]=PINE[1]; A[c-1:c+1,2,at(1,3)]=0; return A
    shaft=kind=='big' and w>=17 and d>=15
    if shaft: c=w//2+2; e=d//2+2; Q[c-2:c+2,e-2:e+2]=True
    if kind=='corner': Q[w//2+3:w+2,d//2+3:d+2]=True
    if kind=='poor':
        h1=min(3,st-1)*6; block(A,M,0,h1,BRICK[int(rng.integers(3))],6,lit=.15); block(A,M,h1,H_-h1,wall,6,lit=.25)
        fill(A,M,H_-1,H_,TRAV3); e=M&~shrink(M); fill(A,e,H_,H_+1,wall)
        for _ in range(4): i,j=int(rng.integers(4,w)),int(rng.integers(4,d)); A[i,j,at(H_)]=AMPH; A[i,j,at(H_+1,H_+3)]=PLANE[0]
        if w>9: A[4:8,d-3:d+1,at(H_,H_+5)]=wall; m=np.zeros_like(M); m[4:8,d-3:d+1]=True; hipmask(A,m,H_+5,tone,0)
        A[w-1,4,at(H_,H_+5)]=WOOD; A[w-1,d-1,at(H_,H_+5)]=WOOD; A[w-1,4:d,U(H_+4):U(H_+4)+(2 if d>12 else 1)]=WOOD2 # two layers where one brick is too short
        for j in range(6,d-2,3): A[w-1,j,at(H_+2,H_+4)]=ch([TOGA,TOGA]+TUN); A[w-1,j,at(H_+1)]=0
    else:
        N=M&~Q; block(A,N,0,H_,wall,6,first=base,lit=lit,band=TRAV2)
        if kind=='store': hipmask(A,N,H_,tone,1,gable='x')
        else: hipmask(A,N,H_,tone,1)
        A[Q,at(0,H_)]=0; A[Q,0]=FORUM
        if shaft: A[c-1:c+1,e-1:e+1,0]=POOL
    # shops with awnings, front and back
    y=2
    for k,i in enumerate(range(4,w-1,5)):
        if kind=='corner' and i>w//2+20: break
        A[i:i+3,y,at(0,4)]=LIT if rng.random()<.3 else DARK
        if rng.random()<.55: A[i-1:i+4,y-1:y+1,at(4)]=ch(AWN)
        if rng.random()<.35: A[i,y-1,at(0,2)]=ch(SHERD+[AMPH,WOOD])
    if kind in('big','corner') and st>=4 and rng.random()<.7:
        a,b=3,w+1; A[a:b,1:3,at(12)]=WOOD; A[a:b,1,at(13)]=WOOD2
    if kind=='slim' and rng.random()<.5: A[4:7,1:3,at(12)]=WOOD; A[4:7,1,at(13)]=WOOD2; A[5,1,at(14)]=PLANE[1]
    return A
def free(x,y,w,d): return not (occ[x:x+w,y:y+d].any())
for q in(box(508,672,266,300),box(396,466,388,464),box(596,664,404,464),box(352,418,600,692)): m=q&~occ&~water; K[m]=FORUM2; V[X.astype(int)[m],Y.astype(int)[m],U(L[m])-1]=FORUM2; occ|=q
q=box(638,668,588,620)&~occ; SQ=q.copy(); K[q]=FORUM2; V[X.astype(int)[q],Y.astype(int)[q],U(L[q])-1]=FORUM2; occ|=q # the small square in the Subura
houses={}; nh=0
def place(x,y,w,d,rot):
    """a house on w x d cells from (x,y), its front to the south (0), east (1), north (2) or west (3)"""
    global nh
    z0,z1=int(L[x:x+w,y:y+d].min()),int(L[x:x+w,y:y+d].max())
    if z1-z0>14: return False
    a,b=(w,d) if rot%2==0 else (d,w); hill=z1>G+12; r=rng.random(); far=not intown[x,y]
    if far: k='villa' if min(a,b)>=22 else 'domus' if a>=13 and b>=14 else 'store'; st=2
    elif min(a,b)>=24: k='villa'; st=2
    elif a>=13 and b>=14 and r<(.45 if hill else .16): k='domus'; st=1
    elif a>=16 and b>=13: k='big' if r<.8 else 'corner'; st=int(rng.integers(3,6 if hill else 7))
    elif a>=11 and b>=11 and r<.5: k='poor'; st=int(rng.integers(3,6))
    else: k='slim'; st=int(rng.integers(2,6))
    A=house(a,b,k,st); 
    if z1>z0:
        q=(slice(x,x+w),slice(y,y+d))
        for l in range(U(z0),U(z1)): V[q][U(L[q])<=l,l]=TUFF
    put(A,x+w//2+0,y+d//2+0,z1,rot,mark=0) if False else None
    B=np.rot90(A,rot,(0,1)); v=V[x-2:x-2+B.shape[0],y-2:y-2+B.shape[1],U(z1):U(z1)+B.shape[2]]; m=(B>0)&(v==0); v[m]=B[m]; occ[x:x+w,y:y+d]=True; built[x:x+w,y:y+d]=True; houses[k]=houses.get(k,0)+1; nh+=1; return True
built=np.zeros((NX,NY),bool); lanes=np.zeros((NX,NY),bool); occ|=garden
def blocks(x0,x1,y0,y1,out,lane=3): # split until the blocks are small
    w,d=x1-x0,y1-y0
    if w<=46 and d<=36: out.append((x0,x1,y0,y1)); return
    if w/46>d/36: c=x0+int(w*rng.uniform(.4,.6)); blocks(x0,c-lane//2-1,y0,y1,out); blocks(c+lane-lane//2-1,x1,y0,y1,out)
    else: c=y0+int(d*rng.uniform(.4,.6)); blocks(x0,x1,y0,c-lane//2-1,out); blocks(x0,x1,c+lane-lane//2-1,y1,out)
bl=[]
for a in range(0,NX,256):
    for b in range(0,NY,224): blocks(a+2,a+254,b+2,b+222,bl)
def best(x,y,w,d): # the largest free part of a lot
    if free(x,y,w,d): return x,y,w,d
    o=occ[x:x+w,y:y+d]; b=None; m=0
    for x0 in range(0,w-7,2):
        for x1 in range(x0+8,w+1,2):
            r=~o[x0:x1].any(0); d_=np.diff(np.r_[0,r.astype(int),0]); s,e=np.nonzero(d_==1)[0],np.nonzero(d_==-1)[0]
            for p,q in zip(s,e):
                if q-p>=8 and (q-p)*(x1-x0)>m: m=(q-p)*(x1-x0); b=(x+x0,y+p,x1-x0,q-p)
    return b
def fits(x,y,w,d): return x>3 and y>3 and x+w<NX-4 and y+d<NY-4
def fillblock(x0,x1,y0,y1,town=True):
    w,d=x1-x0,y1-y0; rows=[(y0,y0+d//2-(0),0),(y0+d//2+1,y1,2)] if d>=20 else [(y0,y1,0)]
    for a,b,rot in rows:
        x=x0
        while x<x1-7:
            lw=int(ch([10,12,14,17,19,21,24])); lw=lw if x1-x-lw>=9 else x1-x
            if lw>27: lw=lw//2
            q=best(x,a,lw,b-a)
            if q and fits(*q):
                r=rot
                place(*q,r)
            x+=lw+(1 if rng.random()<.7 else 0)
for x0,x1,y0,y1 in bl:
    c=intown[x0:x1,y0:y1].mean()
    if c>.0 : 
        o=occ[x0:x1,y0:y1].copy(); occ[x0:x1,y0:y1]|=~intown[x0:x1,y0:y1]; k=built[x0:x1,y0:y1].copy(); fillblock(x0,x1,y0,y1); nb=built[x0:x1,y0:y1]; occ[x0:x1,y0:y1]=o|nb
print('first pass',nh,houses)
# the gaps: small houses wherever 9 x 9 is still free, a lane apart
for y in range(5,NY-14,2):
    for x in range(5,NX-14,2):
        if intown[x,y] and intown[x+10,y+10] and not occ[x+5,y+5] and free(x,y,11,11):
            w=11
            while w<20 and free(x,y,w+2,11) and intown[x+w+1,y+5]: w+=2
            d=11
            while d<18 and free(x,y,w,d+2): d+=2
            place(x+1,y+1,w-2,d-2,int(rng.integers(2))*2)
# farms and villas outside
for _ in range(900):
    x,y=int(rng.integers(6,NX-36)),int(rng.integers(6,NY-36)); w,d=ch([(24,24),(26,24),(16,18),(20,12),(14,16)])
    if not intown[x:x+w,y:y+d].any() and free(x-3,y-3,w+6,d+6) and np.ptp(L[x:x+w,y:y+d])<5 and rng.random()<.09: place(x,y,w,d,0)
lot(); print('houses',nh,houses,'built',built.mean())
# ---- tombs along the roads outside
for pts in([(420,-10),(408,28)],[(956,0),(945,30)],[(1024,596),(994,600)],[(456,876),(456,896)],[(0,404),(56,400)],[(120,0),(183,218)]):
    p=np.array(pts,float); l=math.hypot(*(p[1]-p[0])); u=(p[1]-p[0])/l
    for a in np.arange(6,l,9):
        for s in(-1,1):
            x,y=(p[0]+u*a+s*8*np.array([-u[1],u[0]])).astype(int)
            if 6<x<NX-6 and 6<y<NY-6 and isfree(x,y,3):
                r=rng.random(); z=int(L[x,y])
                if r<.3: V[x-2:x+3,y-2:y+3,at(z,z+5)]=MARB2; V[x-1:x+2,y-1:y+2,at(z+5,z+9)]=TRAV; V[x,y,at(z+9,z+11)]=MARB
                elif r<.6:
                    A=arr(9,9,14); q=grid(9,9); rr=np.hypot(*q); fill(A,rr<3.6,0,5,TRAV); [A.__setitem__((rr<3.6-k*.8,at(5+k)),GRASS[1]) for k in range(4)]; put(A,x,y,z)
                else: put(temple(5,7,6,4,3,pod=2,peri=False,top=None,stair=False)[:,:,:],x,y,z)
                occ[x-4:x+5,y-4:y+5]=True
# ---- what grows
SPOT={(86,522),(973,621),(82,302),(78,489),(89,302),(84,302),(910,556),(60,582),(392,510),(922,554),(918,7),(5,608),(391,514),(902,877),(999,466),(404,513),(403,513)}; FULL={(392,508),(391,507)} # free, and not free, in the plan that the town was first laid out with: so the rest of it stays as it was
trees=0; I,J=np.nonzero(((K==EARTH)|(np.isin(K,GRASS+LANE)))&~water); pr=rng.permutation(len(I)); used=np.zeros((NX,NY),bool)
okg=~occ|garden; noise_f=noise(50,77)
for k in pr[:170000]:
    i,j=int(I[k]),int(J[k])
    if not(3<=i%128<=124 and 3<=j%128<=124): continue # no crown across the border of two fields
    if i<6 or j<6 or i>NX-7 or j>NY-7 or not okg[i,j] or V[i,j,at(L[i,j],L[i,j]+30)].any() or V[i,j,U(L[i,j])-1]==0: continue
    z=int(L[i,j]); gar=garden[i,j]; out=not intown[i,j]
    if used[i-3:i+4,j-3:j+4].any(): continue
    if not okg[i-2:i+3,j-2:j+3].all() or V[i-3:i+4,j-3:j+4,at(z+2,z+16)].any() and (i,j) not in SPOT: continue
    r=rng.random()
    if r>(.45 if gar else (.16 if noise_f[i,j]>.55 else .04) if out else .3): continue
    used[i,j]=True; trees+=1; q=rng.random()
    if q<.36: pine(i,j,z)
    elif q<.62: cypress(i,j,z)
    elif q<.8: olive(i,j,z)
    else: tree(i,j,z)
# flower beds and hedges in the gardens
for i,j in zip(*np.nonzero(garden&(X.astype(int)%11<1)&(cell(6,55)<.5))):
    if V[i,j,U(L[i,j])]==0: V[i,j,at(L[i,j],L[i,j]+2)]=PINE[1]
FLOW=[C(10022,'#d8436a'),C(14,'#f0d24a'),C(15,'#ece6f5')]
for i,j in zip(*np.nonzero(garden&(rng.random((NX,NY))<.012))):
    if V[i,j,U(L[i,j])]==0: V[i,j,at(L[i,j])]=ch(FLOW)
lot(); print('trees',trees)
# ---- people, animals, stalls
def clear(i,j,z,r=1,h=6): return (i,j) in SPOT or (i,j) not in FULL and not V[i-r:i+r+1,j-r:j+r+1,at(z,z+h)].any() and V[i-r:i+r+1,j-r:j+r+1,at(z-1)].all()
def stall(i,j,z):
    if not clear(i+2,j+1,z,3,8): return 0
    k=ch(AWN)
    for a,b in((0,0),(4,0),(0,3),(4,3)): V[i+a,j+b,at(z,z+6)]=WOOD
    V[i:i+5,j:j+4,at(z+6)]=k; V[i+1:i+4,j,at(z,z+2)]=WOOD2; V[i+1:i+4,j,at(z+2)]=ch([C(123,'#e2572b'),C(10,'#7fbf3f'),C(14,'#f2c430'),AMPH]); person(i+2,j+2,z); return 1
def mule(i,j,z):
    if not clear(i,j,z,2,6): return
    c=ch([C(28,'#8c7a68'),C(370,'#6b5140')]); V[i-1:i+2,j,at(z,z+2)]=c; V[i,j,at(z,z+2)]=0; V[i-1:i+2,j,at(z+2,z+4)]=c; V[i+1,j,at(z+4)]=c; V[i,j,at(z+4)]=AMPH; V[i-1,j,at(z+4)]=AMPH
def fountain(i,j,z): V[i-1:i+2,j-1:j+2,at(z)]=TRAV; V[i,j,at(z)]=POOL2; V[i,j+1,at(z+1,z+4)]=MARB2
sqr=np.zeros((NX,NY),bool)
for k in('forum','fora','nerva','traj','col','venus','jup','juno','pal','pan','saep','marc','pomp','boar','emp','ma','hadt','hadm','carac','dio','ttra','castra','const','sera','lat','claud','peter','max'): a0,a1,b0,b1,_,_=PL[k]; sqr[a0:a1,b0:b1]=True
keep=box(500,664,441,452)|(line([(945,40),(935,100),(900,150)],8)[0]<7)|(line([(600,585),(680,655)],8)[0]<6)|box(408,456,449,461)|box(761,772,232,372)|box(451,462,560,700)|box(405,765,190,276)|(((X-832)/36)**2+((Y-448)/24)**2<1)|box(262,322,545,696)|box(20,172,774,816)|(((X-978)/11)**2+((Y-330)/9)**2<1)|(np.hypot(X-385,Y-639)<20)|(((X-940)/13)**2+((Y-470)/9)**2<1) # the ways of the story
def bigfountain(i,j):
    z=int(L[i-4:i+5,j-4:j+5].max()); A=arr(9,9,14); x,y=grid(9,9); r=np.hypot(x,y); fill(A,r<4.5,0,2,TRAV); fill(A,r<3.4,1,2,POOL2); fill(A,r<1.2,1,6,MARB2); fill(A,r<2.2,6,7,MARB); A[4,4,at(7,11)]=GOLD; put(A,i,j,z); [person(i+a,j+b,z) for a,b in((-6,0),(6,1),(0,-6),(-5,-5),(5,5))]
bigfountain(652,603)
ns=nf=nm=0
for _ in range(9000):
    i,j=int(rng.integers(12,NX-12)),int(rng.integers(12,NY-12)); z=int(L[i,j])
    if water[i,j] or not intown[i,j] or keep[i-3:i+7,j-3:j+7].any(): continue
    if street[i,j] or sqr[i,j] and rng.random()<.12: 
        if ns<420 and np.ptp(L[i-2:i+6,j-2:j+6])==0 and (rng.random()<.5) and stall(i,j,z): ns+=1
        elif rng.random()<.2: mule(i,j,z); nm+=1
    elif not occ[i,j] and nf<260 and clear(i,j,z,2,5) and np.ptp(L[i-1:i+2,j-1:j+2])==0: fountain(i,j,z); nf+=1
lot(); place_ok=(~built)&~water; w_=np.where(street|sqr,1.,np.where(intown,.5,.02))*place_ok*~keep; I,J=np.nonzero(w_>0); p=w_[I,J]; sel=rng.choice(len(I),60000,replace=False,p=p/p.sum()); ppl=0
for k in sel:
    i,j=int(I[k]),int(J[k]); z=int(L[i,j])
    if i<3 or j<3 or i>NX-4 or j>NY-4 or (i,j) not in SPOT and ((i,j) in FULL or V[i,j,at(z,z+6)].any() or V[i,j,U(z)-1]==0 or V[i-1:i+2,j,at(z,z+5)].any() or V[i,j-1:j+2,at(z,z+5)].any()): continue
    person(i,j,z,TOGA if sqr[i,j] and rng.random()<.45 else None); ppl+=1
    if ppl>=16000: break
lot(); print('stalls',ns,'fountains',nf,'mules',nm,'people',ppl)
d,s,e=line(WALL,3); g=0
for i,j in zip(*np.nonzero((d<.9)&(rng.random((NX,NY))<.05))):
    z=top(i,j)
    if V[i,j,U(z)-1]==TRAV3 and not V[i-1:i+2,j-1:j+2,at(z,z+5)].any(): person(i,j,z,LEGION,IRON); g+=1
lot(); print('guards',g)
# torches on the main streets and in front of the temples
for pts,r,w in ROADS[:14]:
    p=np.array(pts,float); l=np.r_[0,np.cumsum(np.hypot(*np.diff(p,axis=0).T))]
    for a in np.arange(6,l[-1],16):
        x,y=np.interp(a,l,p[:,0]),np.interp(a,l,p[:,1])
        for dx,dy in((r+.5,0),(-r-.5,0),(0,r+.5),(0,-r-.5)):
            i,j=int(x+dx),int(y+dy)
            if 2<i<NX-3 and 2<j<NY-3 and not water[i,j] and street[i,j] and K[i,j]==TRAV3 and clear(i,j,int(L[i,j]),1,8): z=int(L[i,j]); V[i,j,at(z,z+6)]=WOOD2; V[i,j,at(z+6,z+8)]=FIRE; break
# ---- boats on the river
def barge(l,sail,cargo):
    A=arr(7,l,30); c=3
    for y in range(l): w=1+(1<y<l-2)+(l>12 and 3<y<l-3)*1; w=min(w,3); A[c-w+1:c+w,y,0]=WOOD; A[c-w+1:c+w,y,at(1,3)]=WOOD2; A[c-w+2:c+w-1,y,at(1,3)]=WOOD if w>1 else WOOD2
    if cargo: A[c-1:c+2,4:l-4,at(3)]=ch(SHERD); [A.__setitem__((c+int(rng.integers(-1,2)),int(rng.integers(4,l-4)),at(4,6)),AMPH) for _ in range(5)]
    A[c,1,at(3)]=ch(TUN); A[c,1,at(4)]=SKIN; A[c,l-2,at(3,5)]=ch(TUN); A[c,l-2,at(5)]=SKIN
    if sail: m=l//2; A[c,m,at(1,20)]=WOOD; A[c-3:c+4,m,at(8,18)]=ch([TOGA,TOGA,AWN[2],AWN[0]]); A[c-3:c+4,m,at(17)]=WOOD
    return A[:,:,at(0,22)]
nb=0; nav=~grow8(~water,4)
for _ in range(500):
    k=int(rng.integers(len(RIV)-2)); x,y=RIV[k]+rng.uniform(-14,14,2)
    if not(12<y<NY-14): continue
    if (60<y<280 or 740<y<870) and np.hypot(x-RIV[k][0],y-RIV[k][1])<12: continue # room for the grain ships
    l=int(ch([9,12,16])); rot=int(rng.integers(2))*2; t=RIV[k+1]-RIV[k]; rot+=1 if abs(t[0])>abs(t[1]) else 0; x,y=int(x),int(y); q=(slice(x-10,x+11),slice(y-11,y+12))
    if (~nav[x-5:x+6,y-9:y+10]).any() if rot%2==0 else (~nav[x-9:x+10,y-5:y+6]).any(): continue
    if V[q][:,:,at(W,NZ)].any() or rng.random()>.6 or 170<y<330 and abs(x-240)<30 and False: continue
    put(barge(l,rng.random()<.45,rng.random()<.7),x,y,W,rot,mark=0); nb+=1
    if nb>=34: break
lot(); print('boats',nb)
# a crane at the harbour
x=int(np.nonzero(water[:,150])[0].max())+4; V[x:x+3,148:151,at(G,G+3)]=WOOD; V[x+1,149,at(G,G+20)]=WOOD2; V[x-7:x+3,149,at(G+19,G+21)]=WOOD; V[x-7,149,at(G+12,G+19)]=DARK2; V[x-8:x-6,148:150,at(G+9,G+12)]=AMPH
