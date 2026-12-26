# Troy: citadel, lower city, plain, Greek camp and ships. 0.8 m per cell, a layer is 0.4 cells high. x: right, y: back (north), z: up.
# The heights were first drawn in half cells and are still written like that: U turns such a height into layers. V[x,y,z] speaks in half cells, too (see Half), A is the same space in layers.
# Levels are turned, never thicknesses, so that what touched still touches, and every test for free space gives the answer it always gave. What is counted in layers says so.
# Houses, trees, tents and people are strewn with rng: a draw more or less changes the whole plan, so drawn() prints its state at some places.
import numpy as np, json, math
NX,NY,NZ=600,720,160; A=np.zeros((NX,NY,NZ),np.uint8); PAL=[None]; rng=np.random.default_rng(1184)
U=lambda h:int(math.floor(h*1.25+.5)); UA=lambda h:np.floor(np.asarray(h)*1.25+.5).astype(int)
O=[next(h for h in range(k+2) if U(h+1)>k) for k in range(NZ)] # the half cell in which a layer lies
class Half: # one half cell is one or two layers
    def key(self,k): *a,z=k; return (*a,slice(U(z.start or 0),NZ if z.stop is None else U(z.stop)) if isinstance(z,slice) else slice(U(z),U(z+1)))
    def __setitem__(self,k,c): A[self.key(k)]=c
    def __getitem__(self,k): v=A[self.key(k)]; return v if isinstance(k[-1],slice) else v[...,0]
V=Half()
def lay(z,m,c): # a half cell high, where the mask m is set
    for k in range(U(z),U(z+1)): A[:,:,k][m]=c
def drawn(what): print('rng',what,rng.bit_generator.state['state']['state']%10**9)
def C(c,light=None,glow=0,fx=None): # LDraw code, or several that take turns from layer to layer; colour of the light, how bright, effect
    k=dict(color=c)
    if glow:k['glow']=glow; k['glowColor']=light
    if fx:k['effect']=fx
    if k not in PAL:PAL.append(k)
    return PAL.index(k)
Y,X=np.meshgrid(np.arange(NY)+.5,np.arange(NX)+.5); u8=lambda p:np.asarray(p,np.uint8)
def noise(s,seed,ani=1):
    r=np.random.default_rng(seed).random((int(NX/s)+3,int(NY/(s*ani))+3)); a,b=X/s,Y/(s*ani); i,j=a.astype(int),b.astype(int); f,g=a-i,b-j; f=f*f*(3-2*f); g=g*g*(3-2*g)
    return (r[i,j]*(1-f)+r[i+1,j]*f)*(1-g)+(r[i,j+1]*(1-f)+r[i+1,j+1]*f)*g
_b=(X.astype(int)+np.random.default_rng(7).integers(0,4,NY)[None,:]); blade=np.random.default_rng(8).random((NX//4+3,NY))[_b//4,Y.astype(int)]
def pick(n,p): # a tone may be a mixture (tuple) of colours: blades, 1 wide and 4 long
    i=np.clip((n*len(p)).astype(int),0,len(p)-1)
    if not any(isinstance(t,tuple) for t in p): return u8(p)[i]
    o=np.zeros(i.shape,np.uint8)
    for j,t in enumerate(p): m=i==j; o[m]=u8(t)[(blade[m]*len(t)).astype(int)] if isinstance(t,tuple) else t
    return o
def grow(m,n=1):
    for _ in range(n): p=np.pad(m,1); m=m|p[2:,1:-1]|p[:-2,1:-1]|p[1:-1,2:]|p[1:-1,:-2]
    return m
ch=lambda l:l[int(rng.integers(len(l)))]
def bx(x0,x1,y0,y1,z0,z1,c): V[max(0,int(x0)):max(0,int(x1)),max(0,int(y0)):max(0,int(y1)),max(0,int(z0)):max(0,int(z1))]=c
n3,n8,n20,n60=noise(3,3),noise(8,1),noise(20,2),noise(60,4); chunk=np.random.default_rng(5).random((NX//4+1,NY//4+1))[X.astype(int)//4,Y.astype(int)//4]; fine=np.random.default_rng(6).random((NX//2+1,NY//2+1))[X.astype(int)//2,Y.astype(int)//2]
# colours
g,o,tn,cr,vlg,wh=C(10),C(28),C(19),C(78),C(503),C(15)
ol=C(330); GRASS=[(g,ol),(g,g,ol,o),(g,ol,tn),(g,o,tn)]; DRY=[(tn,tn,tn,tn,o),(tn,tn,tn,C(371)),(tn,tn,cr)]; SAND=[cr,(cr,cr,cr,tn),cr]; WET=tn
B2,B3,B4,B5,B6=C(23),C(1),C(321),C(322),C(232); SEAB=B3; SHAL=[B5,B6]; FOAM=wh; RIV=[(B4,B4,B4,B5),(B4,B4,B5)]
DEPTH=[(B3,B3,B3,B2),B3,B3,(B3,B3,B4),(B4,B4,B3),B4,B4,(B4,B4,B4,B5)] # from the open sea to the shore
EARTH=o; ROCK=[vlg,o,vlg]; PAVE=[vlg,cr,cr]; ROAD=[tn,tn]
LIME=[C([503,19]),vlg,vlg,C([19,503])]; MUD=[C(371)]*3; STEP=wh; WOOD=C(370); WOOD2=C(422); DARK=C(308)
WHITE=wh; RED=C(4); BLUE=C(1); GOLD=C(191,'#f2b632',.25); TILE=[C(508),C(128),C(508)]; LAMP=C(18,'#ffd684',.9); FIRE=C(462,'#ff8a2a',1,'flicker'); FIRE2=C(14,'#ffcf3a',1,'flicker'); BLACK=C(0)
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
K=np.where(sea,np.where(s>-10-6*n8,pick(n8,SHAL),pick(np.clip(1.02+s/92,0,.999)*.72+n20*.2+n3*.08,DEPTH)),K); K[sea&((s>-2.6)|((np.abs((s+18+6*n20)%26)<1)&(n8>.52)))]=FOAM; K[riv]=pick(n8,RIV)[riv]; K[ditch]=pick(chunk,DRY)[ditch]
K=np.where(inl,pick(chunk*.3+fine*.4+n8*.3,ROAD+[PAVE[1]]),K); K=np.where(inc,pick(fine,PAVE),K); K=np.where(plateau,u8([cr,STEP])[((X//4+Y//4)%2).astype(int)],K); K[road]=pick(fine,PAVE)[road]; K[market]=u8([tn,cr])[((X//4+Y//4)%2).astype(int)][market]; K[stair]=u8([STEP,LIME[1]])[((Y//2)%2).astype(int)][stair]
# streets that lead from the citadel to the city wall, and the lanes along both walls
ang=np.arctan2(Y-CY,X-CX); street=np.zeros_like(inl)
for a in(-165,-135,-112,-68,-45,-15,15,165,45,135):
    a=math.radians(a); u=(X-CX)*math.cos(a)+(Y-CY)*math.sin(a); v=-(X-CX)*math.sin(a)+(Y-CY)*math.cos(a); street|=(u>0)&(np.abs(v)<3)
street=(street|(dc>-10)|(dl<11)|(np.abs(dl-62)<2.6))&inl&~inc; K[street]=pick(fine*.5+n8*.5,PAVE)[street]
fields=~inl&~sea&~riv&(Y>205)&(dl<-24)&((ax>150)|(Y>640))&~grow(riv,8); fx,fy=X.astype(int)//34,Y.astype(int)//42; ft=np.random.default_rng(9).random((40,40))[fx,fy]; wy,wo=C(18),C(424); WHEAT=[wy,C(191)]; VINE=C([2,330]); SOIL=C(84)
fm=fields&(ft<.55)&(X%34>3)&(Y%42>3)&(np.abs(H-L)<9); K[fm&(ft<.28)]=pick(fine,[(C(191),wy),(wo,wy)])[fm&(ft<.28)]; vm=fm&(ft>=.28); K[vm]=np.where((X.astype(int)//2)%3==0,VINE,SOIL)[vm]
# ---- solid ground
p=np.pad(L,1,mode='edge'); lo=np.minimum(np.minimum(p[2:,1:-1],p[:-2,1:-1]),np.minimum(p[1:-1,2:],p[1:-1,:-2])); edge=np.zeros((NX,NY),bool); edge[:2]=edge[-2:]=True; edge[:,:2]=edge[:,-2:]=True; UL=UA(L); step=lo<L; stony=UA(np.clip(np.minimum(lo,L)-2,0,None)); stony[edge]=0
blk=lambda k,n=0:np.random.default_rng(k//3*7+n).random((NX//3+3,NY//3+3))[(X.astype(int)+(k//3%2)*2)//3,(Y.astype(int)+(k//3%2)*2)//3] # stones, three layers high
for k in range(int(UL.max())): # layers
    m=k<UL; c=np.full((NX,NY),EARTH,np.uint8); c=np.where((inc|grow(inc,3))&(k>=stony),pick(blk(k),LIME),c); c=np.where((sea|riv)&(k>=UL-4),SEAB,c); c=np.where(edge&~sea&(k<UL-4),u8(ROCK)[(k//6)%3],c); c=np.where((k==UL-1)|step&(k>=UA(L-1)),K,c); A[:,:,k][m]=c[m]
occ=sea|riv|ditch|road|market|stair|street|grow(inl&(dl<9),1)|(dl>-9)&(dl<9)|(np.abs(dc-4)<8)
# ---- walls. Stone with a slope at the foot, mud brick and battlements above
def wall(d,z0map,stone,brick,thick,slope,cond):
    I=cond&(d>-slope)&(d<thick); zb=int(z0map[I].min())-1
    for k in range(U(zb),U(brick+4)): # layers
        z=O[k]; face=-slope*np.clip(1-((k+.5)*.8-28.5)/18,0,1) if slope>2 else -slope*(z<stone-6); m=I&(d>=face)&(z>=z0map-1)
        if z>=brick: m=m&((d<1.6)&((np.floor(along/3)%2)==0))
        m&=A[:,:,k]==0; c=pick(blk(k,1),LIME) if z<stone else np.full((NX,NY),MUD[(k//5)%3],np.uint8)
        if z==stone: c[:]=WOOD2
        if z>=brick-1: c=np.where(d<1.6,MUD[2],PAVE[0])
        A[:,:,k][m]=c[m]
along=np.where(np.abs(np.cos(th))>.7,X,Y); outer=np.where(inc,28,L)
wall(dc,np.where(inc,np.minimum(L,30),L),52,62,7.5,4,ax>6.5)
along=np.where(np.abs(X-LX)/BX>np.abs(Y-LY)/BY,Y,X); wall(dl,L,25,35,6,1,(ax>8.5)&(np.abs(X-river)>10))
def tower(x,y,r,z0,top,stone,flag=None,lit=True):
    x,y=int(x),int(y); s=(slice(x-r,x+r),slice(y-r,y+r)); a=np.maximum(np.abs(X[s]-x),np.abs(Y[s]-y)); occ[x-r-2:x+r+2,y-r-2:y+r+2]=True
    for k in range(U(z0),U(top+4)): # layers
        z=O[k]; o=r-(1 if z>z0+8 else 0); v=A[:,:,k][s]; m=(a<o)&(a>=o-3) if z<top-3 else (a<o); c=pick(blk(k,2)[s],LIME) if z<stone else np.full(a.shape,MUD[(k//5)%3],np.uint8)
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
SHIRT=[C(c) for c in(503,508,1,180,2,218,15,450)]; SKIN=[C(371),C(92),C(422)]; HAIR=[C(308),C(70)]; BRONZE=C(180,'#d9952f',.08)
def body(x,y,k,shirt,skin,hat): A[x,y,k:k+3]=shirt; A[x,y,k+3]=skin; A[x,y,k+4]=hat # five layers are two cells
def man(x,y,z,shirt=None): shirt=shirt or ch(SHIRT); skin=ch(SKIN); body(x,y,U(z),shirt,skin,ch(HAIR))
R=lambda z,a,b:slice(U(z)+U(a),U(z)+U(b)) # from a to b (half cells) above the level z, always equally thick
def soldier(x,y,cloth,crest,shield,f=1):
    z=L[x,y]
    if V[x-1:x+2,y-1:y+2,z:z+8].any(): return
    k=U(z); body(x,y,k,cloth,ch(SKIN),BRONZE); A[x,y,k+5]=crest; z2=L[x,y+f]; V[x,y+f,z2:z2+3]=shield
def horse(x,y,z,c,f=1): # five long, looks along f
    for a in(0,3): A[x,y+f*a,R(z,0,2)]=c
    for a in range(4): A[x,y+f*a,R(z,2,4)]=c
    A[x,y+f*4,R(z,3,6)]=c; A[x,y+f*5,R(z,4,6)]=c; A[x,y+f*3,R(z,4,5)]=BLACK
# ---- houses with flat roofs
PLAST=[cr,tn,wh,tn,cr,C(371),vlg]; ROOFC=[tn,C(371),cr]; CLOTH=[C(123),C(1),C(191),wh,C(2)]; JAR=C(128)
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
def awning(x,y,w_,k,c): # two layers: stripes on a plain cloth, or the ones in the middle would hang on nothing
    A[x:x+w_,y:y+5,k]=CLOTH[3]
    for i in range(w_): A[x+i,y:y+5,k+1]=c if i%2==0 else CLOTH[3]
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
        awning(a,b,5,U(zr+5),k)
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
nh=fill(inl&~inc,[(18,24),(16,20),(14,18),(12,16),(11,14),(10,12),(9,10),(8,8),(7,8)],1,False,5,14000); drawn('houses'); print('houses in the citadel',nr,'in the city',nh)
# ---- a roof with two slopes, ridge along y
def gable(x0,x1,y0,y1,z,rise,front):
    m=(x0+x1)/2; hw=(x1-x0)/2
    for i in range(int(x0),int(x1)):
        k=U(z); t=k+int(round(1.25*rise*(1-abs(i+.5-m)/hw))); A[i,y0:y1,max(k,t-3):t+1]=TILE[(i//2)%3]; e=A[i,y0:y1,k-1]; e[(e==0)&(min(i-int(x0),int(x1)-1-i)<2)]=TILE[(i//2)%3]; A[i,y0+1:y0+2,k:max(k,t-3)]=front; A[i,y1-2:y1-1,k:max(k,t-3)]=front # layers
    V[int(m)-1:int(m)+1,y0:y1,z+rise:z+rise+2]=GOLD
def col(x,y,z,h,c,cap): # thicker at the top, as in the Bronze Age palaces
    bx(x,x+2,y,y+2,z,z+h,c); bx(x,x+2,y,y+2,z,z+1,cap); bx(x-1,x+3,y-1,y+3,z+h-2,z+h-1,BLACK); bx(x-1,x+3,y-1,y+3,z+h-1,z+h,cap)
# ---- the palace of Priam
z=T3; hx0,hx1,hy0,hy1=CX-17,CX+17,CY-8,CY+42; HT=z+34; WT=z+24
FRES=[C(321),wy,C(508)]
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
for k in range(U(z+1),U(HT)):
    zz=O[k]
    m=np.zeros((hx1-hx0,hy1-hy0),bool); m[:]=True; m[2:-2,2:-2]=False; c=np.full(m.shape,PLAST[2],np.uint8)
    if z+8<=zz<z+20: # frescoes on the inner faces
        for j in range(m.shape[1]): c[1,j]=c[-2,j]=fres(0,j,zz)
        for i in range(m.shape[0]): c[i,-2]=c[i,1]=fres(0,i,zz)
    if zz>=HT-5: c[0,:]=c[-1,:]=c[:,0]=c[:,-1]=[RED,GOLD,BLUE,GOLD,RED][zz-HT+5]
    if z+22<=zz<z+28: # high windows
        for j in range(6,44,7): c[:2,j:j+3]=LAMP; c[-2:,j:j+3]=LAMP
    if zz<z+16: m[12:22,:2]=False
    s_=A[hx0:hx1,hy0:hy1,k]; s_[m]=c[m]
bx(hx0+11,hx0+12,hy0-1,hy0,z+1,z+17,GOLD); bx(hx1-12,hx1-11,hy0-1,hy0,z+1,z+17,GOLD); bx(hx0+11,hx1-11,hy0-1,hy0,z+16,z+18,GOLD)
for xx in(CX-15,CX-7,CX+5,CX+13): col(xx,hy0-10,z+1,HT-z-1,RED,GOLD)
for xx in(CX-9,CX+7):
    for yy in(CY+8,CY+24): col(xx,yy,z+1,HT-z-1,RED,GOLD)
d=np.hypot(X-CX,Y-(CY+17)); lay(z+1,d<6,LIME[2]); lay(z+2,d<6,RED); lay(z+2,d<4.5,BLACK); lay(z+3,d<4,FIRE); lay(z+4,d<3,FIRE); lay(z+5,d<2,FIRE2); lay(z+6,d<1.3,FIRE2); lay(z+7,d<1,FIRE2)
bx(CX-6,CX+6,hy1-9,hy1-2,z+1,z+3,WHITE); bx(CX-4,CX+4,hy1-7,hy1-2,z+3,z+4,RED); bx(CX-3,CX+3,hy1-6,hy1-2,z+4,z+7,GOLD); bx(CX-3,CX+3,hy1-3,hy1-2,z+7,z+15,GOLD); bx(CX-3,CX-2,hy1-6,hy1-3,z+7,z+9,GOLD); bx(CX+2,CX+3,hy1-6,hy1-3,z+7,z+9,GOLD)
PUR=C(22); bx(CX-1,CX+1,hy1-5,hy1-3,z+7,z+11,PUR); bx(CX-1,CX+1,hy1-5,hy1-3,z+11,z+13,SKIN[0]); bx(CX-1,CX+1,hy1-5,hy1-3,z+13,z+14,GOLD) # Priam
for sx in(-1,1): # long tables with golden cups, benches and guests
    xx=CX+sx*13-1; bx(xx,xx+2,CY+2,CY+34,z+1,z+3,WOOD2); bx(xx,xx+2,CY+2,CY+34,z+3,z+4,WOOD)
    for yy in range(CY+3,CY+33,3): V[xx+int(rng.integers(2)),yy,z+4]=GOLD; man(xx-2 if sx>0 else xx+3,yy,z+1)
A[hx0:hx1,hy0-12:hy1,U(HT-1):U(HT-1)+2]=WOOD; gable(hx0-2,hx1+2,hy0-13,hy1+2,HT,14,BLUE) # the ceiling is two layers thick, or it hangs on nothing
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
LEAF=[0,1,2]; LEAVES=[C(c) for c in([10,330],[330,10],378,[10,330],330,[330,10],10,[330,10])]; CYP=[C(288),C(288)]; TRUNK=C(86)
late=[] # the widest layer of a crown twice, or its edge hangs on nothing; done at the end, so that no test for free space sees it
def olive(i,j):
    ks=[]
    z=L[i,j]; h=int(rng.integers(3,6)); ch(LEAF); c=LEAVES[(i*7+j*13)%8]; c=[c,c]; hh=rng.uniform(2.6,4); R_=rng.uniform(1.8,3); V[i,j,z:z+h]=TRUNK; n=int(2*hh); k0,k1=U(z+h),U(z+h+n)
    for k in range(k0,k1): # layers, as wide as the half cell in which they lie: tests for free space ask for the crowns
        w_=max(1,min(3,round(R_*1.12*math.sqrt(max(0,1-((O[k]-z-h+.5-hh)/hh)**2))))); s=A[i-w_:i+w_,j-w_:j+w_,k]; q_=s==0
        if w_==3: q_[[0,0,5,5],[0,5,0,5]]=False
        s[q_]=c[((k-k0)//3)%2]; ks.append((w_,k,q_,s))
    for a,b,d in zip([(0,)]+ks,ks,ks[1:]+[(0,)]):
        if b[0]>max(a[0],d[0]): late.append((i,j,*b[:3],c[((b[1]-k0)//3)%2]))
def cypress(i,j):
    z=L[i,j]; V[i,j,z:z+3]=TRUNK; n=int(rng.integers(16,26)); s=V[i-1:i+1,j-1:j+1,z+3:z+3+n]; s[s==0]=CYP[0]; V[i,j,z+3+n:z+5+n]=CYP[0]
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
drawn('trees')
# wheat in rows, vines
I,J=np.nonzero(vm&((X.astype(int)//2)%3==0)&((Y.astype(int)//2)%3!=0)&~occ)
for i,j in zip(I,J):
    if not used[max(0,i-3):i+4,max(0,j-3):j+4].any() and V[i,j,L[i,j]]==0: V[i,j,L[i,j]:L[i,j]+3]=VINE
# ---- market stalls, a fountain, and room for the horse in the middle
for x in list(range(CX-32,CX-14,8))+list(range(CX+12,CX+30,8)):
    for y in(339,379):
        k=ch(CLOTH[:3]); z=18
        for i,j in((x,y),(x+5,y),(x,y+4),(x+5,y+4)): V[i,j,z:z+7]=WOOD
        awning(x,y,6,U(z+7),k)
        bx(x+1,x+5,y+1,y+2,z,z+2,WOOD2); bx(x+1,x+5,y+1,y+2,z+2,z+3,ch([JAR,CLOTH[2],CLOTH[4],CLOTH[0]])); man(x+2,y+3,z)
for sx in(-27,24): bx(CX+sx,CX+sx+4,358,362,18,21,LIME[2]); bx(CX+sx+1,CX+sx+3,359,361,20,21,SHAL[1])
drawn('market'); before=A.copy()
# ---- ships on the beach, black with red bows. The stern is up on the sand
def ship(cx,cy,z0,ln=23,mast=True):
    for j in range(-ln,ln+1):
        t=j/ln; hw=4.6*max(0,1-abs(t)**2.6)**.7; up=int(6+9*abs(t)**5+2*abs(t)**2)
        for i in range(-5,5):
            a=abs(i+.5)
            if a>=max(hw,1): continue
            x,y=int(cx+i),int(cy+j)
            for q in range(U(z0-3),U(z0+up)): # layers; k is the half cell above the water line in which one lies
                k=O[q]-z0; full=a<max(hw,1)*min(1,.45+.13*max((q+.5)*.8-.5-z0,0))
                if not full or q<UL[x,y]: continue
                rimm=a>=max(hw,1)-1.2 or abs(t)>.93
                if k>=3 and not rimm: continue
                A[x,y,q]=(RED if t<-.78 and k>1 else GOLD if k==up-1 and abs(t)>.8 else WOOD2 if k==2 and not rimm else RED if k==up-2 and up<8 else BLACK)
    for j in range(-12,14,4): bx(cx-3,cx+3,cy+j,cy+j+1,z0+3,z0+4,WOOD)
    for sx in(-1,0): V[cx+sx,cy-ln-1,z0+6:z0+16]=RED; V[cx+sx,cy+ln+1,z0+6:z0+20]=BLACK
    if mast: bx(cx,cx+1,cy,cy+1,z0+3,z0+36,WOOD); bx(cx-9,cx+10,cy,cy+1,z0+31,z0+32,WOOD); bx(cx-8,cx+9,cy-1,cy+2,z0+32,z0+34,WHITE)
SP=[a for a in range(118,580,33) if abs(a-CX)>22]
for a in SP: b=int(shore[a,0])+20+int(rng.integers(0,8)); ship(a,b,int(L[a,b-6]),mast=True); occ[a-8:a+8,b-28:b+28]=True
for a,b in((150,34),(205,48),(262,30),(352,44),(408,28),(462,50),(520,34),(565,56)): ship(a,b,6,mast=True)
drawn('ships')
# ---- the camp: tents, fires, a palisade with a gap for the road
TENT=[wh,tn,C(508),C(379)]
nt=0
for _ in range(1500):
    i,j=int(rng.integers(105,585)),int(rng.integers(148,184)); r=int(rng.integers(4,7))
    if j-shore[i,0]<50 or occ[i-r-2:i+r+2,j-r-2:j+r+2].any() or abs(i-CX)<r+9: continue
    z=int(L[i-r:i+r,j-r:j+r].min()); c=ch(TENT); c2=ch([RED,WHITE,BLUE,GOLD]); occ[i-r:i+r,j-r:j+r]=True; nt+=1
    for q in range(U(z),U(z+r*2+2)): # layers
        k=O[q]-z; w_=max(1,round(r*(1-(max(0,(q+.5)*.8-.5-z)/(r*2+3))**1.3))); a=A[i-w_:i+w_,j-w_:j+w_,q]; m=np.ones(a.shape,bool)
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
drawn('camp')
# ---- two armies on the plain, chariots in front
GRK=C(1); TRJ=C(508); SH1=[C(14,'#e8c04a',.05),C(151)]; SH2=[C(509,'#d98a2f',.05),C(216)]
for bx0 in(-146,-116,-86,-56,14,44,74,104,134):
    for a in range(0,27,2):
        for b in range(0,12,2):
            soldier(CX+bx0+a+b//2%2,198+b,GRK,WHITE,SH1[(a//2+b)%5==0],1)
        for b in range(0,14,2): soldier(CX+bx0+a+b//2%2,268-b,TRJ,RED,SH2[(a//2+b)%5==0],-1)
def chariot(x,y,f,c):
    z=int(L[x-2:x+3,y-8:y+9].max())
    if V[x-3:x+4,y-8:y+9,z:z+8].any(): return
    for i in range(x-3,x+4):
        for j in range(y-8,y+9): V[i,j,L[i,j]:z]=tn; L[i,j]=z
    for sx in(-1,1): horse(x+sx,y+f*2,int(L[x+sx,y+f*3]),ch([WOOD,BLACK,WHITE,WOOD2]),f)
    for sx in(-2,2): A[x+sx,y-1:y+2,R(z,0,4)]=WOOD; A[x+sx,y,R(z,1,3)]=GOLD
    A[x-2:x+3,y-1:y+1,R(z,2,3)]=c; A[x-1:x+2,y-1:y+1,U(z)+2]=c; A[x-1:x+2,y+(1 if f>0 else -1),R(z,3,5)]=c; A[x,y-1:y+3,R(z,3,4)]=c; body(x,y,U(z)+U(3),c,ch(SKIN),ch(HAIR)); A[x,y,U(z)+U(3)+4]=BRONZE
    A[x-1:x+2,y-f:y-f+1,R(z,2,3)]=c
for a in range(-144,150,18):
    if abs(a)>16: chariot(CX+a,222,1,GRK); chariot(CX+a+9,244,-1,TRJ)
# armies, camp and fleet are builds of their own, so that scenes can leave them out
drawn('armies'); WAR=(A!=before)&(A>0); del before
# ---- walkers in the streets, guards on the walls
ppl=0; ways=(street|road|market|(inc&(dc>9))|plateau|stair)&~edge; I,J=np.nonzero(ways)
for k in rng.permutation(len(I))[:5200]:
    i,j=int(I[k]),int(J[k]); z=L[i,j]
    if abs(i-CX)<9 and j<400 or not V[i,j,z-1] or V[i-1:i+2,j-1:j+2,z:z+5].any(): continue
    man(i,j,z); ppl+=1
r1=np.random.default_rng(77).random((NX,NY)); I,J=np.nonzero(fm&(ft<.28)&(r1<.34)&~edge)
for i,j in zip(I,J):
    if V[i,j,L[i,j]]==0: V[i,j,L[i,j]:L[i,j]+2+int(r1[i,j]*9)%2]=WHEAT[int(r1[i,j]*99)%2]
TUFT=[g,o,g,tn]; FLW=[C(123),wh,C(14),C(30)]; I,J=np.nonzero(~inl&~sea&~riv&~fm&~road&~edge&(s>66)&~grow(road,1)&(r1<np.where(dry,.05,.10)+.08*(n20>.6)))
for i,j in zip(I,J):
    if V[i,j,L[i,j]:L[i,j]+2].any() or not V[i,j,L[i,j]-1]: continue
    q_=int(r1[i,j]*1e5)%10; k=UL[i,j]; A[i,j,k:k+(1 if q_<8 else 2)]=TUFT[q_%4] if q_<8 else FLW[int(n8[i,j]*3.99)]; WAR[i,j,k:k+2]=WAR[i,j,k-1] # layers; what grows on the ground under a chariot goes with it
drawn('walkers'); top=lambda i,j:NZ-1-int((A[i,j,::-1]>0).argmax()) # layers
for m,zt in(((dc>3)&(dc<5),62),((dl>2.6)&(dl<4),35)):
    I,J=np.nonzero(m)
    for k in rng.permutation(len(I))[:170]:
        i,j=int(I[k]),int(J[k])
        if top(i,j)==U(zt)-1 and not V[i-1:i+2,j-1:j+2,zt:zt+4].any(): k=U(zt); body(i,j,k,TRJ,SKIN[0],BRONZE); A[i,j,k+5]=RED; ppl+=1
for i,j,w_,k,q_,c in late: s=A[i-w_:i+w_,j-w_:j+w_,k+1]; s[q_&(s==0)]=c
A.transpose(2,1,0).tofile('v.raw'); WAR.astype(np.uint8).transpose(2,1,0).tofile('war.raw')
json.dump(dict(pal=PAL,earth=PAL[EARTH]['color'],dim=[NX,NY,NZ],c=[CX,CY],roof=dict(hall=[hx0-2,hx1+2,hy0-13,hy1+2,U(HT-1)],wings=[CX-48,CX+48,CY-22,CY+36,U(WT)]),gate=yg,lgate=LY-BY),open('meta.json','w'))
print('voxels',int((A>0).sum()),'colours',len(PAL)-1,'trees',trees,'tents',nt,'ships',len(SP),'people',ppl,'top',int(np.nonzero(A.any((0,1)))[0].max()))
