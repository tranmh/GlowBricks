# Donnerbucht: python3 vox.py -> v.raw, meta.json, top.png
import json,lib; from lib import *; from rides import *; from look import topview
P={} # places for the story: x,y
def pave(m,c,h=None,path=True):
    n=noise(2.2,int(m.sum())%97+5); K[m]=pick(n,c)[m]
    if h is not None: L[m]=h
    if path: PATH[m]=True
def water(m,edge=None,deep=SEA):
    if edge: e=grow8(m)&~m; K[e]=edge; L[e]=G; PATH[e]=False; occ[e]=True
    K[m]=pick(noise(9,31)*.75+noise(3,32)*.25,deep)[m]; L[m]=G-1; occ[m]=True; PATH[m]=False
seg=lambda x0,y0,x1,y1:np.hypot(X-x0-(t:=np.clip(((X-x0)*(x1-x0)+(Y-y0)*(y1-y0))/((x1-x0)**2+(y1-y0)**2),0,1))*(x1-x0),Y-y0-t*(y1-y0))
def way_(pts,w,c): # a path along points
    for (x0,y0),(x1,y1) in zip(pts[:-1],pts[1:]): pave(seg(x0,y0,x1,y1)<w/2,c)
MARB=[C('#cfc6b2'),C('#c4b9a2'),C('#bab096')]; COB=[C('#b5a992'),C('#a89c85'),C('#beb39d')]; STN=[C('#d3c9b3'),C('#c6bba1'),C('#baae92'),C('#cdc2a9')]; GREYW=C('#c3ccd4'); POST=[C('#0f4fa8'),C('#1763c4'),C('#2a7fdc')]
TOWERC=[C('#cfc5ad',.12),C('#bfb297',.12),C('#c8bca2',.12)]; HWH=C('#d9dcde'); RUIN=[C('#b8b09f'),C('#a8a08f'),C('#c4bdac'),C('#989080')]; SLR=C('#6d7480'); SLR2=C('#7c848f'); CLOCK=C('#d6ccb2',.12); FLOOD=C('#ffd9a0',1)
# ================= ground
hill=np.clip(1-ell(92,330,78,92),0,1)
town=(box(26,264,226,346)|box(26,150,226,436))&~(ell(300,318,44,34)<1)
pave(town,COB); t=np.minimum(np.floor(hill*13),7)*3; L[town]=G+t[town].astype(int)
pave(box(12,286,205,226),MARB); pave(box(262,286,56,226),MARB)                       # quay
pave(box(286,612,180,192),PAVE); pave(box(418,442,60,186),PAVE2); pave(box(392,468,62,82),PAVE2); pave(ell(430,152,34,26)<1,PAVE2)
pave(ell(300,318,48,38)<1,MARB); way_([(357,186),(357,262),(330,300)],11,PAVE); way_([(286,196),(276,250),(286,300)],9,MARB)
pave(box(540,552,76,436),PAVE); pave(box(470,612,76,180),[C('#dcc7a4'),C('#d3bb95')]); pave(box(552,612,192,345),[C('#dcc7a4'),C('#d3bb95')])
pave(box(150,612,424,437),PAVE); way_([(262,340),(238,366),(236,430)],8,PAVE); way_([(440,430),(440,612)],9,PAVE); way_([(214,430),(214,600)],8,PAVE); pave(box(214,440,574,584),PAVE)
pave(ell(320,462,26,14)<1,MARB); pave(box(462,520,580,604),PAVE); way_([(420,190),(420,196)],8,PAVE)
# sea: the harbour, the open water in the south-west, a strip of coast in the west
coast=9+7*noise(40,3); sea=((X<262)&(Y<205))|((X<coast)&(Y<620)); sea&=~(seg(128,60,262,60)<5.5)&~(ell(124,60,11,11)<1)
isl=ell(52,112,30,20)+.35*(noise(8,4)-.5); island=isl<1; sea&=~island; water(sea); near=grow8(~sea,9)&sea; K[near&(noise(5,6)>.35)]=SEA[1]; near=grow8(island,4)&sea; K[near]=SHAL
L[island]=G+(np.clip(1-isl,0,1)*11).astype(int)[island]; K[island]=np.where(isl<.72,pick(noise(4,7),GRASS),pick(cell(2,8),LIME))[island]
mole=(seg(128,60,262,60)<5.5)|(ell(124,60,11,11)<1); L[mole]=G+2; K[mole]=pick(cell(3,9),STN)[mole]; PATH[mole]=True; e=mole&~shrink(mole,1); L[e]=G+4; PATH[e]=False; e=box(12,263,204,206)|box(261,263,57,206); K[e&~mole]=STONE2; PATH[e]=False; PATH[260:263,56:65]=True
ws=(X<coast+6)&(X>=coast)&(Y>226); K[ws]=pick(cell(2,12),LIME)[ws]; L[ws]=G+(cell(3,13)*5).astype(int)[ws]; PATH[ws]=False
# car park and road
road=(X>262)&(Y<11); K[road]=ASPH; K[road&(abs(Y-5.5)<.6)&(X%12<6)]=LINE; occ[road]=True; park=box(292,622,14,58); K[park]=ASPH; occ[park]=True; m=box(424,436,10,62); K[m]=ASPH; occ[m&~PATH]=True
# ---- the cliff of the log flume
kl=klippe(); dk=donnerkeil(); mo=moewe()
d=ell(128,548,82,62)+.30*(noise(16,14)-.5)+.14*(noise(6,15)-.5); cliff=(d<1)&(X>24)&(X<207)&(Y>484)&(Y<610); H=np.minimum(np.clip(1-d,0,1)*235,66+26*noise(20,16)); H=np.floor(H/5)*5+(cell(3,17)*3).astype(int)
near=np.full((NX,NY),99.); zb=np.zeros((NX,NY))
for x,y,z in kl.q[::4]:
    i,j=int(x),int(y); s=(slice(i-7,i+8),slice(j-7,j+8)); q=np.hypot(X[s]-x,Y[s]-y); m=q<near[s]; near[s][m]=q[m]; zb[s][m]=z*2
H=np.where(near<6,np.minimum(H,zb-6+np.maximum(0,near-3)*3),H); L=np.where(cliff,np.maximum(G,G+H.astype(int)-3),L); lib.L=L
st=pick(noise(5,18)*.5+cell(2,19)*.5,LIME); K[:]=np.where(cliff,np.where((H>58)&(noise(7,20)>.42),pick(noise(4,21),GRASS),st),K); PATH&=~cliff
fall=(abs(X-(126+3*np.sin(Y/5)))<4.5)&(Y<560)&cliff&(near>4.5); K[fall]=pick(noise(2,22),[FOAM,WATER[1],WATER[0]])[fall]; occ|=grow8(fall)
lag=(ell(112,466,56,17)+.2*(noise(9,23)-.5)<1)&~(cliff&(L>G+3)); water(lag,LIME[1],[C('#2fa7b8'),C('#43b9c6'),C('#2898ab')]); lagoon=lag
# ---- rock pond with a little waterfall in front of the tower
pd=ell(306,256,23,12)+.35*(noise(7,24)-.5); pond=pd<.8; water(pond,LIME[0],[C('#3f9a98'),C('#4caaa5'),C('#348b8b')]); rock_=(ell(306,271,20,6)+.4*(noise(5,25)-.5)<1)&~pond&~PATH; L[rock_]=G+(np.clip(1.3-ell(306,271,20,6),0,1)*8+cell(3,26)*3).astype(int)[rock_]; K[rock_]=pick(cell(2,27),LIME)[rock_]; m=rock_&(abs(X-306)<2.6); K[m]=FOAM; occ[m]=True; m=pond&(abs(X-306)<4)&(Y>258); K[m]=FOAM; occ|=grow8(rock_)
# ---- rails of the little train, around everything
RL=[]; cr=22
def corner(cx,cy,a0,a1,r=cr): return [(cx+r*math.cos(math.radians(a)),cy+r*math.sin(math.radians(a))) for a in np.linspace(a0,a1,14)]
RL=corner(24+cr,215+cr,180,270)+corner(273-cr,215-cr,90,0)+corner(273+cr,69+cr,180,270)+corner(617-cr,69+cr,-90,0)+corner(617-cr,617-cr,0,90)+corner(24+cr,617-cr,90,180); RL.append(RL[0])
rd=np.full((NX,NY),99.)
for (x0,y0),(x1,y1) in zip(RL[:-1],RL[1:]): rd=np.minimum(rd,seg(x0,y0,x1,y1))
m=rd<4.2; L[m&~sea]=G; flat=grow8(m,3)&(L>G)&~sea; L[flat]=np.minimum(L[flat],G+3); lib.NOPOST_[m]=True; K[m&~PATH]=pick(cell(2,28),[STONE2,STONE,GREY[0]])[m&~PATH]; rail=(rd>1.2)&(rd<2.3); K[rail]=IRON; L[sea&m]=G; occ[sea&m]=False
XING=m&PATH; occ|=m
lib.NOPOST_|=PATH&(box(540,552,76,436)|box(418,442,60,190)); lib.NOPOST_|=ell(300,330,13,13)<1; lib.NOPOST_|=near<4.5
# fill the ground
for z in range(int(L.max())): V[:,:,z][L>z]=np.where(L-1==z,K,np.where(L-z<4,K,SOIL if z<3 else LIME[2]))[L>z]
wm=L<G; V[:,:,G-2][wm]=K[wm]
print('ground')
# ================= tracks
BULBW=C('#ffcf8a',1); LED=C('#7fe0ff',1)
track(dk,(RAILC,TRUSS2,TRUSS,TRUSS2),post=COLU,every=27,lights=BULBW); track(mo,(WHITE,SKYB,TEAL,TEAL),truss=False,gauge=2,every=24)
for a in(dk,mo): clear(a)
def trough(w):
    S=[]
    for i in range(0,len(w.q)):
        x,y,z=w.q[i]; r=w.R[i]
        for a in np.arange(-2.7,2.71,.45):
            u,v=int(x+r[0]*a),int(y+r[1]*a); zz=int(z*2); side=abs(a)>1.9; c=V[u,v]; wet=w.T[i,2]<-.25 or z<3.8
            if side: c[max(zz-2,G):zz+3]=WOOD2 if i%24<4 else WOOD
            else: c[max(zz-2,G-1):zz]=WOOD; c[max(zz-1,G)]=(FOAM if wet and (i//3+int(a*2))%3 else POOL)
            S.append((u,v,zz-2))
    for u,v,z in S: TRK[u,v]=True; high[u,v]=True; low[u,v]=min(low[u,v],z); ROOM[u,v,z+3:z+11]=True
    for i in range(0,len(w.q),44):
        x,y,z=w.q[i]
        for a in(-2.3,2.3):
            u,v=int(x+w.R[i][0]*a),int(y+w.R[i][1]*a); g=L[u,v]; c=V[u,v,g:int(z*2)]; c[c==0]=WOOD2; c=V[u,v-1,g:int(z*2)]; c[c==0]=WOOD2
trough(kl)
for a in(dk,mo): columns(a)
occ|=grow8(TRK); print('tracks, columns',len(dk.posts),len(mo.posts),'none at',NOPOST); high|=grow8(low<999,2)
import extras as ex # one train waits in each station, one is on its way
for w,k,n,p in((dk,'dk',5,(480,262,7.5)),(mo,'mo',4,(515,592,6)),(mo,'mo',4,(566,576,8)),(kl,'log',1,(140,584,45)),(kl,'log',1,(192,520,14)),(kl,'log',1,(158,470,3))): ex.stamp(ex.train(w,ex.near_(w,p),k,n),V)
# ================= buildings
def ash(M,z0,z1,A,cs=STN,bx=3,bz=3,seed=1): # squared stones
    r=np.random.default_rng(seed).integers(0,len(cs),(M.shape[0]//bx+3,M.shape[1]//bx+3,(z1-z0)//bz+2)); i,j=np.nonzero(M)
    for z in range(z0,z1): o=((z-z0)//bz)%2; A[i,j,z]=np.asarray(cs,np.uint8)[r[(i+o)//bx,(j+o)//bx,(z-z0)//bz]]
def sq(n,a,b=None,c=None,d=None): m=np.zeros((n,n) if np.isscalar(n) else n,bool); m[a:(b or m.shape[0]-a),(a if c is None else c):(d or (m.shape[1]-a if c is None else d))]=True; return m
def face(A,n,r,i,k): # clock faces on four sides, ten past ten
    a=np.arctan2(i-10.,(k-74.5)/2); tick=(r<6)&(r>4.6)&(abs((a/(math.pi/6))-np.round(a/(math.pi/6)))<.17)
    hand=lambda deg,l,w:(abs((i-10)*math.cos(math.radians(deg))-(k-74.5)/2*math.sin(math.radians(deg)))<w)&((i-10)*math.sin(math.radians(deg))+(k-74.5)/2*math.cos(math.radians(deg))>-.6)&(r<l)
    for f in(2,18):
        for B in(A[:,f],A[f,:]): B[r<7]=SLR; B[r<6.1]=CLOCK; B[tick]=BLACK; B[hand(60,4.9,.5)]=BLACK; B[hand(-55,3.8,.6)]=BLACK; B[r<.8]=GOLD
def belltower():
    n=21; A=arr(n,n,150); M=sq(n,3); ash(sq(n,1),0,4,A); ash(sq(n,2),4,7,A)
    ash(M,7,60,A,TOWERC,3,4,5); q=[3,4,16,17]
    for i in(3,17):
        for j in(3,17):
            for z in range(7,60,4): A[i,j,z:z+2]=STN[0]; A[i-(1 if i<9 else -1)*-1,j,z:z+2]=STN[0]; A[i,j+(1 if j<9 else -1),z:z+2]=STN[0]
    m=sq(n,2)&~sq(n,4); A[m,18]=STN[0]; A[m,34]=STN[0]
    for z in(22,40):
        for f in(3,17):
            A[9:12,f,z:z+9]=STN[3]; A[10,f,z+1:z+8]=GLASS; A[f,9:12,z:z+9]=STN[3]; A[f,10,z+1:z+8]=GLASS
    A[9:12,3,7:15]=TIMB; A[10,3,15:17]=TIMB; A[8,3,7:16]=STN[0]; A[12,3,7:16]=STN[0]; A[8:13,2,16:18]=STN[0]
    for a,b in((1,20),(2,19),(1,20)): A[a:b,a:b,60 if a==1 else 61]=STN[0]
    A[1:20,1:20,62]=STN[1]; A[M,63:87]=TOWERC[0]; ash(M,63,87,A,TOWERC,3,4,6) # clock
    i,k=np.ogrid[:n,:150]; r=np.hypot(i-10,(k-74.5)/2)
    face(A,n,r,i,k)
    A[1:20,1:20,87:89]=STN[0]; A[2:19,2:19,89]=STN[1]
    A[M,90:108]=0; A[5:16,5:16,89:90]=STN[2] # belfry: open arches on four sides
    for i in(3,4,9,11,16,17):
        for j in(3,4,9,11,16,17):
            if (i in(3,17) or j in(3,17)) and not(i in(9,11) and j in(9,11)) and (i in(3,4,16,17) and j in(3,4,16,17) or i in(3,17) or j in(3,17)): A[i,j,89:108]=TOWERC[2]
    for f in(3,17):
        for z in(103,104,105,106,107): w=(z-102)//2; m=np.zeros(n,bool); m[3:18]=True; m[5+w:9-w]=False; m[12+w:16-w]=False; A[m,f,z]=STN[0]; A[f,m,z]=STN[0]
        A[5:16,f,90:92]=np.where(A[5:16,f,90:92]==0,STN[1],A[5:16,f,90:92]); A[f,5:16,90:92]=np.where(A[f,5:16,90:92]==0,STN[1],A[f,5:16,90:92])
    A[10,10,89:108]=TIMB; cyl(A,10.5,10.5,3.4,93,95,GOLD); cyl(A,10.5,10.5,2.6,95,99,GOLD); cyl(A,10.5,10.5,1.6,99,101,GOLD); A[7,7,90]=FLOOD; A[13,13,90]=FLOOD; A[7,13,90]=FLOOD; A[13,7,90]=FLOOD; A[7:14:6,7:14:6,90:92]=FLOOD
    A[M,108]=STN[1]; A[1:20,1:20,109:111]=STN[0]; m=sq(n,2); z=111
    for k in range(9): # the pointed roof
        h=4 if k else 3; A[m,z:z+h]=SLR if k%2 else SLR2; z+=h; m=shrink(m)
        if not m.any(): break
    A[10,10,z-1:z+6]=GOLD; A[9:12,10,z+3]=GOLD; return A
def stonewall(l,h,seed=1,ruin=.5,w=3,gap=()): # rough wall that crumbles to one end
    A=arr(l,w+4,h+8); n=np.interp(np.arange(l)/6,np.arange(l//6+2),np.random.default_rng(seed).random(l//6+2)); r=np.random.default_rng(seed)
    for i in range(l):
        t=int(h*(1-ruin*n[i]*(.4+.9*i/l))); 
        for a,b in gap:
            if a<=i<b: u=(i+.5-(a+b)/2)/((b-a)/2); t0=int(9+12*math.sqrt(max(0,1-u*u))); 
        A[i,2:2+w,0:t]=1
        for a,b in gap:
            if a<=i<b: A[i,2:2+w,0:min(t0,t)]=0
    q=np.nonzero(A); g=r.integers(0,8,(l//2+2,4,h//2+8)); A[q]=np.asarray([*RUIN,RUIN[0],RUIN[2],LIME[2],LIME[1]],np.uint8)[g[(q[0]+q[2]//2%2)//2,q[1]//3,q[2]//2]]
    for i in range(0,l,3):
        if r.random()<.6 and A[i,2,0]: z=int(r.integers(1,4)); s=A[i:i+2,1 if r.random()<.6 else 5,0:z]; s[s==0]=RUIN[int(r.integers(4))]
    return A
def gate():
    A=arr(94,19,110)
    for x in(10,83):
        cyl(A,x,9,8,0,46,STN[1]); 
        for z in range(0,44,4): 
            for k in range(0,360,24): u,v=int(x+7.3*math.cos(math.radians(k+z*3))),int(9.5+7.3*math.sin(math.radians(k+z*3))); A[u,v,z:z+2]=np.where(A[u,v,z:z+2]>0,STN[(k//24+z)%4],0)
        cyl(A,x,9,8.6,0,4,LIME[2]); cyl(A,x,9,9,42,45,STN[0]); cyl(A,x,9,9,45,49,STN[0],7.4)
        for k in range(0,360,30): u,v=int(x+8.2*math.cos(math.radians(k))),int(9+8.2*math.sin(math.radians(k))); A[u,v,49:52]=STN[0]
        z=cone(A,x,9,6.5,45,26,ROOFT[0]); flag(A,x,9,z,POST[1],GOLD,POST[1])
        for z in(12,28): A[x,1:3,z:z+6]=LIT; A[x,16:18,z:z+6]=LIT
    m=np.zeros((94,19),bool); m[17:77,5:14]=True; ash(m,0,38,A,STN,3,3,8)
    for x0,x1,h in((36,58,26),(22,32,16),(62,72,16)):
        for i in range(x0,x1): u=(i+.5-(x0+x1)/2)/((x1-x0)/2); t=int(h-9+9*math.sqrt(max(0,1-u*u))); A[i,5:14,0:t]=0; A[i,4,t:t+2]=STN[0]; A[i,14,t:t+2]=STN[0]
    A[16:78,4:15,38:40]=STN[0]; A[17:77:4,5,40:43]=STN[1]; A[18:77:4,5,40:43]=STN[1]; A[17:77:4,13,40:43]=STN[1]
    A[20:74,3:6,29:45]=POST[0]; A[21:73,2,30:44]=POST[1]; A[20:74:2,2,44]=BULB; A[20:74:2,2,29]=BULB; text(A,'DONNERBUCHT',47,1,32,C('#fff2c4',.6))
    return A
FONT=dict(D='110101101101110',O='111101101101111',N='111101101101101',E='111100110100111',R='110101110101101',B='110101110101110',U='101101101101111',C='111100100100111',H='101101111101101',T='111010010010010')
def text(A,t,x,y,z,c): # letters of 3 x 5 cells, around x
    x0=x-len(t)*2
    for k,l in enumerate(t):
        for q in range(15):
            if FONT[l][q]=='1': A[x0+k*4+q%3,y,z+(4-q//3)*2:z+(4-q//3)*2+2]=c
def bolt(A,x,y,z,h,c,w=3): # a flash of lightning, upright
    for k in range(h*2):
        u=k/(h*2-1); o=(-1+3.2*u if u<.42 else -2.2+3.2*(u-.42)+.6 if u<.58 else -1.4+3*(u-.58)*1.1)*h/9; a=int(round(x+o)); A[a-w//2:a+w-w//2,y,z+k]=c
def church():
    A=arr(29,51,130); M=sq((29,51),3,26,4,38); ash(M,0,22,A,STN,3,4,3); m=M.copy(); roof(A,m,22,ROOFT[1],1,1,gable='y',wall=STN[0]); windows(A,M,9,5,7,.7)
    A[3:26,2:4,0:30]=STN[0]; 
    for k in range(6): A[5+k*2:24-k*2,2:4,30+k*2:32+k*2]=STN[0]
    A[12:17,1:3,0:10]=TIMB; A[11:18,2,10:12]=STN[2]; r=np.hypot(np.arange(29)[:,None]-14,(np.arange(130)[None]-20)/2); A[:,2][r<3.2]=LIT; A[:,2][(r<4)&(r>=3.2)]=STN[2]
    c=np.zeros_like(M); c[5:24,32:49]=True; ash(c,0,34,A,STN,3,4,4); cyl(A,14.5,38.5,9.4,32,62,STN[0]); [A.__setitem__((int(14.5+8.9*math.cos(a)),int(38.5+8.9*math.sin(a)),slice(48,58)),LIT) for a in np.arange(0,6.28,.524)]; cyl(A,14.5,38.5,10.2,62,64,STN[1]); z=dome(A,14.5,38.5,9.7,64,ROOFT[0],2.1); cyl(A,14.5,38.5,2,z,z+5,STN[0]); z=cone(A,14.5,38.5,2.4,z+5,5,SLR); A[14,38,z:z+4]=GOLD; return A
def moderne(w,d,st,poster=None,seed=1): # white building with bands of glass
    m=3; A=arr(w+6,d+6,st*8+20); M=sq((w+6,d+6),m); h=st*8; fill(A,M,0,h,CORE); e=M&~shrink(M); fill(A,e,0,h,HWH); r=np.random.default_rng(seed)
    for s in range(st):
        i,j=np.nonzero(e); q=r.random((w+6,d+6)); g=np.repeat(q[::4],4,0)[:w+6]*.5+np.repeat(q[:,::4],4,1)[:,:d+6]*.5
        for z in range(s*8+3,s*8+7): A[i,j,z]=np.where((i%6==0)&(j<=m)|(j%6==0),HWH,np.where(g[i,j]>.52,LIT,GLASS2))
        b=grow8(M)&~M; b[:,m+2:]=False; A[b,s*8+7]=HWH; b2=b&~shrink(grow8(M)); 
    A[M,h:h+1]=GREYW; fill(A,e,h,h+3,HWH); A[m+w//4:m+w//2,m+4:m+d-4,h+1:h+8]=HWH; A[m+w//4+1:m+w//2-1:2,m+4,h+3:h+7]=GLASS2; A[m+2:m+w-2:3,m,0:6]=LIT
    if poster:
        x0,x1,z0,z1=poster; A[x0-1:x1+1,m-1,z0-2:z1+2]=HWH; A[x0-1:x1+1,m-2,z0-1:z1+1]=0
        for i in range(x0,x1):
            for z in range(z0,z1): k=(z-z0)/(z1-z0); A[i,m-1,z]=POST[min(2,int(k*3+.35*math.sin(i*.5)))]; 
            for b in range(3): z=int(z0+5+b*4+1.6*math.sin((i-x0)*.55+b*2)); A[i,m-1,z:z+2]=[WHITE,SHAL,C('#ffffff')][b]
        c=(x0+x1)//2; bolt(A,c+1,m-1,z0+18,(z1-z0-22)//2,GOLD,5)
        for a in np.arange(0,6.28,.05): i,z=int(c+15*math.cos(a)),int((z0+z1)/2+5+26*math.sin(a)); A[i:i+2,m-1,z:z+2]=np.where(A[i:i+2,m-1,z:z+2]==GOLD,GOLD,BLACK) # a loop of track
    return A
def lighthouse():
    A=arr(21,21,110); c=10.5; ash(np.hypot(*grid(21,21))<9.4,0,5,A)
    for z in range(5,70): cyl(A,c,c,6.4-2.7*z/70,z,z+1,WHITE if (z//11)%2 else RED)
    cyl(A,c,c,5.6,70,72,BLACK); cyl(A,c,c,5.4,72,74,STEEL,4.6); cyl(A,c,c,2.6,72,80,LAMP); cyl(A,c,c,4,80,81,BLACK); cone(A,c,c,4,81,8,RED)
    for a in range(0,360,60): A[int(c+3.4*math.cos(math.radians(a))),int(c+3.4*math.sin(math.radians(a))),72:80]=BLACK
    A[9:12,3:6,5:12]=TIMB; return A
def sailboat(c,l=17,h=44):
    A=arr(9,l+4,h+8); 
    for y in range(l): w=min(3,1+y*.45,1.6+(l-y)*.8); w=int(w); A[4-w:5+w,y+2,0:4]=c; A[4-w:5+w,y+2,3]=WHITE; A[4-w+1:4+w,y+2,3]=WOOD3 if w>1 else WHITE
    m=l//2; A[4,m,3:h+4]=WOOD3
    for k in range(h-8):
        a=int((l/2)*(1-k/(h-8))); A[4,m+1:m+1+a,7+k]=WHITE
        b=int((l/2-1)*(1-k/(h-12))); A[4,m-b:m,7+k]=np.where(k%9<1,c,CREAM) if b>0 else 0
    A[4,m:m+3,h+2:h+4]=c; A[3,m+4,4]=ch(SHIRT); A[3,m+4,5]=ch(SKIN); return A
def fisher(c,c2=WHITE):
    A=arr(9,17,20)
    for y in range(15): w=int(min(3,1+y*.7)); A[4-w:5+w,y+1,0:3]=c; A[4-w:5+w,y+1,3]=c2; A[5-w:4+w,y+1,3]=WOOD3
    A[2:7,9:13,4:9]=c2; A[2:7,9,6:8]=GLASS2; A[1:8,8:14,9]=c; A[4,5,4:16]=WOOD; A[4,5:9,14]=WOOD; A[4,14,4:6]=ORANGE; A[3,3,4]=ch(SHIRT); A[3,3,5]=ch(SKIN); return A
def galleon():
    A=arr(23,75,120); c=11
    for y in range(75):
        w=min(8,2+y*.55,3+(75-y)*.9); lift=int(max(0,(14-y)*.5)+max(0,(y-58)*.45)); w=int(w); top=9+lift+(8 if y>54 else 4 if y<14 else 0); A[c-w+1:c+w,y,0:3+lift//2]=WOOD2; A[c-w:c+w+1,y,2+lift//2:top]=TIMB; A[c-w:c+w+1,y,6+lift]=GOLD; A[c-w+1:c+w,y,4:top]=WOOD2; A[c-w+1:c+w,y,top-2]=WOOD3; A[c-w+1:c+w,y,top-1]=0
        if 14<=y<=54 and y%5==0: A[c-w,y,4]=BLACK; A[c+w,y,4]=BLACK
    A[6:17:2,74,12:16]=LIT; sc=[C('#fbf4e2'),C('#e7d3b0')]
    for y0,h in((16,58),(35,72),(56,52)):
        A[c-1:c+1,y0:y0+2,5:h+12]=WOOD2; A[c-3:c+3,y0-2:y0+4,h-8:h-6]=WOOD
        for z,w,hh in((16,10,20),(40,8,14)):
            if z+hh>h: continue
            A[c-w:c+w,y0-1,z+hh]=WOOD2
            for k in range(hh): b=int(2.2*math.sin(math.pi*k/hh)); A[c-w:c+w,y0-1-b:y0-b+1 if b else y0,z+k]=sc[(k//5)%2]
        for k in range(8): A[c,y0+1:y0+2+k%4+3,h+4+k]=POST[1]
    for y in range(0,9): A[c-1:c+1,y,14-y:17-y]=WOOD2
    return A
def stall(c):
    A=arr(9,7,16); A[1:8,1:6,0:4]=WOOD; A[1:8,2:5,3]=ch(FLOW); A[4,4,0:6]=ch(SHIRT); A[4,4,6]=ch(SKIN); A[2:7,2,8]=LIT
    for x in(1,7):
        for y in(1,5): A[x,y,0:9]=WHITE
    A[:,:,9]=WHITE
    for x in range(9): A[x,1:6,10]=c if x%2 else WHITE; A[x,2:5,11]=c if x%2 else WHITE
    return A
def parasol(c):
    A=arr(7,7,12); A[3,3,0:8]=WHITE; A[1:6,1:6,7]=c; A[0:7,2:5,7]=c; A[2:5,0:7,7]=c; A[2:5,2:5,8]=WHITE; A[3,3,9]=c; A[2:5,3,2]=WOOD3; A[1,3,0:2]=WOOD; A[5,3,0:2]=WOOD; A[1,3,2]=ch(SHIRT); A[1,3,3]=ch(SKIN); A[5,3,2]=ch(SHIRT); A[5,3,3]=ch(SKIN); return A
def carp(c,bus=False):
    l=20 if bus else 9; h=10 if bus else 4; A=arr(5,l,14); A[0:5,:,1:h]=c; A[0:5,1:l-1 if bus else l-2,3 if not bus else 5:h]=GLASS
    if not bus: A[0:5,0:2,3]=0; A[1:4,2:7,4]=c
    else: A[:,:,h-1]=c; A[:,::4,5:h]=c
    for y in(1,l-3): A[0,y:y+2,0:2]=BLACK; A[4,y:y+2,0:2]=BLACK
    A[1:4,1:l-1,0]=BLACK; A[0,0,2]=LAMP; A[4,0,2]=LAMP; A[0,l-1,2]=RED; A[4,l-1,2]=RED; return A
def fountain(r=9,h=16):
    n=2*r+3; A=arr(n,n,h+10); c=n/2; cyl(A,c,c,r,0,3,STN[0],r-1.3); cyl(A,c,c,r-1.3,0,2,POOL); cyl(A,c,c,2,0,7,STN[1]); cyl(A,c,c,r*.45,7,8,STN[0]); cyl(A,c,c,r*.4,8,9,POOL); cyl(A,c,c,1,8,h,FOAM); cyl(A,c,c,1.8,h-3,h,FOAM); return A
def station(w,d,c,rc,z=16,gap=None): # rails along y; platforms left and right, a roof on posts
    A=arr(w,d,z+40); g=gap or 5; k=w//2
    for a,b in((0,k-g),(k+g,w)): A[a:b,:,0:z]=STN[2]; A[a:b,:,z-1]=STN[0]; A[a if a else b-1,:,z-1]=YEL
    A[k-g-1,:,z-1]=YEL; A[k+g,:,z-1]=YEL; A[0,:,z-1]=STN[0]; A[w-1,:,z-1]=STN[0]
    for j in list(range(1,d-2,9))+[d-3]:
        for i in(1,k-g-3,k+g+1,w-3): A[i:i+2,j:j+2,z:z+18]=c
    M=np.ones((w,d),bool); fill(A,M,z+18,z+20,WHITE); A[0,::2,z+18]=BULB; A[w-1,::2,z+18]=BULB; A[::2,0,z+18]=BULB; A[::2,d-1,z+18]=BULB; roof(A,M,z+20,rc,1,0,9)
    for j in range(4,d-4,3):
        for i in(k-g-5,k-g-3,k+g+3,k+g+5):
            if 1<i<w-2 and rng.random()<.8 and not A[i,j,z]: A[i,j,z]=ch(SHIRT); A[i,j,z+1]=ch(SHIRT); A[i,j,z+2]=ch(SKIN); A[i,j,z+3]=ch(HAIR)
    for s in range(z): j=2+s; A[-3:,j:j+2,0:max(0,z-s)]=np.where(A[-3:,j:j+2,0:max(0,z-s)]>0,STN[2],0)
    return A
def droptower():
    A=arr(31,31,190); c=15.5; cyl(A,c,c,13,0,2,STN[1]); cyl(A,c,c,11,2,3,WOOD3); m=sq(31,13)
    for z in range(3,150): # lattice mast
        k=(z//2)%6; A[13:18:4,13,z]=WHITE; A[13:18:4,17,z]=WHITE; q=13+min(4,k); A[q:q+1,13,z:z+2]=RED; A[30-q,17,z:z+2]=RED; A[13,q,z:z+2]=RED; A[17,30-q,z:z+2]=RED; A[14:17,14:17,z]=STEEL2
        if z%12<2: A[13:18,13,z]=WHITE; A[13:18,17,z]=WHITE; A[13,13:18,z]=WHITE; A[17,13:18,z]=WHITE
    cyl(A,c,c,5.5,150,152,WHITE); cyl(A,c,c,6,152,154,RED); [A.__setitem__((int(c+5.5*math.cos(a)),int(c+5.5*math.sin(a)),153),BULB) for a in np.arange(0,6.28,.4)]; z=cone(A,c,c,5,154,14,WHITE,RED); A[15,15,z:z+4]=C('#ff4040',1,'blink'); return A
def headroom(x0,x1,y0,y1): return int(low[max(0,x0):x1,max(0,y0):y1].min())
# ---- set them out
P['tower']=(300,330); put(belltower(),300,330,name='tower',mark=2); 
put(stonewall(60,38,4,.5,3,((20,34),)),290,287,0,name='wall'); put(stonewall(30,34,9,.6),338,281,0,name='wall2',must=False); put(stonewall(34,24,12,.45),262,300,1,name='wall3',must=False)
P['gate']=(430,92); put(gate(),430,94,name='gate')
for x0,x1 in((286,383),(478,608)):
    m=box(x0,x1,93,96)&~occ; V[m,G:G+9]=STN[1]; xs,ys=np.nonzero(m); V[xs,ys,G+9]=np.where(xs%4<2,STN[0],0); occ|=grow8(m)
put(station(27,40,TIMB,SLR,14,4),480,266,name='st1'); P['st1']=(480,266)
put(station(25,30,TEAL,TEAL,11,4),515,592,1,name='st2')
put(lighthouse(),124,60,name='light'); P['light']=(124,60)
put(droptower(),582,330,name='drop'); P['drop']=(582,330)
P['rad']=(560,146); occ[514:606,130:163]=True; P['karussell']=(494,112); occ[471:517,89:135]=True; P['kette']=(583,220); occ[556:611,193:248]=True; P['tassen']=(582,280); occ[559:606,257:304]=True
put(moderne(132,30,9,(74,116,16,68)),306,530,name='hotel'); P['hotel']=(306,530); put(moderne(38,64,7,None,2),238,520,name='h2',must=False); put(moderne(44,34,6,None,3),400,520,name='h3',must=False); put(moderne(44,34,5,None,4),582,388,name='h4',must=False)
# the old town: church on the hill, wall with round towers, houses in rows
# garden of the hotel: pool, maze, lavender
m=ell(292,492,34,8)<1; w_=m&~occ; V[w_,G-1]=POOL; e=grow8(m)&~m; V[e,G-1]=WHITE; m=grow8(m,5)&~grow8(m); K[m]=MARB[0]; V[m,G-1]=MARB[0]; occ|=ell(292,492,42,15)<1
for k in range(13):
    for y in(480,504): put(parasol(ch([POST[1],WHITE,YEL,TEAL])),258+k*6,y,must=False,mark=0) if k%2==0 else None
mz=box(372,426,452,500); cx_,cy_=(X.astype(int)-372)//3,(Y.astype(int)-452)//3; K[mz]=SAND; V[mz,G-1]=SAND; hed=np.zeros((18,16),bool); hed[::2,::2]=True; hed[[0,-1]]=True; hed[:,[0,-1]]=True
for a in range(2,16,2):
    for b in range(2,14,2): d_=ch([(1,0),(-1,0),(0,1),(0,-1)]); hed[a+d_[0],b+d_[1]]=True
hed[8,0]=False; hed[9,-1]=False; q=mz&hed[np.clip(cx_,0,17),np.clip(cy_,0,15)]&~occ; V[q,G:G+6]=pick(noise(3,77),[DGREEN,FIR[1]])[q][:,None]; occ|=mz
LAV=[C('#8a63c4'),C('#7a52b8'),C('#a07fd6')]
for y in range(588,611,4):
    m=box(222,432,y,y+2)&~occ&~PATH; V[m,G]=PINE[0]; q=m&(cell(1,40+y)<.85); V[q,G+1]=pick(cell(2,41),LAV)[q]; occ|=m
put(church(),92,338,name='church'); P['church']=(92,338); 
WAL=[STN[0],STN[1],STN[3],C('#dccba2'),C('#d9c096'),C('#d8cdb8'),C('#cfa983'),C('#d9d6cc')]
def house_t(w,d,st):
    A=house(w,d,st,ch(WAL),ch(ROOFT),ch(['hip','gable','gable']),trim=STN[0],shop=rng.random()<.3,sh=8,lit=.5); f=A[:,:,:st*8]; sh=ch(SHUT); q=(f==LIT)|(f==GLASS)
    for a in(1,-1): # shutters beside the windows of the front and the back
        for j in(2,1+d): n=np.roll(q[:,j],a,0)&~q[:,j]&(f[:,j]>0); n[:,:8]&=True; f[:,j][n]=sh
    return A
for x in(32,107,182,258): A=arr(17,17,60); ash(np.hypot(*grid(17,17))<7.6,0,26,A); cyl(A,8.5,8.5,8.4,26,28,STN[0]); cyl(A,8.5,8.5,8.4,28,30,STN[1],7); cone(A,8.5,8.5,7,28,17,ROOFT[0]); A[8,1,12:18]=LIT; put(A,x,232,must=False,name='tower r')
m=box(30,262,228,232)&~occ; g=np.zeros_like(m)
for x in(64,150,214): g|=abs(X-x)<5
for x in range(30,262):
    for y in range(228,232):
        if not occ[x,y]: h=15 if not g[x,y] else 0; V[x,y,L[x,y]:G+9]=0; b=G+(9 if g[x,y] else 0); V[x,y,b:G+16]=np.asarray(STN,np.uint8)[(np.arange(b,G+16)//3*7+x//3*(5+np.arange(b,G+16)//3))%4]; V[x,y,G+16:G+18]=STN[0] if x%4<2 and y in(228,231) else 0; occ[x,y]=not g[x,y]
nh=0; lanes=(abs(X-64)<4)|(abs(X-150)<4)|(abs(X-214)<4)|(ell(92,310,20,7)<1); occ|=lanes&town
rows=[(x0,x1,y) for x0,x1 in((30,60),(68,146),(154,210),(218,262)) for y in np.cumsum([242]+[int(q) for q in rng.integers(18,25,9)]) if y<432]
for x0,x1,y in rows:
    x=x0+int(rng.integers(0,3)); y=int(y)
    while x<x1:
        w=int(rng.integers(11,18)); d=int(rng.integers(12,15)); 
        for w in(w,12,9):
            c=x+w//2+2; s=(slice(c-w//2-1,c+w//2+2),slice(y-d//2-1,y+d//2+2))
            if s[0].stop<x1+2 and rng.random()<.96 and town[s].all() and not occ[s].any() and not XING[s].any():
                z=int(L[s].max()); room=(headroom(s[0].start-1,s[0].stop+1,s[1].start-1,s[1].stop+1)-z-w//2-6)//8
                st=min(int(rng.integers(2,5)),room)
                if st>=1 and put(house_t(w,d,st),c,y,0,must=False,mark=0,name='house') is not None: nh+=1; x+=w; break
        x+=1 if rng.random()<.8 else 7
occ&=~(lanes&town&~(V[:,:,G+20]>0)&~TRK) ; print('houses',nh)
# boats and the island
def boat_(A,x,y,r,name):
    A=np.rot90(A,r,(0,1)); n,m,h=A.shape; x0,y0=x-n//2,y-m//2; s=(slice(x0,x0+n),slice(y0,y0+m)); f=A.any(2)
    if not sea[s].all() or (V[s][:,:,G-1:].any(2)&f).any(): SKIPPED.append((name,x,y)); return
    v=V[s][:,:,G-1:G-1+h]; v[A>0]=A[A>0]
boat_(galleon(),196,168,1,'ship'); P['ship']=(196,168)
for k,x in enumerate(range(30,150,16)): boat_(fisher([BLUE,RED,GREEN,TEAL,ORANGE,POST[1],YEL][k%7]),x,192,0,'fisher')
for k,y in enumerate(range(76,140,14)): boat_(sailboat([BLUE,RED,TEAL,NAVY][k%4],17,40),244,y,3,'sail')
for x,y,r,c in((180,96,0,RED),(96,150,3,BLUE),(100,24,1,TEAL),(200,26,0,NAVY),(40,40,3,ORANGE),(150,112,2,GREEN),(70,170,1,POST[1])): boat_(sailboat(c,19,46),x,y,r,'sail')
A=house(9,11,1,WHITE,ROOFT[0],'gable',shop=False); put(A,50,114,name='chapel',must=False)
for k in range(5): # jetties
    x=225; y=83+k*14
    if y<140: m=box(232,263,y-1.5,y+1.5)&sea&~V[:,:,G].astype(bool); V[m,G-1:G+1]=WOOD
# car park
for y in(24,48):
    for x in range(296,620,8):
        if 420<x<438: continue
        V[x,y-6:y+7,G-1]=LINE
        if rng.random()<.8 and not V[x+1:x+7,y-5:y+5,G:].any(): put(carp(ch([RED,WHITE,BLACK,BLUE,STEEL2,YEL,GREEN,SLATE,TEAL])),x+4,y,ch([0,2]),mark=0)
for x,c in((310,WHITE),(500,SKYB)): put(carp(c,True),x,6,1,mark=0,must=False)
put(fountain(9,18),430,152,name='fountain'); put(fountain(8,14),320,462,name='fountain2')
print('buildings, skipped',len(SKIPPED),{n:sum(s[0]==n for s in SKIPPED) for n in{s[0] for s in SKIPPED}})
# ================= small things
PATH&=~occ
def lamps(pts,f=lamp):
    for x,y in pts:
        if isfree(x,y,1) and L[x,y]>=G and not TRK[x,y] and low[x,y]>L[x,y]+14: f(x,y,int(L[x,y]))
lamps([(x,y) for x in(416,443) for y in range(104,180,13)]); lamps([(x,y) for y in(179,193) for x in range(292,610,15)]); lamps([(x,226) for x in range(20,262,17)]+[(x,207) for x in range(28,262,17)]); lamps([(x,y) for x in(539,553) for y in range(84,430,15)]); lamps([(x,y) for y in(423,438) for x in range(160,612,16)])
lamps([(int(300+45*math.cos(a)),int(318+35*math.sin(a))) for a in np.arange(0,6.28,.42)]); lamps([(int(430+31*math.cos(a)),int(152+23*math.sin(a))) for a in np.arange(.2,6.28,.5)]); lamps([(x,y) for x in(350,364) for y in range(196,262,14)]); lamps([(x,y) for x in range(136,262,14) for y in(56,)]); lamps([(x,y) for x in(434,446) for y in range(446,600,16)]); lamps([(x,y) for x in range(224,436,16) for y in(573,585)]); lamps([(x,y) for x in(286,) for y in range(66,205,14)])
for x,y in((292,316),(308,316),(286,330),(314,330)): V[x,y,G:G+2]=FLOOD; occ[x,y]=True
def chain(x0,y0,x1,y1): # bulbs between two posts
    n_=int(max(abs(x1-x0),abs(y1-y0))); 
    for x,y in((x0,y0),(x1,y1)):
        g=int(L[x,y]) if 0<=x<NX else 0
        if occ[x,y] or V[x,y,g:g+17].any(): return
    for x,y in((x0,y0),(x1,y1)): V[x,y,int(L[x,y]):int(L[x,y])+17]=BLACK; occ[x,y]=True
    p=None
    for k in range(n_*4+1):
        t=k/(n_*4); x,y=int(x0+.5+(x1-x0)*t),int(y0+.5+(y1-y0)*t); z=int(L[x0,y0]+16-round(6*4*t*(1-t)/2)); 
        if V[x,y,z] or ROOM[x,y,z]: continue
        V[x,y,z]=NEON2[(x+y)//2%5] if (x+y)%2==0 else BLACK
        if p and p!=z: V[x,y,min(p,z):max(p,z)+1]=BLACK
        p=z
NEON2=[C(c,1) for c in('#ffcf6a','#ff7a5a','#7fe0ff','#ffe9a0','#b9ff7a')]
for x in range(296,606,20): chain(x,181,x+8,191)
for y in range(100,420,20): chain(541,y,551,y+6)
for y in range(108,180,12): chain(419,y,440,y+4)
for x in range(24,256,18): chain(x,208,x+8,225)
for x in range(160,600,22): chain(x,425,x+9,436)
for x in range(476,610,18): chain(x,170,x+14,178)
n=0
for _ in range(9000):
    x,y=int(rng.integers(20,612)),int(rng.integers(64,606))
    if PATH[x-5:x+6,y-5:y+6].all() and isfree(x,y,6) and not(418<x<442) and headroom(x-5,x+6,y-5,y+6)>40 and not town[x,y] and not(268<x<332 and 280<y<330):
        if n<90: put(stall(ch([RED,BLUE,GREEN,ORANGE,MAG,TEAL])) if n%3==0 else parasol(ch([RED,BLUE,YEL,GREEN,ORANGE,MAG])),x,y,ch([0,1,2,3]),mark=2); n+=1
print('stalls',n)
for k,x in enumerate(range(396,466,10)):
    if isfree(x,63,1): A=arr(8,3,40); flag(A,1,1,0,[RED,POST[1],YEL,TEAL][k%4],WHITE,[RED,POST[1],YEL,TEAL][k%4],h=26); put(A,x,63,must=False)
for i in range(6): # flower garden with low hedges
    for j in range(5):
        x,y=294+i*9,106+j*14; m=box(x,x+7,y,y+11)&~occ&~PATH; e=m&~shrink(m); V[e,G:G+2]=DGREEN; f=shrink(m)&(cell(1,60+i)<.8); V[f,G]=pick(cell(3,50+i*5+j),[FLOW[(i+j)%6],FLOW[(i+j)%6],FLOW[(i+2*j+1)%6]])[f]; f&=cell(1,61+j)<.5; V[f,G+1]=FLOW[(i+j)%6]; occ|=m
gp=box(290,349,102,176)&~occ&~PATH; K[gp]=pick(noise(3,55),[SAND,C('#dccb9c')])[gp]; V[gp,G-1]=K[gp]
for x in range(357,398,9):
    for y in range(104,176,9):
        if isfree(x,y,2) and not PATH[x,y] and not high[x,y]: olive(x+int(rng.integers(-1,2)),y+int(rng.integers(-1,2)),G)
# trees
view=(X>276)&(X<326)&(Y<300)&(Y>60)      # from here one looks at the tower
free=~occ&~PATH&~high; dens=noise(26,20); cnt=0
for x,y in((272,268),(331,272),(268,278),(338,262),(344,290),(258,316),(256,322),(262,328),(346,322),(341,334),(348,338),(275,346),(326,350),(265,352)): 
    if isfree(x,y,2) and not PATH[x,y]: pine(x,y,int(L[x,y]),int(rng.integers(13,24)))
for x,y in((283,262),(328,254),(284,250),(331,262),(322,268),(289,266)): 
    if not PATH[x,y] and not V[x,y,G:].any(): boulder(x,y,G,rng.uniform(2.2,3.6))
for x,y in sorted(zip(rng.integers(5,625,42000),rng.integers(12,625,42000)),key=lambda p:-p[1]):
    x,y=int(x),int(y)
    if not free[x,y] or V[x,y,L[x,y]:].any() or not isfree(x,y,2,True): continue
    if x<5 or y<12 or x>624 or y>624: continue
    z=int(L[x,y]); 
    if cliff[x,y]:
        if np.ptp(L[x-1:x+2,y-1:y+2])<7 and rng.random()<.5: (pine if rng.random()<.6 else bush)(x,y,z)
        continue
    if z<G: continue
    outer=x>621 or y>620; r=rng.random()
    if town[x,y]: cypress(x,y,z) if r<.5 else None; continue
    if r>(1 if outer else .22+dens[x,y]*.6): continue
    if view[x,y]: 
        if rng.random()<.35: bush(x,y,z)
        continue
    f=rng.random()
    if island[x,y] or 236<y<440 and 262<x<470: (pine if f<.62 else bush if f<.85 else cypress)(x,y,z)
    elif y>440 and 214<x<440: (palm if f<.4 else cypress if f<.65 else tree)(x,y,z)
    elif y>440: (fir if f<.45 else pine)(x,y,z)
    elif x>540: (palm if f<.5 else tree)(x,y,z)
    else: (tree if f<.35 else pine if f<.75 else cypress if f<.9 else bush)(x,y,z)
    cnt+=1
print('trees',cnt)
ix=np.arange(NX)[:,None]; iy=np.arange(NY)[None]
gm=np.isin(K,GRASS)&~occ&~PATH&~V[ix,iy,np.minimum(L,NZ-1)].astype(bool); q=gm&(noise(11,21)>.55)&(rng.random((NX,NY))<.16); xs,ys=np.nonzero(q); V[xs,ys,L[xs,ys]]=pick(cell(9,22),FLOW)[xs,ys]; q=gm&~q&(rng.random((NX,NY))<.12); xs,ys=np.nonzero(q); V[xs,ys,L[xs,ys]]=pick(cell(4,29),PINE+LEAF)[xs,ys]
# visitors
walk=PATH&~occ&(low>L+7); xs,ys=np.nonzero(walk); w=.35+1.3*noise(18,23)[xs,ys]+1.0*((abs(xs-430)<14)|(ys<226)&(ys>205)); w*=np.where(ell(300,318,50,42)[xs,ys]<1,.3,1); idx=rng.choice(len(xs),6500,replace=False,p=w/w.sum()); n=0
for x,y in zip(xs[idx],ys[idx]):
    if not V[x,y,L[x,y]:L[x,y]+6].any(): person(int(x),int(y),int(L[x,y])); n+=1
for _ in range(400): # balloons in the hands of children
    k=rng.integers(len(xs)); x,y=int(xs[k]),int(ys[k]); g=int(L[x,y])
    if V[x,y,g+4] and not V[x,y,g+5:g+16].any(): V[x,y,g+5:g+9]=WHITE; V[x,y,g+9:g+12]=ch(SHIRT)
print('people',n)
V[:,:,0]=np.where(V[:,:,0]==0,SOIL,V[:,:,0])
V.transpose(2,1,0).tofile('v.raw'); way=lambda w:np.c_[w.q[:,:2],w.q[:,2]*2].round(2)[::2].tolist()
json.dump(dict(pal=PAL,dim=[NX,NY,NZ],g=G,roofs={},plots=P,rails=[[round(a,2) for a in p] for p in RL]),open('meta.json','w'))
np.save('v.npy',V); print('voxels',int((V>0).sum()),'colours',len(PAL)-1,'top',int(np.nonzero(V.any((0,1)))[0].max())); topview(V,PAL,'top.png',2)
