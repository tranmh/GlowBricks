# ==== ground, river, streets, houses and life
from marks import *; from river import RD,RS,RE,water
TOP=np.full((NX,NY),G)
bank=(RD>=27)&(RD<28.6)
LAWN=[GRASS[1],GRASS[0],GRASS[0]] # most of it in one green
K[:]=pick(noise(12,1)*.5+cell(3,9)*.5,LAWN); promN=(RD>=28.6)&(RD<40); K[promN]=np.where(cell(2,4)<.5,PLAZA,PLAZA2)[promN]; q=(RD>=33)&(RD<38); K[q]=pick(cell(3,9),LAWN)[q]; occ|=RD<41
# ---- the belt of parks where the town wall was
BELT=smooth([(406,196),(404,290),(412,400),(424,500),(466,566),(560,628),(680,650),(800,625),(864,540),(868,420),(858,300),(845,215)]); BD,BS,BE=line(BELT.tolist(),20); belt=(BD<14)&(RD>=41)
K[belt&(BD<1.4)]=PATH; park=belt.copy()
plots={}
def plot(n,x0,x1,y0,y1,c=PLAZA,c2=None): 
    q=(slice(max(0,x0),x1),slice(max(0,y0),y1))
    if n!='-' and occ[q].any() and n not in('steg',): print('plot meets something',n,round(occ[q].mean(),2))
    k=np.where((X[q].astype(int)//4+Y[q].astype(int)//4)%2==0,c,c if c2 is None else c2); K[q]=k; occ[q]=True; park[q]=False; plots[n]=[x0,x1,y0,y1]
def site(n,A,cx,cy,rot=0,c=PLAZA,c2=PLAZA2,m=3,z=G):
    w,d=A.shape[:2] if rot%2==0 else A.shape[1::-1]; plot(n,int(cx)-w//2-m,int(cx)+w-w//2+m,int(cy)-d//2-m,int(cy)+d-d//2+m,c,c2); put(A,cx,cy,z,rot,mark=0)
# west: fair, station, banks
site('hbf',hbf(),96,365,1,m=0); site('silber',silver(),300,318); site('gallileo',gallileo(),356,320); site('skyper',skyper(),352,262); site('marien',plain(26,24,155,style(WHITE,GD,3,1,2,6,.22),4,5,WHITE,4),352,392)
site('trianon',trianon(),298,394,m=1); site('dbank',deutschebank(),350,452,m=1); site('dz',westendtower(),232,452); site('tower185',tower185(),104,465); site('one',one(),42,462); site('festhalle',festhalle(),46,555,c=PLAZA3); site('messeturm',messeturm(),118,580)
site('kastor',plain(20,20,95,style(GS[1],GL,3,1,1,6,.2),0),168,560); site('pollux',plain(22,22,130,style(GS[1],GL,3,1,1,6,.2),6),206,560); site('westendgate',plain(30,24,159,style(WHITE2,GL,3,1,2,6,.3),6,5,WHITE,3),150,625); site('cityhaus',plain(28,24,142,style(CONC,GD,3,1,2,6,.22),8,5,CONC),268,520); site('grand',grand(),70,275); site('praedium',plain(20,20,65,style(WHITE,GL,3,1,1,6,.35),0),125,268)
site('europa',europaturm(),560,718,c=GRASS[0],c2=GRASS[1]); site('poelzig',poelzig(),420,728,c=GRASS[0],c2=GRASS[1])
# the banks inside the belt
site('euro',eurotower(),470,268); site('commerz',commerzbank(),486,350,m=1); site('taunus',plain(24,24,170,style(WHITE,GL,4,1,1,6,.25),5,5,WHITE,2),446,428,m=1); site('omni',omni(),552,452,m=1); site('main',maintower(),500,458,m=1)

site('four',four(),596,376,m=2)
site('opernturm',opernturm(),394,606,m=1); plot('opernplatz',446,522,560,604,PLAZA,PLAZA2); site('oper',alteoper(),484,648,m=2)
# the old town
site('paul',paulskirche(),618,300,m=5,c=COBB[0],c2=COBB[1]); plot('roemerberg',588,684,206,262,COBB[0],COBB[1]); put(roemer(),606,234,G,1,0); put(ostzeile()[:56],672,232,G,3,0); put(justitia(),640,234,G,0,0); site('dom',dom(),746,250,m=3,c=COBB[0],c2=COBB[1]); site('goethe',goethe(),560,300)
site('markthalle',markthalle(),706,350); site('hauptwache',hauptwache(),602,478,m=10); site('kathar',church(REDS,SLATE[0],82),660,440,m=2); site('myzeil',myzeil(),716,508,m=2); site('nextower',plain(24,24,136,style(WHITE2,GN,3,1,1,6,.24),7,5,WHITE,2),652,532,m=1)

plot('boersenplatz',534,612,500,520,PLAZA,PLAZA2); site('boerse',boerse(),573,546,m=1); put(bull(),556,508,G,3,0); put(bull(True),590,508,G,1,0)
site('eschen',eschenheimer(),640,640,m=4)
site('ezb',ezb(),958,310,m=2,c=GRASS[0],c2=GRASS[1]); site('grossmarkt',grossmarkt(),958,262,m=1,c=PLAZA); site('palmen',palmenhaus(),276,672,m=2,c=GRASS[0],c2=GRASS[1])
put(euro(),424,236,G,0,2); plots['eurozeichen']=[406,442,232,240]; plot('hammermann',98,140,522,556,PLAZA,PLAZA2); put(hammering(),118,542,G,0,0)
# south of the river
site('staedel',staedel(),330,92,m=2); site('filmmuseum',whitecubes(),478,84); site('postmuseum',plain(34,20,18,style(WHITE,GS,4,1,2,9,.35),0),410,88); site('dreikoenig',church(REDS,SLATE[0],100),692,86,2); site('henninger',henninger(),850,46); site('main-plaza',plain(26,24,88,style(BRICK,GD,3,1,2,6,.3,wall2=BRICK2),6,15,REDS2,3),812,116,m=1)
garden=box(204,344,600,744)&~occ; occ|=garden; K[garden]=pick(noise(12,1)*.5+cell(3,9)*.5,LAWN)[garden]; pond=((X-240)/20)**2+((Y-640)/13)**2<1; K[grow8(pond)]=PLAZA3; park|=garden&~grow8(pond)
occ|=park
# ---- streets
street=np.zeros((NX,NY),bool); SEG=[]
def road(pts,r=5,through=False,pave=None):
    global street
    pts=smooth(pts,6).tolist() if len(pts)>2 else pts; d,s,e=line(pts,r+3); f=(d<r+2)&(RD>=41)&(~occ|(park&~garden)|street); k=f&(d<r)
    if pave: K[f]=np.where(cell(3,6)<.5,pave[0],pave[1])[f]
    else: K[f&~k&~street]=WALK; K[k]=pick(cell(2,8),ASPH)[k]; K[k&(d<.6)&(s%6<3)]=MARK
    street|=f; occ[f]=True; park[f]=False; return pts
KAISER=road([(200,356),(260,356),(326,356),(400,362),(440,384)],4); road([(210,300),(210,420)],7); ROADS=[KAISER,road([(-5,428),(210,428),(262,428),(330,425),(400,480),(450,545),(530,610)],5),road([(210,420),(196,520),(196,600),(180,768)],5),road([(-5,232),(120,232),(395,226),(560,206)],5),road([(395,226),(560,206),(700,206),(850,232),(1030,240)],4),road([(196,600),(300,585),(384,560),(440,560)],5),
 road([(530,610),(620,612),(700,676),(830,660),(900,560),(900,420),(890,300),(884,232)],5),road([(900,420),(1030,410)],5),road([(-5,120),(280,118),(430,106),(560,106),(700,122),(860,132),(1030,142)],4),road([(560,206),(520,330),(545,405),(540,490),(530,610)],4),road([(430,214),(430,130),(420,60),(420,-5)],5),road([(790,235),(790,130),(775,60),(770,-5)],5),road([(230,226),(230,120),(230,-5)],5),road([(886,240),(886,140),(890,-5)],5),road([(620,612),(640,768)],4),road([(900,560),(960,640),(1030,680)],4),road([(-5,650),(180,665)],4),road([(530,610),(500,700),(495,768)],4)]
ZEIL=road([(620,472),(680,472),(760,474),(892,478)],7,pave=(PLAZA,WALK)); road([(690,404),(690,260)],3,pave=COBB); road([(545,405),(700,404),(860,392),(900,400)],4); road([(620,500),(640,600)],3)
# The town plan was drawn by lot with another number of storeys in the towers. From here on the lots go on as they did then, so that every street and house keeps its place.
rng.bit_generator.state=dict(bit_generator='PCG64',state=dict(state=310338541363969939944542660037160035298,inc=296281391637657873523256892146521765699),has_uint32=1,uinteger=2366168421)
def blocks(x0,x1,y0,y1,out,lane=8,mw=62,md=52):
    w,d=x1-x0,y1-y0
    if w<=mw and d<=md: out.append((x0,x1,y0,y1)); return
    if w/mw>d/md: c=x0+int(w*rng.uniform(.42,.58)); SEG.append((c-lane//2,c+lane//2,y0,y1,0)); blocks(x0,c-lane//2,y0,y1,out); blocks(c+lane//2,x1,y0,y1,out)
    else: c=y0+int(d*rng.uniform(.42,.58)); SEG.append((x0,x1,c-lane//2,c+lane//2,1)); blocks(x0,x1,y0,c-lane//2,out); blocks(x0,x1,c+lane//2,y1,out)
bl=[]
for a in range(0,NX,256):
    for b in range(0,NY,256): blocks(a,a+256,b,b+256,bl)
for x0,x1,y0,y1,ew in SEG:
    q=(slice(x0,x1),slice(y0,y1)); f=~occ[q]; u=(Y[q]-y0) if ew else (X[q]-x0); K[q]=np.where(f,np.where((u>1)&(u<7),pick(cell(2,8),ASPH)[q],WALK),K[q])
sm=np.zeros((NX,NY),bool)
for x0,x1,y0,y1,ew in SEG: sm[x0:x1,y0:y1]=True
sm&=~occ; street|=sm; occ|=sm
# ---- houses
def zone(x,y):
    if y<135: return 'sachs' if not(730<x<800 and y<104) else 'alt'
    if 575<x<840 and y<345: return 'alt'
    if x<400: return 'bhf' if y<350 and x>215 else 'modern' if x<200 else 'westend'
    if x>880: return 'ost' if y>240 else 'modern'
    if y>655: return 'westend'
    return 'city'
def roofgreen(A,M,z):
    e=M&~shrink(M); fill(A,M,z,z+1,ch([GRAVEL,GRAVEL,GROOF,CONC2])); fill(A,e,z,z+2,ch([CONC,WHITE2,SAND2])); gear(A,M,z+1,int(rng.integers(1,4)))
    if rng.random()<.25: 
        I=shrink(M,3); i,j=np.indices(M.shape); q=I&(j%4<2)&(A[:,:,z+1]==0); fill(A,q,z+1,z+2,GB[2])
def house(w,d,kind): # front to the south, one cell of margin
    A=arr(w+2,d+2,125); M=np.zeros((w+2,d+2),bool); M[1:w+1,1:d+1]=True; r=rng.random()
    if kind=='alt':
        st=int(rng.integers(3,5)); h=st*6+2; c=ch([STUC[0],STUC[1],STUC[5],STUC[2],STUC[3]]); t=rng.random()<.45; skin(A,M,0,h,style(c,GD,3,1,2,6,.3,wall2=TIMB if t else c)); hip(A,M,h,ch(SLATE+[TILE[0]]),0,gable='y' if w<d+4 else 'x',steep=1+(w<12)); fill(A,M&~shrink(M)&(np.arange(d+2)[None]==1),0,1,SAND2)
    elif kind in('city','modern') and r<(.62 if kind=='city' else .8):
        st=int(rng.integers(6,11)) if kind=='city' else int(rng.integers(6,13)); g=int(st*.25+.5); h=st*6+g; s=ch([style(WHITE2,GL,3,1,2,6,.22),style(SAND,GD,3,1,1,6,.22),style(CONC,GS,4,1,2,6,.22),style(WHITE,GD,2,1,2,6,.22),style(GS[0],GL,3,1,1,6,.2),style(REDS,GD,3,1,2,6,.22),style(STEEL,GN,4,1,1,6,.24)]); skin(A,M,0,h,s,g=g)
        if w>16 and d>14 and rng.random()<.5: N=shrink(M,3); fill(A,M&~N,h,h+1,GROOF); skin(A,N,h,h+6,s); roofgreen(A,N,h+6)
        else: roofgreen(A,M,h)
        fill(A,M&~shrink(M)&(np.arange(w+2)[:,None]%4!=1)&(np.arange(d+2)[None]==1),0,5,ch([LIT2,GS[0],LIT]))
    elif kind=='westend' and r<.35 and w>=12: # a villa
        h=20; N=M.copy(); skin(A,N,0,h,style(ch([STUC[5],STUC[0],STUC[1]]),GD,4,2,4,10,.35,wall2=SAND2)); hip(A,N,h,ch(SLATE+TILE),0)
    else: # houses of about 1900
        st=int(rng.integers(4,7)) if kind!='bhf' else int(rng.integers(5,8)); g=(st+1)//2; h=st*7+g; c=ch(STUC+[SAND,BRICK]); skin(A,M,0,h,style(c,GD,3,1,2,7,.24,wall2=ch([c,SAND2,WHITE])),g=g); fill(A,M&~shrink(M),h-1,h,SAND2); t=ch(SLATE+SLATE+TILE); s=hip(A,M,h,t,0,cap=int(min(7,min(w,d)//2+2)*1.25+.5),steep=1+(rng.random()<.6))
        for i in range(3,w-2,4):
            for j in(2,d-1): 
                if A[i,j,h+2]: A[i:i+2,j,h+1:h+4]=LIT if rng.random()<.4 else GD[0]; A[i:i+2,j,h+4]=t
        if rng.random()<.7: i=int(rng.integers(3,w)); A[i,d//2+1,h:h+s+4]=BRICK2
        if rng.random()<.5:
            for z in range(14+g,h-5,7): i=w//2; A[i:i+3,0,z]=CONC; A[i:i+3,0,z+1]=DARK
    if kind in('bhf','city','ost','alt','sachs') and rng.random()<.75: # shops
        for i in range(2,w-1,5): A[i:i+3,1,0:5]=ch([LIT,LIT2,WARM,GS[0]]); (rng.random()<.4) and A[i:i+3,0:1,5].fill(ch(SUN+CLO[:4]))
    return A
def free(x,y,w,d): return not occ[x:x+w,y:y+d].any()
def best(x,y,w,d):
    if free(x,y,w,d): return x,y,w,d
    o=occ[x:x+w,y:y+d]; b=None; m=0
    for x0 in range(0,w-7,2):
        for x1 in range(x0+8,w+1,2):
            r=~o[x0:x1].any(0); d_=np.diff(np.r_[0,r.astype(int),0])
            for p,q in zip(np.nonzero(d_==1)[0],np.nonzero(d_==-1)[0]):
                if q-p>=8 and (q-p)*(x1-x0)>m: m=(q-p)*(x1-x0); b=(x+x0,y+p,x1-x0,q-p)
    return b
built=np.zeros((NX,NY),bool); nh=0
def place(x,y,w,d,rot,kind=None):
    global nh
    if x<2 or y<2 or x+w>NX-2 or y+d>NY-2: return
    a,b=(w,d) if rot%2==0 else (d,w); B=np.rot90(house(a,b,kind or zone(x+w/2,y+d/2)),rot,(0,1)); v=V[x-1:x-1+B.shape[0],y-1:y-1+B.shape[1],G:G+B.shape[2]]; m=(B>0)&(v==0); v[m]=B[m]; occ[x:x+w,y:y+d]=True; built[x:x+w,y:y+d]=True; nh+=1
yard=np.zeros((NX,NY),bool)
for x0,x1,y0,y1 in bl:
    w,d=x1-x0,y1-y0; o=occ[x0:x1,y0:y1]; k=zone((x0+x1)/2,(y0+y1)/2); dp=min(15 if k!='alt' else 12,(d-1)//2)
    if o.all(): continue
    yard[x0:x1,y0:y1]=~o
    for a,b,rot in((y0,y0+dp,0),(y1-dp,y1,2)):
        x=x0
        while x<x1-7:
            lw=int(ch([10,12,13,15,18,22]) if k!='alt' else ch([8,9,10,11,12])); lw=lw if x1-x-lw>=9 else x1-x; q=best(x,a,min(lw,x1-x),b-a)
            if q: place(*q,rot,k)
            x+=lw+(1 if rng.random()<.25 else 0)
    for a,rot in((x0,3),(x1-13,1)): # the sides of the block
        q=best(a,y0+dp+1,13,max(0,d-2*dp-2)) if d-2*dp-2>=8 else None
        if q: place(*q,rot,k)
for y in range(3,NY-14,2): # gaps
    for x in range(3,NX-14,2):
        if not occ[x+5,y+5] and free(x,y,12,12) and not yard[x+5,y+5]: place(x+1,y+1,10,10,int(rng.integers(4)))
yard&=~occ; print('houses',nh,'built',round(built.mean(),3))
# ---- the solid ground
for z in range(G):
    c=np.full((NX,NY),SOIL,np.uint8)
    if z==G-1: c=K.copy()
    elif z>=G-4: c[:]=CONC2
    c[bank]=QUAY if z<G-1 else PLAZA3
    # these colours of the water are only a plan for the tiler: river.py has those that one sees, river.mjs lays them
    if z<W: c[water]=pick(noise(16,1)*.6+noise(5,3)*.4,WATER)[water] if z==W-1 else WATER[2]
    else: c[water]=0
    c[pond&(z==G-1)]=WATER[1]; V[:,:,z]=c
# ---- bridges
def deck(y0,y1,x,wide,piers,c=REDS,c2=SAND2,zt=G+1,lamps=True):
    for y in range(y0,y1):
        on=RD[int(x),y]<28.6
        near=min([abs(y-p) for p in piers]+[99]); lo=zt-2-min(5,max(0,int((4.5-min(near,4.5))*1.5))) if on else G
        q=slice(int(x)-wide//2,int(x)+wide-wide//2); V[q,y,lo:zt]=c; V[q,y,zt-1]=ASPH[(y//2)%2]; V[q.start:q.start+2,y,zt-1]=WALK; V[q.stop-2:q.stop,y,zt-1]=WALK
        if on and near<2: V[q,y,0:zt-1]=c
        V[q.start,y,zt]=c2; V[q.stop-1,y,zt]=c2; 
        if (y//1)%7<3: V[int(x),y,zt-1]=MARK
        if lamps and y%16==8: V[[q.start,q.stop-1],y,zt+1:zt+9]=DARK; V[[q.start,q.stop-1],y,zt+9]=LIT
        occ[q,y]=True; street[q,y]=False
def span(x): j=np.nonzero(RD[int(x)]<29)[0]; return int(j.min()),int(j.max())+1
for x,c in((230,REDS),(430,STEEL2),(790,REDS),(886,CONC)):
    a,b=span(x); n=5 if c==REDS else 4; deck(a-9,b+9,x,13,[a+(b-a)*k/n for k in range(1,n)],c)
def steg(x): # the iron footbridge
    a,b=span(x); p1,p2=a+13,b-13; z=G+4; c,c2=C(378),C(288)
    for y in range(a-12,b+12):
        up=min(y-(a-12),b+11-y); zd=min(z,G+up*5//12); V[x-3:x+4,y,zd:zd+1]=WOOD
        if zd<z: V[x-3:x+4,y,G:zd]=REDS
        else: V[x-3:x+4,y,z-1]=c2
        h=4+int(15*max(0,1-min(abs(y-p1),abs(y-p2))/15)**1.6) if a-2<=y<b+2 else 4
        for s in(x-3,x+3): 
            V[s,y,zd+1:zd+h]=c if (y%3==0) else 0; V[s,y,zd+h]=c; V[s,y,zd+2]=c
            if zd<z: V[s,y,G:zd+1]=REDS
        occ[x-4:x+5,y]=True
        if rng.random()<.3: person(x+int(rng.integers(-1,2)),y,zd+1) if y%2 else None
    for p in(p1,p2): V[x-3:x+4,p-2:p+2,0:z]=REDS; V[x-3:x-1,p-1:p+1,z:z+24]=c; V[x+2:x+4,p-1:p+1,z:z+24]=c; V[x-3:x+4,p-1:p+1,z+19:z+23]=c; V[x-3,p-1,z+24]=LIT; V[x+3,p-1,z+24]=LIT
steg(640)
# ---- what the town puts on its streets
clear=lambda i,j,z,r=1,h=6: not V[i-r:i+r+1,j-r:j+r+1,z:z+h].any() and V[i-r:i+r+1,j-r:j+r+1,z-1].all()
nc=0
def offrail(i,j,l,w): # where the old tram runs in the story no car may stand
    global nc
    if i<213 and i+l>208 and j<414 and j+w>303: V[i:i+l,j:j+w,G:G+9]=0; nc-=1
def cars(i,j,ew,p):
    global nc
    l,w=(4,2) if ew else (2,4)
    if i<2 or j<2 or i>NX-8 or j>NY-8 or rng.random()>p or V[i-1:i+l+1,j:j+w,G:G+6].any() or not np.isin(K[i:i+l,j:j+w],ASPH+[MARK]).all() or water[i,j]: return
    if rng.random()<.08 and not V[i-1:i+l*2+1,j:j+w,G:G+9].any() and ew: V[i:i+9,j:j+2,G]=BLACK; V[i:i+9,j:j+2,G+1:G+8]=ch([REDS,CLO[1],WHITE]); V[i:i+9,j:j+2,G+4:G+6]=GD[0]; nc+=1; return offrail(i,j,9,2)
    car(i,j,G,ew, CAR[5] if rng.random()<.12 else None); nc+=1; offrail(i,j,l,w)
for x0,x1,y0,y1,ew in SEG:
    if ew:
        for x in range(x0+3,x1-6,7): cars(x,y0+2,1,.55); cars(x+3,y0+5,1,.45)
    else:
        for y in range(y0+3,y1-6,7): cars(x0+2,y,0,.55); cars(x0+5,y+3,0,.45)
for pts in ROADS:
    p=np.array(pts,float); l=np.r_[0,np.cumsum(np.hypot(*np.diff(p,axis=0).T))]
    for a in np.arange(5,l[-1]-3,9):
        x,y=np.interp(a,l,p[:,0]),np.interp(a,l,p[:,1]); x2,y2=np.interp(a+2,l,p[:,0]),np.interp(a+2,l,p[:,1]); ux,uy=x2-x,y2-y; n=math.hypot(ux,uy) or 1; ew=abs(ux)>abs(uy)
        for s in(-2.7,2.7): cars(int(x-uy/n*s-(2 if ew else 1)),int(y+ux/n*s-(1 if ew else 2)),int(ew),.6)
        for s in(-6,6):
            i,j=int(x-uy/n*s),int(y+ux/n*s)
            if 5<i<NX-6 and 5<j<NY-6 and K[i,j]==WALK and clear(i,j,G,1,11):
                if (a//9)%2<1: V[i,j,G:G+10]=DARK; V[i,j,G+10]=LIT
                elif 4<=i%128<=123 and 4<=j%128<=123 and clear(i,j,G+5,3,10): tree(i,j,G,2.3,6)
print('cars',nc)
# trees: belt, gardens, river banks, yards, Zeil
nt=0; used=np.zeros((NX,NY),bool)
def plant(i,j,r=None,h=None,c=None):
    global nt
    if not(5<=i%128<=122 and 5<=j%128<=122) or used[i-3:i+4,j-3:j+4].any() or V[i,j,G:G+17].any() or V[i-3:i+4,j-3:j+4,G+4:G+19].any() or not V[i,j,G-1]: return
    used[i,j]=True; nt+=1; tree(i,j,G,r or rng.uniform(2.3,3.3),h or int(rng.integers(4,8)*1.25+.5),c)
I,J=np.nonzero((park|yard|((RD>=33)&(RD<38)))&(X>6)&(Y>6)&(X<NX-7)&(Y<NY-7)); o=rng.permutation(len(I))
for k in o:
    i,j=int(I[k]),int(J[k])
    if (yard[i,j] and rng.random()<.8) or K[i,j]==PATH or pond[i,j]: continue
    if RD[i,j]<41 and (occ[i-1:i+2,j-1:j+2].all()==False): continue
    if rng.random()<.55: plant(i,j,c=AUT if rng.random()<.05 else None)
for x in range(650,884,9): 
    for s in(-4,4): plant(x,int(474+s),2.2,8)
print('trees',nt)
for i,j in zip(*np.nonzero((park|((RD>=33)&(RD<38)))&(rng.random((NX,NY))<.05))):
    if 0<i<NX-1 and 0<j<NY-1 and V[i,j,G]==0 and V[i,j,G-1] in GRASS: V[i,j,G]=ch(FLOW)
put(fountain(7),484,582,G,0,0); put(fountain(4),240,640,G,0,0); 
# stalls and sunshades
def stall(i,j):
    if not clear(i+2,j+1,G,3,10): return 0
    k=ch(SUN)
    for a,b in((0,0),(4,0),(0,3),(4,3)): V[i+a,j+b,G:G+8]=WOOD
    V[i:i+5,j:j+4,G+8]=k; V[i+1:i+4,j,G:G+3]=WOOD; V[i+1:i+4,j,G+3]=ch(FLOW+[CLO[6],CLO[3]]); person(i+2,j+2,G); return 1
def shade(i,j):
    if not clear(i,j,G,2,10): return 0
    V[i,j,G:G+7]=WHITE; k=ch(SUN); V[i-1:i+2,j-1:j+2,G+7]=k; V[i,j,G+8]=k; V[i-1,j,G:G+2]=WOOD; V[i+1,j,G:G+2]=WOOD; return 1
sq=np.zeros((NX,NY),bool); [sq.__setitem__((slice(*plots[k][:2]),slice(*plots[k][2:])),True) for k in('roemerberg','opernplatz','hauptwache','boersenplatz','paul','dom','hbf','oper','kathar')]; sq|=np.isin(K,[PLAZA,WALK])&(abs(Y-475)<8)&(X>615)&(X<890); 
ns=0
for _ in range(5000):
    i,j=int(rng.integers(6,NX-8)),int(rng.integers(6,NY-8))
    if sq[i,j] and not(628<i<652 and 222<j<246): ns+=(stall if rng.random()<.35 else shade)(i,j)
print('stalls',ns)
place_ok=((K==WALK)|sq|np.isin(K,COBB+[PLAZA,PLAZA2])|(K==PATH)|park&(rng.random((NX,NY))<.2))&~water&~built; w_=np.where(sq,1.3,1.)*place_ok; I,J=np.nonzero(w_>0); p=w_[I,J]; ppl=0
for k in rng.choice(len(I),min(70000,len(I)//2),replace=False,p=p/p.sum()):
    i,j=int(I[k]),int(J[k])
    if 2<i<NX-3 and 2<j<NY-3 and V[i,j,G-1] and not V[i,j,G:G+6].any() and not V[i-1:i+2,j,G:G+5].any() and not V[i,j-1:j+2,G:G+5].any(): person(i,j,G); ppl+=1
    if ppl>=9500: break
print('people',ppl)
# parked trains in the station, seen when the roof is lifted
for y,l,c,c2 in((392,70,CLO[0],WHITE),(381,84,WHITE,CLO[0]),(346,60,WHITE,CLO[0]),(336,76,CLO[0],WHITE)): 
    T=np.rot90(train(l,c,c2),1,(0,1)); x1=126; v=V[x1-l:x1,y-2:y+3,G+1:G+15]; m=(T>0)&(v==0); v[m]=T[m]
