# AIDA cruise ship after AIDAnova: 2.5 cells per metre, a layer is 0.4 of a cell (6.25 layers per metre). x: right = bow, y: back = port, z: up from the keel.
# The port half is modelled, then mirrored; then lettering, slides, people and flags.
# A colour is an LDraw code; lights have the free colour of their light besides.
import numpy as np, json
from PIL import Image, ImageDraw, ImageFont
NX,NH,NZ=880,57,465; V=np.zeros((NX,NH,NZ),np.uint8); PAL=[None]
def C(c,glow=0,light=None,fx=None):
    k=dict(color=c)
    if glow:k['glow']=glow; k['glowColor']=light
    if fx:k['effect']=fx
    if k not in PAL:PAL.append(k)
    return PAL.index(k)
WH=C(15); WH2=C(15); WH3=C(151); RED=C(4); DRED=C(320); NAVY=C(272); BLUE=C(1); TEAL=C(3); YEL=C(14); ORG=C(462); GRN=C(10); BLK=C(0)
HB=[C(272)]*3; STEEL=C(71); DST=C(72); GLASS=C(1); GLASS2=C(321); RAIL=C(9); LIT=[C(18,.8,'#ffdf9a'),C(18,.7,'#ffd077'),C(18,.85,'#ffecc0')]; DARK=C(272)
WOOD=[C(371),C(371),C(19)]; OAK=C(422); POOL=C(322,.4,'#2fc0ea'); POOL2=C(232,.4,'#62d6f4'); SAND=C(18); PALM=C(2); PALM2=C(10); TRUNK=C(86); LAMP=C(18,1,'#fff0c4'); TURF=C(10); COURT=C(1); COURT2=C(508)
CARP=[C(1),C(4),C(378),C(509),C(431),C(321)]; WALLS=[C(15),C(313),C(77),C(323),C(20),C(19)]; BLANK=[C(12),C(73),C(191),C(10),C(462),C(30)]
STEEL2=C(151); TANK=C(15); LNG=C(322,.6,'#53d8ff'); ENG=C(2); ENG2=C(10); PIPE=C(180); PIPE2=C(508); BRONZE=C(424); CRATE=[C(92),C(84),C(73)]; GOLD=C(14,.4,'#f0c040'); STAGE=C(5,.9,'#ff4fa0'); DISCO=[C(5,.9,'#ff3fa4','pulse'),C(322,.9,'#31d0ff','pulse'),C(30,.9,'#b35cff','pulse'),C(14,.9,'#ffe040','pulse')]; SCREEN=C(321,.9,'#58b8ff'); SEAT=C(320); ORB=C(462); REDL=C(4,1,'#ff3030'); GRNL=C(10,1,'#2fe06a'); PINK=C(351)
SKIN=[C(78),C(371),C(422)]; SHIRT=[RED,BLUE,YEL,GRN,ORG,TEAL,PINK,WH,C(219)]; PANT=[C(110),C(19),BLK,WH3]; HAIR=[C(308),C(86),C(19),C(71)]
rng=np.random.default_rng(7); R=lambda l:l[int(rng.integers(len(l)))]
def hsh(a,b,c=0):
    a,b,c=[np.asarray(q).astype(np.int64) for q in(a,b,c)]
    h=(a*73856093^b*19349663^c*83492791)&0xffffffff; h=(h^(h>>15))*0x5bd1e995&0xffffffff; h=(h^(h>>13))*0x27d4eb2d&0xffffffff
    return ((h^(h>>15))&0xffff)/65536.
pick=lambda p,h:np.asarray(p,np.uint8)[np.minimum((np.asarray(h)*len(p)).astype(int),len(p)-1)]
lerp=lambda a,b,t:a+(b-a)*np.clip(t,0,1)
Z=lambda v:int(np.floor(v*1.25+.5))   # half cells -> layers
L=lambda n:Z(8+14*(n-1)); WL=55; U=.8   # a deck is 7 cells = 17.5 layers high: 18 and 17 in turn. The levels are rounded, not the steps. U: half cells per layer
up=lambda k:min(L(n) for n in range(1,22) if L(n)>k)   # the next deck above a layer
X=(np.arange(NX)+.5)[:,None]; Y=(np.arange(NH)+.5)[None,:]; K=np.arange(NZ)
def bx(x0,x1,y0,y1,k0,k1,c,only=None):
    v=V[max(0,int(x0)):int(x1),max(0,int(y0)):int(y1),int(k0):int(k1)]
    if only=='empty': v[v==0]=c
    elif only=='full': v[v>0]=c
    else: v[...]=c
def col(m,k0,k1,c,only=None):
    v=V[:,:,k0:k1]; q=np.broadcast_to(m[:,:,None],v.shape)
    if only=='empty': q=q&(v==0)
    if only=='full': q=q&(v>0)
    v[q]=np.broadcast_to(c[:,:,None] if isinstance(c,np.ndarray) else c,v.shape)[q]
def er(m,n=1):
    a=m.copy()
    for _ in range(n):
        b=a.copy(); b[1:]&=a[:-1]; b[:-1]&=a[1:]; b[:,:-1]&=a[:,1:]; b[1:,:-1]&=a[:-1,1:]; b[:-1,:-1]&=a[1:,1:]; b[0]=b[-1]=False; a=b
    return a
ring=lambda m,n=1:m&~er(m,n)
# ------------------------------------------------------------------ hull
W2=52.
def half(x,k):   # k: height in half cells
    xs=846+14*np.clip((k-44)/62,0,1); Lf=lerp(235,120,k/106); p=lerp(1.7,2.5,k/106); t=np.clip((xs-x)/Lf,0,1); f=1-(1-t**lerp(1.2,1,k/60))**p
    xe=18.; La=lerp(150,16,(k-10)/40); t=np.clip((x-xe)/La,0,1); a=lerp(.55,.9,k/44)+(1-lerp(.55,.9,k/44))*(1-(1-t)**2); a=np.where(x<xe,0,a)
    b=W2*np.minimum(f,a); r=np.minimum(7,b); d=np.clip(r-k/2,0,None); b=b-r*(1-np.sqrt(np.clip(1-(d/np.maximum(r,.01))**2,0,1)))
    q=1-((x-842)/22)**2-((k-22)/15)**2; return np.maximum(b,6.5*np.sqrt(np.clip(q,0,1)))
HBR=half(X,K[None,:]*U); kb=np.where(X[:,0]<200,36*np.clip((200-X[:,0])/140,0,1)**1.15,0)
TOP=L(8)
I=(Y[:,:,None]<HBR[:,None,:])&(K[None,None,:]<TOP)&(K[None,None,:]*U>=kb[:,None,None])
def er3(m,nz):
    a=er2=m.copy()
    for _ in range(2):
        b=a.copy(); b[1:]&=a[:-1]; b[:-1]&=a[1:]; b[:,:-1]&=a[:,1:]; b[0]=b[-1]=False; a=b
    for _ in range(nz): b=a.copy(); b[:,:,1:]&=a[:,:,:-1]; b[:,:,0]=False; a=b
    return a
INT=er3(I,4); SH=I&~INT
pl=pick(HB,hsh((np.arange(NX)[:,None]+(K[None,:]%3)*5)//24,K[None,:]//8)); wall=np.where(K[None,:]<WL+4,pl,np.where(K[None,:]<WL+6,RED,WH))
V[SH]=np.broadcast_to(wall[:,None,:],V.shape)[SH]
IN1=I.copy()   # one cell inside the plating: decks reach into it and are held there
IN1[1:]&=I[:-1]; IN1[:-1]&=I[1:]; IN1[:,:-1]&=I[:,1:]; IN1[:,:,4:]&=I[:,:,:-4]; IN1[0]=IN1[-1]=False
def slab(n,x0,x1,top,under=WH2):
    k=L(n); a=IN1[int(x0):int(x1),:,k:k+2]; v=V[int(x0):int(x1),:,k:k+2]; v[...,0][a[...,0]]=under; t=np.broadcast_to(top[int(x0):int(x1)] if isinstance(top,np.ndarray) else top,a.shape[:2]); v[...,1][a[...,1]]=t[a[...,1]]
planks=pick(WOOD[:1]*4+WOOD[2:],hsh(Y.astype(int)//2,(X.astype(int)+(Y.astype(int)//2%4)*4)//16,9))
checker=lambda a,b,s=3:np.where(((np.floor(X/s)+np.floor(Y/s))%2)==0,a,b).astype(np.uint8)
LINO=checker(C(151),C(503),8)
# tank top + frames
fr=INT&((K[None,None,:]<L(1))|((K[None,None,:]<L(2))&(np.arange(NX)<196)[:,None,None]))&((np.arange(NX)%7==0)[:,None,None]|(np.arange(NH)%9==0)[None,:,None]); V[fr]=STEEL; slab(1,20,860,DST,STEEL)
# ------------------------------------------------------------------ superstructure masks
XA={8:22,9:22,10:30,11:46,12:62,13:78,14:94,15:108,16:122,17:122}; XF={8:752,9:752,10:750,11:748,12:738,13:728,14:718,15:708,16:698,17:690}
deckb=half(X[:,0],104.)
def sup(n,inset=0):
    x,y=X,Y; return (x>XA[n]+inset+(y/W2)**4*12)&(x<XF[n]-inset-(y/W2)**2*34)&(y<np.minimum(W2,deckb[:,None])-inset)
# ------------------------------------------------------------------ decks inside the hull
for n in(2,3): slab(n,560,850,LINO); slab(n,20,196,LINO)
for n in(4,5): slab(n,20,850,LINO)
for n in(6,7): slab(n,20,850,checker(C(19),C(371),8))
for x in(196,336,560,700): # watertight bulkheads
    s=INT[x:x+2,:,L(1):L(4)]; V[x:x+2,:,L(1):L(4)][s]=STEEL2
def inside(x0,x1,y0,y1,k0,k1,c):
    a=INT[x0:x1,y0:y1,k0:k1]; v=V[x0:x1,y0:y1,k0:k1]; q=a&(v==0); v[q]=c
# ------------------------------------------------------------------ furniture
def ok(x,y,k): return 0<=x<NX and 0<=y<NH and V[x,y,k-1]>0 and V[x,y,k]==0
def table(x,y,k,c=WH,ch=OAK):
    if not all(ok(x+a,y+b,k) for a in range(-1,3) for b in range(-1,3)): return
    V[x:x+2,y:y+2,k:k+4]=OAK; V[x:x+2,y:y+2,k+4]=c
    for a,b in((-1,0),(2,1),(0,2)):
        V[x+a,y+b,k:k+3]=ch
def palm(x,y,k,h):
    V[x,y,k:k+h+1]=TRUNK   # up to the crown, which would fall off otherwise
    for a in range(-4,5):
        for b in range(-4,5):
            if (a==0 or b==0 or abs(a)==abs(b)) and abs(a)+abs(b)<6 and 0<=y+b<NH and 0<=x+a<NX:
                d=max(abs(a),abs(b)); q=k+h+1-max(0,d-1); v=V[x+a,y+b,q:q+2]; v[v==0]=PALM if x%2 else PALM2
def lounger(x,y,k,c):
    if all(ok(x+a,y+b,k) for a in range(4) for b in range(2)): V[x:x+4,y:y+2,k]=WH; V[x:x+4,y:y+2,k+1]=c; V[x:x+1,y:y+2,k+2:k+4]=c
def parasol(x,y,k,c):
    if not ok(x,y,k): return
    V[x,y,k:k+14]=WH3
    for a in range(-2,3):
        for b in range(-2,3):
            if abs(a)+abs(b)<4 and 0<=y+b<NH: v=V[x+a,y+b,k+14:k+15]; v[v==0]=c
def bed(x,y,k,c):
    V[x:x+3,y:y+6,k:k+3]=OAK; V[x:x+3,y:y+6,k+3]=WH; V[x:x+3,y:y+4,k+4]=c; V[x:x+3,y+4:y+6,k+4]=WH
def room(x0,x1,y0,y1,k,kind):  # floor surface at k, h up to the ceiling
    h=up(k)-k
    x0,x1,y0,y1=map(int,(x0,x1,y0,y1))
    if kind=='restaurant':
        t=R([WH,RED,YEL,TEAL])
        for x in range(x0+3,x1-3,7):
            for y in range(y0+2,y1-3,7): table(x,y,k,t,R([OAK,RED,NAVY]))
        for x in range(x0+6,x1-4,14):
            for y in range(y0+5,y1-2,14): V[x,y,k+h-4:k+h]=LAMP
    elif kind=='kitchen':
        for y in range(y0+3,y1-3,7): bx(x0+3,x1-3,y,y+2,k,k+5,STEEL2,'empty'); bx(x0+3,x1-3,y,y+2,k+5,k+6,STEEL,'empty')
        for x in range(x0+5,x1-4,8): bx(x,x+2,y0+3,y0+5,k+6,k+7,C(366,1,'#ff6a1c','flicker'),'empty')
    elif kind=='shop':
        for x in range(x0+4,x1-4,6):
            for y in range(y0+3,y1-6,9):
                for a,b in((0,4),(4,8),(8,11)): bx(x,x+2,y,y+6,k+a,k+b-1,R(SHIRT),'empty'); bx(x,x+2,y,y+6,k+b-1,k+b,WH,'empty')
    elif kind=='casino':
        for x in range(x0+4,x1-6,10):
            for y in range(y0+3,y1-5,8): bx(x,x+5,y,y+3,k,k+4,OAK,'empty'); bx(x,x+5,y,y+3,k+4,k+5,TURF if (x//10+y)%2 else SEAT,'empty')
        for y in range(y0+2,y1-2,3): bx(x1-4,x1-2,y,y+2,k,k+9,R(DISCO),'empty')
    elif kind=='disco':
        for x in range(x0+3,x1-3,3):
            for y in range(y0,y1-4,3): bx(x,x+3,y,y+3,k-1,k,DISCO[int(hsh(x,y)*4)])
        for x in range(x0+6,x1-4,9): V[x:x+2,y0+4:y0+6,k+h-4:k+h]=R(DISCO)
    elif kind=='spa':
        bx(x0+8,x1-8,y0,y1-8,k-1,k,POOL); 
        for x in range(x0+3,x1-6,6): lounger(x,y1-5,k,R([TEAL,WH3,PINK]))
    elif kind=='gym':
        for x in range(x0+3,x1-4,6):
            for y in range(y0+2,y1-4,7): bx(x,x+4,y,y+2,k,k+1,BLK,'empty'); bx(x+3,x+4,y,y+2,k+1,k+8,STEEL,'empty'); bx(x+3,x+4,y,y+2,k+8,k+9,SCREEN,'empty')
    elif kind=='store':
        for x in range(x0+2,x1-5,6):
            for y in range(y0+1,y1-5,6):
                for q in range(int(rng.integers(1,4))): bx(x,x+5,y,y+4,k+q*5,k+q*5+5,R(CRATE),'empty')
    elif kind=='laundry':
        for x in range(x0+3,x1-4,5):
            for y in range(y0+2,y1-4,8): bx(x,x+4,y,y+3,k,k+9,WH,'empty'); bx(x+1,x+3,y,y+1,k+3,k+6,GLASS2)
    elif kind=='kids':
        for x in range(x0+3,x1-5,6):
            for y in range(y0+1,y1-5,6): bx(x,x+3,y,y+3,k,k+Z(int(rng.integers(2,8))),R(SHIRT),'empty')
    elif kind=='crew':
        for x in range(x0,x1-6,7):
            bx(x,x+1,y0,y1,k,k+h,R(WALLS),'empty'); 
            for y in range(y0+1,y1-7,9): V[x+1:x+4,y:y+6,k:k+1]=STEEL; V[x+1:x+4,y:y+6,k+1]=R(BLANK); bx(x+1,x+2,y+6,y+7,k,k+10,STEEL); V[x+1:x+4,y:y+7,k+9]=STEEL; V[x+1:x+4,y:y+6,k+10]=R(BLANK)
def wallx(x,y0,y1,n0,n1,c=WH2):
    k0,k1=L(n0)+2,L(n1)
    a=INT[x:x+1,y0:y1,k0:k1]; v=V[x:x+1,y0:y1,k0:k1]; v[a&(v==0)]=c
# ------------------------------------------------------------------ machinery, tanks, stores (decks 1 to 3)
f=L(1)+2
for q,x in enumerate((204,264)):
    for y in(6,28):  # four big gas engines on each side
        bx(x,x+50,y,y+12,f,f+5,DST); bx(x+2,x+48,y+1,y+11,f+5,f+20,ENG); bx(x+2,x+48,y+3,y+9,f+20,f+25,ENG2)
        for a in range(x+4,x+46,6): bx(a,a+3,y+2,y+10,f+25,f+30,STEEL2); bx(a,a+3,y,y+1,f+9,f+16,YEL)
        bx(x+44,x+47,y+4,y+8,f+30,L(4),PIPE2)
bx(200,330,21,23,f+35,f+39,PIPE,'empty'); 
for x in range(202,332,16): bx(x,x+1,21,23,f,f+35,STEEL,'empty'); bx(x,x+1,21,23,f+39,L(4),STEEL,'empty')
bx(200,330,18,26,f+16,f+17,STEEL,'empty')
for x0 in(342,414,486):  # LNG tanks, cut open along the middle
    for yc,r in((0,10.),(27,10.)):
        for x in range(x0,x0+68):
            e=max(0,abs(x+.5-x0-34)-25)/9; rr=r*np.sqrt(max(0,1-e*e))
            for y in range(max(0,yc-11),yc+11):
                for k in range(f,f+50):
                    d=np.hypot(y+.5-yc,(k+.5-f-25)/2.5)
                    if d<rr: V[x,y,k]=TANK if d>rr-1.6 or x in(x0+1,x0+66) else (LNG if k<f+30 else 0)
        for x in(x0+14,x0+50): bx(x,x+4,max(0,yc-7),yc+7,f,f+10,STEEL,'empty')
for n in(1,2,3):
    k=L(n)+2; room(564,698,1,40,k,'store'); wallx(630,0,56,n,n+1)
    room(704,790,1,24,k,['store','laundry','crew'][n-1])
    if n>1: room(60 if n==3 else 134,194,1,40,k,['store','laundry'][n-2]); wallx(130,0,56,n,n+1)
bx(100,118,14,32,L(2)+2,L(3),ENG,'empty')
# hull decks 4 and 5: crew, hospital, stores
for n in(4,5):
    k=L(n)+2; h=up(k)-k
    a=INT[:,:,k:k+h]; 
    for y in(13,17,30,34): q=np.zeros_like(a); q[60:800,y]=True; v=V[:,:,k:k+h]; v[q&a&(v==0)&~((np.arange(NX)%14>=11)[:,None,None]&(np.arange(h)<11)[None,None,:])]=WH2
    for y0,y1 in((0,13),(35,48)): room(66,790,y0,y1,k,'crew')
# ------------------------------------------------------------------ public decks 6, 7 (8 follows)
k6,k7,k8=L(6)+2,L(7)+2,L(8)+2
P6=[(40,104,'restaurant'),(105,160,'kitchen'),(161,250,'restaurant'),(251,330,'shop'),(331,378,'casino'),(470,520,'restaurant'),(521,560,'kitchen'),(720,790,'store')]
P7=[(40,118,'restaurant'),(119,166,'kids'),(167,250,'restaurant'),(251,312,'disco'),(313,378,'casino'),(470,560,'shop'),(720,780,'kids')]
P8=[(36,110,'restaurant'),(111,150,'kitchen'),(151,238,'restaurant'),(239,300,'spa'),(301,378,'gym'),(470,560,'restaurant'),(690,738,'spa')]
for n,ps,ym in((6,P6,48),(7,P7,38)):
    for x0,x1,kd in ps: wallx(x0-1,0,56,n,n+1,R(WALLS)); room(x0,x1,1,ym,L(n)+2,kd)
    wallx(379,0,56,n,n+1); wallx(469,0,56,n,n+1); wallx(561,0,56,n,n+1); wallx(690,0,56,n,n+1)
# rooms must not stick out of the hull
V[~I&(K<TOP)[None,None,:]&(K>=L(1))[None,None,:]]=0; q=I&~IN1; V[q]=np.broadcast_to(wall[:,None,:],V.shape)[q]
# ------------------------------------------------------------------ promenade recess with lifeboats, decks 7 and 8
RX0,RX1=170,646; RI=42
s=V[RX0:RX1,RI:,L(7)+2:TOP]; s[:]=0; INT[RX0:RX1,RI:,L(7)+2:]=False
V[RX0:RX1,RI:52,L(7)+1]=planks[RX0:RX1,RI:52]; V[RX0:RX1,RI:52,L(7)]=WH2; V[RX0:RX1,48:52,L(7)-3:L(7)]=WH
# deck 8 slab over everything
m8=(Y<deckb[:,None])&(X>18); rec=(X>RX0)&(X<RX1)&(Y>=RI)
fl8=m8&~rec; col(fl8,L(8),L(8)+1,WH2); col(fl8,L(8)+1,L(8)+2,planks)
# walls behind the recess
bx(RX0,RX1,RI-1,RI,L(7)+2,L(9),WH)
for x in range(RX0,RX1,7): bx(x+2,x+6,RI-1,RI,L(7)+8,L(7)+15,R(LIT) if rng.random()<.8 else GLASS); bx(x+2,x+6,RI-1,RI,L(8)+6,L(8)+14,R(LIT) if rng.random()<.8 else GLASS)
bx(RX0,RX1,RI-2,RI-1,L(8),L(8)+2,WH2,'empty')
nb=0
for x in range(RX0+4,RX1-30,42):
    for a in(6,22): bx(x+a,x+a+2,RI+2,RI+5,L(7)+2,L(7)+9,STEEL); bx(x+a,x+a+2,RI,RI+2,L(7)+2,L(9),WH2); bx(x+a,x+a+2,RI,RI+7,L(9)-4,L(9),WH2)
    for a in range(30):
        e=abs(a+.5-15)/15; w=5.2*np.sqrt(max(0,1-e**3))
        for q in range(20):
            o=q*U; ww=w*(min(1,.55+o*.09) if o<7 else (1 if o<12 else 1-(o-11)*.17))
            for y in range(RI,NH-2):
                if abs(y+.5-(RI+5.5))<ww and 0<=a-0: V[x+a,y,L(7)+8+q]=WH if q<8 else (DARK if q in(10,11) and a%4 in(1,2) else ORB)
    for a in(6,22): bx(x+a,x+a+2,RI+4,RI+7,L(7)+28,L(9),WH2,'empty')
    nb+=2
# rail of the promenade
for x in range(RX0,RX1): 
    if x%4==0: V[x,51,L(7)+2:L(7)+7]=WH
V[RX0:RX1,51,L(7)+7]=WH
# ------------------------------------------------------------------ deck 8 house
m=sup(8,0); h8=m&(X>30); inner8=h8&~rec
r8=ring(h8,2)&~rec&~((X>RX0-2)&(X<RX1+2)); col(r8,L(8)+2,L(9),WH); 
for x0,x1,kd in P8:
    bx(x0-1,x0,0,40,L(8)+2,L(9),R(WALLS),'empty'); room(x0,x1,1,40,L(8)+2,kd)
for x in(379,469,561,690): bx(x,x+1,0,41,L(8)+2,L(9),WH2,'empty')
# ------------------------------------------------------------------ theatre with stage, decks 6 to 8, x 562 to 690
for n in(7,8): 
    v=V[566:686,0:34,L(n):L(n)+2]; v[:]=0
V[566:686,0:34,L(6)+2:L(9)]=0
for q in range(13): # rows of seats, rising to the stern
    x=566+(12-q)*6; k=L(6)+2; t=k+Z(q*2+1); bx(x,x+6,0,34,k,t,CARP[1])
    for y in range(1,33,2): 
        if y%12!=11: V[x+3:x+5,y,t:t+3]=SEAT; V[x+2,y,t:t+6]=SEAT
bx(650,686,0,30,L(6)+2,L(6)+7,WOOD[0]); bx(684,686,0,34,L(6)+7,L(9),NAVY)
bx(683,684,0,22,L(6)+7,L(6)+15,NAVY); bx(683,684,0,22,L(6)+15,L(9)-8,SCREEN)
for y in range(3,28,6): V[660,y:y+2,L(9)-5:L(9)]=STAGE; V[652,y:y+2,L(9)-5:L(9)]=LAMP
bx(650,654,30,34,L(6)+2,L(9),SEAT)
bx(565,566,0,34,L(6)+2,L(9),WH2)
# ------------------------------------------------------------------ Theatrium in the middle, decks 6 to 9, x 380 to 468
V[381:468,0:30,L(6)+2:L(10)]=0
def gallery(k,y0):
    bx(381,468,y0,41,k,k+1,WH2); bx(381,468,y0,41,k+1,k+2,WOOD[0]); bx(381,468,y0,y0+1,k+2,k+7,RAIL); bx(381,468,y0,y0+1,k+7,k+8,WH)
    for x in range(388,468,14): bx(x,x+2,y0+2,y0+4,L(6)+2,k,WH)
gallery(L(7),20); gallery(L(8),24); gallery(L(9),27)
for x in range(381,468):
    for y in range(0,19):
        d=np.hypot(x-424,y)
        if d<15: V[x,y,L(6)+2:L(6)+6]=OAK; V[x,y,L(6)+5]=DISCO[int(d//4)%4] if d<13 else GOLD
bx(438,440,0,14,L(6)+6,L(8)+10,NAVY); bx(437,438,0,13,L(6)+6,L(6)+11,NAVY); bx(437,438,0,13,L(6)+11,L(8)+8,SCREEN)
for x in list(range(385,408,7))+list(range(446,464,7)):
    for y in range(3,18,6): table(x,y,L(6)+2,WH,RED)
# ------------------------------------------------------------------ cabin decks 9 to 15
for n in range(9,16):
    k=L(n); m=sup(n); 
    if n==9: m=m|((X>RX0)&(X<RX1)&(Y<52))
    dk=m|(sup(n-1) if n>8 else m)          # terraces lie on the house below
    hole=(X>381)&(X<468)&(Y<27)&(n==9)
    col(dk&~hole,k,k+1,WH2)
    bay=(np.arange(NX)//7)[:,None]; carpet=pick(CARP,hsh(bay,(Y//17),n)); inn=er(m,4)
    top=np.where(m&(Y<48)&inn,np.where((Y>13)&(Y<34),WOOD[1],carpet),planks); col(dk&~hole,k+1,k+2,top.astype(np.uint8))
    f=k+2; e=L(n+1)
    hz=(X>381)&(X<468)&(Y<30)&(n==9)
    x0,x1=XA[n],XF[n]
    # bow and stern faces: a wall with a band of glass
    fr=ring(m,2)&((X>x1-40)|(X<x0+16)); gl=fr&(np.arange(NX)[:,None]>0)
    inner=er(m,4); face=ring(inner,1)&(X<x0+60)
    col(ring(m,2)&(X>x1-40),f,e,WH); g=ring(m,1)&(X>x1-40); col(g&((Y.astype(int)%7)!=6),f+5,f+13,GLASS if n!=11 else BLK)
    back=ring(m&(X>x0+4),1)&(X<x0+18)&(Y<47); col(back,f,e,WH); col(back&((Y.astype(int)%7)>1),f,f+11,LIT[n%3])
    # side: balconies, seven cells each
    A=(X>x0+16)&(X<x1-38)&(Y<52)
    xi=np.arange(NX)[:,None]; yi=np.arange(NH)[None,:]
    col(A&(yi==47),f,e,WH)
    col(A&(yi>=48)&(xi%7==0),f,e,WH)
    col(A&(yi==51)&(xi%7!=0),f,f+5,RAIL); col(A&(yi==51)&(xi%7!=0),f+5,f+6,WH)
    lit=np.where(hsh(xi//7,n,4)<.8,pick(LIT,hsh(xi//7,n,5)),DARK).astype(np.uint8); col(A&(yi==47)&(xi%7>=2)&(xi%7<=5),f,f+11,np.broadcast_to(lit,(NX,NH)))
    # furniture on every other balcony
    for x in range(int((x0+17)//7+1)*7,int(x1-45),7):
        if hsh(x,n,8)<.6: V[x+2,49,f:f+3]=OAK; V[x+4:x+6,49,f]=R(BLANK)
    # corridors and walls between the cabins
    J=(X>x0+16)&(X<x1-34)&~hz&(m)
    for y in(13,17,29,33): col(J&(yi==y),f,e,WH2,'empty'); (y==13) and col(J&(yi==y)&(xi%7>=4)&(xi%7<6),f,f+11,OAK,'full')
    B=((yi<13)|((yi>17)&(yi<29))|((yi>33)&(yi<47))); wc=pick(WALLS,hsh(xi//7,yi//17,n+3)); col(J&B&(xi%7==0)&~((yi>17)&(yi<29)&(xi%14==0)),f,e,wc)
    for x in range(int((x0+17)//7+1)*7,int(x1-41),7):
        for y0 in(2,36):
            if hz[x,y0] or not J[x,y0] or not J[x+6,min(y0+8,51)]: continue
            bed(x+1,y0,f,R(BLANK)); V[x+5,y0+1:y0+3,f:f+4]=OAK; V[x+5,y0+1,f+4:f+6]=R([LAMP,PALM,SCREEN])
            if rng.random()<.35: c=R(SHIRT); V[x+5,y0+6,f:f+5]=R(PANT); V[x+5,y0+6,f+5:f+9]=c; V[x+5,y0+6,f+9:f+11]=R(SKIN); V[x+5,y0+6,f+11]=R(HAIR)
    # stair towers
    for x in(203,504): 
        if n<16:
            V[x+1:x+14,18:29,f:e]=0; 
            for q in range(12): V[x+1+q,18:23,f:f+(q+1)*(e-f)//12]=WH3; 
            V[x+1:x+14,18:29,e:e+2]=0 if n<15 else V[x+1:x+14,18:29,e:e+2]
    # terrace on the deck below the step: rail and loungers
    if n>9:
        t=sup(n-1)&~m&(X<200); rr=ring(sup(n-1),1)&(X<XA[n]+8)&(Y<50)
        col(rr,f,f+5,RAIL,'empty'); col(rr,f+5,f+6,WH,'empty')
        for y in range(3,44,5): lounger(int(XA[n-1])+6,y,f,R(BLANK))
# bridge with wings, deck 11
f=L(11)+2; bx(700,722,46,57,L(11)-3,L(11)+2,WH); bx(700,722,46,57,f,L(12),WH); bx(702,720,46,56,f,L(12),0); V[703:719,56,f+5:f+13]=BLK; V[721,47:56,f+5:f+13]=BLK; V[700,47:56,f+5:f+13]=BLK; bx(700,722,46,57,L(12),L(12)+2,WH); bx(702,720,52,56,f-1,f,DST)
V[716:719,52:54,f:f+6]=NAVY; V[716:719,52:54,f+6]=SCREEN
# pool on the stern terrace of deck 11 and of deck 9
f=L(11)+2; bx(34,43,0,26,f,f+4,WH); bx(35,42,0,25,f+1,f+4,POOL)
# ------------------------------------------------------------------ forecastle: bulwark, helipad, winches
m=(Y<deckb[:,None])&(X>700); col(ring(m,1)&(X>722),L(8)+2,L(8)+10,WH)
m0=(Y<deckb[:,None]-1)&(X>722)
d=np.hypot(X-790,Y); col((d<19)&m0,L(8)+1,L(8)+2,np.where((d>15.5)&(d<17.5),YEL,TURF).astype(np.uint8)); col((np.abs(X-790)<9)&(Y>4)&(Y<7),L(8)+1,L(8)+2,WH); col((np.abs(X-790)<1.5)&(Y<7),L(8)+1,L(8)+2,WH)
for x in(818,828): bx(x,x+4,3,9,L(8)+2,L(8)+7,STEEL); bx(x+1,x+3,4,8,L(8)+7,L(8)+10,PIPE)
bx(836,838,0,1,L(8)+2,L(8)+42,WH); bx(836,838,0,1,L(8)+42,L(8)+45,LAMP)
# ------------------------------------------------------------------ deck 16: pool deck
k=L(16); m=sup(16)|sup(15); col(m,k,k+1,WH2); col(m,k+1,k+2,planks); f=k+2
xi=np.arange(NX)[:,None]; yi=np.arange(NH)[None,:]
g=ring(m,1); col(g,f,f+6,RAIL,'empty'); col(g,f+6,f+7,WH,'empty')
# side galleries with the sun deck on top
G=sup(16)&(Y>=37)&(Y<51)&(X>150)&(X<664); col(ring(G|((Y<37)&(X>150)&(X<664)),1)&G,f,L(17),WH); col(G&(yi==37)&(xi%7<2),f,L(17),WH); col(G&(yi==50),f,L(17),WH); col(G&(yi==50)&(xi%7>0),f+4,f+12,GLASS2)
for x in range(154,660,7):
    if x%21<14: table(x+2,43,f,R([WH,YEL,TEAL]),R([OAK,RED,NAVY]))
S17=sup(16)&(Y>=35)&(X>148)&(X<666); col(S17,L(17),L(17)+1,WH2); col(S17,L(17)+1,L(17)+2,planks)
f17=L(17)+2; g=ring(S17|((Y<36)&(X>148)&(X<666)),1)&S17; col(g|(S17&(yi==35)),f17,f17+5,RAIL); col(g|(S17&(yi==35)),f17+5,f17+6,WH)
for x in range(154,660,6):
    for y in(38,44):
        c=[BLUE,YEL,RED,TEAL,ORG][(x//30)%5]; lounger(x,y,f17,c)
    if x%30==4: parasol(x+4,42,f17,[RED,YEL,BLUE,GRN][(x//30)%4])
# forward: observation lounge and mast
F=(X>656)&(X<XF[16]-4-(Y/40)**2*24)&(Y<40); col(ring(F,2),f,L(17),WH); col(ring(F,1)&(yi%7!=6),f+4,f+14,GLASS); col(F,L(17),L(17)+1,WH2); col(F,L(17)+1,L(17)+2,TURF); g=ring(F,1); col(g,L(17)+2,L(17)+8,RAIL)
bx(660,676,0,9,f17,f17+20,WH); bx(676,677,0,8,f17+9,f17+16,GLASS)
for q in range(70): o=int(q*U); w=max(1,5-o//11); bx(664+o//7,664+o//7+w+2,0,w,f17+20+q,f17+21+q,WH)
for q,w in((22,14),(38,10)): k=f17+20+Z(q); bx(668+q//7,672+q//7,0,w,k,k+2,WH2); bx(669+q//7,671+q//7,0,w-1,k+2,k+6,RED if q>30 else STEEL2)
bx(671,674,0,1,f17+90,f17+95,LAMP)
def ball(x,y,k,r,c=WH):
    for a in range(int(-r-1),int(r+2)):
        for b in range(int(-r-1),int(r+2)):
            for q in range(int(-2.5*r-1),int(2.5*r+2)):
                if (a*a+b*b+q*q/6.25)<r*r and 0<=y+b<NH: V[x+a,y+b,k+q]=c
for x,y,r in((663,20,5),(676,18,4),(660,32,4)): bx(x-1,x+2,y-1,y+2,f17,f17+5,STEEL2); ball(x,y,f17+Z(3+2*r),r)
# Beach Club: pool, sand and palms under an open dome of ribs
cxb=606; rx,ry,rh=46,36,82
E=((X-cxb)/rx)**2+(Y/ry)**2<1; col(E,f-1,f,SAND)
pool=((X-cxb)/22)**2+(Y/14)**2<1; pr=((X-cxb)/25)**2+(Y/17)**2<1; col(pr,f,f+4,WH); col(pool,f+1,f+4,np.where(hsh(xi//3,yi//3)<.6,POOL,POOL2).astype(np.uint8))
for a in range(-34,36,8):
    y=int(ry*np.sqrt(max(0,1-(a/rx)**2))*.72)
    if y>18: palm(cxb+a,y,f,Z(18+int(abs(a)%3)*3))
for x in range(cxb-40,cxb+38,6): lounger(x,20,f,R([RED,YEL,BLUE])); lounger(x,3 if abs(x-cxb)>28 else 26,f,R([RED,YEL,BLUE]))
for i in range(cxb-rx,cxb+rx+1):
    for j in range(0,ry+1):
        for q in range(rh):
            u,v,w=(i+.5-cxb)/rx,(j+.5)/ry,(q+.5)/rh; d=np.sqrt(u*u+v*v+w*w)
            if .945<d<1.0:
                lon=np.degrees(np.arctan2(w,u)); a=(i-cxb)%9; 
                if a<2 or q%20<4 or (j<1 and 0): V[i,j,f+q]=WH
# open pool with screen
bx(478,548,0,18,f,f+4,WH); bx(480,546,0,17,f+1,f+4,POOL); 
for x in range(480,546,3):
    for y in range(0,17,3):
        if hsh(x,y,3)<.35: bx(x,min(546,x+3),y,min(17,y+3),f+3,f+4,POOL2)
bx(505,521,0,6,f,f+6,SAND); palm(513,2,f+6,28)
for x in range(474,552,6):
    for y in(21,26,31): lounger(x,y,f,[BLUE,YEL,RED,TEAL][(x//6+y)%4])
for x in range(478,552,18): parasol(x,29,f,[YEL,RED,BLUE,GRN][(x//18)%4]); V[x,29,f:f+14]=WH3
for y in(4,20): bx(466,469,y,y+2,f,f+18,DST)
bx(466,469,0,24,f+18,f+55,DST); bx(469,470,0,23,f,f+20,DST); bx(469,470,0,23,f+20,f+53,SCREEN)
# Four Elements: the house of the slides
bx(372,462,0,34,f,L(19),0); H4=(X>372)&(X<462)&(Y<34); col(ring(H4,1),f,L(19),WH); 
for n in(16,17,18): col(ring(H4,1)&((xi+yi)%7>0),L(n)+6,L(n)+15,GLASS2)
for n in(17,18,19): col(H4,L(n),L(n)+1,WH2); col(H4,L(n)+1,L(n)+2,planks if n==19 else checker(TEAL,WH3,8))
room(376,458,1,30,f,'kids'); room(376,458,1,30,L(17)+2,'restaurant'); room(376,458,1,30,L(18)+2,'gym')
g=ring(H4,1); col(g,L(19)+2,L(19)+7,RAIL); col(g,L(19)+7,L(19)+8,WH)
bx(410,424,0,8,L(19)+2,L(19)+37,WH); bx(408,426,0,10,L(19)+37,L(19)+39,RED); [bx(x,x+3,7,8,L(19)+8+q,L(19)+13+q,YEL) for q in(0,11,22) for x in(412,418)]
# funnel house and funnel
bx(186,312,0,30,f,L(18),0); HF=(X>186)&(X<312)&(Y<30-np.clip(X-296,0,99)*.8); col(ring(HF,1),f,L(18),WH); col(ring(HF,1)&(xi%7>1)&(X<294),f+5,f+14,GLASS); col(ring(HF,1)&(xi%7>1)&(X<294),L(17)+6,L(17)+14,GLASS)
for n in(17,18): col(HF,L(n),L(n)+1,WH2); col(HF,L(n)+1,L(n)+2,planks if n==18 else WOOD[1])
room(190,290,1,27,f,'restaurant'); room(190,290,1,27,L(17)+2,'restaurant')
fk=L(18)+2; col(ring(HF,1),fk,fk+5,RAIL); col(ring(HF,1),fk+5,fk+6,WH)
FT=fk+90
for q in range(90):
    t=q/90; xa=212+t*10; xb=286-t*20; w=17-t*5
    m=(X>xa)&(X<xb)&(Y<w*np.clip(np.minimum((xb-X)/14,1),0,1)**.55); c=WH if q<73 else (NAVY if q<83 else BLUE)
    col(ring(m,2) if q not in(0,1,88,89) else m,fk+q,fk+q+1,c)
for x in(224,236,248): bx(x,x+6,0,3,FT,FT+15,STEEL2); bx(x,x+6,4,9,FT,FT+12,STEEL2); bx(x,x+6,0,3,FT+15,FT+16,BLK); bx(x,x+6,4,9,FT+12,FT+13,BLK)
# sports deck aft, over deck 16
bx(150,184,0,34,f,L(17),0); SP=(X>146)&(X<186)&(Y<36); col(ring(SP,1),f,L(17),WH); col(ring(SP,1)&((xi+yi)%7>1),f+4,f+13,GLASS); col(SP,L(17),L(17)+1,WH2); d=(np.abs(Y-30)<.6)|(np.abs(X-166)<1.1)|(np.abs(X-150)<.6)|(np.abs(X-182)<.6); col(SP,L(17)+1,L(17)+2,np.where(d&(Y<31),WH,np.where(Y<31,COURT,COURT2)).astype(np.uint8))
room(150,183,1,32,f,'spa')
g=ring(SP,1); col(g&((xi+yi)%5==0),L(17)+2,L(17)+32,WH3); 
for q in(10,20,30): col(g,L(17)+q,L(17)+q+1,WH3)
for x in(151,181): bx(x,x+1,0,1,L(17)+2,L(17)+22,STEEL); bx(x,x+1,0,4,L(17)+16,L(17)+24,WH); bx(x+(1 if x<160 else -1),x+(2 if x<160 else 0),0,2,L(17)+16,L(17)+17,ORG)
# a climbing garden between slides and funnel
bx(318,366,0,30,f-1,f,TURF)
for x in(322,342,362):
    for y in(6,26): bx(x,x+2,y,y+2,f,f+45,TRUNK); bx(x-2,x+4,y-2,y+4,f+30,f+31,WOOD[0])
for y in(6,26): bx(322,364,y,y+1,f+30,f+31,WOOD[2]); bx(322,364,y,y+1,f+40,f+41,YEL)
for x in(322,342,362): bx(x,x+1,0,28,f+30,f+31,WOOD[2],'empty'); bx(x,x+1,0,28,f+40,f+41,RED,'empty')
for x in range(326,362,12): palm(x,16,f,20)
# ------------------------------------------------------------------ windows in the hull
def win(n,dk,w,every,h,x0,x1,p=.8):
    k0=L(n)+Z(dk); h=Z(dk+h)-Z(dk)
    for x in range(x0,x1):
        if x%every<w: 
            c=R(LIT) if False else (LIT[int(hsh(x//every,n)*2.99)] if hsh(x//every,n,2)<p else DARK); v=V[x,:,k0:k0+h]; v[SH[x,:,k0:k0+h]&(v>0)]=c
win(4,6,2,7,4,60,560); win(5,6,3,7,5,40,560); win(6,4,6,7,8,30,560); win(6,5,3,7,5,560,745); win(7,4,6,7,8,26,168); win(7,4,3,7,6,648,745)
r=r8; col(r&(xi%7>1)&(X>60),L(8)+6,L(8)+14,LIT[1],'full'); 
# pods with propellers
for q in range(-22,23):
    r=5.2*np.sqrt(max(0,1-(q/23)**2)); 
    for y in range(12,36):
        for k in range(2,38):
            if np.hypot(y+.5-24,(k+.5-18.75)/2.5)<r: V[84+q,y,k]=HB[0]
bx(78,92,22,26,19,50,HB[1])
for y in range(10,38):
    for k in range(0,40):
        a,b=y+.5-24,(k+.5-19.375)/2.5; d=np.hypot(a,b); th=np.degrees(np.arctan2(b,a))%72
        if d<2.5 or (d<8 and th<34): V[108:110,y,k]=BRONZE
bx(105,109,22,26,16,23,BRONZE)
# rudderless, but with fins and bow thrusters
for x in(690,706,722):
    for k in range(15,38):
        for a in range(-5,6):
            if np.hypot(a,(k+.5-26.25)/2.5)<4.6: v=V[x+a,:,k]; v[SH[x+a,:,k]]=BLK if np.hypot(a,(k+.5-26.25)/2.5)<3.6 else WH2
# ------------------------------------------------------------------ livery on the port side of the shell: eye, lips and coloured waves
side=np.zeros((NX,NZ),np.uint8); xs=846+14*np.clip((K*U-44)/62,0,1)
for i in range(560,862):
    for k in range(60,TOP+10):
        s=xs[min(k,NZ-1)]-(i+.5); z=(k+.5)/2.5     # cells from the stem, height in cells
        # lips around the stem, corner of the mouth drawn up a little
        t=s/46
        if -1<=t<1:
            mid=31.5+3.2*max(t,0)**2; up=mid+8.2*(1-max(t,0)**2.2)*(1-.28*np.exp(-(s/5)**2)); lo=mid-7.6*np.sqrt(max(0,1-max(t,0)**1.8))
            if lo<z<up: side[i,k]=DRED if abs(z-mid)<.8+.5*np.sin(max(t,0)*9) else RED
        # eye, 60 to 108 cells behind the stem
        u=(s-86)/25; 
        if abs(u)<1:
            top=43.5+7.8*(1-abs(u)**2.1); bot=43.5-5.6*(1-abs(u)**1.9)
            if bot<z<top:
                e=np.hypot((s-84),(z-44.4)); side[i,k]=NAVY if (top-z<1.7 or z-bot<1.0) else (WH if np.hypot(s-81.5,z-46.6)<1.4 else BLK if e<2.6 else TEAL if e<4.6 else BLUE if e<6 else WH)
        # waves that run aft from eye and brow
        w=s-104
        if w>0:
            for q,(c,ln,am,h0,th) in enumerate(((NAVY,190,3.0,45.,2.3),(BLUE,165,3.6,41.,2.0),(TEAL,140,4.0,37.2,1.9),(GRN,118,4.2,33.6,1.7),(YEL,96,4.2,30.4,1.6),(RED,74,4.0,27.6,1.5))):
                if w<ln:
                    f_=w/ln; c0=h0+(43.5-h0)*np.exp(-w/16)+am*np.sin(w/ln*4.6)*f_**.6; 
                    if abs(z-c0)<th*(1-f_**2.2): side[i,k]=c
        if 58<s<112:  # brow
            u=(s-86)/27
            if abs(u)<1:
                c0=53.2-3.8*u*u
                if abs(z-c0)<1.3*(1-u*u)+.3 and k<TOP+8: side[i,k]=NAVY
for i in range(560,NX):
    for k in range(60,TOP+10):
        if side[i,k]:
            j=np.nonzero(V[i,:,k])[0]
            if k>=TOP: 
                if len(j) and i>722: V[i,j[-1],k]=side[i,k]
            elif len(j): j=j[-1]; V[i,max(0,j-1):j+1,k]=side[i,k]
# coloured band along the superstructure edge
# ------------------------------------------------------------------ both sides
NY=2*NH; W=np.concatenate([V[:,::-1,:],V],1); CY=NH
for n in range(9,16):
    f=L(n)+2; v=W[int(XA[n])+17:int(XF[n])-36,CY-1,f:L(n+1)]
    x=np.arange(int(XA[n])+17,int(XF[n])-36); q=~((x>380)&(x<469)&(n==9)); v[q]=WH2
W[:,CY-1,L(4)+2:L(6)][(INT[:,1,L(4)+2:L(6)])]=WH2
# engine rooms and tanks stay open; the slides
def tube(pts,r,c,c2=None):
    n=0
    for a,b in zip(pts[:-1],pts[1:]):
        m=int(max(abs(np.subtract(b,a)))*2)+1
        for t in np.linspace(0,1,m,endpoint=False):
            p=np.add(a,np.multiply(np.subtract(b,a),t)); n+=1
            i0,j0,k0=[int(q) for q in p]
            for i in range(i0-r-1,i0+r+2):
                for j in range(j0-r-1,j0+r+2):
                    for k in range(int(k0-2.5*r-1),int(k0+2.5*r+3)):
                        if (i+.5-p[0])**2+(j+.5-p[1])**2+((k+.5-p[2])/2.5)**2<(r+.3)**2 and 0<=j<NY and k<NZ and W[i,j,k]==0: W[i,j,k]=c if (n//14)%2 or not c2 else c2
f=L(16)+2; s0=L(19)+2
def helix(cx,cy,r,k0,k1,turns,a0,sg=1): return [(cx+r*np.cos(a),cy+sg*r*np.sin(a),k) for a,k in zip(np.linspace(a0,a0+turns*2*np.pi,int(turns*26)),np.linspace(k0,k1,int(turns*26)))]
A=[(417,CY+9,s0+32.5),(417,CY+20,s0+31.25)]+helix(392,CY+19,13,s0+30,s0+7.5,2.25,0.2); tube(A,2,YEL,ORG)
B=[(417,CY-9,s0+32.5),(420,CY-20,s0+31.25)]+helix(442,CY-19,13,s0+30,s0+7.5,2.25,3.0,-1); tube(B,2,RED,PINK)
Q=[(424,CY,s0+27.5),(446,CY+8,s0+25),(454,CY+24,s0+20),(446,CY+31,s0+16.25),(420,CY+31,s0+12.5),(400,CY+31,s0+7.5)]; tube(Q,2,BLUE,TEAL)
# supports under the slides
for i in range(376,460):
    for j in range(CY-33,CY+33):
        if (i%9==0 and j%8==0) and W[i,j,s0]==0:
            u=np.nonzero(W[i,j,s0:s0+38])[0]
            if len(u) and W[i,j,s0-1]: W[i,j,s0:s0+u[0]]=WH3
# ------------------------------------------------------------------ lettering
def text(s,hc,font='/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'):
    F=ImageFont.truetype(font,200); b=F.getbbox(s); im=Image.new('L',(b[2]-b[0],b[3]-b[1])); ImageDraw.Draw(im).text((-b[0],-b[1]),s,fill=255,font=F)
    w=round(hc*im.width/im.height); return np.asarray(im.resize((w,round(hc*2.5)),Image.BOX))[::-1].T>120   # cells, layers from below
def write(m,x0,k0,c,depth=2):  # on the outermost cells of both sides, readable from outside
    w,h=m.shape
    for a in range(w):
        for q in range(h):
            if not m[a,q]: continue
            for sg in(-1,1):
                i=x0+a if sg<0 else x0+w-1-a; col_=c(a/w) if callable(c) else c; jj=np.nonzero(W[i,:,k0+q])[0]
                if len(jj):
                    for d in range(depth):
                        j=jj[0]+d if sg<0 else jj[-1]-d
                        if W[i,j,k0+q]: W[i,j,k0+q]=col_
t=text('AIDAnova',12); write(t,250,64,NAVY); LET=[NAVY,RED,YEL,GRN]
t=text('AIDA',12); write(t,249-t.shape[0]//2,L(18)+2+31,NAVY,1)
# a small mouth below the letters of the funnel
for a in range(-11,12):
    u=a/11; h=2.6*(1-u*u)*(1-.3*np.exp(-(a/2)**2)); lo=2.8*np.sqrt(1-u*u)
    for q in range(-8,9):
        if -lo<q/2.5<h:
            for sg in(-1,1):
                i=249+a; k=L(18)+2+16+q; jj=np.nonzero(W[i,:,k])[0]
                if len(jj): j=jj[0] if sg<0 else jj[-1]; W[i,j,k]=DRED if q==0 else RED
t=text('AIDAnova',8); w,h=t.shape  # stern
for a in range(w):
    for q in range(h):
        if t[a,q]:
            j=CY+w//2-1-a; k=L(5)+5+q; ii=np.nonzero(W[:60,j,k])[0]
            if len(ii): W[ii[0]:ii[0]+2,j,k]=NAVY
# lights of the ship, flags
W[704:707,CY+55:CY+57,L(12)+2:L(12)+6]=REDL; W[704:707,CY-57:CY-55,L(12)+2:L(12)+6]=GRNL
k0=L(9)+2; W[25,CY,k0:k0+50]=WH3
for a in range(16):
    for q in range(22): W[26+a,CY,k0+28+q-(a//4)]=BLK if q>=15 else RED if q>=7 else YEL
# ------------------------------------------------------------------ people
print('plan',rng.bit_generator.state['state']['state']%10**9)   # the same number as with 2 layers per cell: the furniture is drawn as before
n=0
def person(i,j,k):
    global n
    if not(2<i<NX-2 and 2<j<NY-2 and 2<k<NZ-15): return
    if W[i-1:i+2,j-1:j+2,k:k+14].any() or not W[i,j,k-1] or W[i,j,k-1] in(POOL,POOL2): return
    W[i,j,k:k+5]=R(PANT); W[i,j,k+5:k+9]=R(SHIRT); W[i,j,k+9:k+11]=R(SKIN); W[i,j,k+11]=R(HAIR); n+=1
def crowd(k,x0,x1,y0,y1,num):
    for _ in range(num): person(int(rng.integers(x0,x1)),CY+int(rng.integers(y0,y1))*(1 if rng.random()<.5 else -1),k)
crowd(L(16)+2,120,700,0,36,900); crowd(L(16)+2,150,664,38,50,300); crowd(L(17)+2,148,690,0,51,700); crowd(L(18)+2,186,312,0,30,90); crowd(L(19)+2,374,460,0,33,60); crowd(L(18)+2,374,460,0,33,60); crowd(L(17)+2,374,460,0,33,60)
crowd(L(7)+2,170,646,42,51,260); 
for d,m in((6,48),(7,38),(8,38)): crowd(L(d)+2,36,780,0,m,650)
crowd(L(6)+2,381,468,0,40,160); crowd(L(6)+7,652,682,0,28,14)
for d in(7,8,9): crowd(L(d)+2,381,468,20,40,70)
for d in(1,2,3,4,5): crowd(L(d)+2,60,800,0,46,130)
for d in range(9,16): crowd(L(d)+2,XA[d]+16,XF[d]-40,48,51,260); crowd(L(d)+2,XA[d],XA[d]+16,0,44,25)
crowd(L(8)+2,745,850,0,30,30); crowd(L(11)+2,703,718,46,54,8)
print('people',n)
print('extent',[np.argwhere(W.any(a))[[0,-1],0].tolist() for a in((1,2),(0,2),(0,1))])
np.save('w.npy',W); W.transpose(2,1,0).tofile('v.raw'); json.dump(dict(pal=PAL,dim=[NX,NY,NZ],o=[-NX//2,-NH]),open('meta.json','w')); print('cells',int((W>0).sum()),'colours',len(PAL)-1)
