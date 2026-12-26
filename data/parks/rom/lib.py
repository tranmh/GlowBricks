# Tools for the model of old Rome. x: right (east), y: back (north), z: up. Small arrays have their front in the south.
# A layer is 0.4 cells high, as real bricks have it. Heights in these files are written in half cells, the unit in which the town was drawn: at(a,b) gives the layers
# between two such heights (5 layers for 4 half cells), rise(a,b) walks through them. What has a size in layers of its own (people, trees) says so.
import numpy as np, math
NX,NY,NZ=1024,896,128 # NZ in half cells, too
def U(h): return np.floor(np.asarray(h)*1.25+.5+1e-6).astype(int) if isinstance(h,np.ndarray) else math.floor(h*1.25+.5+1e-6) # a height -> the layer that begins there
def at(a,b=None): return slice(U(a),U(a+1 if b is None else b))
def rise(a,b): # every layer between two heights, and the height of its middle (a hair lower, so that comparing with it gives the same layers as at)
    for k in range(U(a),U(b)): yield k,(k+.5)*.8-1e-3
lot=lambda:print('lot',rng.bit_generator.state['state']['state']%10**6) # the same number as before means the same town
V=np.zeros((NX,NY,U(NZ)),np.uint8); PAL=[None]; rng=np.random.default_rng(753); G=4; W=2
def C(code,was,glow=0,fx=None): # code: an LDraw colour, or a tuple of several that take turns from layer to layer (what is seen from above has the first), or a list of several that are dealt out in blades on the ground.
    k=dict(color=code,was=was) # was: the colour before there were codes. Two names with one code stay different for the script, solid() joins them. It is also the colour of the light
    if glow:k['glow']=glow
    if fx:k['effect']=fx
    if k not in PAL:PAL.append(k)
    assert len(PAL)<256; return PAL.index(k)
def solid(V): # gives every cell one code, and one entry to all that looks the same: returns the palette
    P=[None]; key=lambda k,c:{**{q:v for q,v in k.items() if q!='was'},'color':c,**({'glowColor':k['was']} if k.get('glow') else {})}
    def new(q):
        if q not in P: P.append(q); assert len(P)<256
        return P.index(q)
    g=np.random.default_rng(8); o=g.integers(0,4,NX)[X.astype(int)]; B=g.random((NX,NY//4+2))[X.astype(int),(Y.astype(int)+o)//4] # one number for 4 cells in a row
    for z in range(V.shape[2]):
        T=np.zeros(len(PAL),np.uint8); A=V[:,:,z]; mix=[]
        for i,k in enumerate(PAL):
            if i: c=k['color']; T[i]=new(key(k,c[z%len(c)] if isinstance(c,tuple) else c[0] if isinstance(c,list) else c)); mix+=[i]*(not isinstance(c,int))
        N=T[A]
        for i in mix:
            m=A==i; l=PAL[i]['color']
            if z+1<V.shape[2]: m&=V[:,:,z+1]==0 # only what lies open; below something else the first code goes through
            if m.any(): N[m]=new(key(PAL[i],l[0])) if isinstance(l,tuple) else np.array([new(key(PAL[i],c)) for c in l],np.uint8)[(B[m]*len(l)).astype(int)]
        V[:,:,z]=N
    return P
Y,X=np.meshgrid(np.arange(NY)+.5,np.arange(NX)+.5); u8=lambda p:np.asarray(p,np.uint8)
def noise(s,seed):
    r=np.random.default_rng(seed).random((int(NX/s)+3,int(NY/s)+3)); a,b=X/s,Y/s; i,j=a.astype(int),b.astype(int); f,g=a-i,b-j; f=f*f*(3-2*f); g=g*g*(3-2*g)
    return (r[i,j]*(1-f)+r[i+1,j]*f)*(1-g)+(r[i,j+1]*(1-f)+r[i+1,j+1]*f)*g
cell=lambda s,seed:np.random.default_rng(seed).random((NX//s+3,NY//s+3))[X.astype(int)//s,Y.astype(int)//s]
pick=lambda n,p:u8(p)[np.clip((n*len(p)).astype(int),0,len(p)-1)]
ch=lambda l:l[int(rng.integers(len(l)))]
def grow(m,n=1):
    for _ in range(n): p=np.pad(m,1); m=m|p[2:,1:-1]|p[:-2,1:-1]|p[1:-1,2:]|p[1:-1,:-2]
    return m
def grow8(m,n=1):
    for _ in range(n): p=np.pad(m,1); p=p|np.roll(p,1,0)|np.roll(p,-1,0); p=p|np.roll(p,1,1)|np.roll(p,-1,1); m=p[1:-1,1:-1]
    return m
def shrink(m,n=1): # what lies outside counts as empty
    for _ in range(n): p=np.pad(m,1); p=p&np.roll(p,1,0)&np.roll(p,-1,0); p=p&np.roll(p,1,1)&np.roll(p,-1,1); m=p[1:-1,1:-1]
    return m
def inset(M,most=99): # 1 at the edge, 2 behind it ...
    T=np.zeros(M.shape,int); m=M
    while m.any() and most>0: T+=m; m=shrink(m); most-=1
    return T
def bx(x0,x1,y0,y1,z0,z1,c): V[max(0,int(x0)):max(0,int(x1)),max(0,int(y0)):max(0,int(y1)),at(max(0,int(z0)),max(0,int(z1)))]=c
box=lambda x0,x1,y0,y1:(X>x0)&(X<x1)&(Y>y0)&(Y<y1)
# ---- colours: LDraw codes (src/engine/ldraw/colors.ts), chosen in the light of the app next to the old ones. Lists keep their length where lots are drawn from them, or another town comes out
TILE=[C(508,'#c8643c'),C(128,'#b9552f'),C(450,'#d47a4a'),C(128,'#a94a2b'),C(450,'#dc8c5c')]; TRAV,TRAV2,TRAV3=C((15,78),'#e6dcc3'),C((503,78),'#d8cdb1'),C((503,19),'#c9bd9f'); MARB,MARB2,CELLA=C(15,'#f5f2ea'),C(15,'#e4dfd2'),C(503,'#e4dfd2'); GRAN=C(71,'#8c8f94'); PORPH=C(320,'#7a2f45'); GIALLO=C(424,'#e0b65a')
BRICK=[C(128,'#b5653f'),C((128,422),'#a1563a'),C(422,'#8e4b33')]; TUFF=C((28,84),'#9a8a6c'); STUC=[C(*c) for c in((78,'#efe3c8'),(19,'#e9cf9a'),(371,'#e2b077'),(92,'#d98f6a'),(450,'#c96f52'),(15,'#f2ecdd'))]; POMP=C((4,216),'#a5322a'); BRONZE=C((330,484),'#7a6a3a'); GOLD=C(14,'#f2c23e',.25); GILT=C(191,'#d9a531')
PAVE=[C(72,'#6f7174'),C([72,72,71],'#7d7f82')]; FORUM=C([15,15,15,78,503],'#cfc8b6'); FORUM2=C(503,'#bfb7a3'); SAND=C(78,'#e2c98f'); SAND2=C(19,'#d6ba7c'); EARTH=C(84,'#a58c62'); LANE=[C([503,19,371],'#b5a382'),C([503,503,19,371],'#a99775')]; GRASS=[C([10,10,10,10,330],'#86a85a'),C([10,10,330],'#76994c'),C([10,10,10,10,510],'#98b566')]; FIELD=C([18,18,19],'#c9b85a'); FURROW=C(86,'#8d6f48')
# the river from its banks to the middle, then pools
TIBER=[C(3,'#5b9ca0'),C([3]*7+[321],'#4f8f94'),C([3,3,3,321],'#4f8f94'),C([3]*5+[321]*3,'#458287')]; FOAM=C(9,'#a5cdd0'); POOL=C(322,'#3fb3bf',.1); POOL2=C(232,'#55d0d8',.15)
PINE=[C(2,'#2f6b3a'),C(2,'#3b7a44')]; CYP=[C(288,'#1f4a30'),C(288,'#2a5a3a')]; OLIVE=C((378,330),'#8a9a6a'); PLANE=[C(10,'#5f9440'),C(10,'#74a84e')]; TRUNK=C(370,'#6a4d35'); WOOD,WOOD2=C(86,'#7a5230'),C(6,'#5d3d24'); AWN=[C(*c) for c in((4,'#c23b2e'),(1,'#2f6fa8'),(191,'#e0a830'),(15,'#f0ead8'))]
SKIN=C(371,'#d9a67c'); HAIR=[C(308,'#2b1d14'),C(70,'#6b4426')]; TUN=[C(*c) for c in((19,'#c9a878'),(422,'#8a5a3a'),(379,'#4f7fa8'),(10,'#6d9a55'),(508,'#b5523a'),(424,'#d9b84f'))]; TOGA=C(15,'#f4f0e6'); LEGION=C(4,'#b3262a'); PURP=C(22,'#6d2a7a'); IRON=C(71,'#a9b0b5')
LIT=C(18,'#ffcf70',.9); FIRE=C(462,'#ff8a30',1,'flicker'); BATHW=C(18,'#ffe2a0',.6); SPOT=C(18,'#fff2c0',1,'pulse'); DARK=C(308,'#33261f'); DARK2=C(423,'#5a4332'); BLACK=C(0,'#2a2a2e'); AMPH=C(450,'#c77a48'); SHERD=[C(92,'#c98a5e'),C(92,'#b87650'),C(128,'#a9694a')]
# ---- lines: distance, length along the line and side for the cells near it
def smooth(p,n=8):
    p=np.array(p,float); q=np.vstack([2*p[0]-p[1],p,2*p[-1]-p[-2]]); o=[]
    for i in range(1,len(q)-2):
        for t in np.arange(n)/n: a,b,c,d=q[i-1:i+3]; o.append(.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3))
    return np.array(o+[p[-1]])
def line(pts,r):
    D=np.full((NX,NY),1e9); S=np.zeros((NX,NY)); E=np.zeros((NX,NY)); s=0
    for (ax,ay),(bx_,by) in zip(pts[:-1],pts[1:]):
        l=math.hypot(bx_-ax,by-ay); x0,x1=int(max(0,min(ax,bx_)-r-2)),int(min(NX,max(ax,bx_)+r+3)); y0,y1=int(max(0,min(ay,by)-r-2)),int(min(NY,max(ay,by)+r+3)); q=(slice(x0,x1),slice(y0,y1)); x,y=X[q],Y[q]
        if x.size and l>0:
            ux,uy=(bx_-ax)/l,(by-ay)/l; t=np.clip((x-ax)*ux+(y-ay)*uy,0,l); d=np.hypot(x-ax-t*ux,y-ay-t*uy); m=d<D[q]; D[q][m]=d[m]; S[q][m]=(s+t)[m]; E[q][m]=(ux*(y-ay)-uy*(x-ax))[m]
        s+=l
    return D,S,E # E>0: left of the way
# ---- things made in small arrays
def grid(n,d): return np.meshgrid(np.arange(n)+.5-n/2,np.arange(d)+.5-d/2,indexing='ij')
def arr(w,d,h=90): return np.zeros((w,d,U(h)),np.uint8)
def fill(A,M,z0,z1,c): A[M,at(z0,z1)]=c
def eaves(z,k): return (U(z)+math.ceil(1.25*k))*.8 # how high a roof is k cells from its edge: one cell of height for two of width. The first course has two layers, which hold each other
def hipmask(A,M,z,tone,over=1,cap=99,ridge=None,gable=None): # a roof over any mask, one layer up for each cell inwards
    m=max(0,over); N=grow8(M,m)&grow8(M,m) if m else M
    if gable=='x': P=np.ones_like(N); T=np.zeros(N.shape,int); q=N.copy(); 
    if gable:
        T=np.zeros(N.shape,int); q=N; ax=1 if gable=='x' else 0 # ridge along x: only shrink in y
        while q.any(): T+=q; p=np.pad(q,1); p=p&np.roll(p,1,ax)&np.roll(p,-1,ax); q=p[1:-1,1:-1]
    else: T=inset(N)
    T=np.minimum(T,cap); t2=TILE[(TILE.index(tone)+1)%5] if tone in TILE else tone; sp=rng.random(N.shape)<.05
    for k in range(int(T.max())): q=T>k; A[q,at(eaves(z,k),eaves(z,k+1))]=np.where(sp&(T==k+1)&(k>0),t2,tone)[q][:,None]
    if gable: # walls below the ends
        e=M&~np.roll(M,1,1-ax)|M&~np.roll(M,-1,1-ax)
    return T
def faces(M):
    p=np.pad(M,1); up,dn,lf,rt=p[1:-1,2:],p[1:-1,:-2],p[:-2,1:-1],p[2:,1:-1]; return M&~(up&dn)&lf&rt, M&~(lf&rt)&up&dn # faces that run along x, along y
def windows(A,M,z,c_lit=LIT,c_dark=DARK,every=3,h=2,lit=.25):
    fx,fy=faces(M); i,j=np.indices(M.shape); q=(fx&(i%every==1))|(fy&(j%every==1)); r=rng.random(M.shape)<lit
    A[q,at(z,z+h)]=np.where(r,c_lit,c_dark)[q][:,None]
def block(A,M,z0,h,wall,storey=6,first=None,core=None,win=True,lit=.25,band=None,every=3): # solid, with a skin
    e=M&~shrink(M); fill(A,M,z0,z0+h,core or BRICK[1]); fill(A,e,z0,z0+h,wall)
    if first: fill(A,e,z0,z0+storey,first)
    if win:
        for z in range(z0+(storey if first else 0),z0+h-storey+1,storey): windows(A,M,z+2,lit=lit,every=every)
    if band: fill(A,e,z0+h-1,z0+h,band)
def opening(u,z,r,h): # half circle on top of a door of the height h, all in layers
    return (abs(u)<r)&(z<h-2*r+2*np.sqrt(np.clip(r*r-u*u,0,None)))
def arcade(A,x0,x1,y0,y1,z0,h,bay,ow,oh,depth=2,back=DARK2,sides='snwe',lit=None): # carves arches into the four faces of a box
    for s in sides:
        n=(x1-x0) if s in'sn' else (y1-y0); k=n//bay
        if k<1: continue
        off=(n-k*bay)/2; p=np.arange(n)+.5-off; i=np.floor(p/bay); u=p-(i+.5)*bay; ok=(i>=0)&(i<k)
        for a in np.nonzero(ok&(abs(u)<ow/2))[0]:
            t=max(1,min(h-1,oh-ow+2*math.sqrt(max(0,(ow/2)**2-u[a]**2)))); c=back if lit is None or int(i[a])%lit else LIT
            for q in range(depth+1):
                xx,yy={'s':(x0+a,y0+q),'n':(x0+a,y1-1-q),'w':(x0+q,y0+a),'e':(x1-1-q,y0+a)}[s]; A[xx,yy,at(z0,z0+t)]=c if q==depth else 0
def statue(A,x,y,z,c=MARB,h=4): A[x,y,at(z,z+h)]=c
def quadriga(A,x,y,z,c=GOLD): # faces the south, 5 wide
    A[x-2:x+3,y-1:y+3,at(z)]=c; A[x-2,y-2:y+1,at(z+1,z+3)]=c; A[x,y-2:y+1,at(z+1,z+3)]=c; A[x+2,y-2:y+1,at(z+1,z+3)]=c; A[x-1,y-1,at(z+1,z+3)]=c; A[x+1,y-1,at(z+1,z+3)]=c; A[x-1:x+2,y+2,at(z+1,z+3)]=c; A[x,y+2,at(z+3,z+7)]=c
    for i in(-2,0,2): A[x+i,y-2,at(z+3)]=c
def cols(n,w,cw=1): return [int(round(k)) for k in np.linspace(0,w-cw,n)]
def temple(w,d,h,nx,ny,pod=6,col=MARB,wall=CELLA,roof=TILE[0],peri=True,porch=2,cw=1,tym=POMP,top=GOLD,stair=True,gild=False,both=False,back=True):
    m=2; st=pod if stair else 0; sb=st if both else 0; A=arr(w+2*m,d+2*m+st+sb,pod+h+w//2+16); ox,oy=m,m+st; n=A.shape[0]
    A[ox-1:ox+w+1,oy-1:oy+d+1,at(0,pod)]=TRAV; A[ox-1:ox+w+1,oy-1:oy+d+1,at(pod-1)]=MARB2; z=pod
    for k in range(st):
        A[ox:ox+w,oy-2-k,at(0,max(1,pod-1-k))]=TRAV if k%2 else TRAV2
        if both: A[ox:ox+w,oy+d+1+k,at(0,max(1,pod-1-k))]=TRAV if k%2 else TRAV2
    if st: A[ox-1,m:oy-1,at(0,pod)]=TRAV2; A[ox+w,m:oy-1,at(0,pod)]=TRAV2
    X_,Y_=cols(nx,w,cw),cols(ny,d,cw); gap=max(3,Y_[1]-Y_[0]); inn=(X_[1]) if peri else 0; y0=Y_[min(porch,ny-2)]; y1=d-(gap if peri and back else 0)
    A[ox+inn:ox+w-inn,oy+y0:oy+y1,at(z,z+h)]=wall
    if w-2*inn>6: A[ox+inn+1:ox+w-inn-1,oy+y0+1:oy+y1-1,at(z,z+h)]=BRICK[1]
    c=n//2; hw=max(1,(w-2*inn)//8); dh=int(h*.65); A[c-hw:c+hw+(n%2),oy+y0,at(z,z+dh)]=BRONZE; A[c-1:c+1+(n%2),oy+y0,at(z+1,z+dh-1)]=LIT
    for i,a in enumerate(X_):
        for j,b in enumerate(Y_):
            edge=i in(0,nx-1) or j==0 or (j==ny-1 and back)
            if (peri and edge) or j<porch and (edge or j==0 or porch>2 and peri): A[ox+a:ox+a+cw,oy+b:oy+b+cw,at(z,z+h)]=col; 
            if (peri and edge) or j==0: A[ox+a:ox+a+cw,oy+b:oy+b+cw,at(z+h-1)]=TRAV; A[ox+a:ox+a+cw,oy+b:oy+b+cw,at(z)]=TRAV
            if not peri and i in(0,nx-1) and j<porch: A[ox+a:ox+a+cw,oy+b:oy+b+cw,at(z,z+h)]=col
    z+=h; A[ox:ox+w,oy:oy+d,at(z,z+2)]=MARB; A[ox-1:ox+w+1,oy-1:oy+d+1,at(z+2)]=MARB2; z+=3
    for k in range((w+3)//2):
        a,b=ox-1+k,ox+w+1-k; l=at(eaves(z,k),eaves(z,k+1))
        if a>=b: break
        A[a:b,oy-1:oy+d+1,l]=roof
        A[a:b,oy,l]=roof if b-a<4 else MARB
        A[a:b,oy-1,l]=0
        if b-a>4: A[a+2:b-2,oy,l]=tym
        A[a:b,oy+d,l]=0; A[a:b,oy+d-1,l]=MARB if b-a>=4 else roof; q=k
    zt=eaves(z,q+1); r=slice(ox+w//2-(1 if w%2==0 else 0),ox+w//2+1); A[r,oy:oy+d,at(zt)]=GOLD if gild else TILE[1] if roof in TILE else roof
    if top:
        statue(A,ox+w//2,oy+1,zt+1,top,4); statue(A,ox,oy,z+1,MARB,4); statue(A,ox+w-1,oy,z+1,MARB,4)
    return A[:,:,at(0,zt+8)]
def rev(x,y,r0,r1): q=np.hypot(x,y); return (q<r1)&(q>=r0)
def rotunda(r,h,n,pod=3,col=MARB,roof=TILE[0],wall=CELLA,fire=False): # a round temple with a ring of columns
    k=2*int(r+3)+1; A=arr(k,k,pod+h+int(r)*2+12); x,y=grid(k,k); q=np.hypot(x,y); fill(A,q<r+1.6,0,max(1,pod-1),TRAV2); fill(A,q<r+.7,0,pod,TRAV); c=k//2
    fill(A,q<r-2.2,pod,pod+h,wall); A[c,:c,at(pod,pod+int(h*.6))][A[c,:c,at(pod,pod+int(h*.6))]==wall]=DARK
    for i in range(n): t=2*math.pi*(i+.5)/n; A[int(c+.5+(r-.3)*math.cos(t)),int(c+.5+(r-.3)*math.sin(t)),at(pod,pod+h)]=col
    z=pod+h; fill(A,q<r+.6,z,z+2,MARB); T=np.ceil(np.clip(r+1.2-q,0,None)*1.0).astype(int)
    for j in range(T.max()): fill(A,T>j,eaves(z+2,j),eaves(z+2,j+1),roof)
    zt=eaves(z+2,T.max())
    if fire: A[c,c,at(zt-1,zt+1)]=FIRE; A[c-1:c+2,c-1:c+2,at(zt-1)]=np.where(A[c-1:c+2,c-1:c+2,at(zt-1)]>0,A[c-1:c+2,c-1:c+2,at(zt-1)],FIRE)
    else: A[c,c,at(zt,zt+2)]=GOLD
    return A[:,:,at(0,zt+3)]
def basilica(w,d,h1,h2,roof=TILE[0],wall=TRAV,bay=5,storeys=2,aisle=None): # long side along x, arcades around, a higher nave
    m=2; A=arr(w+2*m,d+2*m,h1+h2+d); x,y=grid(*A.shape[:2]); M=(abs(x)<w/2)&(abs(y)<d/2); a=aisle or max(4,d//4); fill(A,(abs(x)<w/2+1)&(abs(y)<d/2+1),0,2,MARB2); fill(A,M,2,h1,wall); fill(A,shrink(M,4),2,h1,BRICK[1]); s=(h1-2)//storeys
    for k in range(storeys): arcade(A,m,m+w,m,m+d,2+k*s,s,bay,bay-2,s-2,depth=2,lit=4); e=M&~shrink(M); fill(A,e,2+k*s+s-1,2+k*s+s,MARB)
    fill(A,(abs(x)<w/2+1)&(abs(y)<d/2+1),h1,h1+1,MARB2); T=inset(M,a)
    for k in range(a): fill(A,T>k,h1+1+k/2,h1+1+(k+1)/2,roof)
    N=shrink(M,a); z=h1+1+a//2; fill(A,N,h1,h2,wall); fill(A,shrink(N,1),h1,h2,BRICK[1])
    if h2-z>6: windows(A,N,z+2,BATHW,BATHW,every=3,h=max(2,h2-z-4))
    hipmask(A,N,h2,roof,1,gable='x'); T=(d-2*a+2+1)//2
    return A[:,:,at(0,h2+T+4)]
occ=np.zeros((NX,NY),bool); L=np.full((NX,NY),G); K=np.zeros((NX,NY),np.uint8)
def put(A,cx,cy,z,rot=0,mark=1,over=True):
    A=A.copy(); f0=(A[:,:,0]==0)&(A[:,:,1]>0); A[:,:,0][f0]=FORUM2 # nothing starts above the ground
    A=np.rot90(A,rot,(0,1)); x0,y0=int(cx)-A.shape[0]//2,int(cy)-A.shape[1]//2; ax,ay=max(0,-x0),max(0,-y0); A=A[ax:,ay:]; x0+=ax; y0+=ay; z=U(z)
    v=V[x0:x0+A.shape[0],y0:y0+A.shape[1],z:z+A.shape[2]]; a=A[:v.shape[0],:v.shape[1],:v.shape[2]]; assert not A[:,:,v.shape[2]:].any(),'too high'; m=a>0 if over else (a>0)&(v==0); v[m]=a[m]
    if mark: f=grow8(np.pad(a.any(2),mark),mark); p=occ[max(0,x0-mark):x0+a.shape[0]+mark,max(0,y0-mark):y0+a.shape[1]+mark]; f=f[mark-min(mark,x0):,mark-min(mark,y0):][:p.shape[0],:p.shape[1]]; p|=f
    return x0,y0
def plot(x0,x1,y0,y1,h=None,k=None,f=np.max): # level ground for a building
    q=(slice(max(0,int(x0)),int(x1)),slice(max(0,int(y0)),int(y1))); v=int(f(L[q])) if h is None else h; L[q]=v; occ[q]=True
    if k is not None: K[q]=k
    return v
top=lambda i,j:(int(np.nonzero(V[i,j])[0].max())+1)*.8 if V[i,j].any() else 0 # how high something reaches
on=lambda z,a,b:slice(U(z)+a,U(z)+b) # layers above the ground z
def person(i,j,z,c=None,hair=None): # 6 layers: 2.4 cells
    V[i,j,on(z,0,4)]=c or ch(TUN); V[i,j,on(z,4,5)]=SKIN; V[i,j,on(z,5,6)]=hair or ch(HAIR)
def crown(i,j,b,n,rs,cs): # one layer for each radius, over the layer b
    gi,gj=np.ogrid[-n:n+1,-n:n+1]; q=np.hypot(gi,gj)
    for k,(r,c) in enumerate(zip(rs,cs)): s=V[i-n:i+n+1,j-n:j+n+1,b+k]; m=(q<r)&(s==0); s[m]=c
def pine(i,j,z,h=None):
    h=h or int(rng.integers(8,13)); b=U(z)+U(h); r=ch([2.6,3.3,3.6]); V[i,j,U(z):b]=TRUNK; V[i,j,b:b+3]=PINE[0]; V[i,j,b+3]=PINE[1]; crown(i,j,b,4,(r-1.2,r,r,r,r-1.5),PINE[:1]*3+PINE[1:]*2)
def cypress(i,j,z,h=None):
    h=h or int(rng.integers(12,20)); V[i,j,on(z,0,3)]=TRUNK; c=ch(CYP); n=U(h); rs=[1.5 if 2<=a<h*.45 else 1.1 if a<h*.75 else .5 for a in((k+.5)*.8 for k in range(n))]; crown(i,j,U(z)+3,1,rs,[c]*n)
def tree(i,j,z,c=None,r=2.3,h=4):
    b=U(z)+U(h); V[i,j,U(z):b]=TRUNK; c=c or ch(PLANE); crown(i,j,b,3,[max(.6,k) for k in(r-.8,r,r,r,r-.6,r-1.4)],[c]*6)
def olive(i,j,z): tree(i,j,z,OLIVE,1.7,2)
def isfree(i,j,r): return not occ[i-r:i+r+1,j-r:j+r+1].any()
