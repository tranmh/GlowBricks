# Tools for Donnerbucht, an invented theme park in a harbour town by the sea. x: right (east), y: back (north), z: up in layers of half a cell. Small arrays have their front in the south.
import numpy as np, math
NX,NY,NZ=630,630,196; V=np.zeros((NX,NY,NZ),np.uint8); PAL=[None]; rng=np.random.default_rng(1907); G=3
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
def shrink(m,n=1):
    for _ in range(n): p=np.pad(m,1); p=p&np.roll(p,1,0)&np.roll(p,-1,0); p=p&np.roll(p,1,1)&np.roll(p,-1,1); m=p[1:-1,1:-1]
    return m
box=lambda x0,x1,y0,y1:(X>x0)&(X<x1)&(Y>y0)&(Y<y1)
ell=lambda x,y,a,b:np.hypot((X-x)/a,(Y-y)/b)
# ---- colours
GRASS=[C('#6fae4a'),C('#7dbb55'),C('#63a043')]; PAVE=[C('#d9cfbd'),C('#cfc4b0')]; PAVE2=[C('#c98f6b'),C('#bd8260')]; GREY=[C('#9aa0a6'),C('#8b9197')]; ASPH=C('#54585e'); LINE=C('#f2f2f2'); SAND=C('#ead9a8'); CURB=C('#efe9dc')
WATER=[C('#3aa0c8'),C('#48aed3'),C('#3292ba')]; FOAM=C('#e8f7fb'); POOL=C('#4fd0e0',.2); SOIL=C('#7a5a3c')
WHITE=C('#f7f5ef'); CREAM=C('#f3e3bd'); YEL=C('#f0c552'); OCH=C('#dba24a'); PINKW=C('#eeb3a8'); TERRA=C('#d9825a'); SKYB=C('#9fc6de'); MINT=C('#a9d3b4'); RED=C('#c8322f'); DRED=C('#8f2a2a'); BRICK=C('#a9553c'); BRICK2=C('#944831'); BLUE=C('#2660b0'); DBLUE=C('#223a6b'); NAVY=C('#1d2a4d'); GREEN=C('#2f8a4c'); DGREEN=C('#1f5a3a'); BLACK=C('#26262c'); SLATE=C('#4a5563'); SLATE2=C('#5a6675'); STONE=C('#c9c2b2'); STONE2=C('#b0a896'); CORE=C('#8d8778'); LILAC=C('#a88ac8'); PINK=C('#f083b4'); ORANGE=C('#f08a2a'); TEAL=C('#18a5a0'); MAG=C('#c42a86')
ROOF=[C('#c65a38'),C('#b54d2f'),C('#d26b45')]; TIMB=C('#5a3a26'); WOOD=C('#a8713f'); WOOD2=C('#8d5c32'); WOOD3=C('#c08a52'); STEEL=C('#cfd6dc'); STEEL2=C('#aab4bd'); IRON=C('#6b5a4c'); GOLD=C('#f2c23e',.25)
LIT=C('#ffd77a',.9); GLASS=C('#55708a'); GLASS2=C('#7fb0c8',.15); LAMP=C('#fff0b8',1); SNOW=C('#fbfdff'); ICE=C('#cfeaf5'); ROCK=[C('#85807a'),C('#96918a'),C('#746f6a')]; BASALT=[C('#3b3d44'),C('#474a52'),C('#30323a')]; LAVA=C('#ff6a1f',1,'flicker'); STEAM=C('#eef6fa',.3)
LEAF=[C('#3f8f3f'),C('#4fa04a'),C('#357d3a'),C('#6cb04c')]; FIR=[C('#1f5c3a'),C('#286b44')]; CYP=C('#24553a'); BLOS=C('#f7b6cf'); TRUNK=C('#6a4a30'); PALM=C('#4f9a45')
PINE=[C('#3d6b35'),C('#4a7a3c'),C('#345f33')]; TRUNK2=C('#7d5540'); LIME=[C('#cbbfa6'),C('#bdb096'),C('#b0a389'),C('#d6ccb6')]; OLIV=[C('#7f9070'),C('#8b9b7c'),C('#74866a')]; TRUSS=C('#292b32'); TRUSS2=C('#4b4e5a'); RAILC=C('#565a66'); COLU=C('#4b3327'); SEA=[C('#1f7fa8'),C('#2a8fb8'),C('#1a7199')]; SHAL=C('#58bcc9'); ROOFT=[C('#c8693f'),C('#b9582f'),C('#d57a4c'),C('#a94e2e')]; SHUT=[C('#3f7a5a'),C('#4c7f93'),C('#7d5a3c')]
FLOW=[C('#e2354a'),C('#ffcf3a'),C('#f77fb0'),C('#ffffff'),C('#8a4fc0'),C('#ff8a2a')]
SKIN=[C('#e6b48c'),C('#c68a5e'),C('#8a5a3a')]; HAIR=[C('#2b1d14'),C('#6b4426'),C('#d9b25a')]; SHIRT=[RED,BLUE,YEL,GREEN,WHITE,ORANGE,MAG,TEAL,LILAC,NAVY]
NEON=[C('#ff3b6b',1,'pulse'),C('#ffd23a',1,'pulse'),C('#3affc0',1,'pulse'),C('#3aa8ff',1,'pulse'),C('#c45aff',1,'pulse')]
BULB=C('#ffe9a0',1,'blink'); RAIN=C('#ff5ad0',1,'rainbow')
# ---- small arrays
def grid(n,d): return np.meshgrid(np.arange(n)+.5-n/2,np.arange(d)+.5-d/2,indexing='ij')
def arr(w,d,h=180): return np.zeros((w,d,h),np.uint8)
def fill(A,M,z0,z1,c): A[M,int(z0):int(z1)]=c
def faces(M):
    p=np.pad(M,1); up,dn,lf,rt=p[1:-1,2:],p[1:-1,:-2],p[:-2,1:-1],p[2:,1:-1]; return M&~(up&dn)&lf&rt, M&~(lf&rt)&up&dn
def windows(A,M,z,every=3,h=3,lit=.45,dark=GLASS):
    fx,fy=faces(M); i,j=np.indices(M.shape); q=(fx&(i%every==1))|(fy&(j%every==1)); r=rng.random(M.shape)<lit
    for k in range(h): A[:,:,z+k][q]=np.where(r,LIT,dark)[q]
def roof(A,M,z,c,steep=1,over=1,cap=99,gable=None,wall=None):
    N=grow8(M,over) if over else M; q=N; k=0; ax=1 if gable=='x' else 0
    while q.any() and k<cap:
        A[q,z+k*steep:z+(k+1)*steep]=c
        if gable:
            if wall: # the triangle at the ends
                b=q&M&~(np.roll(M,1,1-ax)&np.roll(M,-1,1-ax)); s=shrinkax(q,ax); b&=s; A[b,z+k*steep:z+(k+1)*steep]=wall
                e=q&~M&(np.roll(M,1,1-ax)|np.roll(M,-1,1-ax))&shrinkax(shrinkax(q,ax),ax); A[e,z+k*steep:z+(k+1)*steep]=0
            q=shrinkax(q,ax)
        else: q=shrink(q)
        k+=1
    return z+k*steep
def shrinkax(q,ax): p=np.pad(q,1); p=p&np.roll(p,1,ax)&np.roll(p,-1,ax); return p[1:-1,1:-1]
def cone(A,cx,cy,r,z,h,c,c2=None): # a pointed or striped roof
    n,m=A.shape[:2]; i,j=np.ogrid[:n,:m]; q=np.hypot(i+.5-cx,j+.5-cy); a=np.arctan2(j+.5-cy,i+.5-cx)
    for k in range(h):
        R=max(.75,r*(1-k/h)); m_=q<R; A[:,:,z+k][m_]=c
        if c2: s=m_&((a*8/math.pi).astype(int)%2==0); A[:,:,z+k][s]=c2
    return z+h
def dome(A,cx,cy,r,z,c,f=2.0):
    n,m=A.shape[:2]; i,j=np.ogrid[:n,:m]; q=np.hypot(i+.5-cx,j+.5-cy); h=int(r*f)
    for k in range(h): A[:,:,z+k][q<max(.75,r*math.sqrt(1-(k/h)**2))]=c
    return z+h
def cyl(A,cx,cy,r,z0,z1,c,r0=0):
    n,m=A.shape[:2]; i,j=np.ogrid[:n,:m]; q=np.hypot(i+.5-cx,j+.5-cy); A[(q<r)&(q>=r0),int(z0):int(z1)]=c
def flag(A,x,y,z,c1,c2=None,c3=None,h=9):
    A[x,y,z:z+h]=STEEL; c2=c2 or c1; c3=c3 or c2
    for k,c in enumerate((c3,c2,c1)): A[x+1:x+5,y,z+h-6+k*2:z+h-4+k*2]=c
    A[x,y,z+h-6:z+h]=c1
    for k,c in enumerate((c3,c2,c1)): A[x:x+5,y,z+h-6+k*2]=c
def house(w,d,st,wall,rc,style='gable',first=None,trim=WHITE,shop=True,sh=8,lit=.45):
    m=2; A=arr(w+2*m,d+2*m,st*sh+w+d+40); x,y=grid(w+2*m,d+2*m); M=(abs(x)<w/2)&(abs(y)<d/2); h=st*sh; fill(A,M,0,h,CORE); e=M&~shrink(M); fill(A,e,0,h,wall); c=(w+2*m)//2
    if first: fill(A,e,0,sh,first)
    for s in range(1 if shop else 0,st): windows(A,M,s*sh+3,lit=lit)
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
        A[m+1:m+w-1,m,1:5]=LIT; A[m+1:m+w-1:4,m,0:6]=trim; A[c-1:c+1,m,0:5]=TIMB; a=ch([RED,GREEN,BLUE,ORANGE,TEAL])
        for i in range(m,m+w): A[i,0:m+1,6]=a if i%2 else WHITE
    if style in('gable','fach'): t=roof(A,M,h,rc,2 if style=='fach' else 1,1,gable='y' if w<=d+4 else 'x',wall=wall)
    elif style=='hip': fill(A,grow8(M),h,h+1,trim); t=roof(A,M,h+1,rc,1)
    elif style=='mansard':
        fill(A,grow8(M),h,h+1,trim); t=h+1+4*2
        for k in range(4): fill(A,shrink(M,k//2),h+1+k*2,h+3+k*2,rc)
        windows(A,M,h+3,every=4,h=3,lit=lit); t=roof(A,shrink(M,2),t,rc,1,0,3)
    elif style=='step': # stepped gable to the street
        t=roof(A,M,h,rc,2,0,gable='y')
        for k in range(w//2): A[m+k:m+w-k,m:m+2,h+k*2:h+k*2+4]=wall; A[m+k,m:m+2,h+k*2+3]=trim; A[m+w-1-k,m:m+2,h+k*2+3]=trim
        A[c-1:c+1,m,h+2:h+5]=LIT; t+=4
    else: # flat with a parapet
        fill(A,e,h,h+2,trim); fill(A,shrink(M),h,h+1,rc); t=h+2
    if style in('fach','hip','gable','step') and st>1: k=m+w//4; A[k:k+2,m+d//2:m+d//2+2,h:t+2]=BRICK
    return A[:,:,:t+4]
# ---- the ground, and putting things on it
L=np.full((NX,NY),G); K=pick(noise(9,1)*.6+noise(3,2)*.4,GRASS); occ=np.zeros((NX,NY),bool); high=np.zeros((NX,NY),bool); PATH=np.zeros((NX,NY),bool); SKIPPED=[]
def put(A,cx,cy,rot=0,z=None,mark=1,must=True,name=''):
    A=np.rot90(A,rot,(0,1)); f=A.any(2); xs,ys=np.nonzero(f.any(1))[0],np.nonzero(f.any(0))[0]
    x0,y0=int(cx)-A.shape[0]//2,int(cy)-A.shape[1]//2; s=(slice(x0,x0+A.shape[0]),slice(y0,y0+A.shape[1]))
    if x0<0 or y0<0 or x0+A.shape[0]>NX or y0+A.shape[1]>NY: SKIPPED.append((name,cx,cy,'edge')); return None
    if (occ[s]&f).any() and not must: SKIPPED.append((name,cx,cy)); return None
    b=f&(A[:,:,:6].any(2)); zz=int(L[s][b].max()) if z is None else int(z); t=int(np.nonzero(A.any((0,1)))[0].max())+1; assert zz+t<=NZ,(name,zz+t)
    v=V[s]; m=A[:,:,:t]>0; v[:,:,zz:zz+t][m]=A[:,:,:t][m]
    if z is None: # no gaps on a slope
        for i,j in zip(*np.nonzero(A[:,:,0]>0)):
            if L[s][i,j]<zz: v[i,j,L[s][i,j]:zz]=STONE2
    g=np.pad(f,mark) if mark else f; g=grow8(g,mark) if mark else g; q=occ[max(0,x0-mark):x0+A.shape[0]+mark,max(0,y0-mark):y0+A.shape[1]+mark]; q|=g[mark-min(mark,x0):,mark-min(mark,y0):][:q.shape[0],:q.shape[1]]
    return zz
def isfree(i,j,r=0,tree=False):
    s=(slice(max(0,i-r),i+r+1),slice(max(0,j-r),j+r+1)); return not occ[s].any() and not(tree and high[s].any())
def person(i,j,z):
    c=ch(SHIRT); V[i,j,z:z+2]=ch([NAVY,BLACK,WOOD2,STONE2]); V[i,j,z+2]=c; V[i,j,z+3]=ch(SKIN); V[i,j,z+4]=ch(HAIR+[c]); occ[i,j]=True
def ball(i,j,z,h,rs,c,leg=TRUNK):
    V[i,j,z:z+h+1]=leg; n=4; gi,gj=np.ogrid[-n:n+1,-n:n+1]; q=np.hypot(gi,gj)
    for k,r in enumerate(rs): s=V[i-n:i+n+1,j-n:j+n+1,z+h+k]; m=(q<r)&(s==0); s[m]=c
    occ[i-1:i+2,j-1:j+2]=True
def tree(i,j,z,c=None):
    c=c or ch(LEAF); r=ch([2.3,2.7,3.3]); ball(i,j,z,int(rng.integers(4,7)),(r-.9,r,r,r,r-.6,r-1.2),c)
def fir(i,j,z):
    r=ch([2.3,2.9,3.3]); c=ch(FIR); rs=[]
    while r>.5: rs+=[r,r,r-.8]; r-=.7
    ball(i,j,z,2,rs+[.6],c)
def cypress(i,j,z): ball(i,j,z,1,[1.1,1.5,1.5,1.5,1.5,1.5,1.5,1.2,1.2,1.2,1.1,.6,.6],CYP)
def palm(i,j,z):
    h=int(rng.integers(10,16)); V[i,j,z:z+h]=WOOD3; t=z+h; r=int(rng.integers(3,5)); a=slice(i-r,i+r+1),slice(j-r,j+r+1)
    if (V[a][:,:,t-2:t+3]>0).any() and V[a][:,:,t:t+3].any(): return
    V[i-2:i+3,j,t]=PALM; V[i,j-2:j+3,t]=PALM; V[i-1:i+2,j-1:j+2,t]=PALM; V[i-r:i+r+1,j,t-1]=np.where(abs(np.arange(-r,r+1))>1,PALM,V[i-r:i+r+1,j,t-1]); V[i,j-r:j+r+1,t-1]=np.where(abs(np.arange(-r,r+1))>1,PALM,V[i,j-r:j+r+1,t-1]); V[i-1:i+2,j,t+1]=PALM; V[i,j-1:j+2,t+1]=PALM
    for p,q in((r,0),(-r,0),(0,r),(0,-r)): V[i+p,j+q,t-2]=PALM
    occ[i-1:i+2,j-1:j+2]=True
def lamp(i,j,z,c=BLACK): V[i,j,z:z+8]=c; V[i,j,z+8:z+10]=LAMP; V[i,j,z+10]=c; occ[i,j]=True
def pine(i,j,z,h=None): # umbrella pine: a bare trunk and a flat, wide crown
    h=h or int(rng.integers(11,19)); c=ch(PINE); r=ch([3.2,3.8,4.3]); ball(i,j,z,h,(r-1.6,r,r,r-.5,r-1.3,r-2.4),c); V[i,j+1,z+h-2:z+h]=TRUNK2; V[i,j,z:z+h]=TRUNK2
def olive(i,j,z): ball(i,j,z,int(rng.integers(3,5)),(1.4,2.4,2.7,2.4,1.4),ch(OLIV),TRUNK2)
def bush(i,j,z): c=ch(PINE+LEAF); V[i-1:i+2,j,z:z+2]=c; V[i,j-1:j+2,z:z+2]=c; V[i,j,z+2]=c; occ[i-1:i+2,j-1:j+2]=True
def boulder(i,j,z,r,c=None): # flat at the bottom, uneven on top
    n=int(r)+2; gi,gj=np.ogrid[-n:n+1,-n:n+1]; q=np.hypot(gi*rng.uniform(.85,1.2),gj*rng.uniform(.85,1.2)); s=V[i-n:i+n+1,j-n:j+n+1]; h=int(r*1.7)+1
    for k in range(h): m=(q<r*math.sqrt(1-(k/h)**2)+.2)&(s[:,:,z+k]==0); s[:,:,z+k][m]=c or ch(LIME)
    occ[i-n+1:i+n,j-n+1:j+n]=True
# ---- tracks. A way is a smooth curve through keys; it knows where up is, also upside down.
class Way:
    """keys: (x,y,z) in cells; a 4th value is a roll in degrees (r) or a vector that points up (for loops and steep climbs)"""
    def __init__(s,keys,top=None,bank=1.,ds=.25,closed=False):
        if closed: keys=list(keys[-3:])+list(keys)+list(keys[:3])
        P=np.array([k[:3] for k in keys],float); d=np.r_[0,np.cumsum(np.linalg.norm(np.diff(P,axis=0),axis=1)**.75)]; n=len(P); h=np.diff(d)
        A=np.eye(n); B=np.zeros((n,3)) # natural cubic spline, second derivatives M
        for i in range(1,n-1): A[i,i-1:i+2]=h[i-1]/6,(h[i-1]+h[i])/3,h[i]/6; B[i]=(P[i+1]-P[i])/h[i]-(P[i]-P[i-1])/h[i-1]
        M=np.linalg.solve(A,B)
        def at(u):
            i=np.clip(np.searchsorted(d,u,'right')-1,0,n-2); a=((d[i+1]-u)/h[i])[:,None]; b=1-a; H=h[i][:,None]**2/6; return a*P[i]+b*P[i+1]+((a**3-a)*M[i]+(b**3-b)*M[i+1])*H
        lo,hi=(d[3],d[-3]) if closed else (0,d[-1]); u=np.linspace(lo,hi,int(np.linalg.norm(np.diff(P,axis=0),axis=1).sum()*12)); q=at(u); L_=np.r_[0,np.cumsum(np.linalg.norm(np.diff(q,axis=0),axis=1))]
        t=np.arange(0,L_[-1],ds); u=np.interp(t,L_,u); q=at(u); T=np.gradient(q,axis=0); T/=np.linalg.norm(T,axis=1)[:,None]; k=np.gradient(T,ds,axis=0)
        w=int(5/ds); ker=np.hanning(2*w+3)[1:-1]; ker/=ker.sum(); sm=lambda a:np.stack([np.convolve(np.pad(a[:,c],w,mode='edge'),ker,'valid') for c in range(a.shape[1])],1)
        e=(top or P[:,2].max())+4-q[:,2]; side=sm(np.c_[k[:,:2]*(bank*2.2*e)[:,None],np.zeros(len(q))]); m=np.linalg.norm(side,axis=1); side*=(np.minimum(m,1.9)/(m+1e-9))[:,None] # leans into the curves, the more the faster
        kind=[0 if len(k_)<4 else 2 if np.ndim(k_[3]) else 1 for k_ in keys]; roll=np.array([k_[3] if c==1 else 0. for k_,c in zip(keys,kind)]); free=np.array([0. if c==1 else 1. for c in kind])
        i=np.clip(np.searchsorted(d,u,'right')-1,0,n-2); f=(u-d[i])/h[i]; g=f*f*(3-2*f); z=np.array([0,0,1.])
        rr=np.radians(roll); off=0.
        for a in range(n): # after a full turn the next keys count on from there, so that nothing turns back
            if kind[a]==1: rr[a]+=off
            else: off=rr[a]=round((rr[a-1] if a else 0)/2/math.pi)*2*math.pi
        ro=np.interp(u,d,rr); wt=np.interp(u,d,free); U=np.zeros_like(q)
        def turned(v,t_,a): v=v-t_*(v@t_); v/=np.linalg.norm(v)+1e-9; return v*math.cos(a)+np.cross(t_,v)*math.sin(a)
        for j in range(len(q)):
            a,b=i[j],i[j]+1; base=lambda c:turned(z+side[j]*wt[j],T[j],ro[j]) if kind[c]!=2 else np.asarray(keys[c][3],float)
            v=base(a)*(1-g[j])+base(b)*g[j]; v-=T[j]*(v@T[j]); U[j]=v/(np.linalg.norm(v)+1e-9)
        U=sm(U); U-=T*(U*T).sum(1)[:,None]; U/=np.linalg.norm(U,axis=1)[:,None]; s.q,s.T,s.U,s.R,s.s,s.ds=q,T,U,np.cross(T,U),t,ds; s.top=(top or P[:,2].max())
    def at(s,i,r,u): return s.q[i]+s.R[i]*r+s.U[i]*u
def loopkeys(cx,cz,r,y0,y1,n=8,sx=1): # a loop along x, from the lowest point to the lowest point
    out=[]
    for k in range(n+1):
        a=2*math.pi*k/n; x=cx+sx*r*.92*math.sin(a)+sx*(k/n-.5)*8; out.append((x,y0+(y1-y0)*k/n,cz-r*math.cos(a),(-sx*math.sin(a),0,math.cos(a))))
    return out
low=np.full((NX,NY),999) # lowest track above a cell, in layers
def track(way,c,truss=True,gauge=2.4,deep=4.4,every=30,post=None,thick=True,bed=None,lights=None,posts=True):
    """c: rail, tie, spine, lattice. The truss is a box girder of three sides: two rails above, one thick tube below, with diagonals between them."""
    rail,tie,spine,lat=c; pts=[]; q=way.q; n=len(q)
    def dots(P,col):
        a=np.floor(P*[1,1,2]).astype(int); a=a[(a>=0).all(1)&(a<[NX,NY,NZ]).all(1)]; v=a[a[:,2]>=G]; V[v[:,0],v[:,1],v[:,2]]=col; pts.append(v)
    line=lambda i,a,b,k=14:np.array([way.q[i]+way.R[i]*(a[0]+(b[0]-a[0])*t)+way.U[i]*(a[1]+(b[1]-a[1])*t) for t in np.linspace(0,1,k)])
    if truss:
        P=6.; ph=(way.s%P)/P; zig=np.abs(2*ph-1) # 1 at the spine, 0 at the rails
        for g in(-1,1):
            for f in(-.5,-.1,.3): dots(way.q+way.R*(g*gauge*(1-zig)+g*.4*zig)[:,None]+way.U*(-.45-(deep-.45)*zig+f)[:,None],lat)
        for i in range(int(P/2/way.ds),n,int(P/way.ds)): [dots(line(min(i+k,n-1),(-gauge-.4,b),(gauge+.4,b),20),tie) for k in(0,2) for b in(-.5,-.95)]
        for a in(-.75,-.25,.25,.75):
            for b in(-.6,-.2,.2,.6): dots(way.q+way.R*a+way.U*(b-deep),spine)
        if lights: k=np.arange(0,n,int(8/way.ds)); k=np.r_[k,np.minimum(k+3,n-1)]; [dots((way.q+way.R*a+way.U*(-deep-b))[k],lights) for a in(-.6,0,.6) for b in(0,.5)]
    else:
        for a in(-.5,0,.5):
            for b in(-.4,0,.4): dots(way.q+way.R*a+way.U*(b-1.7),spine)
        for i in range(0,n,int(3/way.ds)): dots(line(i,(-gauge,-.6),(gauge,-.6)),tie); dots(line(min(i+1,n-1),(-gauge,-1),(gauge,-1)),tie)
    for g in(-gauge,gauge):
        for a in(-.3,.3):
            for b in(-.5,-.1,.2): dots(way.q+way.R*(g+a)+way.U*b,rail)
    a=np.concatenate(pts); mine=np.full((NX,NY),999); np.minimum.at(mine,(a[:,0],a[:,1]),a[:,2]); np.minimum.at(low,(a[:,0],a[:,1]),a[:,2]); way.posts=[]
    f=grow8(mine<999,3); high[f]=True; TRK[grow8(mine<L+9,1)]=True
    if posts: way.todo=(post or spine,every,deep if truss else 1.7,mine,thick,lat,lights)
def clear(way,r=3.4,h=5.6): # room for the train and its people, as a mask of cells and layers
    A=[]
    for a in np.arange(-r,r+.1,.6):
        for b in np.arange(1,h,.45): A.append(way.q[::2]+way.R[::2]*a+way.U[::2]*b)
    a=np.floor(np.concatenate(A)*[1,1,2]).astype(int); a=a[(a>=0).all(1)&(a<[NX,NY,NZ]).all(1)]; ROOM[a[:,0],a[:,1],a[:,2]]=True
ROOM=np.zeros((NX,NY,NZ),bool); NOPOST=[]
def columns(way): # when all tracks are there. Upright track stands on a column, inverted track hangs from an arm beside it.
    post,every,deep,mine,thick,lat,lights=way.todo; last=-1e9; off=[(0,0)]; q=way.q
    for i in range(len(q)):
        if way.s[i]-last<every: continue
        sp=way.at(i,0,-deep); uz=way.U[i,2]; done=False
        if abs(way.T[i,2])>.9 and way.s[i]-last<every*1.4: continue
        dirs=[None] if uz>.55 else []
        o=-way.U[i,:2]; o=o/(np.linalg.norm(o)+1e-9) if np.linalg.norm(o)>.3 else way.R[i,:2]/(np.linalg.norm(way.R[i,:2])+1e-9)
        for L_ in(5,7,9,12): dirs+=[(o*L_),(-o*L_)] if uz<=.55 else []
        for d in dirs:
            x,y=(sp[:2]+d) if d is not None else sp[:2]; u,v=int(x),int(y); zt=int(sp[2]*2)+(0 if d is None else 1)
            if not(3<u<NX-4 and 3<v<NY-4) or NOPOST_[u-1:u+2,v-1:v+2].any(): continue
            g=int(L[u,v]); r=1 if thick and zt-g>22 else 0; s=(slice(u-r,u+r+1),slice(v-r,v+r+1))
            if d is None: zt=min(zt,int(mine[s].min())) if mine[s].min()<900 else zt
            if zt-g<2: last=way.s[i]; done=True; break
            if (V[s][:,:,g:zt-1]>0).any() or ROOM[s][:,:,g:zt].any() or occ[s].any(): continue # occ of tracks comes later, see settle()
            if d is not None:
                arm=np.array([[x,y,zt]]*1)+np.linspace(0,1,40)[:,None]*np.array([[sp[0]-x,sp[1]-y,sp[2]*2-zt]]); ar=np.floor(arm).astype(int)
                if ROOM[ar[:,0],ar[:,1],ar[:,2]].any(): continue
                for k in(-1,0): 
                    for w in(0,1): b=V[ar[:,0]+w,ar[:,1],ar[:,2]+k]; V[ar[:,0]+w,ar[:,1],ar[:,2]+k]=np.where(b==0,post,b)
            c=V[u-r:u+r+1,v-r:v+r+1,g:zt+1]; m=np.ones(c.shape[:2],bool)
            if r: m[0,0]=m[0,2]=m[2,0]=m[2,2]=False
            c[m]=np.where(c[m]==0,post,c[m]); b=V[u-2:u+3,v-2:v+3,g:g+2]; b[b==0]=STONE2; occ[u-3:u+4,v-3:v+4]=True
            way.posts.append((u,v,zt)); last=way.s[i]; done=True; break
        if not done and way.s[i]-last>every*1.0 and way.s[i]%every<way.ds: NOPOST.append((round(q[i,0]),round(q[i,1]),round(q[i,2]),round(uz,1)))
TRK=np.zeros((NX,NY),bool)
NOPOST_=np.zeros((NX,NY),bool) # where no column may stand: water ways, roads, rails
