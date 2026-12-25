# Tools for the model of Frankfurt. x: right (east), y: back (north), z: up in layers of 0.4 cells, as real bricks have them. 1 cell = 1.5 m, 1 layer = 0.6 m. Small arrays have their front in the south.
import numpy as np, math
NX,NY,NZ=1024,768,584; V=np.zeros((NX,NY,NZ),np.uint8); PAL=[None]; rng=np.random.default_rng(794); G=15; W=7
def C(c,glow=0,fx=None,light=None,own=False): # c: code of an LDraw colour, light: what shines. own: an index of its own, for ground that is told apart by it
    k=dict(color=c)
    if glow:k['glow']=glow
    if light:k['glowColor']=light
    if fx:k['effect']=fx
    if own or k not in PAL: PAL.append(k); assert len(PAL)<256; return len(PAL)-1
    return PAL.index(k)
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
# ---- colours: LDraw codes (src/engine/ldraw/colors.ts). Lists of three keep their length: the town plan draws lots from them
CORE=C(71); SOIL=C(370); CONC,CONC2=C(151),C(71); WHITE,WHITE2=C(15),C(151); STEEL,STEEL2=C(151),C(71); BLACK=C(0); DARK=C(0)
GL=[C(c) for c in(379,379,1)]; GB=[C(c) for c in(1,1,272)]; GN=[C(c) for c in(379,3,378)]; GD=[C(c) for c in(272,0,272)]; GS=[C(c) for c in(212,212,379)] # glass: blue, dark blue, green, dark, light
LIT=C(18,.8,None,'#ffe2a0'); LIT2=C(15,.75,None,'#fff1cf'); LIT3=C(313,.65,None,'#cfe6ff'); WARM=C(68,.9,None,'#ffc36a'); YEL=C(14,.85,None,'#ffd21f'); REDL=C(4,1,'blink','#ff3a2a'); FLOOD=C(18,.55,None,'#ffe9b0'); GREENL=C(74,.6,None,'#8ee08a')
GRAN,GRAN2,GRAN3=C(128),C(216),C(92); SAND,SAND2,SAND3=C(19),C(503),C(371); REDS,REDS2=C(128),C(216); BRICK,BRICK2=C(128),C(422)
SLATE=[C(72),C(72),C(0)]; TILE=[C(128),C(216),C(508)]; COPPER=COPPER2=C(378); GOLD=C(191,.3,None,'#f0b929'); GRAVEL=C(71); GROOF=C(378)
STUC=[C(c) for c in(15,19,78,503,323,15,371,100)]; TIMB=C(6); WOOD=C(422)
ASPH=[C(72,own=True)]*2+[C(8,own=True)]; WALK=C(151,own=True); PLAZA,PLAZA2,PLAZA3=C(503,own=True),C(151,own=True),C(71,own=True); COBB=[C(503,own=True),C(71,own=True)]; MARK=C(15,own=True); RAIL=C(28)
GRASS=[C(10,own=True),C(74,own=True)]; WATER=[C(3),C(321),C(321)]; POOL=C(322,.15,None,'#52c4dc'); QUAY=C(84)
TREE=[C(2),C(10),C(2),C(2)]; AUT=C(180); TRUNK=C(370); FLOW=[C(10022),C(14),C(15)]
SKIN=C(78); SKIN2=C(422); HAIR=[C(308),C(70),C(19)]; CLO=[C(c) for c in(4,1,14,2,219,15,366,0)]
CAR=[C(c) for c in(15,0,4,1,151,503)]; SUN=[C(c) for c in(4,15,14,1)]; EUB=C(1,.5,None,'#1f4fd0'); PATH=C(19,own=True)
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
def style(wall,glass,p=3,m=1,s=1,fh=6,lit=.2,rnd=False,wall2=None,lits=None): return dict(wall=wall,glass=glass,p=p,m=m,s=s,fh=fh,lit=lit,rnd=rnd,wall2=wall2,lits=lits or [LIT,LIT2,LIT,LIT3])
def skin(A,M,z0,z1,st,core=True,g=0): # walls with windows around any mask. g: layers that the lowest storey is higher than the others
    z0,z1=int(z0),int(z1)
    if z1<=z0 or not M.any(): return
    e=M&~shrink(M); p=np.pad(M,1); fy=~(p[1:-1,2:]&p[1:-1,:-2]); I,J=np.nonzero(e); al=fy[I,J]
    if st['rnd']: c=np.array(np.nonzero(M)).mean(1); r=max(np.hypot(I-c[0],J-c[1]).mean(),1); u=np.round((np.arctan2(J-c[1],I-c[0])+math.pi)*r).astype(int)
    else: u=np.where(al,I-I.min(),J-J.min())
    face=np.where(al,np.where(J>M.shape[1]/2,1,0),np.where(I>M.shape[0]/2,3,2)) if not st['rnd'] else np.zeros(len(I),int)
    z=np.arange(z0,z1); fl=np.maximum(z-z0-g,0)//st['fh']; r_=z-z0-np.where(fl>0,fl*st['fh']+g,0); n=fl.max()+1; k=u//st['p']; T=rng.random((4,k.max()+1,n)); Q=rng.integers(0,len(st['glass']),(4,k.max()+1,n)); R=rng.integers(0,len(st['lits']),(4,k.max()+1,n))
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
        n=int(rng.integers(len(I))); i,j=I[n],J[n]; w,d=int(rng.integers(2,5)),int(rng.integers(2,5)); m=np.zeros_like(M); m[i:i+w,j:j+d]=True; fill(A,m&shrink(M,2),z,z+1+int(rng.integers(2,5)),ch([STEEL,CONC,STEEL2]))
def mast(A,x,y,z0,z1,c=STEEL,c2=None,w=1,lamp=True):
    for z in range(z0,z1): A[x:x+w,y:y+w,z]=c2 if c2 and (z*2//15)%2 else c
    if lamp: A[x:x+w,y:y+w,z1:z1+2]=REDL
def hip(A,M,z,tone,over=0,cap=99,gable=None,steep=1): # steep: half cells up for a cell inwards. cap in layers. Returns the height
    N=grow8(M,over) if over else M; T=np.zeros(N.shape,int); q=N
    while q.any():
        T+=q
        if gable is None: q=shrink(q)
        else: p=np.pad(q,1); ax=1 if gable=='x' else 0; q=(p&np.roll(p,1,ax)&np.roll(p,-1,ax))[1:-1,1:-1]
    h=min(cap,int(T.max()*steep*1.25+.5))
    for k in range(h): A[:,:,z+k][T>k*4//(5*steep)]=tone
    return h
occ=np.zeros((NX,NY),bool); K=np.zeros((NX,NY),np.uint8)
def put(A,cx,cy,z=G,rot=0,mark=2,over=True):
    A=np.rot90(A,rot,(0,1)); x0,y0=int(cx)-A.shape[0]//2,int(cy)-A.shape[1]//2; ax,ay=max(0,-x0),max(0,-y0); A=A[ax:,ay:]; x0+=ax; y0+=ay
    v=V[x0:x0+A.shape[0],y0:y0+A.shape[1],z:z+A.shape[2]]; assert not A[:,:,v.shape[2]:].any(),'too high'; a=A[:v.shape[0],:v.shape[1],:v.shape[2]]; m=a>0 if over else (a>0)&(v==0); v[m]=a[m]
    if mark: f=grow8(np.pad(a.any(2),mark),mark); f=f[mark-min(mark,x0):,mark-min(mark,y0):]; p=occ[max(0,x0-mark):x0+a.shape[0]+mark,max(0,y0-mark):y0+a.shape[1]+mark]; p|=f[:p.shape[0],:p.shape[1]]
    return x0,y0
def person(i,j,z,c=None): V[i,j,z:z+3]=c or ch(CLO); V[i,j,z+3]=SKIN if rng.random()<.8 else SKIN2; V[i,j,z+4]=ch(HAIR)
def tree(i,j,z,r=2.6,h=6,c=None): # the crown has 8 layers
    c=c or ch(TREE); V[i,j,z:z+h]=TRUNK; g,k=np.ogrid[-4:5,-4:5]; q=np.hypot(g,k)
    for n,rr in enumerate((r-1,r-.3,r+.15,r+.25,r,r-.6,r-1.2,r-1.9)): s=V[i-4:i+5,j-4:j+5,z+h+n]; m=(q<max(.6,rr))&(s==0); s[m]=c
def car(i,j,z,ew,c=None): # wheels 1, body 2, windows 1, roof 1
    c=c or ch(CAR); l,w=(4,2) if ew else (2,4); V[i:i+l,j:j+w,z]=BLACK; V[i:i+l,j:j+w,z+1:z+3]=c
    if ew: V[i+1:i+3,j:j+2,z+3]=GD[0]; V[i+1:i+3,j:j+2,z+4]=c; V[i+3,j:j+2,z+1]=LIT2
    else: V[i:i+2,j+1:j+3,z+3]=GD[0]; V[i:i+2,j+1:j+3,z+4]=c; V[i:i+2,j,z+1]=LIT2
