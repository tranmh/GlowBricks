# The Great Wall of China: desert fort (west), mountains with watchtowers, the pass with its gate, the dragon's head in the sea (east).
# x: right (east), y: back (north), z: up in layers of 0.4 cells.
# The heights were first drawn in half cells (H, Lo, the numbers inside U()): U and UA turn such a level into layers. Levels are turned, never thicknesses, so that what touched still touches.
# Lo, the ground in half cells, still decides where things may stand, and drawn() prints the state of rng: one draw more or less strews all trees and people anew.
import numpy as np, json, math
NX,NY,NZ=780,440,300; V=np.zeros((NX,NY,NZ),np.uint8); PAL=[None]; rng=np.random.default_rng(221)
U=lambda h:int(math.floor(h*1.25+.5)); UA=lambda h:np.floor(np.asarray(h)*1.25+.5).astype(int)
def drawn(what): print('rng',what,rng.bit_generator.state['state']['state']%10**9)
def C(c,light=None,glow=0,fx=None): # LDraw code; colour of the light, how bright, effect
    k=dict(color=c)
    if glow:k['glow']=glow; k['glowColor']=light
    if fx:k['effect']=fx
    if k not in PAL:PAL.append(k)
    return PAL.index(k)
Y,X=np.meshgrid(np.arange(NY)+.5,np.arange(NX)+.5); XI,YI=X.astype(int),Y.astype(int); u8=lambda p:np.asarray(p,np.uint8)
def noise(s,seed):
    r=np.random.default_rng(seed).random((int(NX/s)+3,int(NY/s)+3)); a,b=X/s,Y/s; i,j=a.astype(int),b.astype(int); f,g=a-i,b-j; f=f*f*(3-2*f); g=g*g*(3-2*g)
    return (r[i,j]*(1-f)+r[i+1,j]*f)*(1-g)+(r[i,j+1]*(1-f)+r[i+1,j+1]*f)*g
def pick(n,p): # a tone may be a mixture (tuple) of codes: blades, 1 wide and 8 long
    i=np.clip((n*len(p)).astype(int),0,len(p)-1)
    if all(isinstance(t,int) for t in p): return u8(p)[i]
    o=np.zeros(i.shape,np.uint8)
    for j,t in enumerate(p): m=i==j; o[m]=t if isinstance(t,int) else u8(t)[(blade[m]*len(t)).astype(int)]
    return o
def grow(m,n=1):
    for _ in range(n): p=np.pad(m,1); m=m|p[2:,1:-1]|p[:-2,1:-1]|p[1:-1,2:]|p[1:-1,:-2]
    return m
ch=lambda l:l[int(rng.integers(len(l)))]
def bx(x0,x1,y0,y1,z0,z1,c): V[max(0,int(x0)):max(0,int(x1)),max(0,int(y0)):max(0,int(y1)),max(0,int(z0)):max(0,int(z1))]=c
n4,n9,n24,n60=noise(4,3),noise(9,1),noise(24,2),noise(60,4); chunk=np.random.default_rng(5).random((NX//4+1,NY//4+1))[XI//4,YI//4]; fine=np.random.default_rng(6).random((NX//2+1,NY//2+1))[XI//2,YI//2]
blade=np.random.default_rng(8).random((NX//8+2,NY))[(XI+YI*3%8)//8,YI]
# ---- colours
G1,DRY,TAN=C(10),C(330),C(19)
GRASS=[(G1,G1,DRY),(G1,DRY),(G1,G1,G1,G1,TAN,DRY),(G1,G1,G1,C(27),TAN)]; STEPPE=[(TAN,TAN,G1),(TAN,TAN,DRY,G1),(TAN,TAN,TAN,G1)]; DES=[(TAN,TAN,TAN,C(18)),(TAN,TAN,C(371)),(TAN,TAN,C(18))]; SAND=[TAN,TAN]
SEA=[C(321),C(321),(C(321),C(321),C(1))]; SHAL=[C(322),C(232)]; FOAM=C(15); RIV=[C(321),(C(321),C(321),C(321),C(322))]
EARTH=C(28); ROCK=[C(71),C(28),C(503)]; ROAD=[C(19),C(371)]; PAVE=[C(503),C(19)]
STONE=[C(503),C(503),C(503),C(503),C(71)]; BASE=[C(71),C(7),C(71)]; WALK=[C(503),C(503)]; CAP=C(15); FILLC=C(28)
CLAY=[C(371),C(424),C(371)]; CLAYT=C(19)
WOOD=C(86); WOOD2=C(422); BAMB=C(18); DARK=C(308); BLACK=C(0); WHITE=C(15); CREAM=C(15)
RED=C(4); RED2=C(216); GREEN=C(2); BLUE=C(1); GOLD=C(191,'#f2b632',.25); LAMP=C(18,'#ffd684',.9); LANT=C(123,'#ff4a2a',.9); FIRE=C(462,'#ff8a2a',1,'flicker')
RG=[C(72),C(8)]; RY=[C(180),C(424)]; RT=[C(378),C(2)]
# ---- the course of the wall: x, y, walkway, ground (half cells). A tower stands at each of the points
P=np.array([(127,250,44,16),(178,262,54,30),(226,298,88,66),(270,342,122,100),(322,350,146,124),(350,312,112,90),(372,272,78,46),(412,270,78,42),(452,270,78,44),(486,226,112,90),(518,176,144,122),(570,152,172,150),(618,186,142,120),(644,238,112,90),(682,282,78,54),(726,286,50,18),(764,262,40,4)],float)
def spline(p,n=160):
    q=np.vstack([2*p[0]-p[1],p,2*p[-1]-p[-2]]); o=[]
    for i in range(1,len(q)-2):
        a,b,c,d=q[i-1],q[i],q[i+1],q[i+2]; t=np.linspace(0,1,n,endpoint=False)[:,None]; o.append(.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3))
    return np.vstack(o+[q[-2:-1]])
S=spline(P[:,:2]); al=np.r_[0,np.cumsum(np.hypot(*np.diff(S,axis=0).T))]; ta=al[::160]; print('wall',round(al[-1]),'cells, towers',len(ta))
tan=np.gradient(S,axis=0); tan/=np.hypot(*tan.T)[:,None]; nor=np.c_[-tan[:,1],tan[:,0]]
def prof(v,flat):
    o=np.zeros(len(al))
    for i in range(len(ta)-1):
        m=(al>=ta[i])&(al<=ta[i+1]); o[m]=v[i]+(v[i+1]-v[i])*np.clip((al[m]-ta[i]-flat)/(ta[i+1]-ta[i]-2*flat),0,1)
    return o
wh=prof(P[:,2],11); wz=prof(UA(P[:,2]),11); gz=prof(P[:,3],4); d=np.zeros((NX,NY)); Wh=d.copy(); Wk=d.copy(); Al=d.copy(); Gs=d.copy()
for i in range(NX):
    dx,dy=i+.5-S[:,0][:,None],Y[i][None]-S[:,1][:,None]; q=dx*dx+dy*dy; k=q.argmin(0); a=np.arange(NY); d[i]=np.sqrt(q[k,a])*np.sign(dx[k,0]*nor[k,0]+dy[k,a]*nor[k,1]+1e-9); Wh[i]=wh[k]; Wk[i]=wz[k]; Al[i]=al[k]; w=1/(q[::5]+50)**1.6; Gs[i]=(w*gz[::5,None]).sum(0)/w.sum(0)
ad=np.abs(d); W=np.floor(Wk).astype(int)
# ---- ground, H in half cells
ss=lambda a,b,v:(lambda t:t*t*(3-2*t))(np.clip((v-a)/(b-a),0,1))
shore=718+16*(noise(70,11)-.5)+6*(noise(17,12)-.5)-14*ss(160,0,Y); es=shore-X; sea=es<0
des=1-ss(140,215,X+20*(n60-.5)); plain=des*(16+5*n24*ss(60,20,np.abs(Y-250)*0+30)*0+4*n60)+(1-des)*(20+10*ss(120,420,Y)*1.6+14*(n60-.4)*ss(30,140,Y))
dune=6*np.abs(np.sin((X+.6*Y+30*n60)/17))*n60*2; fortd=np.maximum(np.abs(X-85),np.abs(Y-250)); plain+=des*dune*ss(58,85,fortd); plain=np.where(fortd<58,16,plain)
eff=np.clip(ad-9,0,None)*(.65+.8*n24); fall=np.exp(-(eff/50)**1.2); H=plain+(Gs-plain)*fall+(14*(n24-.5)+7*(n9-.5))*np.clip(eff/25,0,1)*fall*np.clip((Gs-plain)/50,0,1)*2
def mount(x,y,rx,ry,h,sd):
    global H; r=np.hypot((X-x)/rx,(Y-y)/ry); H=np.maximum(H,plain+h*np.clip(1-r**1.05,0,None)*(.72+.5*noise(19,sd)))
mount(540,372,110,74,104,31); mount(640,402,90,66,88,32); mount(452,410,60,58,92,33); mount(330,436,70,46,62,34); mount(600,54,86,50,52,35); mount(490,96,46,46,36,36); mount(238,196,50,44,40,37); mount(196,420,54,40,28,39)
xr=392+12*np.sin(Y/40); rz=np.interp(Y,[0,150,220,320,440],[18,24,36,38,42]); rd=np.abs(X-xr); f=ss(62,40,np.maximum(np.abs(X-424),np.abs(Y-262)*.8)); H=H*(1-f)+42*f; H=np.minimum(H,rz+2+np.clip(rd-13,0,None)*1.25+np.clip(rd-13,0,None)**1.4*.05*ss(60,170,Y)); riv=(rd<9)&~sea; H=np.where(rd<13,rz+np.clip(rd-8,0,None)*.5,H); H[riv]=rz[riv]
H=np.where(es<70,np.minimum(H,10+np.clip(es,0,None)*.55+np.clip(es-22,0,None)*2.2),H); H[sea]=8
def road_(pts,w,flat=True):
    q=spline(np.array(pts,float),60); dd=np.full((NX,NY),1e9); zz=np.zeros((NX,NY)); hz=np.array([H[min(NX-1,max(0,int(a))),min(NY-1,max(0,int(b)))] for a,b in q]); kr=np.ones(41)/41; hz=np.convolve(np.pad(hz,20,mode='edge'),kr,'valid')
    for (a,b),h in zip(q,hz):
        x0,x1,y0,y1=max(0,int(a)-14),min(NX,int(a)+15),max(0,int(b)-14),min(NY,int(b)+15)
        if x0>=x1 or y0>=y1: continue
        s=(slice(x0,x1),slice(y0,y1)); r=np.hypot(X[s]-a,Y[s]-b); m=r<dd[s]; dd[s]=np.where(m,r,dd[s]); zz[s]=np.where(m,h,zz[s])
    t=ss(w+7,w,dd); return dd<w,t,zz
roads=np.zeros((NX,NY),bool)
for pts,w in(([(436,215),(434,170),(424,120),(430,70),(440,-4)],4.5),([(436,285),(438,330),(420,372),(410,444)],4),([(430,72),(340,62),(260,58),(180,80),(120,130),(85,180),(85,206)],3.5),([(85,180),(50,160),(-4,150)],3.5),([(430,72),(520,24),(600,14),(680,50)],3)):
    m,t,zz=road_(pts,w); H=np.where(riv|sea|(rd<11),H,H*(1-t)+zz*t); roads|=m
wallz=(ad<9); keep=wallz&~sea&~riv; H=np.where(keep&(H>Wh-7),Wh-7,H); near=(ad>=9)&(ad<20)&~sea; H=np.where(near&(H>Wh-6+(ad-9)),Wh-6+(ad-9),H)
ffl=fortd<56; H[ffl]=16; Lo=np.clip(np.round(H),3,180).astype(int); L=np.clip(UA(H),4,NZ-75)
gx,gy=np.gradient(Lo.astype(float)); steep=np.hypot(gx,gy)
bridge=roads&(rd<13); roads&=~riv
# ---- top colours
K=pick(n24*.5+n60*.2+chunk*.1+fine*.2,GRASS); north=ss(-6,6,d)*ss(300,340,Y)>.5; K=np.where((north&(X<370)|(n60*.6+n9*.4>.62)),pick(chunk*.5+n9*.5,STEPPE),K); K=np.where(des>.35+.3*(n9),pick(chunk*.35+n9*.65,DES),K)
K=np.where((steep>2.3+1.2*n9)&(des<.5),pick(chunk*.5+n9*.5,ROCK),K); K=np.where((es<20+7*n9),pick(n9*.6+chunk*.4,SAND),K)
K=np.where(sea,np.where(es>-9-7*n9,pick(n9,SHAL),pick(n24*.7+n4*.3,SEA)),K); K[sea&((es>-2.4)|((np.abs((es-6*n24)%27)<1)&(n9>.56)))]=FOAM; K[riv]=pick(n9,RIV)[riv]; K[riv&(n4>.86)]=FOAM; K[roads]=pick(fine,ROAD)[roads]
# fields in the plain in front
fl=(Y<150)&(X>150)&(steep<1.2)&~riv&~sea&~roads&(des<.4)&(es>30)&(rd>18); fx,fy=XI//30,YI//24; ft=np.random.default_rng(9).random((40,40))[fx,fy]; fm=fl&(ft<.62)&(XI%30>2)&(YI%24>2)
WHEAT=[C(14),C(424)]; RICE=[C(74),C(10)]; SOIL=C(84); K[fm]=np.where(ft<.24,pick(fine,WHEAT),np.where(ft<.44,np.where(YI%3==0,RIV[0],RICE[0]),np.where(XI%3==0,SOIL,RICE[1])))[fm]
# ---- solid ground, hollow below, on pillars
p=np.pad(L,1,mode='edge'); lo=np.minimum(np.minimum(p[2:,1:-1],p[:-2,1:-1]),np.minimum(p[1:-1,2:],p[1:-1,:-2])); bot=np.clip(np.minimum(lo,L)-4,0,None); edge=np.zeros((NX,NY),bool); edge[:2]=edge[-2:]=True; edge[:,:2]=edge[:,-2:]=True; bot[edge]=0; bot[(XI%24<2)&(YI%24<2)]=0
for z in range(int(L.max())):
    m=(z<L)&(z>=bot)
    if not m.any(): continue
    h=int(z*.8); c=np.where((L>75)|(steep>3),ROCK[(h//5)%3],EARTH).astype(np.uint8); c=np.where(des>.5,(TAN,C(371))[h//4%2],c); c=np.where((sea|riv)&(z>=L-4),SEA[0],c); c=np.where(edge&(z<L-4),np.where(h%14<5,ROCK[1],np.where(h%14<10,EARTH,ROCK[0])),c); c=np.where(z==L-1,K,c); V[:,:,z][m]=c[m]
occ=sea|riv|roads|bridge|(ad<13)|(fortd<54)|(np.maximum(np.abs(X-436),np.abs(Y-250)*.8)<36)|edge
blk=lambda z,k=0:np.random.default_rng(z//3*7+k).random((NX//4+3,NY//4+3))[(XI+(z//3%2)*2)//4,(YI+(z//3%2)*2)//4] # stones 3 layers high
# ---- the wall: grey stone below, brick above, battlements towards the north, a low parapet inside
span=(Al>1)&(X>127); hwz=lambda z:6.2+np.clip((Wk-12.5-z)/16.25,0,2.6)
for z in range(0,int(wz.max())+10):
    I=span&(ad<hwz(z))&(z>=np.minimum(L,bot+3)-1)&(z<W)
    if I.any(): c=np.where(z<L+9,pick(blk(z,1),BASE),pick(blk(z,1),STONE)); c=np.where(ad<hwz(z)-2.2,FILLC,c); c=np.where(z==W-1,pick(fine,WALK),c); V[:,:,z][I]=c[I]
    I=span&(ad<6.4)&(ad>=4.7)&(z>=W); out=d>0; mer=np.floor(Al/2.5)%2==0; hi=np.where(out,np.where(mer,8,4),4); I&=z<W+hi; c=np.where(z==W+hi-1,CAP,np.where(out&(z==W+1)&~mer,DARK,pick(blk(z,1),STONE))); V[:,:,z][I]=c[I]
for x0 in(-5,5): # the river runs through two arches
    m=(np.abs(X-xr-x0)<4)&(ad<10)&(Y>255)&(Y<286); top=(rz+13)*1.25+np.sqrt(np.clip(16-(X-xr-x0)**2,0,None))*2.5
    for z in range(U(30),U(64)): V[:,:,z][m&(z>=L)&(z<top)]=0
    I,J=np.nonzero(m); V[I,J,L[I,J]-1]=RIV[0]
# ---- roofs and halls in the Chinese way
def roof(x0,x1,y0,y1,z,cols,ridge=None,rise=1.):
    x0,x1,y0,y1=map(int,(x0,x1,y0,y1)); k=0
    while True: # two layers of eaves, or the edge would hang on nothing; then the slope of before
        h=k*.8; i=0 if k<2 else int(1.7*h if h<2 else 3.4+(h-2)*rise); a,b,c_,e=x0+i,x1-i,y0+i,y1-i
        if b-a<2 or e-c_<2: break
        bx(a,b,c_,e,z+k,z+k+1,cols[0] if cols is RT else cols[(int(h)//2)%len(cols)]); k+=1 # two greens in turn would be loud: the second one is for the ridge
    for sx,sy in((0,0),(0,1),(1,0),(1,1)): # the corners turn up
        for h,n in((2,4),(3,2)):
            a=x0 if sx==0 else x1-n; c_=y0 if sy==0 else y1-n; bx(a,a+n,y0 if sy==0 else y1-1,y0+1 if sy==0 else y1,z+h,z+h+1,cols[0]); bx(x0 if sx==0 else x1-1,x0+1 if sx==0 else x1,c_,c_+n,z+h,z+h+1,cols[0])
        bx(x0 if sx==0 else x1-1,x0+1 if sx==0 else x1,y0 if sy==0 else y1-1,y0+1 if sy==0 else y1,z+4,z+5,GOLD)
    if ridge:
        if x1-x0>=y1-y0: m=(y0+y1)//2; h=(y1-y0)//2-2; bx(x0+h,x1-h,m-1,m+1,z+k,z+k+1,ridge); bx(x0+h,x0+h+1,m-1,m+1,z+k+1,z+k+4,ridge); bx(x1-h-1,x1-h,m-1,m+1,z+k+1,z+k+4,ridge)
        else: m=(x0+x1)//2; h=(x1-x0)//2-2; bx(m-1,m+1,y0+h,y1-h,z+k,z+k+1,ridge); bx(m-1,m+1,y0+h,y0+h+1,z+k+1,z+k+4,ridge); bx(m-1,m+1,y1-h-1,y1-h,z+k+1,z+k+4,ridge)
    return z+k
def hall(x0,x1,y0,y1,z,cols,st=1,h=10,base=2): # h and base in half cells
    w1=U(h-3); h=U(h); base=U(base)
    if base: bx(x0-2,x1+2,y0-2,y1+2,z,z+base,PAVE[0]); z+=base
    for s in range(st):
        n=2 if y1-y0>5 else 1; bx(x0+2,x1-2,y0+n,y1-n,z,z+h-2,RED2); bx(x0+3,x1-3,y0+3,y1-3,z,z+h-2,0)
        for yy in(y0+n,y1-n-1):
            for i in range(x0+4,x1-5,4): bx(i,i+2,yy,yy+1,z+3,z+w1,LAMP if (i//4)%2 else CREAM)
        for xx in(x0+2,x1-3):
            for j in range(y0+4,y1-5,4): bx(xx,xx+1,j,j+2,z+3,z+w1,LAMP if (j//4)%2 else CREAM)
        for i in sorted({*range(x0,x1-1,5),x1-1}): bx(i,i+1,y0,y0+1,z,z+h-2,RED); bx(i,i+1,y1-1,y1,z,z+h-2,RED)
        for j in sorted({*range(y0,y1-1,5),y1-1}): bx(x0,x0+1,j,j+1,z,z+h-2,RED); bx(x1-1,x1,j,j+1,z,z+h-2,RED)
        bx(x0,x1,y0,y1,z+h-2,z+h-1,GREEN); bx(x0,x1,y0,y1,z+h-1,z+h,GOLD if s==st-1 else BLUE)
        if s<st-1:
            bx(x0-3,x1+3,y0-3,y1+3,z+h,z+h+2,cols[0]); bx(x0-1,x1+1,y0-1,y1+1,z+h+2,z+h+3,cols[1]); bx(x0+1,x1-1,y0+1,y1-1,z+h+3,z+h+4,cols[0])
            for a in(x0-3,x1+2):
                for b in(y0-3,y1+2): bx(a,a+1,b,b+1,z+h+2,z+h+4,GOLD)
            z+=h+4; x0+=3; x1-=3; y0+=3; y1-=3
    return roof(x0-3,x1+3,y0-3,y1+3,z+h,cols,GOLD if cols is RY else cols[1])
def block(x0,x1,y0,y1,z0,z1,stone,base=6,slope=0,k=2): # z0, z1, base in half cells
    z0,z1,base=U(z0),U(z1),U(base)
    for z in range(z0,z1):
        o=int(slope*(1-(z-z0)/(z1-z0))+.5); s=(slice(x0-o,x1+o),slice(y0-o,y1+o)); a=np.minimum(np.minimum(X[s]-x0+o,x1+o-X[s]),np.minimum(Y[s]-y0+o,y1+o-Y[s])); c=np.where(z<z0+base,pick(blk(z,k)[s],BASE if stone is STONE else stone),pick(blk(z,k)[s],stone)); c=np.where(a>2.5,FILLC,c); V[:,:,z][s]=c.astype(np.uint8)
    bx(x0,x1,y0,y1,z1-1,z1,WALK[0])
def crenel(x0,x1,y0,y1,z,c,cap,sides='nsew'):
    for i in range(x0,x1):
        h=6 if ((i-x0)//2)%2==0 else 3
        for q,yy in(('s',y0),('n',y1-1)):
            if q in sides: bx(i,i+1,yy,yy+1,z,z+h-1,c); bx(i,i+1,yy,yy+1,z+h-1,z+h,cap)
    for j in range(y0,y1):
        h=6 if ((j-y0)//2)%2==0 else 3
        for q,xx in(('w',x0),('e',x1-1)):
            if q in sides: bx(xx,xx+1,j,j+1,z,z+h-1,c); bx(xx,xx+1,j,j+1,z+h-1,z+h,cap)
def flag(x,y,z,c,n=14): bx(x,x+1,y,y+1,z,z+U(n),WOOD); bx(x+1,x+7,y,y+1,z+U(n-6),z+U(n-1),c); bx(x+1,x+7,y,y+1,z+U(n-4),z+U(n-4)+1,GOLD)
# ---- watchtowers
beacons=[]
HUT={2,4,9,11,14}; BUILD=13
def tower(i):
    x,y,w,g=P[i]; x,y,w=int(x),int(y),U(w); r=10; z0=int(min(L[x-r-1:x+r+1,y-r-1:y+r+1].min(),bot[x-r-1:x+r+1,y-r-1:y+r+1].min()+3)); half=i==BUILD; top=w+(11 if half else 26)
    for z in range(z0,top):
        o=r+(1 if z<w-13 else 0); s=(slice(x-o,x+o),slice(y-o,y+o)); a=o-np.maximum(np.abs(X[s]-x),np.abs(Y[s]-y)); v=V[:,:,z][s]; c=pick(blk(z,3)[s],BASE if z<w-18 else STONE)
        if z<w: m=np.ones_like(a,bool); c=np.where(a>2.5,FILLC,c)
        elif z>=top-2 and not half: m=np.ones_like(a,bool); c[:]=WALK[0] if z==top-1 else STONE[1]
        else: m=a<2.2; v[~m]=0
        if z==w-1: c[:]=WALK[1]
        if half and z>w+1: m&=(z-w)*.8<3+8*np.random.default_rng(i).random((8,8))[XI[s]//3%8,YI[s]//3%8]
        v[m]=c[m]
        if w<=z<w+9: # doors where the walkway comes in
            q=(np.abs(d[s])<(2.6 if z<w+6 else 1.6))&(a<2.2); v[q]=0
    if half: return
    lit=lambda k:LAMP if k%2==0 else DARK
    for k,o in enumerate((-6,-1,4)): # windows with arches
        for a,b,e,f in((x+o,x+o+2,y-r,y-r+1),(x+o,x+o+2,y+r-1,y+r),(x-r,x-r+1,y+o,y+o+2),(x+r-1,x+r,y+o,y+o+2)):
            if (V[a:b,e:f,w+11]>0).all(): bx(a,b,e,f,w+11,w+16,lit(k)); bx(a-(b-a>1),b+(b-a>1),e-(f-e>1),f+(f-e>1),w+16,w+17,CAP)
    bx(x-r-1,x+r+1,y-r-1,y+r+1,top-4,top-2,CAP); crenel(x-r,x+r,y-r,y+r,top,STONE[2],CAP)
    if i in HUT: roof(x-7,x+7,y-6,y+6,top+9,RG,RG[0]); bx(x-5,x+5,y-4,y+4,top,top+8,RED2); bx(x-4,x+4,y-3,y+3,top,top+8,0); bx(x-5,x+5,y-4,y+4,top+8,top+9,GREEN); [bx(x+o,x+o+2,yy,yy+1,top+1,top+6,LAMP) for o in(-4,-1,2) for yy in(y-4,y+3)]
    else: bx(x-2,x+2,y-2,y+2,top,top+4,BASE[2]); bx(x-2,x+2,y-2,y+2,top+4,top+5,BLACK); beacons.append([x,y,top+5])
    flag(x-8,y-8,top,RED if i%2 else GOLD)
for i in [1,2,3,4,5,6,9,10,11,12,13,14,15]: tower(i)
# the dragon's head: a bastion in the sea with a pavilion
x,y=764,262; block(x-13,x+13,y-13,y+13,6,42,STONE,14,2); crenel(x-13,x+13,y-13,y+13,U(42),STONE[2],CAP); bx(x-13,x-12,y-4,y+6,U(42),U(50),0); hall(x-8,x+8,y-8,y+8,U(42),RG,2,9,1); occ[x-20:,y-20:y+20]=True
# ---- the fort in the desert
def rect(x0,x1,y0,y1,z0,z1,t,cols,cap,walk=True):
    z0,z1=U(z0),U(z1); q=np.minimum(np.minimum(X-x0,x1-X),np.minimum(Y-y0,y1-Y))
    for z in range(z0,z1):
        o=-2*(1-(z-z0)/(z1-z0)); m=(q>o)&(q<t); c=np.full((NX,NY),cols[(z//4)%len(cols)],np.uint8) if cols is CLAY else pick(blk(z,5),cols); c=np.where((q>1.5)&(q<t-1.5),FILLC,c); c=np.where(z==z1-1,cap,c); V[:,:,z][m]=c[m]
    al2=np.where(np.minimum(X-x0,x1-X)<np.minimum(Y-y0,y1-Y),YI,XI)
    for z in range(z1,z1+6): m=(q>0)&(q<1)&(z<z1+np.where((al2//2)%2==0,6,3)); V[:,:,z][m]=cap
    m=(q<t)&(q>t-1)&(z1<NZ); V[:,:,z1][m]=cap
F0,F1,G0,G1=40,130,205,295; rect(F0,F1,G0,G1,16,44,9,CLAY,CLAYT)
def gate(cx,y0,y1,z0,h,w=4,face=True):
    for i in range(cx-w,cx+w): t=int((h+math.sqrt(max(0,w*w-(i+.5-cx)**2))*1.6)*1.25); bx(i,i+1,y0,y1,U(z0),U(z0)+t,0)
for cx,cy in((44,209),(126,209),(44,291),(126,291)): block(cx-8,cx+8,cy-8,cy+8,14,50,CLAY,0); crenel(cx-8,cx+8,cy-8,cy+8,U(50),CLAY[2],CLAYT); roof(cx-6,cx+6,cy-6,cy+6,U(57),RG,RG[0]); bx(cx-4,cx+4,cy-4,cy+4,U(50),U(57),RED2); bx(cx-3,cx+3,cy-3,cy+3,U(50),U(57)-1,0); [bx(cx+o,cx+o+1,yy,yy+1,U(52),U(55),LAMP) for o in(-2,1) for yy in(cy-4,cy+3)]
block(68,102,200,222,14,46,CLAY,0); crenel(68,102,200,222,U(46),CLAY[2],CLAYT); gate(85,196,226,16,10); hall(73,97,204,218,U(46),RY,3,9,1)
block(68,102,280,300,14,46,CLAY,0); crenel(68,102,280,300,U(46),CLAY[2],CLAYT); gate(85,276,304,16,10); hall(73,97,283,297,U(46),RY,3,9,1)
hall(70,100,252,268,U(16),RY,2,10); 
for a,b in((54,232),(54,250),(54,268),(108,232),(108,250),(108,268)): hall(a,a+10,b,b+12,U(16),RG,1,7,0)
flag(69,203,U(46),RED,20); flag(100,203,U(46),RED,20)
# ---- the pass: gate tower with a hall of two storeys, a yard in front
bx(404,468,214,300,U(42),U(90),0); m=(XI>=404)&(XI<468)&(YI>=214)&(YI<300)
for z in range(U(38),U(42)): V[404:468,214:300,z]=np.where(z==U(42)-1,pick(fine,PAVE),FILLC)[404:468,214:300]
for z in range(U(40),U(P[7,2])): # the wall itself again on both sides of the block
    I=m&(ad<hwz(z)); c=np.where(z<U(48),pick(blk(z,1),BASE),pick(blk(z,1),STONE)); c=np.where(ad<hwz(z)-2.2,FILLC,c); c=np.where(z==U(78)-1,WALK[0],c); I&=(X>462)|(X<410); V[:,:,z][I]=c[I]
for z in range(U(78),U(78)+8): I=m&((X>462)|(X<410))&(ad<6.4)&(ad>=4.7)&(z<U(78)+np.where(d>0,np.where(np.floor(Al/2.5)%2==0,8,4),4)); V[:,:,z][I]=STONE[2]
block(410,462,256,284,40,78,STONE,8,1); crenel(410,462,256,284,U(78),STONE[2],CAP,'ns'); gate(436,250,290,42,14,5); bx(426,446,255,258,U(66),U(72),BLUE); bx(427,445,255,256,U(66)+1,U(72)-1,GOLD); hall(417,455,262,278,U(78),RT,3,11,2)
q=np.minimum(np.minimum(X-404,468-X),Y-214)
for z in range(U(40),U(64)): I=m&(q<6)&(Y<258); c=pick(blk(z,6),BASE if z<U(46) else STONE); c=np.where((q>1.5)&(q<4.5),FILLC,c); c=np.where(z==U(64)-1,WALK[0],c); V[:,:,z][I]=c[I]
al2=np.where(np.minimum(X-404,468-X)<Y-214,YI,XI)
for z in range(U(64),U(64)+6): I=m&(q<1)&(Y<256)&(z<U(64)+np.where((al2//2)%2==0,6,3)); V[:,:,z][I]=CAP
block(424,448,210,224,38,66,STONE,8); crenel(424,448,210,224,U(66),STONE[2],CAP,'ns'); gate(436,206,228,42,9,4); hall(427,445,212,222,U(66),RT,1,9,1)
hall(412,426,232,248,U(42),RT,1,8,1); hall(446,460,232,248,U(42),RT,1,8,1)
for x in(429,442): bx(x,x+2,226,228,U(42),U(45),BASE[0]); bx(x,x+2,226,228,U(45),U(47),GOLD)
# ---- bridges over the river, the pagoda, halls
def bridgeat(x0,x1,cy,w=5):
    zb=int(max(L[x0-1,cy],L[x1+1,cy]))
    for i in range(x0,x1):
        t=(i-x0+.5)/(x1-x0)*2-1; h=int(round(zb+8.75*(1-t*t))); u=int((rz[0,cy]+9*(1-(t*1.35)**2))*1.25) if abs(t)<.74 else 0; u=min(u,h-3); bx(i,i+1,cy-w,cy+w,max(u,int(L[i,cy-w:cy+w].min())-1),h,PAVE[0]); bx(i,i+1,cy-w,cy+w,h-1,h,PAVE[i%2]); bx(i,i+1,cy-w,cy-w+1,h,h+(4 if i%3==0 else 2),CAP); bx(i,i+1,cy+w-1,cy+w,h,h+(4 if i%3==0 else 2),CAP)
c=int(xr[0,67]); bridgeat(c-17,c+17,67); 
def pagoda(x,y,n=7):
    z=int(L[x-14:x+14,y-14:y+14].max()); bx(x-14,x+14,y-14,y+14,int(L[x-14:x+14,y-14:y+14].min())-1,z+4,PAVE[1]); occ[x-20:x+20,y-20:y+20]=True; z+=4; s=(slice(x-16,x+16),slice(y-16,y+16)); a,b=np.abs(X[s]-x),np.abs(Y[s]-y); o=np.maximum(np.maximum(a,b),(a+b)*.72)
    for k in range(n):
        r=10-k
        for h in range(11):
            m=(o<r)&(o>=r-2.2); c=np.full(o.shape,CREAM if k%2 else WHITE,np.uint8); c[(np.minimum(a,b)<1.1)&(h>2)&(h<8)]=LAMP; c[(np.abs(a-b)<1.6)]=RED; 
            if h==10: m=o<r; c[:]=GREEN
            V[:,:,z+h][s][m]=c[m]
        for h,(e,cc) in enumerate(((3.4,RT[0]),(3.4,RT[0]),(2,RT[1]),(.4,RT[0]))): m=o<r+e; V[:,:,z+11+h][s][m]=cc
        m=(o<r+3.4)&(o>=r+2.4)&(np.abs(a-b)<1.6); V[:,:,z+13][s][m]=RT[0]; V[:,:,z+14][s][m&(o>=r+2.8)]=GOLD
        z+=15
    for r,h in((3,3),(2,3),(1,13)): bx(x-r,x+r,y-r,y+r,z,z+h,GOLD); z+=h
pagoda(238,196)
def things(x,y,z,r,h,v=V): s=(slice(x-r,x+r+1),slice(y-r,y+r+1)); return ((v[s][:,:,z:z+h]>0)&(np.arange(z,z+h)>=L[s][:,:,None])).any() # what stands there, the ground does not count
free=lambda x,y,z,zo,r=1,h=6:Lo[x-r:x+r+1,y-r:y+r+1].max()<=zo and not things(x,y,z,r,h) # zo: z in half cells
# ---- trees
O=np.zeros((NX,NY,240),bool) # the trees in half cells: whether two of them would touch is asked there, so that the same ones grow as before
def tree(x,y,z,zo,kind,cc):
    if kind==0: # pine
        h=int(rng.integers(11,17)); n=U(h); lay=lambda q:0 if q<2 else 1 if q<6 else 2; old=[(k,lay(h-k)) for k in range(3,h+1)]; new=[(k,lay(h-k*.8)) for k in range(4,n+1)]
    else:
        h=int(rng.integers(3,5)); n=U(h); R=(1,2,2,2,2,2,1,1); old=[(h+k,q) for k,q in enumerate(R)]; new=[(n+k,R[int((k+.5)*.8)]) for k in range(10)]
    V[x,y,z:z+n]=WOOD; O[x,y,zo:zo+h]=True
    for v,z0,l,c in((V,z,new,cc),(O,zo,old,True)):
        for k,rr in l:
            for a in range(-rr,rr+1):
                for b in range(-rr,rr+1):
                    if abs(a)+abs(b)<=rr+(rr>1): v[x+a,y+b,z0+k]=c
PINE=[C(2),C(288),C(2)]; LEAF=[C(10),C(10)]; AUT=[C(462),C(402),C(191),C(4)]
def trees_():
    std=V.copy()
    n=0; den=.0; I,J=np.nonzero(~occ&~fm&(es>26)&(des<.25)&(X>4)&(X<NX-4)&(Y>4)&(Y<NY-4)&(steep<5)); pr=(.02+.13*ss(.35,.75,n24*.6+n9*.4))*np.where(Lo>44,1,.45)*np.where(north&(X<330)&(Y>385),.12,1)*TD
    r=rng.random(len(I)); au=noise(38,77)
    for k in rng.permutation(np.nonzero(r<pr[I,J])[0]):
        i,j=int(I[k]),int(J[k])
        if occ[i-1:i+2,j-1:j+2].any(): continue
        z=int(L[i,j]); hi=int(Lo[i-2:i+3,j-2:j+3].max())
        if hi-Lo[i,j]>3 or O[i-2:i+3,j-2:j+3,Lo[i,j]+3:Lo[i,j]+15].any() or things(i,j,z+4,2,15,std): continue
        u=au[i,j]+.25*(rng.random()-.5); kd=0 if rng.random()<.45+.2*(Lo[i,j]>110) else 1; tree(i,j,z,int(Lo[i,j]),kd,ch(PINE) if kd==0 else (ch(AUT) if u>.5 else ch(LEAF))); occ[i-1:i+2,j-1:j+2]=True; n+=1
    return n
# ---- houses of the villages
def house(x,y,w,dd):
    if x<4 or y<4 or x+w>NX-4 or y+dd>NY-4: return False
    s=(slice(x-3,x+w+3),slice(y-3,y+dd+3)); f=L[s]
    if occ[s].any() or Lo[s].max()-Lo[s].min()>5: return False
    z=int(f.max()); bx(x,x+w,y,y+dd,int(f.min())-1,z,BASE[1]); c=ch([CREAM,WHITE,CLAYT]); bx(x,x+w,y,y+dd,z,z+9,c); bx(x+1,x+w-1,y+1,y+dd-1,z,z+9,0); bx(x,x+w,y,y+dd,z+8,z+9,WOOD)
    for i in range(x+2,x+w-2,4): bx(i,i+2,y,y+1,z+3,z+6,LAMP if rng.random()<.5 else DARK); bx(i,i+2,y+dd-1,y+dd,z+3,z+6,DARK)
    bx(x+w//2,x+w//2+2,y,y+1,z,z+6,RED2); roof(x-2,x+w+2,y-2,y+dd+2,z+9,RG,RG[0]); occ[s]=True; return True
nh=0
for (cx,cy,rad,n) in((330,92,62,34),(484,48,44,18),(690,92,40,12),(200,110,30,8)):
    for _ in range(900):
        if n<=0: break
        a,b=rng.normal(0,.5,2)*rad; w,dd=(int(rng.integers(12,18)),int(rng.integers(9,12))) if rng.random()<.6 else (int(rng.integers(9,12)),int(rng.integers(12,17)))
        if house(int(cx+a),int(cy+b),w,dd): n-=1; nh+=1
drawn('houses')
# ---- people and animals
SHIRT=[C(c) for c in(15,508,213,180,10,218)]; SKIN=C(371); HAIR=C(308); STEEL=C(151); CAMEL=[C(509),C(84)]
def man(x,y,z,s=None,hat=None): V[x,y,z:z+3]=s or ch(SHIRT); V[x,y,z+3]=SKIN; V[x,y,z+4]=hat or HAIR
def horse(x,y,f,c,rider=None):
    z=int(L[x-3:x+4,y].max()); 
    if Lo[x-3:x+4,y].min()<Lo[x-3:x+4,y].max()-2 or not free(x,y,z,Lo[x-3:x+4,y].max(),4,11): return
    for a in(-2,2): bx(x+a,x+a+1,y,y+1,L[x+a,y],z+3,c)
    bx(x-2,x+3,y,y+1,z+3,z+5,c); bx(x+f*3,x+f*3+1,y,y+1,z+4,z+8,c)
    if rider: V[x,y,z+5:z+8]=rider; V[x,y,z+8]=SKIN; V[x,y,z+9]=ch([RED,STEEL,WOOD])
def camel(x,y,f,k):
    z=int(L[x-4:x+5,y-1:y+1].max()); c=CAMEL[k%2]
    for a in range(-4,5): 
        for b in(-1,0): V[x+a,y+b,L[x+a,y+b]:z]=TAN
    for a in(-3,2):
        for b in(-1,0): V[x+a,y+b,z:z+5]=c
    bx(x-3,x+3,y-1,y+1,z+5,z+8,c); bx(x-2,x-1,y-1,y+1,z+8,z+10,c); bx(x+1,x+2,y-1,y+1,z+8,z+10,c); bx(x-1,x+1,y-1,y+1,z+8,z+11,ch([RED,BLUE,GOLD,GREEN])); xh=x+f*4-(f<0)+(f<0); bx(xh,xh+1,y-1,y+1,z+6,z+13,c); xh+=f; bx(xh,xh+1,y-1,y+1,z+10,z+13,c)
for k in range(9): 
    x=20+k*15; yy=172 if x>60 else 164; bad=[j for j in range(120,200) if roads[x,j]]; 
    if bad: camel(x,int(np.mean(bad)),-1,k); man(x-7 if x>9 else x+7,int(np.mean(bad)),int(L[x-7 if x>9 else x+7,int(np.mean(bad))]),ch(SHIRT),WHITE)
yurts=0
for _ in range(500):
    x,y=int(rng.integers(130,345)),int(rng.integers(385,430)); s=(slice(x-8,x+8),slice(y-8,y+8)); f=L[s]
    if yurts>=11 or occ[s].any() or Lo[s].max()-Lo[s].min()>7 or d[x,y]<25: continue
    z=int(f.max()); r=np.hypot(X[s]-x,Y[s]-y); 
    for i in range(16):
        for j in range(16):
            if r[i,j]<6: V[x-8+i,y-8+j,f[i,j]:z]=EARTH
    for h,rr in enumerate((6,6,6,6,6,6,6,5.4,4.6,3.6,2.2)): 
        m=(r<rr)&((r>=rr-2.6)|(h>5)); V[:,:,z+h][s][m]=RED if h==5 else WHITE if h!=10 else WOOD
    bx(x-1,x+1,y-6,y-5,z,z+5,BLUE); occ[s]=True; yurts+=1
for _ in range(110):
    x,y=int(rng.integers(130,360)),int(rng.integers(372,432))
    if d[x,y]>22 and not occ[x-4:x+5,y-1:y+2].any(): horse(x,y,int(rng.choice([-1,1])),ch([WOOD,WOOD2,BLACK,WHITE,CAMEL[0]]),ch(SHIRT) if rng.random()<.6 else None); occ[x-4:x+5,y-1:y+2]=True
drawn('animals')
# ---- the building site: bamboo scaffolding, stones, carriers
x,y,w,g=P[BUILD].astype(int); w=U(w); r=14
planks=[w+U(h*11-26) for h in range(1,4)]
for z in planks: # floors of the scaffolding
    for i in range(x-r,x+r+1):
        for j in range(y-r,y+r+1):
            a=max(abs(i-x),abs(j-y))
            if a>=11 and a<=r and L[i,j]<=z and V[i,j,z]==0 and abs(d[i,j])>8: V[i,j,max(L[i,j],z-1):z+1]=WOOD2 # two layers: the lower one binds them to the poles
for i in range(-r,r+1,4):
    for a,b in((x+i,y-r),(x+i,y+r),(x-r,y+i),(x+r,y+i)):
        if abs(d[a,b])>8:
            V[a,b,L[a,b]:w+20]=BAMB
            for z in planks:
                if z>L[a,b]: V[a,b,z-1:z+1]=WOOD2 # the planks lie on the poles
occ[x-18:x+19,y-18:y+19]=True
bx(x-2,x,y-2,y,w,w+33,WOOD); bx(x-14,x+4,y-2,y,w+33,w+35,WOOD); V[x-13,y-1,w+15:w+33]=BAMB; bx(x-15,x-11,y-3,y+1,w+10,w+15,STONE[2]) # a crane
site=(np.hypot(X-668,Y-206)<40)&(d<-10)&(steep<4)&~occ; I,J=np.nonzero(site); nn=0
for k in rng.permutation(len(I))[:420]:
    i,j=int(I[k]),int(J[k]); z=int(L[i,j])
    if occ[i,j] or not free(i,j,z,Lo[i,j],0,8): continue
    man(i,j,z,ch(SHIRT),BAMB); nn+=1; occ[i-1:i+2,j-1:j+2]=True
    if rng.random()<.45: V[i,j,z+5:z+8]=STONE[2]
for _ in range(60):
    i,j=int(rng.integers(630,706)),int(rng.integers(168,246))
    if site[i,j] and not occ[i-2:i+3,j-2:j+3].any() and Lo[i-2:i+3,j-2:j+3].max()-Lo[i-2:i+3,j-2:j+3].min()<4:
        z=int(L[i-2:i+3,j-2:j+3].min()); zz=int(L[i-2:i+3,j-2:j+3].max()); bx(i-2,i+2,j-2,j+2,z,zz+3,STONE[0]); bx(i-1,i+1,j-1,j+1,zz+3,zz+5,STONE[2]); occ[i-3:i+4,j-3:j+4]=True
drawn('site')
TD=9.; nt=trees_(); drawn('trees')
# soldiers on the wall, lanterns on the parapet, walkers on the roads
ns=0
for s_ in np.arange(24,al[-1]-16,2.2):
    if np.abs(ta-s_).min()<13: continue
    k=int(np.searchsorted(al,s_))
    if rng.random()<.42:
        o=rng.uniform(-3,3); i,j=(S[k]+nor[k]*o).astype(int); z=int(W[i,j])
        if V[i,j,z-1] and free(i,j,z,Lo[i,j]+99,0,6) and abs(d[i,j])<3.6: V[i,j,z:z+3]=RED if ns%3 else BLUE; V[i,j,z+3]=SKIN; V[i,j,z+4]=STEEL; V[i,j,z+5]=GOLD if ns%7==0 else STEEL; ns+=1
for s_ in np.arange(20,al[-1]-14,11):
    if np.abs(ta-s_).min()<12: continue
    k=int(np.searchsorted(al,s_)); i,j=(S[k]-nor[k]*5.5).astype(int); z=NZ-1-int((V[i,j,::-1]>0).argmax())+1
    if z<=W[i,j]+5: V[i,j,z:z+4]=WOOD; V[i,j,z+4:z+6]=LANT
I,J=np.nonzero(roads|((X>408)&(X<464)&(Y>224)&(Y<254))|((fortd<34))); np_=0
for k in rng.permutation(len(I))[:900]:
    i,j=int(I[k]),int(J[k])
    if i<3 or j<3 or j>NY-4: continue
    z=U(42) if 404<=i<468 and 214<=j<300 else int(L[i,j])
    if V[i,j,z-1] and free(i,j,z,42 if 404<=i<468 and 214<=j<300 else Lo[i,j],1,6): man(i,j,z,None,BAMB if rng.random()<.4 else None); np_+=1
drawn('people')
# crops and tufts
r1=np.random.default_rng(77).random((NX,NY)); I,J=np.nonzero(fm&(ft<.24)&(r1<.4)&~edge)
for i,j in zip(I,J):
    if V[i,j,L[i,j]]==0 and not occ[i,j]: V[i,j,L[i,j]:L[i,j]+2]=WHEAT[int(r1[i,j]*99)%2]
CUT=U(P[:,2].max())+24 # a build may be 256 layers high: what stands on the highest tower gets one of its own
if __name__=='__main__':
    V.transpose(2,1,0).tofile('v.raw'); json.dump(dict(pal=PAL,dim=[NX,NY,NZ],beacons=beacons,cut=CUT,path=[[*map(float,S[k]),float(wz[k])] for k in range(0,len(S),20)],towers=P.tolist()),open('meta.json','w'))
    print('voxels',int((V>0).sum()),'colours',len(PAL)-1,'trees',nt,'houses',nh,'yurts',yurts,'soldiers',ns,'site',nn,'walkers',np_,'top',int(np.nonzero(V.any((0,1)))[0].max()),'Lmax',int(L.max()))
