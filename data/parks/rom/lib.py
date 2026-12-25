# Tools for the model of old Rome. x: right (east), y: back (north), z: up in layers of half a cell. Small arrays have their front in the south.
import numpy as np, math
NX,NY,NZ=1024,896,128; V=np.zeros((NX,NY,NZ),np.uint8); PAL=[None]; rng=np.random.default_rng(753); G=4; W=2
def C(c,glow=0,fx=None):
    k=dict(color=c)
    if glow:k['glow']=glow
    if fx:k['effect']=fx
    if k not in PAL:PAL.append(k)
    assert len(PAL)<256; return PAL.index(k)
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
def bx(x0,x1,y0,y1,z0,z1,c): V[max(0,int(x0)):max(0,int(x1)),max(0,int(y0)):max(0,int(y1)),max(0,int(z0)):max(0,int(z1))]=c
box=lambda x0,x1,y0,y1:(X>x0)&(X<x1)&(Y>y0)&(Y<y1)
# ---- colours
TILE=[C(c) for c in('#c8643c','#b9552f','#d47a4a','#a94a2b','#dc8c5c')]; TRAV,TRAV2,TRAV3=C('#e6dcc3'),C('#d8cdb1'),C('#c9bd9f'); MARB,MARB2=C('#f5f2ea'),C('#e4dfd2'); GRAN=C('#8c8f94'); PORPH=C('#7a2f45'); GIALLO=C('#e0b65a')
BRICK=[C('#b5653f'),C('#a1563a'),C('#8e4b33')]; TUFF=C('#9a8a6c'); STUC=[C(c) for c in('#efe3c8','#e9cf9a','#e2b077','#d98f6a','#c96f52','#f2ecdd')]; POMP=C('#a5322a'); BRONZE=C('#7a6a3a'); GOLD=C('#f2c23e',.25); GILT=C('#d9a531')
PAVE=[C('#6f7174'),C('#7d7f82')]; FORUM=C('#cfc8b6'); FORUM2=C('#bfb7a3'); SAND=C('#e2c98f'); SAND2=C('#d6ba7c'); EARTH=C('#a58c62'); LANE=[C('#b5a382'),C('#a99775')]; GRASS=[C('#86a85a'),C('#76994c'),C('#98b566')]; FIELD=C('#c9b85a'); FURROW=C('#8d6f48')
TIBER=[C('#4f8f94'),C('#5b9ca0'),C('#458287')]; FOAM=C('#a5cdd0'); POOL=C('#3fb3bf',.1); POOL2=C('#55d0d8',.15)
PINE=[C('#2f6b3a'),C('#3b7a44')]; CYP=[C('#1f4a30'),C('#2a5a3a')]; OLIVE=C('#8a9a6a'); PLANE=[C('#5f9440'),C('#74a84e')]; TRUNK=C('#6a4d35'); WOOD,WOOD2=C('#7a5230'),C('#5d3d24'); AWN=[C(c) for c in('#c23b2e','#2f6fa8','#e0a830','#f0ead8')]
SKIN=C('#d9a67c'); HAIR=[C('#2b1d14'),C('#6b4426')]; TUN=[C(c) for c in('#c9a878','#8a5a3a','#4f7fa8','#6d9a55','#b5523a','#d9b84f')]; TOGA=C('#f4f0e6'); LEGION=C('#b3262a'); PURP=C('#6d2a7a'); IRON=C('#a9b0b5')
LIT=C('#ffcf70',.9); FIRE=C('#ff8a30',1,'flicker'); BATHW=C('#ffe2a0',.6); SPOT=C('#fff2c0',1,'pulse'); DARK=C('#33261f'); DARK2=C('#5a4332'); BLACK=C('#2a2a2e'); AMPH=C('#c77a48'); SHERD=[C('#c98a5e'),C('#b87650'),C('#a9694a')]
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
def arr(w,d,h=90): return np.zeros((w,d,h),np.uint8)
def fill(A,M,z0,z1,c): A[M,int(z0):int(z1)]=c
def hipmask(A,M,z,tone,over=1,cap=99,ridge=None,gable=None): # a roof over any mask, one layer up for each cell inwards
    m=max(0,over); N=grow8(M,m)&grow8(M,m) if m else M
    if gable=='x': P=np.ones_like(N); T=np.zeros(N.shape,int); q=N.copy(); 
    if gable:
        T=np.zeros(N.shape,int); q=N; ax=1 if gable=='x' else 0 # ridge along x: only shrink in y
        while q.any(): T+=q; p=np.pad(q,1); p=p&np.roll(p,1,ax)&np.roll(p,-1,ax); q=p[1:-1,1:-1]
    else: T=inset(N)
    T=np.minimum(T,cap); t2=TILE[(TILE.index(tone)+1)%5] if tone in TILE else tone; sp=rng.random(N.shape)<.05
    for k in range(int(T.max())): q=T>k; A[:,:,z+k][q]=np.where(sp&(T==k+1)&(k>0),t2,tone)[q]
    if gable: # walls below the ends
        e=M&~np.roll(M,1,1-ax)|M&~np.roll(M,-1,1-ax)
    return T
def faces(M):
    p=np.pad(M,1); up,dn,lf,rt=p[1:-1,2:],p[1:-1,:-2],p[:-2,1:-1],p[2:,1:-1]; return M&~(up&dn)&lf&rt, M&~(lf&rt)&up&dn # faces that run along x, along y
def windows(A,M,z,c_lit=LIT,c_dark=DARK,every=3,h=2,lit=.25):
    fx,fy=faces(M); i,j=np.indices(M.shape); q=(fx&(i%every==1))|(fy&(j%every==1)); r=rng.random(M.shape)<lit
    for k in range(h): A[:,:,z+k][q]=np.where(r,c_lit,c_dark)[q]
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
            t=int(max(1,min(h-1,round(oh-ow+2*math.sqrt(max(0,(ow/2)**2-u[a]**2)))))); c=back if lit is None or int(i[a])%lit else LIT
            for q in range(depth+1):
                xx,yy={'s':(x0+a,y0+q),'n':(x0+a,y1-1-q),'w':(x0+q,y0+a),'e':(x1-1-q,y0+a)}[s]; A[xx,yy,z0:z0+t]=c if q==depth else 0
def statue(A,x,y,z,c=MARB,h=4): A[x,y,z:z+h]=c
def quadriga(A,x,y,z,c=GOLD): # faces the south, 5 wide
    A[x-2:x+3,y-1:y+3,z]=c; A[x-2,y-2:y+1,z+1:z+3]=c; A[x,y-2:y+1,z+1:z+3]=c; A[x+2,y-2:y+1,z+1:z+3]=c; A[x-1,y-1,z+1:z+3]=c; A[x+1,y-1,z+1:z+3]=c; A[x-1:x+2,y+2,z+1:z+3]=c; A[x,y+2,z+3:z+7]=c
    for i in(-2,0,2): A[x+i,y-2,z+3]=c
def cols(n,w,cw=1): return [int(round(k)) for k in np.linspace(0,w-cw,n)]
def temple(w,d,h,nx,ny,pod=6,col=MARB,wall=MARB2,roof=TILE[0],peri=True,porch=2,cw=1,tym=POMP,top=GOLD,stair=True,gild=False,both=False,back=True):
    m=2; st=pod if stair else 0; sb=st if both else 0; A=arr(w+2*m,d+2*m+st+sb,pod+h+w//2+16); ox,oy=m,m+st; n=A.shape[0]
    A[ox-1:ox+w+1,oy-1:oy+d+1,0:pod]=TRAV; A[ox-1:ox+w+1,oy-1:oy+d+1,pod-1]=MARB2; z=pod
    for k in range(st):
        A[ox:ox+w,oy-2-k,0:max(1,pod-1-k)]=TRAV if k%2 else TRAV2
        if both: A[ox:ox+w,oy+d+1+k,0:max(1,pod-1-k)]=TRAV if k%2 else TRAV2
    if st: A[ox-1,m:oy-1,0:pod]=TRAV2; A[ox+w,m:oy-1,0:pod]=TRAV2
    X_,Y_=cols(nx,w,cw),cols(ny,d,cw); gap=max(3,Y_[1]-Y_[0]); inn=(X_[1]) if peri else 0; y0=Y_[min(porch,ny-2)]; y1=d-(gap if peri and back else 0)
    A[ox+inn:ox+w-inn,oy+y0:oy+y1,z:z+h]=wall
    if w-2*inn>6: A[ox+inn+1:ox+w-inn-1,oy+y0+1:oy+y1-1,z:z+h]=BRICK[1]
    c=n//2; hw=max(1,(w-2*inn)//8); dh=int(h*.65); A[c-hw:c+hw+(n%2),oy+y0,z:z+dh]=BRONZE; A[c-1:c+1+(n%2),oy+y0,z+1:z+dh-1]=LIT
    for i,a in enumerate(X_):
        for j,b in enumerate(Y_):
            edge=i in(0,nx-1) or j==0 or (j==ny-1 and back)
            if (peri and edge) or j<porch and (edge or j==0 or porch>2 and peri): A[ox+a:ox+a+cw,oy+b:oy+b+cw,z:z+h]=col; 
            if (peri and edge) or j==0: A[ox+a:ox+a+cw,oy+b:oy+b+cw,z+h-1]=TRAV; A[ox+a:ox+a+cw,oy+b:oy+b+cw,z]=TRAV
            if not peri and i in(0,nx-1) and j<porch: A[ox+a:ox+a+cw,oy+b:oy+b+cw,z:z+h]=col
    z+=h; A[ox:ox+w,oy:oy+d,z:z+2]=MARB; A[ox-1:ox+w+1,oy-1:oy+d+1,z+2]=MARB2; z+=3
    for k in range((w+3)//2):
        a,b=ox-1+k,ox+w+1-k
        if a>=b: break
        A[a:b,oy-1:oy+d+1,z+k]=roof
        A[a:b,oy,z+k]=roof if b-a<4 else MARB
        A[a:b,oy-1,z+k]=0
        if b-a>4: A[a+2:b-2,oy,z+k]=tym
        A[a:b,oy+d,z+k]=0; A[a:b,oy+d-1,z+k]=MARB if b-a>=4 else roof; q=k
    zt=z+q+1; r=slice(ox+w//2-(1 if w%2==0 else 0),ox+w//2+1); A[r,oy:oy+d,zt]=GOLD if gild else TILE[1] if roof in TILE else roof
    if top:
        statue(A,ox+w//2,oy+1,zt+1,top,4); statue(A,ox,oy,z+1,MARB,4); statue(A,ox+w-1,oy,z+1,MARB,4)
    return A[:,:,:zt+8]
def rev(x,y,r0,r1): q=np.hypot(x,y); return (q<r1)&(q>=r0)
def rotunda(r,h,n,pod=3,col=MARB,roof=TILE[0],wall=MARB2,fire=False): # a round temple with a ring of columns
    k=2*int(r+3)+1; A=arr(k,k,pod+h+int(r)*2+12); x,y=grid(k,k); q=np.hypot(x,y); fill(A,q<r+1.6,0,max(1,pod-1),TRAV2); fill(A,q<r+.7,0,pod,TRAV); c=k//2
    fill(A,q<r-2.2,pod,pod+h,wall); A[c,:c,pod:pod+int(h*.6)][A[c,:c,pod:pod+int(h*.6)]==wall]=DARK
    for i in range(n): t=2*math.pi*(i+.5)/n; A[int(c+.5+(r-.3)*math.cos(t)),int(c+.5+(r-.3)*math.sin(t)),pod:pod+h]=col
    z=pod+h; fill(A,q<r+.6,z,z+2,MARB); T=np.ceil(np.clip(r+1.2-q,0,None)*1.0).astype(int)
    for j in range(T.max()): A[:,:,z+2+j][T>j]=roof
    zt=z+2+T.max()
    if fire: A[c,c,zt-1:zt+1]=FIRE; A[c-1:c+2,c-1:c+2,zt-1]=np.where(A[c-1:c+2,c-1:c+2,zt-1]>0,A[c-1:c+2,c-1:c+2,zt-1],FIRE)
    else: A[c,c,zt:zt+2]=GOLD
    return A[:,:,:zt+3]
def basilica(w,d,h1,h2,roof=TILE[0],wall=TRAV,bay=5,storeys=2,aisle=None): # long side along x, arcades around, a higher nave
    m=2; A=arr(w+2*m,d+2*m,h1+h2+d); x,y=grid(*A.shape[:2]); M=(abs(x)<w/2)&(abs(y)<d/2); a=aisle or max(4,d//4); fill(A,(abs(x)<w/2+1)&(abs(y)<d/2+1),0,2,MARB2); fill(A,M,2,h1,wall); fill(A,shrink(M,4),2,h1,BRICK[1]); s=(h1-2)//storeys
    for k in range(storeys): arcade(A,m,m+w,m,m+d,2+k*s,s,bay,bay-2,s-2,depth=2,lit=4); e=M&~shrink(M); fill(A,e,2+k*s+s-1,2+k*s+s,MARB)
    fill(A,(abs(x)<w/2+1)&(abs(y)<d/2+1),h1,h1+1,MARB2); T=inset(M,a)
    for k in range(a): A[:,:,h1+1+k//2][T>k]=roof
    N=shrink(M,a); z=h1+1+a//2; fill(A,N,h1,h2,wall); fill(A,shrink(N,1),h1,h2,BRICK[1])
    if h2-z>6: windows(A,N,z+2,BATHW,BATHW,every=3,h=max(2,h2-z-4))
    hipmask(A,N,h2,roof,1,gable='x'); T=(d-2*a+2+1)//2
    return A[:,:,:h2+T+2]
occ=np.zeros((NX,NY),bool); L=np.full((NX,NY),G); K=np.zeros((NX,NY),np.uint8)
def put(A,cx,cy,z,rot=0,mark=1,over=True):
    A=A.copy(); f0=(A[:,:,0]==0)&(A[:,:,1]>0); A[:,:,0][f0]=FORUM2 # nothing starts above the ground
    A=np.rot90(A,rot,(0,1)); x0,y0=int(cx)-A.shape[0]//2,int(cy)-A.shape[1]//2; ax,ay=max(0,-x0),max(0,-y0); A=A[ax:,ay:]; x0+=ax; y0+=ay; z=int(z)
    v=V[x0:x0+A.shape[0],y0:y0+A.shape[1],z:z+A.shape[2]]; a=A[:v.shape[0],:v.shape[1],:v.shape[2]]; assert not A[:,:,v.shape[2]:].any(),'too high'; m=a>0 if over else (a>0)&(v==0); v[m]=a[m]
    if mark: f=grow8(np.pad(a.any(2),mark),mark); p=occ[max(0,x0-mark):x0+a.shape[0]+mark,max(0,y0-mark):y0+a.shape[1]+mark]; f=f[mark-min(mark,x0):,mark-min(mark,y0):][:p.shape[0],:p.shape[1]]; p|=f
    return x0,y0
def plot(x0,x1,y0,y1,h=None,k=None,f=np.max): # level ground for a building
    q=(slice(max(0,int(x0)),int(x1)),slice(max(0,int(y0)),int(y1))); v=int(f(L[q])) if h is None else h; L[q]=v; occ[q]=True
    if k is not None: K[q]=k
    return v
top=lambda i,j:int(np.nonzero(V[i,j])[0].max())+1 if V[i,j].any() else 0
def person(i,j,z,c=None,hair=None):
    if z+5>NZ: return
    V[i,j,z:z+3]=c or ch(TUN); V[i,j,z+3]=SKIN; V[i,j,z+4]=hair or ch(HAIR)
def pine(i,j,z,h=None):
    h=h or int(rng.integers(8,13)); V[i,j,z:z+h+2]=TRUNK; r=ch([2.6,3.3,3.6]); gi,gj=np.ogrid[-4:5,-4:5]; q=np.hypot(gi,gj)
    for k,rr in enumerate((r-1.2,r,r,r-1.5)): s=V[i-4:i+5,j-4:j+5,z+h+k]; m=(q<rr)&(s==0); s[m]=PINE[k>=2]
    V[i,j,z+h:z+h+3]=PINE[0]; V[i,j,z+h+2]=PINE[1]
def cypress(i,j,z,h=None):
    h=h or int(rng.integers(12,20)); V[i,j,z:z+2]=TRUNK; gi,gj=np.ogrid[-1:2,-1:2]; q=np.hypot(gi,gj); c=ch(CYP)
    for a in range(h): r=1.5 if 1<a<h*.45 else 1.1 if a<h*.75 else .5; s=V[i-1:i+2,j-1:j+2,z+2+a]; m=(q<r)&(s==0); s[m]=c
def tree(i,j,z,c=None,r=2.3,h=4):
    V[i,j,z:z+h]=TRUNK; gi,gj=np.ogrid[-3:4,-3:4]; q=np.hypot(gi,gj); c=c or ch(PLANE)
    for k,rr in enumerate((r-.8,r,r,r-.6,r-1.4)): s=V[i-3:i+4,j-3:j+4,z+h+k]; m=(q<max(.6,rr))&(s==0); s[m]=c
def olive(i,j,z): tree(i,j,z,OLIVE,1.7,2)
def isfree(i,j,r): return not occ[i-r:i+r+1,j-r:j+r+1].any()
