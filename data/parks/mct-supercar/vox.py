# Voxels of the car. x: -80..79, y: 0 (front)..331, z: layers (0.4 of a cell: 2.5 layers are one cell). Writes one raw grid per actor and meta.json to the current folder.
# X, Y, Z and every number compared with them are in CELLS. Depths below the surface (dt, tp, dtw) are counted in half cells.
import numpy as np, json
from PIL import Image, ImageDraw, ImageFont
NX,NY,NZ=160,340,225
xc=(np.arange(NX)-80+.5).astype(np.float32); yc=(np.arange(NY)+.5).astype(np.float32); zc=((np.arange(NZ)+.5)*.4-1e-4).astype(np.float32) # a hair lower: every fifth layer has its middle on a whole cell
X=np.abs(xc)[:,None,None]; SX=xc[:,None,None]; Y=yc[None,:,None]; Z=zc[None,None,:]
PAL=[None]
def look(c,glow=0,gc=None,fx=None): # c: LDraw code; gc: the colour of the light, free RGB
    k=dict(color=c)
    if glow: k['glow']=glow
    if gc: k['glowColor']=gc
    if fx: k['effect']=fx
    if k not in PAL: PAL.append(k)
    return PAL.index(k)
# 4 Red, 320 Dark_Red, 0 Black, 72 Dark_Bluish_Grey, 151 Very_Light_Bluish_Grey, 71 Light_Bluish_Grey, 15 White, 322 Medium_Azure, 462 Medium_Orange, 321 Dark_Azure, 14 Yellow
RED=look(4); DRED=look(320); BLK=look(0); CARB=look(0); CORE=look(72); GLASS=look(0); SIL=look(151); DSIL=look(71); YEL=look(14)
WHITE=look(15,.35,'#ffffff'); CYAN=look(322,.9,'#00d8ff'); DRL=look(15,1,'#e8f6ff'); ORANGE=look(462,.8,'#ff6a00','pulse'); SCREEN=look(321,.8,'#38b6ff'); RGLOW=look(4,.7,'#ff1020')
def curve(pts,s=4):
    p=np.array(pts,float); g=np.arange(-40,NY+40)+.5
    v=np.interp(g,p[:,0],p[:,1]); k=np.exp(-.5*(np.arange(-3*s,3*s+1)/s)**2); k/=k.sum()
    v=np.convolve(np.pad(v,3*s,'edge'),k,'valid'); return v[40:40+NY].astype(np.float32)
hc=curve([(0,21),(4,26),(12,31),(30,36),(60,42),(100,50),(120,52),(200,55),(250,58),(290,58.5),(312,58),(330,57)],3)
w =curve([(0,46),(4,53),(12,61),(30,67),(62,70.5),(95,68),(140,66.5),(200,68.5),(248,72.5),(290,69.5),(310,64),(324,57)],3)
g=lambda y0,s:np.exp(-.5*((yc-y0)/s)**2)
bf=17*g(56,30); br=11*g(246,34)
W=w[None,:,None]; 
zm=np.minimum(28,hc*.72)
def sup(u,n): return np.clip(1-np.clip(u,0,1)**n,0,1)**(1/n)
xa=np.abs(xc)[:,None]
top=hc[None,:]+bf[None,:]*np.exp(-.5*((xa-53)/11)**2)+br[None,:]*np.exp(-.5*((xa-55)/13)**2)
T=zm+(top-zm)*sup(xa/w[None,:],4.2); T=np.where(xa<w[None,:],T,0)
zmz=zm[None,:,None]
tuck=np.where(Z<zmz,1-.07*np.clip((zmz-Z)/22,0,1)**2,1)
body=(Z<T[:,:,None])&(X<W*tuck)&(Z>7)
ys=np.interp(zc,[0,7,12,18,22,60],[5,4,1.5,3,0,0]); ye=np.interp(zc,[0,8,16,30,44,56,70],[302,303,309,317,321,323,323])
body&=(Y>ys[None,None,:]+ (X/60)**4*4)&(Y<ye[None,None,:]-(X/64)**4*7)
# splitter
body|=(Z>5)&(Z<7.1)&(X<62-0*Y)&(Y>1+(X/40)**2*2.2)&(Y<40)
# greenhouse
roof=curve([(92,46),(98,51),(125,68),(146,79.5),(165,84),(182,83.6),(202,80),(232,70),(262,62.5),(288,58.5),(300,54)],4)
wg=curve([(92,46),(112,55),(150,58),(200,57),(250,48),(285,36),(305,24)],5)
bs=hc-8
R=bs+(roof-bs)*sup(xa/wg[None,:],2.7); R=np.where((xa<wg[None,:])&(yc[None,:]>94)&(yc[None,:]<300),R,0)
R-=1.0*np.exp(-.5*(xa/9)**2)*np.exp(-.5*((yc[None,:]-172)/30)**2)*1.6   # double bubble
green=(Z<R[:,:,None])&(Z>40)&~body
occ=body|green
# wheels: arches
AF,AR,RW=62.,248.,23.5
def rad(y0,z0=RW): return np.sqrt((Y-y0)**2+(Z-z0)**2)
arch=((rad(AF)<26.6)|(rad(AR)<26.9))&(X>42)
# cabin
cab=(Y>112)&(Y<216)&(X<47.5)&(Z>13)
def erode(a,n):
    for i in range(n): # n cells, that is 2.5 layers each: 3, 2, 3, ...
        p=np.pad(a,1)
        a=a&p[2:,1:-1,1:-1]&p[:-2,1:-1,1:-1]&p[1:-1,2:,1:-1]&p[1:-1,:-2,1:-1]
        for _ in range(3-i%2):
            p=np.pad(a,1); a=a&p[1:-1,1:-1,2:]&p[1:-1,1:-1,:-2]
    return a
solid=occ.copy()
# outside depths
def first(a,ax,rev=False):
    b=np.flip(a,ax) if rev else a
    i=np.argmax(b,ax); n=a.shape[ax]; i=np.where(b.any(ax),i,9999); return np.where(i==9999,9999,n-1-i) if rev else i
iy=np.arange(NY)[None,:,None]; iz=np.arange(NZ)[None,None,:]; ix=np.arange(NX)[:,None,None]
df=iy-first(solid,1)[:,None,:]; db=first(solid,1,True)[:,None,:]-iy; dt=(first(solid,2,True)[:,:,None]-iz)*.8
sr=first(solid,0,True)[None]-ix; sl=ix-first(solid,0)[None]; ds=np.where(SX>0,sr,sl)
core3=erode(solid,3)
col=np.zeros(solid.shape,np.uint8)
col[solid]=RED; col[core3]=CORE
col[body&(Z<8.6)]=BLK
# ---- text
import glob
F=[f for f in glob.glob('/usr/share/fonts/**/*Bold*.ttf',recursive=True) if 'DejaVuSans-Bold.' in f or 'LiberationSans-Bold.' in f][0]
def text(u,v,uc,vc,h,s='MCT',stretch=1.0,bold=0):
    # u right, v up, both in cells -> bool
    f=ImageFont.truetype(F,400); b=f.getbbox(s); im=Image.new('L',(b[2]-b[0]+20,b[3]-b[1]+20)); ImageDraw.Draw(im).text((10-b[0],10-b[1]),s,255,font=f,stroke_width=bold)
    a=np.array(im)>127; k=(b[3]-b[1])/h
    px=np.floor((u-uc)*k/stretch+a.shape[1]/2).astype(int); py=np.floor(a.shape[0]/2-(v-vc)*k).astype(int)
    ok=(px>=0)&(px<a.shape[1])&(py>=0)&(py<a.shape[0]); return ok&a[np.clip(py,0,a.shape[0]-1),np.clip(px,0,a.shape[1]-1)]
# ---- front
fr=solid&(Y<34)
mid=(X<27)&(Z>9)&(Z<20); sid=(X>31)&(X<56)&(Z>9)&(Z<19+0*X)
hole=fr&(mid|sid)&(df<7); slat=(np.floor(Z/1.5)%3==0)
col[hole]=BLK; cut=hole&(df<4)&~slat; 
col[fr&(X>31)&(X<56)&(Z>19)&(Z<21)&(df<3)]=DRL
plate=fr&(X<21)&(Z>9)&(Z<21)&(df<5); cut&=~plate; col[plate]=BLK
col[plate&text(SX,Z,0,15,8.6,bold=4,stretch=1.35)&(df<2)]=WHITE
# headlights
def ell(y0,x0,ry,rx): return np.sqrt(((Y-y0)/ry)**2+((X-x0-(Y-y0)*.12)/rx)**2)
e=ell(23,50,14.5,8); hl=solid&(Y<45)&(Z>25)&(e<1)
hring=solid&(Y<45)&(dt<8)&(e>=1)&(e<1.16); col[hring]=BLK
# ---- hood: two vents and shut lines
col[body&(dt<3)&(Y>72)&(Y<90)&(X>12)&(X<30)&(((Y+X*.4)%6)<3.2)]=BLK
col[body&(dt<2)&(np.abs(X-(31+(Y-40)*.06))<.55)&(Y>34)&(Y<97)]=BLK
# ---- sides
side=body&(ds<2)&(X>40)
def line(a,b,c,d,t=.55): # rounded rectangle outline in y,z
    q=np.maximum(np.abs(Y-(a+b)/2)-(b-a)/2+6,0); r=np.maximum(np.abs(Z-(c+d)/2)-(d-c)/2+6,0)
    return np.abs(np.hypot(q,r)-6)<t
col[side&line(112,206,14,60)&(Z<50)]=BLK
col[side&(Y>92)&(Y<218)&(Z<12)]=CARB
glow=body&(ds<2)&(X>40)&(Y>92)&(Y<216)&(Z>8.4)&(Z<9.7); col[glow]=CYAN
scoop=body&(Y>207+(50-Z)*.5)&(Y<222)&(Z>27)&(Z<50)&(X>45)
sc=scoop&(ds<10); col[sc]=BLK; cut|=sc&(ds<7)&(Y>210+(50-Z)*.5)&(Y<221)&(np.abs(Z-38)>1.2)
u=np.where(SX>0,Y,-Y); uc=np.where(SX>0,160.,-160.)
col[side&text(u,Z,uc,30.5,19,bold=6)]=WHITE
col[side&(Y>188)&(Y<198)&(Z>42)&(Z<43.6)]=BLK
# ---- rear
re=solid&(Y>270)
panel=re&(db<6)&(Z<34)&(X<52); col[panel]=CARB
cut|=re&(db<9)&(Z<17)&(X<46)&((X%11)<8)&(Z>8.6)
col[re&(db<12)&(Z<17)&(X<48)]=BLK
rr=np.hypot(X-11,Z-24.5)
ex=re&(rr<7)&(db<14); col[ex]=SIL; col[ex&(rr<4.8)]=ORANGE; cut|=ex&(rr<4.8)&(db<6)
pl=re&(X<19)&(Z>34)&(Z<45.5)&(db<4); col[pl]=look(15,.15,'#f4f6fa')
col[pl&(db<2)&text(-SX,Z,0,39.7,8,bold=6)]=BLK
rl=np.hypot(X-44,Z-40.5); bar=(Z>46)&(Z<49.1)&(X<58)
tail=re&(db<4)&(bar|(rl<7.6)); col[re&(db<4)&(rl<9)&~tail]=BLK
tl_in=(rl>2.4)&(rl<4.4)&~bar
# engine under slats
en=solid&(Y>234)&(Y<286)&(X<25-(Y-234)*.12)&(dt<5); col[en]=BLK; col[en&(((Y-234)%8)>4.6)]=ORANGE
# ---- cabin inside
lower=body.copy()
near=(Y>108)&(Y<220)&(X<51)&(Z>10); col[body&near&core3]=BLK
bodyocc=(body|(green&(Y>224)))&~arch&~cut&~cab
col[bodyocc&(erode(arch|True,0))&((rad(AF)<28.6)|(rad(AR)<28.9))&(X>40)&(ds>1)]=BLK
col[bodyocc&(ds<2)&(X>42)&((np.abs(rad(AF)-27.4)<.8)|(np.abs(rad(AR)-27.7)<.8))]=CARB
inner=np.zeros(solid.shape,bool)
def add(m,c):
    global inner
    m=m&cab; inner|=m; col[m]=c
add((Z<15),BLK); add((Z<15)&(X>8)&(X<44)&(Y<150)&(Y>126),DRED)
dash=(Y<126-np.maximum(0,44-Z)*.25)&(Z<48-(X/47)**2*3); add(dash,BLK); add(dash&(Z>38)&(Z<40),RED)
add(dash&(Y>123)&(np.abs(SX-24)<10)&(Z>41)&(Z<46),SCREEN); add(dash&(Y>122.5)&(X<8)&(Z>33)&(Z<45),SCREEN); add(dash&(Y>123)&(SX<-10)&(SX>-38)&(Z>41)&(Z<44.5)&text(-SX,Z,24,42.8,3.6),WHITE)
con=(X<7)&(Z<27+(Y<128)*8); add(con,CARB); add((X<1.6)&(np.abs(Y-146)<1.6)&(Z<36),SIL); add((X<2.6)&(np.abs(Y-146)<2.6)&(Z>34)&(Z<38),RED)
add((X<5.5)&(np.abs(Y-162)<6)&(Z<28)&(Z>26),SCREEN)
# wheel: centre (24,136,42), leaning
def swheel():
    n=np.array([0,-.9,.43]); dy=Y-136; dz=Z-42; dx=SX-24
    h=dy*n[1]+dz*n[2]; r=np.sqrt(np.maximum(dx**2+dy**2+dz**2-h**2,0)); return h,r,dx,dz
h,r,dx,dz=swheel(); ring=(np.abs(h)<1.5)&(np.abs(r-10)<1.6); add(ring,BLK); add((np.abs(h)<1.3)&(r<10)&((np.abs(dz)<1.6)|((np.abs(dx)<1.4)&(dz<0))),SIL); add((np.abs(h)<1.6)&(r<3.2),RED)
add((np.abs(dx)<2)&(Y<136)&(Y>118)&(np.abs(Z-42+ (136-Y)*.2)<2),BLK)
# 2 seats
sx=X-25; asx=np.abs(sx)
cush=(asx<14.5)&(Y>146)&(Y<186)&(Z<24+np.maximum(asx-9,0)*.9-(Y>150)*0); add(cush,BLK); add(cush&(asx<8.5),RED)
by=184+(Z-22)*.22; back=(Y>by-np.maximum(asx-9,0)*.9)&(Y<by+10)&(Z>13)&(Z<64)&(asx<14.5-np.maximum(Z-50,0)*.32); add(back,BLK); add(back&(asx<8.5-np.maximum(Z-50,0)*.1),RED)
head=(Y>by-1)&(Y<by+8)&(Z>=62)&(Z<74)&(asx<12); add(head,BLK); add(head&(Y<by+1.2)&text(SX,Z,np.where(SX>0,25.,-25.),68,7,bold=2,stretch=.98),WHITE)
add((np.abs(asx-6)<1.3)&(Y>by-1.6)&(Y<by+.5)&(Z>24)&(Z<60),YEL)
bodyocc|=inner
# mirrors
mir=((X-71.5)/7)**2+((Y-124)/3.6)**2+((Z-57)/4)**2<1; st=(X>59.5)&(X<69)&(np.abs(Y-124)<2)&(np.abs(Z-(53+(X-60)*.35))<2.5)
st|=(X>58)&(X<63)&(np.abs(Y-124)<2)&(Z>40)&(Z<55)
m=(mir|st)&~bodyocc; col[m&st]=BLK; col[m&mir]=RED; col[m&mir&(Y>125.8)&(np.abs(Z-57)<2.6)]=SIL; bodyocc|=m
# slots for the wing posts
wy=(Y>300)&(Y<309); post=(np.abs(X-30)<2.5)&wy
bodyocc&=~((np.abs(X-30)<3.5)&(Y>299)&(Y<310)&(Z>36))
ex_=bodyocc&~erode(bodyocc,1)&(col==CORE); tp=(first(bodyocc,2,True)[:,:,None]-iz)*.8
col[ex_]=BLK; col[bodyocc&(tp<4)&(col==CORE)]=RED; col[ex_&(tp<4)]=RED
A={}
tailm=tail&bodyocc; hlm=hl&bodyocc; bodyocc&=~tailm&~hlm
A['body']=(bodyocc,col)
c=np.where(tl_in,look(320,.1,'#5c0008'),look(4,.45,'#ff0a1a')).astype(np.uint8); c=np.broadcast_to(c,solid.shape); A['tail']=(tailm,c)
led=np.minimum.reduce([np.hypot(Y-a,X-b) for a,b in((17,46),(17,52.5),(27,47.8),(27,54.2))])
c=np.where(led<2.7,look(15,1,'#ffffff'),look(212,.45,'#9fd4ff')).astype(np.uint8); c=np.broadcast_to(c,solid.shape); A['head']=(hlm,c)
# ---- roof module
gs=green&(Y<=224); shell=gs&~erode(R[:,:,None]>Z,3)&~((X<47)&(Z<44))&~bodyocc&(Y>98) # the corners of the headrests reach into the lining of the roof; the first two rows of the windscreen would hang on nothing
cr=np.zeros(solid.shape,np.uint8); cr[shell]=RED
out=shell&~erode((R[:,:,None]>Z),1)
cr[shell&~out]=RED
rf=roof[None,:,None]; bt=hc[None,:,None]
yA=np.interp(zc,roof[92:166],yc[92:166])[None,None,:]
ws=(Y<yA+26)&(Y<147)&(X<wg[None,:,None]*.80-(Z-50)*.10)&(Z<78.5); cr[shell&ws]=GLASS
belt=np.interp(yc,[110,224],[53,60])[None,:,None]
sw=(Z>belt)&(Z<rf-7-np.maximum(Y-190,0)*.12)&(Y>yA+15)&(Y<212)&(X>30)&~ws; cr[shell&sw]=GLASS
cr[shell&sw&(np.abs(Y-186)<1.6)]=RED
A['roof']=(shell,cr)
# ---- wing
ch=(Y-298)/22; zt=77.5+ch*2.5-(X/62)**2*1.5; wing=(Y>298)&(Y<320)&(X<62)&(Z<zt)&(Z>zt-2.6-np.sin(np.clip(ch,0,1)*np.pi)*.8)
endp=(X>=60)&(X<63)&(Y>294)&(Y<322)&(Z>68)&(Z<81.5)
wo=wing|endp|(post&(Z>38)&(Z<77)); cw=np.zeros(solid.shape,np.uint8); cw[wo]=CARB; cw[endp&~wing]=RED
dtw=(first(wo,2,True)[:,:,None]-iz)*.8; cw[wing&(Y>318.9)&(dtw>.5)&(dtw<2.5)]=RGLOW
cw[wing&(dtw<2)&text(-SX,-Y,0,-308,13,bold=4,stretch=1.5)]=WHITE
A['wing']=(wo,cw)
# ---- wheel (outside = +x), 23 wide
wx=ix-0.0+.5; ry=np.hypot(Y-24,Z-23.5); an=np.arctan2(Z-23.5,Y-24); inb=(wx<23)
tire=inb&(ry>18.3)&(ry<23.5-np.maximum(np.abs(wx-11.5)-8.5,0)*.7); rim=inb&(ry<=18.3)&(ry>16.4)&(wx<22)
f=np.abs(((an/(2*np.pi)*5+.25)%1)-.5)*2*np.pi/5  # distance in angle from a spoke
spoke=inb&(wx>17.5-ry*0)&(wx<21.5-np.maximum(6-ry,0)*.3)&(ry<=17)&((ry*np.abs(np.abs(f)-.0)<2.7+ry*.06)&~((ry>9)&(ry*f<.9))|(ry<5))
cc=np.zeros(solid.shape,np.uint8); wh=tire|rim|spoke; cc[tire]=BLK; cc[rim]=DSIL; cc[spoke]=SIL; cc[spoke&(ry<3)]=RED; cc[tire&(wx>21)&(np.abs(ry-20)<.6)]=YEL
A['wheel']=(wh,cc)
sw_=(an*14/(2*np.pi)*1+ry*.12); hol=(ry>8)&(ry<13.5)&((sw_%1)<.28)&((ry%2.6)<1.5)
hot='#ff5a10'; disc=inb&(wx>10)&(wx<14)&(ry<14.8); hub=inb&(wx<17)&(ry<5)
cal=inb&(wx>6)&(wx<17)&(ry>8)&(ry<16)&(np.abs(an)<.62)
db_=disc|hub|cal; cc=np.zeros(solid.shape,np.uint8); cc[disc]=look(71,0,hot); cc[disc&hol]=look(8,0,'#ffd060'); cc[hub]=look(0,0,'#a02000'); cc[cal]=look(14,.3,'#ffd21a'); cc[cal&(wx>16)&(np.abs(Z-23.5)<1)]=BLK
A['brake']=(db_,cc)
A['brakel']=tuple(np.concatenate([q[:17][::-1],q[17:]*0]) for q in(db_,cc))
# ---- fire
L=(Y-2); fr_=np.hypot(X-11,Z-12.)*1.0; f1=(fr_<5.2*np.clip(1-L/42,0,1)**.7*(1+.15*np.sin(L*.7)))&(L>0)&(L<42)
cc=np.zeros(solid.shape,np.uint8); cc[f1]=look(462,1,'#ff5a00','flicker'); cc[f1&(fr_<3.4*(1-L/34))]=look(226,1,'#ffe070','flicker'); cc[f1&(fr_<2.4*(1-L/14))]=look(322,1,'#7fd0ff','flicker')
A['fire']=(f1,cc)
meta={}
for k,(o,c) in A.items():
    v=np.where(o,c,0).astype(np.uint8); assert not (o&(c==0)).any(),k
    nz=np.argwhere(v); lo=nz.min(0); hi=nz.max(0)+1
    s=v[lo[0]:hi[0],lo[1]:hi[1],lo[2]:hi[2]]
    s.transpose(2,1,0).tofile(f'{k}.raw'); np.save(f'{k}.npy',v); meta[k]=dict(lo=[int(lo[0])-80,int(lo[1]),int(lo[2])],size=[int(q) for q in s.shape],cells=int((s>0).sum()),core=int((s==CORE).sum()))
json.dump(dict(pal=PAL,meta=meta,core=CORE),open('meta.json','w')); 
for k,m in meta.items(): print(k,m)
