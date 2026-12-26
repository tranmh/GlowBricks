# Everything around the building; the volumes are named in land.json. Heights of the scene: water 8, ground 24 layers.
#   Ufer: the banks, the lawn, the houses in the west and the Winston Churchill building in the south, 0.8 m a cell, drawn 2 times as large. Its lowest layer is the water.
#   Umland: 3.2 m a cell, drawn 8 times as large, with a hole where the Ufer is.
#   Fahnen, Steg, Schiff, Kanu, Tram: single things
import numpy as np, json
from plan import *
import plan
rng=np.random.default_rng(1952); R=lambda a:a[int(rng.integers(len(a)))]; names=[]
def save(n,V,o=None,scale=1,grid=None):
    assert V.max()<len(PAL); V.transpose(2,1,0).tofile(n+'.raw'); names.append(n); json.dump(dict(pal=PAL,dim=list(V.shape),o=o,scale=scale,grid=grid),open(n+'.json','w')); print(n,V.shape,int((V>0).sum()))
# ---- the course of the water: the bank of the building, the bank in the north-east (canal), the bank in the south
BANK=soft([(-150,-330),(-92,-250),(-40,-203),(17,-153),(52,-130),(88,-101),(110,-79),(136,-50),(148,-26),(153,2),(150,26),(137,53),(119,73),(97,95),(45,146),(-35,218),(-160,330),(-380,480)],2)
NE=soft([(-330,480),(-110,310),(0,207),(54,155),(103,104),(170,48),(235,-10),(300,-52),(500,-120)],2); SOUTH=soft([(-90,-330),(-40,-255),(3,-208),(55,-174),(100,-154),(150,-140),(220,-134),(320,-160),(500,-215)],2)
WAT=np.concatenate([BANK,NE,SOUTH[::-1]])
# shares of the codes at that many metres from the bank (recipe: Frankfurt's river)
STOPS=[(0,{321:.6,379:.08,1:.32}),(5,{321:.24,379:.04,1:.68,272:.04}),(12,{321:.04,1:.72,272:.10,23:.14}),(26,{1:.50,272:.20,23:.30})]
WC={c:C(c) for c in(321,379,1,272,23)}
def river(wet,d,long,seed):                          # strokes along x, each draws its own code
    g=np.random.default_rng(seed); W=np.zeros(wet.shape,np.uint8); at=[a for a,_ in STOPS]; T={c:[m.get(c,0) for _,m in STOPS] for c in WC}
    for y in range(wet.shape[1]):
        x=-int(g.integers(0,long[1]))
        while x<wet.shape[0]:
            l=int(g.integers(long[0],long[1]+1)); u=g.random(); i=min(wet.shape[0]-1,max(0,x+l//2)); q=max(0,d[i,y]+2.5*np.sin(i/31+y/9)+2*np.sin(i/17-y/6)); p=np.cumsum([np.interp(q,at,T[c]) for c in WC]); W[max(0,x):x+l,y]=list(WC.values())[min(4,int((u*p[-1]>=p).sum()))]; x+=l
    W[~wet]=0; return W
GR=[C(10),C(10),C(10),C(74),C(2)]; LAWN=[C(10)]*5+[C(74)]; PATH=C(503); PAVE=[C(503),C(503),C(151)]; ROAD=C(72); KERB=C(151); STONE=C(503); SOIL=C(71); LINE=C(15); RAIL=C(8)
LEAVES=[(C(2),C(10)),(C(10),C(2)),(C(2),C(2)),(C(10),C(74))]; BARK=C(70)
WALLS=[C(15),C(19),C(503),C(78)]; ROOFS=[C(128),C(216),C(86),C(335)]; WIN=C(272); WARM=C(18,.55,'#ffd58a'); GLAS=C(272); GLAS2=C(379); BAND=C(151); BRICKR=C(335); STEEL=C(151); STEEL2=C(71); GREY=C(72); WHITE=C(15); LAMP=C(18,.9,'#ffe2a0')
COAT=[C(c) for c in(0,1,320,15,503,4,3,10022,191)]; PANT=[C(0),C(272),C(8)]; SKIN=[C(78),C(371),C(422)]
# ================================================================ Ufer: layer 0 is the water (scene 6 to 8), 9 layers up to the ground (scene 24)
N=480; S=1.25; OX,OY=44-N/2/S,-4.2-N/2/S; T=9; V=np.zeros((N,N,120),np.uint8)
gx=((np.arange(N)+.5)/S+OX)[:,None]*np.ones((1,N)); gy=((np.arange(N)+.5)/S+OY)[None,:]*np.ones((N,1)); ix=np.arange(N)[:,None]+np.zeros((1,N),int); iy=ix.T
near=lambda P:plan.near(P,gx,gy); ins=lambda P:plan.inside(P,gx,gy)
wet=ins(WAT); d1,s1,_=near(BANK); d2,_,_=near(NE); d3,s3,_=near(SOUTH); dw=np.minimum(d1,np.minimum(d2,d3)); foot=ins(FOOT); r=np.hypot(gx-TX,gy-TY); dfe,_,_=near(EAST); dfw,_,_=near(WEST); base=foot|(r<GAP)
V[:,:,0]=river(wet,dw,(5,16),3); land=~wet
def erode(m,n=1):
    for _ in range(n): p=np.pad(m,1); m=m&p[2:,1:-1]&p[:-2,1:-1]&p[1:-1,2:]&p[1:-1,:-2]
    return m
top=np.where(hsh(ix//6,iy,1)<.8,GR[0],pick(GR,hsh(ix//6,iy,2)))
mine=(d1<np.minimum(d2,d3))|(gx<20)&(gy>-190); mine&=land                          # the side of the building
quay=mine&(dfe<30)&(gx>0)&~base&(d1<26); top[quay]=np.where(d1<2.2,STONE,np.where(np.abs(d1-7.5)<2.2,PATH,np.where((dfe<2.2),PATH,LAWN[0])))[quay]
top[land&(dw<1.7)]=STONE
# the road in the west, with trees, and the lawn between it and the tower
WR=soft([(-20,-190),(-24,-150),(-34,-110),(-52,-62),(-68,-10),(-74,40),(-72,86),(-78,130),(-90,200)],2); dr,sr,_=near(WR); left=gx<np.interp(gy,WR[:,1],WR[:,0]); road=(dr<4)&land&mine; top[land&mine&(dr<6.5)]=PATH; top[road]=np.where((dr<.5)&(np.floor(sr/4)%2==0),LINE,ROAD)[road]
law=land&mine&~left&(dr>=6.5)&~base&(gy<72)&(gy>-160)&(gx<0); top[law]=np.where((np.floor((gx*.4+gy)/9)%2==0)&(r>62),LAWN[0],LAWN[0])[law]; top[land&(r>=GAP-1)&(r<GAP+4)&~foot]=PATH
# the square in front of the entrance in the north-west: two rows of flags stand on it
PZ=[(-58,92),(-33,46),(6,50),(9,58),(20,143),(-14,150),(-40,150),(-62,120)]; sq=ins(PZ)&land&~base; top[sq]=pick(PAVE,hsh(ix//3,iy//3,3))[sq]
E1,E2=np.array([-14.,57.]),np.array([-46.,127.]); de,se,_=near([E1,E2]); top[sq&(np.abs(de)<8)]=np.where((np.floor(se/3)%2==0),C(151),C(503))[sq&(np.abs(de)<8)]
RN=soft([(-90,175),(-40,163),(10,152),(40,128),(60,118)],1)
# north-east: the tram on its lawn, beside the canal
TR=np.array([(-60,283.),(22,209),(230,24),(330,-60)]); dt,_,_=near(TR); ne=land&(d2<=np.minimum(d1,d3)); top[ne&(dt<4.2)]=GR[0]; tl=ne&((np.abs(dt-.9)<.42)|(np.abs(dt-3.1)<.42)); top[tl]=RAIL; top[ne&(dt>5)&(dt<7)]=PATH; top[ne&(dt>9)&(dt<16)]=np.where(np.abs(dt-12.5)<.45,LINE,ROAD)[ne&(dt>9)&(dt<16)]
so=land&(d3<np.minimum(d1,d2)); top[so&(d3>5)&(d3<8)]=PATH
hole=erode(base,4)
shell=land&~hole; V[:,:,T-1][shell]=top[shell]; V[:,:,T-2][shell]=np.where(np.isin(top,[GR[0],GR[3],GR[4]]),GR[0],SOIL)[shell]
edge=land&~erode(land,2)|(shell&~erode(shell,2)&~hole); 
for z in range(0,T-1): V[:,:,z][edge]=np.where(z>=5,STONE,SOIL)
post=shell&(ix%10<2)&(iy%10<2); V[:,:,0:T-2][post]=SOIL
free=shell&~road&(dw>2)&~base
def tree(x,y,big=0):
    i,j=int((x-OX)*S),int((y-OY)*S); q=int(rng.integers(3,5))+big
    if not(8<i<N-9 and 8<j<N-9) or not free[i-1:i+2,j-1:j+2].all() or V[i-q:i+q+1,j-q:j+q+1,T+4:T+40].any(): return 0
    h=int(rng.integers(7,12)); V[i:i+2,j:j+2,T:T+h+8]=BARK; a,b=np.ogrid[-q-1:q+3,-q-1:q+3]; n=int(q*5.4); c=R(LEAVES)
    for z in range(n):
        t=(z-n*.45)/(n*.56); w=q*np.sqrt(max(0,1-t*t)); B=V[i-q-1:i+q+3,j-q-1:j+q+3,T+h+z]; B[(np.hypot(a-.5,b-.5)<max(w,1.5))&(B==0)]=c[int(hsh(i,j,z//4)*2)]
    return 1
nt=0
def rowof(P,step,off):
    P=np.asarray(P,float); o=[]; at=step/2; d=0
    for a,b in zip(P[:-1],P[1:]):
        l=np.hypot(*(b-a)); t=(b-a)/l
        while at<d+l: o.append(tuple(a+t*(at-d)+off*np.array([t[1],-t[0]]))); at+=step
        d+=l
    return o
for x,y in rowof(EAST[::-1],15,5.4): nt+=0 if np.hypot(x-54,y+113)<9 else tree(x,y)
for off in(6.2,-6.2):
    for x,y in rowof(WR,12,off): nt+=0 if (-62<x<20 and 60<y<150) else tree(x,y,1)
# ---- houses with steep roofs in the west
def house(x,y,w,d,h,rf,wa,turn):
    i,j=int((x-OX)*S),int((y-OY)*S)
    if not(3<i<N-w-3 and 3<j<N-d-3) or not free[i-2:i+w+2,j-2:j+d+2].all() or V[i-2:i+w+2,j-2:j+d+2,T:].any(): return 0
    B=V[i:i+w,j:j+d,:]; X,Y=np.ogrid[0:w,0:d]; e=(X==0)|(X==w-1)|(Y==0)|(Y==d-1); 
    for z in range(h):
        c=np.full((w,d),wa); q=z%8
        if 3<=q<6: k=np.where((Y==0)|(Y==d-1),X,Y); c=np.where((k%4>=1)&(k%4<3)&(k>0),np.where(hsh(i+X//4,j+Y//4,z//8)<.3,WARM,WIN),wa)
        B[:,:,T+z][e]=c[e]
    m=w if turn else d; t=Y if not turn else X; n=(m+1)//2
    for k in range(n+1):
        for u in(0,1):
            a=(t>=k-1)&(t<m+1-k); B[:,:,T+h+2*k+u][np.broadcast_to(a&((t<k+2)|(t>=m-2-k)|(k==0)),(w,d))]=rf
    return 1
nh=0
for off in(22,42,62,82):
    for x,y in rowof(WR,19.5,-off): nh+=house(x-6,y-6,*(R([(14,16),(16,13),(13,15)])),int(R([13,16,16])),R(ROOFS),R(WALLS),int(rng.integers(2)))
for x,y in rowof(TR,26,-28): nh+=house(x-6,y-6,16,14,int(R([16,24])),R(ROOFS),R(WALLS),int(rng.integers(2)))
for _ in range(1100):
    x,y=rng.uniform(OX,OX+N/S),rng.uniform(OY,OY+N/S); i,j=int((x-OX)*S),int((y-OY)*S)
    if free[i,j] and (left[i,j]&mine[i,j] or ne[i,j]&(dt[i,j]>17) or so[i,j]&(d3[i,j]<16)&(np.abs(x-85)>16)): nt+=tree(x,y,int(rng.integers(0,2)))
# ---- the Winston Churchill building across the river: dark glass between bands, with round towers. Only what the river side shows
CH=np.zeros((N,N),bool); hi=np.zeros((N,N),int)
def body(m,h): global CH; hi[m&land]=np.maximum(hi,h)[m&land]; CH|=m&land
body(ins([(62,-193),(104,-172),(122,-168),(176,-162),(206,-174),(214,-197),(60,-197)]),62); body(np.hypot(gx-87,gy+188)<17,66); body(np.hypot(gx-53,gy+188)<10.5,78); body(np.hypot(gx-148,gy+176)<13,78); V[:,:,T:][CH]=0
ci=erode(CH,2); an=np.floor((gx+gy*.7)*S).astype(int)
for z in range(0,80):
    m=CH&(z<hi); q=z%11; k=hsh(an//3,z//11,9); c=np.where(q<3,BAND if (z//11)%3 else BRICKR,np.where(an%3==0,GREY,np.where(k<.2,WARM,np.where(k<.75,GLAS,GLAS2)))); w=m&(~erode(CH&(z<hi),2)); V[:,:,T+z][w]=c[w]
    rf=m&(z>=hi-2); V[:,:,T+z][rf]=np.where(z==hi-1,STEEL2,GREY)[rf]
    if z<76: V[:,:,T+z][m&(ix%10<2)&(iy%10<2)&(z<hi-2)]=SOIL
# ---- people and lamps
def man(i,j):
    if not free[i,j] or V[i-1:i+2,j-1:j+2,T:T+7].any(): return 0
    V[i,j,T:T+2]=R(PANT); V[i,j,T+2:T+5]=R(COAT); V[i,j,T+5]=R(SKIN); return 1
nm=0
for _ in range(2600):
    i,j=rng.integers(3,N-3,2)
    if sq[i,j] and rng.random()<.6 or quay[i,j] and np.abs(d1[i,j]-7.5)<2 or top[i,j]==PATH and rng.random()<.6: nm+=man(int(i),int(j))
for P,st,off in((BANK,24,2.6),(WR,24,5.2)):
    for x,y in rowof(P,st,off if P is WR else -off):
        i,j=int((x-OX)*S),int((y-OY)*S)
        if 2<i<N-3 and 2<j<N-3 and free[i-1:i+2,j-1:j+2].all() and not V[i-1:i+2,j-1:j+2,T:T+22].any() and mine[i,j]: V[i,j,T:T+15]=GREY; V[i,j,T+15:T+18]=LAMP
print('trees',nt,'houses',nh,'people',nm)
save('Ufer',V,[(OX-44)*2.5,(OY+4.2)*2.5,6],2,120)
# ================================================================ Umland: 240 cells of 8, one layer is 8 layers of the scene. Water on layer 0, ground up to layer 3
N=240; S=.3125; OX,OY=44-N/2/S,-4.2-N/2/S; V=np.zeros((N,N,16),np.uint8)
gx=((np.arange(N)+.5)/S+OX)[:,None]*np.ones((1,N)); gy=((np.arange(N)+.5)/S+OY)[None,:]*np.ones((N,1)); ix=np.arange(N)[:,None]+np.zeros((1,N),int); iy=ix.T
wet=ins(WAT); dw=np.minimum(near(BANK)[0],np.minimum(near(NE)[0],near(SOUTH)[0])); land=~wet; inn=(np.abs(ix-119.5)<60)&(np.abs(iy-119.5)<60)
V[:,:,0]=river(wet,dw,(3,8),5); V[:,:,0:2][land]=SOIL; top=np.where(hsh(ix//5,iy,1)<.75,GR[0],pick(GR,hsh(ix//5,iy,2))); top[(ix%23<1)|((iy+ix//40)%19<1)]=PATH; V[:,:,2][land]=top[land]; V[inn]=0
ok=land&~inn&(dw>9); nb=0
for _ in range(9000):
    i,j=rng.integers(3,N-8,2); far=np.hypot(i-120,j-120)/120; w,d=(int(q) for q in rng.integers(3,6,2)); e=np.s_[i-1:i+w+1,j-1:j+d+1]
    if not ok[e].all() or V[e][:,:,3:].any() or (top[e]==PATH).any() : continue
    if hsh(i//17,j//17,4)<.45 or rng.random()<.35:
        c=R(LEAVES)[0]; V[i:i+3,j:j+3,3:5+int(rng.integers(3))]=c; continue
    h=int(rng.integers(2,5)); wa=R(WALLS); V[i:i+w,j:j+d,3:3+h]=wa; V[i:i+w,j:j+d,3+h]=(rf:=R(ROOFS)); V[i+1:i+w-1,j:j+d,4+h]=rf; nb+=1
print('houses far away',nb); save('Umland',V,[(OX-44)*2.5,(OY+4.2)*2.5,0],8,120)
# ================================================================ the flags: 27 member states in the order of their names in their own languages, taking turns left and right, and a larger flag of Europe at the head of each row
w,rd,bl,db,gr,ye,bk,org=C(15),C(4),C(1),C(272),C(2),C(14),C(0),C(25); EUF=C(1,.12,'#1e4fb0'); STA=C(14,.3,'#ffd21c')
def ver(*c): return np.repeat(np.array(c,np.uint8),9//len(c))[:,None]*np.ones((1,15),np.uint8)
def hor(*c,n=None):
    n=n or [15//len(c)]*len(c); return np.ones((9,1),np.uint8)*np.repeat(np.array(c,np.uint8),n)[None,::-1]          # from the top down; index 0 is the lowest layer
def cross(f,c,c2=None):
    F=hor(f); F[2:5,:]=c; F[:,5:10]=c
    if c2: F[3:4,:]=c2; F[:,6:9]=c2
    return F
def sets(F,*l):
    F=F.copy()
    for a,b,c,d,k in l: F[a:b,c:d]=k
    return F
lb,mar,lg=C(321),C(320),C(10)
cz=hor(w,rd,n=[8,7]); 
for x in range(5): cz[x,int(1.5*x+.5):15-int(1.5*x+.5)]=bl
gre=hor(bl,w,bl,w,bl,w,bl,w,bl,n=[2,2,1,2,1,2,1,2,2]); gre[0:4,6:15]=bl; gre[0:4,10:12]=w; gre[1:2,6:15]=w
FL={'Belgien':ver(bk,ye,rd),'Bulgarien':hor(w,gr,rd),'Tschechien':cz,'Daenemark':cross(rd,w),'Deutschland':hor(bk,rd,ye),'Estland':hor(bl,bk,w),'Irland':ver(gr,w,org),'Griechenland':gre,'Spanien':sets(hor(rd,ye,rd,n=[4,7,4]),(2,4,5,10,rd),(2,4,7,8,w)),'Frankreich':ver(db,w,rd),
 'Kroatien':sets(hor(rd,w,bl),(3,6,4,11,rd),(3,4,4,6,w),(5,6,4,6,w),(4,5,6,8,w),(3,4,8,10,w),(5,6,8,10,w)),'Italien':ver(gr,w,rd),'Zypern':sets(hor(w),(2,7,8,11,org),(6,8,10,12,org),(3,6,4,6,gr)),'Lettland':hor(mar,w,mar,n=[6,3,6]),'Litauen':hor(ye,gr,rd),'Luxemburg':hor(rd,w,lb),'Ungarn':hor(rd,w,gr),'Malta':sets(np.where(np.arange(9)[:,None]<5,w,rd)*np.ones((1,15),np.uint8),(1,2,10,13,STEEL2),(0,3,11,12,STEEL2)),
 'Niederlande':hor(rd,w,bl),'Oesterreich':hor(rd,w,rd),'Polen':hor(w,rd,n=[8,7]),'Portugal':sets(np.where(np.arange(9)[:,None]<4,gr,rd)*np.ones((1,15),np.uint8),(3,6,4,11,ye),(4,5,5,10,rd),(4,5,6,9,w)),'Rumaenien':ver(bl,ye,rd),'Slowenien':sets(hor(w,bl,rd),(1,4,8,13,bl),(2,3,8,11,w),(1,4,7,8,rd)),'Slowakei':sets(hor(w,bl,rd),(1,5,3,12,w),(1,5,4,12,rd),(2,4,4,5,bl),(2,4,9,10,w),(1,5,7,8,w)),'Finnland':cross(w,bl),'Schweden':cross(bl,ye)}
assert len(FL)==27; L=list(FL); LEFT,RIGHT=['Europa']+L[0::2],['Europa']+L[1::2]; print('left',LEFT,'right',RIGHT)
eu=np.full((15,25),EUF,np.uint8)
for t in np.arange(12)*np.pi/6: x,z=7+3.7*np.sin(t),11.6+9.*np.cos(t); eu[int(round(x)),int(round(z)):int(round(z))+2]=STA
assert (eu==STA).sum()==24
STEP=11; F=np.zeros((15*STEP+14,14,102),np.uint8)          # the flags blow towards the entrance of the tower (small x), so that on the side of the lawn the pole is on the left
for yy,l in((3,LEFT),(11,RIGHT)):
    for k,n in enumerate(l):
        x=16+(14-k)*STEP; h=80 if n!='Europa' else 98; f=FL.get(n,eu)[::-1]; q,m=f.shape; F[x-1:x+2,yy-1:yy+2,0:2]=STEEL2; F[x,yy,0:h]=WHITE
        F[x-q+1:x+1,yy,h-m-3:h-m-1]=STEEL; F[x-q+1:x+1,yy,h-m-1:h-1]=f
save('Fahnen',F,None,1,88)
# ================================================================ the bridge: 60 m, walls of glass between trusses, 2 times as large
B=np.zeros((78,5,18),np.uint8); X=np.arange(78)[:,None]; Z=np.arange(18)[None,:]
B[:,:,0:2]=STEEL2; B[:,:,15:17]=STEEL; B[:,1:4,17]=STEEL
for y in(0,4): t=(X+(Z-2)*.8)%12; u=(X-(Z-2)*.8)%12; B[:,y,2:15]=np.where((X%12<1)|(t<1.4)|(u<1.4),WHITE,np.where(X%5==1,WARM,GLAS2))[:,2:15] if y>=0 else 0
save('Steg',B)
# ================================================================ a tour boat with a roof of glass, 26 m
n=65; B=np.zeros((n,12,24),np.uint8); X=np.arange(n)[:,None]; Y=np.abs(np.arange(12)[None,:]-5.5); hw=np.interp(np.arange(n),[0,3,48,64],[4,6,6,1.2])[:,None]
for z in range(24):
    hull=Y<hw
    if z<5: B[:,:,z][hull]=GREY if z<1 else WHITE if z<4 else C(1)
    elif z==5: B[:,:,z][hull]=WHITE
    cab=(X>4)&(X<50)&(Y<4.6-max(0,z-14)*.5); e=cab&~erode(cab)
    if 6<=z<15: B[:,:,z][e]=np.broadcast_to(np.where((X%6==5),WHITE,np.where(z<8,WHITE,C(379,.35,'#bfe0f5'))),cab.shape)[e]
    if 15<=z<17: B[:,:,z][cab]=np.broadcast_to(np.where(X%6==5,WHITE,C(73,.3,'#bfe0f5')),cab.shape)[cab] if z==16 else C(151)
    if 6<=z<8: B[:,:,z][cab&(X%4==1)&(Y>1)&(Y<3.5)]=C(320)
for x in(54,57): 
    for y in(4,7): B[x,y,6:8]=R(PANT); B[x,y,8:12]=R(COAT); B[x,y,12:14]=R(SKIN)
B[2,5:7,6:16]=WHITE; B[0:2,5:7,12:16]=C(1)
save('Schiff',B)
B=np.zeros((14,3,12),np.uint8); B[1:13,:,0:2]=C(4); B[0,1,0:3]=C(4); B[13,1,0:3]=C(4); B[1:13,0,2]=B[1:13,2,2]=C(4)
for x,c in((4,14),(9,3)): B[x,1,2:4]=C(8); B[x,1,4:7]=C(c); B[x,1,7:9]=SKIN[0]; B[x,1,9]=C(308)
save('Kanu',B)
# ================================================================ the tram, 43 m in seven parts, white and grey as in Strasbourg
n=108; B=np.zeros((n,6,22),np.uint8); X=np.arange(n)[:,None]; Y=np.arange(6)[None,:]; end=np.minimum(X,n-1-X)
for z in range(22):
    m=(end>=max(0,(z-6)*.35-1))&(Y>=0); jt=(X%16>=14)&(end>8); e=(Y==0)|(Y==5)|(end<max(0,(z-6)*.35-1)+2)
    if z<2: B[:,:,z][m&(X%16>4)&(X%16<11)&(Y>0)&(Y<5)]=C(0)
    elif z<4 or z in(18,19): B[:,:,z][m&~(jt&(z==19))]=C(151) if z>5 else C(71)
    elif z<7: B[:,:,z][m&e]=np.broadcast_to(np.where(jt,C(8),WHITE),m.shape)[m&e]
    elif z<15: B[:,:,z][m&e]=np.broadcast_to(np.where(jt,C(8),np.where((X%8==1),WHITE,C(18,.4,'#ffe6b0') if False else C(272))),m.shape)[m&e]
    elif z<18: B[:,:,z][m&e]=np.broadcast_to(np.where(jt,C(8),WHITE),m.shape)[m&e]
B[50:56,2:4,20:22]=C(8)
save('Tram',B)
json.dump(names,open('land.json','w')); print('colours',len(PAL)-1)
