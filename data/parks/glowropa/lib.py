# Tools for Glowropa, an invented European theme park. x: right (east), y: back (north), z: up in layers of 0.4 cells, as real bricks have them (5 layers = 2 cells).
# Small arrays have their front in the south.
import numpy as np, math
NX,NY,NZ=1024,896,250; V=np.zeros((NX,NY,NZ),np.uint8); PAL=[None]; rng=np.random.default_rng(1975); G=4
U=lambda h:np.floor(np.asarray(h)*1.25+.5).astype(int) if np.ndim(h) else int(math.floor(h*1.25+.5)) # half cells -> layers. For levels only: a thickness is the difference of two levels
def S(a,b): return slice(U(a),U(b))
def C(c,glow=0,fx=None,light=None,own=False): # c: code of an LDraw colour, light: what shines; own: an entry of its own, for what the script tells apart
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
def shrink(m,n=1):
    for _ in range(n): p=np.pad(m,1); p=p&np.roll(p,1,0)&np.roll(p,-1,0); p=p&np.roll(p,1,1)&np.roll(p,-1,1); m=p[1:-1,1:-1]
    return m
box=lambda x0,x1,y0,y1:(X>x0)&(X<x1)&(Y>y0)&(Y<y1)
ell=lambda x,y,a,b:np.hypot((X-x)/a,(Y-y)/b)
# ---- colours: LDraw codes (src/engine/ldraw/colors.ts), chosen in the light of the app; what shines keeps the old colour as its light
GRASS=[C(10),C(10),C(10),C(74)]; PAVE=[C(503),C(503),C(503),C(503),C(15)]; PAVE2=[C(92),C(92),C(92),C(371)]; GREY=[C(71),C(71),C(71),C(7)]; ASPH=C(72); LINE=C(15); SAND=C(78); SAND2=C(18); SAND3=C(19); CURB=C(15)
WATER=[C(321),C(321),C(321),C(322)]; FOAM=C(15); POOL=C(232,.2,light='#4fd0e0'); SOIL=C(86)
WHITE=C(15); CREAM=C(78); YEL=C(14); OCH=C(424); PINKW=C(100); TERRA=C(450); SKYB=C(212); MINT=C(17); RED=C(4); DRED=C(320); BRICK=C(128); BRICK2=C(216); BLUE=C(1); DBLUE=C(272); NAVY=C(272); GREEN=C(2); DGREEN=C(288); BLACK=C(0); SLATE=C(72); SLATE2=C(379); STONE=C(503); STONE2=C(503); CORE=C(71); LILAC=C(30); PINK=C(351); ORANGE=C(462); TEAL=C(11); MAG=C(5)
ROOF=[C(508),C(128),C(123)]; TIMB=C(6); WOOD=C(84); WOOD2=C(422); WOOD3=C(509); STEEL=C(151); STEEL2=C(20); IRON=C(370); GOLD=C(191,.25,light='#f2c23e')
LIT=C(18,.9,light='#ffd77a'); GLASS=C(379); GLASS2=C(9,.15,light='#7fb0c8'); LAMP=C(18,1,light='#fff0b8'); SNOW=C(15,own=True); ICE=C(323); ROCK=[C(71),C(7),C(71),C(72)]; BASALT=[C(8),C(8),C(0)]; LAVA=C(462,1,'flicker',light='#ff6a1f'); STEAM=C(15,.3,light='#eef6fa'); JET=C(323,.4,light='#d6f2ff')
LEAF=[C(2),C(10),C(2),C(10)]; FIR=[C(288),C(2)]; CYP=C(288); BLOS=C(13); TRUNK=C(86); PALM=C(10)
FLOW=[C(4),C(14),C(351),C(15),C(30),C(462)]
SKIN=[C(78),C(92),C(422)]; HAIR=[C(308),C(70),C(424)]; SHIRT=[RED,BLUE,YEL,GREEN,WHITE,ORANGE,MAG,TEAL,LILAC,NAVY]
BULB=C(18,1,'blink',light='#ffe9a0'); RAIN=C(29,1,'rainbow',light='#ff5ad0')
# ---- small arrays
def grid(n,d): return np.meshgrid(np.arange(n)+.5-n/2,np.arange(d)+.5-d/2,indexing='ij')
def arr(w,d,h=225): return np.zeros((w,d,h),np.uint8)
def fill(A,M,z0,z1,c): A[M,int(z0):int(z1)]=c
def faces(M):
    p=np.pad(M,1); up,dn,lf,rt=p[1:-1,2:],p[1:-1,:-2],p[:-2,1:-1],p[2:,1:-1]; return M&~(up&dn)&lf&rt, M&~(lf&rt)&up&dn
def windows(A,M,z,every=3,h=4,lit=.45,dark=GLASS):
    fx,fy=faces(M); i,j=np.indices(M.shape); q=(fx&(i%every==1))|(fy&(j%every==1)); r=rng.random(M.shape)<lit
    for k in range(h): A[:,:,z+k][q]=np.where(r,LIT,dark)[q]
def roof(A,M,z,c,steep=1.25,over=1,cap=99,gable=None,wall=None): # steep: layers per cell
    N=grow8(M,over) if over else M; q=N; k=0; ax=1 if gable=='x' else 0; lv=lambda k:z+int(k*steep+.5)
    while q.any() and k<cap:
        a,b_=lv(k),lv(k+1); A[q,a:b_]=c
        if gable:
            if wall: # the triangle at the ends
                b=q&M&~(np.roll(M,1,1-ax)&np.roll(M,-1,1-ax)); s=shrinkax(q,ax); b&=s; A[b,a:b_]=wall
                e=q&~M&(np.roll(M,1,1-ax)|np.roll(M,-1,1-ax))&shrinkax(shrinkax(q,ax),ax); A[e,a:b_]=0
            q=shrinkax(q,ax)
        else: q=shrink(q)
        k+=1
    return lv(k)
def shrinkax(q,ax): p=np.pad(q,1); p=p&np.roll(p,1,ax)&np.roll(p,-1,ax); return p[1:-1,1:-1]
def cone(A,cx,cy,r,z,h,c,c2=None): # a pointed or striped roof
    n,m=A.shape[:2]; i,j=np.ogrid[:n,:m]; q=np.hypot(i+.5-cx,j+.5-cy); a=np.arctan2(j+.5-cy,i+.5-cx)
    for k in range(h):
        R=max(.75,r*(1-k/h)); m_=q<R; A[:,:,z+k][m_]=c
        if c2: s=m_&((a*8/math.pi).astype(int)%2==0); A[:,:,z+k][s]=c2
    return z+h
def dome(A,cx,cy,r,z,c,f=2.5):
    n,m=A.shape[:2]; i,j=np.ogrid[:n,:m]; q=np.hypot(i+.5-cx,j+.5-cy); h=int(r*f)
    for k in range(h): A[:,:,z+k][q<max(.75,r*math.sqrt(1-(k/h)**2))]=c
    return z+h
def cyl(A,cx,cy,r,z0,z1,c,r0=0):
    n,m=A.shape[:2]; i,j=np.ogrid[:n,:m]; q=np.hypot(i+.5-cx,j+.5-cy); A[(q<r)&(q>=r0),int(z0):int(z1)]=c
def flag(A,x,y,z,c1,c2=None,c3=None,h=11,left=False):
    A[x,y,z:z+h]=STEEL; c2=c2 or c1; c3=c3 or c2; lv=[z+h-8+k for k in(0,3,5,8)]; A[x,y,z+h-8:z+h]=c1
    for k,c in enumerate((c3,c2,c1)): r=slice(x-4,x+1) if left else slice(x,x+5); A[r,y,lv[k]:lv[k+1]-1]=c; r=slice(x-4,x) if left else slice(x+1,x+5); A[r,y,lv[k]:lv[k+1]]=c
def house(w,d,st,wall,rc,style='gable',first=None,trim=WHITE,shop=True,sh=10,lit=.45):
    m=2; A=arr(w+2*m,d+2*m,st*sh+(w+d)*5//4+50); x,y=grid(w+2*m,d+2*m); M=(abs(x)<w/2)&(abs(y)<d/2); h=st*sh; fill(A,M,0,h,CORE); e=M&~shrink(M); fill(A,e,0,h,wall); c=(w+2*m)//2
    if first: fill(A,e,0,sh,first)
    for s in range(1 if shop else 0,st): windows(A,M,s*sh+4,lit=lit)
    if style=='fach':
        i,j=np.indices(M.shape)
        for s in range(1,st):
            fill(A,e,s*sh,s*sh+1,TIMB)
        q=e&(((i-m)%3==0)|((j-m)%3==0))
        q=faces(M)[0]&((i-m)%3==0)|faces(M)[1]&((j-m)%3==0)|e&~faces(M)[0]&~faces(M)[1]; fill(A,q,sh if first else 0,h,TIMB)
        for k in range(3): fill(A,faces(M)[0]&((i-m)%6==1),sh+k*0,sh+1,TIMB)
    else:
        for s in range(1,st): fill(A,e,s*sh,s*sh+1,trim)
    if shop: # glass front, door and awning
        A[m+1:m+w-1,m,1:6]=LIT; A[m+1:m+w-1:4,m,0:7]=trim; A[c-1:c+1,m,0:6]=TIMB; a=ch([RED,GREEN,BLUE,ORANGE,TEAL])
        for i in range(m,m+w): A[i,0:m+1,7]=a if i%2 else WHITE
    if style in('gable','fach'): t=roof(A,M,h,rc,2.5 if style=='fach' else 1.25,1,gable='y' if w<=d+4 else 'x',wall=wall)
    elif style=='hip': fill(A,grow8(M),h,h+1,trim); t=roof(A,M,h+1,rc)
    elif style=='mansard':
        fill(A,grow8(M),h,h+1,trim); t=h+1+10
        for k in range(4): fill(A,shrink(M,k//2),h+1+U(k*2),h+1+U(k*2+2),rc)
        windows(A,M,h+4,every=4,h=4,lit=lit); t=roof(A,shrink(M,2),t,rc,1.25,0,3)
    elif style=='step': # stepped gable to the street
        t=roof(A,M,h,rc,2.5,0,gable='y')
        for k in range(w//2): r=h+int(k*2.5+.5); A[m+k:m+w-k,m:m+2,r:r+5]=wall; A[m+k,m:m+2,r+4]=trim; A[m+w-1-k,m:m+2,r+4]=trim
        A[c-1:c+1,m,h+3:h+7]=LIT; t+=5
    else: # flat with a parapet
        fill(A,e,h,h+3,trim); fill(A,shrink(M),h,h+1,rc); t=h+3
    if style in('fach','hip','gable','step') and st>1: k=m+w//4; A[k:k+2,m+d//2:m+d//2+2,h:t+3]=BRICK
    return A[:,:,:t+5]
# ---- the ground, and putting things on it
L=np.full((NX,NY),G); Lo=np.full((NX,NY),3) # L: layers, what is built; Lo: the same ground in half cells, for the tests of steepness, so that the plan stays as it was
K=pick(noise(9,1)*.6+noise(3,2)*.4,GRASS); occ=np.zeros((NX,NY),bool); high=np.zeros((NX,NY),bool); PATH=np.zeros((NX,NY),bool); SKIPPED=[]
def put(A,cx,cy,rot=0,z=None,mark=1,must=True,name=''):
    A=np.rot90(A,rot,(0,1)); f=A.any(2); xs,ys=np.nonzero(f.any(1))[0],np.nonzero(f.any(0))[0]
    x0,y0=int(cx)-A.shape[0]//2,int(cy)-A.shape[1]//2; s=(slice(x0,x0+A.shape[0]),slice(y0,y0+A.shape[1]))
    if x0<0 or y0<0 or x0+A.shape[0]>NX or y0+A.shape[1]>NY: SKIPPED.append((name,cx,cy,'edge')); return None
    if (occ[s]&f).any() and not must: SKIPPED.append((name,cx,cy)); return None
    b=f&(A[:,:,:8].any(2)); zz=int(L[s][b].max()) if z is None else int(z); t=int(np.nonzero(A.any((0,1)))[0].max())+1; assert zz+t<=NZ,(name,zz+t)
    v=V[s]; m=A[:,:,:t]>0; v[:,:,zz:zz+t][m]=A[:,:,:t][m]
    if z is None: # no gaps on a slope
        for i,j in zip(*np.nonzero(A[:,:,0]>0)):
            if L[s][i,j]<zz: v[i,j,L[s][i,j]:zz]=STONE2
    g=np.pad(f,mark) if mark else f; g=grow8(g,mark) if mark else g; q=occ[max(0,x0-mark):x0+A.shape[0]+mark,max(0,y0-mark):y0+A.shape[1]+mark]; q|=g[mark-min(mark,x0):,mark-min(mark,y0):][:q.shape[0],:q.shape[1]]
    return zz
def isfree(i,j,r=0,tree=False):
    s=(slice(max(0,i-r),i+r+1),slice(max(0,j-r),j+r+1)); return not occ[s].any() and not(tree and high[s].any())
def person(i,j,z):
    c=ch(SHIRT); V[i,j,z:z+2]=ch([NAVY,BLACK,WOOD2,STONE2]); V[i,j,z+2:z+4]=c; V[i,j,z+4]=ch(SKIN); V[i,j,z+5]=ch(HAIR+[c]); occ[i,j]=True
def inside(i,r): o=i%128; return i+max(0,r-o)-max(0,o-127+r) # the nearest place where r cells on both sides are in the same field: no brick crosses its border
SHADE=np.zeros((NX,NY),bool) # cells with something above the ground, trees counted where they were meant to stand
def ball(i,j,z,h,rs,c,leg=TRUNK):
    r=int(max(rs)); a,b=inside(i,r),inside(j,r); ok=not occ[a,b]; occ[i-1:i+2,j-1:j+2]=True; gi,gj=np.ogrid[-4:5,-4:5]; SHADE[i-4:i+5,j-4:j+5]|=np.hypot(gi,gj)<max(rs)
    if ok and L[a,b]==z and not V[a,b,z:z+h+len(rs)].any() and PATH[a,b]==PATH[i,j]: i,j=a,b
    V[i,j,z:z+h+1]=leg; n=4; gi,gj=np.ogrid[-n:n+1,-n:n+1]; q=np.where(((i+gi)//128==i//128)&((j+gj)//128==j//128),np.hypot(gi,gj),99) # what would be cut off by the border of a field is left out
    for k,r in enumerate(rs): s=V[i-n:i+n+1,j-n:j+n+1,z+h+k]; m=(q<r)&(s==0); s[m]=c
    occ[i-1:i+2,j-1:j+2]=True
def tree(i,j,z,c=None):
    c=c or ch(LEAF); r=ch([2.3,2.7,3.3]); h=int(rng.integers(4,7)); ball(i,j,z,U(h),(r-.9,)+(r,)*(5 if h==5 else 4)+(r-.6,r-1.2),c)
def fir(i,j,z):
    r=ch([2.3,2.9,3.3]); c=ch(FIR); rs=[]
    while r>.5: rs+=[r]*(3 if rs else 2)+[r-.8]; r-=.7
    ball(i,j,z,3,rs+[.6],c)
def cypress(i,j,z): ball(i,j,z,1,[1.1]+[1.5]*8+[1.2]*4+[1.1,.6,.6],CYP)
def palm(i,j,z):
    h=U(int(rng.integers(10,15))); t=z+h; r=int(rng.integers(3,5)); a,b=inside(i,r),inside(j,r); ok=not occ[a,b]; occ[i-1:i+2,j-1:j+2]=True; SHADE[i-r:i+r+1,j]=True; SHADE[i,j-r:j+r+1]=True; SHADE[i-1:i+2,j-1:j+2]=True
    if ok and L[a,b]==z and not V[a-1:a+2,b-1:b+2,z:t+4].any() and PATH[a,b]==PATH[i,j]: i,j=a,b
    V[i-r:i+r+1,j,t]=PALM; V[i,j-r:j+r+1,t]=PALM; V[i,j,z:t+1]=WOOD3; V[i-1:i+2,j-1:j+2,t+1:t+3]=PALM; V[i,j,t+3]=PALM # every leaf is one brick under the crown
    for a,b in((r,0),(-r,0),(0,r),(0,-r)): V[i+a,j+b,t-2:t]=PALM
def lamp(i,j,z,c=BLACK): V[i,j,z:z+10]=c; V[i,j,z+10:z+13]=LAMP; V[i,j,z+13]=c; occ[i,j]=True
# ---- tracks: way points become a dense line of points (cells, cells, half cells of height; done() makes cells of it)
class Way:
    def __init__(s,x,y,z): s.p=[(x,y,z)]; s.nodes=[]
    def to(s,x,y,z,ease=True):
        a=s.p[-1]; n=max(2,int(math.dist(a,(x,y,z/1))*2))
        for t in np.linspace(0,1,n)[1:]: e=t*t*(3-2*t) if ease else t; s.p.append((a[0]+(x-a[0])*t,a[1]+(y-a[1])*t,a[2]+(z-a[2])*e))
        return s
    def par(s,x,y,z,deep): # from crest to crest, as an actor moves with a negative arc
        a=s.p[-1]; s.nodes.append((a,(x,y,z),deep)); n=int(math.dist(a[:2],(x,y))*3)
        for t in np.linspace(0,1,n)[1:]: s.p.append((a[0]+(x-a[0])*t,a[1]+(y-a[1])*t,a[2]+(z-a[2])*t-deep*4*t*(1-t)))
        return s
    def arc(s,cx,cy,deg,z):
        a=s.p[-1]; r=math.hypot(a[0]-cx,a[1]-cy); t0=math.atan2(a[1]-cy,a[0]-cx); n=int(abs(math.radians(deg))*r*2)
        for t in np.linspace(0,1,n)[1:]: q=t0+math.radians(deg)*t; s.p.append((cx+r*math.cos(q),cy+r*math.sin(q),a[2]+(z-a[2])*t))
        return s
    def loop(s,r,side=6,sx=1): # along x; r in cells
        a=s.p[-1]
        for t in np.linspace(0,1,int(r*14))[1:]: q=2*math.pi*t; s.p.append((a[0]+sx*(r*.85*math.sin(q)+4*t),a[1]+side*t,a[2]+2*r*(1-math.cos(q))))
        return s
    def done(s,win=9):
        p=np.array(s.p,float); p[:,2]/=2; d=np.r_[0,np.cumsum(np.linalg.norm(np.diff(p,axis=0),axis=1))]; u=np.arange(0,d[-1],.25); q=np.stack([np.interp(u,d,p[:,k]) for k in range(3)],1); k=np.ones(win*2+1)/(win*2+1)
        s.q=np.stack([np.convolve(np.pad(q[:,a],win,mode='edge'),k,'valid') for a in range(3)],1); return s
TR=np.zeros((NX,NY),np.uint8) # lowest track above a cell
def track(way,rail,spine,tie,post,every=36,wood=False,wide=1.5,loops=False):
    q=way.q; T=np.gradient(q,axis=0); T/=np.linalg.norm(T,axis=1)[:,None]+1e-9; lat=np.stack([-T[:,1],T[:,0]],1); n=np.linalg.norm(lat,axis=1)
    for i in range(len(q)): # keeps its side where it goes straight up
        if n[i]<.2: lat[i]=lat[i-1] if i else(0,1)
        else: lat[i]/=n[i]
        if loops and i and lat[i]@lat[i-1]<0: lat[i]*=-1
    N=np.stack([-T[:,2]*lat[:,1]*0,T[:,0]*0,T[:,0]*0],1); N=np.cross(T,np.c_[lat,np.zeros(len(q))]); foot=np.zeros((NX,NY),bool); idx=[]
    def dot(P,c):
        a=np.floor(P*[1,1,2.5]).astype(int); ok=(a>=0).all(1)&(a<[NX,NY,NZ]).all(1); a=a[ok]; V[a[:,0],a[:,1],np.maximum(a[:,2],np.minimum(G,L[a[:,0],a[:,1]]))]=c; foot[a[:,0],a[:,1]]=True; idx.append(a)
    latz=np.c_[lat,np.zeros(len(q))]; s=np.arange(len(q))
    for b in(-1.2,-.8,-.4): 
        for w in np.arange(-wide,wide+.01,.5): dot(q+latz*w+N*b,spine)
    for w in np.arange(-wide,wide+.01,.5): 
        for b in(-.4,-.2): dot(q+latz*w+N*b,tie)
    for w in(-wide,wide):
        for b in(-.4,0): dot(q+latz*w+N*b,rail)
    a=np.concatenate(idx); low=np.full((NX,NY),999); np.minimum.at(low,(a[:,0],a[:,1]),a[:,2])
    last=-99; rungs=lambda g,k,top:[h for h in(g+U(10*n+k) for n in range(NZ//12)) if h<top] # beams 5 cells apart
    if wood:
        for i in range(0,len(q),2):
            x,y,z=q[i]; z=int(z*2.5)-4
            for w in(-2.5,2.5):
                u,v=int(x+lat[i,0]*w),int(y+lat[i,1]*w)
                if not(0<=u<NX and 0<=v<NY): continue
                g=int(L[u,v]); m=int(i*.25)
                if m%5==0:
                    V[u,v,g:max(g,z+2)]=np.where(V[u,v,g:max(g,z+2)]==0,post,V[u,v,g:max(g,z+2)]); occ[u,v]=True
                    for h in rungs(g,9,z+2): V[u,v,h]=spine
                else:
                    for h in rungs(g,9,z+2):
                        if V[u,v,h] in(0,post): V[u,v,h]=spine # runs through the posts
                    k=(m%5)*2
                    for h in rungs(g,k,z+1): e=min(h+4,z+3); V[u,v,h:e]=np.where(V[u,v,h:e]==0,spine,V[u,v,h:e])
                V[u,v,max(g,z+1):max(g,z+3)]=np.where(V[u,v,max(g,z+1):max(g,z+3)]==0,spine,V[u,v,max(g,z+1):max(g,z+3)])
            if int(i*.25)%5==0:
                for w in np.arange(-2.5,2.6,.5):
                    u,v=int(x+lat[i,0]*w),int(y+lat[i,1]*w)
                    if 0<=u<NX and 0<=v<NY:
                        for h in rungs(int(L[u,v]),9,z+1):
                            if V[u,v,h+1] in(0,spine): V[u,v,h+1]=post # lies on it
                        if u%128 in(0,127) or v%128 in(0,127): s=V[u,v,int(L[u,v]):max(int(L[u,v]),z+2)]; s[s==0]=post # a beam that is cut by the border of a field gets a post on both sides
    else:
        for i in range(0,len(q)):
            x,y,z=q[i]; edge=any(min(int(a)%128,127-int(a)%128)==3 for a in(x,y)) # no brick crosses the border of a field
            if i-last<(8 if edge else every): continue
            if N[i,2]<.35: continue
            u,v=int(x),int(y); g=int(L[u,v]); z=int(low[u,v])
            if z>=900 or z-g<2: last=i; continue
            r=1 if z-g>75 else 0; c=V[u-r:u+1,v-r:v+1,g:z]
            if (c>0).any(): continue
            c[:]=post; occ[u-r-1:u+2,v-r-1:v+2]=True; last=i; V[u-1:u+2,v-1:v+2,g]=np.where(V[u-1:u+2,v-1:v+2,g]==0,STONE2,V[u-1:u+2,v-1:v+2,g])
    m=foot&(low<L+20); occ[grow8(m)]=True; high[grow8(foot,3)]=True
