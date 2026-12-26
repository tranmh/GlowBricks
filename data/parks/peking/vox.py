# Old Beijing in the Qing time, condensed along its axis. x: right (east), y: back (north), z: up in layers of 0.4 cells.
# The heights were first drawn in half cells and are still written like that: U turns such a height into layers (in the small arrays of halls and trees, which begin at 0),
# Z a height in the town (ground G=3 -> layer 4, water W=1 -> layer 1). Levels are turned, never thicknesses, so that what touched still touches. What is given in layers says so.
# Trees, people and houses are strewn with rng: a draw more or less changes the whole plan, so drawn() prints its state at some places.
import numpy as np, json, math
from functools import lru_cache
NX,NY,NZ=600,880,160; V=np.zeros((NX,NY,NZ),np.uint8); PAL=[None]; rng=np.random.default_rng(1420)
U=lambda h:int(math.floor(h*1.25+.5)); UA=lambda h:np.floor(np.asarray(h)*1.25+.5).astype(int)
Z=lambda h:4+U(h-3) if h>=3 else max(0,U(h)); ZA=lambda h:np.where(h>=3,4+UA(h-3),UA(h))
def drawn(what): print('rng',what,rng.bit_generator.state['state']['state']%10**9)
def C(c,light=None,glow=0,fx=None): # LDraw code, or several that take turns from layer to layer; colour of the light, how bright, effect
    k=dict(color=c)
    if glow:k['glow']=glow; k['glowColor']=light
    if fx:k['effect']=fx
    if k not in PAL:PAL.append(k)
    return PAL.index(k)
Y,X=np.meshgrid(np.arange(NY)+.5,np.arange(NX)+.5); u8=lambda p:np.asarray(p,np.uint8)
def noise(s,seed):
    r=np.random.default_rng(seed).random((int(NX/s)+3,int(NY/s)+3)); a,b=X/s,Y/s; i,j=a.astype(int),b.astype(int); f,g=a-i,b-j; f=f*f*(3-2*f); g=g*g*(3-2*g)
    return (r[i,j]*(1-f)+r[i+1,j]*f)*(1-g)+(r[i,j+1]*(1-f)+r[i+1,j+1]*f)*g
blade=np.random.default_rng(8).random((NX//8+2,NY))[(X.astype(int)+Y.astype(int)*3%8)//8,Y.astype(int)]
def mix(i,p): # a tone may be a mixture (tuple) of colours: blades, 1 wide and 8 long
    o=np.zeros(i.shape,np.uint8)
    for j,t in enumerate(p): m=i==j; o[m]=u8(t)[(blade[m]*len(t)).astype(int)] if isinstance(t,tuple) else t
    return o
pick=lambda n,p:mix(np.clip((n*len(p)).astype(int),0,len(p)-1),p) if any(isinstance(t,tuple) for t in p) else u8(p)[np.clip((n*len(p)).astype(int),0,len(p)-1)]
def grow(m,n=1):
    for _ in range(n): p=np.pad(m,1); m=m|p[2:,1:-1]|p[:-2,1:-1]|p[1:-1,2:]|p[1:-1,:-2]
    return m
ch=lambda l:l[int(rng.integers(len(l)))]
def bx(x0,x1,y0,y1,z0,z1,c): V[max(0,int(x0)):max(0,int(x1)),max(0,int(y0)):max(0,int(y1)),Z(z0):Z(z1)]=c
def top1(x0,x1,y0,y1,z,c): V[int(x0):int(x1),int(y0):int(y1),Z(z)-1]=c # only the layer below the level z
n4,n10,n24=noise(4,3),noise(10,1),noise(24,2)
cell=lambda s,seed,o=0:np.random.default_rng(seed).random((NX//s+3,NY//s+3))[(X.astype(int)+o)//s,(Y.astype(int)+o)//s]
# ---- colours
g1,vlg,tan,wh,lbg=C(10),C(503),C(19),C(15),C(151)
GRASS=[g1,(g1,g1,g1,C(74)),(g1,g1,g1,C(330))]; EARTH=C(28); LANE=[vlg,(vlg,vlg,vlg,lbg),vlg]; PAVE=[vlg,vlg,lbg]; COURT=[vlg,lbg]
MARBLE=wh; MARB2=lbg; WATER=[C(3),C(3),(C(3),C(3),C(3),C(321))]; SHORE=vlg; LILY=g1; LOTUS=C(295,'#f49ac1',.2)
BRICK=[C(71),C(7),C(71)]; REDW=C([4,216]); RED=C(4); REDD=C(320)
GOLDT=[C(191),C(180)]; GOLDR=C(14); GOLDE=C(509); GREENT=[C(2),C(2)]; BLUET=[C(1),C(110)]; BLUER=C(213)
GREYT=[[C(72),C(8)],[C(72),C(72)],[C(8),C(72)]]; GREYR=C(8); GOLD=C(14,'#f6c33b',.25)
BEAMB=C(1); BEAMG=C(2); RAFT=C(288); LAMP=C(18,'#ffd27a',.9); LATT=C(216); WOOD=C(70); WOOD2=C(422); DARK=C(308); LANT=C(123,'#ff3b24',.9)
WHITEW=wh; BRONZE=C(330); BLACK=C(0); FIRE=C(462,'#ff9a3a',1,'flicker')
SKIN=C(371); HAIR=C(308); HAT=tan; ROBE=[C(c) for c in(1,4,2,218,15,8,25)]
LEAF=[[g1,g1],[C(2),g1],[g1,C(74)]]; CYP=[C(288),C(2)]; TRUNK=C(370); PINK=[C(13),C(77)]; GINK=[C(14),C(18)]
AX=300; G=3; W=1 # axis, ground, water (half cells)
def person(A,i,j,z,c=None,hat=None): # 5 layers = 2 cells, z in layers
    A[i,j,z:z+3]=c or ch(ROBE); A[i,j,z+3]=SKIN; A[i,j,z+4]=hat or (HAT if rng.random()<.3 else HAIR)
# ==== parts made in small arrays, the front to the south
class Style:
    def __init__(s,tiles,ridge,eave,col,wall,beam,lat): s.t,s.r,s.e,s.c,s.w,s.b,s.l=tiles,ridge,eave,col,wall,beam,lat
IMP=Style(GOLDT,GOLDR,GOLDE,RED,REDW,True,LATT); GRN=Style(GREENT,GOLDT[0],GREENT[1],RED,REDW,True,LATT); BLU=Style(BLUET,BLUER,BLUET[1],RED,REDW,True,LATT); GG=Style(GREYT[0],GREENT[0],GREYR,RED,REDW,True,LATT); GB=Style(GREYT[0],GREENT[0],GREYR,RED,BRICK[0],True,LATT)
HOUSE=[Style(t,GREYR,GREYR,REDD,b,False,WOOD2) for t,b in zip(GREYT,BRICK)]; SHOP=[Style(t,GREYR,GREYR,c,b,True,WOOD) for t,b,c in zip(GREYT,BRICK,[RED,GREENT[0],REDD])]
def grid(n,d): return np.meshgrid(np.arange(n)+.5-n/2,np.arange(d)+.5-d/2,indexing='ij')
def shell(A,T,z,col,M,down=None,cap=None): # z and T in layers. A thin skin over the heights T, two layers thick, closed at every step
    p=np.pad(np.where(M,T,0),1); lo=np.minimum(np.minimum(p[2:,1:-1],p[:-2,1:-1]),np.minimum(p[1:-1,2:],p[1:-1,:-2])); lo=np.clip(np.minimum(lo,T)-2,0,None); lo[lo<3]=0 # closed down to the rafters, which hold on to it
    if cap is not None: lo=np.where(cap>0,np.clip(lo-1,0,None),lo)
    for k in range(int(T[M].max())):
        m=M&(k<T)&(k>=lo); c=col if cap is None else np.where((cap>0)&(k==T-1)&(k>0),cap,col)
        if down is not None: c=np.where((k<T-1)&(down>0),down,c)
        A[:,:,z+k][m]=c[m]
def roof(A,w,d,z,over,kind,rise,S,skirt=0): # w and d of the walls, z and rise in half cells. Returns the height in layers
    z=U(z); n,m=A.shape[:2]; x,y=grid(n,m); a,b=w/2+over,d/2+over; ex=a-np.abs(x) if kind!='gable' else w/2+1-np.abs(x); ey=b-np.abs(y); M=(ex>0)&(ey>0); xi,yi=np.floor(x+n/2).astype(int),np.floor(y+m/2).astype(int)
    down=None
    if kind=='gable': t=ey.copy(); slope_y=np.ones_like(M); hip=np.zeros_like(M)
    elif kind=='xie' and not skirt:
        s=over+max(1.5,.22*d); t=np.where(ex>s,ey,np.minimum(ex,ey)); slope_y=(ey<=ex)|(ex>s); hip=(np.abs(ex-ey)<.6)&(ex<=s)|(np.abs(ex-s-.5)<.51)&(ey>s); down=np.where((ex>s)&(ex<=s+1)&(ey>s),S.w,0).astype(np.uint8)
    else: t=np.minimum(ex,ey); slope_y=ey<=ex; hip=np.abs(ex-ey)<.6
    hh=min(a,b)
    if skirt: M&=t<skirt; h=.45*t+.55*t*t/skirt
    else: u=t/hh; h=rise*(.45*u+.55*u*u)
    T=UA(h+1)
    if kind!='gable': T+=np.round(3.25*np.clip(1-(ex+ey-1)/(2.2*over+1),0,1)**1.3).astype(int)
    else: down=np.where(ex<1,S.w,0).astype(np.uint8)
    c=u8(S.t)[np.where(slope_y,xi,yi)%len(S.t)]; cap=np.zeros_like(c)
    big=min(w,d)>=9 or kind=='pyr'
    if big: T[hip&M&(t>=1)]+=1; cap[hip]=S.r
    if not skirt and kind!='pyr':
        rid=(ey>b-1.01)&(ex>(0 if kind=='gable' else (s if kind=='xie' else b-1))); T[rid&M]+=1 if d<14 else 3; cap[rid]=S.r
        if big and kind!='gable':
            e0=(s if kind=='xie' else b-1); end=rid&(ex<e0+2.01); T[end]+=2 if d>=14 else 1
    shell(A,T,z,c,M,down,cap)
    if kind=='pyr': cx,cy=n//2,m//2; q=int(T.max()); A[cx-(1-n%2):cx+1,cy-(1-m%2):cy+1,z+q-1:z+q+5]=GOLD
    return int(T[M].max())
def eave(A,w,d,z,over,S,thick=1): # brackets and rafters below the roof, from z to z+2 (half cells). Without a roof on them the rafters need two layers
    z0,z=U(z),U(z+2)-thick
    n,m=A.shape[:2]; x,y=grid(n,m); q=(np.floor(x+n/2)+np.floor(y+m/2)).astype(int)
    u=max(1,over-2); a=(np.abs(x)<w/2+u)&(np.abs(y)<d/2+u); r=a&~((np.abs(x)<w/2-1)&(np.abs(y)<d/2-1)); A[a,z0:z]=WOOD2; A[r,z0:z]=(np.where(q%3==0,GOLDR,np.where(q%3==1,BEAMB,BEAMG)) if S.b else np.full(q.shape,WOOD2))[r][:,None]
    a=(np.abs(x)<w/2+over)&(np.abs(y)<d/2+over); A[a,z:z+thick]=RAFT if S.b else S.e
def body(A,w,d,z,h,S,ins=0,door=True,windows=True,closed=False): # z and h in half cells
    nb=4 if h>9 else 3 if h>7 else 2; nw=4 if h>7 else 2; z,h=U(z),U(z+h)-U(z) # from here on in layers
    n,m=A.shape[:2]; ox,oy=(n-w)//2,(m-d)//2; lit=LAMP
    def ring(i0,i1,j0,j1,z0,z1,c): A[i0:i1,j0,z0:z1]=c; A[i0:i1,j1-1,z0:z1]=c; A[i0,j0:j1,z0:z1]=c; A[i1-1,j0:j1,z0:z1]=c
    ring(ox+ins,ox+w-ins,oy+ins,oy+d-ins,z,z+h,S.w)
    if windows:
        for j in(oy+ins,oy+d-1-ins):
            if j!=oy+ins and not S.b: continue
            for i in range(ox+ins+1,ox+w-ins-1):
                if (i-ox)%4==0: continue
                for k in range(z+2,z+h-nw): A[i,j,k]=lit if (i-ox+k)%2==0 else S.l
                A[i,j,z:z+2]=S.l
    if door:
        c=n//2; A[c-1:c+2,oy+ins,z:z+max(5,h-5)]=0 if d>8 else WOOD
    for i in list(range(0,w,4))+[w-1]: A[ox+i,oy,(z+h-5 if door and i==w//2 and d>8 else z):z+h]=S.c; A[ox+i,oy+d-1,z:z+h]=S.c if S.b else S.w
    if ins or S.b:
        for j in list(range(0,d,4))+[d-1]: A[ox,oy+j,z:z+h]=S.c; A[ox+w-1,oy+j,z:z+h]=S.c
    if S.b:
        for q in range(nb):
            for i in range(w): A[ox+i,oy,z+h-1-q]=A[ox+i,oy+d-1,z+h-1-q]=GOLDR if q==1 and i%4==2 else (BEAMB if (i//4+q//2)%2 else BEAMG)
            for j in range(d): A[ox,oy+j,z+h-1-q]=A[ox+w-1,oy+j,z+h-1-q]=GOLDR if q==1 and j%4==2 else (BEAMB if (j//4+q//2)%2 else BEAMG)
    if d>=15:
        for i in range(8,w-4,8):
            for j in(oy+d//3,oy+d-1-d//3): A[ox+i,j,z:z+h]=S.c
def hall(w,d,h,kind='xie',S=IMP,eaves=1,over=3,plat=2,rise=None,ins=None,rail=False,door=True,step=3,up=4,windows=True):
    m=over+2; ins=(2 if d>=13 else 0) if ins is None else ins; A=np.zeros((w+2*m,d+2*m,NZ),np.uint8); n,q=A.shape[:2]; x,y=grid(n,q); z=0
    if plat:
        a=(np.abs(x)<w/2+over-(1 if over>1 else 0))&(np.abs(y)<d/2+over-(1 if over>1 else 0)); A[a,0:U(plat)]=MARBLE if S.b else BRICK[2]; A[a,U(plat)-1]=MARB2 if S.b else BRICK[2]; z=plat
        if plat>1: c=n//2; s=int((q-d)/2-over+(1 if over>1 else 0)); A[c-2:c+3,max(0,s-1):s+1,0:U(plat-1)]=MARB2
    body(A,w,d,z,h,S,ins,door,windows); z+=h; ww,dd=w,d
    for _ in range(eaves-1):
        eave(A,ww,dd,z,over,S); sk=over+step; k=roof(A,ww,dd,z+2,over,'hip',0,S,sk); ww-=2*step; dd-=2*step; body(A,ww,dd,z+2,sk+up,S,0,False,True); z+=2+sk+up
    eave(A,ww,dd,z,over,S); r=rise or max(4,round(1.45*(min(ww,dd)/2+over))); k=roof(A,ww,dd,z+2,over,kind,r,S); return A[:,:,:U(z+2)+k+7]
hallc=lru_cache(None)(hall)
occ=np.zeros((NX,NY),bool)
def put(A,cx,cy,z,rot=0,mark=1): # z in half cells
    z=Z(z); A=np.rot90(A,rot,(0,1)); x0,y0=int(cx)-A.shape[0]//2,int(cy)-A.shape[1]//2; v=V[x0:x0+A.shape[0],y0:y0+A.shape[1],z:z+A.shape[2]]; a=A[:,:,:v.shape[2]]; v[a>0]=a[a>0]
    if mark: occ[x0-mark+1:x0+A.shape[0]+mark-1,y0-mark+1:y0+A.shape[1]+mark-1]|=True
    return x0,y0
# ==== ground
L=np.full((NX,NY),G); K=pick(cell(4,5)*.6+cell(8,6)*.4,LANE)
def area(x0,x1,y0,y1,c,s=4): m=(X>x0)&(X<x1)&(Y>y0)&(Y<y1); K[m]=(mix(((X//s+Y//s)%len(c)).astype(int),c) if s else pick(cell(2,8),c))[m]
def water(m): L[m]=W; K[m]=pick(n10*.6+n4*.4,WATER)[m]; occ[m]=True; e=grow(m,1)&~m; K[e]=SHORE; occ[e]=True
grass=lambda m:K.__setitem__(m,pick(n10*.5+cell(3,9)*.5,GRASS)[m])
box=lambda x0,x1,y0,y1:(X>x0)&(X<x1)&(Y>y0)&(Y<y1)
WX0,WX1,WY0,WY1,SY=20,580,20,860,254 # city walls; SY: the wall between the outer and the inner city
grass(~box(WX0,WX1,WY0,WY1)); water(~box(14,586,14,866)&box(5,595,5,875)); water(box(28,572,212,222))
FX,FY0,FY1=112,400,692 # the Forbidden City: half its width, south and north wall
mo=box(AX-FX-16,AX+FX+17,FY0-14,FY1+16)&~box(AX-FX-5,AX+FX+6,FY0-3,FY1+5)&~((np.abs(X-AX-.5)<50)&(Y<FY0+5)); water(mo)
# lakes in the west with the Jade Island
wob=6*(n24-.5)+3*(n10-.5); lk=(np.abs((X-124+wob*1.2)/37)**3+np.abs((Y-655+wob)/92)**3<1)|(np.abs((X-122+wob*1.2)/31)**3+np.abs((Y-448+wob)/76)**3<1)
isl=((X-124)/25)**2+((Y-612)/27)**2; isl2=((X-124)/12)**2+((Y-402)/11)**2; lk&=~((isl<1)|(isl2<1)); water(lk); lakezone=box(80,172,352,768); grass(lakezone&~lk)
hill=np.clip(1-isl,0,1); fine=np.where(isl<1,24*hill**.8,-1); L=np.where(isl<1,G+np.round(24*hill**.8).astype(int),L); occ|=isl<1.15
# Coal Hill behind the palace, made from the earth of its moat
jy=744; park=box(AX-74,AX+75,714,776); grass(park); hh=np.zeros_like(X)
for dx,a,s in((0,46,17),(-26,32,13),(26,32,13),(-49,20,12),(49,20,12)): hh=np.maximum(hh,a*np.exp(-(((X-AX-.5-dx)/s)**2+((Y-jy)/15)**2)*.9))
hh=np.where(park,np.clip(hh-2,0,None),0); 
for dx,a,r in((0,42,9),(-26,29,6),(26,29,6),(-49,17,6),(49,17,6)): hh=np.where((np.abs(X-AX-.5-dx)<r)&(np.abs(Y-jy-.5)<r),a,hh)
fine=np.where(park,hh,fine); L=np.where(park,G+np.round(hh).astype(int),L); occ|=grow(park,1)
# squares and streets
area(AX-8,AX+9,28,250,PAVE,2); area(AX-4,AX+5,28,250,[MARB2,MARBLE],3); area(28,572,306,320,PAVE,3); area(AX-46,AX+47,262,330,PAVE,4); area(AX-5,AX+6,262,400,[MARB2,MARBLE],3); area(AX-46,AX+47,330,400,COURT,4); area(AX-5,AX+6,330,400,[MARB2,MARBLE],3)
inF=box(AX-FX,AX+FX+1,FY0,FY1); area(AX-FX,AX+FX+1,FY0,FY1,COURT,4); area(AX-58,AX+59,414,590,[COURT[0],PAVE[2]],3); area(AX-4,AX+5,414,600,[MARB2,MARBLE],3)
area(AX-5,AX+6,778,858,[PAVE[2],PAVE[0]],3); EAV=520; area(EAV-5,EAV+6,266,858,PAVE,3); area(28,572,779,787,PAVE,3); area(458,572,560,567,PAVE,3)
street=np.zeros((NX,NY),bool)
for m in(box(AX-9,AX+10,28,250),box(28,572,305,321),box(AX-47,AX+48,262,400),box(AX-9,AX+10,778,858),box(EAV-6,EAV+7,266,858),box(28,572,778,788),box(456,572,559,568),inF): street|=m
occ|=street
HP=(470,132); th=box(384,566,34,204); grass(th); occ|=th
sq=[]
# solid ground
LZ=np.where(fine>=0,4+UA(fine),ZA(L)) # the ground in layers; the hills in the full fineness
def ground():
    for z in range(int(LZ.max())):
        m=z<LZ; c=np.full((NX,NY),EARTH,np.uint8); c[L<G]=WATER[0]; c=np.where(z==LZ-1,K,c); e=(L>G+3)&(z>=LZ-4)&(z<LZ-1); c[e]=g1; V[:,:,z][m]=c[m]
# ---- balustrades, terraces, bridges, walls, gates
def rail(cells,z):
    z=Z(z)
    for k,(i,j) in enumerate(cells): V[i,j,z]=MARBLE; V[i,j,z+1:z+3]=MARBLE if k%3==0 else 0
    for k,(i,j) in enumerate(cells):
        if k%3==0: V[i,j,z+3]=MARB2
def ringcells(x0,x1,y0,y1): return [(i,y0) for i in range(x0,x1)]+[(x1-1,j) for j in range(y0+1,y1)]+[(i,y1-1) for i in range(x1-2,x0-1,-1)]+[(x0,j) for j in range(y1-2,y0,-1)]
def terrace(rects,z,h,skip=None):
    M=np.zeros((NX,NY),bool)
    for x0,x1,y0,y1 in rects: M[x0:x1,y0:y1]=True
    V[M,Z(z):Z(z+h)]=MARBLE; q=Z(z+h); V[M,q-1]=MARB2; e=M&grow(~M,1); I,J=np.nonzero(e)
    for i,j in zip(I,J):
        if skip and skip(i,j): continue
        V[i,j,q]=MARBLE
        if (i+j)%3==0: V[i,j,q+1:q+3]=MARBLE
    occ[M]=True
def steps(x0,x1,y,z0,z1,dy,ramp=False): # a stair that rises along dy to z1 at y
    n=z1-z0
    for k in range(n):
        j=y-dy*(k+1); bx(x0,x1,j,j+1,z0,z1-k-1+(0 if n>1 else 1),MARB2 if k%2 else MARBLE)
        if ramp: V[(x0+x1)//2-1:(x0+x1)//2+2,j,max(Z(z0),Z(z1-k-1)-1)]=PAVE[1] if k%2 else MARBLE
def bridge(x0,x1,y0,y1,rise,along='y'):
    n=(y1-y0) if along=='y' else (x1-x0); w=(x1-x0) if along=='y' else (y1-y0)
    for k in range(n):
        v=rise*math.sin(math.pi*(k+.5)/n); z=4+U(v); # z in layers
        u=(k+.5)/n*3%1; pier=z-1 if .22<u<.78 else 0
        for q in range(w):
            i,j=(x0+q,y0+k) if along=='y' else (x0+k,y0+q); e=q in(0,w-1); lo=z-4 if pier and v>1.5 else 1
            V[i,j,4:z+5]=0; V[i,j,lo:z]=MARBLE; V[i,j,z-1]=MARB2; occ[i,j]=True
            if e: V[i,j,z]=MARBLE; V[i,j,z+1]=MARBLE if k%3==0 else 0
R3=np.random.default_rng(3).random((NX//4+4,NY//4+4,40))
def brick(x0,x1,y0,y1,z0,z1,cs=BRICK):
    z0,z1=Z(z0),Z(z1); i,j,k=np.meshgrid(np.arange(x0,x1),np.arange(y0,y1),np.arange(z0,z1),indexing='ij'); s=(k//3%2)*4; V[x0:x1,y0:y1,z0:z1]=pick(R3[(i+s)//8,(j+s)//8,(k//3)%40],cs)
    if min(x1-x0,y1-y0)>4: V[x0+1:x1-1,y0+1:y1-1,z0:z1-1]=BRICK[1]
    if 8<=min(x1-x0,y1-y0)<11: V[x0+3:x1-3,y0+3:y1-3,z0+3:z1-4]=0 # nobody sees the inside of the walls
def cwall(x0,x1,y0,y1,h,side): # side: which edge looks outwards, s n w e
    brick(x0,x1,y0,y1,G,G+h); top1(x0+1,x1-1,y0+1,y1-1,G+h,PAVE[1]); occ[x0-3:x1+3,y0-3:y1+3]=True; z=G+h
    if side in 'sn':
        o,i=(y0,y1-1) if side=='s' else (y1-1,y0); bx(x0,x1,o,o+1,z,z+2,BRICK[0]); bx(x0,x1,i,i+1,z,z+1,BRICK[2])
        for a in range(x0,x1-1,4): bx(a,a+2,o,o+1,z+2,z+4,BRICK[0])
    else:
        o,i=(x0,x1-1) if side=='w' else (x1-1,x0); bx(o,o+1,y0,y1,z,z+2,BRICK[0]); bx(i,i+1,y0,y1,z,z+1,BRICK[2])
        for a in range(y0,y1-1,4): bx(o,o+1,a,a+2,z+2,z+4,BRICK[0])
def gatebase(cx,cy,w,d,h,arches,cs=None,crown=True): # a massive foot with vaulted ways along y
    x0,x1,y0,y1=cx-w//2,cx+w//2+1,cy-d//2,cy+d//2+1; bx(x0,x1,y0,y1,G,G+h,cs or REDW)
    if cs is None: bx(x0-1,x1+1,y0-1,y1+1,G,G+2,MARBLE)
    else: brick(x0,x1,y0,y1,G,G+h)
    for dx,hw,ah in arches:
        for i in range(-hw-1,hw+2):
            t=U(ah-max(0,(abs(i)/(hw+.6)))**2.2*hw*1.3)
            if abs(i)<=hw: V[cx+dx+i,y0-1:y1+1,4:4+t]=0
            for j in(y0,y1-1): V[cx+dx+i,j,(4+t if abs(i)<=hw else 4):4+t+1]=MARBLE
    z=G+h; top1(x0,x1,y0,y1,z,PAVE[1])
    if crown:
        c=BRICK[0] if cs else GOLDT[0]
        for i,j in ringcells(x0,x1,y0,y1): V[i,j,Z(z)]=REDW if not cs else c; V[i,j,Z(z)+1:Z(z)+(3 if cs else 2)]=c if not cs or (i+j)%4<2 else 0
    occ[x0-2:x1+2,y0-3:y1+3]=True; return z
def redwall(x0,x1,y0,y1,h=8,z=G,cap=None):
    cap=cap or GOLDT; q=Z(z+h+2); bx(x0,x1,y0,y1,z,z+h+2,REDW); V[x0:x1,y0:y1,Z(z)]=MARB2; V[x0:x1,y0:y1,q-2]=cap[1]; V[x0:x1,y0:y1,q-1]=cap[0]; occ[x0-1:x1+1,y0-1:y1+1]=True
ground()
# ==== city walls, towers and gates
for y0,y1,x0 in((WY0,SY,WX0),(SY,WY1,WX0)):
    h=13 if y1==SY else 18; cwall(x0,x0+8,y0,y1,h,'w'); cwall(WX1-8,WX1,y0,y1,h,'e')
cwall(WX0,WX1,WY0,WY0+8,13,'s'); cwall(WX0,WX1,SY,SY+9,18,'s'); cwall(WX0,WX1,WY1-9,WY1,18,'n')
for x in range(70,560,42):
    if abs(x-AX)>50: cwall(x-6,x+6,SY-5,SY+1,18,'s')
    if abs(x-AX)>20: cwall(x-6,x+6,WY1-1,WY1+4,18,'n')
def arrow(w,d,h,S=GB): # a tower with rows of loopholes
    A=hall(w,d,h,'xie',S,2,3,0,None,0,False,False,2,3,False); m=5
    for i in range(3,w-2,4):
        for k in range(4,h-3,5): A[m+i,m,U(k):U(k+2)]=DARK; A[m+i,m+d-1,U(k):U(k+2)]=DARK
    for j in range(3,d-2,4):
        for k in range(4,h-3,5): A[m,m+j,U(k):U(k+2)]=DARK; A[m+w-1,m+j,U(k):U(k+2)]=DARK
    return A
AR=arrow(21,17,16)
for x in(WX0+9,WX1-10):
    for y in(SY+6,WY1-9): bx(x-11,x+12,y-9,y+10,G,G+18,BRICK[1]); brick(x-11,x+12,y-9,y+10,G+1,G+18); put(AR,x,y,G+18); occ[x-14:x+15,y-12:y+13]=True
for x in(WX0+7,WX1-8): brick(x-8,x+9,WY0-3,WY0+12,G,G+13); put(arrow(13,11,9),x,WY0+4,G+13)
# Yongdingmen, Zhengyangmen with its arrow tower, gates in the east, west and north
z=gatebase(AX,WY0+4,37,13,15,[(0,4,10)],1); put(hall(25,9,8,'xie',GG,2,2,1,step=2,up=3),AX,WY0+4,z)
z=gatebase(AX,SY+4,61,17,20,[(0,4,11)],1); put(hall(45,13,11,'xie',GG,3,3,2,step=2,up=6),AX,SY+4,z)
for s in(-1,1): x=AX+s*32; cwall(x-4,x+5,SY-26,SY+1,18,'w' if s<0 else 'e')
z=gatebase(AX,SY-27,69,13,20,[(0,4,11)],1); put(arrow(41,13,18),AX,SY-27,z); area(AX-27,AX+28,SY-20,SY-1,PAVE,3)
bridge(AX-6,AX+7,209,225,5); bridge(EAV-4,EAV+5,209,225,4); bridge(66,74,209,225,4); bridge(AX-5,AX+6,2,18,4)
for y in(313,563):
    for x,s in((WX0+4,3),(WX1-5,1)):
        if y==563 and s==3: continue
        A=np.zeros((13,37,20),np.uint8); xx=x; brick(x-6,x+7,y-18,y+19,G,G+20); bx(x-6,x+7,y-3,y+4,G,G+9,0); bx(x-6,x+7,y-2,y+3,G+9,G+11,0); K[x-6:x+7,y-3:y+4]=PAVE[0]; put(hall(25,9,9,'xie',GG,2,2,1,step=2,up=4),x,y,G+20,s); occ[x-9:x+10,y-20:y+21]=True
x=EAV; brick(x-18,x+19,WY1-11,WY1+2,G,G+20); bx(x-3,x+4,WY1-11,WY1+2,G,G+10,0); put(hall(25,9,9,'xie',GG,2,2,1,step=2,up=4),x,WY1-5,G+20)
# the old observatory on the eastern wall, with instruments of bronze
ox,oy=WX1-11,392; brick(ox-9,ox+10,oy-9,oy+10,G,G+24); top1(ox-9,ox+10,oy-9,oy+10,G+24,PAVE[1]); rail(ringcells(ox-9,ox+10,oy-9,oy+10),G+24); occ[ox-11:ox+12,oy-11:oy+12]=True
for a,b,r in((-4,-3,3.4),(4,4,3.4)):
    for i in range(-4,5):
        for k in range(0,13):
            q=math.hypot(i,((k+.5)*.8-5.5)*.75)
            if r-.8<q<r+.5: V[ox+a+i,oy+b,Z(G+26)+k]=GOLD if a<0 else BRONZE
    bx(ox+a-1,ox+a+2,oy+b-1,oy+b+2,G+24,G+27,BRONZE); V[ox+a-3:ox+a+4,oy+b,Z(G+31)]=BRONZE; V[ox+a,oy+b,Z(G+26):Z(G+36)]=BRONZE
# ==== the way to the palace: Tian'anmen with the bridges over the Golden Water
for s in(-1,1): redwall(AX+s*46-1,AX+s*46+1,266,304,8); [put(hallc(33,5,6,'gable',IMP,1,1,1),AX+s*40,285,G,1 if s<0 else 3)]
m=box(AX-140,AX+141,327,334); L[m]=W; LZ[m]=1; K[m]=WATER[1]; V[m,1:4]=0; V[m,0]=pick(n4,WATER)[m]; occ[m]=True
for dx,w in((0,4),(-12,3),(12,3),(-23,3),(23,3),(-90,3),(90,3)): bridge(AX+dx-w,AX+dx+w+1,325,336,4)
z=gatebase(AX,346,85,17,18,[(0,4,12),(-13,3,10),(13,3,10),(-25,3,9),(25,3,9)]); put(hall(57,13,11,'xie',IMP,2,3,2,step=3,up=4),AX,346,z)
def huabiao(x,y,z=G): bx(x-1,x+2,y-1,y+2,z,z+2,MARBLE); bx(x,x+1,y,y+1,z+2,z+20,MARBLE); V[x-1:x+3,y,Z(z+15):Z(z+15)+2]=MARB2; V[x-1:x+2,y-1:y+2,Z(z+21)-2:Z(z+21)]=MARBLE; bx(x,x+1,y,y+1,z+21,z+23,MARB2)
def lion(x,y,z=G,c=MARB2,f=-1): bx(x-1,x+2,y-2,y+3,z,z+2,MARBLE); bx(x-1,x+2,y-1,y+2,z+2,z+5,c); a=y-2 if f<0 else y; bx(x-1,x+2,a,a+3,z+4,z+8,c); V[x,y+2*f,Z(z+8)-1]=GOLD
for s in(-1,1): huabiao(AX+s*31,322); lion(AX+s*8,322); huabiao(AX+s*20,360)
IW,IE,IN=77,452,776 # the wall of the Imperial City
for a,b in((IW,AX-43),(AX+44,IE)): redwall(a,b,345,347,9)
redwall(IW,IW+2,345,IN,9); redwall(IE,IE+2,345,IN,9); redwall(IW,AX-14,IN,IN+2,9); redwall(AX+15,IE+2,IN,IN+2,9); put(hallc(25,9,9,'xie',IMP,1,2,2),AX,IN+1,G)
for y in(360,372,384): pass
for s in(-1,1): put(hallc(33,5,6,'gable',IMP,1,1,1),AX+s*41,376-4,G,1 if s<0 else 3)
# the Temple of the Ancestors in the east, the altar of the five earths in the west
tx=AX+92; [redwall(*r,7) for r in((tx-38,tx+39,352,354),(tx-38,tx+39,382,384),(tx-38,tx-36,354,382),(tx+37,tx+39,354,382))]; terrace([(tx-26,tx+27,362,380)],G,3); put(hall(41,9,10,'hip',IMP,2,2,1,step=2,up=3),tx,372,G+3)
tx=AX-92; [redwall(*r,5) for r in((tx-26,tx+27,352,353),(tx-26,tx+27,382,383),(tx-26,tx-25,353,382),(tx+26,tx+27,353,382))]; terrace([(tx-13,tx+14,355,381)],G,2); terrace([(tx-10,tx+11,358,378)],G+2,2)
V[tx-8:tx+9,360:376,Z(G+3)]=C(180); EA=[C(2),RED,MARBLE,BLACK]; bx(tx+3,tx+9,360,376,G+3,G+4,EA[0]); bx(tx-8,tx-2,360,376,G+3,G+4,EA[2]); bx(tx-8,tx+9,360,364,G+3,G+4,EA[1]); bx(tx-8,tx+9,372,376,G+3,G+4,EA[3])
# ==== the Forbidden City
FH=15
for a in((AX-FX,AX+FX+1,FY0,FY0+5,'s'),(AX-FX,AX+FX+1,FY1-5,FY1,'n'),(AX-FX,AX-FX+5,FY0,FY1,'w'),(AX+FX-4,AX+FX+1,FY0,FY1,'e')):
    cwall(*a[:4],FH,a[4])
occ|=inF
def cornertower():
    A=np.zeros((29,29,90),np.uint8); c=14
    def st(B,cx,cy,z,r=0): B=np.rot90(B,r,(0,1)); x0,y0=cx-B.shape[0]//2,cy-B.shape[1]//2; v=A[x0:x0+B.shape[0],y0:y0+B.shape[1],z:z+B.shape[2]]; v[B>0]=B[B>0]
    st(hall(21,9,7,'xie',IMP,1,2,1),c,c,0); st(hall(21,9,7,'xie',IMP,1,2,1),c,c,0,1); st(hall(13,13,9,'pyr',IMP,2,2,1,ins=0,step=2,up=4),c,c,0); return A
CT=cornertower()
for x in(AX-FX+5,AX+FX-5):
    for y in(FY0+5,FY1-6): brick(x-7,x+8,y-7,y+8,G,G+FH); bx(x-11,x+12,y-6,y+7,G+FH-3,G+FH,BRICK[2]); bx(x-6,x+7,y-11,y+12,G+FH-3,G+FH,BRICK[2]); put(CT,x,y,G+FH)
# the Meridian Gate with its two wings
z=gatebase(AX,FY0+3,99,17,20,[(0,4,12),(-12,3,10),(12,3,10)])
for s in(-1,1): x=AX+s*42; bx(x-7,x+8,FY0-32,FY0-4,G,G+20,REDW); bx(x-8,x+9,FY0-33,FY0-4,G,G+2,MARBLE); top1(x-7,x+8,FY0-32,FY0-4,G+20,PAVE[1]); occ[x-9:x+10,FY0-34:FY0]=True; bx(x-s*8 if s>0 else x+7,(x-s*8 if s>0 else x+7)+1,FY0-32,FY0-5,G+20,G+22,GOLDT[0]); put(hallc(17,5,6,'gable',IMP,1,1,1),x,FY0-13,z,1 if s<0 else 3); put(hallc(9,9,8,'pyr',IMP,2,2,1,step=2,up=3),x,FY0-26,z); put(hallc(9,9,8,'pyr',IMP,2,2,1,step=2,up=3),x,FY0+3,z)
put(hall(45,13,12,'hip',IMP,2,3,2,step=3,up=4),AX,FY0+3,z)
for y,h in((249,20),(337,18),(394,20)): V[AX-2:AX+3,y,Z(G+h)]=0 # the front steps of the halls on the gates do not hang over the edge
# the Golden Water inside, bent like a bow
gy=431-5*np.cos((X-AX)/56*np.pi/2)*(np.abs(X-AX)<56); gm=(np.abs(Y-gy)<3)&(np.abs(X-AX-.5)<96); L[gm]=W; LZ[gm]=1; K[gm]=WATER[0]; V[gm,1:4]=0; V[gm,0]=pick(n4,WATER)[gm]; e=grow(gm,1)&~gm; V[e,4]=MARBLE
for dx,w in((0,3),(-10,2),(10,2),(-20,2),(20,2)): y=int(431-5*math.cos(dx/56*math.pi/2)); bridge(AX+dx-w,AX+dx+w+1,y-6,y+7,3)
# the Gate of Supreme Harmony and the great court
terrace([(AX-30,AX+31,440,462)],G,4,lambda i,j:abs(i-AX)<5); steps(AX-4,AX+5,440,G,G+4,1,True); steps(AX-4,AX+5,461,G,G+4,-1); put(hall(41,11,11,'xie',IMP,2,3,1,step=2,up=4,ins=2),AX,451,G+4)
for s in(-1,1):
    lion(AX+s*9,435,G,GOLD); redwall(AX+(31 if s>0 else -58),AX+(59 if s>0 else -30),450,452,8); put(hallc(17,7,8,'xie',IMP,1,2,2),AX+s*44,451,G)
    for y0,n in((420,25),(476,41),(536,57)): put(hallc(n,7,7,'gable',IMP,1,1,2),AX+s*60,y0+(4 if n==25 else 0),G,1 if s<0 else 3)
    put(hallc(21,11,9,'xie',IMP,2,2,2,step=2,up=3),AX+s*60,506,G,1 if s<0 else 3)
# three terraces of marble, three halls
TZ=G+12
for k in range(3): e=5*(2-k); terrace([(AX-39-e,AX+40+e,494-e,540),(AX-27-e,AX+28+e,540,562),(AX-34-e,AX+35+e,562,583+min(e,4))],G+4*k,4,lambda i,j,y=494-e:abs(i-AX)<6 and (j<y+2 or j>575))
steps(AX-5,AX+6,484,G,G+4,1,True); steps(AX-5,AX+6,489,G+4,G+8,1,True); steps(AX-5,AX+6,494,G+8,TZ,1,True)
TH=(AX,517); TA=hall(57,25,17,'hip',IMP,2,4,2,rise=22,ins=3,step=4,up=5); put(TA,*TH,TZ); TROOF=TZ+2+17
put(hall(17,17,9,'pyr',IMP,1,3,1,rise=15),AX,551,TZ); put(hall(41,13,12,'xie',IMP,2,3,1,step=3,up=4),AX,572,TZ)
for s in(-1,1): # incense burners, cranes, turtles, vats and the sundial
    for dx in(9,16,23): bx(AX+s*dx-1,AX+s*dx+1,497,499,TZ,TZ+2,MARBLE); bx(AX+s*dx-1,AX+s*dx+1,497,499,TZ+2,TZ+5,BRONZE); V[AX+s*dx,498,Z(TZ+5)]=GOLD
    bx(AX+s*32-1,AX+s*32+2,498,501,TZ,TZ+5,MARBLE); bx(AX+s*32-1,AX+s*32+2,499,500,TZ+5,TZ+8,GOLD)
    for y in(456+9,475,): bx(AX+s*50-1,AX+s*50+2,y-1,y+2,G,G+4,GOLD)
# in the throne hall
zz=TZ+2; x0,x1,y0,y1=AX-24,AX+25,509,526
for i in range(x0,x1):
    for j in range(y0-1,y1+1): V[i,j,Z(zz)-1]=DARK if (i//3+j//3)%2 else C(423)
top1(AX-3,AX+4,506,524,zz,RED); bx(AX-9,AX+10,516,526,zz,zz+1,GOLDT[1]); bx(AX-8,AX+9,517,526,zz+1,zz+2,RED); bx(AX-7,AX+8,518,526,zz+2,zz+3,GOLDT[1]); bx(AX-7,AX+8,525,526,zz+3,zz+12,GOLDT[1]); bx(AX-3,AX+4,525,526,zz+12,zz+14,GOLDT[1])
for i in range(-7,8,3): bx(AX+i,AX+i+1,525,526,zz+4,zz+11,RED)
bx(AX-2,AX+3,521,524,zz+3,zz+5,REDD); bx(AX-2,AX+3,523,524,zz+5,zz+11,REDD); bx(AX-2,AX+3,523,524,zz+11,zz+12,GOLDR); bx(AX,AX+1,521,523,zz+5,zz+7,GOLDR); q=Z(zz+7); V[AX,522,q]=SKIN; V[AX,522,q+1]=BLACK; V[AX,522,q+2]=RED
for s in(-1,1):
    for j in(513,521): bx(AX+s*12-1,AX+s*12+1,j,j+2,zz,TROOF,GOLD)
    bx(AX+s*6,AX+s*6+1,517,518,zz+2,zz+6,BEAMB); V[AX+s*6,517,Z(zz+6)]=LAMP; bx(AX+s*18,AX+s*18+1,523,524,zz,zz+7,GOLD); V[AX+s*18,523,Z(zz+7)]=LAMP
    for k in range(4): x=AX+s*(15+k*2); person(V,x,512,Z(zz),ROBE[0],RED)
# the inner court
def court(w,d,S=IMP,h=8,main=11,tree=None): # a walled court with a gate, a main hall and two side halls
    A=np.zeros((w,d,54),np.uint8)
    def st(B,cx,cy,r=0): B=np.rot90(B,r,(0,1)); x0,y0=cx-B.shape[0]//2,cy-B.shape[1]//2; v=A[max(0,x0):x0+B.shape[0],max(0,y0):y0+B.shape[1],:B.shape[2]]; B=B[max(0,-x0):,max(0,-y0):][:v.shape[0],:v.shape[1],:54]; v[B>0]=B[B>0]
    for a in(np.s_[:,0],np.s_[:,-1],np.s_[0,:],np.s_[-1,:]): A[a][:,0:8]=REDW; A[a][:,8]=S.t[1]; A[a][:,9]=S.t[0] # layers
    c=w//2; A[c-1:c+2,0,0:6]=0; A[c-2:c+3,0,6:9]=S.t[0]; A[c-1,0,0:6]=RED; A[c+1,0,0:6]=RED
    mw=(w-11)//4*4+1; sd=(d-main-12)//4*4+1; st(hallc(mw,7,h,'xie',S,1,2,2),c,d-7)
    if sd>=5:
        for x,r in((4,1),(w-5,3)): st(hallc(sd,5,h-2,'gable',S,1,1,1),x,(d-main)//2+1,r)
    return A
PR=redwall
for s in(-1,1): PR(AX+(30 if s>0 else -37),AX+(38 if s>0 else -29),596,598,8)
put(hall(25,9,9,'xie',IMP,1,3,3),AX,597,G)
for s in(-1,1): lion(AX+s*8,589,G,GOLD); PR(AX+s*37,AX+s*37+1,598,664,8)
terrace([(AX-23,AX+24,606,654)],G,4,lambda i,j:abs(i-AX)<4); steps(AX-3,AX+4,606,G,G+4,1,True)
put(hall(37,13,10,'hip',IMP,2,3,1,step=3,up=4),AX,619,G+4); put(hall(11,11,8,'pyr',IMP,1,2,1),AX,634,G+4); put(hall(33,9,9,'hip',IMP,2,2,1,step=2,up=3),AX,646,G+4)
for s in(-1,1): put(hallc(41,3,6,'gable',IMP,1,1,1),AX+s*33,630,G,1 if s<0 else 3)
# the garden of the emperor
gar=box(AX-36,AX+37,661,684); PR(AX-36,AX-4,662,663,6); PR(AX+5,AX+37,662,663,6); put(hall(17,9,8,'xie',IMP,1,2,2),AX,674,G)
for s in(-1,1): put(hallc(9,9,7,'pyr',GRN,2,2,2,step=2,up=3),AX+s*24,674,G)
CA=court(27,27); CB=court(29,27,main=11); CC=court(27,27,GRN)
for s in(-1,1):
    for r in range(3):
        for q in range(2): put([CA,CC][(r+q)%4==3],AX+s*(53+q*29),611+r*28-(3 if r else 3),G)
    big=court(43,42,h=10); put(big,AX+s*85,478,G); put(court(43,34),AX+s*85,522,G); put(court(43,34,GRN if s>0 else IMP),AX+s*85,564,G)
    put(court(43,24),AX+s*85,419,G) if False else None
# the northern gate
z=gatebase(AX,FY1-3,53,15,18,[(0,3,10),(-9,2,8),(9,2,8)]); put(hall(33,9,10,'hip',IMP,2,3,1,step=2,up=4),AX,FY1-3,z); bridge(AX-6,AX+7,FY1+3,FY1+18,3)
for s in(-1,1): y=563; bridge(*( (AX-FX-18,AX-FX-3) if s<0 else (AX+FX+4,AX+FX+19)),y-4,y+5,3,'x'); x=AX+s*(FX-2)+(s<0); 
drawn('palace')
# ==== Coal Hill
put(hall(13,13,8,'pyr',IMP,3,2,1,ins=1,step=2,up=4,windows=False),AX,jy,G+42)
for dx,S in((-26,GRN),(26,GRN)): put(hallc(7,7,7,'pyr',S,2,2,1,step=1,up=3,windows=False),AX+dx,jy,G+29)
for dx in(-49,49): put(hallc(7,7,7,'pyr',BLU,2,2,1,step=1,up=3,windows=False),AX+dx,jy,G+17)
put(hallc(21,7,8,'xie',IMP,1,2,2),AX,718,G)
# ==== the Drum Tower and the Bell Tower
z=gatebase(AX,804,49,21,19,[(0,3,11),(-12,3,9),(12,3,9)]); put(hall(37,13,12,'xie',GG,3,3,1,step=2,up=6),AX,804,z)
z=gatebase(AX,837,25,21,20,[(0,3,11)],1); put(hall(15,13,13,'xie',Style(GREYT[2],GREENT[0],GREYR,BRICK[2],BRICK[1],True,DARK),2,3,1,step=2,up=4,ins=0),AX,837,z)
# ==== Temple of Heaven: round, blue, with three roofs
def disc(cx,cy,r,z0,z1,c,r0=0): return discq(cx,cy,r,Z(z0),Z(z1),c,r0)
def discq(cx,cy,r,z0,z1,c,r0=0): m=(np.hypot(X-cx-.5,Y-cy-.5)<r)&(np.hypot(X-cx-.5,Y-cy-.5)>=r0); V[m,z0:z1]=c; return m
def circ(cx,cy,r,z):
    R=np.hypot(X-cx-.5,Y-cy-.5); m=(R<r)&(R>=r-1.05)&(np.minimum(np.abs(X-cx-.5),np.abs(Y-cy-.5))>3); z=Z(z); V[m,z]=MARBLE; m&=((X+Y).astype(int)%3==0); V[m,z+1:z+3]=MARBLE
def roundroof(cx,cy,r,z,rise,t,cone=True,r0=0):
    R=np.hypot(X-cx-.5,Y-cy-.5); s=np.s_[cx-r-3:cx+r+4,cy-r-3:cy+r+4]; a=np.arctan2(Y-cy-.5,X-cx-.5); M=(R<r)&(R>=r0); e=(r-R)/(r-r0); T=UA(rise*(.45*e+.55*e*e)+1); n=int(r*1.6)*2; c=np.where(np.floor((a+np.pi)/(2*np.pi)*n).astype(int)%2==0,t[0],t[1]).astype(np.uint8); cap=np.where(R<1.5,GOLD,0).astype(np.uint8); shell(V[s],T[s],Z(z),c[s],M[s],None,cap[s]); return int(T[M].max())
hx,hy=HP; PRY=hall
for w in((hx-52,hx+53,hy-46,hy-44),(hx-52,hx+53,hy+46,hy+48),(hx-52,hx-50,hy-44,hy+46),(hx+51,hx+53,hy-44,hy+46)): redwall(*w,7,G,BLUET)
top1(hx-3,hx+4,36,hy-30,G,MARB2)
for k,r in enumerate((40,35,30)): m=disc(hx,hy,r,G+4*k,G+4*k+4,MARBLE); V[m,Z(G+4*k+4)-1]=MARB2; circ(hx,hy,r,G+4*k+4)
for k,r in enumerate((40,35,30)):
    for sg in(-1,1): steps(hx-3,hx+4,hy+sg*r+(sg<0),G+4*k,G+4*k+4,-sg,True)
z=G+12; disc(hx,hy,19,z,z+1,MARB2)
def tier(r,z,h,over,rise,r1,last=False):
    R=np.hypot(X-hx-.5,Y-hy-.5); a=np.arctan2(Y-hy-.5,X-hx-.5); m=(R<r)&(R>=r-1.45); q=np.floor((a+np.pi)/(2*np.pi)*24*2).astype(int)
    n=Z(z+h)-Z(z)
    for k in range(n): c=np.where(q%2==0,RED,LAMP if 1<k<n-4 and k%2 else LATT) if k<n-3 else np.where(q%2==0,BEAMB,BEAMG if k%2 else GOLDR); V[m,Z(z)+k]=c[m]
    disc(hx,hy,r+3,z+h,z+h+1,BEAMG); disc(hx,hy,r+over,z+h+1,z+h+2,RAFT); return roundroof(hx,hy,r+over,z+h+2,rise,BLUET,r0=0 if last else r1)
z+=1; tier(17,z,13,4,7,11); z+=15; bx(0,0,0,0,0,0,0); tier(13,z,12,4,7,8); z+=14; tier(9,z,11,5,17,0,True); z+=13+17; disc(hx,hy,1.6,z,z+3,GOLD); disc(hx,hy,2.3,z+3,z+6,GOLD); disc(hx,hy,.8,z+6,z+9,GOLD); PEAK=z+9
for s in(-1,1): put(hallc(25,7,8,'xie',BLU,1,2,2),hx+s*44,hy,G,1 if s<0 else 3)
put(hall(25,7,9,'xie',BLU,1,2,2),hx,hy-45,G); 
for k,r in enumerate((20,15,10)): m=disc(hx,57,r,G+3*k,G+3*k+3,MARBLE); V[m,Z(G+3*k+3)-1]=MARB2; circ(hx,57,r,G+3*k+3)
for k,r in enumerate((20,15,10)):
    for sg in(-1,1): steps(hx-2,hx+3,57+sg*r+(sg<0),G+3*k,G+3*k+3,-sg)
# ==== the Jade Island with the White Dagoba
dx_,dy_=124,612; z=G+22; bx(dx_-9,dx_+10,dy_-9,dy_+10,G+8,z,MARB2); bx(dx_-8,dx_+9,dy_-8,dy_+9,z,z+3,MARBLE); bx(dx_-6,dx_+7,dy_-6,dy_+7,z+3,z+5,MARB2); z+=5
for q in range(Z(z),Z(z+20)): u=min(1,max(0,((q-Z(z)+.5)*.8-.5)/19)); r=4.6+3.0*math.sin(min(1,u*1.25)*math.pi*.62) if u<.8 else 7*(1-((u-.8)/.24)**1.6)+.6; discq(dx_,dy_,max(3.1,r),q,q+1,MARBLE)
bx(dx_-1,dx_+2,dy_-8,dy_-5,z+5,z+12,RED); bx(dx_,dx_+1,dy_-8,dy_-6,z+6,z+11,GOLD); z+=20; disc(dx_,dy_,3.2,z,z+2,MARB2)
for q in range(Z(z+2),Z(z+16)): k=q-Z(z+2); discq(dx_,dy_,2.6-k*.08,q,q+1,MARBLE if k%2 else MARB2)
q=Z(z+16); discq(dx_,dy_,4.2,q,q+2,GOLD); discq(dx_,dy_,2.6,q+2,q+3,GOLD); discq(dx_,dy_,1.2,q+3,Z(z+21),GOLD); BAI=z+21
put(hall(17,7,7,'xie',GRN,1,2,1),dx_,dy_-22,G+5); bx(dx_-10,dx_+11,dy_-26,dy_-17,G,G+5,MARB2); put(hall(17,7,7,'xie',GRN,1,2,1),dx_,dy_-22,G+5)
bridge(dx_-4,dx_+5,558,588,5)
for i in range(5): x,y=dx_-24+i*12,736-[0,3,6,3,0][i]; bx(x-5,x+6,y-5,y+6,W-1,G+1,MARB2); put(hallc(7,7,7,'pyr',GRN if i%2 else IMP,2 if i!=2 else 2,2,1,step=1,up=3,windows=False),x,y,G+1); bx(x-1,x+7,y-1,y+2,W-1,G+1,MARB2) if i<4 else None
bx(dx_-1,dx_+2,736,752,W-1,G+1,MARB2); put(hall(25,9,9,'xie',GRN,2,2,2,step=2,up=3),dx_-6,757,G)
put(hallc(17,9,8,'xie',IMP,2,2,2,step=2,up=3),124,402,G); bridge(121,128,410,416,2); bridge(121,128,384,393,2)
bridge(86,166,548,555,4,'x')
# ==== arches of honour
def pailou(w=25,S=GRN):
    A=np.zeros((w+4,9,54),np.uint8); c=w//2+2; q=(w-1)//2 # from here on in layers
    for s,hh in((q,16),(q//2-1,20)):
        for t in(-1,1): x=c+t*s; A[x,4,0:hh]=RED; A[x-1:x+2,3:6,0:4]=MARBLE
    a=q//2-1; A[c-a:c+a+1,4,15:20]=BEAMB; A[c-a:c+a+1,4,18]=GOLDR; A[c-3:c+4,4,15:18]=BLUET[1]; v=A[c-q:c+q+1,4,11:16]; v[v==0]=BEAMG; v=A[c-q:c+q+1,4,14]; v[v==BEAMG]=GOLDR; A[c-a+1:c+a,4,11:15]=0
    def cap(x0,x1,z):
        for k,o in enumerate((2,2,1,1,0)): A[x0-(o>1):x1+(o>1),4-o:5+o,z+k]=S.t[k%2] if k else RAFT
        A[x0:x1,4,z+5]=S.r; A[x0,4,z+6]=S.r; A[x1-1,4,z+6]=S.r
    cap(c-a-1,c+a+2,20); cap(c-q-1,c-a-1,16); cap(c+a+2,c+q+2,16); return A
PL=pailou(); put(pailou(33),AX,202,G); PLS=pailou(21,GG)
for y in(300,470,660): put(PLS,EAV,y,G)
put(PLS,EAV,790,G); put(PLS,dx_,592-36,G) if False else None
# ==== shops along the street in front of the gate
SIGN=[RED,C(1),C(191),C(2),BLACK]
def shop(w,k,floors): 
    S=SHOP[k%3]; A=hall(w,9,7,'gable',S,1,1,1,ins=0) if floors==1 else None
    if floors==2:
        A=np.zeros((w+6,15,46),np.uint8); B=hall(w,9,7,'gable',S,1,1,1,ins=0); A[:,:,:U(8)]=B[:,:,:U(8)]; eave(A,w,9,8,2,S,2); body(A,w,9,10,6,S,0,False); eave(A,w,9,16,1,S); roof(A,w,9,18,1,'gable',8,S)
    c=A.shape[0]//2; m=A.shape[1]//2-5; q=SIGN[k%5]; A[c-3:c+4,m,8:10]=GOLDR; A[c-2:c+3,m,8:10]=q
    for s in(-1,1): x=c+s*(w//2-1); A[x,m,4:8]=LANT; A[x,m,8:10]=WOOD; A[x-s*2,m,3:9]=SIGN[(k+2)%5]; A[x-s*2,m,9]=WOOD
    return A
for s in(-1,1):
    y=34
    while y<194:
        w=ch([13,13,17]); f=ch([1,2,2])
        if y+w>198: break
        put(shop(w,int(rng.integers(30)),f),AX+s*16,y+w//2+1,G,1 if s<0 else 3); y+=w+3
    y=270
    for y0 in(330,): pass
for s in(-1,1): # shops on both sides of the avenue in the east
    y=326
    while y<770:
        w=ch([13,13,17])
        if not occ[EAV+s*14-6:EAV+s*14+7,y-1:y+w+3].any(): put(shop(w,int(rng.integers(30)),ch([1,2])),EAV+s*14,y+w//2+1,G,1 if s<0 else 3)
        y+=w+3
drawn('shops')
# ==== a Lamasery in the north-east and a mosque-like quiet temple in the outer city
def temple(cx,y0,S,n,w=41):
    occ[cx-w//2-2:cx+w//2+3,y0-2:y0+n*26+4]=True; redwall(cx-w//2,cx-3,y0,y0+1,7,G,S.t); redwall(cx+4,cx+w//2+1,y0,y0+1,7,G,S.t); redwall(cx-w//2,cx+w//2+1,y0+n*26,y0+n*26+1,7,G,S.t); redwall(cx-w//2,cx-w//2+1,y0,y0+n*26,7,G,S.t); redwall(cx+w//2,cx+w//2+1,y0,y0+n*26,7,G,S.t); area(cx-w//2,cx+w//2+1,y0,y0+n*26,COURT,2); V[cx-w//2+1:cx+w//2,y0+1:y0+n*26,3]=K[cx-w//2+1:cx+w//2,y0+1:y0+n*26]
    put(hallc(9,5,7,'xie',S,1,1,1),cx,y0,G)
    for k in range(n):
        y=y0+17+k*26; put(hall(21+4*(k%2),9,9,'xie',S,1+(k>0)+(k==n-1 and n>2),2,2,step=2,up=4),cx,y,G); bx(cx-1,cx+2,y-10,y-8,G,G+4,BRONZE); bx(cx,cx+1,y-9,y-8,G+4,G+5,FIRE)
        for s in(-1,1): put(hallc(13,5,6,'gable',S,1,1,1),cx+s*(w//2-4),y-6,G,1 if s<0 else 3)
temple(486,690,IMP,3); temple(66,120,GG,3); temple(210,44,GRN,2)
# a tall pagoda in the west of the city
def pagoda(cx,cy,n,r=6,S=GG):
    z=G; bx(cx-r-3,cx+r+4,cy-r-3,cy+r+4,z,z+3,MARBLE); z+=3
    for k in range(n):
        q=r-(k*3)//n; w=2*q+1; A=np.zeros((w+8,w+8,42),np.uint8); body(A,w,w,0,8 if k==0 else 5,S,0,k==0); h=8 if k==0 else 5; eave(A,w,w,h,2,S); t=roof(A,w,w,h+2,2,'pyr',7,S) if k==n-1 else roof(A,w,w,h+2,2,'hip',0,S,4); put(A,cx,cy,z); z+=h+(4 if k<n-1 else 2)
PGY=(212,150)
occ[PGY[0]-10:PGY[0]+11,PGY[1]-10:PGY[1]+11]=True; pagoda(*PGY,9)
# ==== courtyard houses along the hutongs
def tree(A,i,j,z,c,R=3,h=5): # z in layers, h in half cells
    h=U(h); hh=R*1.05*1.25; A[i,j,z:z+h+2]=TRUNK; n=int(2*hh)+1
    rs=[R*math.sqrt(max(.12,1-((k+.5-hh)/hh)**2)) for k in range(n)]; k=rs.index(max(rs)); rs[k+1]=rs[k] # the widest layer twice, or its tips would hang on nothing
    for k,r in enumerate(rs):
        w=int(R)+1
        for a in range(-w,w+1):
            for b in range(-w,w+1):
                if math.hypot(a,b)<r and 0<=i+a<A.shape[0] and 0<=j+b<A.shape[1] and z+h+k<A.shape[2] and A[i+a,j+b,z+h+k]==0: A[i+a,j+b,z+h+k]=c[(k*4//10)%2]
def siheyuan(w,d,k):
    S=HOUSE[k%3]; A=np.zeros((w,d,40),np.uint8)
    def st(B,cx,cy,r=0): B=np.rot90(B,r,(0,1)); x0,y0=cx-B.shape[0]//2,cy-B.shape[1]//2; a,b=max(0,-x0),max(0,-y0); v=A[x0+a:x0+B.shape[0],y0+b:y0+B.shape[1],:B.shape[2]]; B=B[a:a+v.shape[0],b:b+v.shape[1],:40]; v[B>0]=B[B>0]
    for a in(np.s_[:,0],np.s_[:,-1],np.s_[0,:],np.s_[-1,:]): A[a][:,0:8]=S.w; A[a][:,8]=S.e # layers
    mw=(w-7)//4*4+1; c=w//2; st(hallc(mw,7,7,'gable',S,1,1,1),c,d-6); sd=max(5,(d-22)//4*4+1)
    for x,r in((4,1),(w-5,3)): st(hallc(sd,5,6,'gable',S,1,1,1),x,d//2-1,r)
    st(hallc((w-9)//4*4+1,5,6,'gable',S,1,1,1),c-2,4,2); gx=w-4; A[gx-1:gx+2,0,0:9]=0; A[gx-2,0,0:10]=S.w; A[gx+2,0,0:10]=S.w; A[gx-1:gx+2,0,0:6]=RED; A[gx,0,3]=GOLDR; A[gx-1:gx+2,0,6:10]=WOOD; A[gx-3:gx+4,0,10]=S.e; A[gx-3:gx+4,0,11]=S.t[0]
    A[gx-2:gx-1,0,6]=LANT; A[gx+2:gx+3,0,6]=LANT
    yy=d//2-1; q=rng.random()
    if q<.62: tree(A,c+int(rng.integers(-1,2)),yy+int(rng.integers(-1,2)),0,ch(LEAF+[PINK,LEAF[0],GINK]),ch([2.6,3.1,3.4]),ch([7,8,9]))
    elif q<.8: A[c-1:c+2,yy-1:yy+2,0:3]=BRONZE; A[c-1:c+2,yy-1:yy+2,3]=LILY; A[c,yy,4]=LOTUS
    for _ in range(int(rng.integers(1,4))):
        i,j=int(rng.integers(8,w-8)),int(rng.integers(9,d-11))
        if not A[i-1:i+2,j-1:j+2,0:6].any(): person(A,i,j,0)
    return A
ns=0; rows=list(range(30,206,33))+list(range(268,858,33))
def hutongs(x0,x1,y0,y1,d=29,lane=4):
    global ns; y=y0
    while y+d<=y1:
        x=x0
        while x+18<=x1:
            for w in rng.permutation([22,24,26,28,20]).tolist()+[18]:
                if x+w<=x1 and not occ[x:x+w,y:y+d].any(): put(siheyuan(w,d,int(rng.integers(3))),x+w//2,y+d//2,G); ns+=1; x+=w+(3 if rng.random()<.22 else 0); break
            else: x+=1
        y+=d+lane
for r in((30,282,30,208),(319,382,30,208),(30,252,266,303),(348,570,266,303),(30,76,323,776),(456,506,323,776),(534,570,323,776),(432,451,350,776),(30,290,789,850),(311,570,789,850),(173,182,350,776),(172,224,712,775),(376,451,712,775),(30,290,752,850)): hutongs(*r)
# smaller gaps get smaller houses
for r in((30,570,30,208),(30,570,266,304),(30,570,322,850)):
    for d,w in((24,20),(18,13)):
        for y in range(r[2],r[3]-d,3):
            x=r[0]
            while x+w<r[1]:
                if not occ[x-1:x+w+1,y-1:y+d+1].any() and not lakezone[x:x+w,y:y+d].any() and not inF[x,y]:
                    if d==24: put(siheyuan(w,d,int(rng.integers(3))),x+w//2,y+d//2,G)
                    else: put(hallc(9,7,7,'gable',HOUSE[int(rng.integers(3))],1,1,1),x+w//2,y+d//2,G)
                    ns+=1; x+=w
                else: x+=2
drawn('houses')
# ==== trees
intown=box(WX0,WX1,WY0,WY1); trees=0; used=np.zeros((NX,NY),bool)
top=lambda i,j:NZ-1-int((V[i,j,::-1]>0).argmax())
hx_=np.hypot(X-hx,Y-hy)
# places where a layer more or less of a roof beside them would decide otherwise than the half cells did: False = a tree may grow here
SPOT={**dict.fromkeys(((298,725),(131,596),(185,418),(121,624),(415,418),(394,397),),False),**dict.fromkeys(((155,547),(119,411),(120,391),(155,546),(96,556),(215,335),(157,555),(155,556),(156,546),(385,325),(357,742),(206,325),(129,411),(120,411),(126,392),(120,412),),True)}
for k in rng.permutation(NX*NY)[:230000]:
    i,j=divmod(int(k),NY)
    if i<4 or j<4 or i>NX-5 or j>NY-5 or L[i,j]<G or used[i-3:i+4,j-3:j+4].any() or street[i,j] and not gar[i,j]: continue
    z=int(LZ[i,j])
    gr=th[i,j] or lakezone[i,j] or park[i,j] or gar[i,j] or not intown[i,j] or isl[i,j]<1
    if SPOT.get((i,j),(L[i-2:i+3,j-2:j+3]>L[i,j]+3).any() or (V[i-2:i+3,j-2:j+3,z+4:z+19].astype(bool)&(np.arange(z+4,z+19)>=LZ[i-2:i+3,j-2:j+3,None])).any() or V[i,j,z]): continue # the slope is judged in half cells, or other trees would grow
    if th[i,j] and abs(i-hx)<6: continue
    if not gr and rng.random()>.17: continue
    if gr and rng.random()>(.24 if not park[i,j] else .22): continue
    used[i,j]=True; trees+=1; q=rng.random()
    if (th[i,j] or park[i,j] or gar[i,j]) and q<.72 or q<.12:
        h=U(int(rng.integers(12,20))); V[i,j,z:z+4]=TRUNK
        for a in range(h): r=1.9*(1-a/h)+.7; b=2 if r>1.6 else 1; s=V[i-b:i+b+1,j-b:j+b+1,z+4+a]; gi,gj=np.ogrid[-b:b+1,-b:b+1]; s[(np.hypot(gi,gj)<r)&(s==0)]=CYP[(a+i+j)%6==5]
    else: tree(V,i,j,z,ch([PINK,PINK,LEAF[2],LEAF[0]]) if lakezone[i,j] else ch(LEAF),ch([2.2,2.7,3.2]),ch([3,4,5]))
drawn('trees')
# lotus and boats
I,J=np.nonzero(lk&(n10>.58)&(cell(1,31)<.33)&(Y<560)|lk&(n10>.66)&(cell(1,31)<.3))
for i,j in zip(I,J):
    if V[i,j,1]==0: V[i,j,1]=LILY; V[i,j,2]=LOTUS if rng.random()<.16 else 0
drawn('lotus')
# ==== people. First the officials in the great court, in rows, and the guards with banners
ppl=0
for s in(-1,1):
    for a in range(8,36,3):
        for y in range(466,483,3):
            i=AX+s*a
            if V[i,y,4:10].any() or not V[i,y,3]: continue
            person(V,i,y,4,[ROBE[0],ROBE[1],ROBE[3]][(a//9)%3],RED); ppl+=1
    for y in range(466,484,3): i=AX+s*39; person(V,i,y,4,GOLDT[0],BLACK); V[i,y+1,4:18]=WOOD; V[i,y+1,12:18]=RED if y%2 else GOLDR
    for y in range(338,398,6): 
        i=AX+s*8
        if not V[i,y,4:12].any() and not V[i,y+1,4:12].any() and V[i,y,3]: person(V,i,y,4,RED,BLACK); V[i,y+1,4:15]=WOOD; V[i,y+1,15]=GOLD; ppl+=1
drawn('officials')
# stalls on the market street and the avenue
CLOTH=[C(4),C(213),C(191),g1]
def stall(x,y):
    if V[x-1:x+6,y-1:y+6,4:14].any(): return
    k=ch(CLOTH)
    for i,j in((x,y),(x+4,y),(x,y+4),(x+4,y+4)): V[i,j,4:12]=WOOD
    V[x:x+5,y,11]=V[x:x+5,y+4,11]=WOOD
    for i in range(5): V[x+i,y:y+5,12]=k if i%2==0 else WHITEW
    bx(x+1,x+4,y+1,y+2,G,G+2,WOOD2); bx(x+1,x+4,y+1,y+2,G+2,G+3,ch([C(123),C(27),C(14)])); person(V,x+2,y+3,4)
for y in range(38,196,11): stall(AX-9,y+int(rng.integers(4))) if y%2 else stall(AX+5,y+int(rng.integers(4)))
for y in range(335,770,19): stall(EAV-6 if y%2 else EAV+2,y)
for x in range(34,566,17):
    if abs(x-AX)>50 and abs(x-EAV)>14: stall(x,ch([307,314]))
drawn('stalls')
free=(street&~inF)|(~occ&(L==G)); I,J=np.nonzero(free&box(28,572,28,852))
for k in rng.permutation(len(I))[:14000]:
    i,j=int(I[k]),int(J[k])
    if V[i-1:i+2,j-1:j+2,4:10].any() or V[i,j,3]==0 or (abs(i-AX)<4 and 20<j<250): continue
    person(V,i,j,4); ppl+=1
    if ppl>4600: break
drawn('crowd')
for _ in range(700): # guards on the walls
    q=int(rng.integers(4)); i,j=[(int(rng.integers(30,570)),ch([SY+3,SY+5])),(int(rng.integers(30,570)),WY1-5),(WX0+3,int(rng.integers(30,850))),(WX1-5,int(rng.integers(30,850)))][q]; zt=top(i,j)+1
    if zt in(Z(G+18),Z(G+13)) and not V[i-1:i+2,j-1:j+2,zt:zt+6].any(): person(V,i,j,zt,ROBE[0],RED); ppl+=1
drawn('people')
# lanterns along the axis
for y in list(range(34,200,12))+list(range(268,306,9))+list(range(790,794,9)):
    for s in(-1,1):
        i=AX+s*8
        if not V[i,y,4:15].any() and V[i,y,3]: V[i,y,4:15]=WOOD; V[i,y-1,14]=WOOD; V[i,y-1,10:14]=LANT
V.transpose(2,1,0).tofile('v.raw')
drawn('end'); json.dump(dict(pal=PAL,dim=[NX,NY,NZ],ax=AX,g=Z(G),roof=[TH[0]-33,TH[0]+34,TH[1]-17,TH[1]+18,Z(TROOF)],hp=HP,dagoba=[dx_,dy_]),open('meta.json','w'))
print('voxels',int((V>0).sum()),'colours',len(PAL)-1,'trees',trees,'courtyards',ns,'people',ppl,'heaven',PEAK,'dagoba',BAI,'top',int(np.nonzero(V.any((0,1)))[0].max()))
