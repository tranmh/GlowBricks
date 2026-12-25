# Troy: citadel, lower city, plain, Greek camp and ships. 0.8 m per cell, 0.4 m per layer. x: right, y: back (north), z: up.
import numpy as np, json, math
from PIL import Image
NX,NY,NZ=600,720,200; V=np.zeros((NX,NY,NZ),np.uint8); PAL=[None]; rng=np.random.default_rng(1184)
def C(c,glow=0,fx=None):
    k=dict(color=c)
    if glow:k['glow']=glow
    if fx:k['effect']=fx
    if k not in PAL:PAL.append(k)
    return PAL.index(k)
Y,X=np.meshgrid(np.arange(NY)+.5,np.arange(NX)+.5); u8=lambda p:np.asarray(p,np.uint8)
def noise(s,seed,ani=1):
    r=np.random.default_rng(seed).random((int(NX/s)+3,int(NY/(s*ani))+3)); a,b=X/s,Y/(s*ani); i,j=a.astype(int),b.astype(int); f,g=a-i,b-j; f=f*f*(3-2*f); g=g*g*(3-2*g)
    return (r[i,j]*(1-f)+r[i+1,j]*f)*(1-g)+(r[i,j+1]*(1-f)+r[i+1,j+1]*f)*g
pick=lambda n,p:u8(p)[np.clip((n*len(p)).astype(int),0,len(p)-1)]
def grow(m,n=1):
    for _ in range(n): p=np.pad(m,1); m=m|p[2:,1:-1]|p[:-2,1:-1]|p[1:-1,2:]|p[1:-1,:-2]
    return m
ch=lambda l:l[int(rng.integers(len(l)))]
def bx(x0,x1,y0,y1,z0,z1,c): V[max(0,int(x0)):max(0,int(x1)),max(0,int(y0)):max(0,int(y1)),max(0,int(z0)):max(0,int(z1))]=c
n3,n8,n20,n60=noise(3,3),noise(8,1),noise(20,2),noise(60,4); chunk=np.random.default_rng(5).random((NX//4+1,NY//4+1))[X.astype(int)//4,Y.astype(int)//4]; fine=np.random.default_rng(6).random((NX//2+1,NY//2+1))[X.astype(int)//2,Y.astype(int)//2]
# colours
GRASS=[C('#8fae4e'),C('#7fa145'),C('#a3b95a'),C('#b8bd66')]; DRY=[C('#cdb878'),C('#c2ab6b'),C('#d8c587')]; SAND=[C('#ecd9a4'),C('#e3cd93'),C('#f3e3b6')]; WET=C('#cdb47c')
SEA=[C('#1b7fa8'),C('#2390b8'),C('#176f98')]; SHAL=[C('#3fb4c8'),C('#5cc6d0')]; FOAM=C('#ffffff'); RIV=[C('#3a9fc4'),C('#4db0d0')]
EARTH=C('#a5834f'); ROCK=[C('#a89b84'),C('#978a74'),C('#b8ac96')]; PAVE=[C('#d9cba9'),C('#cfbf9a'),C('#e2d6b8')]; ROAD=[C('#d6bf8c'),C('#cbb37e')]
LIME=[C('#d8ccb0'),C('#cbbd9e'),C('#e3d9c1'),C('#bfb090')]; MUD=[C('#c99b63'),C('#bd8e57'),C('#d3a870')]; STEP=C('#ede4cd'); WOOD=C('#7a4d2b'); WOOD2=C('#94623a'); DARK=C('#3b2a20')
WHITE=C('#f6f1e4'); RED=C('#b9342a'); BLUE=C('#2a5f9e'); GOLD=C('#f2b632',.25); TILE=[C('#c4552f'),C('#b34a28'),C('#d1663c')]; LAMP=C('#ffd684',.9); FIRE=C('#ff8a2a',1,'flicker'); FIRE2=C('#ffcf3a',1,'flicker'); BLACK=C('#2b2726')
CX,CY,AX,AY=305,560,137,117; LX,LY,BX,BY=305,498,258,208
# ---- the outlines: the citadel wall runs in straight pieces with a small offset between them, as in Troy VI
th=np.arctan2((Y-CY)/AY,(X-CX)/AX)+np.pi/2+np.pi/26; r=np.hypot((X-CX)/AX,(Y-CY)/AY); w=2*np.pi/26; q=(th%w)/w; rho=r*np.cos((q-.5)*w)/np.cos(w/2)*(1+.030*(q-.5)); seg=np.floor(th/w)
dc=(1-rho)*125                                   # cells inwards from the outer face
rl=(np.abs((X-LX)/BX)**2.4+np.abs((Y-LY)/BY)**2.4)**(1/2.4); dl=(1-rl)*np.where(np.abs(X-LX)/BX>np.abs(Y-LY)/BY,BX,BY)
ax=np.abs(X-CX); inc=dc>0; inl=dl>0
# ---- ground
shore=86+14*(noise(70,11)[:,:1])+5*noise(17,12)[:,:1]; H=np.zeros((NX,NY)); s=Y-shore; sea=s<0
H[:]=np.interp(Y,[0,190,290],[12,12.5,16]); H=np.where(s<60,7+6*np.clip(s/60,0,1)**.8,H); H+=np.where(s>50,1.6*(n60-.5)+1.0*(n20-.5),0); out=np.clip(-dl/60,0,1)*np.clip((Y-420)/200,0,1); H+=out*(26*n60+8*n20)
H[sea]=6; t=np.clip(dl,0,None); H=np.where(inl,16+12*t/(t+np.clip(-dc,0,None)+1e-6),H)
river=18+52*np.clip((280-Y)/200,0,1)**1.4+7*np.sin(Y/47); riv=(np.abs(X-river)<8+1.5*np.sin(Y/19))&~sea&~grow(inl,6); H=np.where(~sea&~inl&(np.abs(X-river)<22),np.minimum(H,9+np.clip(np.abs(X-river)-8,0,None)*.6),H); H[riv]=np.where(s<30,6.6,8)[riv]
ditch=(dl<-10)&(dl>-18)&~riv&(ax>9); H[ditch]-=5
T1,T2,T3=44,56,70; H[dc>0]=T1; H[rho<.71]=T2; plateau=(ax<62)&(np.abs(Y-CY)<53)&(ax/62*.5+np.abs(Y-CY)/53*.5<.86); H[plateau]=T3; temple=(X>CX+66)&(X<CX+98)&(np.abs(Y-CY)<27); H[temple]=T2+2
yg=CY-AY; stair=(ax<8)&(Y>yg-6)&(Y<CY-49); H[stair]=np.interp(Y,[yg-6,yg+13,CY-53],[28,29,T3])[stair]
road=(ax<6)&(s>62)&(Y<yg)|(ax<8)&(Y>150)&(Y<yg); H[road]=np.interp(Y,[150,285,300,335,385,yg],[12,16,16,18,18,28])[road]; market=(ax<34)&(Y>336)&(Y<388); H[market]=18
L=np.round(H).astype(int)
# ---- what is on top
K=pick(n20*.45+n60*.2+chunk*.15+fine*.2,GRASS); dry=(n60*.6+n8*.4>.60)|((Y>200)&(Y<285)&(n20+chunk*.3>.75)); K=np.where(dry,pick(chunk*.5+fine*.5,DRY),K); K=np.where(s<64+8*n8,pick(n8*.4+chunk*.3+fine*.3,SAND),K); K[(s<5)&~sea]=WET
K=np.where(sea,np.where(s>-10-6*n8,pick(n8,SHAL),pick(n20*.7+n3*.3,SEA)),K); K[sea&((s>-2.6)|((np.abs((s+18+6*n20)%26)<1)&(n8>.52)))]=FOAM; K[riv]=pick(n8,RIV)[riv]; K[ditch]=pick(chunk,DRY)[ditch]
K=np.where(inl,pick(chunk*.3+fine*.4+n8*.3,ROAD+[PAVE[1]]),K); K=np.where(inc,pick(fine,PAVE),K); K=np.where(plateau,u8([LIME[0],STEP])[((X//4+Y//4)%2).astype(int)],K); K[road]=pick(fine,PAVE)[road]; K[market]=u8([PAVE[0],PAVE[2]])[((X//4+Y//4)%2).astype(int)][market]; K[stair]=u8([STEP,LIME[1]])[((Y//2)%2).astype(int)][stair]
# streets that lead from the citadel to the city wall, and the lanes along both walls
ang=np.arctan2(Y-CY,X-CX); street=np.zeros_like(inl)
for a in(-165,-135,-112,-68,-45,-15,15,165,45,135):
    a=math.radians(a); u=(X-CX)*math.cos(a)+(Y-CY)*math.sin(a); v=-(X-CX)*math.sin(a)+(Y-CY)*math.cos(a); street|=(u>0)&(np.abs(v)<3)
street=(street|(dc>-10)|(dl<11)|(np.abs(dl-62)<2.6))&inl&~inc; K[street]=pick(fine*.5+n8*.5,PAVE)[street]
fields=~inl&~sea&~riv&(Y>205)&(dl<-24)&((ax>150)|(Y>640))&~grow(riv,8); fx,fy=X.astype(int)//34,Y.astype(int)//42; ft=np.random.default_rng(9).random((40,40))[fx,fy]; WHEAT=[C('#e2bd4a'),C('#d4ab3c')]; VINE=C('#5d8a35'); SOIL=C('#9a7446')
fm=fields&(ft<.55)&(X%34>3)&(Y%42>3)&(np.abs(H-L)<9); K[fm&(ft<.28)]=pick(fine,WHEAT)[fm&(ft<.28)]; vm=fm&(ft>=.28); K[vm]=np.where((X.astype(int)//2)%3==0,VINE,SOIL)[vm]
# ---- solid ground
p=np.pad(L,1,mode='edge'); lo=np.minimum(np.minimum(p[2:,1:-1],p[:-2,1:-1]),np.minimum(p[1:-1,2:],p[1:-1,:-2])); bot=np.clip(np.minimum(lo,L)-2,0,None); edge=np.zeros((NX,NY),bool); edge[:2]=edge[-2:]=True; edge[:,:2]=edge[:,-2:]=True; bot[edge]=0; print('solid ground adds about',int(bot.sum()/32),'bricks'); bot2=bot.copy(); bot[:]=0
blk=lambda z,k=0:np.random.default_rng(z//3*7+k).random((NX//3+3,NY//3+3))[(X.astype(int)+(z//3%2)*2)//3,(Y.astype(int)+(z//3%2)*2)//3]
for z in range(int(L.max())):
    m=(z<L)&(z>=bot)
    if not m.any(): continue
    c=np.full((NX,NY),EARTH,np.uint8); c=np.where((inc|grow(inc,3))&(z>=bot2),pick(blk(z),LIME),c); c=np.where((sea|riv)&(z>=L-3),SEA[2],c); c=np.where(edge&~sea&(z<L-3),ROCK[(z//5)%3],c); c=np.where(z==L-1,K,c); V[:,:,z][m]=c[m]
occ=sea|riv|ditch|road|market|stair|street|grow(inl&(dl<9),1)|(dl>-9)&(dl<9)|(np.abs(dc-4)<8)
# ---- walls. Stone with a slope at the foot, mud brick and battlements above
def wall(d,z0map,stone,brick,thick,slope,cond):
    I=cond&(d>-slope)&(d<thick); zb=int(z0map[I].min())-1
    for z in range(zb,brick+4):
        face=-slope*np.clip(1-(z-28)/18,0,1) if slope>2 else -slope*(z<stone-6); m=I&(d>=face)&(z>=z0map-1)
        if z>=brick: m=m&((d<1.6)&((np.floor(along/3)%2)==0))
        m&=V[:,:,z]==0; c=pick(blk(z,1),LIME) if z<stone else np.full((NX,NY),MUD[(z//4)%3],np.uint8)
        if z==stone: c[:]=WOOD2
        if z>=brick-1: c=np.where(d<1.6,MUD[2],PAVE[0])
        V[:,:,z][m]=c[m]
along=np.where(np.abs(np.cos(th))>.7,X,Y); outer=np.where(inc,28,L)
wall(dc,np.where(inc,np.minimum(L,30),L),52,62,7.5,4,ax>6.5)
along=np.where(np.abs(X-LX)/BX>np.abs(Y-LY)/BY,Y,X); wall(dl,L,25,35,6,1,(ax>8.5)&(np.abs(X-river)>10))
def tower(x,y,r,z0,top,stone,flag=None,lit=True):
    x,y=int(x),int(y); s=(slice(x-r,x+r),slice(y-r,y+r)); a=np.maximum(np.abs(X[s]-x),np.abs(Y[s]-y)); occ[x-r-2:x+r+2,y-r-2:y+r+2]=True
    for z in range(z0,top+4):
        o=r-(1 if z>z0+8 else 0); v=V[:,:,z][s]; m=(a<o)&(a>=o-3) if z<top-3 else (a<o); c=pick(blk(z,2)[s],LIME) if z<stone else np.full(a.shape,MUD[(z//4)%3],np.uint8)
        if z==stone or z==top-1: c[:]=WOOD2
        if z>=top: m=(a<o)&(a>=o-1)&(((X[s]//2+Y[s]//2)%2)==0); c[:]=MUD[2]
        if stone+4<=z<stone+7 and z<top-3: c=np.where((a>=o-1)&((np.abs(np.abs(X[s]-x)-4)<1)|(np.abs(np.abs(Y[s]-y)-4)<1))&(np.minimum(np.abs(X[s]-x),np.abs(Y[s]-y))<r-3),LAMP if lit else DARK,c)
        v[m]=c[m]
    if flag:
        bx(x,x+1,y,y+1,top,top+18,WOOD); bx(x+1,x+7,y,y+1,top+11,top+17,flag); bx(x+1,x+7,y,y+1,top+13,top+15,GOLD)
def onring(a,cxx,cyy,f):
    a=math.radians(a)
    for k in np.arange(20,300,.5):
        x,y=cxx+k*math.cos(a),cyy+k*math.sin(a)
        if f[int(x),int(y)]<4: return x,y
for sx in(-1,1): tower(CX+sx*18,yg+4,11,25,78,56,RED)
for a in(-150,-122,-58,-30,0,30,62,90,118,150,180): x,y=onring(a,CX,CY,dc); tower(x,y,9,24,70,54,BLUE if a%60 else None)
for sx in(-1,1): tower(CX+sx*18,LY-BY+5,9,13,46,30,BLUE)
for a in(-172,-155,-140,-128,-116,-104,-76,-64,-52,-40,-25,-8,10,28,46,62,78,102,118,134,152,170):
    x,y=onring(a,LX,LY,dl)
    if abs(x-river[int(x),int(y)])>20: tower(x,y,7,min(int(L[int(x),int(y)]),16)-2,42,28,lit=a%3==0)
# the Scaean gate: lintel, a painted field with golden discs, open wings
bx(CX-7,CX+7,yg-2,yg+9,50,53,WOOD); bx(CX-7,CX+7,yg-1,yg+8,53,66,MUD[1]); bx(CX-6,CX+6,yg-2,yg-1,53,64,BLUE); bx(CX-1,CX+1,yg-2,yg-1,55,62,GOLD); bx(CX-5,CX-3,yg-2,yg-1,57,60,GOLD); bx(CX+3,CX+5,yg-2,yg-1,57,60,GOLD)
for k in range(-7,7,4): bx(CX+k,CX+k+2,yg-1,yg+1,66,69,MUD[2])
for sx in(-7,6): bx(CX+sx,CX+sx+1,yg+8,yg+14,28,50,WOOD2)
for sx in(-9,8): bx(CX+sx,CX+sx+1,LY-BY+9,LY-BY+17,16,34,WOOD2)
# ---- people
SHIRT=[C(c) for c in('#e9e2d0','#c8452f','#2f6fb0','#e0a92e','#6a9a48','#a1568e','#f7f3e8','#d9763a')]; SKIN=[C('#d9a273'),C('#b97a4c'),C('#8c5a36')]; HAIR=[C('#3a2a1e'),C('#6b4526')]; BRONZE=C('#d9952f',.08)
def man(x,y,z,shirt=None): V[x,y,z:z+2]=shirt or ch(SHIRT); V[x,y,z+2]=ch(SKIN); V[x,y,z+3]=ch(HAIR)
def soldier(x,y,cloth,crest,shield,f=1):
    z=L[x,y]
    if V[x-1:x+2,y-1:y+2,z:z+8].any(): return
    V[x,y,z:z+2]=cloth; V[x,y,z+2]=ch(SKIN); V[x,y,z+3]=BRONZE; V[x,y,z+4]=crest; z2=L[x,y+f]; V[x,y+f,z2:z2+3]=shield
def horse(x,y,z,c,f=1): # five long, looks along f
    for a in(0,3): V[x,y+f*a,z:z+2]=c
    for a in range(4): V[x,y+f*a,z+2:z+4]=c
    V[x,y+f*4,z+3:z+6]=c; V[x,y+f*5,z+4:z+6]=c; V[x,y+f*3,z+4]=BLACK
# ---- houses with flat roofs
PLAST=[C(c) for c in('#efe3c8','#e4d2ad','#f5edda','#d9bd8e','#e8c9a0','#cfae7d','#e9d7bd')]; ROOFC=[C('#d5bb8b'),C('#c9ad7b'),C('#dfc89c')]; CLOTH=[C('#d2412f'),C('#2f78b8'),C('#e8b02f'),C('#f3efe2'),C('#4f9a5a')]; JAR=C('#b8623a')
def cube(x,y,w_,d,z,h,c,face,rich=False,door=True):
    bx(x,x+w_,y,y+d,z,z+h,c); bx(x+1,x+w_-1,y+1,y+d-1,z,z+h,0)
    if w_>12 or d>16: bx(x+w_//2,x+w_//2+1,y+1,y+d-1,z,z+h,c)
    bx(x,x+w_,y,y+1,z,z+1,LIME[1]); bx(x,x+w_,y+d-1,y+d,z,z+1,LIME[1]); bx(x,x+1,y,y+d,z,z+1,LIME[1]); bx(x+w_-1,x+w_,y,y+d,z,z+1,LIME[1])
    bx(x,x+w_,y,y+d,z+h,z+h+1,WOOD2); rf=ch(ROOFC); bx(x,x+w_,y,y+d,z+h+1,z+h+2,rf); bx(x,x+w_,y,y+d,z+h+2,z+h+3,c); bx(x+1,x+w_-1,y+1,y+d-1,z+h+2,z+h+3,0)
    for f in range(4):
        n=w_ if f<2 else d; line=[(x+k,(y if f==0 else y+d-1)) if f<2 else ((x if f==2 else x+w_-1),y+k) for k in range(n)]
        for k in range(2,n-2,4):
            i,j=line[k]; V[i,j,z+h-4:z+h-2]=LAMP if rng.random()<.34 else DARK
        if f==face and door:
            m=n//2
            for k in(m-1,m): i,j=line[k]; V[i,j,z:z+5]=WOOD
            for k in(m-2,m+1):
                i,j=line[k]; V[i,j,z:z+6]=RED if rich else c
    if rich: V[x:x+w_,y,z+h-1]=RED; V[x:x+w_,y+d-1,z+h-1]=RED; V[x,y:y+d,z+h-1]=RED; V[x+w_-1,y:y+d,z+h-1]=RED
def house(x,y,w_,d,rich=False):
    foot=L[x:x+w_,y:y+d]; z=int(foot.max()); c=ch(PLAST); face=int(rng.integers(4))
    for i in range(x,x+w_):
        for j in range(y,y+d):
            if L[i,j]<z: V[i,j,L[i,j]:z]=LIME[3]
    h=int(rng.integers(8,11))+(2 if rich else 0); cube(x,y,w_,d,z,h,c,face,rich); zr=z+h+2; occ[x:x+w_,y:y+d]=True
    kind=rng.random()
    if min(w_,d)>=9 and kind<.45: # a second floor on one half
        if w_>=d: ww=w_//2+1; xx=x if rng.random()<.5 else x+w_-ww; cube(xx,y,ww,d,zr,8,c if rng.random()<.6 else ch(PLAST),2 if xx>x else 3,rich)
        else: dd=d//2+1; yy=y if rng.random()<.5 else y+d-dd; cube(x,yy,w_,dd,zr,8,c if rng.random()<.6 else ch(PLAST),0 if yy>y else 1,rich)
    elif kind<.72 and min(w_,d)>=8: # an awning
        a,b=x+2,y+2; k=ch(CLOTH)
        for i,j in((a,b),(a+4,b),(a,b+4),(a+4,b+4)): V[i,j,zr:zr+5]=WOOD
        for i in range(5): V[a+i,b:b+5,zr+5]=k if i%2==0 else CLOTH[3]
        if rng.random()<.6: man(a+2,b+2,zr)
    else:
        for _ in range(3): i,j=x+2+int(rng.integers(w_-4)),y+2+int(rng.integers(d-4)); V[i,j,zr:zr+2]=JAR
        if rng.random()<.35: man(x+w_//2,y+d//2,zr)
def fill(mask,sizes,gap,rich=False,same=0,tries=9000):
    n=0; free=mask&~occ; I,J=np.nonzero(free)
    for w0,d0 in sizes:
        o=rng.permutation(len(I))[:tries]
        for k in o:
            i,j=int(I[k]),int(J[k]); w_,d=(w0,d0) if rng.random()<.5 else (d0,w0)
            if i+w_+gap>=NX or j+d+gap>=NY or not free[i,j]: continue
            a=free[i-gap:i+w_+gap,j-gap:j+d+gap]
            if not a.all(): continue
            l=L[i:i+w_,j:j+d]
            if np.ptp(l)>same: continue
            house(i,j,w_,d,rich); free[i:i+w_,j:j+d]=False; n+=1
    return n
occ|=grow(plateau,3)|grow(temple,4)|grow(stair,3)
nr=fill(inc&(dc>9),[(22,30),(18,26),(16,22),(14,18),(12,14),(10,12),(9,9)],2,True)
nh=fill(inl&~inc,[(18,24),(16,20),(14,18),(12,16),(11,14),(10,12),(9,10),(8,8),(7,8)],1,False,5,14000); print('houses in the citadel',nr,'in the city',nh)
# ---- a roof with two slopes, ridge along y
def gable(x0,x1,y0,y1,z,rise,front):
    m=(x0+x1)/2; hw=(x1-x0)/2
    for i in range(int(x0),int(x1)):
        t=z+int(round(rise*(1-abs(i+.5-m)/hw))); V[i,y0:y1,max(z,t-3):t+1]=TILE[(i//2)%3]; V[i,y0+1:y0+2,z:max(z,t-2)]=front; V[i,y1-2:y1-1,z:max(z,t-2)]=front
        if (i-int(x0))%6==0 and t-3>z: V[i,y0+2:y1-2:1,z:t-3]=0
    V[int(m)-1:int(m)+1,y0:y1,z+rise:z+rise+2]=GOLD
def col(x,y,z,h,c,cap): # thicker at the top, as in the Bronze Age palaces
    bx(x,x+2,y,y+2,z,z+h,c); bx(x,x+2,y,y+2,z,z+1,cap); bx(x-1,x+3,y-1,y+3,z+h-2,z+h-1,BLACK); bx(x-1,x+3,y-1,y+3,z+h-1,z+h,cap)
# ---- the palace of Priam
z=T3; hx0,hx1,hy0,hy1=CX-17,CX+17,CY-8,CY+42; HT=z+34; WT=z+24
FRES=[C('#3a86b8'),C('#e9c46a'),C('#d1493a')]
def fres(i,k,zz): # a painted band: waves, rosettes
    a=(k%8); return FRES[0] if zz%6<2 else (FRES[1] if a<4 else FRES[2]) if zz%6<4 else WHITE
for sx in(-1,1): # wings in two storeys, with galleries to the court
    x0,x1=(CX-48,CX-19) if sx<0 else (CX+19,CX+48); y0,y1=CY-22,CY+36
    x0c,x1c=(x0+6,x1) if sx>0 else (x0,x1-6)
    bx(x0,x1,y0,y1,z,z+1,STEP)
    for fl,(a,b) in enumerate(((z+1,z+12),(z+13,WT))):
        bx(x0,x1,y0+6,y1,a,b,PLAST[2]); bx(x0+2,x1-2,y0+8,y1-2,a,b,0); bx(x0,x1,y0,y1,b,b+1,WOOD2); bx(x0+1,x1-1,y0+1,y1-1,b-1,b,WOOD2)
        for yy in range(y0+20,y1-4,14): bx(x0+2,x1-2,yy,yy+1,a,b,PLAST[1]); bx((x0+x1)//2-1,(x0+x1)//2+2,yy,yy+1,a,a+7,0)
        for xx in range(x0+1,x1-2,6): col(xx,y0+1,a,b-a,RED,GOLD if fl else WHITE)
        for xx in range(x0+4,x1-4,6): bx(xx,xx+3,y0+6,y0+7,a+2,a+8,LAMP); bx(xx,xx+3,y1-1,y1,a+3,a+8,DARK if fl else LAMP)
        for yy in range(y0+10,y1-4,7): bx(x0 if sx<0 else x1-1,x0+1 if sx<0 else x1,yy,yy+3,a+3,a+8,LAMP)
        bx(x0,x1,y0+6,y0+7,b-2,b,BLUE); bx(x0,x1,y1-1,y1,b-2,b,BLUE); bx(x0,x0+1,y0+6,y1,b-2,b,BLUE); bx(x1-1,x1,y0+6,y1,b-2,b,BLUE)
    for yy in range(y0+10,y1-5,14): # beds, tables, chests and jars on both floors
        for a in(z+1,z+13): bx(x0+4,x0+9,yy,yy+3,a,a+2,WOOD); bx(x0+4,x0+9,yy,yy+3,a+2,a+3,ch(CLOTH)); bx(x1-8,x1-4,yy+2,yy+5,a,a+3,WOOD2); bx(x1-7,x1-6,yy+3,yy+4,a+3,a+5,LAMP); bx(x0+4,x0+6,yy+6,yy+8,a,a+4,JAR); man(int(x0+12),int(yy+4),a)
    bx(x0,x1,y0,y1,WT,WT+1,WOOD2); bx(x0,x1,y0,y1,WT+1,WT+2,ROOFC[2]); bx(x0,x1,y0,y1,WT+2,WT+4,WHITE); bx(x0+1,x1-1,y0+1,y1-1,WT+2,WT+4,0)
    for xx in range(x0,x1-2,6): bx(xx,xx+1,y0,y0+1,WT+4,WT+7,GOLD); bx(xx+3,xx+4,y0,y0+1,WT+4,WT+7,GOLD); bx(xx,xx+4,y0,y0+1,WT+3,WT+4,GOLD)
bx(hx0,hx1,hy0-12,hy1,z,z+1,STEP); bx(hx0+2,hx1-2,hy0+2,hy1-2,z,z+1,0)
for i in range(hx0+2,hx1-2):
    for j in range(hy0+2,hy1-2): V[i,j,z]=(BLUE if (i//3+j//3)%2 else WHITE) if min(i-hx0-2,hx1-3-i,j-hy0-2,hy1-3-j)>2 else RED
for zz in range(z+1,HT):
    m=np.zeros((hx1-hx0,hy1-hy0),bool); m[:]=True; m[2:-2,2:-2]=False; c=np.full(m.shape,PLAST[2],np.uint8)
    if z+8<=zz<z+20: # frescoes on the inner faces
        for j in range(m.shape[1]): c[1,j]=c[-2,j]=fres(0,j,zz)
        for i in range(m.shape[0]): c[i,-2]=c[i,1]=fres(0,i,zz)
    if zz>=HT-5: c[0,:]=c[-1,:]=c[:,0]=c[:,-1]=[RED,GOLD,BLUE,GOLD,RED][zz-HT+5]
    if z+22<=zz<z+28: # high windows
        for j in range(6,44,7): c[:2,j:j+3]=LAMP; c[-2:,j:j+3]=LAMP
    if zz<z+16: m[12:22,:2]=False
    s_=V[hx0:hx1,hy0:hy1,zz]; s_[m]=c[m]
bx(hx0+11,hx0+12,hy0-1,hy0,z+1,z+17,GOLD); bx(hx1-12,hx1-11,hy0-1,hy0,z+1,z+17,GOLD); bx(hx0+11,hx1-11,hy0-1,hy0,z+16,z+18,GOLD)
for xx in(CX-15,CX-7,CX+5,CX+13): col(xx,hy0-10,z+1,HT-z-1,RED,GOLD)
for xx in(CX-9,CX+7):
    for yy in(CY+8,CY+24): col(xx,yy,z+1,HT-z-1,RED,GOLD)
d=np.hypot(X-CX,Y-(CY+17)); V[:,:,z+1][d<6]=LIME[2]; V[:,:,z+2][d<6]=RED; V[:,:,z+2][d<4.5]=BLACK; V[:,:,z+3][d<4]=FIRE; V[:,:,z+4][d<3]=FIRE; V[:,:,z+5][d<2]=FIRE2; V[:,:,z+6][d<1.3]=FIRE2; V[:,:,z+7][d<1]=FIRE2
bx(CX-6,CX+6,hy1-9,hy1-2,z+1,z+3,WHITE); bx(CX-4,CX+4,hy1-7,hy1-2,z+3,z+4,RED); bx(CX-3,CX+3,hy1-6,hy1-2,z+4,z+7,GOLD); bx(CX-3,CX+3,hy1-3,hy1-2,z+7,z+15,GOLD); bx(CX-3,CX-2,hy1-6,hy1-3,z+7,z+9,GOLD); bx(CX+2,CX+3,hy1-6,hy1-3,z+7,z+9,GOLD)
PUR=C('#7a2f8a'); bx(CX-1,CX+1,hy1-5,hy1-3,z+7,z+11,PUR); bx(CX-1,CX+1,hy1-5,hy1-3,z+11,z+13,SKIN[0]); bx(CX-1,CX+1,hy1-5,hy1-3,z+13,z+14,GOLD) # Priam
for sx in(-1,1): # long tables with golden cups, benches and guests
    xx=CX+sx*13-1; bx(xx,xx+2,CY+2,CY+34,z+1,z+3,WOOD2); bx(xx,xx+2,CY+2,CY+34,z+3,z+4,WOOD)
    for yy in range(CY+3,CY+33,3): V[xx+int(rng.integers(2)),yy,z+4]=GOLD; man(xx-2 if sx>0 else xx+3,yy,z+1)
gable(hx0-2,hx1+2,hy0-13,hy1+2,HT,14,BLUE); bx(hx0,hx1,hy0-12,hy1,HT-1,HT,WOOD)
bx(CX-1,CX+1,hy0-12,hy0-11,HT+4,HT+9,GOLD)
occ[CX-50:CX+50,CY-24:CY+46]=True
# the court with an altar
bx(CX-3+22,CX+3+22,CY-40,CY-34,z,z+3,LIME[2]); bx(CX+20,CX+24,CY-39,CY-35,z+3,z+5,FIRE); bx(CX+21,CX+23,CY-38,CY-36,z+5,z+7,FIRE2)
for sx in(-26,-12,12,34): bx(CX+sx,CX+sx+1,CY-46,CY-45,z,z+8,WOOD); bx(CX+sx,CX+sx+1,CY-46,CY-45,z+8,z+10,FIRE)
# ---- the temple of Athena
z=T2+2; x0,x1,y0,y1=CX+69,CX+95,CY-24,CY+24
for k in range(3): bx(x0+k,x1-k,y0+k,y1-k,z+k,z+k+1,STEP if k%2 else LIME[2])
z+=3; ht=z+24; bx(x0+7,x1-7,y0+9,y1-7,z,ht,WHITE); bx(x0+9,x1-9,y0+11,y1-9,z,ht,0); bx(x0+11,x1-11,y0+9,y0+11,z,z+14,0)
for yy in range(y0+3,y1-4,6): col(x0+3,yy,z,ht-z,WHITE,BLUE); col(x1-5,yy,z,ht-z,WHITE,BLUE)
for xx in range(x0+9,x1-8,6): col(xx,y0+3,z,ht-z,WHITE,BLUE); col(xx,y0+3+6*6+4,z,ht-z,WHITE,BLUE)
bx(x0+2,x1-2,y0+2,y1-2,ht,ht+2,BLUE); bx(x0+2,x1-2,y0+2,y1-2,ht+2,ht+3,GOLD); gable(x0+1,x1-1,y0+1,y1-1,ht+3,11,BLUE); bx(CX+81,CX+83,y0+1,y0+2,ht+5,ht+10,GOLD)
# the storks' favourite: trees, first the ones in the city
LEAF=[[C('#7d9a56'),C('#8fab66')],[C('#5f8a45'),C('#6d9a50')],[C('#8a9f5e'),C('#9db070')]]; CYP=[C('#2f5e38'),C('#386b42')]; TRUNK=C('#6f5236')
def olive(i,j):
    z=L[i,j]; h=int(rng.integers(3,6)); c=ch(LEAF); hh=rng.uniform(2.6,4); R=rng.uniform(1.8,3); V[i,j,z:z+h]=TRUNK; n=int(2*hh)
    for k in range(n):
        w_=max(1,min(3,round(R*1.12*math.sqrt(max(0,1-((k+.5-hh)/hh)**2))))); s=V[i-w_:i+w_,j-w_:j+w_,z+h+k]; q_=s==0
        if w_==3: q_[[0,0,5,5],[0,5,0,5]]=False
        s[q_]=c[(k//2)%2]
def cypress(i,j):
    z=L[i,j]; V[i,j,z:z+3]=TRUNK; n=int(rng.integers(16,26))
    for k in range(n): w_=1; s=V[i-w_:i+w_,j-w_:j+w_,z+3+k]; s[s==0]=CYP[(k//3)%2]
    V[i,j,z+3+n:z+5+n]=CYP[0]
camp=(s>-4)&(Y<196); plain=(Y>=196)&(Y<LY-BY-19)&(ax<150)|((Y>=196)&(Y<300)&(ax<150)); used=np.zeros((NX,NY),bool); trees=0
busy=grow(occ,3); inner=grow(occ,2)
for k in rng.permutation(NX*NY):
    i,j=divmod(int(k),NY)
    if i<5 or j<5 or i>NX-6 or j>NY-6 or used[i-3:i+4,j-3:j+4].any(): continue
    if inl[i,j]:
        if inner[i,j] or V[i-2:i+3,j-2:j+3,L[i,j]+0:L[i,j]+12].any(): continue
    elif busy[i,j] or camp[i,j] or plain[i,j] or fm[i,j] or s[i,j]<66 or n20[i,j]*.6+fine[i,j]*.4<(.62 if Y[i,j]<420 else .45): continue
    used[i,j]=True; trees+=1
    if inl[i,j] and rng.random()<.6 or rng.random()<.16: cypress(i,j)
    else: olive(i,j)
# wheat in rows, vines
I,J=np.nonzero(vm&((X.astype(int)//2)%3==0)&((Y.astype(int)//2)%3!=0)&~occ)
for i,j in zip(I,J):
    if not used[max(0,i-3):i+4,max(0,j-3):j+4].any() and V[i,j,L[i,j]]==0: V[i,j,L[i,j]:L[i,j]+3]=VINE
# ---- market stalls, a fountain, and room for the horse in the middle
for x in list(range(CX-32,CX-14,8))+list(range(CX+12,CX+30,8)):
    for y in(339,379):
        k=ch(CLOTH[:3]); z=18
        for i,j in((x,y),(x+5,y),(x,y+4),(x+5,y+4)): V[i,j,z:z+7]=WOOD
        for i in range(6): V[x+i,y:y+5,z+7]=k if i%2==0 else CLOTH[3]
        bx(x+1,x+5,y+1,y+2,z,z+2,WOOD2); bx(x+1,x+5,y+1,y+2,z+2,z+3,ch([JAR,CLOTH[2],CLOTH[4],CLOTH[0]])); man(x+2,y+3,z)
for sx in(-27,24): bx(CX+sx,CX+sx+4,358,362,18,21,LIME[2]); bx(CX+sx+1,CX+sx+3,359,361,20,21,SHAL[1])
before=V.copy()
# ---- ships on the beach, black with red bows. The stern is up on the sand
def ship(cx,cy,z0,ln=23,mast=True):
    for j in range(-ln,ln+1):
        t=j/ln; hw=4.6*max(0,1-abs(t)**2.6)**.7; up=int(6+9*abs(t)**5+2*abs(t)**2)
        for i in range(-5,5):
            a=abs(i+.5)
            if a>=max(hw,1): continue
            x,y=int(cx+i),int(cy+j)
            for k in range(-3,up):
                zz=z0+k
                full=a<max(hw,1)*min(1,.45+.13*max(k,0))
                if not full or zz<L[x,y]: continue
                rimm=a>=max(hw,1)-1.2 or abs(t)>.93
                if k>=3 and not rimm: continue
                V[x,y,zz]=(RED if t<-.78 and k>1 else GOLD if k==up-1 and abs(t)>.8 else WOOD2 if k==2 and not rimm else RED if k==up-2 and up<8 else BLACK)
    for j in range(-12,14,4): bx(cx-3,cx+3,cy+j,cy+j+1,z0+3,z0+4,WOOD)
    for sx in(-1,0): V[cx+sx,cy-ln-1,z0+6:z0+16]=RED; V[cx+sx,cy+ln+1,z0+6:z0+20]=BLACK
    if mast: bx(cx,cx+1,cy,cy+1,z0+3,z0+36,WOOD); bx(cx-9,cx+10,cy,cy+1,z0+31,z0+32,WOOD); bx(cx-8,cx+9,cy-1,cy+2,z0+32,z0+34,WHITE)
SP=[a for a in range(118,580,33) if abs(a-CX)>22]
for a in SP: b=int(shore[a,0])+20+int(rng.integers(0,8)); ship(a,b,int(L[a,b-6]),mast=True); occ[a-8:a+8,b-28:b+28]=True
for a,b in((150,34),(205,48),(262,30),(352,44),(408,28),(462,50),(520,34),(565,56)): ship(a,b,6,mast=True)
# ---- the camp: tents, fires, a palisade with a gap for the road
TENT=[C('#efe4c9'),C('#d9c49a'),C('#c9543c'),C('#5279a8')]
nt=0
for _ in range(1500):
    i,j=int(rng.integers(105,585)),int(rng.integers(148,184)); r=int(rng.integers(4,7))
    if j-shore[i,0]<50 or occ[i-r-2:i+r+2,j-r-2:j+r+2].any() or abs(i-CX)<r+9: continue
    z=int(L[i-r:i+r,j-r:j+r].min()); c=ch(TENT); c2=ch([RED,WHITE,BLUE,GOLD]); occ[i-r:i+r,j-r:j+r]=True; nt+=1
    for k in range(r*2+2):
        w_=max(1,round(r*(1-(k/(r*2+3))**1.3))); a=V[i-w_:i+w_,j-w_:j+w_,z+k]; m=np.ones(a.shape,bool)
        if w_>2: m[2:-2,2:-2]=False
        if k<5: m[w_-1:w_+1,:2]=False
        a[m]=c2 if k in(6,) else c
    V[i,j,z+r*2+2:z+r*2+6]=WOOD
for _ in range(60):
    i,j=int(rng.integers(100,585)),int(rng.integers(150,190)); z=L[i,j]
    if occ[i-3:i+4,j-3:j+4].any() or abs(i-CX)<12 or V[i-2:i+3,j-2:j+3,z:z+4].any(): continue
    occ[i-3:i+4,j-3:j+4]=True; bx(i-1,i+1,j-1,j+1,z,z+1,BLACK); bx(i-1,i+1,j-1,j+1,z+1,z+3,FIRE); V[i,j,z+3:z+5]=FIRE2
    for a,b in((-3,0),(2,0),(0,2),(0,-3)): man(i+a,j+b,int(L[i+a,j+b]))
for i in range(100,NX-3):
    if abs(i-CX)<13 or riv[i,193]: continue
    j=193+int(2*math.sin(i/21)); z=L[i,j]; V[i,j,z:z+8+(i%2)*2]=WOOD if i%3 else WOOD2
# ---- two armies on the plain, chariots in front
GRK=C('#2f5fa8'); TRJ=C('#b8402c'); SH1=[C('#e8c04a',.05),C('#c9d2d8')]; SH2=[C('#d98a2f',.05),C('#8c3a2a')]
for bx0 in(-146,-116,-86,-56,14,44,74,104,134):
    for a in range(0,27,2):
        for b in range(0,12,2):
            soldier(CX+bx0+a+b//2%2,198+b,GRK,WHITE,SH1[(a//2+b)%5==0],1)
        for b in range(0,14,2): soldier(CX+bx0+a+b//2%2,268-b,TRJ,RED,SH2[(a//2+b)%5==0],-1)
def chariot(x,y,f,c):
    z=int(L[x-2:x+3,y-8:y+9].max())
    if V[x-3:x+4,y-8:y+9,z:z+8].any(): return
    for i in range(x-3,x+4):
        for j in range(y-8,y+9): V[i,j,L[i,j]:z]=EARTH; L[i,j]=z
    for sx in(-1,1): horse(x+sx,y+f*2,int(L[x+sx,y+f*3]),ch([WOOD,BLACK,WHITE,WOOD2]),f)
    for sx in(-2,2): V[x+sx,y-1:y+2,z:z+4]=WOOD; V[x+sx,y,z+1:z+3]=GOLD
    bx(x-2,x+3,y-1,y+1,z+2,z+3,c); V[x-1:x+2,y+(1 if f>0 else -1),z+3:z+5]=c; bx(x,x+1,y-1,y+3,z+3,z+3,c); man(x,y,z+3,c); V[x,y,z+6]=BRONZE
    V[x-1:x+2,y-f:y-f+1,z+2]=c
for a in range(-144,150,18):
    if abs(a)>16: chariot(CX+a,222,1,GRK); chariot(CX+a+9,244,-1,TRJ)
# armies, camp and fleet are builds of their own, so that scenes can leave them out
((V!=before)&(V>0)).astype(np.uint8).transpose(2,1,0).tofile('war.raw'); del before
# ---- walkers in the streets, guards on the walls
ppl=0; ways=(street|road|market|(inc&(dc>9))|plateau|stair)&~edge; I,J=np.nonzero(ways)
for k in rng.permutation(len(I))[:5200]:
    i,j=int(I[k]),int(J[k]); z=L[i,j]
    if abs(i-CX)<9 and j<400 or not V[i,j,z-1] or V[i-1:i+2,j-1:j+2,z:z+5].any(): continue
    man(i,j,z); ppl+=1
r1=np.random.default_rng(77).random((NX,NY)); I,J=np.nonzero(fm&(ft<.28)&(r1<.34)&~edge)
for i,j in zip(I,J):
    if V[i,j,L[i,j]]==0: V[i,j,L[i,j]:L[i,j]+2+int(r1[i,j]*9)%2]=WHEAT[int(r1[i,j]*99)%2]
FLW=[C('#d8433b'),C('#f4f1e6'),C('#e9c22f'),C('#8c6bb8')]; I,J=np.nonzero(~inl&~sea&~riv&~fm&~road&~edge&(s>66)&~grow(road,1)&(r1<np.where(dry,.05,.10)+.08*(n20>.6)))
for i,j in zip(I,J):
    if V[i,j,L[i,j]:L[i,j]+2].any() or not V[i,j,L[i,j]-1]: continue
    q_=int(r1[i,j]*1e5)%10; V[i,j,L[i,j]:L[i,j]+(1 if q_<8 else 2)]=GRASS[q_%4] if q_<8 else FLW[int(n8[i,j]*3.99)]
top=lambda i,j:NZ-1-int((V[i,j,::-1]>0).argmax())
for m,zt in(((dc>3)&(dc<5),62),((dl>2.6)&(dl<4),35)):
    I,J=np.nonzero(m)
    for k in rng.permutation(len(I))[:170]:
        i,j=int(I[k]),int(J[k])
        if top(i,j)==zt-1 and not V[i-1:i+2,j-1:j+2,zt:zt+4].any(): V[i,j,zt:zt+2]=TRJ; V[i,j,zt+2]=SKIN[0]; V[i,j,zt+3]=BRONZE; V[i,j,zt+4]=RED; ppl+=1
V.transpose(2,1,0).tofile('v.raw')
json.dump(dict(pal=PAL,dim=[NX,NY,NZ],c=[CX,CY],roof=dict(hall=[hx0-2,hx1+2,hy0-13,hy1+2,HT-1],wings=[CX-48,CX+48,CY-22,CY+36,WT]),gate=yg,lgate=LY-BY),open('meta.json','w'))
print('voxels',int((V>0).sum()),'colours',len(PAL)-1,'trees',trees,'tents',nt,'ships',len(SP),'people',ppl,'top',int(np.nonzero(V.any((0,1)))[0].max()))
rgb=np.array([[0,0,0]]+[[int(p['color'][i:i+2],16) for i in(1,3,5)] for p in PAL[1:]],float); t_=NZ-1-(V[:,:,::-1]>0).argmax(2); im=rgb[np.take_along_axis(V,t_[:,:,None],2)[:,:,0]]; g=np.gradient(t_.astype(float),axis=0)+np.gradient(t_.astype(float),axis=1); im*=np.clip(1-.04*g,.5,1.3)[...,None]; Image.fromarray(im.clip(0,255).astype(np.uint8).transpose(1,0,2)[::-1]).resize((NX*2,NY*2),0).save('top.png')
