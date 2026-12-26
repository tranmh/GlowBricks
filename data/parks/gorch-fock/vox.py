# Gorch Fock (1958), 8 cells per metre, 20 layers per metre (a layer is 0.4 of a cell high). Metres everywhere: x to port, y from the stem to the stern, z up from the keel.
# Two volumes: the hull with everything on deck, and the rig above layer CUT.
# Colours are LDraw codes. Lights keep a free colour of their own.
import numpy as np, json, glob, math
from PIL import Image, ImageDraw, ImageFont
S=8; L=20; X0,Y0=-12.5,-9.5; NX,NY,NZ=200,744,1025; CUT=176; WL=5.2
HV=np.zeros((NX,NY,NZ),np.uint8); RV=np.zeros((NX,NY,NZ),np.uint8); PAL=[None]
def C(c,light=None,glow=0):
    k=dict(color=c)
    if glow:k['glowColor']=light;k['glow']=glow
    if k not in PAL:PAL.append(k)
    return PAL.index(k)
def line(c): PAL.append(dict(color=c)); return len(PAL)-1 # an entry of its own: build.mjs lays these thin lines differently from planks and walls of the same code
WHITE=C(15); WHITE2=C(151); RED=C(216); RED2=C(320); BLACK=C(0); GOLD=C(191,'#f2b632',.12); BUFF=C(424); BUFF2=C(509)
TEAK=[C(509),C(84),C(371)]; WOOD=C(484); WOOD2=C(84); CAP=C(422); LAMP=C(18,'#ffe09a',.9); PORT=C(18,'#ffd98a',.65); IRON=[C(72),C(72),C(8)]
SAIL=[C(15)]*2; SEAM=line(503); TAR=C(423); HEMP=line(371); GREY=C(71); STEEL=C(7); GREEN=C(2); NAVY=C(272); SKIN=C(78); ORANGE=C(366); INNER=C(15); INNER2=C(503); BLUE=C(1); FRED=C(4); FGOLD=C(14); BRASS=C(424,'#dba63a',.1); GLASS=C(9,'#9fd0e6',.15); BED=C(213); NAVR=C(123,'#ff3a2e',.9); NAVG=C(10,'#35e06a',.9)
def box(x0,x1,y0,y1,z0,z1):
    a=[max(0,round((x0-X0)*S)),min(NX,round((x1-X0)*S)),max(0,round((y0-Y0)*S)),min(NY,round((y1-Y0)*S)),max(0,round(z0*L)),min(NZ,round(z1*L))]
    return (slice(a[0],a[1]),slice(a[2],a[3]),slice(a[4],a[5])),((np.arange(a[0],a[1])+.5)/S+X0)[:,None,None],((np.arange(a[2],a[3])+.5)/S+Y0)[None,:,None],((np.arange(a[4],a[5])+.5)/L)[None,None,:]
def put(V,s,m,c,only=None):
    v=V[s]; m=np.broadcast_to(m,v.shape)
    if only=='empty': m=m&(v==0)
    if only=='full': m=m&(v>0)
    v[m]=np.broadcast_to(c,v.shape)[m]
def bx(V,x0,x1,y0,y1,z0,z1,c,only=None): put(V,box(x0,x1,y0,y1,z0,z1)[0],True,c,only)
def ell(V,x,y,z,rx,ry,rz,c,only=None):
    s,X,Y,Z=box(x-rx-.2,x+rx+.2,y-ry-.2,y+ry+.2,z-rz-.2,z+rz+.2); put(V,s,((X-x)/rx)**2+((Y-y)/ry)**2+((Z-z)/rz)**2<1,c,only)
def cyl(V,x,y,r,z0,z1,c,r1=None):
    r1=r if r1 is None else r1; q=max(r,r1); s,X,Y,Z=box(x-q-.2,x+q+.2,y-q-.2,y+q+.2,z0,z1); put(V,s,(X-x)**2+(Y-y)**2<(r+(r1-r)*(Z-z0)/(z1-z0))**2,c)
def spar(V,p,q,r,c,r1=None): # round pole in any direction
    p,q=np.array(p,float),np.array(q,float); r1=r if r1 is None else r1; w=max(r,r1)+.2; lo,hi=np.minimum(p,q)-w,np.maximum(p,q)+w
    s,X,Y,Z=box(lo[0],hi[0],lo[1],hi[1],lo[2],hi[2]); d=q-p; t=np.clip(((X-p[0])*d[0]+(Y-p[1])*d[1]+(Z-p[2])*d[2])/(d@d),0,1)
    put(V,s,(X-p[0]-t*d[0])**2+(Y-p[1]-t*d[1])**2+(Z-p[2]-t*d[2])**2<(r+(r1-r)*t)**2,c)
def rope(V,p,q,c,th=2): # one cell wide; each layer shares a cell with the next one, so that it holds
    f=lambda a:np.array([(a[0]-X0)*S,(a[1]-Y0)*S,a[2]*L]); p,q=f(p),f(q); n=int(np.abs(q-p).max()*3)+2; pts=np.floor(p+(q-p)*np.linspace(0,1,n)[:,None]).astype(int); last=None
    def dot(x,y,z):
        for k in range(th):
            if 0<=x<NX and 0<=y<NY and 0<=z+k<NZ and V[x,y,z+k]==0: V[x,y,z+k]=c
    for x,y,z in pts:
        if last is not None and (x,y,z)!=last:
            a,b,h=last
            if z!=h: dot(a,b,z)
            if a!=x and b!=y: dot(a,y,z)
        dot(x,y,z); last=(x,y,z)
def ratline(V,P): # one layer high, from shroud to shroud: it steps aside only at a shroud, where it is laid into it, so that every piece of it is held
    k=int(P[0][2]*L); q=[(int((a-X0)*S),int((b-Y0)*S)) for a,b,_ in P]
    def dot(x,y):
        if V[x,y,k] in(0,TAR): V[x,y,k]=HEMP
    for(x,y),(u,v) in zip(q,q[1:]):
        for j in range(y,v+1): dot(x,j)
        for i in range(min(x,u),max(x,u)+1):
            dot(i,v)
            if x!=u and V[i,v,k+1]==0: V[i,v,k+1]=TAR # a knot over both ends
FONT=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',200)
def text(s,w,h): # h rows from the bottom, w columns
    b=FONT.getbbox(s); im=Image.new('L',(b[2]-b[0],b[3]-b[1])); ImageDraw.Draw(im).text((-b[0],-b[1]),s,255,font=FONT); return np.array(im.resize((w,h),Image.BOX))[::-1]>105
# ================= hull
D=lambda y:7.5+np.where(y<40,1.6*((40-y)/40)**2,.8*((y-40)/41)**2)
FC,PO,UP=15,55,2.25   # end of the forecastle, start of the poop, their height
TOP=lambda y:D(y)+np.where((y<FC)|(y>PO),UP,1.15)
DECK=lambda y:float(D(y)+(UP if y<FC or y>PO else 0))
def half(y,z): # half breadth
    ys=np.interp(z,[0,1,3,5.2,7.5,11,12.5],[13,10.5,7.4,4.8,2.3,0,-.5]); ye=np.interp(z,[0,4,5.2,6.5,8,11],[70.5,71.3,74.2,78,80.4,81.6]); u=(y-ys)/(ye-ys); ok=(u>0)&(u<1); u=np.clip(u,0,1)
    up=np.clip((z-3)/6,0,1); fo=1-np.clip(1-u/.4,0,1)**(1.75+.5*up); af=1-np.clip((u-.58)/.42,0,1)**(2.1+1.5*up)
    e=np.clip((.4-u)/.4,0,1)**1.4*1.3+np.clip((u-.58)/.42,0,1)**1.4*2.2; g=(1-(1-np.clip(z/4.7,.02,1))**2.7)**(1+e)
    return np.where(ok,np.maximum(6*fo*af*g,.26),0)
s,X,Y,Z=box(-6.5,6.5,-1,82,0,12); B=half(Y,Z); A=np.abs(X); IN=(A<B)&(Z<TOP(Y))
def sh(m,ax,n): # shifted, empty at the border
    o=np.zeros_like(m); a=[slice(None)]*3; b=[slice(None)]*3
    if n>0: a[ax]=slice(n,None); b[ax]=slice(None,-n)
    else: a[ax]=slice(None,n); b[ax]=slice(-n,None)
    o[tuple(a)]=m[tuple(b)]; return o
I0=np.broadcast_to(A<B,IN.shape); core=IN&sh(I0,0,3)&sh(I0,0,-3)&sh(I0,1,3)&sh(I0,1,-3)&sh(I0,2,6)
shell=IN&~core; d=D(Y); ends=(Y<FC)|(Y>PO)
plate=(np.floor(Y/2.4)+np.floor(Z/.9))%2
put(HV,s,shell,np.where(Z<WL-.15,np.where(plate==0,RED,RED2),np.where(Z<WL+.12,BLACK,WHITE)))
tone3=lambda Y,Z,p:np.choose((np.floor(Y/1.4)*7+np.floor(Z/.25)*3).astype(int)%3,p)
put(HV,s,core&(Z<1.7),tone3(Y,Z,IRON))
plank=np.choose((np.floor((X+20)*S)+np.floor((Y+np.floor((X+20)*S)*2.3)/5)*2).astype(int)%3,TEAK)
L2=4.75; put(HV,s,core&(Z>=1.7)&(Z<1.95),WOOD2); put(HV,s,core&(Z>=L2-.3)&(Z<L2),plank)
put(HV,s,core&(Z<d)&(Z>=d-.33),plank)
put(HV,s,core&ends&(Z>=d+UP-.33)&(Z<d+UP),plank)
put(HV,s,shell&(Z>=TOP(Y)-.17),np.where(ends,plank,CAP))
# lining, bulkheads, tanks
lin=core&~(sh(core,0,1)&sh(core,0,-1)); put(HV,s,lin&(Z>=1.95)&(HV[s]==0)&(Z<d),INNER)
for y in(8.5,14.8,24,33,42.6,51.5,60.5,69.5): put(HV,s,core&(Y>=y)&(Y<y+.34)&(Z<np.where(ends,d+UP,d)),np.where((A<.5)&(((Z>1.95)&(Z<3.9))|((Z>L2)&(Z<6.6))),WOOD,INNER2),'empty')
for y in(FC-.34,PO): put(HV,s,IN&(Y>=y)&(Y<y+.34)&(Z>=d-.1)&(Z<d+UP),np.where((np.abs(A-1.6)<.45)&(Z<d+1.95),WOOD,np.where((np.abs(A-3)<.3)&(np.abs(Z-d-1.4)<.25),LAMP,WHITE)))
for y0,y1 in((9,14.6),(61,69)): put(HV,s,core&(Y>y0)&(Y<y1)&(Z<3.4)&(A<B-.8),tone3(Y,Z,IRON),'empty') # tanks
# beams below the decks, lamps
for zt,m in((L2-.3,core),(d-.33,core)): put(HV,s,m&(Z<zt)&(Z>=zt-.17)&((Y%1.5)<.34),WOOD2,'empty'); put(HV,s,m&(Z<zt)&(Z>=zt-.42)&(((Y+.2)%3)<.34)&(np.abs(A-1.5)<.17),LAMP)
# rooms, on both sides of the middle
FULL=np.zeros(HV.shape,bool); FULL[s]=core
def inside(x0,x1,y0,y1,z0,z1,c): q=box(x0,x1,y0,y1,z0,z1)[0]; put(HV,q,FULL[q],c,'empty')
def room(y0,y1,z,kind):
    up=z is None
    n=int((y1-y0)/2.6)
    for i in range(n):
        y=y0+.5+i*2.6
        if up: z=float(D(y+1))-.12
        for g in(1,-1):
            f=lambda a,b,y_a,y_b,z_a,z_b,c:inside(min(a*g,b*g),max(a*g,b*g),y_a,y_b,z+z_a,z+z_b,c)
            if kind=='mess': f(.8,2.4,y+.7,y+1.4,.66,.83,TEAK[2]); f(1.4,1.8,y+.9,y+1.2,0,.66,WOOD); f(.8,2.4,y+.15,y+.5,0,.42,WOOD2); f(.8,2.4,y+1.6,y+1.95,0,.42,WOOD2)
            if kind in('mess','bunk'):
                f(3.2,3.36,y,y+.17,0,2.2,WOOD); f(3.2,3.36,y+1.9,y+2.07,0,2.2,WOOD)
                for h in(.33,1.25): f(3.2,4.4,y,y+2.07,h,h+.17,WOOD2); f(3.2,4.4,y,y+2.07,h+.17,h+.34,BED if i%2 else BLUE); f(3.2,4.4,y,y+.34,h+.34,h+.5,WHITE)
            if kind=='bunk': f(1,1.7,y,y+1,0,.6,TEAK[1])
            if kind=='store':
                for a in range(3): f(1+a*1.1,1.9+a*1.1,y+.1,y+1.1,0,.9,[WOOD2,TEAK[0],GREEN][(i+a)%3]); f(1.2+a*1.1,1.8+a*1.1,y+.3,y+.9,.9,1.5,[HEMP,WOOD,ORANGE][(i+a)%3])
            if kind=='salon': f(.17,1,y,y+2,.66,.83,WOOD); f(.3,.6,y+.8,y+1.2,0,.66,WOOD); f(1.3,1.7,y+.2,y+.6,0,.9,FRED); f(1.3,1.7,y+1.3,y+1.7,0,.9,FRED); f(3,4,y,y+2,0,.8,FRED)
            if kind=='galley': f(.8,2,y,y+1.8,0,.9,STEEL); f(1,1.4,y+.3,y+.7,.9,1.25,BRASS); f(1.4,1.8,y+1,y+1.4,.9,1.1,ORANGE)
for a in((15.2,24,1.95,'store'),(24.4,33,1.95,'store'),(33.4,42.4,1.95,'store'),(43,51.4,1.95,'bunk'),(15.2,24,L2,'mess'),(24.4,33,L2,'mess'),(33.4,42.4,L2,'mess'),(43,51.4,L2,'galley'),(52,60.4,L2,'bunk'),(61,69.4,L2,'salon'),(56,69,None,'salon'),(4.5,14,None,'store')): room(*a)
# the engine
for g in(1,-1): bx(HV,min(.2*g,1.5*g),max(.2*g,1.5*g),52.5,58.5,1.95,2.5,BLACK); bx(HV,min(0,1.1*g),max(0,1.1*g),53,58,2.5,3.5,GREEN)
for i in range(6): cyl(HV,.45,53.5+i*.85,.3,3.5,3.9,GREY); cyl(HV,-.45,53.5+i*.85,.3,3.5,3.9,GREY)
spar(HV,(0,58,2.5),(0,70.6,2.5),.2,GREY)
# propeller, rudder
bx(HV,-2,2,70,71,1.1,4,0); 
for i in range(3):
    a=i*2.094+.5; spar(HV,(0,70.4,2.5),(1.15*math.cos(a),70.4,2.5+1.15*math.sin(a)),.24,GOLD)
spar(HV,(0,69.6,2.5),(0,71.2,2.5),.25,GOLD); bx(HV,-.17,.17,71,72.8,.5,5.4,RED); bx(HV,-.17,.17,69,71.2,.0,.9,RED)
# portholes, gold line, scrollwork and names
near=shell&(A>B-.7)&(Z>WL+.3)
for zc,ya,yb in((lambda y:L2+1.75+(D(y)-7.5)*.6,9,73),(lambda y:D(y)+1.25,57,76)):
    u=((Y+.0)%2.2)-1.1; r=np.hypot(u,Z-zc(Y)); m=near&(Y>ya)&(Y<yb); put(HV,s,m&(r<.36),STEEL); put(HV,s,m&(r<.24),PORT)
put(HV,s,near&(np.abs(Z-(D(Y)-.12))<.09),GOLD)
cur=lambda y,k:D(y)+1.5+.33*np.sin(y*1.9+k)*np.clip(y/6,0,1)
for k in(0,3.14): put(HV,s,near&(Y<4.7)&(np.abs(Z-cur(Y,k))<.12),GOLD); put(HV,s,near&(Y>76)&(np.abs(Z-cur(Y,k)+.3)<.12),GOLD)
GL=dict(G='01110 10001 10000 10111 10001 10001 01110',O='01110 10001 10001 10001 10001 10001 01110',R='11110 10001 10001 11110 10100 10010 10001',C='01110 10001 10000 10000 10000 10001 01110',H='10001 10001 10001 11111 10001 10001 10001',F='11111 10000 10000 11110 10000 10000 10000',K='10001 10010 10100 11000 10100 10010 10001')
def name(t,y0,z0): # one cell and two and a half layers per dot, both SC times as large
    g=np.array([[int(b) for ch in t for b in (('0'*3) if ch==' ' else GL[ch].split()[r_]+'0')] for r_ in range(6,-1,-1)]); ys=np.floor((Y-y0)*S/SC).astype(int)[0,:,0]; zs=np.floor((Z-z0(Y))*L/(2.5*SC)).astype(int)[0]; n=g.shape[1]
    for sg in(1,-1):
        i=ys if sg>0 else n-1-ys; ok=((i>=0)&(i<n))[:,None]&(zs>=0)&(zs<7); m=ok&(g[np.clip(zs,0,6),np.clip(i,0,n-1)[:,None]]>0); put(HV,s,near&(X*sg>0)&m[None],GOLD)
SC=1.35; name('GORCH FOCK',5.1,lambda y:D(y)+.42)
# bowsprit, albatross, anchors
bx(HV,-.5,.5,1,3,9.5,DECK(2)+.3,WHITE,'empty'); BS=lambda y:11.6-(y-1)*.2; spar(HV,(0,3.5,11.1),(0,-8,BS(-8)),.34,BUFF,.17)
spar(HV,(0,.6,9.9),(0,-1.3,10.7),.36,GOLD,.2); ell(HV,0,-1.4,10.85,.27,.35,.3,GOLD); spar(HV,(0,-1.5,10.85),(0,-2.1,10.7),.12,GOLD)
for g in(1,-1): spar(HV,(g*.2,-.2,10.3),(g*1.2,3,10.75),.2,GOLD,.15); spar(HV,(g*.2,0,10.0),(g*1.35,3.4,10.3),.17,GOLD,.12)
rope(HV,(0,-7.9,12.9),(0,1.2,8.4),TAR); 
for g in(1,-1):
    rope(HV,(g*.2,-7.5,12.8),(g*(half(5,10.)+.05),5,10.6),TAR); b=half(6.4,8.4); bx(HV,min(g*(b-.4),g*(b+.3)),max(g*(b-.4),g*(b+.3)),6.2,6.55,7.6,9.0,BLACK); bx(HV,min(g*(b-.4),g*(b+.3)),max(g*(b-.4),g*(b+.3)),5.7,7.1,7.6,7.95,BLACK)
# ================= on deck
def rail(y0,y1): # open railing around the raised decks
    ys=np.arange(max(0,round((y0-Y0)*S)),round((y1-Y0)*S))
    for j in ys:
        y=(j+.5)/S+Y0; zt=float(TOP(np.array(y))); k=round(zt*L); w=lambda q:int(float(half(np.array(q),np.array(min(zt-.1,11.9))))*S)
        a,b=w(y)-1,min(w(y),w(y-1/S),w(y+1/S))-1
        if a<0: continue
        for sg in(1,-1):
            for i in range(max(0,min(a,b)),a+1):
                x=NX//2+i if sg>0 else NX//2-1-i
                if HV[x,j,k-1]==0: continue
                for h in(9,10,19,20): HV[x,j,k+h]=WHITE if h<19 else CAP
                if j%8==0: HV[x,j,k:k+19]=WHITE
rail(-.4,FC); rail(PO,81.6)
def ladder(x,y,z0,z1,dy):
    n=round((z1-z0)*6)
    for i in range(n): bx(HV,x-.4,x+.4,min(y,y+dy)+0,max(y,y+dy)*1 if 0 else min(y,y+dy)+1/S+0,z0,z0,WOOD); a=y+dy*(i+.5)/n; bx(HV,x-.42,x+.42,a-.17,a+.17,z0,z0+(i+1)/6,WOOD2,'empty')
for g in(1,-1): ladder(g*3.6,FC+1.8,DECK(17),DECK(14),-1.8); ladder(g*3.6,PO-1.8,DECK(54),DECK(56),1.8)
def house(y0,y1,w,h,win=True):
    z=min(DECK(y0+.1),DECK(y1-.1),DECK((y0+y1)/2))-.1; s,X,Y,Z=box(-w,w,y0,y1,z,z+h); e=np.minimum(np.minimum(w-np.abs(X),Y-y0),y1-Y)
    put(HV,s,e<.34,WHITE); put(HV,s,(Z>z+h-.25),CAP); put(HV,s,(Z>z+h-.25)&(e>.2),plank_(X,Y)); put(HV,s,(e<.34)&(Z<z+.35),GREY)
    if win:
        side=(w-np.abs(X)<.34); u=np.where(side,(Y-y0)%1.9-.95,(np.abs(X)%1.6)-.8); put(HV,s,(e<.34)&(np.abs(u)<.3)&(np.abs(Z-z-1.55)<.27),LAMP)
        put(HV,s,(Y-y0<.34)&(np.abs(X)<.42)&(Z<z+2.0),WOOD); put(HV,s,(y1-Y<.34)&(np.abs(X)<.42)&(Z<z+2.0),WOOD)
    put(HV,s,(e>.34)&(Z<z+.3),TEAK[1]); return z+h
def plank_(X,Y): return np.choose((np.floor((X+20)*S)).astype(int)%3+0*Y.astype(int),TEAK)
def boat(x,y,z,L=6,w=1.05,c=WHITE):
    s,X,Y,Z=box(x-w-.2,x+w+.2,y-L/2,y+L/2,z,z+1.35); q=np.clip(1-((Y-y)/(L/2))**2,0,1); k=np.clip((Z-z)/1.2,0,1); b=w*q**.7*k**.45; put(HV,s,(np.abs(X-x)<b)&(Z<z+1.2),c); put(HV,s,(np.abs(X-x)<b)&(Z>z+1.0)&(Z<z+1.2),WOOD); put(HV,s,(np.abs(X-x)<b-.2)&(Z>=z+1.0),ORANGE if c==WHITE else GREY)
    for o in(-L/4,L/4): bx(HV,x-.5,x+.5,y+o-.17,y+o+.17,z-.6,z+.5,WOOD,'empty')
r1=house(23.2,32,2.5,2.4); r2=house(45.4,52.6,2.7,2.4); r3=house(64.4,69.2,1.9,2.35)
for g in(1,-1): boat(g*1.35,28,r1+.4,6.2); boat(g*1.4,49.2,r2+.4,6); boat(g*4.35,59.6,DECK(59.6)+.55,6.6); boat(g*4.2,67.4,DECK(67.4)+.55,5.6,1.0)
for g in(1,-1): # davits, not higher than layer 256, where the builds of the hull end
    for y in(57.2,62,65.4,69.4): x=g*(half(y,10.4)-.3); bx(HV,x-.09,x+.09,y-.09,y+.09,DECK(y)-.1,DECK(y)+2.43,WHITE); bx(HV,min(x,x-g*1.1),max(x,x-g*1.1),y-.09,y+.09,DECK(y)+2.43,DECK(y)+2.6,WHITE)
cyl(HV,0,50.2,.42,r2-.1,r2+2.2,BUFF); cyl(HV,0,50.2,.46,r2+1.8,r2+2.3,BLACK)
def vent(x,y): z=DECK(y); cyl(HV,x,y,.2,z-.1,z+1.2,WHITE); ell(HV,x,y-.1,z+1.35,.32,.35,.32,WHITE); bx(HV,x-.17,x+.17,y-.5,y-.3,z+1.2,z+1.55,FRED)
for x,y in((1.7,35),(-1.7,35),(1.7,40.5),(-1.7,40.5),(1.5,57),(-1.5,57),(1.6,12.4),(-1.6,12.4)): vent(x,y)
def hatch(y0,y1,w,c=GLASS):
    z=min(DECK(y0),DECK(y1))-.1; bx(HV,-w,w,y0,y1,z,z+.8,WOOD); bx(HV,-w+.17,w-.17,y0+.17,y1-.17,z+.8,z+.97,c); bx(HV,-.09,.09,y0,y1,z+.8,z+1.05,WOOD)
hatch(35.6,38.8,1.3,CAP); hatch(56.2,59,1); hatch(17.2,18.6,.9,CAP); hatch(8,10,.9)
z=DECK(5.5); cyl(HV,0,5.5,.55,z-.1,z+.5,BRASS); cyl(HV,0,5.5,.4,z+.5,z+1.1,WOOD); cyl(HV,0,5.5,.6,z+1.1,z+1.35,BRASS) # capstan
z=DECK(13.9); bx(HV,-.5,-.33,13.8,14,z-.1,z+1.6,WOOD); bx(HV,.33,.5,13.8,14,z-.1,z+1.6,WOOD); bx(HV,-.5,.5,13.8,14,z+1.6,z+1.85,WOOD); cyl(HV,0,13.9,.3,z+1.05,z+1.6,GOLD,.17) # bell
z=DECK(72.6) # the three steering wheels on one shaft
bx(HV,-.25,.25,71.2,74.2,z-.1,z+1.1,WOOD)
for y in(71.5,72.6,73.7):
    s,X,Y,Z=box(-1.2,1.2,y-.09,y+.09,z,z+2.2); r=np.hypot(X,Z-z-1.1); a=np.arctan2(Z-z-1.1,X); put(HV,s,((r<.85)&(r>.62))|(r<.2)|((r<1.06)&(np.abs(((a/np.pi*4)%1)-.5)<.17)),WOOD2)
cyl(HV,0,70.3,.25,z-.1,z+.9,WOOD); cyl(HV,0,70.3,.3,z+.9,z+1.2,BRASS)
for g in(1,-1):
    for y in(24,29,46,50): # life rafts and rings at the bulwark
        x=g*(half(y,8.2)-1.0); bx(HV,x-.35,x+.35,y,y+1.3,DECK(y)-.1,DECK(y)+.7,WHITE2); bx(HV,x-.35,x+.35,y+.5,y+.8,DECK(y)+.0,DECK(y)+.71,ORANGE)
    for ym in(20,42): bx(HV,min(g*4.6,g*4.95),max(g*4.6,g*4.95),ym,ym+5.4,DECK(ym+2)+.8,DECK(ym+2)+.97,WOOD); [bx(HV,min(g*4.6,g*4.95),max(g*4.6,g*4.95),ym+q,ym+q+.17,DECK(ym+2)-.1,DECK(ym+2)+.8,WOOD) for q in(0,1.8,3.6,5.2)]; [bx(HV,min(g*4.6,g*4.95),max(g*4.6,g*4.95),ym+.35+q*.66,ym+.69+q*.66,DECK(ym+2)+.2,DECK(ym+2)+.8,HEMP,'empty') for q in range(7)]
bx(HV,4.6,5.0,34.2,34.5,DECK(34)-.1,DECK(34)+2,WHITE); 
for g,c in((1,NAVR),(-1,NAVG)): x=g*(half(16.5,8.6)-.25); bx(HV,x-.17,x+.17,16.3,16.7,TOP(16.5)-.1,TOP(16.5)+.5,c)
bx(HV,-.17,.17,81.0,81.3,DECK(80)-.1,DECK(80)+1.6,WHITE); bx(HV,-.17,.17,81.0,81.3,DECK(80)+1.6,DECK(80)+1.95,LAMP)
CREW=[]
def person(x,y,top=WHITE,cap=WHITE,turn=0,deck=False):
    i,j=round((x-X0)*S),round((y-Y0)*S); a,b=(4,2) if not turn else (2,4); f=HV[i:i+a,j:j+b]; c=f[:,:,:288].any((0,1)); k=int(np.nonzero(c)[0].max())+1 if c.any() else 0
    if k==0 or (deck and abs(k/L-DECK(y))>.2): return
    q=lambda u,v,p0,p1,z0,z1,c:HV.__setitem__((slice(i+u,i+v),slice(j+p0,j+p1),slice(k+z0,k+z1)) if not turn else (slice(i+p0,i+p1),slice(j+u,j+v),slice(k+z0,k+z1)),c)
    q(0,4,0,2,0,16,NAVY); q(0,4,0,2,16,29,top); q(1,3,0,2,29,34,SKIN); q(1,3,0,2,34,36,cap); CREW.append((i,j,k))
rng=np.random.default_rng(5)
for x,y,t in((0,75.2,0),(-1.4,72.4,1),(1.2,73.6,1),(1.2,71.4,1),(2.6,74,0),(-2.9,70.5,0),(-2.2,77.5,0),(1.1,77.6,0),(-1,6.6,0),(1,4.4,0),(1.1,6.2,1),(-1.2,4.8,1),(0,2.2,0),(2.6,11,0),(-2.4,10.6,0)): person(x,y,NAVY if y>76 else WHITE,WHITE,t,True)
for i in range(12): person(3.7,34.8+i*.75,WHITE,WHITE,1); person(-3.7,34.8+i*.75,WHITE,WHITE,1)
for i in range(80): person(float(rng.uniform(-4.6,4.4)),float(rng.uniform(16,79)),[WHITE,WHITE,NAVY,BLUE][i%4],WHITE,i%2,True)
# ================= rig
YF,YM,YZ=20,42,61; R=RV
ANG=math.radians(17); co,si=math.cos(ANG),math.sin(ANG); YZS=[19.4,24.4,30.2,36.4,43.2]; HL=[12,11.2,10,8.2,6.2]
def square(ym):
    for k,(zy,hl) in enumerate(zip(YZS,HL)):
        o=.62 if k<2 else .5; c=np.array([o*si,ym-o*co,zy]); t=np.array([co,si,0]); spar(R,c-t*hl,c,.13,BUFF,.27); spar(R,c,c+t*hl,.27,BUFF,.13)
        foot=11.4 if k==0 else YZS[k-1]+.42; w1=hl*.93; w0=(11.4 if k==0 else HL[k-1]*.95); top=zy-.2; bel=[2.0,1.25,1.4,1.3,1.1][k]
        s,X,Y,Z=box(-12.4,12.4,ym-9,ym+5,foot-.1,top+.15); U=X*co+(Y-ym)*si; F=X*si-(Y-ym)*co; w=np.clip((top-Z)/(top-foot),0,1); hw=w1+(w0-w1)*w; u=U/hw
        off=o+.05+bel*(1-np.clip(np.abs(u),0,1)**2.2)*np.sin(np.pi*np.clip(w*.8,0,1)); m=(np.abs(u)<1)&(np.abs(F-off)<.15)&(Z>foot+(1.3 if k==0 else .75)*(1-np.clip(np.abs(u),0,1)**2))
        cl=np.floor((U+30)/1.0).astype(int)%2; col=np.where(((U+30)%1.0<.17),SEAM,np.where(cl==0,SAIL[0],SAIL[1])); 
        if k in(0,2): col=np.where(np.abs(w-.27)<.012,SEAM,col)
        col=np.where((np.abs(u)>.985),SEAM,col); put(R,s,m,col,'empty')
def mast(ym,h):
    z0=6.5 if ym!=YZ else 8.; cyl(R,0,ym,.42,z0,21,BUFF,.36); cyl(R,0,ym,.3,21,34,BUFF,.25); cyl(R,0,ym,.22,34,h,BUFF,.17); cyl(R,0,ym,.34,h,h+.25,GOLD)
    for z,r in((19.75,1.45),(33.2,.95)): cyl(R,0,ym+.15,r,z,z+.25,WOOD); cyl(R,0,ym,.5,z-.5,z,BUFF2,.8)
    cyl(R,0,ym,.5,20.0,20.5,BLACK); cyl(R,0,ym,.36,33.45,33.8,BLACK); cyl(R,0,ym,.5,9.9,10.6,WHITE)
mast(YF,50.4); mast(YM,50.4); mast(YZ,45.3)
square(YF); square(YM)
def tri(P,bel,sail,lean=0): # sail in the plane of the keel, filled to port
    P=np.array(P,float); (y0,z0),(y1,z1)=P.min(0),P.max(0); s,X,Y,Z=box(0,5,y0,y1,z0,z1); yy,zz=Y[0],Z[0]; ds=[]; n=len(P); area=sum(P[i][0]*P[(i+1)%n][1]-P[(i+1)%n][0]*P[i][1] for i in range(n))
    for i in range(n):
        a,b=P[i],P[(i+1)%n]; q=b-a; ds.append(np.sign(area)*(q[0]*(zz-a[1])-q[1]*(yy-a[0]))/np.hypot(*q))
    ds=np.array(ds); ins=(ds>=0).all(0); p=np.where(ins,np.prod(np.clip(ds,0,None),0),0); p=p/max(p.max(),1e-9); off=lean*(yy-YZ)+bel*(1-(1-p)**2) if lean else bel*(1-(1-p)**2)
    nx=np.where(np.roll(ins,-1,1),np.roll(off,-1,1),off); nx[:,-1]=off[:,-1] # where the sail leans by more than its thickness, a layer reaches as far as the next one
    m=ins[None]&(X>=np.minimum(off,nx+.13)[None])&(X<np.maximum(off+.26,nx+.13)[None]); g=ds.min(0); a,b=sail; k=np.floor((zz*.9+yy*.35)/1.05); seam=((zz*.9+yy*.35)%1.05)<.1; col=np.where((g<.17)|seam,SEAM,np.where(k%2==0,SAIL[a],SAIL[b])); put(R,s,m,np.broadcast_to(col[None],np.broadcast_shapes(m.shape)),'empty')
def stay(top,bot,clew,bel=1.0,a=.07,b=.84):
    T,B_=np.array(top,float),np.array(bot,float); rope(R,(.05,*bot),(.05,*top),TAR); f=lambda t:B_+(T-B_)*t; tri([f(a),f(b),clew],bel,(0,1)); rope(R,(.1,*clew),(1.6,clew[0]+2.2,max(clew[1]-7,DECK(clew[0]+2.2)+.8)),HEMP)
stay((YF,32.6),(1.6,11.9),(11.8,14.2)); stay((YF,38.6),(-1.8,BS(-1.8)+.35),(8.6,16)); stay((YF,43.2),(-4.8,BS(-4.8)+.35),(5.4,18.2)); stay((YF,49),(-7.7,BS(-7.7)+.25),(2.0,20.6))
stay((YM,33),(YF+1.2,12.4),(37,14.2)); stay((YM,40),(YF+.3,22.6),(37.4,24)); stay((YM,47),(YF+.3,31.5),(37.8,33.5))
stay((YZ,30.5),(YM+1,14.6),(56.6,15.2)); stay((YZ,36.6),(YM+.3,22.8),(57,23.6)); stay((YZ,43),(YM+.3,31.6),(57.4,32.6))
# mizzen: two gaff sails and a topsail
le=.17; at=lambda y,z:(le*(y-YZ),y,z)
spar(R,at(YZ+.3,12.9),at(76.6,13.5),.22,BUFF,.15); spar(R,at(YZ+.3,21.6),at(73.6,25.2),.2,BUFF,.13); spar(R,at(YZ+.3,27.6),at(72.2,32.8),.18,BUFF,.12)
tri([(YZ+.5,13.2),(76.2,13.8),(73,24.8),(YZ+.5,21.4)],.8,(0,1),le); tri([(YZ+.4,22.1),(73,25.7),(71.6,32.3),(YZ+.4,27.4)],.6,(0,1),le); tri([(YZ+.3,28.2),(71.6,33.1),(YZ+.25,42.3)],.6,(0,1),le)
for z in np.arange(13.7,42,1.1): # hoops that hold these sails to the mast
    if not(21.3<z<22.2 or 27.3<z<28.3): bx(R,0,.25,YZ+.1,YZ+.75,z,z+.1,WOOD)
# shrouds with ratlines, backstays
for ym,h in((YF,49.5),(YM,49.5),(YZ,44.4)):
    for g in(1,-1):
        lo=[]; n=6
        for i in range(n):
            y=ym+.2+i*.95; zt=float(TOP(np.array(y)))-.05; b=float(half(np.array(y),np.array(min(zt,11.9))))-.2; lo.append((g*b,y,zt)); rope(R,lo[-1],(g*.62,ym+.1+i*.1,19.8),TAR); bx(HV,min(g*b-.09,g*b+.09),max(g*b-.09,g*b+.09),y-.09,y+.09,zt-.1,zt+.7,WOOD,'empty')
        for z in np.arange(float(max(lo[0][2],lo[-1][2]))+.9,19,.62):
            f=lambda q,i:np.array(q)+(np.array((g*.62,ym+.1+i*.1,19.8))-np.array(q))*(z-q[2])/(19.8-q[2]); ratline(R,[f(q,i) for i,q in enumerate(lo)])
        up=[(g*1.25,ym-.3+i*.5,20.0) for i in range(4)]
        for i,q in enumerate(up): rope(R,q,(g*.3,ym+i*.08,33.3),TAR)
        for z in np.arange(20.8,32.6,.62): f=lambda q,i:np.array(q)+(np.array((g*.3,ym+i*.08,33.3))-np.array(q))*(z-20)/(13.3); ratline(R,[f(q,i) for i,q in enumerate(up)])
        for i,(dy,zz) in enumerate(((6.6,33.1),(7.4,40.5),(8.2,h))): y=ym+dy; zt=float(TOP(np.array(y)))-.05; b=float(half(np.array(y),np.array(min(zt,11.9))))-.2; rope(R,(g*b,y,zt),(g*.2,ym+.2,zz),TAR)
# braces from the yardarms to the next mast
for ym,to in((YF,YM),(YM,YZ)):
    for k,(z,hl) in enumerate(zip(YZS,HL)):
        for g in(1,-1): c=(.6*si+g*co*hl*.97,ym-.6*co+g*si*hl*.97,z); rope(R,c,(g*.45,to-.3,[14.5,22.8,28.4,33.9,40.6][k]),HEMP)
# lifts
for ym in(YF,YM):
    for k,(z,hl) in enumerate(zip(YZS,HL)):
        for g in(1,-1): rope(R,(.6*si+g*co*hl*.96,ym-.6*co+g*si*hl*.96,z+.1),(g*.25,ym-.3,min(z+3.6,50)),HEMP)
# ensign and pennant
pk=at(72.2,32.9); rope(R,pk,(2.4,80,DECK(80)+.95),HEMP)
s,X,Y,Z=box(0,5,72,81,26,30.4); yr=72.2+(32.9-Z)*7.8/(32.9-DECK(80)-.95); fx=(Y-yr); xx=pk[0]+(Y-72.2)*.07+.32*np.sin(fx*1.5)*np.clip(fx/1.5,0,1); zz=(Z-26.6)/3.2; m=(fx>=-.1)&(fx<5.2)&(zz>=0)&(zz<1)&(np.abs(X-xx-.1)<.18)&~((fx>3.9)&(np.abs(zz-.5)<(fx-3.9)/1.3*.36))
col=np.where(zz>2/3,BLACK,np.where(zz>1/3,FRED,FGOLD)); shd=(np.abs(fx-1.9)<.62*np.sqrt(np.clip((zz-.18)/.35,0,1)))&(zz<.8)&(zz>.18); col=np.where(shd,FGOLD,col); eg=(np.abs(fx-1.9)<.17)&(np.abs(zz-.5)<.2)|(np.abs(fx-1.9)<.42)&(np.abs(zz-.56)<.07); col=np.where(eg,BLACK,col); put(R,s,m,col)
s,X,Y,Z=box(-1.5,1.5,YM,YM+6,48.9,50.4); fx=Y-YM; m=(fx>.1)&(np.abs(Z-49.8)<.5*(1-fx/6.3))&(np.abs(X-.25*np.sin(fx*1.6)*np.clip(fx,0,1))<.18); put(R,s,m,np.where((np.abs(fx-1.1)<.12)|((np.abs(fx-1.1)<.42)&(np.abs(Z-49.8)<.1)),BLACK,np.where(fx>4.4,FRED,WHITE)),'empty')
# ================= the rig starts at CUT; below that it belongs to the hull
low=R[:,:,:CUT]; h=HV[:,:,:CUT]; m=(h==0)&(low>0); h[m]=low[m]; low[:]=0; R[HV>0]=0
json.dump(dict(pal=PAL,lines=[HEMP,SEAM],dim=[NX,NY,NZ],cuts=dict(y=[0]+[round((c-Y0)*S) for c in(7.7,23.7,35.5,51.4,67.4)]+[NY],z=[CUT]+[round(c*L) for c in(20.6,31.4,42.6)]+[NZ]),wl=round(WL*L)),open('meta.json','w'))
HV.transpose(2,1,0).tofile('h.raw'); RV.transpose(2,1,0).tofile('r.raw'); print('hull',int((HV>0).sum()),'rig',int((RV>0).sum()),'colours',len(PAL)-1,'people',len(CREW),'the last draw',rng.random())
for n,V in(('h',HV),('r',RV)): print(n,[tuple(int(q) for q in np.nonzero(V.any(a))[0][[0,-1]]) for a in((1,2),(0,2),(0,1))])
