# haus.raw: the red mill on the station and the two buildings beside it, 8.4 cells and 21 layers a metre. fluegel-0 ... fluegel-9: the sails with the star at the hub, turned 9 degrees from one to the next
# (a story can turn things only about an upright axis: the sails are shown one after the other, like the pictures of a film). hecke: the hedge on the terrace.
from plan import *
S=U; HS=21; X0,Y0=-28.,-37.9; NX,NY,NZ=370,126,432; V=np.zeros((NX,NY,NZ),np.uint8); rng=np.random.default_rng(1889)
lv=lambda h:int(np.floor(h*HS+.5+1e-6))
gx=((np.arange(NX)+.5)/S+X0)[:,None]*np.ones((1,NY)); gy=((np.arange(NY)+.5)/S+Y0)[None,:]*np.ones((NX,1)); ix=np.arange(NX)[:,None]+np.zeros((1,NY),int); iy=np.arange(NY)[None,:]+np.zeros((NX,1),int)
RED=C(320); RED2=C(4); BLACK=C(0); SLATE=C(72); DARK=C(8); B=C(18,1,BULB); WHITE=C(15); LET=C(151,.3,'#f6ecff'); PANE=C(379); PANEL=C(18,.45,'#ffcf8a'); LEAD=C(71)
CREAM=C(15); CREAM2=C(503); STONE=C(19); STONES=[C(19),C(19),C(19),C(503),C(19)]; STONE2=C(371); GOLD=C(424); GOLD2=C(180); GREEN=C(378); BLUE=C(272); FLAGB=C(1); FLOOR=C(503); INNER=C(71); POSTER=C(4); NIGHT=C(272); INK=C(0); TEAL=C(3); PAINT=C(370); WIN=[C(272),C(272),C(379),PANEL]; WOOD=C(70); MOON=C(503); MOON2=C(72); SIGN=C(151)
def grow(m): p=np.pad(m,1); return p[2:,1:-1]|p[:-2,1:-1]|p[1:-1,2:]|p[1:-1,:-2]|m
def erode(m,n=1):
    for _ in range(n): p=np.pad(m,1); m=m&p[2:,1:-1]&p[:-2,1:-1]&p[1:-1,2:]&p[1:-1,:-2]
    return m
def fill(m,z0,z1,c,empty=False):
    a=np.argwhere(m)
    if not len(a) or z1<=z0: return
    (i0,j0),(i1,j1)=a.min(0),a.max(0)+1; s=(slice(i0,i1),slice(j0,j1),slice(max(0,z0),min(NZ,z1))); v=V[s]; q=np.broadcast_to(m[i0:i1,j0:j1,None],v.shape)
    if empty: q=q&(v==0)
    col=np.broadcast_to(np.asarray(c)[i0:i1,j0:j1,None] if np.ndim(c)==2 else c,v.shape); v[q]=col[q]
box=lambda a,b,c,d:(gx>a)&(gx<b)&(gy>c)&(gy<d)
def disc(x,y): return np.hypot(gx-x,gy-y)
def string(m,z,step,h=2):                          # bulbs in the outermost cells of a mask, every `step` cells
    e=m&~erode(m); V[:,:,z:z+h][e&((ix+iy)%step==0)]=B
def window(face,u,z0,w,h,lit=False,frame=None,arch=False):   # in a wall of two cells: the outer cell is a frame, the inner one the pane. face: outer cells, u: metres along the wall from the middle
    for z in range(z0,z0+h):
        k=(z-z0+.5)/HS; hh=h/HS; m=np.abs(u)<w/2
        if arch: m&=(k<hh-w/2)|(np.hypot(u,k-hh+w/2)<w/2)
        f=face&m; V[:,:,z][f]=0; b=grow(f)&~f; pane=PANEL if lit else PANE; back=(grow(f)&(V[:,:,z]>0)&~grow(np.roll(f,1,0)&0>0)); V[:,:,z][b&m]=np.where((np.floor(u*S)%6==0)|(z%16<1),LEAD,pane)[b&m]
    if frame is not None:
        m=face&(np.abs(u)<w/2+.13); fill(m,z0-3,z0,frame)
def text(t,x,z,y,c,k=1,kz=None,depth=1):           # letters on a wall that looks to the front: x of the middle, z of the lowest layer, y the row of cells
    b=words(t); w=b.shape[0]*k; kz=kz or [3,2]; i=int((x-X0)*S-w/2); L=np.r_[0,np.cumsum([kz[q%len(kz)]*k for q in range(7)])]
    for a in range(b.shape[0]):
        for q in range(7):
            if b[a,q]: V[i+a*k:i+a*k+k,y:y+depth,z+L[q]:z+L[q+1]]=c
row=lambda y:int(np.floor((y-Y0)*S))
# ================================================================ the station: floor, red walls, the roof that is the terrace
TER=lv(4.6); st=box(-15.4,5.4,-33.2,-22.9); fill(st|box(-15.4,-.6,-36.6,-33),0,2,FLOOR); w=st&~erode(st,2); mouth=box(-13.6,-2.4,-34,-32.9)
fill(w&~mouth,2,TER,RED); fill(w&(gx>-.7),2,TER,CREAM); fill(st&(ix%20<2)&(iy%20<2)&~box(-13.7,-2.3,-34,-29.6),2,TER,INNER,True); fill(st,TER-3,TER,RED); fill(w,TER-3,TER,RED)
fill(box(-13.6,-2.4,-29.6,-29.3),2,TER-3,BLACK)                                      # the dark behind the entrance, with a warm glow
for x in np.arange(-13,-2.5,1.5): fill(box(x-.25,x+.25,-29.75,-29.55),30,44,B)
for x in(-13.5,-10.0,-6.0,-2.5): q=disc(x,-33.2)<.33; fill(q,2,TER-3,RED2)
# the canopy: a piece of a large disc; two bands with rows of bulbs
CX,CY=-8.,-26.9; r=disc(CX,CY); ap=(np.abs(gx-CX)<7.25)&(gy<-32.9); c0=ap&(r<10.75); c1=ap&(r<10.45); c2=ap&(r<10.2)
fill(c0,lv(4.35),lv(4.9),RED); fill(c0&(r>10.6),lv(4.75),lv(4.9),RED2); fill(c1,lv(3.75),lv(4.35),RED); fill(c2&(r>9.8),lv(3.55),lv(3.75),RED2)
an=np.floor(np.arctan2(gx-CX,-(gy-CY))*10.4*S).astype(int)
for z in(lv(3.86),lv(4.1)): e=c1&~erode(c1)&(r>10.2); V[:,:,z:z+3][e&(an%4==(0 if z==lv(3.86) else 2))]=B
hang=c2&(an%3==0)&(np.abs(r-10.)<.07)                                                 # strings of lights
for i,j in np.argwhere(hang): 
    n=int(rng.integers(6,20)); x=gx[i,j]; n=0 if abs(x+10.9)<2.6 or abs(x+5.2)<1.6 else n
    for k in range(n): V[i,j,lv(3.55)-1-k]=B if (k+i)%4==1 else RED
for x in(-15.3,-.7):                                                                  # the two round hoods at the sides, each with a sign
    p=(np.abs(gx-x-(.15 if x<-8 else -.15))<1.0)&(gy>-36.2)&(gy<-32.9)&(gx>-16.4); 
    for z in range(0,lv(5.9)):
        h=(z+.5)/HS; m=p&(np.abs(gx-x-(.15 if x<-8 else -.15))<(1.0 if h<4.9 else np.sqrt(max(0,1-(h-4.9)**2)))); e=m&~erode(m,2); V[:,:,z][m if h>4.5 else e]=RED2
        if h>4.9: V[:,:,z][m&(gy<-36.0)&~erode(m,2)]=RED
    f=p&(gy<-36.0); cx=x+(.15 if x<-8 else -.15)
    for z in range(lv(3.0),lv(5.3)):
        k=(z+.5)/HS-4.15; m=f&(np.hypot(gx-cx,k)<.95); V[:,:,z][m]=np.where(np.hypot(gx-cx,k)<.83,INK,RED2)[m]
    j=row(-36.15); text('CAN',cx,lv(4.2),j,C(4,.5,'#ff3020'),1); text('CAN',cx,lv(3.4),j,C(4,.5,'#ff3020'),1); fill(box(cx-.75,cx+.75,-36.3,-36.0),lv(3.16),lv(3.32),TEAL)
for x,t in((-10.9,'EINGANG'),(-5.2,'SOLO')):                                         # signs that hang under the canopy
    n=len(t)*5/S/2+.25; y=-36.4; m=(np.abs(gx-x)<n)&((iy==row(y))|(iy==row(y)+1)); fill(m,lv(2.4),lv(2.4)+25,SIGN); text(t,x,lv(2.4)+4,row(y),RED2,1,[2,3]); 
    for o in(-n+.3,n-.3): fill((np.abs(gx-x-o)<.13)&((iy==row(y))|(iy==row(y)+1)),lv(2.4)+25,lv(3.75),RED)
# railings with crosses: on the canopy along the arc, and along the terrace to the right building
def rail(m,u,per,c=RED2):
    z0=TER if (gy[m]>-34).all() else lv(4.9); h=1.45
    for z in range(z0,z0+int(h*HS)):
        k=(z-z0)/HS; p=(u%per)/per; d=np.minimum(np.abs(p-k/h),np.abs(1-p-k/h))*per; a=m&((d<.13)|((u%per)<.17)|((u%per)>per-.05)|(k<.12)|(k>h-.17)); V[:,:,z][a]=c
for i in range(int((.1-X0)*S),int((5.1-X0)*S),4):                                         # a curtain of lights on the wall under the terrace
    for q in range(int(rng.integers(3,9))): z=TER-8-q*7; j=row(-33.15); V[i,j,z:z+2]=B
rail(ap&(np.abs(r-9.75)<.14),(np.arctan2(gx-CX,-(gy-CY))*9.75)+20,1.55); rail(box(-.1,5.3,-33.25,-32.98),gx+20,1.6)
# ---- MOULIN ROUGE: 14 cells high, slender letters with a high waist, on the edge of the canopy; white in front, dark behind
LT=1.0; GL={'M':[[(0,0),(1.6,14),(4.8,4.5),(8,14),(9.6,0)]],'O':[[(3.3,0),(.9,3),(.6,8),(1.6,12.5),(3.3,14),(5,12.5),(6,8),(5.7,3),(3.3,0)]],'U':[[(.6,14),(.6,4),(1.6,.8),(3.3,0),(5,.8),(6,4),(6,14)]],'L':[[(.7,14),(.7,.3),(5.4,.3),(5.6,1.8)]],'I':[[(.8,0),(.8,14)]],'N':[[(.6,0),(.6,14),(5.8,.4),(5.8,14)]],
 'R':[[(.6,0),(.6,13.8),(3.6,13.8),(5.6,12),(5.4,8.6),(3.4,7),(.8,7)],[(3.,7),(6.2,0)]],'G':[[(5.8,12),(4.4,13.8),(2.4,13.4),(.9,10.5),(.6,5),(1.8,1),(3.6,.2),(5.7,1.2),(5.8,6),(3.8,6)]],'E':[[(5.4,13.7),(.7,13.7),(.7,.3),(5.6,.3)],[(.7,8),(4.4,8)]]}
WD={'M':10.6,'I':2.6,' ':4.2}; TX='MOULIN ROUGE'; tot=sum(WD.get(c,7.4)+1.5 for c in TX)-1.5; at=(CX-X0)*S-tot/2; ZL=lv(4.9); print('letters m',round(tot/S,1))
for c in TX:
    if c!=' ':
        for i in range(int(at)-1,int(at+WD.get(c,7.4))+2):
            x=(i+.5)/S+X0; yy=CY-np.sqrt(10.6**2-(x-CX)**2); j=int((yy-Y0)*S)
            for z in range(ZL,ZL+36):
                if lines(np.array([i+.5-at-.5]),np.array([(z-ZL+.5)*.4-.0]),GL[c])[0]<LT: V[i,j:j+2,z]=LET; V[i,j+2,z]=INK
    at+=WD.get(c,7.4)+1.5
# ================================================================ the mill
rm=disc(MX,MY); th=np.arctan2(gx-MX,-(gy-MY)); NW=12; sec=2*np.pi/NW; tw=((th+sec/2)%sec)-sec/2; k_=np.floor((th+sec/2)/sec).astype(int)
def rad(h): return 3.55 if h<5.3 else 3.35-.30*(h-5.3)/4.1 if h<9.4 else 3.3 if h<9.7 else 2.95-.22*(h-9.7)/2.5
for z in range(TER,lv(12.2)):
    h=(z+.5)/HS; R=rad(h); m=(rm<R)&(rm>R-.42); u=tw*R; out=R-rm; col=np.full(gx.shape,RED2)
    pil=np.abs(np.abs(tw)-sec/2)*R<.24
    if 5.3<h<9.4:
        a=np.abs(u); t_=h-5.75; top=2.55-np.maximum(0,a)*1.1; win=(a<.60)&(t_>0)&(t_<top); fr=(a<.72)&(t_>-.12)&(t_<top+.14)&~win
        diamond=(np.abs(u)+np.abs(h-9.)*1.15<.33); 
        lead=(((u*S*1.25+(z*.4))%5<1)|((u*S*1.25-(z*.4))%5<1)); lit=hsh(k_,5)<.0
        cut=(win|diamond)&(out<.13); m&=~cut; col=np.where(win|diamond,np.where(lead,LEAD,PANE),np.where(fr,RED,RED2))
    elif 9.7<h: a=np.abs(u); t_=h-10.1; fr=(a<.44)&(t_>0)&(t_<1.45-a)&~((a<.30)&(t_<1.2-a)&(t_>.1)); col=np.where(fr,RED,RED2)
    elif h>9.4: col=np.full(gx.shape,RED)
    skin=m&(out<.15); u2=np.abs(np.abs(tw)-sec/2)*R
    if h>5.2 and z%8<3 and not 9.38<h<9.72: col=np.where(skin&(np.abs(u2-.19)<.075),B,col)
    if z%2: col=np.where(col==RED2,RED,col)                                           # two reds in turn, layer by layer: the dark red of the photo
    V[:,:,z][m]=col[m]
for h in(9.5,11.95): z=lv(h); R=rad(h); m=(rm<R)&(rm>R-.42); e=m&~erode(rm<R); V[:,:,z:z+3][e&(np.floor(th*R*S)%4==0)]=B
fill((rm<2.2)&(ix%12<2)&(iy%12<2),TER,lv(12.2),INNER,True); fill(rm<3.0,lv(9.4),lv(9.4)+3,INNER)
for z in range(lv(12.2),lv(13.9)):                                                    # the dark roof
    h=(z+.5)/HS-12.2; R=3.75-.3*h if h<.25 else 3.55-1.75*(h-.25); m=(rm<R)&((rm>R-.75)|(h<.35)); V[:,:,z][m]=np.where((np.abs(tw)*R<.09)|(h<.12),BLACK,SLATE)[m]
e=(rm<3.72)&~erode(rm<3.72); V[:,:,lv(12.2):lv(12.2)+3][e&(np.floor(th*3.7*S)%5==0)]=B
hz=lv(HUB); hood=(np.abs(gx-MX)<.75)&(gy>-34.25)&(gy<-31.5); fill(hood,hz-16,hz+22,DARK); fill((np.abs(gx-MX)<.95)&(gy>-34.35)&(gy<-31.),hz+22,hz+25,BLACK)
jr=row(ROT); fill((np.abs(ix-int((MX-X0)*S)+.0)<2.6)&(iy>=jr+3)&(iy<=row(-34.2)),hz-7,hz+7,C(0,s=1))                          # the axle; the hub of the sails rests on it
AX=int((MX-X0)*S)
# the crescent moon with a face, on a post on the roof
mx,my,mh=-5.55,-32.6,15.6; fill((np.abs(gx-mx+.1)<.13)&(np.abs(gy-my-.05)<.13),lv(12.6),lv(mh-1.2),SLATE)
for z in range(lv(mh-1.75),lv(mh+1.75)):
    h=(z+.5)/HS-mh; u=gx-mx; d1=np.hypot(u,h); d2=np.hypot(u-.75,h-.35); nose=(u>-.95)&(u<-.12-.9*np.abs(h-.02))&(np.abs(h-.02)<.4); lip=(u>-.95)&(np.hypot(u+.62,h+.62)<.24); m=(np.abs(gy-my)<.19)&((d1<1.6)&(d2>1.42)|nose|lip); V[:,:,z][m]=np.where((np.hypot((u+.98)*.8,h-.42)<.15)|(np.abs(h+.62)<.035)&(u>-.8),MOON2,C(503,.12,'#fff0c8'))[m]
# ================================================================ the building on the left
def house(m,h,wall,base=None):
    w=m&~erode(m,2); fill(w,0,lv(h),wall); fill(erode(m,2)&(ix%20<2)&(iy%20<2),0,lv(h)-3,INNER,True); fill(m,lv(h)-3,lv(h),wall)
    if base is not None: fill(w,0,12,base)
L1=box(-27.4,-15.7,-33.0,-22.95); L2=box(-22.2,-16.1,-35.0,-32.8); house(L1,8.6,CREAM,CREAM2); house(L2,7.4,CREAM2,STONE2)
fill(grow(grow(L1)),lv(8.6),lv(8.6)+4,GREEN); fill(L1&~erode(L1,3),lv(8.6)+4,lv(8.6)+7,GREEN)
for q in range(16): fill(box(-22.45,-15.85,-35.25+q*.14,-32.7),lv(7.4)+q*2,lv(7.4)+q*2+2,GREEN if q%4 else C(2))
for x in(-22.0,-16.3): fill(box(x-.2,x+.2,-35.25,-35.0),0,lv(7.4),CREAM)
f=box(-16.9,-16.65,-35.25,-34.98); fill(f,0,lv(7.2),WHITE)                             # the rain pipe
f=L2&(gy<-34.85); u=gx+19.4; j=row(-34.95)                                             # the poster: a city by night, letters above
for z in range(lv(2.4),lv(6.6)):
    h=(z+.5)/HS-2.4; a=f&(np.abs(u)<2.0); sky=np.hypot(u/1.7,(h-.2)/2.5)<1; sil=h<.75+.35*(hsh(np.floor(u*3),1)>.5)+.3*(np.abs(u+.6)<.1); c=np.where((np.abs(u)>1.88)|(h<.12)|(h>4.08),INK,np.where((h>.3)&sky,np.where(sil,INK,np.where(hsh(ix,z//2,4)<.03,C(15,.6,'#fff4d8'),NIGHT)),POSTER)); V[:,:,z][a]=c[a]
text('PARIS',-19.4,lv(5.9),j,WHITE); text('1900',-19.4,lv(5.05),j,GOLD)
for x in(-26.2,-24.2): window((gy<-32.87)&L1,gx-x,lv(2.0),.9,40)
for y in np.arange(-31,-23.5,2.2):                                                    # the other sides
    window((gx<-27.28)&L1,gy-y,lv(1.4),.9,36,y>-28); window((gx<-27.28)&L1,gy-y,lv(5.2),.9,40,y<-28)
for x in np.arange(-26,-16,2.3): window((gy>-23.08)&L1,gx-x,lv(1.4),.9,36); window((gy>-23.08)&L1,gx-x,lv(5.2),.9,40,hsh(int(x),1)<.5)
T=box(-26.6,-23.0,-36.8,-33.2); house(T,9.0,CREAM,CREAM2); fill(grow(grow(grow(T))),lv(9.0),lv(9.25),CREAM2); fill(grow(grow(grow(grow(T)))),lv(9.25),lv(9.5),CREAM); string(grow(grow(grow(grow(T)))),lv(9.3),4)
for x in(-26.4,-23.2): fill(box(x-.12,x+.12,-36.95,-36.78),6,lv(9),CREAM2)
tx,ty=-24.8,-35.
def spire(x,y,z0,prof,cols,sq=0.):                  # a turned body: heights and radii; sq: how square it is
    a,b=np.abs(gx-x),np.abs(gy-y); d=np.maximum(np.maximum(a,b),(a+b)*(.707 if not sq else sq)); H=[p[0] for p in prof]; W_=[p[1] for p in prof]
    for z in range(lv(z0+H[0]),lv(z0+H[-1])):
        h=(z+.5)/HS-z0; R=np.interp(h,H,W_); q=[c for t_,c in cols if h>=t_][-1]; m=(d<max(R,.13))&((d>R-.5)|(z%14<2)|(d<.3)); rib=(np.abs(a-b)<.10)|(np.minimum(a,b)>R-.16)
        V[:,:,z][m]=np.where(rib,CREAM,q)[m] if isinstance(q,(int,np.integer)) else q[0]
spire(tx,ty,9.5,[(0,1.6),(.25,1.65),(.3,1.35),(1.1,1.3),(1.15,1.55),(1.35,1.55),(1.4,1.2),(2.0,.92),(3.2,.66),(4.4,.5),(4.45,.72),(4.6,.72),(4.65,.55),(5.1,.62),(5.4,.5),(5.8,.22),(6.6,.13),(8.9,.1)],[(0,[CREAM2]),(.3,GOLD),(1.15,[CREAM]),(1.4,GOLD),(4.45,[CREAM]),(4.65,GOLD),(5.4,[CREAM2]),(6.6,[SLATE])])
spire(-23.7,-36.3,9.5,[(0,.5),(.2,.5),(.25,.42),(.7,.5),(.75,.3),(1.7,.2),(1.75,.3),(1.9,.38),(2.1,.4),(2.3,.3),(2.45,.13),(2.6,.1)],[(0,[CREAM2]),(.25,GOLD),(1.75,[GOLD2])])
i,j=int((tx-X0)*S),int((ty-Y0)*S); z=lv(16.6); V[i-7:i+4,j:j+1,z:z+3]=GOLD; V[i-7:i-4,j,z+3:z+6]=GOLD; V[i+2:i+5,j,z+3:z+6]=CREAM; V[i+1:i+12,j,lv(18.3)-9:lv(18.3)]=FLAGB; V[i+4:i+12,j,lv(18.3)-10:lv(18.3)-9]=FLAGB; V[i+5:i+12,j,lv(18.3)-9:lv(18.3)-8]=FLAGB
# ================================================================ the building on the right: stone, a round tower with a roof of slate, the word on the wall
R0=box(5.3,15.5,-34.2,-22.95); stone=lambda q=0:np.where(hsh(ix//7,iy//7,q)<.12,STONE2,STONE); house(R0,8.4,STONE,STONE2)
wr=R0&~erode(R0,2)
for z in range(12,lv(8.4)-3,6): m=wr&(hsh((ix+iy)//9+z//6*31,z//6,7)<.10); V[:,:,z:z+3][m]=C(503)
fill(grow(grow(R0)),lv(8.4),lv(8.4)+5,CREAM2)
for q in range(26): 
    d=q*.055; m=(gx>5.35+d)&(gx<15.5-d)&(gy>-34.15+d)&(gy<-23.0-d); fill(m&~erode(m,4),lv(8.4)+5+2*q,lv(8.4)+7+2*q,np.where((ix+iy)%6==0,DARK,SLATE))
m=box(6.85,14.0,-32.65,-24.5); fill(m,lv(8.4)+54,lv(8.4)+57,SLATE); fill(erode(m,2)&(ix%20<2)&(iy%20<2),lv(8.4),lv(8.4)+54,INNER,True)
for x in(7.6,10.3):                                                                    # dormers
    m=box(x-.65,x+.65,-34.1,-33.0); fill(m&~erode(m,2),lv(8.4)+5,lv(8.4)+34,DARK); window((iy==row(-34.05))&m,gx-x,lv(8.4)+10,.7,18,x>9)
    for q in range(6): fill((np.abs(gx-x)<.8-q*.12)&(gy>-34.2)&(gy<-32.7),lv(8.4)+34+2*q,lv(8.4)+36+2*q,DARK)
fr=(gy<-34.08)&R0
for x in(6.9,10.2): window(fr,gx-x,lv(5.6),.85,38,x>9,WOOD); fill((np.abs(gx-x)<.6)&(gy<-34.0)&(gy>-34.35),lv(5.6)+40,lv(5.6)+44,WOOD)
j=row(-34.15)
for i in range(int((5.5-X0)*S),int((11.3-X0)*S)):                                       # Paris, with a curl at the P
    x=(i+.5)/S+X0-5.75
    for z in range(lv(1.5),lv(5.2)):
        h=(z+.5)/HS-1.5; sp=[[(1.25+.62*(1-q/26)*np.cos(-1.9+q*.42)*1.0,2.55+.75*(1-q/26)*np.sin(-1.9+q*.42)) for q in range(20)]]
        L=[[(.72,.1),(.55,1.2),(.62,2.6),(.85,3.2),(1.35,3.35),(1.8,3.0),(1.75,2.4),(1.3,2.05),(1.05,2.35),(1.2,2.7)]]+[[(p+x_*k,.25+y_*1.3) for x_,y_ in s_] for p,k,g_ in((2.0,.75,[[(0,0),(.5,1),(1,0)],[(.2,.4),(.8,.4)]]),(3.0,.62,[[(0,0),(0,1),(.8,.95),(.8,.55),(0,.5)],[(.3,.5),(1,0)]]),(3.85,.2,[[(.5,0),(.5,1)]]),(4.3,.62,[[(1,.9),(.5,1),(.05,.8),(.5,.5),(.95,.25),(.5,0),(0,.1)]])) for s_ in g_]
        if lines(np.array([x]),np.array([h]),L)[0]<.095 and V[i,j,z]: V[i,j,z]=PAINT
for x,y,s_ in((5.0,-34.2,1),): fill((np.abs(gx-5.1)<.2)&(np.abs(gy+34.35)<.2),lv(4.2),lv(4.5),PANEL); fill((np.abs(gx-5.1)<.3)&(np.abs(gy+34.35)<.3)|box(5.0,5.5,-34.45,-34.2),lv(4.5),lv(4.5)+3,BLACK); fill((np.abs(gx-5.1)<.2)&(np.abs(gy+34.35)<.2),lv(4.1),lv(4.2),BLACK)
for y in np.arange(-32.5,-23.5,2.4): window((gx>15.38)&R0,gy-y,lv(1.4),.9,36,y>-28,WOOD); window((gx>15.38)&R0,gy-y,lv(5.2),.9,40,y<-28,WOOD)
for x in np.arange(6.5,15,2.3): window((gy>-23.08)&R0,gx-x,lv(1.4),.9,36,False,WOOD); window((gy>-23.08)&R0,gx-x,lv(5.2),.9,40,hsh(int(x),3)<.5,WOOD)
tx,ty=13.1,-34.9; rt=disc(tx,ty); at_=np.arctan2(gx-tx,-(gy-ty))
prof=[(0,1.75),(4.8,1.75),(5.0,1.9),(8.6,1.9),(9.0,2.1),(9.3,2.15),(9.35,2.0),(11.6,2.0),(11.7,2.12),(12.0,2.3),(12.3,2.3)]
for z in range(0,lv(12.3)):
    h=(z+.5)/HS; R=np.interp(h,*zip(*prof)); m=(rt<R)&(rt>R-.4); c=np.where(hsh(np.floor(at_*R*S)//8+z//9*17,z//9,9)<.14,C(503),STONE)
    if 9.0<h<9.3 or 4.85<h<5.05 or h>11.75: c=np.full(gx.shape,STONE2)
    if 9.7<h<11.2: a=np.abs(((at_+.35)%(np.pi/2.5))-np.pi/5)*R; w_=(a<.36)&((h<10.8)|(np.hypot(a,h-10.8)<.36)); m&=~(w_&(R-rt<.13)); c=np.where(w_,PANEL if 0 else C(272),c)
    if 5.8<h<7.6: a=np.abs(((at_+.35)%(np.pi/2.5))-np.pi/5)*R; w_=(a<.34); m&=~(w_&(R-rt<.13)); c=np.where(w_,PANEL,c)
    V[:,:,z][m]=c[m]
    if rt.min()<R: V[:,:,z][(rt<R-.4)&(z%60<3)]=INNER
fill((rt<1.6)&(ix%8<2)&(iy%8<2),0,lv(12.3),INNER,True)
for h in(11.8,12.1): e=(rt<np.interp(h,*zip(*prof))); string(e,lv(h),4 if h<12 else 3)
for z in range(lv(12.3),lv(18.0)):
    h=(z+.5)/HS-12.3; R=2.35*(1-h/5.7)**.86+.22; m=(rt<R)&((rt>R-.6)|(z%20<2)|(rt<.3)); rib=(np.floor((at_+np.pi)/(2*np.pi)*20)%2==0); V[:,:,z][m]=np.where(rib,SLATE,DARK)[m]
fill(rt<.42,lv(18.0),lv(18.2),BLACK); fill(rt<.2,lv(18.2),lv(18.6),BLACK); fill(rt<.34,lv(18.6),lv(18.85),BLACK); i,j=int((tx-X0)*S),int((ty-Y0)*S); V[i:i+1,j:j+1,lv(18.8):NZ-1]=WHITE
for a in range(13): 
    o=int(round(1.6*np.sin(a*.55))); c=[FLAGB,WHITE,RED2][a*3//13]; V[i+1+a,j,NZ-17+o:NZ-5+o]=c
print('used',len(np.unique(V))); save('haus',V,S,(X0,Y0,0))
# ================================================================ the sails: rows of cells from front to back: bulbs, lattice, lattice, the hub alone. The hub rests on the axle (a=1)
A2=102; ZN=256; c0=A2/2; X,Z=np.meshgrid((np.arange(A2)+.5-c0)/S,((np.arange(ZN)+.5)-ZN/2)/HS,indexing='ij'); SR=5.85; LAT=C(4); BU=B; HB=C(503,.12,'#ffd9b0'); REST=C(0,a=1); W_=[-.62,-.2,.2,.62]
for k in range(10):
    a0=np.radians(29+9*k); F=np.zeros((A2,4,ZN),np.uint8); lat=np.zeros(X.shape,bool); bulbs=[]
    for q in range(4):
        a=a0+q*np.pi/2; u=X*np.cos(a)+Z*np.sin(a); v=-X*np.sin(a)+Z*np.cos(a); L=(u>1.55)&(u<SR)
        lat|=(np.abs(v)<.11)&(u>0)&(u<1.7)|(np.abs(np.abs(v)-.62)<.105)&L|(np.abs(np.abs(v)-.2)<.085)&L
        for s_ in np.arange(1.66,SR,.69): lat|=(np.abs(u-s_)<.095)&(np.abs(v)<.7); bulbs+=[(s_*np.cos(a)-w*np.sin(a),s_*np.sin(a)+w*np.cos(a)) for w in W_]
        lat|=(np.abs(np.abs(v)-(.12+.5*(u-.75)/.8))<.1)&(u>.75)&(u<1.6)
    F[:,1][lat]=LAT; F[:,2][lat]=LAT; R=np.hypot(X,Z); T=np.arctan2(Z,X); star=R<.62+.42*np.abs(((T-a0)*16/2/np.pi)%1-.5)*2; F[:,0][star]=HB; F[:,1][star]=HB; F[:,2][R<.8]=LAT; F[:,3][(R<.55)]=LAT
    n=0
    for q in range(16):
        for r_ in(.3,.62) if q%2 else(.5,.9): x,z=r_*np.cos(a0+(q+.5)*np.pi/8),r_*np.sin(a0+(q+.5)*np.pi/8); bulbs.append((x,z))
    for x,z in bulbs:
        i,j=int(np.floor(x*S+c0)),int(np.floor(z*HS+ZN/2)); 
        if F[i,1,j-2]==0: continue
        if F[i,0,j-2]==0: F[i,0,j-2]=F[i,1,j-2]
        F[i,0,j-1:j+2]=BU; n+=1
    top=int((ZN//2)+7); F[:,3]=0; F[:,3][(np.abs(X)<.42)&(Z*HS>7)&(R<.75)]=LAT; F[:,3,top][np.abs(X[:,0])<.42]=REST
    F[:,2][(np.abs(X)<.42)&(Z*HS>7)&(R<.75)]=LAT; save('fluegel-%d'%k,F,S,((AX-c0)/S+X0,(jr)/S+Y0,(hz-ZN//2)/HS))
print('bulbs on the sails',n)
# ================================================================ the hedge on the terrace, in a trough
n,d,h=36,11,52; F=np.zeros((n,d,h),np.uint8); a,b=np.ogrid[0:n,0:d]; LEAF=[C(288),C(2),C(288)]
F[:,:,0:7]=WOOD; F[2:-2,2:-2,0:5]=0
for z in range(7,h):
    m=(np.minimum(a,n-1-a)>=(hsh(b,z//4,1)<.4))&(np.minimum(b,d-1-b)>=(hsh(a//2,z//4,2)<.4))&(z<h-2+hsh(a//3,b//3,3)*3-1); F[:,:,z][np.broadcast_to(m,(n,d))]=np.asarray(LEAF)[(hsh(a//3+z//5*7,b//3,z//5)*3).astype(int)][m]
save('hecke',F,S,(.2,-31.8,4.6))
