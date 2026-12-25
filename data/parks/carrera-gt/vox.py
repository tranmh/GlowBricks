# Porsche Carrera GT (2003-2006), life size: 1 cell = 8 mm, 1 layer = 3.2 mm (2.5 layers per cell), as with real building bricks.
# 4613 x 1921 x 1166 mm, wheelbase 2730, track 1612/1587, tyres 265/35 ZR19 and 335/30 ZR20. x: right seen from the front (the driver's side), y: back, z: up; all in cells.
# Writes one raw grid per removable part and meta.json to the current folder. vox.py [step]: a step of 2 or more only draws the views, coarser.
import numpy as np, json, os, re, sys
from multiprocessing import Pool
from PIL import Image, ImageDraw, ImageFont
NX,NY,NZ=256,640,375; HZ=.4; OX,OY=128,30; L=576.6; YF,YR=127.,468.25; RF,RR=41.8,44.3
PAL=[None]
def C(c,glow=0,light=None): # LDraw code; what shines keeps its own light colour
    k=dict(color=c)
    if glow: k.update(glow=glow,glowColor=light)
    if k not in PAL: PAL.append(k)
    return PAL.index(k)
# 71 Light_Bluish_Grey, 0 Black, 72 Dark_Bluish_Grey, 8 Dark_Grey, 151 Very_Light_Bluish_Grey, 14 Yellow, 4 Red, 1 Blue, 422 Sienna_Brown, 15 White, 84 Medium_Nougat, 20 Light_Violet, 123 Dark_Salmon
SIL=C(71); BLK=C(0); CARB=C(0); WEAVE=C(8); CORE=C(72); GLASS=C(0); MESH=C(151); RUB=C(0); RIM=C(151); RIMD=C(72); DISC=C(71); HOLE=C(72); CAL=C(14)
RED=C(4); BLUE=C(1); STEEL=C(71); ALU=C(151); LEA=C(0); LEA2=C(8); WOOD=C(422); PLATE=C(15); COP=C(84); BELT=C(71); MAG=C(71)
LAMP=C(15,1,'#ffffff'); RING=C(20,.7,'#dcecff'); HOUS=C(0); TL=C(4,.3,'#d3101c'); TLD=C(4,.8,'#ff3540'); FOG=C(4,.7,'#ff2a30'); DIAL=C(15,.6,'#e8f0ff'); NEED=C(123,.8,'#ff5a20'); STOP=C(4,.6,'#ff2430')
PARTS=['body','door-left','door-right','roof','cover','wing','wheel-fl','wheel-fr','wheel-rl','wheel-rr','headlights','taillights','foglights']; P={n:i for i,n in enumerate(PARTS)}
g=np.arange(-60,680)+.5
def curve(pts,s=4):
    p=np.array(pts,float); v=np.interp(g,p[:,0],p[:,1]); k=np.exp(-.5*(np.arange(-4*s,4*s+1)/s)**2); k/=k.sum(); return np.convolve(np.pad(v,4*s,'edge'),k,'valid')
def smo(a,b,v): t=np.clip((v-a)/(b-a),0,1); return t*t*(3-2*t)
hc=curve([(-4,47),(3,57),(13,64),(30,73),(50,81),(80,88.5),(120,95),(165,100.5),(205,102.5),(350,106),(480,108.5),(530,111.5),(540,109),(560,96),(577,76)],3)
hf=curve([(-4,45),(6,56),(15,63),(30,73),(50,83.5),(90,96),(127,102.5),(165,104.5),(230,105),(300,107),(350,110.5),(400,115),(440,116.5),(490,115.5),(528,112.5),(545,107),(560,97),(577,78)],4)
xcr=curve([(0,60),(40,82),(127,92),(230,97),(330,97),(468,92),(577,86)],10)
wid=curve([(0,113),(60,115.5),(127,118.2),(200,114.5),(260,113.5),(330,115.5),(400,118.8),(468,120.6),(530,117.5),(577,113)],9)
rf=curve([(230,140),(250,142.6),(270,145),(292,146.1),(320,144.8),(345,140.5),(372,132)],4); wg=curve([(160,86),(250,88),(300,91),(345,87),(372,80)],8)
F=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',300)
def text(s,u,v,h,st=1.): # u right, v up
    b=F.getbbox(s); im=Image.new('L',(b[2]-b[0]+20,b[3]-b[1]+20)); ImageDraw.Draw(im).text((10-b[0],10-b[1]),s,255,font=F); a=np.array(im)>127; k=(b[3]-b[1])/h
    px=np.floor(u*k/st+a.shape[1]/2).astype(int); py=np.floor(a.shape[0]/2-v*k).astype(int); ok=(px>=0)&(px<a.shape[1])&(py>=0)&(py<a.shape[0]); return ok&a[np.clip(py,0,a.shape[0]-1),np.clip(px,0,a.shape[1]-1)]
def rrect(u,v,a,b,r): return np.hypot(np.maximum(np.abs(u)-a+r,0),np.maximum(np.abs(v)-b+r,0))-r # <0 inside
def slab(a):
    j0,j1,st=a; ii=np.arange(0,NX,st); jj=np.arange(j0,j1,st); kk=np.arange(0,NZ,st)
    x=(ii-OX+.5).astype(np.float32)[:,None,None]; Y=(jj-OY+.5).astype(np.float32)[None,:,None]; Z=((kk+.5)*HZ).astype(np.float32)[None,None,:]; X=np.abs(x); f=lambda c:np.interp(Y,g,c).astype(np.float32)
    out=np.zeros((len(ii),len(jj),len(kk)),np.uint8); part=np.zeros_like(out); full=out.shape
    def put(m,c,p=None):
        m=np.broadcast_to(m,full); out[m]=c if np.isscalar(c) else np.broadcast_to(c,full)[m]
        if p is not None: part[m]=P[p] if isinstance(p,str) else np.broadcast_to(p,full)[m]
    # ---- outer skin of the body
    c,h,xc,w=f(hc),f(hf),f(xcr),f(wid); hs=np.minimum(67,h-14); t=np.clip((X-xc)/(w-xc),0,1)
    T=np.where(X<xc,c+(h-c)*smo(.35,1,X/xc),hs+(h-hs)*(1-t**4)**(1/4)); T=np.where(X<w,T,0)
    W=w*(1-.055*np.clip((44-Z)/32,0,1)**2)
    ys=np.interp(Z,[10,14,22,34,48,55,63],[7,3,6,4.5,0,2.5,6])+62*(X/117)**4.5
    ye=np.interp(Z,[12,28,45,54,69,80,96,108,114],[548,562,571,573,L,573,558,544,538])-40*(X/116)**5
    zb=12+10*smo(500,565,Y)
    dT,dS,dF,dR=T-Z,W-X,Y-ys,ye-Y; body=(dT>0)&(dS>0)&(dF>0)&(dR>0)&(Z>zb); d=np.minimum(np.minimum(dT,dS),np.minimum(dF,dR))
    # ---- the hollow of the doors and the air intake in front of the rear wheels
    lip=352+(Z-55)*21/33; zl=np.interp(Y,[190,285,320,352],[30,31,40,55]); zone=(Y>189)&(Y<lip)&(Z>zl)&(Z<88)
    D=np.interp(Y,[197,200,250,290,335,372],[12,8,4,4.5,11,17])*np.clip((Z-zl)/9,0,1)**.7; D=np.where(Y<197,17,D); cutd=zone&(dS<D); duct=(Y>=lip-6)&(Y<lip+42)&(Z>53+(Y-lip)*.1)&(Z<86)&(dS>2.6)&(dS<25)
    dD=np.where(zone,dS-D,99); body&=~cutd&~duct; d=np.minimum(d,np.where(dD>0,dD,d))
    col=np.where(d>4,CORE,SIL).astype(np.uint8); col=np.broadcast_to(col,full).copy()
    def tint(m,c_): m=np.broadcast_to(m,full)&body; col[m]=c_ if np.isscalar(c_) else np.broadcast_to(c_,full)[m]
    tint((Z<zb+4),BLK); tint(zone&(Y<198.5)&(dS<24),BLK); tint((Y>lip-24)&(Y<lip+48)&(Z>zl+3)&(Z<89)&(dS>1.8)&(dS<32)&(zone|(Y>lip-1)),BLK)
    tint((np.abs(Z-88)<.55)&(Y>192)&(Y<373)&(dS<9),BLK); tint((np.abs(Z-72)<.5)&(Y>lip)&(Y<420)&(dS<2),BLK)
    sill=(Z<20)&(Y>172)&(Y<422)&(dS<6); tint(sill,CARB)
    # ---- wheel arches
    rf_=np.hypot(Y-YF,Z-RF); rr_=np.hypot(Y-YR,Z-RR); arch=(rf_<45.2)&(X>68)|(rr_<47.4)&(X>75)
    tint(((rf_<49)&(X>65)|(rr_<51)&(X>72))&(d>1.6),BLK)
    tint((np.abs(Z-(84.5+(Y-150)*.02))<1.2)&(Y>149)&(Y<187)&(dS<3),BLK) # slit behind the front wheel
    # ---- front: bonnet, air intakes, splitter
    hx=np.interp(Y,[34,38,46,60,110,166],[30,44,54,59,68,77]); hood=(Y>35)&(X<hx); hood1=(Y>36.2)&(X<hx-1.2); tint(hood&~hood1&(dT<2.4)&(Y<170),BLK)
    m0=rrect(X-0,Z-35,50-(46-Z)*.28,11,5)<0; m1=(X>60+(46-Z)*.12)&(rrect(X-80,Z-35.5,21-(46-Z)*.35,10,6)<0); grill=(m0|m1)&(Y<70); hole=grill&(dF<13); back=grill&(dF<22)
    tint(back,BLK); tint(back&((kk%8<1)[None,None,:]|(ii%8==0)[:,None,None]),WEAVE); body&=~np.broadcast_to(hole,full)
    tint((Z<14)&(dF<30)&(Y<80),CARB)
    # ---- headlights
    a_,b_=Y-51,X-82; u=(a_*.94+b_*.34)/28.5; v=(b_*.94-a_*.34)/19; e=np.hypot(u,v*(1+.22*u)); zb_=65+np.maximum(X-92,0)*.25; hl=(e<1)&(dT<6)&(Y<90)&(X>50)&(Z>zb_); tint((e<1.06)&(dT<2.2)&(dS>1)&(Z>zb_-1.1)&(X>50)&(Y<90),BLK)
    r1=np.hypot((Y-57)*1.08,X-89.5); r2=np.hypot((Y-44)*1.08,X-76.5); hcol=np.select([(r1<5)|(r2<4.6),(r1<7)|(r2<6.4),(r1<9.6)|(r2<8.8),(Y<36)&(e<.9)&(Z<zb_+6)],[LAMP,HOUS,RING,ALU],HOUS)
    # ---- rear: lights, panel with exhausts, number plate, diffuser
    tz=88.5-(X-95)*.05; tl=(rrect(X-101,Z-tz,25,12.5-np.maximum(X-108,0)*.35,6)<0)&(Y>527+(X-77)*.12)&(np.minimum(dR,np.minimum(dS,dT))<5)
    tlo=(rrect(X-101,Z-tz,26.2,13.6-np.maximum(X-108,0)*.35,6)<0)&(Y>525.6)&(d<6); tint(tlo,BLK)
    led=((kk%10)<5)[None,None,:]&(((ii%4)<2)[:,None,None]|((jj%5)<2)[None,:,None]&(X>112))
    pan=rrect(X,Z-43.5,94,13,8); tint((pan<0)&(dR<12)&(Y>500),CARB); body&=~np.broadcast_to((pan<-.8)&(dR<5)&(Y>500),full); tint((pan<-.8)&(X<41)&(dR<12)&(kk%5<1)[None,None,:]&(Y>500),WEAVE)
    dif=(Y>505)&(Z<30); tint(dif,CARB); body&=~np.broadcast_to(dif&(Z<27-(X/95)**2*3)&(X<92)&(np.abs((X%23)-11.5)>1.2)&(Y>518),full)
    slot=(Y>530)&(Z>93)&(Z<106)&(X<72); tint(slot&(dR<16),BLK); body&=~np.broadcast_to(slot&(dR<8)&(Z>95)&(X<70),full); tint(slot&(X<42)&(dR>=8)&(dR<11)&(Z>95)&(Z<100),MESH)
    tint((dT<3)&(np.abs(X-73.5)<.6)&(Y>372)&(Y<537),BLK)
    # ---- wing with its posts, sunk into the tail
    wm=(Y>491)&(Y<547)&(X<72.5); wz=np.interp(Y,[491,505,530,547],[108.5,110.8,113.2,113.8])+.9*(X/72)**2+np.interp(Y,[491,547],[0,1.2]); wing=wm&(Z<wz+.6)&(Z>wz-np.interp(Y,[491,500,535,547],[2,4.5,4.5,2.2])); under=wm&(Z>wz-6.2)
    post=(np.abs(X-46)<3.2)&(Y>505)&(Y<531)&(Z>76)&(Z<wz-1.5); well=(np.abs(X-46)<4.8)&(Y>503)&(Y<533)&(Z>74); body&=~np.broadcast_to(under|well,full); tint((Y>489)&(X<74)&(Z>wz-9)&(dR>2),BLK)
    # ---- engine cover with the two humps of steel mesh, and the V10 below
    em=(Y>369)&(Y<490)&(X<72.5); hw=np.interp(Y,[366,420,490],[31,30,23]); hp=(X-37)/hw; hh=np.interp(Y,[366,385,430,470,490],[22,20.5,13,4,0]); hz=T+hh*np.clip(1-hp**2,0,1)**.5; cov=em&(Z<hz)&(Z>hz-4.5)
    ccol=np.where((np.abs(hp)<.84)&(Y>374)&(Y<481),np.where((ii%2==0)[:,None,None]&(jj%2==0)[None,:,None],HOUS,MESH),SIL); ccol=np.where((np.abs(np.abs(hp)-.87)<.03)&(Y<484)|((hz-Z)>2.6),BLK,ccol)
    bay=(Y>372)&(Y<487)&(X<66)&(Z>24); body&=~np.broadcast_to(em&(Z>T-5.2)|bay,full); tint((Y>366)&(Y<493)&(X<72)&(Z>20),BLK)
    # ---- cabin
    cab=(Y>198)&(Y<351)&(X<79)&(Z>19); tint((Y>192)&(Y<357)&(X<84)&(Z>14)&(d>1.5),LEA)
    base=168+36*(X/84)**2; top=249+8*(X/84)**2; tw=(Y-base)/(top-base); zw=101+(np.minimum(f(rf),143)-101)*(tw+.30*tw*(1-tw))
    gx,rz=f(wg),f(rf)
    def house(o): return np.where(X<gx-o,97+(rz-o-97)*np.clip(1-np.clip(X/(gx-o),0,1)**2.5,0,1)**(1/2.5),0)
    yb=371-np.maximum(Z-106,0)*.30; R0=np.minimum(house(0),np.where(tw<1,zw,999)); R1=np.minimum(house(4),np.where(tw<1,zw-4.2,999)); gm=(Y>base)&(Y<yb); green=gm&(Z<R0)&(Z>=T-.5)&(Z>98); shell=green&~((Z<R1)&(Y<yb-19))
    body&=~np.broadcast_to(cab,full)
    ws=(tw<1.0)&(X<np.interp(np.clip(tw,0,1),[0,1],[83,62])-3); gcol=np.where(ws,np.where(tw<.985,GLASS,BLK),SIL)
    side=(Z>106)&(Z<np.minimum(132.5,rz-9))&(X>44)&(tw>1.05-.0*Z)&(Y<337-(Z-106)*.15); side&=(Y>base+ (top-base)*np.clip((Z-101)/43,0,1)+7)
    frame=(X>44)&(tw>0)&(Z<132.5)&(Z>98)&(Y<337-np.maximum(Z-106,0)*.15)&(Y>base+(top-base)*np.clip((Z-101)/43,0,1)+4)&~ws
    seam=(np.abs(Z-106)<.6)&(X>70)&(Y>215)&(Y<340); gcol=np.where(side,GLASS,gcol); gcol=np.where(seam,BLK,gcol)
    rwin=(Y>yb-3)&(rrect(X-36,Z-116,25,17,11)<0); gcol=np.where(rwin|(Y>yb-3)&(X<9)&(Z>112)&(Z<130),GLASS,gcol)
    roofm=(Y>255)&(Y<337)&(Z>132.4); gcol=np.where(roofm,np.where(((ii+jj[:,None]//1).T%6!=0)[...,None],BLK,WEAVE),gcol) # carbon weave
    gcol=np.where((np.abs(X)<.6)&(Y>255)&(Y<337)&(R0-Z<1.6),SIL,gcol); gcol=np.where((np.abs(Y-338)<.6)&(Z>106),BLK,gcol)
    gcol=np.where((R0-Z>2.2)&(Z>T+3)&~ws&(X<gx-3)&(Y<yb-3),LEA,gcol)
    tint((Y>199)&(Y<346)&(X>76)&(Z<31)&(dS>2),CARB)
    # ---- write the body, then its parts
    body&=~np.broadcast_to(arch,full); put(body,col,'body'); put(shell&~cab|shell&(Z>T-.5),gcol,'body'); put(shell&roofm,gcol,'roof')
    yr=347-72*(1-np.sqrt(1-np.clip((76-Z)/46.5,0,1)**2)); dl=np.minimum(np.minimum(Y-198.5,yr-Y),Z-30.5); door=(dl>0)&(X>=79)&(dS>-1); dn=np.where(x>0,P['door-left'],P['door-right'])
    edge=door&(dl<1)&body; body_d=door&body; put(body_d&(dS-np.where(zone,D,0)<3),SIL,dn); put(body_d,out,dn); put(edge&(Y>200)&(dS-np.where(zone,D,0)<3),BLK,dn); put((side|seam|frame)&shell&~roofm,gcol,dn)
    hand=door&body&(np.abs(Z-86)<1.7)&(Y>305)&(Y<326); put(hand&(dS<D+4),BLK,dn)
    put(((X-111)/13)**2+((Y-226)/7.5)**2+((Z-118)/7.6)**2<1,SIL,dn); put((((X-111)/11.5)**2+((Z-118)/6.2)**2<1)&(Y>230)&(Y<232.2),GLASS,dn)
    put((np.abs(Y-229)<3)&(X>93)&(X<112)&(Z>98)&(np.abs(Z-(102+(X-93)*.62))<3.3)&(out==0),BLK,dn)
    # ---- inside
    I=cab&(out==0); seat=np.abs(X-39); s=x/np.where(X>0,X,1)
    put(I&(Z<21),LEA2); dash=I&(Y<222+np.clip(Z-62,0,30)*.12)&(Z>56)&(Z<99-np.clip(Y-205,0,40)*.25); put(dash,LEA); put(dash&(np.abs(Z-80)<4.5)&(x<-14),MAG); put(I&(Y<212)&(Z<=56),LEA2)
    for q in(26,38,50): rq=np.hypot(x-q,Z-86); put(I&(np.abs(Y-224)<3.2)&(rq<7.4 if q==38 else rq<5.4),np.where(rq<(6.2 if q==38 else 4.2),np.where((np.abs(x-q)<.6)&(Z>86),NEED,np.where(rq>(4.6 if q==38 else 3),DIAL,BLK)),STEEL))
    cz=np.interp(Y,[205,228,262,300,350],[90,82,58,41,41]); con=I&(X<13)&(Z<cz); put(con,CARB); put(con&(Z>cz-3)&(X<10.5),MAG); put(con&(Z>cz-1.5)&(X<7)&(Y>266)&(Y<292)&((jj//3%3)==0)[None,:,None],BLK)
    put(I&(np.hypot(X,Y-250)<1.5)&(Z>60)&(Z<76),STEEL); put(I&(X**2+(Y-250)**2+(Z-79)**2<17),WOOD)
    n=(0,.92,.39); q0,q1,q2=x-38,Y-240,Z-83; hq=q1*n[1]+q2*n[2]; r=np.sqrt(np.maximum(q0**2+q1**2+q2**2-hq**2,0)); up=-q1*.39+q2*.92
    put(I&(np.abs(hq)<1.9)&(np.abs(r-21.5)<2),LEA); put(I&(np.abs(hq)<1.5)&(r<21)&((np.abs(up)<2.4)|(np.abs(q0)<2.2)&(up<0)),MAG); put(I&(np.abs(hq)<2.6)&(r<6),LEA); put(I&(r<3.2)&(hq<-1)&(hq>-32),BLK)
    cu=I&(seat<27)&(Y>258)&(Y<322)&(Z<33+np.maximum(seat-18,0)*1.1+np.clip(272-Y,0,20)*.0); put(cu,CARB); put(cu&(seat<19)&(Z>25),LEA)
    by=313+(Z-34)*.30; bw=np.interp(Z,[30,60,86,104,112,124],[27,28,26,16,13,11]); bk=I&(Y>by-np.maximum(seat-18,0)*1.0)&(Y<by+9)&(Z<124)&(Z>21)&(seat<bw); put(bk,CARB); put(bk&(seat<bw-5)&(Y<by+3.5),LEA); put(bk&(seat<bw-5)&(Y<by+1.4)&((kk%20)<1)[None,None,:],LEA2)
    put(I&(np.abs(seat-9)<1.8)&(Y>by-1.6)&(Y<=by+.4)&(Z>34)&(Z<106),BELT)
    # ---- V10 with 68 degrees between its banks
    B=bay&(out==0); put(B&(Z<27),CARB); put(B&(X<22)&(Y>384)&(Y<462)&(Z<58),HOUS); lx=X*.83-(Z-44)*.56; lz=X*.56+(Z-44)*.83
    bank=B&(Y>386)&(Y<460)&(np.abs(lx)<12)&(lz>4)&(lz<43)&(Z<92); put(bank,STEEL); put(bank&(lz>34),CARB); put(bank&(lz>34)&(((Y-386)%15)<2),MAG)
    pl=np.hypot(X-13,Z-84); put(B&(pl<11)&(Y>382)&(Y<464),ALU); put(B&(pl<11.1)&(Y>382)&(Y<464)&(((Y-386)%15)<1.6),MAG); put(B&(X<5)&(Y>390)&(Y<456)&(Z>60)&(Z<92),CARB)
    for k in range(5): yy=394+15*k; ax=30+(80-Z)*.35; put(B&(out==0)&(np.hypot(Y-yy,(X-ax-10)*.95)<3.6)&(Z>30)&(Z<66),COP)
    put(B&(out==0)&(np.hypot(X-50,Z-32)<6),COP); put(B&(np.hypot(X-54,Z-33)<11)&(Y>464),STEEL); put(B&(X<20)&(Y>462)&(Z<62),STEEL)
    for a0,a1 in((375,430),(486,440)): yy=a0+(a1-a0)*(1-X/66); put(B&(np.hypot(Y-yy,(Z-96))<2.4),ALU) # braces
    # ---- the other parts
    put(cov&(R0<Z),ccol,'cover'); put(cov&(Y>=371),ccol,'cover'); put(wing,np.where((wz-Z>1.4)|(np.abs(Y-546)<1.3),BLK,SIL),'wing'); put(wing&(Y>544.8)&(X<27),STOP,'wing'); put(post&~wing,BLK,'wing')
    put(hl&(dT>0)&(dF>0)&(dS>0)&~arch,hcol,'headlights'); put(tl&(d>0),np.where(led,TLD,TL),'taillights')
    fl=np.hypot(X-81,Z-43); put((fl<7.6)&(Y>555)&(dR<6)&(dR>.5),np.where((fl>4)&(fl<6.8),FOG,np.where(fl<=4,TL,BLK)),'foglights')
    ex=np.hypot(X-55,Z-43); put((ex<9.4)&(Y>545)&(Y<L-.5)&(ex>6.6),STEEL,'body'); put((ex<=6.6)&(Y>545)&(Y<L-6),BLK,'body')
    pl_=(X<32.5)&(np.abs(Z-43.5)<7)&(dR<8)&(dR>1.5); put(pl_,PLATE,'body'); put(pl_&(dR<3.6)&((np.abs(X-32)<.6)|(np.abs(Z-43.5)>6.4)|text('GB V10 612',-x,Z-43.5,8,.78)),BLK,'body')
    # ---- wheels: five spokes, central locking (red on the left, blue on the right), ceramic brakes with yellow calipers
    for y0,rad,ti,to,names in((YF,RF,84.2,117.3,('wheel-fl','wheel-fr')),(YR,RR,78.2,120.1,('wheel-rl','wheel-rr'))):
        dy,dz=Y-y0,Z-rad; r=np.hypot(dy,dz); an=np.arctan2(dz,dy); rim=rad-(11.6 if rad==RF else 12.6); near=(X>ti)&(X<to); n_=np.where(x>0,P[names[0]],P[names[1]]); edge_=np.maximum(np.abs(X-(ti+to)/2)-(to-ti)/2+5,0)
        ty=near&(r<rad-edge_**2*.09)&(r>=rim); put(ty,RUB,n_); put(ty&(r>rad-1.3)&((np.abs(X-(ti+to)/2)%8)<1.2),BLK,n_); put(ty&(X>to-1.2)&(np.abs(r-rad+7)<.6),LEA2,n_)
        put(near&(r<rim)&(r>rim-1.8)&(X<to-1),RIMD,n_); put(near&(r<rim+.6)&(r>rim-2.6)&(X>to-4.5)&(X<to-.8),RIM,n_)
        ph=np.abs(((an/(2*np.pi)*5+.25)%1)-.5)*2*np.pi/5; face=to-4.5-7*np.clip(1-r/rim,0,1)**1.3; wd=np.interp(r,[0,8,20,rim],[6,4.6,3.5,5.2]); sp=(r<rim)&(X<face)&(X>face-6)&((r*np.sin(np.minimum(ph,1.5))<wd)|(r<8.5)); put(sp,RIM,n_); put(sp&(r>9)&(r*np.sin(ph)<.7)&(X>face-1),RIMD,n_)
        put((r<5)&(X<face+4.5)&(X>face-2),np.where(x>0,RED,BLUE),n_); put((r<2.6)&(X<face+5.8)&(X>face-2),STEEL,n_)
        bx=to-19; dr=23.7; dis=(np.abs(X-bx)<2.2)&(r<dr); put(dis,np.where((r>10)&(((an*18/np.pi+r*.35)%2)<.55)&((r%4)<1.7),HOLE,np.where(r<10,BLK,DISC)),n_); put((r<8)&(X>ti+2)&(X<face-5),MAG,n_)
        ca=(np.abs(X-bx)<6)&(r>12.5)&(r<26.5)&(np.abs(an)<.55); put(ca&~sp,CAL,n_)
        put((r<6)&(X>ti+1)&(X<=bx),MAG,n_)
    # cells of the window frame that touch their door neither above nor below stay with the body, which holds them
    for _ in range(3):
        ad=(part==dn)&(out>0); u=np.zeros_like(ad); u[:,:,:-1]|=ad[:,:,1:]; u[:,:,1:]|=ad[:,:,:-1]; bo=(part==0)&(out>0); v=np.zeros_like(ad); v[:,:,:-1]|=bo[:,:,1:]; v[:,:,1:]|=bo[:,:,:-1]; part[ad&~u&v&shell&(Y<240)]=0
    return out,part
LD={int(a):[int(b[i:i+2],16) for i in(0,2,4)] for a,b in re.findall(r"\[(\d+), '\w+', 0x([0-9a-f]{6}),",open(os.path.dirname(os.path.abspath(__file__))+'/../../../src/engine/ldraw/colors.ts').read())}
def views(V,name,st,cols=2): # four views with simple light
    RGB=np.array([[232,236,240]]+[LD[p['color']] for p in PAL[1:]],float); ims=[]
    for ax,rev in((0,True),(1,False),(2,True),(1,True)):
        A=np.moveaxis(V,ax,0); A=A[::-1] if rev else A; o=A>0; i=o.argmax(0); hit=o.any(0); c=np.take_along_axis(A,i[None],0)[0]; dep=np.where(hit,i,i[hit].max()).astype(float)*(1 if ax!=2 else HZ)
        ks=np.array([1,2,3,2,1])/9; q=dep
        for a in(0,1): q=np.apply_along_axis(lambda l:np.convolve(np.pad(l,2,'edge'),ks,'valid'),a,q)
        gu,gv=np.gradient(q); gv=gv*(1 if ax==2 else 1/HZ); nn=1/np.sqrt(1+gu**2+gv**2); li=np.clip(.45*nn+.55*np.clip((-.25*gu*(-1 if ax==1 and rev else 1)+(.75 if ax!=2 else .2)*gv+.6)*nn,0,1.2),.12,1.2)
        im=RGB[c]*np.where(hit,li,1)[...,None]
        if ax==1 and rev: im=im[::-1]
        if ax==2: im=im.transpose(1,0,2) if False else im; im=im.transpose(0,1,2)
        im=im.transpose(1,0,2)[::-1]
        if ax==2: im=np.rot90(im,1,(0,1)) # nose to the left
        I=Image.fromarray(np.clip(im,0,255).astype(np.uint8)); r=(I.width*st,int(I.height*st*(1 if ax==2 else HZ))); ims.append(I.resize((int(r[0]*1.6),int(r[1]*1.6)),Image.LANCZOS))
    Wd=ims[0].width; S=Image.new('RGB',(max(Wd,ims[1].width+ims[3].width),ims[0].height+ims[2].height+ims[1].height),(232,236,240)); S.paste(ims[0],(0,0)); S.paste(ims[2],(0,ims[0].height)); S.paste(ims[1],(0,ims[0].height+ims[2].height)); S.paste(ims[3],(ims[1].width,ims[0].height+ims[2].height)); S.save(name)
if __name__=='__main__':
    st=int(sys.argv[1]) if len(sys.argv)>1 else 1
    with Pool(6) as p: r=p.map(slab,[(j,min(NY,j+32),st) for j in range(0,NY,32)],1)
    V=np.concatenate([a for a,_ in r],1); Q=np.concatenate([b for _,b in r],1); print('cells',int((V>0).sum())*st**3,{n:int(((V>0)&(Q==i)).sum())*st**3 for n,i in P.items()})
    print('body width mm',8*int((np.argwhere(((Q==0)|(Q>5))&(V>0)).max(0)-np.argwhere(((Q==0)|(Q>5))&(V>0)).min(0)+1)[0])); views(V,'views.png',st); views(np.where((Q==0)|(Q>5),V,0),'open.png',st)
    if st==1:
        n=np.argwhere(V>0); lo,hi=n.min(0),n.max(0)+1; print('mm',(hi-lo)*[8,8,3.2],lo,hi); B=V[(Q==0)|(Q>9)]
        meta={}
        for k,i in P.items():
            v=np.where(Q==i,V,0); n=np.argwhere(v); a,b=n.min(0),n.max(0)+1; s=v[a[0]:b[0],a[1]:b[1],a[2]:b[2]]; s.transpose(2,1,0).tofile(k+'.raw'); meta[k]=dict(lo=a.tolist(),size=[int(z) for z in b-a])
        json.dump(dict(pal=PAL,parts=meta,ox=OX,oy=OY,L=L,dim=[NX,NY,NZ]),open('meta.json','w'))
