# Glowropa: python3 vox.py -> v.raw, meta.json, top.png
import json; from lib import *; from look import topview
# Heights are layers. U() turns a level in half cells, in which the park was first drawn, into layers; the lists of the tracks are in half cells, see Way in lib.py
P={} # places for the story: x,y,z
def pave(m,c,h=G,path=True):
    global PATH
    n=noise(2.2,int(m.sum())%97+5); K[m]=pick(n,c)[m]; L[m]=h; Lo[m]=3
    if path: PATH|=m
def water(m,edge=CURB):
    e=grow8(m)&~m; K[e]=edge; L[e]=G; Lo[e]=3; K[m]=pick(noise(7,31)*.7+noise(2.5,32)*.3,WATER)[m]; L[m]=G-1; Lo[m]=2; occ[m|e]=True; PATH[m|e]=False
def raise_(m,h,c): Lo[m]=3+h[m]; L[m]=G+U(h)[m]; K[m]=c if np.isscalar(c) else c[m]
# ================= ground: paths first
lake=ell(512,450,118,82); isle=ell(512,462,17,12)
for m in(box(495,529,128,372),box(42,985,342,358),box(42,378,523,537),box(646,985,523,537),box(338,985,688,701),box(338,351,350,872),box(655,668,350,872)): pave(m,PAVE)
pave((lake<1.2)&(lake>.98),PAVE)
pave(box(430,594,60,140),PAVE2); pave(box(470,554,140,176),PAVE)
for m,c in((box(48,255,186,342),PAVE2),(box(266,485,186,342),PAVE),(box(539,746,186,342),GREY),(box(757,985,186,342),[CREAM,CREAM,SAND3]),(box(48,337,360,392),GREY),(box(672,985,360,522),[SAND,SAND,SAND,SAND2]),(box(354,650,704,722),BASALT),(box(672,985,540,560),[WHITE,CREAM])): pave(m,c)
lawns=[]
def lawn(x0,x1,y0,y1,flowers=0):
    m=box(x0,x1,y0,y1); e=m&~shrink(m); K[m]=pick(noise(4,7),GRASS)[m]; K[e]=CURB; PATH[m]=False
    if flowers:
        f=shrink(m,2)&((Y.astype(int)//2)%2==0); K[f]=pick(cell(6,flowers),FLOW)[f]; f&=cell(1,flowers+1)<.55; V[f,G]=pick(cell(6,flowers),FLOW)[f]; occ[m]=True
    lawns.append(m)
# ---- alps
mx,my=190,705; d=ell(mx,my,152,158); ang=np.arctan2(Y-my,X-mx); H=np.clip(1.04-d,0,1)**1.25*150*(.8+.42*noise(34,5))+np.clip(1-ell(258,770,72,80),0,1)**1.3*85; H*=.86+.3*noise(9,6); mount=(d<1.02)&(Y>545)&(X>38)&(X<336)&(Y<872); H=np.where(mount,H,0)
HM=H.copy(); Lo=np.where(mount,3+H.astype(int),Lo); L=np.where(mount,G+(H*1.25).astype(int),L); import lib; lib.L=L
rock=pick(noise(5,8),ROCK); grs=pick(noise(7,9),GRASS); K=np.where(mount,np.where(Lo>96+18*noise(8,10),SNOW,np.where((Lo>48+30*noise(12,11)),rock,grs)),K).astype(np.uint8); lib.K=K
# bob run: a spiral down the mountain, dug in
bob=[]; turns=3.15
for t in np.linspace(0,1,2600):
    a=-1.9-t*turns*2*math.pi; r=.27+.60*t**.9; w=1+.03*math.sin(a*5); x,y=mx+152*r*w*math.cos(a),my+150*r*w*math.sin(a); bob.append((x,y,118*(1-t)**1.05+5)) # height in half cells above the ground
bob=np.array(bob); near=np.full((NX,NY),99.); zb=np.zeros((NX,NY))
for x,y,z in bob[::2]:
    i,j=int(x),int(y); s=(slice(i-7,i+8),slice(j-7,j+8)); q=np.hypot(X[s]-x,Y[s]-y); m=q<near[s]; near[s][m]=q[m]; zb[s][m]=z
cut=near<6; Lo[cut]=np.minimum(Lo[cut],np.maximum(3,(zb+np.maximum(0,near-3)*3))[cut].astype(int)); bob[:,2]=bob[:,2]*1.25+G; L[cut]=np.minimum(L[cut],np.maximum(G,(zb*1.25+G-4+np.maximum(0,near-3)*3.75))[cut].astype(int)); occ|=near<6.5
# waterfall and mountain lake
fall=(abs(X-(252+4*np.sin(Y/9)))<4)&(Y<690)&(Y>572)&mount&(near>5); K[fall]=pick(noise(2,12),[FOAM,WATER[1],WATER[0]])[fall]; occ|=grow8(fall)
pond=ell(250,562,30,12)<1; water(pond&(near>5))
# ---- greek hill
gh=ell(900,625,82,56); hill=(gh<1)&(X<984); t=np.floor(np.clip(1-gh,0,1)*6.5)*7; raise_(hill,t.astype(int),pick(noise(6,14),[CREAM,SAND,WHITE])); terr=t
# ---- lava field
lf=box(356,650,724,872); n=cell(3,15)*.5+noise(16,16)*.5; bas=lf&(n>.50); L[bas]=(G+(n-.5)*32.5).astype(int)[bas]; Lo[bas]=(3+(n-.5)*26).astype(int)[bas]; K[lf]=pick(cell(3,17),BASALT)[lf]
lav=lf&(abs(noise(26,18)-.5)<.022)&~bas; K[lav]=LAVA
geys=[(395,755),(560,752),(620,848),(470,815)]
for x,y in geys: m=np.hypot(X-x,Y-y); L[m<9]=G; Lo[m<9]=3; K[m<9]=ICE; K[m<6]=POOL; occ[m<10]=True
# ---- waters
water((lake<.98)&(isle>=1)); K[isle<1]=GRASS[1]; L[isle<1]=G+1; Lo[isle<1]=4
water(box(60,250,262,274)); water(box(790,975,250,264)); water(box(866,880,190,250))     # canals of Holland and Italy
fjx=52+(X-52); fj=(abs(Y-(470+16*np.sin((X-40)/27)))<9)&(X>50)&(X<330); water(fj|(ell(96,440,46,22)<1)|(ell(292,478,34,20)<1),ROCK[1])                   # fjord
water(ell(908,440,66,42)<1,STONE)                                                               # harbour of Iberia
water(ell(735,600,54,44)<1,WHITE)                                                               # basin of the water coaster
water(ell(250,72,150,14)<1,STONE2)                                                              # pond under the hyper coaster
# river and forest edge outside, car park
park=box(446,1010,8,54)|box(596,640,54,118); K[park]=ASPH; occ[park]=True; road=box(0,NX,0,9); K[road]=ASPH; K[road&(abs(Y-4.5)<.6)&(X%12<6)]=LINE; occ[road]=True
for m in lawns: pass
ground=L.copy()
def bridge(x0,x1,y0,y1,axis='y',c=WOOD3,rail=WHITE,rise=4):
    for i in range(x0,x1):
        for j in range(y0,y1):
            u=(j-y0)/(y1-y0-1) if axis=='y' else(i-x0)/(x1-x0-1); z=G+int(round(rise*math.sin(math.pi*u))); V[i,j,z-1:z+1]=c
            if (axis=='y' and i in(x0,x1-1)) or(axis=='x' and j in(y0,y1-1)): V[i,j,z+1:z+4]=rail
            occ[i,j]=True
# fill the ground
for z in range(int(L.max())): V[:,:,z][L>z]=np.where(L-1==z,K,np.where(L-z<5,K,SOIL if z<4 else ROCK[0]))[L>z]
wm=L<G; V[:,:,G-2][wm]=K[wm]
for x0,x1,y0,y1 in((110,122,260,276),(190,202,260,276),(820,830,248,266),(925,935,248,266)): bridge(x0,x1,y0,y1)
bridge(864,882,215,225,'x',CREAM,WHITE); bridge(150,160,455,500); bridge(242,252,455,502); bridge(505,519,367,452,'y',WOOD3,WHITE,7.5)
print('ground')
# ================= tracks
hy=Way(118,102,14).to(136,102,14).to(214,102,172,False); hy.par(292,102,128,116).par(356,102,98,86).to(396,102,60).arc(396,75,-180,52); hy.to(384,48,70); hy.par(318,48,82,66).par(258,48,64,50).par(204,48,48,36).to(120,48,16).to(76,48,14).arc(76,75,-180,14); hy.to(118,102,14); hy.done(6); track(hy,TEAL,WHITE,TEAL,WHITE)
wo=Way(735,722,14).to(752,722,14).to(806,722,84,False); wo.par(850,722,70,56).par(892,722,58,44).par(930,722,48,34).to(948,722,30).arc(948,744,180,40).to(930,766,52); wo.par(886,766,46,32).par(842,766,40,26).par(800,766,34,20).to(722,766,26).arc(722,790,-180,40); wo.to(740,814,54).par(790,814,50,38).par(840,814,44,32).par(890,814,38,26).to(946,814,30).arc(946,837,180,24).to(900,860,30).par(850,860,28,16).par(800,860,24,12).to(706,860,14).arc(706,846,90,14)
wo.to(692,736,14).arc(706,736,90,14).to(735,722,14).done(6); track(wo,RED,WOOD2,WOOD3,WOOD,wood=True)
la=Way(400,742,14).to(480,742,14).to(520,742,150).to(556,742,16).to(576,742,14); la.arc(576,772,180,14).to(572,802,14); la.loop(17,6,-1); la.to(541,808,14).loop(13,6,-1).to(470,814,24); la.arc(470,838,-300,60) if False else la.to(440,814,48).arc(440,830,-180,30).to(560,846,54).to(600,846,20).arc(600,853,180,22).to(420,860,34).to(406,860,16).arc(406,844,90,14)
la.to(390,752,14).arc(402,752,90,14).done(5); track(la,ORANGE,BLACK,ORANGE,BASALT[1],loops=True)
wa=Way(690,566,14).to(698,566,14).to(740,566,88).arc(740,588,180,80).to(736,610,78).to(704,610,3).to(690,610,3).arc(690,625,-180,3).to(735,640,3).to(750,640,3).arc(750,632,-90,3).to(758,600,3).to(758,560,8).arc(750,560,-90,14).to(690,552,14).arc(690,559,-180,14).done(5); track(wa,BLUE,WHITE,SKYB,WHITE,30)
foam=(ell(700,610,14,7)<1)&(L<G)&~V[:,:,G].any(2) if False else (ell(700,610,14,7)<1)&(L<G); V[foam,G-1]=FOAM; r=rng.random((NX,NY)); 
for k in range(5): V[foam&(r<.4-.072*k)&(V[:,:,G+k]==0),G+k]=FOAM
# bob: half pipe on posts
for i,(x,y,z) in enumerate(bob):
    j=min(i,len(bob)-2); tx,ty=bob[j+1][:2]-bob[j][:2]; n=math.hypot(tx,ty); lx,ly=-ty/n,tx/n; z=int(z) # z: the floor of the run, on a plate as wide as the run
    for w in np.arange(-2.5,2.6,.5):
        u,v=int(x+lx*w),int(y+ly*w)
        if not 0<=u<NX: continue
        h=z+(4 if abs(w)>2 else 1 if abs(w)>1.2 else 0); V[u,v,z-1]=V[u,v,z-1] or ICE; V[u,v,z:h+1]=np.where(V[u,v,z:h+1]==0,RED if abs(w)>2 else ICE,V[u,v,z:h+1]); g=L[u,v]
        if g<z-1 and (z-g<5 or i%60<8): V[u,v,g:z-1]=np.where(V[u,v,g:z-1]==0,STONE2,V[u,v,g:z-1])
occ|=near<4; high|=near<7
for k in range(6,2600,320):
    x,y,z=bob[k]; j=k+1; u,v=int(x),int(y); V[u-1:u+2,v-1:v+2,int(z)+1:int(z)+4]=[RED,YEL,BLUE][k%3]; V[u,v,int(z)+4]=SKIN[0]; V[u,v,int(z)+5]=BLACK
# monorail
mo=Way(80,174,24).to(944,174,24,False).arc(944,206,90,24).to(976+0,846,24,False) if False else None
def beam(pts):
    for (x0,y0),(x1,y1) in zip(pts[:-1],pts[1:]):
        n=int(math.hypot(x1-x0,y1-y0)*2)+1
        for t in np.linspace(0,1,n):
            x,y=x0+(x1-x0)*t,y0+(y1-y0)*t; i,j=int(x),int(y); s=V[i-1:i+2,j-1:j+2,28:31]; s[:]=WHITE; high[i-4:i+5,j-4:j+5]=True
R=34; X0,X1,Y0,Y1=26,997,180,884; pts=[(X0+R,Y0),(X1-R,Y0)]
for cx,cy,a0 in((X1-R,Y0+R,-90),(X1-R,Y1-R,0),(X0+R,Y1-R,90),(X0+R,Y0+R,180)): pts+=[(cx+R*math.cos(math.radians(a0+a)),cy+R*math.sin(math.radians(a0+a))) for a in range(0,91,6)]
beam(pts+[pts[0]])
for (x0,y0),(x1,y1) in((pts[0],pts[1]),((X1,Y0+R),(X1,Y1-R)),((X1-R,Y1),(X0+R,Y1)),((X0,Y1-R),(X0,Y0+R))):
    n=int(math.hypot(x1-x0,y1-y0)//30)
    for k in range(n+1):
        i,j=int(x0+(x1-x0)*k/n),int(y0+(y1-y0)*k/n)
        if abs(i-512)<17 and j<200: continue
        V[i-1:i+2,j-1:j+2,L[i,j]:28]=STEEL2; occ[i-2:i+3,j-2:j+3]=True
print('tracks')
# ================= buildings
def gate():
    A=arr(110,18,150)
    for x in(8,34,76,102):
        cyl(A,x,9,7,0,55,CREAM); cyl(A,x,9,7.4,0,5,STONE); cyl(A,x,9,7.6,38,40,GOLD); cyl(A,x,9,8,55,58,WHITE); z=cone(A,x,9,8.4,58,32,BLUE); flag(A,x,9,z,ch([RED,YEL,GREEN]),WHITE,BLUE)
        for a in range(0,360,45): u,v=int(x+6.6*math.cos(math.radians(a))),int(9+6.6*math.sin(math.radians(a))); A[u,v,15:21]=LIT; A[u,v,44:50]=LIT
    for x0,x1 in((14,28),(82,96)): A[x0:x1,4:14,0:33]=PINKW; A[x0:x1,3:15,33:35]=WHITE; A[x0+3:x1-3,4,3:14]=LIT; A[x0+2:x1-2:3,4,19:25]=LIT; roofm=np.zeros((110,18),bool); roofm[x0:x1,4:14]=1; roof(A,roofm,35,ROOF[0])
    for i in range(40,70):
        u=(i+.5-55)/15; h=28+int(15*math.sqrt(max(0,1-u*u))); A[i,5:13,h:60]=CREAM; A[i,4:14,h:h+3]=GOLD; A[i,4:14,60:63]=WHITE
        k=[RED,YEL,BLUE,GREEN,ORANGE][i//3%5]; A[i,4,51:56]=k if i%3 else WHITE
    A[36:74,4:14,63:65]=BLUE; star(A,55,8,65); return A
def star(A,x,y,z,r=7,c=GOLD):
    for i in range(-r,r+1):
        for k in range(0,5*r):
            u,w=i,(k-2.5*r)/2.5; a=math.atan2(w,u)-math.pi/2; q=math.hypot(u,w); t=abs((a+math.pi/5)%(2*math.pi/5)-math.pi/5); lim=r*.45/math.cos(math.pi/5-t)*1.0 if False else r*(1-.62*t/(math.pi/5))
            if q<=lim: A[x+i,y:y+2,z+k]=c
    s=A[x-1:x+2,y:y+2,z:z+5*r//2]; s[s==0]=c
def castle():
    A=arr(142,96,240); M=np.zeros((142,96),bool); 
    def wing(x0,x1,y0,y1,h0,c=WHITE,rc=BLUE,st=2.5):
        h=U(h0)
        m=np.zeros_like(M); m[x0:x1,y0:y1]=1; fill(A,m,0,h,CORE); fill(A,m&~shrink(m),0,h,c); fill(A,m&~shrink(m),0,5,STONE)
        for z in range(8,h0-6,10): windows(A,m,U(z),4,6,.6)
        fill(A,grow8(m),h,h+1,GOLD); return roof(A,m,h+1,rc,st,1)
    def tower(x,y,r,h0,rc=BLUE,ch_=1.0):
        h=U(h0)
        cyl(A,x,y,r,0,h,WHITE); cyl(A,x,y,r+.4,0,6,STONE); cyl(A,x,y,r+1,U(h0-8),U(h0-6),CREAM); cyl(A,x,y,r+1,U(h0-6),h,WHITE); cyl(A,x,y,r+1.4,h,h+1,GOLD); z=cone(A,x,y,r+1.8,h+1,int(r*6.5*ch_),rc); A[int(x),int(y),z:z+4]=GOLD; flag(A,int(x),int(y),z+3,ch([RED,YEL,MAG]))
        for zz in list(range(12,h0-12,14))+[h0-5]:
            for a in range(0,360,60): u,v=int(x+(r-.4)*math.cos(math.radians(a-90))),int(y+(r-.4)*math.sin(math.radians(a-90))); A[u,v,S(zz,zz+4)]=np.where(A[u,v,S(zz,zz+4)]>0,LIT,0)
    wing(16,126,50,84,34); wing(48,94,40,78,62); wing(26,42,24,60,28); wing(100,116,24,60,28)
    m=np.zeros_like(M); m[20:122,14:20]=1; m[20:26,14:56]=1; m[116:122,14:56]=1; fill(A,m,0,23,WHITE); fill(A,m,0,4,STONE); i,j=np.indices(M.shape); fill(A,m&~shrink(m)&((i+j)//2%2==0),23,25,WHITE)
    A[62:80,8:22,0:43]=WHITE; A[61:81,7:23,43:45]=GOLD; mm=np.zeros_like(M); mm[62:80,8:22]=1; roof(A,mm,45,BLUE,2.5,1)
    for i in range(66,76): h=15+int(10*math.sqrt(max(0,1-((i+.5-71)/5)**2))); A[i,8:22,0:h]=0; A[i,20,0:h]=LIT if i%3 else TIMB
    A[69:73,8,30:38]=LIT
    for x,y,r,h in((20,17,6,38),(121,17,6,38),(58,12,4.5,46),(84,12,4.5,46),(18,82,7,62),(124,82,7,62),(46,42,6,84),(96,42,6,84),(46,78,6,92),(96,78,6,92)): tower(x,y,r,h)
    tower(71,62,10,118,BLUE,.95); return A
def lattice(): # iron tower
    A=arr(47,47,240); c=23.5
    def half(z): return 3+18.5*(1-z/187.5)**2.1 if z<187.5 else 2.6
    for z in range(0,188):
        h=half(z); t=2.2 if z<75 else 1.6
        for sx in(-1,1):
            for sy in(-1,1): x,y=c+sx*h,c+sy*h; A[int(x-t):int(x+t),int(y-t):int(y+t),z]=IRON
        if z>52:
            k=z%25; at=lambda k:-h+2*h*min(k,25)/25 # the crossed struts: every layer reaches over the next one
            for s in(-1,1):
                for q in(1,-1):
                    a,b=sorted((int(c+q*at(k)),int(c+q*at(k+2.5))))
                    for w in{int(c+s*h),int(c+s*half(z+1))}: A[a:b+1,w,z]=IRON; A[w,a:b+1,z]=IRON
    for z,e in((48,2),(105,1.5),(175,1.5)):
        h=half(z)+e; A[int(c-h):int(c+h)+1,int(c-h):int(c+h)+1,z:z+4]=IRON; A[int(c-h):int(c+h)+1,int(c-h):int(c+h)+1,z+4]=GOLD; r=slice(int(c-h)+1,int(c+h)); A[r,r,z+4]=IRON
        for s in range(int(c-h),int(c+h)+1,3):
            for a,b in((s,int(c-h)),(s,int(c+h)),(int(c-h),s),(int(c+h),s)): A[a,b,z+2]=LIT
    for s in np.linspace(-1,1,90): # arches
        z=int(7.5+37.5*math.sqrt(max(0,1-s*s))); h=half(z); w=s*17
        for e in(-1,1):
            for b in{int(c+e*h*.96),int(c+e*half(z+3)*.96)}: A[int(c+w),b,z:z+4]=IRON; A[b,int(c+w),z:z+4]=IRON
    A[21:26,21:26,179:193]=IRON; A[22:25,22:25,193:208]=IRON; A[23,23,208:220]=IRON; A[23,23,220:223]=C(4,1,'blink',light='#ff4040'); A[22:25,22:25,185:188]=LAMP; return A
def windmill(c):
    A=arr(47,31,120); x0,y0=23.5,17
    for z in range(0,50): r=9.5-3.6*z/50; cyl(A,x0,y0,r,z,z+1,BRICK if z<18 else c)
    cyl(A,x0,y0,11.3,17,19,WOOD); cyl(A,x0,y0,11.3,19,21,WHITE,10.4)
    dome(A,x0,y0,6.6,50,SLATE,1.875); A[22:25,5:18,54:58]=WOOD2
    for a in(5,20,27): A[23,int(y0-9.5+3.6*a/40),S(a,a+4)]=LIT
    A[22:25,7:9,0:9]=TIMB
    for s in range(4):
        t=math.pi/4+s*math.pi/2
        for r in np.arange(0,20,.3):
            x,z=x0+r*math.cos(t),55+2.5*r*math.sin(t); A[int(x),5,int(z):int(z)+4]=WOOD2
            if r>4:
                for w in np.arange(0,4.4,.4): xx,zz=x-w*math.sin(t),z+2.5*w*math.cos(t); A[int(xx),6,int(zz):int(zz)+4]=WHITE if int(r)%3 and int(w)%4!=3 else WOOD2
        A[int(x0),5:7,55]=WOOD2
    return A
def clock():
    A=arr(27,27,222); A[3:24,3:24,0:120]=OCH
    for x in(3,8,13,18,23): 
        for y in(3,8,13,18,23):
            if x in(3,23) or y in(3,23): A[x,y,0:120]=CREAM
    for z in range(8,92,12):
        for k in(5,6,10,11,15,16,20,21):
            for a,b in((k,3),(k,23),(3,k),(23,k)): A[a,b,S(z,z+7)]=LIT if (z+k)%3 else GLASS
    A[2:25,2:25,120:123]=CREAM; A[3:24,3:24,123:153]=OCH; i,k=np.ogrid[:27,:222]; q=np.hypot(i-13,(k-138)/2.5); face=C(15,.8,light='#fffbe8')
    for f in(2,24):
        A[:,f][q<8.4]=GOLD; A[:,f][q<7.4]=face
        A[13,f,138:152]=BLACK; A[13:18,f,137:140]=BLACK
        A[f,:][q<8.4]=GOLD; A[f,:][q<7.4]=face; A[f,13,138:152]=BLACK; A[f,13:18,137:140]=BLACK
    A[2:25,2:25,153:155]=GOLD; m=np.zeros((27,27),bool); m[3:24,3:24]=1; t=roof(A,m,155,SLATE,3.75,0,6); A[9:18,9:18,t:t+10]=CREAM; A[10:17:2,9:18:8,t+1:t+8]=LIT; m[:]=0; m[9:18,9:18]=1; t=roof(A,m,t+10,SLATE,5,1); A[13,13,t:t+4]=GOLD; return A
def campanile():
    A=arr(17,17,190); A[1:16,1:16,0:115]=BRICK
    for k in(1,5,10,15): A[k,1,0:115]=BRICK2; A[k,15,0:115]=BRICK2; A[1,k,0:115]=BRICK2; A[15,k,0:115]=BRICK2
    A[0:17,0:17,115:118]=WHITE; A[1:16,1:16,118:138]=0; A[4:13,4:13,118:138]=C(180)
    for a in(1,5,10,14):
        for b in(1,5,10,14):
            if a in(1,14) or b in(1,14): A[a:a+2,b:b+2,118:138]=WHITE
    A[0:17,0:17,138:141]=WHITE; A[2:15,2:15,141:148]=BRICK; m=np.zeros((17,17),bool); m[2:15,2:15]=1; t=roof(A,m,148,GREEN,3.75,0); A[8,8,t:t+5]=GOLD; return A
def palazzo(w,d,c,st=3):
    A=house(w,d,st,c,ROOF[0],'hip',shop=False,sh=11)
    for i in range(2,2+w):
        u=(i-2)%5
        if u in(1,2,3): A[i,2,0:9 if u==2 else 8]=0; A[i,3,0:9]=LIT if (i//5)%2 else GLASS
        else: A[i,2,0:10]=WHITE
    return A
def arena():
    n,m=101,81; A=arr(n,m,64); x,y=grid(n,m); q=np.hypot(x/50,y/40)
    for k in range(9): r=1-.035*k; fill(A,(q<r)&(q>=.62),0,int(32.5-k*3),CREAM if k else TERRA)
    fill(A,(q<.62)&(q>.585),0,8,RED); fill(A,q<=.585,0,1,SAND); a=np.arctan2(y/40,x/50); f=(a*24/math.pi).astype(int)
    e=(q<1)&(q>.965); fill(A,e,32,40,TERRA); w=e&((a*48/math.pi+100).astype(int)%2==0); fill(A,w,5,13,LIT); fill(A,w,19,25,GLASS); fill(A,(q<1)&(q>.93),40,41,ROOF[0]); fill(A,(q<.95)&(q>.93),25,40,WHITE)
    s=(q<.93)&(q>.64)&(rng.random((n,m))<.30)
    for i,j in zip(*np.nonzero(s)):
        z=int(np.nonzero(A[i,j,:35])[0].max())+1; A[i,j,z:z+2]=ch(SHIRT); A[i,j,z+2]=ch(SKIN); A[i,j,z+3]=ch(HAIR)
    A[45:56,0:18,0:18]=0; A[45:56,0:18,0]=SAND; A[43:58,1:9,18:43]=TERRA; A[42:59,0:10,43:45]=WHITE; A[48:53,1,23:35]=LIT
    for k in range(8):
        t=2*math.pi*k/8; i,j=int(n/2+49*math.cos(t)),int(m/2+39*math.sin(t)); b=int(np.nonzero(A[i,j])[0].max())+1; flag(A,i,j,b,RED,YEL,RED,h=52-b,left=i>n//2)
    for i,j,c in((44,38,WHITE),(56,44,BLACK)): A[i:i+6,j:j+2,4:8]=c; A[i,j:j+2,1:4]=c; A[i+5,j:j+2,1:4]=c; A[i+5:i+7,j:j+2,8:11]=c; A[i+2,j:j+2,8:11]=RED; A[i+2,j,11]=SKIN[0]
    return A
def lighthouse():
    A=arr(23,23,150); c=11.5; cyl(A,c,c,10,0,6,STONE2)
    for z in range(6,98): cyl(A,c,c,7-3*z/97.5,z,z+1,RED if int((z+.5)/12.5)%2 else WHITE)
    cyl(A,c,c,6,98,100,BLACK); cyl(A,c,c,2.6,100,110,LAMP); cyl(A,c,c,4.2,110,111,BLACK); cone(A,c,c,4.2,111,10,RED)
    for a in range(0,360,60): A[int(c+3.6*math.cos(math.radians(a))),int(c+3.6*math.sin(math.radians(a))),100:110]=BLACK
    A[10:13,1:6,0:11]=TIMB; return A
def galleon():
    A=arr(23,75,150); c=11
    for y in range(75):
        w=min(8,2+y*.55,3+(75-y)*.9); lift=int(1.25*(max(0,(14-y)*.5)+max(0,(y-58)*.45))); w=int(w); top=11+lift+(10 if y>54 else 5 if y<14 else 0); A[c-w+1:c+w,y,0:4+lift//2]=WOOD2; A[c-w:c+w+1,y,3+lift//2:top]=WOOD; A[c-w:c+w+1,y,8+lift]=GOLD; A[c-w+1:c+w,y,5:top]=WOOD2; A[c-w+1:c+w,y,top-2]=WOOD3; A[c-w+1:c+w,y,top-1]=0
        if 14<=y<=54 and y%5==0: A[c-w,y,5]=BLACK; A[c+w,y,5]=BLACK
    A[8:15:2,74,15:20]=LIT; SAIL=C(15),C(78)
    for y0,h0 in((16,62),(35,78),(56,56)):
        h=U(h0); A[c-1:c+1,y0:y0+2,6:h+15]=WOOD2; A[c-3:c+3,y0-2:y0+4,U(h0-8):U(h0-6)]=WOOD
        for z,w,hh in((20,10,25),(50,8,20)):
            if z+hh>h: continue
            A[c-w:c+w,y0-1,z+hh]=WOOD2
            for k in range(hh): b=int(2.2*math.sin(math.pi*k/hh)); A[c-w:c+w,y0-1-b:y0-b+1 if b else y0,z+k]=SAIL[1-(k//6)%2]
        for k in range(10): A[c,y0+1:y0+2+k%5+3,h+5+k]=RED if k<5 else YEL
    return A
def stave():
    A=arr(41,49,165); M=np.zeros((41,49),bool); z=0
    for k,(e,h) in enumerate(((3,15),(8,18),(12,18),(15,12))):
        m=M.copy(); m[e:41-e,e:49-e]=1; fill(A,m,z,z+h,TIMB); i,j=np.indices(m.shape); fill(A,m&~shrink(m)&((i+j)%2==0),z,z+h,WOOD2)
        if k<3: windows(A,m,z+h-9,4,4,.8)
        t=roof(A,m,z+h,[SLATE,BLACK][k%2],2.5,2,7 if k<3 else 99); z=t-3 if k<3 else t
    A[20,24,z:z+8]=GOLD; A[17:24,2:4,0:11]=WOOD; A[19:22,2,0:9]=LIT; return A
def temple(w=37,d=57):
    A=arr(w+6,d+10,75)
    for k in range(4): A[k:w+6-k,k:d+6-k,S(k,k+1)]=WHITE if k%2 else CREAM
    A[10:w-4,14:d-8,5:33]=CREAM; A[w//2:w//2+6,14,5:21]=LIT
    for i in range(4,w+1,5):
        for j in range(4,d+2,5):
            if i<8 or i>w-4 or j<8 or j>d-3: A[i:i+2,j:j+2,5:33]=WHITE
    A[3:w+3,3:d+3,33:36]=WHITE; A[3:w+3,3:d+3:3,35]=BLUE; m=np.zeros(A.shape[:2],bool); m[3:w+3,3:d+3]=1; roof(A,m,36,ROOF[0],1.25,0,gable='y',wall=WHITE); return A
def cube(w,d,h,domed=0,wall=WHITE):
    A=arr(w+2,d+2,h+38); A[1:w+1,1:d+1,0:h]=wall; m=np.zeros((w+2,d+2),bool); m[1:w+1,1:d+1]=1; fill(A,m&~shrink(m),h,h+1,wall); c=w//2+1; A[c,1,0:6]=BLUE; A[c-1,1,0:6]=BLUE
    for i in range(3,w-1,4):
        if abs(i-c)>1: A[i,1,h-7:h-3]=ch([BLUE,LIT])
    for j in range(3,d,4): A[1,j,h-7:h-3]=BLUE; A[w,j,h-7:h-3]=LIT
    if domed: r=min(w,d)/2-1; cyl(A,w/2+1,d/2+1,r,h,h+5,WHITE); z=dome(A,w/2+1,d/2+1,r+.3,h+5,BLUE,2.25); A[w//2+1,d//2+1,z-1:z+5]=WHITE
    return A
def hotel(w,d,st,c,rc,towers=True):
    m=4; A=arr(w+8,d+8,225); M=np.zeros((w+8,d+8),bool); M[m:m+w,m:m+d]=1; M[m+16:m+w-16,m+16:m+d]=0; h=st*10; fill(A,M,0,h,CORE); e=M&~shrink(M); fill(A,e,0,h,c)
    for s in range(st): windows(A,M,s*10+4,3,4,.5); fill(A,e,s*10,s*10+1,WHITE)
    fill(A,grow8(M),h,h+1,WHITE); roof(A,M,h+1,rc,2.5)
    if towers:
        for x in(m+4,m+w-5):
            for y in(m+4,m+d-5): cyl(A,x,y,7,0,h+18,c); cyl(A,x,y,7.6,h+18,h+20,WHITE); z=cone(A,x,y,8,h+20,30,rc); flag(A,x,y,z,RED,WHITE) if x+6<w+8 else None; [A.__setitem__((int(x+6.6*math.cos(a)),int(y+6.6*math.sin(a)),S(z0,z0+4)),LIT) for a in np.arange(0,6.28,.785) for z0 in range(6,st*8+12,10)]
    return A
def stall(c):
    A=arr(9,7,20); A[1:8,1:6,0:5]=WOOD; A[1:8,2:5,4]=ch(FLOW); A[2:7,3,5]=ch(SHIRT); A[4,4,0:7]=ch(SHIRT); A[4,4,7]=ch(SKIN)
    for x in(1,7):
        for y in(1,5): A[x,y,0:11]=WHITE
    A[:,:,11]=WHITE
    for x in range(9): A[x,1:6,12]=c if x%2 else WHITE; A[x,2:5,13]=c if x%2 else WHITE
    return A
def parasol(c):
    A=arr(7,7,15); A[3,3,0:9]=WHITE; A[1:6,1:6,8:10]=c; A[0:7,2:5,8:10]=c; A[2:5,0:7,8:10]=c; A[2:5,2:5,10]=WHITE; A[3,3,11]=c; A[2:5,3,3]=WOOD3; A[1,3,0:2]=WOOD; A[5,3,0:2]=WOOD; A[1,3,2:4]=ch(SHIRT); A[1,3,4]=ch(SKIN); A[5,3,2:4]=ch(SHIRT); A[5,3,4]=ch(SKIN); return A
def carp(c,bus=False):
    l=20 if bus else 9; h=13 if bus else 5; A=arr(5,l,18); A[0:5,:,1:h]=c; A[0:5,1:l-1 if bus else l-2,3 if not bus else 6:h]=GLASS
    if not bus: A[0:5,0:2,3:5]=0; A[1:4,2:7,5]=c
    else: A[:,:,h-1]=c; A[:,::4,6:h]=c
    for y in(1,l-3): A[0,y:y+2,0:2]=BLACK; A[4,y:y+2,0:2]=BLACK
    A[1:4,1:l-1,0]=BLACK; A[0,0,2]=LAMP; A[4,0,2]=LAMP; A[0,l-1,2]=RED; A[4,l-1,2]=RED; return A
def dbus():
    A=arr(7,19,23); A[:,:,1:18]=RED; A[0,1:18,5:9]=GLASS; A[6,1:18,5:9]=GLASS; A[0,1:18,11:15]=GLASS2; A[6,1:18,11:15]=GLASS2; A[1:6,0,4:9]=GLASS; A[1:6,0,11:15]=GLASS2; A[1:6,1:18,0]=BLACK; A[:,:,18]=WHITE
    A[1,0,3]=LAMP; A[5,0,3]=LAMP; return A
def fountain(r=9,h=20):
    n=2*r+3; A=arr(n,n,h+10); c=n/2; cyl(A,c,c,r,0,4,WHITE,r-1.3); cyl(A,c,c,r-1.3,0,3,POOL); cyl(A,c,c,2,0,9,STONE); cyl(A,c,c,r*.45,9,11,WHITE); cyl(A,c,c,r*.4,11,12,POOL); cyl(A,c,c,1,11,h,FOAM); cyl(A,c,c,1.8,h-4,h,FOAM); return A
def telbox():
    A=arr(3,3,12); A[:,:,0:11]=RED; A[1,0,3:9]=LIT; A[0,1,3:9]=LIT; A[2,1,3:9]=LIT; A[1,1,11]=RED; return A
def snowhut(c): return house(int(rng.integers(13,18)),14,2,c,TIMB,'gable',first=WHITE,trim=WOOD2,shop=False)
# ---- set them out
P['gate']=(512,158); put(gate(),512,158,name='gate')
for x0,x1 in((40,455),(569,984)):
    V[x0:x1,156:159,G:G+11]=CREAM; V[x0:x1,155:160,G+11]=ROOF[0]; V[x0:x1:14,155:160,G:G+16]=WHITE; occ[x0:x1,154:161]=True
FA=[WHITE,CREAM,YEL,PINKW,MINT,OCH]
for y in range(200,338,20): # the avenue
    for s,x in((1,484),(3,541)): put(house(int(rng.integers(15,19)),17,int(rng.integers(3,5)),ch(FA),ch(ROOF),'fach',first=ch([STONE,CREAM])),x-2 if s==1 else x+2,y,s,must=False,name='fach')
A=castle(); P['castle']=(512,628); put(A,512,630,0,name='castle')
put(lattice(),375,262,name='tower'); P['iron']=(375,262)
P['rad']=(394,608); occ[347:441,592:624]=True
# France
for x in list(range(276,345,23))+list(range(408,460,23)): put(house(21,16,4,ch([CREAM,WHITE,STONE]),SLATE,'mansard'),x+3,330,0,must=False,name='mansard')
for y in range(202,320,24): put(house(21,16,int(rng.integers(3,5)),ch([CREAM,WHITE,PINKW]),SLATE2,'mansard'),276,y+4,1,must=False,name='mansard')
P['karussell']=(330,225); occ[307:353,202:248]=True; K_=0
P['iron2']=0
put(fountain(9),430,215); 
# England
put(clock(),700,300,name='clock'); P['clock']=(700,300)
for k,x in enumerate(range(562,684,20)): put(house(16,17,3,[BRICK,BRICK2,WHITE,BRICK,SKYB,BRICK2,YEL][k%7],SLATE,'gable',first=[WHITE,DBLUE,GREEN,DRED][k%4]),x+4,329,0,must=False,mark=0,name='row')
for k,y in enumerate(range(196,325,20)): put(house(16,17,3,[BRICK2,BRICK,CREAM][k%3],SLATE2,'flat' if k%2 else 'gable',first=[DGREEN,DBLUE,DRED][k%3]),734,y+4,3,must=False,mark=0,name='row')
for x,y,r in((600,290,1),(650,270,3),(690,215,0)): put(dbus(),x,y,r)
for x in range(580,720,28): put(telbox(),x,312)
P['tassen']=(612,232); occ[588:637,208:257]=True
# Holland
for k,x in enumerate(range(64,250,15)): put(house(13,18,int(rng.integers(3,5)),[BRICK,GREEN,CREAM,BRICK2,SKYB,OCH,WHITE][k%7],ROOF[k%3],'step'),x,328,0,must=False,name='canal house')
for x,y,c in((78,240,DGREEN),(150,236,WOOD2),(224,240,SLATE)): put(windmill(c),x,y,name='mill')
P['mill']=(150,236)
for k,x in enumerate(range(60,248,6)): 
    m=box(x,x+5,196,216)&~occ&~high; c=FLOW[k%6]; V[m,G]=GREEN; q=m&(cell(1,40+k)<.8); V[q,G+1]=c; occ|=m; PATH&=~m
for k,y in enumerate((282,296)): lawn(62,104,y,y+10,50+k); lawn(128,184,y,y+10,60+k); lawn(208,248,y,y+10,64+k)
# Italy
put(campanile(),800,300,name='campanile'); P['italy']=(860,257)
for x,w,c in((840,40,TERRA),(890,44,CREAM),(942,40,PINKW)): put(palazzo(w,20,c),x,324,0,must=False,name='palazzo')
for x,w,c in((782,34,YEL),(826,36,PINKW),(908,36,TERRA),(952,36,CREAM)): put(palazzo(w,20,c,3),x,236,0,must=False,name='palazzo s'); 
for x,w,c in((780,34,CREAM),(824,34,TERRA),(906,34,YEL),(950,38,OCH)): put(palazzo(w,18,c,2),x,203,2,must=False,name='palazzo f')
put(fountain(11,25),842,288)
# Scandinavia
for k,x in enumerate(range(60,332,19)): put(house(15,18,int(rng.integers(2,4)),[RED,YEL,BLUE,WHITE,GREEN,ORANGE,DRED,SKYB][k%8],SLATE,'gable',trim=WHITE),x,380,0,must=False,mark=0,name='nordic')
put(stave(),210,428,name='stave'); P['nord']=(180,440)
for x,y,c in((130,508,RED),(172,512,YEL),(212,508,DRED),(80,506,BLUE),(268,428,RED),(300,436,WHITE)): put(house(15,14,2,c,SLATE,'gable',shop=False),x,y,0,must=False,name='cabin')
for t in(70,112,190,230,300): # rafts
    x=t; y=470+16*math.sin((x-40)/27); A=arr(9,9,10); cyl(A,4.5,4.5,4.4,0,4,ORANGE); cyl(A,4.5,4.5,3,1,4,BLACK); 
    for a in range(0,360,72): u,v=int(4.5+2.4*math.cos(math.radians(a))),int(4.5+2.4*math.sin(math.radians(a))); A[u,v,4:6]=ch(SHIRT); A[u,v,6]=ch(SKIN); A[u,v,7]=ch(HAIR)
    if V[int(x)-4:int(x)+5,int(y)-4:int(y)+5,G:G+11].any()==False: put(A,x,y,0,z=G-1,mark=0)
# Iberia
put(arena(),730,465,name='arena'); P['arena']=(730,465)
put(galleon(),905,440,3,z=G-1,name='ship'); P['ship']=(905,440); put(lighthouse(),968,492,name='light'); P['light']=(968,492)
for k,x in enumerate(range(690,975,24)): put(house(20,14,2,[WHITE,YEL,WHITE,TERRA][k%4],ROOF[k%3],'hip',trim=[BLUE,OCH][k%2]),x,372,2,must=False,name='hacienda')
P['kette']=(822,490); occ[796:848,464:516]=True
# Alps
for x,y in((62,548),(100,552),(140,546),(180,550),(320,556),(318,600),(322,650),(318,700),(60,850),(100,856),(300,852)): put(snowhut(ch([WOOD,WOOD2,WOOD3])),x,y,0,must=False,name='chalet')
i,j=np.unravel_index(np.argmax(Lo*(near>8)*(X<300)),L.shape); V[i,j,L[i,j]:L[i,j]+18]=TIMB; V[i-3:i+4,j,L[i,j]+11:L[i,j]+14]=TIMB; P['peak']=(int(i),int(j),int(L[i,j]))
# Greece
put(temple(),900,628,0,name='temple'); P['temple']=(900,628)
for x,y in [(x,y) for y in range(566,692,13) for x in range(822,982,14)]:
    if not hill[x,y] and x>830: continue
    w,d_=int(rng.integers(9,13)),int(rng.integers(8,12)); z=int(L[x,y]); s=(slice(x-w//2-1,x+w//2+2),slice(y-d_//2-1,y+d_//2+2))
    if s[0].stop<985 and np.ptp(Lo[s])<=9: put(cube(w,d_,U(int(rng.integers(8,17))),rng.random()<.3),x+int(rng.integers(-1,2)),y,ch([0,0,1,3]),must=False,name='cube')
# Iceland
for x,y in geys: 
    A=arr(19,19,88)
    for z in range(0,65): cyl(A,9.5,9.5,2.6-1.4*z/65+(.9 if z<5 else 0),z,z+1,STEAM)
    for k,r in enumerate((3,4.5,5.4,5,3.6,2.2)): cyl(A,9.5,9.5,r,U(46+k*2),U(48+k*2),STEAM)
    if not V[int(x)-6:int(x)+7,int(y)-6:int(y)+7,G:88].any(): put(A,x,y)
for x in(372,400,428,560,588,616,640): put(house(16,12,2,ch([RED,WHITE,TEAL,YEL]),ch([RED,GREEN,SLATE]),'gable'),x,713,2,must=False,name='island')
# stations of the rides
def station(w,d,c,rc):
    A=arr(w,d,56); x,y=grid(w,d); M=np.ones((w,d),bool); e=M&~shrink(M)
    A[:,:4,0:14]=STONE; A[:,-4:,0:14]=STONE # as high as the track beside it
    for i in range(1,w,8): A[i:i+2,1:3,14:40]=c; A[i:i+2,-3:-1,14:40]=c
    fill(A,M,40,43,WHITE); A[:,0,38:40]=BULB; roof(A,M,43,rc,1.25,0)
    for i in range(3,w-2,4):
        for j in(3,d-4): A[i,j,14:16]=ch(SHIRT); A[i,j,16]=ch(SKIN); A[i,j,17]=ch(HAIR)
    return A
put(station(44,19,TEAL,TEAL),112,102,name='st1'); put(station(40,19,RED,ROOF[0]),728,722,name='st2'); put(station(44,19,ORANGE,BASALT[2]),410,742,name='st3'); put(station(30,17,BLUE,BLUE),686,566,name='st4')
P['rides']=0
# castle garden, maze
for k,(x0,x1) in enumerate(((440,498),(526,584))): lawn(x0,x1,552,566,70+k); lawn(x0,x1,568,580,72+k)
mz=box(600,648,560,684); cellm=((X.astype(int)-600)//3,(Y.astype(int)-560)//3); PATH[mz]=False; K[mz]=SAND; V[mz,G-1]=SAND; hed=np.zeros((17,42),bool); hed[::2,::2]=True; hed[[0,-1]]=True; hed[:,[0,-1]]=True
for a in range(2,15,2):
    for b in range(2,40,2): d_=ch([(1,0),(-1,0),(0,1),(0,-1)]); hed[a+d_[0],b+d_[1]]=True
hed[8,0]=False; hed[8,-1]=False
q=mz&hed[np.clip(cellm[0],0,16),np.clip(cellm[1],0,41)]&~occ; V[q,G:G+8]=DGREEN; occ|=mz
# lake: fountains, pavilion, swans
A=arr(17,17,50); cyl(A,8.5,8.5,7.5,0,3,WHITE); [A.__setitem__((int(8.5+6.3*math.cos(a)),int(8.5+6.3*math.sin(a)),slice(3,20)),WHITE) for a in np.arange(0,6.28,.785)]; cyl(A,8.5,8.5,8,20,23,GOLD); dome(A,8.5,8.5,7.6,23,MINT,2); put(A,512,462)
for a in range(0,360,30):
    x,y=int(512+72*math.cos(math.radians(a))),int(450+50*math.sin(math.radians(a)))
    if abs(x-512)<14: continue
    for k,(r,z0,z1) in enumerate(((2,G-1,G+4),(1,G+4,G+25),(2,G+25,G+30))): V[x-r+1:x+r,y-r+1:y+r,z0:z1]=FOAM if k%2==0 else JET
for x,y in((440,430),(452,424),(590,480),(575,492),(430,470)): V[x:x+2,y:y+4,G-1:G+2]=WHITE; V[x,y,G+2:G+7]=WHITE; V[x,y-1:y+1,G+5]=ORANGE
# hotels and pool
put(hotel(120,62,5,PINKW,ROOF[0]),716,94,2,name='hotel'); put(hotel(130,62,5,CREAM,BLUE),900,94,2,name='hotel2'); P['hotel']=(716,94)
for x in(716,900): m=ell(x,86,26,14)<1; w=m&~occ; V[w,G-1]=POOL; e=grow8(m)&~m&~occ; V[e,G-1]=CREAM; occ|=m|e; [put(parasol(ch([RED,BLUE,YEL,ORANGE])),x+dx,106,must=False) for dx in(-20,-10,10,20)]
# car park
for y in(16,32,46):
    for x in range(452,1006,8):
        V[x,y-5:y+6,G-1]=LINE
        if rng.random()<.82 and not V[x+1:x+7,y-5:y+5,G:].any(): put(carp(ch([RED,WHITE,BLACK,BLUE,STEEL2,YEL,GREEN,SLATE,TEAL])),x+4,y,ch([0,2]),mark=0)
for x,c in((603,WHITE),(613,YEL),(623,SKYB),(633,RED)): put(carp(c,True),x,86,0,mark=0)
for x in range(20,440,60): put(carp(ch([RED,WHITE,BLUE,YEL])),x,6,1,mark=0,must=False)
print('buildings, skipped',len(SKIPPED),{n:sum(s[0]==n for s in SKIPPED) for n in{s[0] for s in SKIPPED}})
# ================= small things
PATH&=~occ
for y in range(186,366,14):
    for x in(499,524):
        if isfree(x,y): lamp(x,y,G)
for y in range(193,366,14):
    for x in(501,523):
        if isfree(x,y,1): V[x-1:x+2,y-1:y+2,G:G+3]=STONE; V[x-1:x+2,y-1:y+2,G+3]=ch(FLOW); occ[x-1:x+2,y-1:y+2]=True
for a in range(0,360,5):
    r=1.0+.02+.17*(a%10==0); x,y=int(512+118*r*math.cos(math.radians(a))),int(450+82*r*math.sin(math.radians(a)))
    if isfree(x,y) and not 500<x<524:
        if a%10==0: tree(x,y,G,BLOS if a%20 else None)
        else: lamp(x,y,G,WHITE)
for y in(345,356,525,535,690,699):
    for x in range(50,985,16):
        if PATH[x,y] and isfree(x,y): (lamp if (x//16)%2 else tree)(x,y,G)
for x in(340,349,657,666):
    for y in range(365,870,16):
        if PATH[x,y] and isfree(x,y): (lamp if (y//16)%2 else tree)(x,y,G)
# stalls, parasols, flags, bunting
n=0
for _ in range(9000):
    x,y=int(rng.integers(48,980)),int(rng.integers(64,870))
    if PATH[x-5:x+6,y-5:y+6].all() and isfree(x,y,7) and not(494<x<530 and y<370):
        if n<150: put(stall(ch([RED,BLUE,GREEN,ORANGE,MAG,TEAL])) if n%3==0 else parasol(ch([RED,BLUE,YEL,GREEN,ORANGE,MAG])),inside(x,4),inside(y,4),ch([0,1,2,3]),mark=2); n+=1
print('stalls',n)
for k,x in enumerate(range(440,590,10)):
    if isfree(x,66,1): A=arr(8,3,50); flag(A,1,1,0,*[(BLACK,RED,GOLD),(BLUE,WHITE,RED),(GREEN,WHITE,RED),(RED,WHITE,BLUE),(YEL,BLUE,YEL),(RED,YEL,RED),(SKYB,WHITE,SKYB)][k%7],h=35); put(A,x,66,must=False)
for k,(x,y) in enumerate(((460,100),(564,100))): put(fountain(10,23),x,y)
# trees: forest outside, groups inside, palms in the south, firs in the north
free=~occ&~PATH&~high; dens=noise(28,20); cnt=0
for z in range(G-1,NZ): SHADE|=(V[:,:,z]>0)&(z>=L)
def zone(x,y):
    if x<340 and y>360: return 'fir'
    if x>670 and 360<y<700: return 'palm'
    if x>750 and y<345: return 'cyp'
    return 'tree'
for x,y in sorted(zip(rng.integers(4,1020,60000),rng.integers(12,892,60000)),key=lambda p:-p[1]):
    x,y=int(x),int(y); outer=x<38 or x>1003 or y>886 or(y<150 and x<440) or(110<y<154); 
    if x>1018 or y>890 or x<5 or not free[x,y] or SHADE[x,y] or not isfree(x,y,2,True): continue
    if Lo[x,y]>112 or lf[x,y] and rng.random()<.96: continue
    if mount[x,y] and(Lo[x,y]>78 or np.ptp(Lo[x-1:x+2,y-1:y+2])>12) : continue
    if rng.random()>(1 if outer else .25+dens[x,y]*.7): continue
    z=int(L[x,y]); t=zone(x,y); 
    if hill[x,y]: cypress(x,y,z) if rng.random()<.35 else None; continue
    if K[x,y] in(SNOW,): continue
    {'fir':fir,'palm':palm if rng.random()<.6 else cypress,'cyp':cypress if rng.random()<.6 else tree,'tree':tree if rng.random()<.8 else fir}[t](x,y,z); cnt+=1
print('trees',cnt)
# flowers in the grass
gm=np.isin(K,GRASS)&~occ&~PATH&~V[np.arange(NX)[:,None],np.arange(NY)[None],np.minimum(L,NZ-1)].astype(bool); q=gm&(noise(11,21)>.62)&(rng.random((NX,NY))<.3); xs,ys=np.nonzero(q); V[xs,ys,L[xs,ys]]=pick(cell(9,22),FLOW)[xs,ys]
# visitors
walk=PATH&~occ; xs,ys=np.nonzero(walk); w=.35+1.3*noise(18,23)[xs,ys]+1.0*((lake[xs,ys]<1.25)|(abs(xs-512)<17)); idx=rng.choice(len(xs),12000,replace=False,p=w/w.sum()); n=0
for x,y in zip(xs[idx],ys[idx]):
    if not V[x,y,L[x,y]:L[x,y]+7].any(): person(int(x),int(y),int(L[x,y])); n+=1
for _ in range(500): # balloons in the hands of children
    k=rng.integers(len(xs)); x,y=int(xs[k]),int(ys[k])
    if x>5 and V[x,y,G+5]and not V[x,y,G+6:G+20].any() and not V[x+1,y,G:G+17].any(): V[x,y,G+6:G+11]=WHITE; V[x,y,G+11:G+15]=ch(SHIRT)
print('people',n)
V[:,:,0]=np.where(V[:,:,0]==0,SOIL,V[:,:,0])
V.transpose(2,1,0).tofile('v.raw'); json.dump(dict(pal=PAL,dim=[NX,NY,NZ],g=G,roofs={},plots={k:v for k,v in P.items() if v},ways={k:np.c_[w.q[:,:2],w.q[:,2]*2.5].round(2)[::2].tolist() for k,w in(('hy',hy),('wo',wo),('wa',wa))},bob=bob[::4].round(2).tolist()),open('meta.json','w'))
print('voxels',int((V>0).sum()),'colours',len(PAL)-1,'top',int(np.nonzero(V.any((0,1)))[0].max())); topview(V,PAL,'top.png')
