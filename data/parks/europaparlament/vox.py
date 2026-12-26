# European Parliament in Strasbourg, Louise Weiss building: 2.5 cells and 6.25 layers per metre (a layer is 0.4 of a cell).
# x: east, y: north, in metres from a point near the middle of the tower. h: metres above the ground floor. Everything goes into the current folder.
# house.raw: the building. Its glass front (g=1) and the roof with the dome over the chamber (g=2) are parts that the story lifts away: no brick joins them to the rest.
import numpy as np, json
from plan import *
import plan
S=2.5; HS=6.25; X0,Y0=-52.,-149.4; NX,NY,NZ=476,726,384; V=np.zeros((NX,NY,NZ),np.uint8)
lv=lambda h:int(np.floor(h*HS+.5+1e-6))
rng=np.random.default_rng(1999); R=lambda a:a[int(rng.integers(len(a)))]
def erode(m,n=1,rim=False):
    for _ in range(n): p=np.pad(m,1,constant_values=rim); m=m&p[2:,1:-1]&p[:-2,1:-1]&p[1:-1,2:]&p[1:-1,:-2]
    return m
def dilate(m,n=1): return ~erode(~m,n,True)
# ================================================================ colours
STEEL=C(151); STEEL2=C(71); GREY=C(72); WHITE=C(15); BLACK=C(0)
PANE=[C(379),C(379),C(73),C(379),C(379,.3,'#a9c9e6'),C(73,.3,'#b4d2ea')]; LIT=[C(18,.5,'#ffd58a'),C(18,.35,'#ffc46a')]; DARKW=C(272)
ROOF=C(71); SEAM=C(151); ROOFG=C(272); ROOFL=C(379,.3,'#a9c9e6')
SAND=C(128); SAND2=C(335); SANDW=[C(272),C(272),C(379),C(379,.25,'#a9c9e6'),C(18,.5,'#ffd58a')]
WOOD=[C(84),C(128)]; DOME=[C(423),C(6)]; RAIL=C(371); RAIL2=C(84)
FLOOR=C(503); SLATE=[C(72),C(8),C(71)]; COURTD=C(72); COURTL=C(503); COPPER=C(484)
SEAT=C(1); DESK=C(23); DESK2=C(272); PAPER=C(15); HWALL=C(15,.35,'#f2f6ff'); HWALL2=C(151); BOOTH=C(272); HFLOOR=C(8); CEIL=C(15); CEILL=C(15,.8,'#ffffff'); NAVY=C(272); EUB=C(1,.25,'#2a55c0'); GOLD=C(14,.4,'#ffd21c')
LEAF=[C(2),C(10),C(2)]; TRUNK=C(70); GLOBE=[C(10,.35,'#58c060'),C(2,.3,'#2f9a4c'),C(11,.35,'#30c0a8')]; LAMP=C(18,.9,'#ffe2a0')
COAT=[C(c) for c in(0,1,320,272,15,503,8,4,219,3,72,10022)]; PANT=[C(0),C(8),C(272),C(28)]; SKIN=[C(78),C(371),C(422),C(92)]; HAIR=[C(308),C(70),C(19),C(0),C(71)]
# ================================================================ plan
gx=((np.arange(NX)+.5)/S+X0)[:,None]*np.ones((1,NY)); gy=((np.arange(NY)+.5)/S+Y0)[None,:]*np.ones((NX,1)); ix=np.arange(NX)[:,None]+np.zeros((1,NY),int); iy=np.arange(NY)[None,:]+np.zeros((NX,1),int)
r=np.hypot(gx-TX,gy-TY); phi=np.degrees(np.arctan2(gy-TY,gx-TX)); gap=GAP
near=lambda P:plan.near(P,gx,gy); inside=lambda P:plan.inside(P,gx,gy)
wing=inside(FOOT); dE,sE,LE=near(EAST); dW,sW,_=near(WEST)
print('glass front m',round(LE),'wing m2',int(wing.sum()/S/S))
CX,CY=100.,-3.; eg=lambda a,b:np.sqrt(((gx-CX)/a)**2+((gy-CY)/b)**2); EA,EB=25.,31.; eh=eg(EA,EB); ei=eg(EA-1.3,EB-1.3); hw=eg(21.4,27.4)
ZC,CU,CD=21.,19.,15.                              # the shell: middle, height above, depth below
roofh=lambda x:13.5+19.5*np.clip(x,0,140)/137     # the roof rises towards the river
HR=np.floor(roofh(gx)*HS+.5).astype(int)
stw=np.interp(np.abs(gy),[62,105],[12,4.5])
# streets under glass inside the wing: from the tower's side to the front, one pair in the north and one in the south
def strip(P,w): return near(P)[0]<w
STR=strip([(62,-41),(112,-50)],2.8)|strip([(62,-41),(48,-112)],2.8)|strip([(60,38),(114,44)],2.8)|strip([(60,38),(58,104)],2.8)
street=wing&((dE<stw)|(eh<1.13)|STR); block=wing&~street&(dW>1.1)
FH=23; FT=22                                      # layers per storey: wing and tower
def fill(m,z0,z1,c,empty=False):
    a=np.argwhere(m)
    if not len(a) or z1<=z0: return
    (i0,j0),(i1,j1)=a.min(0),a.max(0)+1; s=(slice(i0,i1),slice(j0,j1),slice(max(0,z0),min(NZ,z1))); v=V[s]; q=np.broadcast_to(m[i0:i1,j0:j1,None],v.shape)
    if empty: q=q&(v==0)
    col=np.broadcast_to(np.asarray(c)[i0:i1,j0:j1,None] if np.ndim(c)==2 else c,v.shape); v[q]=col[q]
def fillto(m,Z0,Z1,c,empty=False):                # heights that differ from cell to cell
    for z in range(max(0,int(np.min(Z0[m]) if np.ndim(Z0) else Z0)),min(NZ,int(np.max(Z1[m]) if np.ndim(Z1) else Z1))): fill(m&(z>=Z0)&(z<Z1),z,z+1,c,empty)
def cols(P,rad,Z0,Z1,c,empty=False):
    m=np.zeros(gx.shape,bool)
    for x,y in P:
        i,j=int((x-X0)*S),int((y-Y0)*S); k=4; a=slice(max(0,i-k),i+k+1),slice(max(0,j-k),j+k+1); m[a]|=np.hypot(gx[a]-x,gy[a]-y)<rad
    fillto(m,Z0,Z1,c,empty)
def along(P,step,off=0.):                         # points every `step` metres on a line, `off` metres to its right
    P=np.asarray(P,float); o=[]; at=step/2; d=0
    for a,b in zip(P[:-1],P[1:]):
        l=np.hypot(*(b-a)); t=(b-a)/l
        while at<d+l: o.append(tuple(a+t*(at-d)+off*np.array([t[1],-t[0]]))); at+=step
        d+=l
    return o
wallrun=lambda m:np.where(np.roll(m,3,0)&np.roll(m,-3,0),ix,iy)
# ================================================================ the wing
foot=wing|(r<gap)
wav=np.floor(gx*.55+gy*.18+1.6*np.sin(gy*.33)+.9*np.sin(gx*.41-gy*.2)).astype(int)
fill(foot,0,1,STEEL2); fill(foot,1,2,np.where(street,pick(SLATE,hsh(wav,0,3)),np.where(r<gap,GREY,FLOOR)))
nf=lambda n:(23*n+17<HR-3)
grid=(ix%16<2)&(iy%16<2); deep=erode(block,18)   # deep: rooms that nobody sees; they have pillars, but no floors
for n in range(1,8):
    m=block&nf(n)&~deep
    if m.any(): fill(m,FH*n,FH*n+2,FLOOR)
fillto(block&grid&~(deep&~((ix%32<2)&(iy%32<2))),2,HR-2,STEEL2,True)
balc=dilate(block,4)&street&(dE>3.2)&(eh>1.06); rail=balc&~dilate(block,3)
face=block&~erode(block|(dW<=1.1),2)&(dW>1.1); run=wallrun(face)
for n in range(8):
    z=FH*n; m=balc&nf(n); 
    if n: fill(m,z,z+2,RAIL2); fill(rail&nf(n),z+2,z+5,RAIL); fill(rail&nf(n),z+5,z+7,np.where((ix+iy)%6==0,STEEL2,PANE[5])); fill(rail&nf(n),z+7,z+8,RAIL2)
    fill(face&~nf(n)&(HR-2>z),z,z+2,STEEL); k=hsh(run//5,n,5); w=np.where(run%5==0,STEEL,np.where(k<.25,pick(LIT,k*4),np.where(k<.7,DARKW,PANE[0]))); door=(run%40<4)
    for a in range(z+2,z+FH):
        q=a-z; fill(face&(a<HR-2)&~(door&(q<17)),a,a+1,STEEL if q<3 or q>18 else w)
# green climbers in the winter garden
PL=[p for p in along(EAST,5.4,8.2) if abs(p[1]-CY)>34 or p[0]>129]
for x,y in PL:
    i,j=int((x-X0)*S),int((y-Y0)*S)
    if not street[i,j] or dE[i,j]<7: continue
    t=min(int(HR[i,j])-14,lv(rng.uniform(9,20))); V[i-2:i+3,j-2:j+3,2:4]=COPPER; V[i:i+2,j:j+2,4:t]=TRUNK
    for z in range(8,t+4):
        q=1.6+1.1*np.sin(z*.55+i); a,b=np.ogrid[-3:5,-3:5]; B=V[i-3:i+5,j-3:j+5,z]; B[(np.hypot(a-.5,b-.5)<q+.6)&(B==0)]=LEAF[(z//3+i)%3]
# the glass front: bars and posts of steel outside, panes behind them, gangways inside
G1=(np.abs(gy)<62); c1=dE*S; front=wing&(c1<5.2); top=HR-3; ps=np.floor(sE*S).astype(int)
MUL=ps%6==0; lit=lambda a,b,c:hsh(a,b,c)
for z in range(2,int(top.max())):
    q=z%FH; bar=q<2; half=q==12; k=lit(ps//6,z//FH*2+(q>12),11); p=np.where(k<.1,pick(LIT,k*10),pick(PANE,(k-.1)/.9))
    m=front&(z<top)
    fill(m&(c1<1)&(MUL|bar),z,z+1,STEEL); fill(m&(c1>=1)&(c1<2.6),z,z+1,STEEL if bar else np.where(MUL|half,STEEL,p))
    if bar and z>=FH: fill(m&(c1>=2.6),z,z+1,STEEL,True)
MAINF=front&G1
cols([p for p in along(EAST,7.2,3.1)],.52,2,HR-2,WHITE)
# the low sides towards the lawn and the tower
sw=np.floor(sW*S).astype(int); side=wing&(dW*S<2.6)&(c1>=2.6)
for z in range(2,int(top.max())):
    q=z%FH; k=lit(sw//5,z//FH,12); p=np.where(k<.1,pick(LIT,k*10),np.where(k<.5,DARKW,pick(PANE,(k-.5)*2))); s_=dW*S
    door=(np.abs(gy-TY)<5)&(z<FH)&(gx<62)|((np.abs(gy-40)<3)&(gx<48)&(z<FH))
    fill(side&(z<top)&~door&((s_>=1)|(q<5)|(sw%5==0)),z,z+1,np.where((q<5)|(sw%5==0),STEEL,p))
# roof: sheets of metal with seams, glass over the streets, small windows
rf=dilate(wing,1)&(r>gap-.4); HRr=np.floor(roofh(gx)*HS+.5).astype(int); lidm=(eh<1.17)|((gx>104)&(np.abs(gy-CY)<37))
sk=np.zeros(gx.shape,bool)
for x,y in((40,-70),(24,-66),(24,-88),(38,-92),(22,-110),(14,-128),(34,-112),(66,-72),(78,-68),(40,64),(26,72),(44,82),(28,92),(28,112),(74,62),(84,66),(84,56)):
    for a,b in((0,0),(3.4,0),(0,-4.2),(3.4,-4.2)): sk|=(np.abs(gx-x-a)<1.1)&(np.abs(gy-y-b)<1.5)
rc=np.where(iy%10==0,SEAM,ROOF); gl=STR&(dE>1.6); rc=np.where(gl,np.where((ix%5==0)|(iy%5==0),SEAM,np.where(hsh(ix//5,iy//5,8)<.35,ROOFL,ROOFG)),rc); rc=np.where(sk&~gl,ROOFG,rc); rc=np.where((dE*S<3)|(dW*S<2.5)&wing,SEAM,rc); rc=np.where(wing,rc,SEAM)
fillto(rf,HRr-4,HRr-1,ROOF); fillto(rf,HRr-1,HRr,rc)
def togroup(sl,m,g):                              # hands the cells of a mask over to another part
    v=V[sl]; m=np.broadcast_to(m,v.shape)&(v>0); t=np.arange(256)
    for i in np.unique(v[m]): t[i]=part(int(i),g)
    v[m]=t[v[m]]
kz=np.arange(NZ)[None,None,:]
xs=slice(int((85-X0)*S),NX); togroup((xs,slice(None),slice(2,NZ)),(front&G1)[xs,:,None]&((c1<2.6)[xs,:,None]|((kz[:,:,2:]%FH<2)&(c1<5.2)[xs,:,None]))&(kz[:,:,2:]<(HRr-4)[xs,:,None])&((V[xs,:,2:NZ]!=WHITE)),1)
xs=slice(int((68-X0)*S),NX); togroup((xs,slice(None),slice(0,NZ)),(rf&lidm)[xs,:,None]&(kz>=(HRr-4)[xs,:,None]),2); togroup((xs,slice(None),slice(0,NZ)),(rf&~lidm&G1&((c1<5.2)|~wing)&(gx>95))[xs,:,None]&(kz>=(HRr-4)[xs,:,None]),1)
# ================================================================ the shell of wood with the chamber
zf=lv(14.5); zg=zf+52; ZCUT=zg+14; zce=lv(29.5)
cols([(CX+EA*.6*np.cos(a),CY+EB*.6*np.sin(a)) for a in np.linspace(0,2*np.pi,13)[:-1]],.75,2,lv(12),WHITE)
ang=np.arctan2((gy-CY)/EB,(gx-CX)/EA); rib=np.floor((ang/np.pi+1)*48).astype(int)
for z in range(lv(ZC-CD),lv(ZC+CU)+1):
    h=(z+.5)/HS-ZC; c=CU if h>0 else CD; o=1-(h/c)**2; i_=1-(h/(c-1.3))**2
    if o<=0: continue
    out=eh<np.sqrt(o); inn=(ei<np.sqrt(i_)) if i_>0 else np.zeros_like(out); g=2 if z>=ZCUT else 0
    above=z>=HRr; tone=np.where(above,DOME[1 if z%8==0 else 0],WOOD[1 if z%6==0 else 0]).astype(np.uint8); 
    if g:
        t=np.arange(256)
        for q in DOME+WOOD: t[q]=part(q,2)
        tone=t[tone]
    V[:,:,z][out&inn]=0; V[:,:,z][out&~inn]=tone[out&~inn]
def within(z):
    h=(z+.5)/HS-ZC; c=CU if h>0 else CD; return ei<np.sqrt(max(0,1-(h/(c-1.3))**2))
# floor, rows of seats around the desk of the president, who sits in the west
FX,FY=CX-11.,CY; rr=np.hypot(gx-FX,gy-FY)*S; th=np.degrees(np.arctan2(gy-FY,gx-FX)); R0,PIT,NR=15,4,15
row=np.clip(np.floor((rr-R0)/PIT),-1,NR).astype(int); sub=np.floor(rr-R0).astype(int)%PIT; fan=(np.abs(th)<118)
tier=np.where(fan,np.clip(row,0,NR)*2,0); hall=hw<1.
for z in range(zf-4,zf+2*NR+1): m=within(z)&(hw<1.05)&(z<zf+tier)&(z>=zf-4+np.maximum(0,tier-2)); V[:,:,z][m]=HFLOOR
fillto(within(zf-10)&(ix%14<2)&(iy%14<2),lv(ZC-CD),zf-4,GREY,True)
AIS=(18.5,55,94); aisle=np.zeros(gx.shape,bool)
for a in AIS: aisle|=np.abs(np.abs(th)-a)*np.pi/180*rr<2.0
use=fan&hall&(hw<.955)&(row>=0)&(row<NR)
fillto(use&(sub==0)&~aisle,zf+tier,zf+tier+4,DESK); m=use&(sub==0)&~aisle; fillto(m,zf+tier+4,zf+tier+5,np.where(hsh(ix,iy,31)<.45,PAPER,DESK2))
def seats(p):
    o=[]
    for k in range(NR):
        q=R0+k*PIT+1.5
        for a,b in((-AIS[0],AIS[0]),(AIS[0],AIS[1]),(AIS[1],AIS[2]),(AIS[2],118),(-AIS[1],-AIS[0]),(-AIS[2],-AIS[1]),(-118,-AIS[2])):
            l=np.radians(b-a)*q-5; n=int(l//p)
            for i in range(n+1 if l>0 else 0):
                t=np.radians((a+b)/2)+(i-n/2)*p/q; x,y=FX+q*np.cos(t)/S,FY+q*np.sin(t)/S; e=np.hypot((x-CX)/21.4,(y-CY)/27.4)
                if e<.93: o.append((k,t,int((x-X0)*S),int((y-Y0)*S)))
    u={}; [u.setdefault((i,j),(k,t,i,j)) for k,t,i,j in o]; return list(u.values())
MEP=720; p=4.
while len(seats(p))<MEP: p-=.01
SE=seats(p); print('seats possible',len(SE),'pitch',round(p,2))
while len(SE)>MEP: SE.pop(max(range(len(SE)),key=lambda i:SE[i][0]*1000+abs(SE[i][1])))
sat=0; SITS=[]
for k,t,i,j in SE:
    z=zf+2*k; b=(i+int(round(np.cos(t))),j+int(round(np.sin(t)))) if abs(abs(np.cos(t))-abs(np.sin(t)))>.42 or rng.random()<0 else ((i+int(np.sign(np.cos(t))),j) if k%2 else (i,j+int(np.sign(np.sin(t)))))
    V[i,j,z:z+3]=SEAT
    if V[b[0],b[1],z+1]==0: V[b[0],b[1],z:z+7]=np.where(V[b[0],b[1],z:z+7]==0,SEAT,V[b[0],b[1],z:z+7])
    SITS.append((i,j,z))
    if rng.random()<.86: V[i,j,z+3:z+7]=R(COAT); V[i,j,z+7:z+9]=R(SKIN); V[i,j,z+9]=R(HAIR); sat+=1
print('seats',len(SE),'members seated',sat)
def person(i,j,k,c=None,sit=False):
    n=8 if sit else 11
    if not(2<i<NX-3 and 2<j<NY-3 and k+n<NZ) or V[i-1:i+3,j-1:j+2,k:k+n].any() or (V[i:i+2,j,k-1]==0).any(): return 0
    q=k; b=c or R(COAT)
    if not sit: V[i:i+2,j,k:k+4]=R(PANT); q=k+4
    V[i:i+2,j,q:q+4]=b; V[i:i+2,j,q+4:q+6]=R(SKIN); V[i:i+2,j,q+6]=R(HAIR); return 1
# the president's desk on a platform, and the flag of Europe behind it
plat=hall&(gx<CX-15.2)&(np.abs(gy-CY)<9.5)&(hw<.97); fill(plat,zf,zf+5,DESK2); dk=plat&(gx>=CX-16.6)&(np.abs(gy-CY)<8); fill(dk,zf+5,zf+10,DESK); fill(dk,zf+10,zf+11,WOOD[0])
low=hall&(np.abs(gx-CX+13.6)<.7)&(np.abs(gy-CY)<6); fill(low,zf,zf+5,DESK); fill(low,zf+5,zf+6,WOOD[0]); ji=int((CX-17.6-X0)*S)
for a in range(-7,8,3 if 0 else 2): 
    j=int((CY+a-Y0)*S); V[ji-1:ji+1,j,zf+5:zf+11]=R(COAT) if a else COAT[1]; V[ji-1:ji+1,j,zf+11:zf+13]=R(SKIN); V[ji-1:ji+1,j,zf+13]=R(HAIR)
# the wall of the chamber: panels of light, and dark bands with the windows of the interpreters
wl=(hw>=1)&(hw<1.06); wr=np.floor((np.arctan2((gy-CY)/27.4,(gx-CX)/21.4))*24.4*S).astype(int)
for z in range(zf-4,zce+1):
    m=wl&within(z); q=z-zf; b=22<=q<30 or 40<=q<46
    c=np.where(wr%6==0,HWALL2,BOOTH if b else HWALL) if z<zg+7 else np.full(gx.shape,NAVY); 
    if b: c=np.where((wr//6%3==1)&(wr%6>1)&(wr%6<5),LIT[0],c)
    if z>=ZCUT: c=np.vectorize(lambda i:part(int(i),2))(c) if 0 else np.full(gx.shape,part(NAVY,2))
    V[:,:,z][m]=c[m]
    m2=(hw>=1.06)&within(z)&((z>=zg-1)&(z<zg+2)); V[:,:,z][m2]=HWALL2
fy0=int((CY-Y0)*S)-9; fi=int((CX-21.4*.985-X0)*S)+1; fz=zf+15; stars={(int(round(9+4.6*np.sin(t))),int(round(15+11.5*np.cos(t)))) for t in np.arange(12)*np.pi/6}; assert len(stars)==12
for a in range(19):
    for z in range(32): V[fi-2:fi+1,fy0+a,fz+z]=GOLD if (a,z) in stars or (a,z-1) in stars else EUB
# the gallery for the visitors, all around
gal=(hw<1.06)&(hw>.815); V[:,:,zg-3:zg][gal]=HWALL2; fill(gal&(hw>.9),zg,zg+3,NAVY); fill(gal&(hw>.955)&(hw<1.),zg+3,zg+6,NAVY); par=gal&(hw<.84); fill(par,zg,zg+5,HWALL); fill(par,zg+5,zg+6,STEEL)
gv=0
for q,z in((.872,zg),(.925,zg+3)):
    n=int(2*np.pi*24.4*q*S/3)
    for a in range(n):
        t=2*np.pi*a/n; i,j=int((CX+21.4*q*np.cos(t)-X0)*S),int((CY+27.4*q*np.sin(t)-Y0)*S)
        if V[i,j,z]==0 and V[i,j,z-1]: 
            V[i,j,z:z+2]=SEAT
            if rng.random()<.6: V[i,j,z+2:z+5]=R(COAT); V[i,j,z+5:z+7]=R(SKIN); V[i,j,z+7]=R(HAIR); gv+=1
print('visitors',gv)
bm=np.abs(((np.degrees(np.arctan2(gy-FY,gx-FX))+180)%36)-18)*np.pi/180*rr<1.6; W2,B2,L2=part(CEIL,2),part(CEILL,2),part(STEEL2,2)
cm=(hw<1.08)&within(zce+2); V[:,:,zce:zce+3][cm]=W2; V[:,:,zce][cm&bm&(rr>8)]=B2; V[:,:,zce][cm&(hw>.93)]=L2
# ================================================================ the tower
ea=np.radians(105.); EXC,EYC=3.,4.; el=np.array([(EXC+30.5*np.cos(t)*np.cos(ea)-21.8*np.sin(t)*np.sin(ea),EYC+30.5*np.cos(t)*np.sin(ea)+21.8*np.sin(t)*np.cos(ea)) for t in np.linspace(0,2*np.pi,161)])
dC,sC,LC=near(el); court=inside(el[:-1]); dC=np.where(court,-dC,dC); print('courtyard m round',round(LC,1))
opn=(phi>88)|(phi<-45); RG=47.4; ZT=17*FT; ZO=10*FT; ZF=14*FT-6; tw=(r<RG)&(dC>2.2); topc=np.where(opn,ZO,ZT)
pa=np.floor(((phi+360)%360)/360*2*np.pi*48*S).astype(int); npst=60; pp=((phi+360)%360)/(360/npst); po=np.abs(pp-np.rint(pp))*(360/npst)*np.pi/180*r*S
ENT=(np.abs(phi-111)*np.pi/180*r<5)&(r>20); DO=(np.abs(gy-TY)<4)&(gx>TX)
for k in range(0,18):
    z=FT*k; f=np.where(opn,k<=10,k<=17); m=(r<RG)&(dC>(2.3 if k<3 else 1.0 if k<14 else 5.))&f
    if k: fill(m&((r>39)|(dC<(6.5 if k<14 else 10))|((k==10)&opn)|(k==17)),z,z+2,FLOOR if k<17 else STEEL2);   # nobody sees the middle of the floors: they are left out, but for the terrace and the roof
    if k: fill(m&(r>RG-3.6),z,z+2,STEEL)
    ring=(r>=RG)&(r<TR)
    if k: fill(ring&(~opn|(k<=10)),z,z+2,STEEL)
    if k in(12,14): fill(ring&opn,z,z+3,STEEL)
g8=grid&((r>39)|(dC<10)|((ix%32<2)&(iy%32<2))); fill(tw&g8&~ENT,2,ZO,STEEL2,True); fill(tw&g8&~opn&(dC>6),ZO,ZT,STEEL2,True)
for z in range(2,ZT):
    q=z%FT; kf=z//FT; k=lit(pa//5,kf,21); p=np.where(k<.1,pick(LIT,k*10),np.where(k<.4,DARKW,pick(PANE,(k-.4)/.6))); m=(r>=RG-1.5)&(r<RG)&(~opn|(z<ZO))&~(ENT&(z<2*FT))&~(DO&(z<FT))
    fill(m&(q>1),z,z+1,np.where((q<4)|(pa%5==0),STEEL,p))
posts=(np.abs(r-48.4)<.55)&(po<.95)&~(ENT&(r>40)); fill(posts&(~opn),2,ZT+2,STEEL2,True); fill(posts&opn,2,lv(50),STEEL2,True)
fill((ENT&(r>RG-1.5)&(r<TR)&(np.abs(phi-111)*np.pi/180*r>4)),2,2*FT,STEEL2,True)
# walls between the high and the low half, blades that stand up around the terrace, rings that run on around nothing
for a in(88.,-45.): m=(np.abs(phi-a)*np.pi/180*r<.6)&(r<RG)&(dC>1); fill(m,ZO+2,ZT+2,STEEL)
bl=np.zeros(gx.shape,bool)
BH=[0,10,26,6,18,38,14,2,30,20]
for n,a in enumerate(np.linspace(96,307,21)):      # every tenth of a turn or so a blade; their tops end at different heights, as if the builders had just gone home
    d=((phi+360-a+180)%360-180)*np.pi/180*r; m=(np.abs(d)<.5)&(r>40)&(r<49.)&(dC>3.5); bl|=m; h=ZT-BH[n%10]; fill(m,ZO+2,h,STEEL2); fill(m&(r>43)&(r<45.6),h-34,h-16,0)
gw=~opn&(dC>4.2)&(dC<5.4)
for z in range(ZF,ZT):
    k=lit(np.floor(sC*S/5),z//FT,22); fill(gw,z,z+1,np.where((np.floor(sC*S)%5==0)|(z%FT<3),STEEL,np.where(k<.25,DARKW,pick(PANE,k))))
fill(~opn&(r<RG)&(dC>1.)&(dC<5.4),ZF-3,ZF,STEEL)
# the yard: a net of pink sandstone, windows behind it
NP=36; cp=sC/LC*NP; dp=np.abs(cp-np.rint(cp))*LC/NP; dh=np.abs(cp-np.floor(cp)-.5)*LC/NP; fr=(dC>=0)&(dC<1.5); tone=pick([SAND,SAND,SAND2],hsh(np.rint(cp),0,1))
PASS=(np.abs(phi-111)*np.pi/180*r<3)&(gy>8)|((np.abs(gy-TY)<2.6)&(gx>TX))
for z in range(2,ZF):
    q=z%FT; k=z//FT; ledge=(q<4 and k>2)or z>=ZF-4 or (3<=k<6 and 11<=q<14); post=dp<.72
    if 3<=k<6: post=post|(dh<.4)
    if ledge or True: fill(fr&(post|ledge)&~(PASS&(z<44)&False),z,z+1,np.where((q==21)&post,SAND2,SAND))
    if z<ZF: 
        w=(dC>=1.5)&(dC<2.4)&(~opn|(z<ZO))&~(PASS&(z<44)); a=np.floor(sC*S).astype(int); kk=lit(a//4,z//7 if k>5 else k,23)
        fill(w,z,z+1,np.where((a%4==0)|(q in(9,15) and k>5),STEEL if k>5 else BLACK,np.where(kk<.12,SANDW[4],pick(SANDW[:4],kk) if k>5 else DARKW)))
fill(PASS&(r<TR)&(dC>2.4),2,44,0)
ya=court|(dC<1.5); cd=(gx-EXC)*np.cos(ea)+(gy-EYC)*np.sin(ea); ce=(gx-EXC)*-np.sin(ea)+(gy-EYC)*np.cos(ea); str_=(np.floor(cd/1.6)%2==0)&(np.abs(ce)<15.5-np.abs(cd)*.2)&court; fill(ya&(dC<0),1,2,np.where(np.abs(ce)<.25,COPPER,np.where(str_,COURTL,COURTD)))
bx,by=int((EXC-X0)*S),int((EYC-Y0)*S); fill(np.hypot(gx-EXC,gy-EYC)<3.6,2,3,STEEL2)
for z in range(23):
    q=5.0*np.sqrt(max(0,1-((z-10)/12.6)**2)); a,b=np.ogrid[-6:7,-6:7]; B=V[bx-6:bx+7,by-6:by+7,3+z]; m=np.hypot(a,b)<max(q,1.5); B[m]=np.asarray(GLOBE)[(hsh(a//2,b//2,z//4)*3).astype(int)][m]
# the terrace with trees between the blades
tr=opn&(r<RG)&(dC>2.4); fill(tr,ZO+1,ZO+2,np.where((dC>9)&(dC<13),LEAF[1],COURTL)); nt=0
for a in np.arange(103,303,8.8):
    x,y=TX+33.5*np.cos(np.radians(a)),TY+33.5*np.sin(np.radians(a)); i,j=int((x-X0)*S),int((y-Y0)*S)
    if dC[i,j]<4.6 or r[i,j]>41: continue
    nt+=1; h=int(rng.integers(10,20)); V[i:i+2,j:j+2,ZO+2:ZO+2+h+10]=TRUNK
    for z in range(22): q=4.6*np.sqrt(max(0,1-((z-10)/12.)**2)); a_,b_=np.ogrid[-5:7,-5:7]; B=V[i-5:i+7,j-5:j+7,ZO+2+h+z]; B[(np.hypot(a_-.5,b_-.5)<max(q,1.5))&(B==0)]=LEAF[(z//5+nt)%3]
print('terrace trees',nt)
# the little bridge from the tower to the dome, and two over the gap at the ground
b=(np.abs(gy-CY-1)<1.3)&(gx>TX+44)&(eh>.93)&(gx<80); zb=lv(27.5)//FT*FT; m=b&(r>=RG); fill(m,zb,zb+3,STEEL); e=m&(np.abs(gy-CY-1)>.9); fill(e,zb+3,zb+8,STEEL2); print('small bridge at m',zb/HS)
# ================================================================ people
cnt=0
for _ in range(900): i,j=rng.integers(4,NX-4),rng.integers(4,NY-4); cnt+=person(i,j,2) if (dC[i,j]<-1) or street[i,j] else 0
for _ in range(5000):
    i,j=rng.integers(4,NX-4),rng.integers(4,NY-4)
    if balc[i,j]: cnt+=person(i,j,FH*int(rng.integers(1,8))+2)
    elif tr[i,j]: cnt+=person(i,j,ZO+2)
print('people',cnt,'colours',len(PAL)-1)
V.transpose(2,1,0).tofile('house.raw'); u=np.unique(V); print('cells',int((V>0).sum()),[np.argwhere(V.any(a))[[0,-1],0].tolist() for a in((1,2),(0,2),(0,1))],'used',len(u))
json.dump(dict(pal=PAL,dim=[NX,NY,NZ],o=[int(round((X0-44)*S)),int(round((Y0+4.2)*S))],cut=ZCUT,zf=zf,zg=zg),open('house.json','w'))
