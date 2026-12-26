# Tools for the model of Hanoi. x: right (east), y: back (north), z: up. Small arrays have their front in the south.
# A layer is 0.4 cells high, as real bricks have it. Heights in these files are written in half cells, the unit in which the town was drawn; U turns such a height into a layer
# (so 5 layers for 4 half cells), and Z gives the layers between two heights. What has a size in layers of its own (people, cars, mopeds, trees, railings) says so.
import numpy as np, math
NX,NY,NZ=1024,768,316; V=np.zeros((NX,NY,NZ),np.uint8); PAL=[None]; rng=np.random.default_rng(1010); G=12; W=6; GL_=15 # ground and river in half cells, the ground in layers
lot=lambda:rng.bit_generator.state['state']['state']%10**6 # printed after every part of the town: the same number as before means the same town
def U(h): return np.floor(np.asarray(h)*1.25+.5).astype(int) if isinstance(h,np.ndarray) else math.floor(h*1.25+.5)
def Z(a,b=None): b=a+1 if b is None else b; l=U(a); return slice(l,max(l+1,U(b)) if b>a else l)
def rise(z,n): # for what changes from height to height: the layer, and how many half cells its middle lies above the middle of the lowest one
    for l in range(U(z),U(z+n)): yield l,min(n-1,max(0,(l+.5)*.8-z-.5))
def C(c,glow=0,fx=None,light=None,own=False): # c: code of an LDraw colour, or several that take turns from layer to layer; light: what shines. own: an index of its own, for ground that is told apart by it
    k=dict(color=c)
    if light:k['glowColor']=light
    if glow:k['glow']=glow
    if fx:k['effect']=fx
    if own or k not in PAL: PAL.append(k); assert len(PAL)<256; return len(PAL)-1
    return PAL.index(k)
def solid(V): # every layer gets one code of its colours, and what looks the same becomes one: returns the palette
    P=[None]; T=np.zeros((60,len(PAL)),np.uint8)
    for i,k in enumerate(PAL):
        if i:
            for z in range(60):
                c=k['color']; q={**k,'color':c[z%len(c)] if isinstance(c,tuple) else c}
                if q not in P: P.append(q)
                T[z,i]=P.index(q)
    assert len(P)<256
    for z in range(V.shape[2]): V[:,:,z]=T[z%60][V[:,:,z]]
    return P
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
def blades(seed,l=8): # a number for each cell, the same for l cells in a row from front to back, shifted from row to row
    g=np.random.default_rng(seed); o=g.integers(0,l,NX)[X.astype(int)]; return g.random((NX,NY//l+2))[X.astype(int),(Y.astype(int)+o)//l]
# ---- colours: LDraw codes (src/engine/ldraw/colors.ts). Lists keep their length where lots are drawn from them, or another town comes out
CORE=C(71); SOIL=C(370); CONC,CONC2=C(151),C(71); WHITE,WHITE2=C(15),C(151); STEEL,STEEL2=C(151),C(71); BLACK=C(0); DARK=C(0)
GL=[C(c) for c in(379,379,1)]; GB=[C(c) for c in(1,321,1)]; GN=[C(c) for c in(379,3,378)]; GD=[C(c) for c in(272,0,272)]; GS=[C(c) for c in(212,212,73)] # glass: blue, dark blue, green, dark, light
LIT=C(18,.8,None,'#ffe2a0'); LIT2=C(15,.75,None,'#fff1cf'); LIT3=C(313,.65,None,'#cfe6ff'); WARM=C(68,.9,None,'#ffc36a'); REDL=C(4,1,'blink','#ff3a2a'); GREENL=C(74,.6,None,'#8ee08a')
SAND,SAND2=C(19),C(503); SLATE=[C(72),C(72),C(8)]; GOLD=C(191,.3,None,'#f0b929'); GRAVEL=C(71)
STUC=[C(c) for c in(15,19,78,503,323,15,371,100)]; WOOD=C(422)
ASPH=[C(72,own=True)]*2; WALK=C(503,own=True); PLAZA,PLAZA2,PLAZA3=C(503,own=True),C(151,own=True),C(71,own=True); COBB=[C(503,own=True),C(71,own=True)]; MARK=C(15,own=True); RAIL=C(28)
GRASS=[C(10,own=True),C(74,own=True),C(10,own=True)]; QUAY=C(84)
TREE=[C(2),C(10),C(10),C(2)]; TRUNK=C(370); FLOW=[C(10022),C(14),C(15)]
SKIN=C(78); SKIN2=C(422); HAIR=[C(308),C(70),C(19)]; CLO=[C(c) for c in(4,1,14,2,219,15,366,0)]
CAR=[C(c) for c in(15,0,4,1,151,503)]; SUN=[C(c) for c in(4,15,14,1)]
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
def arr(w,d,h): return np.zeros((w,d,U(h)+1),np.uint8)
def fill(A,M,z0,z1,c): A[M,Z(z0,z1)]=c
def style(wall,glass,p=3,m=1,s=1,fh=5,lit=.2,rnd=False,wall2=None,lits=None): return dict(wall=wall,glass=glass,p=p,m=m,s=s,fh=fh,lit=lit,rnd=rnd,wall2=wall2,lits=lits or [LIT,LIT2,LIT,LIT3])
def skin(A,M,z0,z1,st,core=True): # walls with windows around any mask. Every storey begins at its true height; where that makes it a layer higher than the next one, the window is higher
    if z1<=z0 or not M.any(): return
    e=M&~shrink(M); p=np.pad(M,1); fy=~(p[1:-1,2:]&p[1:-1,:-2]); I,J=np.nonzero(e); al=fy[I,J]
    if st['rnd']: c=np.array(np.nonzero(M)).mean(1); r=max(np.hypot(I-c[0],J-c[1]).mean(),1); u=np.round((np.arctan2(J-c[1],I-c[0])+math.pi)*r).astype(int)
    else: u=np.where(al,I-I.min(),J-J.min())
    face=np.where(al,np.where(J>M.shape[1]/2,1,0),np.where(I>M.shape[0]/2,3,2)) if not st['rnd'] else np.zeros(len(I),int)
    z=np.arange(U(z0),U(z1)); n=math.ceil((z1-z0)/st['fh']); fl=np.clip((((z+.5)*.8-z0)//st['fh']).astype(int),0,n-1); r_=z-U(z0+fl*st['fh']); s=int(st['s']*1.25+.25); k=u//st['p']; T=rng.random((4,k.max()+1,n)); Q=rng.integers(0,len(st['glass']),(4,k.max()+1,n)); R=rng.integers(0,len(st['lits']),(4,k.max()+1,n))
    whole=rng.random(n)<.05; t=T[face,k][:,fl]; q=np.array(st['glass'],np.uint8)[Q[face,k][:,fl]]; l=np.array(st['lits'],np.uint8)[R[face,k][:,fl]]
    win=(u%st['p']>=st['m'])[:,None]&(r_>=s)[None]; c=np.where((t<st['lit'])|whole[fl][None]&(t<.8),l,q); w=np.full(c.shape,st['wall'],np.uint8)
    if st['wall2']: w[:,r_<s]=st['wall2']
    A[I,J,Z(z0,z1)]=np.where(win,c,w)
    if core: A[M&~e,Z(z0,z1)]=CORE
def crown(A,M,z,h,c,c2=None): e=M&~shrink(M); fill(A,M,z-1,z,GRAVEL); fill(A,e,z-1,z+h,c); (c2 and fill(A,e,z+h-1,z+h,c2))
def gear(A,M,z,k=4): # machines on a flat roof
    I,J=np.nonzero(shrink(M,3)); 
    for _ in range(k):
        if len(I)<9: return
        n=int(rng.integers(len(I))); i,j=I[n],J[n]; w,d=int(rng.integers(2,5)),int(rng.integers(2,5)); m=np.zeros_like(M); m[i:i+w,j:j+d]=True; fill(A,m&shrink(M,2),z,z+int(rng.integers(2,5)),ch([STEEL,CONC,STEEL2]))
def mast(A,x,y,z0,z1,c=STEEL,w=1,lamp=True):
    A[x:x+w,y:y+w,Z(z0,z1)]=c
    if lamp: A[x:x+w,y:y+w,Z(z1,z1+2)]=REDL
def slope(A,T,z,h,steep,tone): # T: how many cells inwards. The roof climbs steep half cells for every cell
    for l in range(U(z),U(z+h)): A[:,:,l][T>int(min(h-.01,max(0,(l+.5)*.8-z))/steep)]=tone
def hip(A,M,z,tone,over=0,cap=99,gable=None,steep=1): # returns the height
    N=grow8(M,over) if over else M; T=np.zeros(N.shape,int); q=N
    while q.any():
        T+=q
        if gable is None: q=shrink(q)
        else: p=np.pad(q,1); ax=1 if gable=='x' else 0; q=(p&np.roll(p,1,ax)&np.roll(p,-1,ax))[1:-1,1:-1]
    h=int(min(cap,T.max()*steep)); slope(A,T,z,h,steep,tone); return h
occ=np.zeros((NX,NY),bool); K=np.zeros((NX,NY),np.uint8)
def put(A,cx,cy,z=G,rot=0,mark=2,over=True):
    A=np.rot90(A,rot,(0,1)); x0,y0=int(cx)-A.shape[0]//2,int(cy)-A.shape[1]//2; ax,ay=max(0,-x0),max(0,-y0); A=A[ax:,ay:]; x0+=ax; y0+=ay
    z=U(z); v=V[x0:x0+A.shape[0],y0:y0+A.shape[1],z:z+A.shape[2]]; assert not A[:,:,v.shape[2]:].any(),'too high'; a=A[:v.shape[0],:v.shape[1],:v.shape[2]]; m=a>0 if over else (a>0)&(v==0); v[m]=a[m]
    if mark: f=grow8(np.pad(a.any(2),mark),mark); f=f[mark-min(mark,x0):,mark-min(mark,y0):]; p=occ[max(0,x0-mark):x0+a.shape[0]+mark,max(0,y0-mark):y0+a.shape[1]+mark]; p|=f[:p.shape[0],:p.shape[1]]
    return x0,y0
def man(A,i,j,l,c,top): A[i,j,l:l+3]=c; A[i,j,l+3]=SKIN; A[i,j,l+4]=top # somebody who stands or sits from layer l on: body 3 layers, head 1, hair or hat 1
def tree(i,j,l,r=2.6,h=6,c=None): # all in layers: the trunk h, the crown 8
    c=c or ch(TREE); V[i,j,l:l+h]=TRUNK; g,k=np.ogrid[-4:5,-4:5]; q=np.hypot(g,k)
    for n,rr in enumerate((r-.9,r,r,r+.3,r+.3,r,r-.7,r-1.6)): s=V[i-4:i+5,j-4:j+5,l+h+n]; m=(q<max(.6,rr))&(s==0); s[m]=c
def car(i,j,l,ew,c=None): # in layers: wheels 1, body 2, windows 1, roof 1
    c=c or ch(CAR); n,w=(4,2) if ew else (2,4); V[i:i+n,j:j+w,l]=BLACK; V[i:i+n,j:j+w,l+1:l+3]=c
    if ew: V[i+1:i+3,j:j+2,l+3]=GD[0]; V[i+1:i+3,j:j+2,l+4]=c; V[i+3,j:j+2,l+1]=LIT2
    else: V[i:i+2,j+1:j+3,l+3]=GD[0]; V[i:i+2,j+1:j+3,l+4]=c; V[i:i+2,j,l+1]=LIT2
# ---- Hanoi
rect=lambda x,y,w,d:(abs(x)<w/2)&(abs(y)<d/2)
OCH=[C(c) for c in(18,191,18)]; SHUT=C(288); LAC,LAC2=C(4),C(320); RED=C(4); STAR=C(14,.35,None,'#ffd91a'); BRK,BRK2=C(128,own=True),C(422); STONE,STONE2=C(503),C(71); MOSS=C(330)
ROOFT=[C(128),C((128,508)),C(216)]; HAT=C(19); LANT=[C(123,.9,None,'#ff3b2b'),C(191,.9,None,'#ffb52e'),C(462,.9,None,'#ff7a2b')]; GRANITE,GRANITE2=C(71),C(72); IRON,IRON2=C(370),C(423)
PAST=[C(c) for c in(18,19,118,313,100,15,17,13,78)]; SIGN=[C(c) for c in(4,1,14,2,366,15)]
RIVER=[C(c) for c in(128,92,422)]; LAKE=[C(378,own=True),C(378,own=True),C(3,own=True)]; RICE=[C(510,own=True),C(27,own=True),C(115,own=True)]; EARTH=C(86,own=True); LOT=C(29); LEAF=C(2); BLOS=[C(123),C(30),C(29)]; TIN=[C(379),C(216),C(378)]
def draw3(A,p,q,c,over=True): # a thin line, z in layers, of which each cell touches the one before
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
    h=min(cap,int(T.max()))*steep; slope(A,T,z,h,steep,tone); l=U(z); A[:,:,l+1][T>0]=tone # the eaves have two equal layers: the lower one is covered all over and gets large bricks that reach in over the wall
    I,J=np.nonzero(N)
    for i,di in((I.min(),1),(I.max(),-1)):
        for j,dj in((J.min(),1),(J.max(),-1)): A[i,j,l:l+lift+2]=tone; A[i+di,j,l+1]=tone; A[i,j+dj,l+1]=tone; A[i+di,j+dj,l+1]=tone
    if ridge is not None and T.max()*steep<=h:
        I,J=np.nonzero(T==T.max()); A[I,J,Z(z+h)]=ridge
        for i in(I.min(),I.max()): A[i,J.min(),Z(z+h,z+h+2)]=ridge
    return h
def star(u,v,R): # five points, one up
    r=math.hypot(u,v)
    if r<1e-6: return True
    a=abs((math.degrees(math.atan2(v,u))-90+36)%72-36); b=math.radians(a); x,y=r*math.cos(b),r*math.sin(b); k=.382*R; ix,iy=k*math.cos(math.radians(36)),k*math.sin(math.radians(36)); return (ix-R)*y-iy*(x-R)>=0
def flag(A,x,y,z,w=16,h=25): # flag in the plane of y, the pole is at x. Its height h is in layers
    l=U(z)
    for i in range(w):
        for k in range(h): A[x+i,y,l+k]=STAR if star(i+.5-w/2-.2,(k+.5-h/2)*.4,h*.168) else RED
def moped(A,i,j,l,ew): # in layers: wheels 1, seat 1, rider 3, helmet 1
    q=(slice(i,i+3),j) if ew else (i,slice(j,j+3)); A[q+(l,)]=BLACK; A[q+(l+1,)]=ch(CLO); m=(i+1,j) if ew else (i,j+1); A[m+(slice(l+2,l+5),)]=ch(CLO); A[m+(l+5,)]=ch(CLO+[HAT,HAT])
