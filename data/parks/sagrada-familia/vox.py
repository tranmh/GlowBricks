# Sagrada Familia, 2 cells and 5 layers per metre (a layer is 0.4 of a cell). x: right = east (Nativity), y: back = north (apse), front = Glory facade.
# All heights are written in cells. lv() turns a level into layers, always rounded to the same side, and H, the middle of a layer, is taken a hair lower: so boxes and masks end at the same layer.
import numpy as np, json, glob
from PIL import Image, ImageDraw, ImageFont
X0,Y0=-96,-14; NX,NY,NZ=184,232,880; V=np.zeros((NX,NY,NZ),np.uint8)
PAL=[None]
def C(c,glow=0,fx=None,light=None):   # c: LDraw code, or several that take turns from layer to layer (build.mjs); light: colour of the glow (free)
    k=dict(color=c)
    if light:k['glowColor']=light
    if glow:k['glow']=glow
    if fx:k['effect']=fx
    if k not in PAL:PAL.append(k)
    return PAL.index(k)
# stone: main tone and two others for single blocks. Codes in turn give the tones between, which LDraw does not have; they are about equally bright, or the stone gets stripes
SAND=[C(19),C((19,503)),C((19,19,151))]; PALE=[C((151,19)),C((503,19)),C((151,151,19))]; BROWN=[C((84,28)),C((84,28,28)),C((84,84,28))]; CAP=C(151)
WHITE=C(15); GOLD=C(14,.45,light='#ffc83c'); ROOF=C(371); BRONZE=C(330); FIG=PALE[0]; PEW=C(422); FLOOR=C(15); FLOOR2=C(19); WOOD=C(370); DOOR=C(86)
PORPH=C((128,335)); BASALT=C(72); GRAN=C(71); LAMP=C(18,.9,light='#ffe3a0'); STAR=C(15,1,light='#ffffff'); CROSS=C(15,.6,light='#eaf6ff'); RED=C(4,.15,light='#d23b2f'); GREEN=C(2); BLUE=C(1,.2,light='#2f7fc8'); ORA=C(462,.15,light='#f08a24'); YEL=C(14,.2,light='#ffd23c'); PURP=C(69,.15,light='#8a3fa8'); LIME=C(27,.15,light='#8fc63f'); SILV=C(151)
# coloured glass: every pane keeps the light it had
COLD=[C(c,.6,light=l) for c,l in((1,'#1e5bd8'),(321,'#2f8fff'),(322,'#19b5c8'),(11,'#1fae7a'),(74,'#54c95a'),(219,'#5a48d0'),(313,'#8fe0ff'))]; WARM=[C(c,.6,light=l) for c,l in((4,'#e0281e'),(123,'#ff5a1f'),(462,'#ff8c1a'),(191,'#ffb81c'),(226,'#ffe04a'),(26,'#c41e5a'),(12,'#ff7a5c'))]
lv=lambda h:int(np.floor(h*2.5+.5+1e-6))   # a level in cells -> layers
def hsh(a,b,c=0):
    a,b,c=[np.asarray(q).astype(np.int64) for q in(a,b,c)]
    h=(a*73856093^b*19349663^c*83492791)&0xffffffff; h=(h^(h>>15))*0x5bd1e995&0xffffffff; h=(h^(h>>13))*0x27d4eb2d&0xffffffff
    return ((h^(h>>15))&0xffff)/65536.
def box(x0,x1,y0,y1,h0,h1):
    a=[max(0,int(np.floor(x0-X0))),min(NX,int(np.ceil(x1-X0))),max(0,int(np.floor(y0-Y0))),min(NY,int(np.ceil(y1-Y0))),max(0,lv(h0)),min(NZ,lv(h1))]
    s=(slice(a[0],a[1]),slice(a[2],a[3]),slice(a[4],a[5]))
    return s,(np.arange(a[0],a[1])+X0+.5)[:,None,None],(np.arange(a[2],a[3])+Y0+.5)[None,:,None],((np.arange(a[4],a[5])+.5)/2.5-1e-3)[None,None,:]
def tone(p,X,Y,H): # courses of stone: 3 tones in blocks
    k=hsh(np.floor((X+Y)/9+np.floor(H/3)*.5),np.floor((X-Y)/9),np.floor(H/3)); return np.where(k<.7,p[0],np.where(k<.86,p[1],p[2])).astype(np.uint8)
def put(s,m,c,only=None):
    v=V[s]; m=np.broadcast_to(m,v.shape)
    if only=='empty': m=m&(v==0)
    if only=='full': m=m&(v>0)
    v[m]=np.broadcast_to(c,v.shape)[m]
def ball(x,y,h,r,c,sq=1):
    s,X,Y,H=box(x-r-1,x+r+1,y-r-1,y+r+1,h-r*sq-1,h+r*sq+1); put(s,(X-x)**2+(Y-y)**2+((H-h)/sq)**2<r*r,c)
def cyl(x,y,r,h0,h1,c,r1=None):
    q=max(r,r1 or 0); s,X,Y,H=box(x-q-1,x+q+1,y-q-1,y+q+1,h0,h1); R=r if r1 is None else r+(r1-r)*(H-h0)/(h1-h0); put(s,(X-x)**2+(Y-y)**2<R*R,c)
def bx(x0,x1,y0,y1,h0,h1,c,only=None):
    s,X,Y,H=box(x0,x1,y0,y1,h0,h1); put(s,True,tone(c,X,Y,H) if isinstance(c,list) else c,only)
def tube(p,q,r,c,r1=None): # from p to q in cells
    p,q=np.array(p,float),np.array(q,float); n=int(np.linalg.norm(q-p)*2)+1
    for i in range(n+1):
        t=i/n; a=p+(q-p)*t; ball(*a,r+((r1 if r1 is not None else r)-r)*t,c)
FONT=ImageFont.truetype([f for f in glob.glob('/usr/share/fonts/**/DejaVuSans-Bold.ttf',recursive=True)][0],200)
def glyph(ch):
    b=FONT.getbbox(ch); im=Image.new('L',(b[2]-b[0],b[3]-b[1])); ImageDraw.Draw(im).text((-b[0],-b[1]),ch,255,font=FONT); return np.array(im)>120
def letters(X_,H,s,top,w=6.4,h=7,step=9): # stacked letters, X_ runs to the right of who reads
    o=np.zeros(np.broadcast_shapes(X_.shape,H.shape),bool)
    for i,ch in enumerate(s):
        g=glyph(ch); u=np.floor((X_/w+.5)*g.shape[1]).astype(int); v=np.floor((top-i*step-H)/h*g.shape[0]).astype(int)
        ok=(u>=0)&(u<g.shape[1])&(v>=0)&(v<g.shape[0]); o|=ok&g[np.clip(v,0,g.shape[0]-1),np.clip(u,0,g.shape[1]-1)]
    return o
CX,CY=0,132
# ================= plan
gx=(np.arange(NX)+X0+.5)[:,None]; gy=(np.arange(NY)+Y0+.5)[None,:]; ax=np.abs(gx)
low=((ax<45)&(gy>34)&(gy<158))|((np.hypot(gx,gy-158)<45)&(gy>=157))|((ax<64)&(np.abs(gy-CY)<22))
high=((ax<18)&(gy>34)&(gy<160))|((np.hypot(gx,gy-160)<24)&(gy>=159))|((ax<62)&(np.abs(gy-CY)<18))
def depth(m,n=60):
    d=np.zeros(m.shape,float); a=m.copy(); i=0
    while a.any() and i<n:
        d+=a; p=np.pad(a,1); b=p[2:,1:-1]&p[:-2,1:-1]&p[1:-1,2:]&p[1:-1,:-2]
        if i%2: b&=p[2:,2:]&p[:-2,:-2]&p[2:,:-2]&p[:-2,2:]
        a=a&b; i+=1
    return d
dl,dh=depth(low),depth(high)
S,X,Y,H=box(X0,X0+NX,Y0,Y0+NY,0,130); 
DL,DH=dl[:,:,None],dh[:,:,None]; L_,HI=low[:,:,None],high[:,:,None]
T=tone(SAND,X,Y,H)
# floor and steps
pad=low.copy()
for i in range(7):
    p=np.pad(pad,1); pad=p[2:,1:-1]|p[:-2,1:-1]|p[1:-1,2:]|p[1:-1,:-2]|pad
    if i in(2,4,6): put(S,pad[:,:,None]&(H<{2:2,4:1.5,6:1}[i]),PALE[1],'empty')
put(S,L_&(H<2.5)&(H>=2),np.where((np.floor(X/5)+np.floor(Y/5))%2==0,FLOOR,FLOOR2).astype(np.uint8)); put(S,L_&(H<2),PALE[1])
# coordinate along the walls, bay number
ang=np.arctan2(gx,gy-158); inap=gy>158
trans=(np.abs(gy-CY)<24)&(ax>45)
sl=np.where(trans,ax-54,np.where(inap,ang*45,gy-37)); 
ul=np.where(trans,sl,np.where(inap,(sl+7.85)%15.7-7.85,(sl%15)-7.5))
bay=np.where(trans,50,np.where(inap,20+np.round(sl/15.7),np.floor(sl/15))).astype(int)
ang2=np.arctan2(gx,gy-160); trans2=(ax>19); inap2=gy>160
sh=np.where(trans2,ax-20,np.where(inap2,ang2*24,gy-37)); uh=np.where(trans2,(sh%14)-7,np.where(inap2,(sh+5.4)%10.8-5.4,(sh%15)-7.5))
side=np.broadcast_to(gx>0,low.shape)
def lancet(u,H,h0,h1,w): return (H>h0)&(H<h1)&(np.abs(u)<w*np.sqrt(np.clip((h1-H)/(w*2.2),0,1)))
def glass(s,H):
    k=hsh(np.floor(s/1.5)[:,:,None],np.floor(H/2),7); lev=np.floor((k*.55+np.clip(H/110,0,1)*.45)*6.99).astype(int)
    return np.where(side[:,:,None],np.array(COLD,np.uint8)[lev],np.array(WARM,np.uint8)[lev]).astype(np.uint8)
def windows(d,s,u,wall,H0,H1,shapes,th):
    U=u[:,:,None]; w=np.zeros(wall.shape,bool)
    for f in shapes: w|=f(U,H)
    w&=wall; mull=((H%7)<1)
    put(S,w,0); g=w&(d[:,:,None]==th); put(S,g,np.where(mull,PALE[0],glass(s,H)))
# ---- lower walls with two rows of windows
wl=L_&(DL<=3)&(H>=2)&(H<62); put(S,wl,T)
low1=[lambda u,H:lancet(u-3,H,8,26,2.3),lambda u,H:lancet(u+3,H,8,26,2.3),lambda u,H:np.hypot(u,H-28.5)<2.6]
low2=[lambda u,H:lancet(u-3.6,H,34,50,1.9),lambda u,H:lancet(u,H,34,53,1.4),lambda u,H:lancet(u+3.6,H,34,50,1.9),lambda u,H:np.hypot(u,H-56.5)<2.7]
windows(dl,sl,ul,wl&(ax[:,:,None]<60),0,62,low1+low2,3)
# buttresses and string courses
out=np.zeros(low.shape,bool); p=np.pad(low,2); 
o1=(p[3:-1,2:-2]|p[1:-3,2:-2]|p[2:-2,3:-1]|p[2:-2,1:-3])&~low; p=np.pad(low|o1,2); o2=(p[3:-1,2:-2]|p[1:-3,2:-2]|p[2:-2,3:-1]|p[2:-2,1:-3])&~low&~o1
O=o1|o2; ok=(ax<62)&(gy>38)
put(S,(O&ok&(np.abs(ul)>5.9))[:,:,None]&(H<66),T); put(S,(o1&ok)[:,:,None]&(((H>30.5)&(H<32))|((H>60)&(H<62))|(H<5)),PALE[0])
# window surrounds stand out a little
ring=lancet(ul[:,:,None],H,6,32.5,6.2)&~lancet(ul[:,:,None],H,6,30.5,5.2); put(S,(o1&ok)[:,:,None]&ring,PALE[2],'empty')
# gables above every bay
gab=(low&(dl<=2)&ok)[:,:,None]&(H>=62)&(H<62+np.maximum(0,(6.4-np.abs(ul[:,:,None])))*2.6); put(S,gab,PALE[0]); put(S,gab&(np.hypot(ul[:,:,None],H-67)<2.2),0)
# ---- aisle roof
hr=62+(DL-1)*.42; put(S,L_&~HI&(H<hr)&(H>=hr-2)&(DL>2),ROOF)
# ---- high walls, from the arches up
wh=HI&(DH<=3)&(H>=50)&(H<104); put(S,wh,T); endw=(ax[:,:,None]>58)
up=[lambda u,H:lancet(u-2.6,H,76,93,1.8),lambda u,H:lancet(u+2.6,H,76,93,1.8),lambda u,H:np.hypot(u,H-97)<2.4]
windows(dh,sh,uh,wh&~endw&(gy>38)[:,:,None],0,0,up,3)
# rose windows at the ends of the transept and above the Glory doors
for (u,m) in((gy-CY+0*gx,(ax>58)&(ax<62)),(gx+0*gy,(gy>34)&(gy<38)&(ax<17))):
    U=u[:,:,None]; r=np.hypot(U,H-86); a=np.arctan2(H-86,U); w=(m&high)[:,:,None]&(r<10); d=w&(DH==3)
    put(S,w,0); k=np.floor((a/np.pi+1)*8).astype(int)+np.floor(r/3).astype(int)*3
    put(S,d,np.where((np.abs(((a/np.pi+1)*8)%1-.5)>.4)&(r>3)|(np.abs(r-6.5)<.5),PALE[0],np.where(X>0,np.array(COLD,np.uint8)[k%7],np.where(Y<40,np.array((WARM+COLD)[::2],np.uint8)[k%7],np.array(WARM,np.uint8)[k%7]))).astype(np.uint8))
gh=(high&(dh<=2)&(ax<58)&(gy>38))[:,:,None]&(H>=104)&(H<104+np.maximum(0,5.6-np.abs(uh[:,:,None]))*2.2); put(S,gh,PALE[0])
hr=103+(DH-1)*.85; put(S,HI&(H<hr)&(H>=hr-2.5)&(DH>2),ROOF)
# ---- vaults like tree tops
def vault(m,h,a,c):
    q=np.abs(np.cos(np.pi*(gx-15.5)/15))*np.abs(np.cos(np.pi*(gy-37)/15)); hv=(h+a*(1-q))[:,:,None]
    put(S,m[:,:,None]&(H>hv)&(H<hv+2.2),PALE[0]); e=(q<.10)[:,:,None]; put(S,m[:,:,None]&e&(H>hv)&(H<hv+1),LAMP)
    st=(np.abs(((np.arctan2(((gy-37+7.5)%15)-7.5,((gx-15.5+7.5)%15)-7.5)/np.pi*8)%1)-.5)<.16)&(q<.9)
    put(S,(m&st)[:,:,None]&(H>hv)&(H<hv+.6)&~e,YEL)
vault(low&(dl>1)&(~high|(dh<=2)),50,6,0); vault(high&(dh>1)&~((np.hypot(gx,gy-CY)<9)),90,7,0)
# ---- columns like trees
def column(x,y,r,h,hv,c,spread=5.5):
    cyl(x,y,r+1.4,2.5,5,c); s,X_,Y_,H_=box(x-r-1,x+r+1,y-r-1,y+r+1,5,h); a=np.arctan2(Y_-y,X_-x); put(s,np.hypot(X_-x,Y_-y)<r*(1+.13*np.cos(8*a+H_*.12)),c)
    ball(x,y,h,r+1.1,CAP)
    for i in(1,-1):
        for j in(1,-1): tube((x,y,h),(x+i*spread,y+j*spread,hv+2),1.35,PALE[1],1.1)
for k in range(6):
    y=37+15*k
    if y>112.5: continue
    for sg in(1,-1):
        if y<112 or 1:
            column(sg*15.5,y if k else 40,2.3,46,90,BASALT if k%2 else GRAN); column(sg*30,y if k else 40,1.8,32,50,SAND[1])
for i in(1,-1):
    for j in(1,-1): column(i*15.5,CY+j*15.5,3.6,54,90,PORPH,7)
    for j in(1,-1): column(i*30,CY+j*16,2.4,46,90,BASALT); column(i*45,CY+j*16,2.4,46,90,GRAN)
for a in np.radians([-75,-50,-25,0,25,50,75]): column(22*np.sin(a),160+22*np.cos(a),2.2,46,88,PORPH,4)
# ---- inside: pews, galleries, altar with canopy, organ, lamps
for y in range(48,108,4):
    for sg in(1,-1): bx(min(sg*3,sg*13),max(sg*3,sg*13),y,y+1,2.5,4.5,PEW); bx(min(sg*3,sg*13),max(sg*3,sg*13),y+1,y+2,2.5,3.5,PEW)
s_=(low&(dl>3)&(dl<13)&(ax>31)&(gy<110)&(gy>38)); put(S,s_[:,:,None]&(H>28)&(H<30),PALE[0]); put(S,(s_&(dl==12))[:,:,None]&(H>=30)&(H<32.5),PALE[2])
for y in range(48,104,8):
    for sg in(1,-1): cyl(sg*32,y,.9,2.5,28.2,PALE[1])
bx(-14,14,146,170,2.5,4,WHITE); bx(-4,4,154,158,4,7,PORPH)
for i in(1,-1):
    for j in(1,-1): cyl(i*8,156+j*8,.9,4,25,GOLD)
s,X_,Y_,H_=box(-13,13,143,169,24,30); r=np.hypot(X_,Y_-156); put(s,(r<12.6)&(H_<26),GOLD); put(s,(r<8)&(H_>25)&(H_<28),RED); put(s,(r<4)&(H_>27),LAMP)
for x in range(-12,13,2):
    if abs(x)<13: cyl(x+.01,176-abs(x)*.25,1.05,2.5,24-abs(x)*.7+(x%4),SILV)
# ================= towers
def crown(cx,cy,h0,h,dx,dy,cols):  # coloured pinnacle with ring, cross and white balls
    H1=h-13; s,X_,Y_,H_=box(cx-6,cx+6,cy-6,cy+6,h0,H1+1); a=np.arctan2(Y_-cy,X_-cx); r=np.hypot(X_-cx,Y_-cy); t=(H_-h0)/(H1-h0)
    R=3.3-1.1*t+.9*np.maximum(0,np.sin(H_*.55)); band=np.floor((H_*.45+a/np.pi*2)).astype(int)%len(cols); put(s,r<R,np.array(cols,np.uint8)[band])
    hc=h-6.5; s,X_,Y_,H_=box(cx-8,cx+8,cy-8,cy+8,H1-1,h+1); u=(X_-cx)*dy+(Y_-cy)*dx; w=(X_-cx)*dx+(Y_-cy)*dy; q=np.maximum(np.abs(u),np.abs(H_-hc)); 
    sh=(np.abs(w)<1.6)&(np.abs(u)<5.6)&(np.abs(H_-hc)<6.5)&(np.abs(u)+np.abs(H_-hc)<9.5); put(s,sh,cols[0]); put(s,sh&(np.hypot(u,H_-hc)<4),YEL); put(s,sh&((np.abs(u)<1.05)|(np.abs(H_-hc)<1)),GOLD)
    for i in(1,-1):
        for j in(1,-1): ball(cx+i*4.6*abs(dy),cy+i*4.6*abs(dx),hc+j*4.4,1.7,WHITE)
def tower(cx,cy,h,r,p,dx,dy,word,cols,h0=2,n=12):
    hb=h-36; s,X_,Y_,H_=box(cx-r-2,cx+r+2,cy-r-2,cy+r+2,h0,hb); a=np.arctan2(Y_-cy,X_-cx)/(2*np.pi)+.5; rr=np.hypot(X_-cx,Y_-cy)
    k=np.clip(H_/hb,0,1); R=r*(1-.66*k**2.7); rib=((a*n+.25)%1)<.52
    wall=(rr<R+.35*rib)&(rr>R-2.4); put(s,rr<R,0); put(s,wall,tone(p,X_,Y_,H_))
    # tall openings with stone louvres between the ribs
    m=H_%8; hole=wall&~rib&(H_>66)&(H_<hb-5)&(m<4.8); put(s,hole,0); put(s,wall&~rib&(H_>66)&(m>4.8)&(m<5.8),p[2])
    put(s,wall&(np.abs(H_%32-16)<1),PALE[0]); put(s,(rr<R)&(H_>hb-3),PALE[0]); put(s,(rr<R-2)&(H_%24<1.5),p[1])
    # spiral stair
    d=np.abs(((a-H_/14.)%1)-.5); put(s,(rr<R-2)&(H_<hb-6)&((rr<1.2)|(d<.085)),PALE[1])
    if word:
        u=(X_-cx)*(-dy)+(Y_-cy)*dx; f=(X_-cx)*dx+(Y_-cy)*dy; top=66+8*13; W=len(word)*9
        pan=wall&(f>0)&(np.abs(u)<4)&(H_<top+1)&(H_>top-W); put(s,(rr<R)&(rr>R-2.4)&(f>0)&(np.abs(u)<4)&(H_<top+1)&(H_>top-W),p[1]); put(s,pan&(rr>R-1.6)&letters(u,H_,word,top),GOLD)
    crown(cx,cy,hb-1,h,abs(dx),abs(dy),cols)
crowns=[[RED,YEL,WHITE],[ORA,WHITE,LIME],[RED,WHITE,GOLD],[PURP,YEL,WHITE]]
words=['HOSANNA','SANCTUS','SANCTUS','HOSANNA']
for i,(o,h) in enumerate(((-31,196),(-11,214),(11,214),(31,196))): tower(68,CY+o,h,9.2,BROWN,1,0,words[i],crowns[i])
for i,(o,h) in enumerate(((-31,206),(-11,224),(11,224),(31,206))): tower(-68,CY+o,h,9.2,PALE,-1,0,words[i],crowns[(i+1)%4])
for i,(o,h) in enumerate(((-31,226),(-11,240),(11,240),(31,226))): tower(o,24,h,9.6,SAND,0,-1,words[i],crowns[(i+2)%4])
def great(cx,cy,h0,hb,r,p,n,e,tw=0,th=3.0,per=15.):
    s,X_,Y_,H_=box(cx-r-2,cx+r+2,cy-r-2,cy+r+2,h0,hb); a=np.arctan2(Y_-cy,X_-cx)/(2*np.pi)+.5; rr=np.hypot(X_-cx,Y_-cy); k=(H_-h0)/(hb-h0)
    R=r*(1-e*k**1.7); f=np.abs((a*n)%1-.5)*2; R=R*(1+.05*f); wall=(rr<R)&(rr>R-th); put(s,rr<R,0); put(s,wall,tone(p,X_,Y_,H_)); m=(H_-h0)%per
    put(s,wall&(f<.62*(1-m/(per*.8)))&(m>1.5)&(m<per*.8)&(H_<hb-20)&(H_>h0+14),0); put(s,wall&(f>.9),PALE[2]); put(s,(rr<R)&(m<1.5),p[1]); put(s,(rr<R)&(H_>hb-3),PALE[0])
    put(s,(rr<1.6)&(m>=1.5),LAMP)
# Jesus: 172.5 m with the glass cross
great(0,CY,92,302,17.2,SAND,12,.60); s,X_,Y_,H_=box(-12,12,CY-12,CY+12,296,312); rr=np.hypot(X_,Y_-CY); put(s,(rr<9-(H_-298)*.45)&(H_>=300),BLUE); put(s,(np.abs(rr-7.6)<1)&(H_>298)&(H_<304)&((np.arctan2(Y_-CY,X_)/np.pi*6)%1<.55),WHITE)
s,X_,Y_,H_=box(-15,15,CY-15,CY+15,306,345); A,Bq=np.abs(X_),np.abs(Y_-CY); fl=3.1+0*H_; core=(np.maximum(A,Bq)<fl); fx=fy=3.1+0*A+0*Bq
arm=((A<12)&(Bq<fx)&(np.abs(H_-328)<fx))|((Bq<12)&(A<fy)&(np.abs(H_-328)<fy)); put(s,core|arm,CROSS); put(s,(core|arm)&(np.abs(H_%4-2)<.3)&(np.maximum(A,Bq)<5),STAR)
# the four evangelists, with their figures
for i,j,c in((1,1,GOLD),(1,-1,ORA),(-1,1,WHITE),(-1,-1,YEL)):
    x,y=i*23.5,CY+j*23.5; great(x,y,58,246,9.6,SAND,8,.62,th=2.6,per=12.); cyl(x,y,3.8,245,253,WHITE,2.5); cyl(x,y,3,253,262,WHITE,2); ball(x,y,264,2.8,c)
    s,X_,Y_,H_=box(x-10,x+10,y-2,y+2,250,268); u=np.abs(X_-x); put(s,(H_<256+u*1.05)&(H_>251+u*.9)&(u<9.5),STAR); bx(x-2,x+2,y-4,y+4,247,250,GOLD)
# Mary: with the star
great(0,176,90,254,13.6,PALE,12,.62,th=2.8,per=13.); cyl(0,176,4.6,253,262,BLUE,2); 
for d in([1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1],*[[a*.6,b*.6,c*.6] for a in(1,-1) for b in(1,-1) for c in(1,-1)]): tube((0,176,268),(d[0]*9,176+d[1]*9,268+d[2]*8.5),2.3,STAR,.75)
# pinnacles with fruit on the gables
fr=[RED,ORA,LIME,PURP,YEL,GREEN]; n=0
for sg in(1,-1):
    for k in range(5):
        y=44.5+15*k; n+=1; cyl(sg*44,y,1.5,74,84,PALE[2],1.1); ball(sg*44,y,85.5,2.9,fr[n%6]); ball(sg*44,y,88.5,1.6,fr[(n+2)%6])
        if y<108: cyl(sg*17,y,1.4,112,120,PALE[2],1); ball(sg*17,y,121.5,2.6,fr[(n+3)%6])
    for k in range(6): cyl(sg*45.4,37+15*k,1.6,64,73,PALE[0],.8)
for a in np.arange(-4,5): x,y=43.6*np.sin(a*15.7/45),158+43.6*np.cos(a*15.7/45); cyl(x,y,1.5,72,82,PALE[2],1.1); ball(x,y,83.5,2.7,fr[(a+4)%6]); x,y=45.4*np.sin((a+.5)*15.7/45),158+45.4*np.cos((a+.5)*15.7/45); (abs(a+.5)<4.4) and cyl(x,y,1.6,64,72,PALE[0],.8)
# sacristies and the chapel of the Assumption
def dome(x,y,r,h,p):
    s,X_,Y_,H_=box(x-r-1,x+r+1,y-r-1,y+r+1,0,h); a=np.arctan2(Y_-y,X_-x)/(2*np.pi); rr=np.hypot(X_-x,Y_-y); k=np.clip((H_-24)/(h-24),0,1); f=np.abs((a*12)%1-.5)*2; R=r*(1-k**1.9)**.75*(1+.06*f); w=(rr<R)&(rr>R-2.6); put(s,rr<R,0); put(s,w,tone(p,X_,Y_,H_)); put(s,w&(f>.86),WHITE); put(s,(rr<R)&(H_<2.5),FLOOR)
    hol=w&(f<.45)&(((H_>7)&(H_<20))|((H_>28)&(H_<h-14)&((H_%8)<4.5))); g=hol&(rr<R-1.5); put(s,hol,0); put(s,g,np.where(H_%8<4,COLD[1] if x>0 else WARM[2],COLD[3] if x>0 else WARM[3]))
    cyl(x,y,2.4,h-5,h+5,WHITE,1); ball(x,y,h+6,2,GOLD)
dome(42,198,14,84,SAND); dome(-42,198,14,84,SAND); dome(0,209,8,52,PALE)
np.save('a.npy',V)
# ================= Nativity facade: stone that seems to grow
def noise(a,b,sc,sd):
    a,b=np.broadcast_arrays(a/sc,b/sc); i,j=np.floor(a),np.floor(b); u,v=a-i,b-j; u,v=u*u*(3-2*u),v*v*(3-2*v); h=lambda p,q:hsh(p+50,q+50,sd)
    return (h(i,j)*(1-u)+h(i+1,j)*u)*(1-v)+(h(i,j+1)*(1-u)+h(i+1,j+1)*u)*v
def person(x,y,h,c=FIG,s=1.):
    cyl(x,y,1.25*s,h,h+4*s,c,.95*s); ball(x,y,h+4.9*s,1.1*s,c)
s,X_,Y_,H_=box(60,84,CY-44,CY+44,2,112); dy=Y_-CY; ay=np.abs(dy); nz=noise(dy,H_,5,1)*2.6+noise(dy,H_,2.4,2)*1.7
gm=(H_<104-ay*3.3); gs=(np.abs(ay-21)<13)&(H_<76-np.abs(ay-21)*3.6); base=(ay<40)&(H_<22); mass=(gm&(ay<12))|gs|base|((ay<34)&(H_<48))
fr_=74+nz-np.clip(H_/104,0,1)*4; m=mass&(X_<fr_)&(X_>60); v=V[s]; put(s,m&((v==0)|(X_>76)|(H_<60)),tone(BROWN,X_,Y_,H_))
edge=((np.abs(H_-(104-ay*3.3))<4)&(ay<12))|((np.abs(H_-(76-np.abs(ay-21)*3.6))<3.6)&(np.abs(ay-21)<13)); put(s,m&edge&(X_>fr_-2.5),PALE[1])
def portal(o,w,hh,back,g):
    a=np.abs(dy-o); q=a<w*np.sqrt(np.clip(1-(H_-2)/(hh-2),0,1)); st=np.clip((w*np.sqrt(np.clip(1-(H_-2)/(hh-2),0,1))-a)/2.2,0,3); put(s,q&(X_>fr_-1-st*4.4),0); put(s,q&(X_<=fr_-1-st*4.4)&(X_>fr_-2.6-st*4.4)&(V[s]>0),np.where((st%.9)<.4,PALE[1],WOOD))
    dr=q&(H_<16)&(a<w*.6)&(X_>62); put(s,dr&(X_>64),0); put(s,dr&(X_<=64)&(X_>62),np.where(((np.floor(dy)%3==0)|(np.floor(H_*2.5)%9==0)),GREEN,BRONZE)); put(s,(np.hypot(dy-o,H_-hh*.62)<w*.25)&(X_>62)&(X_<fr_-6)&q,g)
portal(0,9.5,62,0,LAMP); portal(-22,7.2,44,0,COLD[1]); portal(22,7.2,44,0,COLD[3])
for (y,h) in((-6,25),(6,25),(-3,33),(3,33),(0,41),(-17,20),(-27,20),(17,20),(27,20),(-22,29),(22,29),(-33,24),(33,24),(-11.5,24),(11.5,24),(-11.5,38),(11.5,38),(-22,54),(22,54),(-4,70),(4,70)):
    f=float(74+noise(np.array(y+0.),np.array(h+0.),5,1)*2.6); bx(66,f+1,CY+y-1.6,CY+y+1.6,h-2,h,BROWN[2]); person(f-.6,CY+y,h)
ball(73,CY,58,2.8,STAR); tube((73,CY,58),(72,CY,50),1.6,STAR,1.2)
bx(66,72,CY-11,CY+11,98,103,BROWN); s,X_,Y_,H_=box(60,80,CY-8,CY+8,102,146); r=np.hypot(X_-69,Y_-CY); put(s,(r<6.4*(1-((H_-102)/42)**1.5)*(1+.12*np.sin(H_*1.6)))&(H_<144),GREEN)
for i in range(16): a=i*2.4; hh=106+i*2.1; r=6*(1-((hh-102)/42)**1.5); ball(69+r*np.cos(a),CY+r*np.sin(a),hh,1.15,WHITE)
cyl(69,CY,1.4,132,152,RED); bx(68,70,CY-4,CY+4,150,152,GOLD)
for o in(-21,21): bx(66,70,CY+o-6,CY+o+6,92,95,BROWN[2])
# ================= Passion facade: leaning columns like bones
bx(-66,-61,CY-40,CY+40,2,58,PALE)
for o,w in((0,7),(-21,5),(21,5)): bx(-67,-64.9,CY+o-w,CY+o+w,2,20,0); bx(-65,-63,CY+o-w,CY+o+w,2,20,DOOR); bx(-65,-64.4,CY+o-.5,CY+o+.5,2,20,GOLD)
for o in(-38,-24,-10,10,24,38):
    t=o*.72; tube((-91,CY+o,3),(-80,CY+t,44),2.3,PALE[2],2.6); cyl(-91,CY+o,4,1,5,PALE[1],2.6); cyl(-91,CY+o,4.4,0,1.5,PALE[1])
s,X_,Y_,H_=box(-88,-62,CY-37,CY+37,40,92); ay=np.abs(Y_-CY); f=(-62-X_)/26; rf=44+(1-ay/37)*8-f*2; put(s,(H_>rf)&(H_<rf+3.5)&(ay<36-f*3),PALE[0]); ped=62+(1-ay/36)*24; X9=(X_>-81)&(X_<-75)
put(s,X9&(H_>ped)&(H_<ped+4)&(ay<35),PALE[2]); put(s,(X_>-81)&(X_<-61)&(H_>ped+1)&(H_<ped+3)&(ay<35)&(np.abs(ay-14)>0),PALE[1],'empty')
for i in range(-9,9): y=CY+(i+.5)*3.7; ay0=abs(y-CY); cyl(-78,y,1.25,44+(1-ay0/37)*8-1,62+(1-ay0/36)*24+1,PALE[1])
bx(-79,-77,CY-1,CY+1,86,98,GOLD); bx(-79,-77,CY-4,CY+4,93,95,GOLD)
for y in(-30,-14,-12,12,15,30): bx(-74,-70,CY+y-2.5,CY+y+2.5,2,6,PALE[1]); person(-72,CY+y,6,FIG,1.5)
for y in(-16,-13,14,18): h=52+(1-abs(y)/37)*8-1; person(-69,CY+y,h-4,FIG,1.4)
cyl(-71,CY,1.8,2,14,PALE[1]); person(-71,CY,13,FIG,1.5)
bx(-71,-65,CY-11,CY+11,116,120,PALE); s,X_,Y_,H_=box(-75,-61,CY-5,CY+5,118,136); person(-68,CY,120,GOLD,2.4)
for o in(-21,21): bx(-70,-66,CY+o-6,CY+o+6,100,103,PALE)
# ================= Glory facade: great porch, clouds and lanterns
bx(-42,42,20,36,2,60,SAND,'empty'); bx(-38,38,24,32,2,52,0) if 0 else None
s,X_,Y_,H_=box(-44,44,-2,36,2,64); 
for o,w,hh in((0,8,40),(-21,6,30),(21,6,30),(-36,4,24),(36,4,24)):
    q=np.abs(X_-o)<w*np.sqrt(np.clip(1-(H_-2)/(hh-2),0,1)); put(s,q&(Y_>=10)&(Y_<33),0); put(s,q&(Y_>=33)&(Y_<36)&(H_<20),np.where(np.floor(X_)%4==0,GOLD,BRONZE)); put(s,q&(Y_>=33)&(Y_<36)&(H_>=20),np.where(hsh(np.floor(X_/1.5),np.floor(H_/2),3)<.5,WARM[3],COLD[1])); 
for i,x in enumerate((-40,-27,-14,14,27,40)): column(x,4,2.6,30,42,PORPH if i%2 else BASALT,4.5)
s,X_,Y_,H_=box(-46,46,-3,22,42,60); put(s,(H_<47+(Y_+3)*.35)&(H_>43+(Y_+3)*.2),PALE[0])
for i,x in enumerate((-40,-30,-20,-10,0,10,20,30,40)):
    hh=84-abs(x)*.7; y=6; s,X_,Y_,H_=box(x-6,x+6,y-6,y+6,46,hh+4); r=np.hypot(X_-x,Y_-y); k=np.clip((H_-46)/(hh-46),0,1); R=4.9*(1-k)**.8+.75; put(s,(r<R),tone(PALE,X_,Y_,H_)); a=np.arctan2(Y_-y,X_-x)/np.pi*4; put(s,(r<R)&(r>R-1.2)&((a%1)<.4)&(H_%6<3.4)&(H_>49)&(k<.8),LAMP); ball(x,y,hh+2,2,GOLD if i%2 else WHITE)
for x,h in((-34,60),(-22,68),(-8,74),(8,74),(22,68),(34,60)):
    s,X_,Y_,H_=box(x-6,x+6,8,20,44,h+4); put(s,np.abs(X_-x)+0*Y_<2,SAND[0],'empty') if 0 else None
    cyl(x,14.0,2,51,h,WHITE); 
    for d in(-3,0,3): ball(x+d,13.5,h-abs(d)*.4,2.9,WHITE)
bx(-11,11,21,27,104,109,SAND); 
f=V[:,:,5]>0
for z in range(5): q=V[:,:,z]; q[f&(q==0)]=PALE[1]
np.save('a.npy',V); nz=np.argwhere(V.any((1,2)))[[0,-1],0],np.argwhere(V.any((0,2)))[[0,-1],0],np.argwhere(V.any((0,1)))[[0,-1],0]
V.transpose(2,1,0).tofile('v.raw'); json.dump(dict(pal=PAL,dim=[NX,NY,NZ],o=[X0,Y0]),open('meta.json','w')); print('cells',int((V>0).sum()),'colours',len(PAL)-1,[list(map(int,q)) for q in nz])
