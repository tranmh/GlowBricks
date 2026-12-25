# Tools for the model of Hanoi. x: right (east), y: back (north), z: up in layers of half a cell. Small arrays have their front in the south.
import numpy as np, math
NX,NY,NZ=1024,768,256; V=np.zeros((NX,NY,NZ),np.uint8); PAL=[None]; rng=np.random.default_rng(1010); G=12; W=6
def C(c,glow=0,fx=None):
    k=dict(color=c)
    if glow:k['glow']=glow
    if fx:k['effect']=fx
    if k not in PAL:PAL.append(k)
    assert len(PAL)<256; return PAL.index(k)
Y,X=np.meshgrid(np.arange(NY)+.5,np.arange(NX)+.5)
def noise(s,seed):
    r=np.random.default_rng(seed).random((int(NX/s)+3,int(NY/s)+3)); a,b=X/s,Y/s; i,j=a.astype(int),b.astype(int); f,g=a-i,b-j; f=f*f*(3-2*f); g=g*g*(3-2*g)
    return (r[i,j]*(1-f)+r[i+1,j]*f)*(1-g)+(r[i,j+1]*(1-f)+r[i+1,j+1]*f)*g
cell=lambda s,seed:np.random.default_rng(seed).random((NX//s+3,NY//s+3))[X.astype(int)//s,Y.astype(int)//s]
pick=lambda n,p:np.asarray(p,np.uint8)[np.clip((n*len(p)).astype(int),0,len(p)-1)]
ch=lambda l:l[int(rng.integers(len(l)))]
def grow8(m,n=1):
    for _ in range(n): p=np.pad(m,1); p=p|np.roll(p,1,0)|np.roll(p,-1,0); p=p|np.roll(p,1,1)|np.roll(p,-1,1); m=p[1:-1,1:-1]
    return m
def shrink(m,n=1): # what lies outside counts as empty
    for _ in range(n): p=np.pad(m,1); p=p&np.roll(p,1,0)&np.roll(p,-1,0); p=p&np.roll(p,1,1)&np.roll(p,-1,1); m=p[1:-1,1:-1]
    return m
def inset(M,most=99):
    T=np.zeros(M.shape,int); m=M
    while m.any() and most>0: T+=m; m=shrink(m); most-=1
    return T
box=lambda x0,x1,y0,y1:(X>x0)&(X<x1)&(Y>y0)&(Y<y1)
# ---- colours
CORE=C('#8b8f96'); SOIL=C('#6f5b45'); CONC,CONC2=C('#c3c6c9'),C('#a7abb0'); WHITE,WHITE2=C('#dfe4e8'),C('#bcc5cd'); STEEL,STEEL2=C('#b4bcc4'),C('#8f99a3'); BLACK=C('#1d2026'); DARK=C('#2f353d')
GL=[C(c) for c in('#3f6f94','#4b7fa6','#35618a')]; GB=[C(c) for c in('#2d5f9a','#3a72b0','#255088')]; GN=[C(c) for c in('#4f8a8f','#5b9a9c','#447a82')]; GD=[C(c) for c in('#2b3f52','#35495c','#243546')]; GS=[C(c) for c in('#86a9bf','#97b8cb','#7599b1')]
LIT=C('#ffe2a0',.8); LIT2=C('#fff1cf',.75); LIT3=C('#cfe6ff',.65); WARM=C('#ffc36a',.9); YEL=C('#ffd21f',.85); REDL=C('#ff3a2a',1,'blink'); BLUEL=C('#4aa8ff',.9); FLOOD=C('#ffe9b0',.55); GREENL=C('#8ee08a',.6)
GRAN,GRAN2,GRAN3=C('#a8604f'),C('#8f4d40'),C('#bd7a66'); SAND,SAND2,SAND3=C('#e4d3b0'),C('#d3bf98'),C('#c4ae86'); REDS,REDS2=C('#a2493a'),C('#8a3a2e'); BRICK,BRICK2=C('#b0603f'),C('#99502f')
SLATE=[C('#4a515b'),C('#565e69'),C('#3f4650')]; TILE=[C('#b5573a'),C('#a34a30'),C('#c46a48')]; COPPER,COPPER2=C('#6fb59a'),C('#5aa088'); GOLD=C('#f0b929',.3); GRAVEL=C('#a9a79f'); GROOF=C('#7f9a5a')
STUC=[C(c) for c in('#f1e6d0','#ead3a2','#e7c0a0','#d9d3c5','#cfdcd8','#f3efe6','#e3b98a','#d8a79a')]; TIMB=C('#5a3a26'); WOOD=C('#8a5f3c')
ASPH=[C('#55595f'),C('#5d6167')]; WALK=C('#b9b6ae'); PLAZA,PLAZA2,PLAZA3=C('#cdc5b5'),C('#bdb4a2'),C('#a8a093'); COBB=[C('#9a8f84'),C('#a99d90')]; MARK=C('#eef0f0'); RAIL=C('#8d8176')
GRASS=[C('#6fae4a'),C('#7dba55'),C('#62a041')]; WATER=[C('#3c7f93'),C('#468b9e'),C('#347287')]; POOL=C('#52c4dc',.15); QUAY=C('#a98f78')
TREE=[C('#3f8a3f'),C('#4f9a45'),C('#5fa84c'),C('#357a3c')]; AUT=C('#c98d2f'); TRUNK=C('#6a4d35'); FLOW=[C('#d8436a'),C('#f0d24a'),C('#ffffff')]
SKIN=C('#e0ae86'); SKIN2=C('#8a5a3c'); HAIR=[C('#2b1d14'),C('#6b4426'),C('#d8b468')]; CLO=[C(c) for c in('#d23b36','#2f6fc0','#f2c230','#3f9a58','#7a4fa0','#e9ecef','#e8772e','#26303d')]
CAR=[C('#e9ecef'),C('#26303d'),C('#d23b36'),C('#2f6fc0'),C('#b4bcc4'),C('#f3ead0')]; SUN=[C(c) for c in('#d23b36','#f4f5f6','#f2c230','#2f6fc0')]; EUB=C('#1f4fd0',.5)
def smooth(p,n=8):
    p=np.array(p,float); q=np.vstack([2*p[0]-p[1],p,2*p[-1]-p[-2]]); o=[]
    for i in range(1,len(q)-2):
        for t in np.arange(n)/n: a,b,c,d=q[i-1:i+3]; o.append(.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3))
    return np.array(o+[p[-1]])
def line(pts,r): # distance and length along the line for the cells near it, and the side
    D=np.full((NX,NY),1e9); S=np.zeros((NX,NY)); E=np.zeros((NX,NY)); s=0
    for (ax,ay),(bx,by) in zip(pts[:-1],pts[1:]):
        l=math.hypot(bx-ax,by-ay); q=(slice(int(max(0,min(ax,bx)-r-2)),int(max(0,min(NX,max(ax,bx)+r+3)))),slice(int(max(0,min(ay,by)-r-2)),int(max(0,min(NY,max(ay,by)+r+3))))); x,y=X[q],Y[q]
        if x.size and l>0:
            ux,uy=(bx-ax)/l,(by-ay)/l; t=np.clip((x-ax)*ux+(y-ay)*uy,0,l); d=np.hypot(x-ax-t*ux,y-ay-t*uy); m=d<D[q]; D[q][m]=d[m]; S[q][m]=(s+t)[m]; E[q][m]=(ux*(y-ay)-uy*(x-ax))[m]
        s+=l
    return D,S,E
# ---- small arrays
def grid(n,d): return np.meshgrid(np.arange(n)+.5-n/2,np.arange(d)+.5-d/2,indexing='ij')
def arr(w,d,h): return np.zeros((w,d,h),np.uint8)
def fill(A,M,z0,z1,c): A[M,int(z0):int(z1)]=c
def style(wall,glass,p=3,m=1,s=1,fh=5,lit=.2,rnd=False,wall2=None,lits=None): return dict(wall=wall,glass=glass,p=p,m=m,s=s,fh=fh,lit=lit,rnd=rnd,wall2=wall2,lits=lits or [LIT,LIT2,LIT,LIT3])
def skin(A,M,z0,z1,st,core=True): # walls with windows around any mask
    z0,z1=int(z0),int(z1)
    if z1<=z0 or not M.any(): return
    e=M&~shrink(M); p=np.pad(M,1); fy=~(p[1:-1,2:]&p[1:-1,:-2]); I,J=np.nonzero(e); al=fy[I,J]
    if st['rnd']: c=np.array(np.nonzero(M)).mean(1); r=max(np.hypot(I-c[0],J-c[1]).mean(),1); u=np.round((np.arctan2(J-c[1],I-c[0])+math.pi)*r).astype(int)
    else: u=np.where(al,I-I.min(),J-J.min())
    face=np.where(al,np.where(J>M.shape[1]/2,1,0),np.where(I>M.shape[0]/2,3,2)) if not st['rnd'] else np.zeros(len(I),int)
    z=np.arange(z0,z1); fl=(z-z0)//st['fh']; r_=(z-z0)%st['fh']; n=fl.max()+1; k=u//st['p']; T=rng.random((4,k.max()+1,n)); Q=rng.integers(0,len(st['glass']),(4,k.max()+1,n)); R=rng.integers(0,len(st['lits']),(4,k.max()+1,n))
    whole=rng.random(n)<.05; t=T[face,k][:,fl]; q=np.array(st['glass'],np.uint8)[Q[face,k][:,fl]]; l=np.array(st['lits'],np.uint8)[R[face,k][:,fl]]
    win=(u%st['p']>=st['m'])[:,None]&(r_>=st['s'])[None]; c=np.where((t<st['lit'])|whole[fl][None]&(t<.8),l,q); w=np.full(c.shape,st['wall'],np.uint8)
    if st['wall2']: w[:,r_<st['s']]=st['wall2']
    A[I,J,z0:z1]=np.where(win,c,w)
    if core: A[M&~e,z0:z1]=CORE
def crown(A,M,z,h,c,c2=None): e=M&~shrink(M); fill(A,M,z-1,z,GRAVEL); fill(A,e,z-1,z+h,c); (c2 and fill(A,e,z+h-1,z+h,c2))
def gear(A,M,z,k=4): # machines on a flat roof
    I,J=np.nonzero(shrink(M,3)); 
    for _ in range(k):
        if len(I)<9: return
        n=int(rng.integers(len(I))); i,j=I[n],J[n]; w,d=int(rng.integers(2,5)),int(rng.integers(2,5)); m=np.zeros_like(M); m[i:i+w,j:j+d]=True; fill(A,m&shrink(M,2),z,z+int(rng.integers(2,5)),ch([STEEL,CONC,STEEL2]))
def mast(A,x,y,z0,z1,c=STEEL,c2=None,w=1,lamp=True):
    for z in range(z0,z1): A[x:x+w,y:y+w,z]=c2 if c2 and (z//6)%2 else c
    if lamp: A[x:x+w,y:y+w,z1:z1+2]=REDL
def hip(A,M,z,tone,over=0,cap=99,gable=None,steep=1): # returns the height
    N=grow8(M,over) if over else M; T=np.zeros(N.shape,int); q=N
    while q.any():
        T+=q
        if gable is None: q=shrink(q)
        else: p=np.pad(q,1); ax=1 if gable=='x' else 0; q=(p&np.roll(p,1,ax)&np.roll(p,-1,ax))[1:-1,1:-1]
    h=min(cap,T.max()*steep)
    for k in range(h): A[:,:,z+k][T>k//steep]=tone
    return h
def windows(A,M,z,h,c,every=3,at=1): e=M&~shrink(M); p=np.pad(M,1); a=~(p[1:-1,2:]&p[1:-1,:-2]); i,j=np.indices(M.shape); q=e&np.where(a,i%every==at,j%every==at); fill(A,q,z,z+h,c)
occ=np.zeros((NX,NY),bool); K=np.zeros((NX,NY),np.uint8)
def put(A,cx,cy,z=G,rot=0,mark=2,over=True):
    A=np.rot90(A,rot,(0,1)); x0,y0=int(cx)-A.shape[0]//2,int(cy)-A.shape[1]//2; ax,ay=max(0,-x0),max(0,-y0); A=A[ax:,ay:]; x0+=ax; y0+=ay
    v=V[x0:x0+A.shape[0],y0:y0+A.shape[1],z:z+A.shape[2]]; assert not A[:,:,v.shape[2]:].any(),'too high'; a=A[:v.shape[0],:v.shape[1],:v.shape[2]]; m=a>0 if over else (a>0)&(v==0); v[m]=a[m]
    if mark: f=grow8(np.pad(a.any(2),mark),mark); f=f[mark-min(mark,x0):,mark-min(mark,y0):]; p=occ[max(0,x0-mark):x0+a.shape[0]+mark,max(0,y0-mark):y0+a.shape[1]+mark]; p|=f[:p.shape[0],:p.shape[1]]
    return x0,y0
def person(i,j,z,c=None): V[i,j,z:z+2]=c or ch(CLO); V[i,j,z+2]=SKIN if rng.random()<.8 else SKIN2; V[i,j,z+3]=ch(HAIR)
def tree(i,j,z,r=2.6,h=5,c=None):
    c=c or ch(TREE); V[i,j,z:z+h]=TRUNK; g,k=np.ogrid[-4:5,-4:5]; q=np.hypot(g,k)
    for n,rr in enumerate((r-.9,r,r+.3,r,r-.7,r-1.6)): s=V[i-4:i+5,j-4:j+5,z+h+n]; m=(q<max(.6,rr))&(s==0); s[m]=c
def car(i,j,z,ew,c=None):
    c=c or ch(CAR); l,w=(4,2) if ew else (2,4); V[i:i+l,j:j+w,z]=BLACK; V[i:i+l,j:j+w,z+1]=c
    if ew: V[i+1:i+3,j:j+2,z+2]=GD[0]; V[i+1:i+3,j:j+2,z+3]=c; V[i+3,j:j+2,z+1]=LIT2
    else: V[i:i+2,j+1:j+3,z+2]=GD[0]; V[i:i+2,j+1:j+3,z+3]=c; V[i:i+2,j,z+1]=LIT2
# ---- Hanoi
rect=lambda x,y,w,d:(abs(x)<w/2)&(abs(y)<d/2)
OCH=[C(c) for c in('#f0c04e','#e9b340','#f3cd6c')]; SHUT=C('#2f6b4f'); LAC,LAC2=C('#b3261e'),C('#8c1c18'); RED=C('#d8201c'); STAR=C('#ffd91a',.35); BRK,BRK2=C('#a5573c'),C('#8f4833'); STONE,STONE2=C('#a9a595'),C('#8c897b'); MOSS=C('#7f8a62')
ROOFT=[C('#a4482f'),C('#b4543a'),C('#93402a')]; HAT=C('#ecd9a0'); LANT=[C('#ff3b2b',.9),C('#ffb52e',.9),C('#ff7a2b',.9)]; GRANITE,GRANITE2=C('#9a9691'),C('#7e7a76'); IRON,IRON2=C('#7a5648'),C('#694a3e')
PAST=[C(c) for c in('#f4e3b5','#f2cf86','#bfe0d2','#a9d3e6','#f3c0b0','#efe9dc','#cfe3a8','#e6b7c8','#f5d9c4')]; SIGN=[C(c) for c in('#e23b2e','#1f77c9','#f2b81f','#2f9a56','#e8662a','#f5f5f0')]
RIVER=[C(c) for c in('#b0694c','#b97458','#a66146')]; LAKE=[C(c) for c in('#4f8f7a','#5a9a84','#47846f')]; RICE=[C(c) for c in('#9ccf3f','#8cc03a','#aed957')]; EARTH=C('#8d6b48'); LOT=C('#f29ab8'); LEAF=C('#3f9d5a'); BLOS=[C('#e5472e'),C('#b678d6'),C('#f2a3c0')]; TIN=[C('#5b86a8'),C('#b0483a'),C('#6f9a7c')]
def draw3(A,p,q,c,over=True): # a thin line of which each cell touches the one before
    p,q=np.array(p,float),np.array(q,float); n=int(np.abs(q-p).max()*3)+1; o=None
    def s(a):
        if all(0<=a[i]<A.shape[i] for i in range(3)) and (over or not A[tuple(a)]): A[tuple(a)]=c
    for t in np.linspace(0,1,n+1):
        a=np.floor(p+(q-p)*t).astype(int)
        if o is not None:
            for i in(2,0,1):
                if a[i]!=o[i]: o[i]=a[i]; s(o)
        else: s(a)
        o=a.copy()
def vroof(A,M,z,tone,over=2,cap=99,steep=1,ridge=None,lift=2): # curved temple roof: the corners look up
    N=grow8(M,over); T=np.zeros(N.shape,int); q=N
    while q.any(): T+=q; q=shrink(q)
    h=min(cap,int(T.max()))*steep
    for k in range(h): A[:,:,z+k][T>k//steep]=tone
    I,J=np.nonzero(N)
    for i,di in((I.min(),1),(I.max(),-1)):
        for j,dj in((J.min(),1),(J.max(),-1)): A[i,j,z:z+lift+1]=tone; A[i+di,j,z+1]=tone; A[i,j+dj,z+1]=tone; A[i+di,j+dj,z+1]=tone
    if ridge is not None and T.max()*steep<=h:
        I,J=np.nonzero(T==T.max()); A[I,J,z+h]=ridge
        for i in(I.min(),I.max()): A[i,J.min(),z+h:z+h+2]=ridge
    return h
def star(u,v,R): # five points, one up
    r=math.hypot(u,v)
    if r<1e-6: return True
    a=abs((math.degrees(math.atan2(v,u))-90+36)%72-36); b=math.radians(a); x,y=r*math.cos(b),r*math.sin(b); k=.382*R; ix,iy=k*math.cos(math.radians(36)),k*math.sin(math.radians(36)); return (ix-R)*y-iy*(x-R)>=0
def flag(A,x,y,z,w=16,h=20,pole=True): # flag in the plane of y, the pole is at x
    for i in range(w):
        for k in range(h): A[x+i,y,z+k]=STAR if star(i+.5-w/2-.2,(k+.5-h/2)/2,h*.21) else RED
def moped(A,i,j,z,ew,c=None,hat=None):
    q=(slice(i,i+3),j) if ew else (i,slice(j,j+3)); A[q+(z,)]=BLACK; A[q+(z+1,)]=c or ch(CLO); m=(i+1,j) if ew else (i,j+1); A[m+(slice(z+2,z+4),)]=ch(CLO); A[m+(z+4,)]=hat or ch(CLO+[HAT,HAT])
