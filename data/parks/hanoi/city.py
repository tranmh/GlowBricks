# ==== ground, water, streets, houses and life of Hanoi. Heights in half cells (see lib.py), but l and names that end in L are layers
from marks import *
WL=G-3; HD=G+12; HDL=U(HD) # surface of the lakes, deck of the Long Bien bridge
plots={}
# ---- the Red River, from the north-west to the south-east
RIV=smooth([(470,860),(560,770),(680,680),(775,590),(822,510),(850,400),(884,280),(930,150),(975,40),(1010,-60)]); RD,RS,RE=line(RIV.tolist(),130); HW=46+8*np.clip((Y-300)/200,0,1)
east=(RE>0)|((RD>1e8)&(X>Y*-.75+1150)); isle=(((X-823)*.45+(Y-520)*.9)/62)**2+(((X-823)*.9-(Y-520)*.45)/15)**2<1; water=(RD<HW)&~isle; bank=(RD>=HW)&(RD<HW+1.6)
K[:]=pick(noise(12,1)*.5+cell(3,9)*.5,GRASS); occ|=RD<HW+14; prom=(RD>=HW+1.6)&(RD<HW+14)
q=prom&~east; K[q&(RD>HW+8)]=WALK; K[prom&east]=EARTH
# ---- lakes
def ell(cx,cy,rx,ry,wob=.06,seed=3): return np.hypot((X-cx)/rx,(Y-cy)/ry)<1+wob*(noise(24,seed)*2-1)
HK=ell(640,220,52,86,.05); WEST=ell(110,700,138,92,.14,5)|ell(40,640,90,60,.1,6); TB=ell(345,655,46,50,.08,7); LAKES=HK|WEST|TB
causeway=(abs(X-276-(Y-650)*.12)<10)&(Y>560); LAKES&=~causeway
isl_t=(((X-640)/12)**2+((Y-192)/10)**2)<1; isl_n=np.hypot(X-644,(Y-264)/1.05)<15; isl_q=np.hypot((X-236)/22,(Y-650)/30)<1; neck=box(255,272,644,656); LAKES&=~(isl_n|isl_q|neck)
ring=grow8(LAKES,1)&~LAKES; walk=grow8(LAKES,9)&~LAKES&~water; park=walk.copy(); K[walk]=pick(cell(3,9),GRASS)[walk]; K[grow8(LAKES,4)&walk]=np.where(cell(2,4)<.5,PLAZA,WALK)[grow8(LAKES,4)&walk]; K[ring]=STONE; occ|=LAKES|walk; K[isl_n|isl_q|neck]=PLAZA; occ|=isl_n|isl_q|neck
def plot(n,x0,x1,y0,y1,c=PLAZA,c2=None):
    q=(slice(max(0,x0),x1),slice(max(0,y0),y1))
    if n[0]!='-' and (LAKES|water)[q].any(): print('plot in the water',n)
    if n[0]!='-':
        for m,b in plots.items():
            if x0<b[1] and b[0]<x1 and y0<b[3] and b[2]<y1: print('plots meet',n,m)
    K[q]=np.where((X[q].astype(int)//4+Y[q].astype(int)//4)%2==0,c,c if c2 is None else c2); occ[q]=True; park[q]=False; plots[n]=[x0,x1,y0,y1]
def site(n,A,cx,cy,rot=0,c=PLAZA,c2=PLAZA2,m=3,z=G):
    w,d=A.shape[:2] if rot%2==0 else A.shape[1::-1]; plot(n,int(cx)-w//2-m,int(cx)+w-w//2+m,int(cy)-d//2-m,int(cy)+d-d//2+m,c,c2); put(A,cx,cy,z,rot,mark=0)
# ---- round the lake of the returned sword
site('oper',opera(),806,130,3,m=3); plot('operplatz',711,755,92,168,PLAZA,PLAZA2); site('kirche',cathedral(),500,232,1,m=1); plot('kirchplatz',548,574,206,258,COBB[0],COBB[1]); site('puppen',puppets(),726,300,0,m=2); plot('puppenplatz',707,752,238,268,PLAZA,PLAZA2)
# ---- Ba Dinh
site('mausoleum',mausoleum(),208,425,1,c=PLAZA3,c2=PLAZA3,m=2); plot('badinh',250,318,330,520,GRASS[0],GRASS[1]); q=box(250,318,330,520)&((X.astype(int)%12<2)|(Y.astype(int)%12<2)); K[q]=WALK; q=box(250,268,330,520); K[q]=PLAZA3
site('palast',palace(),200,520,0,c=GRASS[0],c2=GRASS[1],m=5); site('saeule',onepillar(),188,358,0,c=PLAZA,c2=PLAZA2,m=5)
# ---- the citadel
plot('zitadelle',334,420,372,500,GRASS[0],GRASS[2]); K[box(372,384,372,500)]=PLAZA; put(doanmon(),377,404,G,0,0); put(hall(46,18,11,ROOFT[2]),377,474,G,0,0); site('fahne',flagtower(),377,325,0,c=GRASS[0],c2=GRASS[1],m=3)
# ---- the temple of literature: five courts one behind the other
plot('literatur',256,332,84,270,GRASS[0],GRASS[1]); q=box(289,299,84,270); K[q]=BRK; q=box(258,330,214,268); K[q]=BRK2
def wall(x0,x1,y0,y1,h=6,c=STONE,c2=ROOFT[0]): V[x0:x1,y0:y1,Z(G,G+h)]=c; V[x0:x1,y0:y1,Z(G+h)]=c2
for a in((258,260,86,268),(328,330,86,268),(258,330,266,268),(258,330,86,88),(258,330,122,124),(258,330,158,160),(258,330,206,208)): wall(*a)
def gate_(y): V[288:300,y:y+2,Z(G,G+8)]=0
for y in(86,122,158,206): gate_(y)
put(vangate(),294,90,G,0,0); [put(hall(12,6,9,ROOFT[1],LAC,False,1,0),294,y,G,0,0) for y in(122,)]; put(khuevan(),294,158,G,0,0); V[291:297,119:127,Z(G,G+7)]=0
well=box(281,307,172,198); V[279:309,170:200,Z(G)]=BRK; V[279:309,170:200,Z(G+1)]=0; V[281:307,172:198,Z(G)]=0; K[well]=LAKE[0]
for s in(0,1):
    for y in range(168,204,6): put(stele(),(271,317)[s],y,G,(1,3)[s],0); 
    for x_ in((264,266),(322,324))[s:s+1]: pass
put(hall(16,8,11,ROOFT[0],LAC2),294,207,G,0,0); V[292:296,200:215,Z(G+2,G+8)]=0; put(hall(50,12,12,ROOFT[0]),294,236,G,0,0); put(hall(54,14,14,ROOFT[2]),294,256,G,0,0)
for x_ in(268,320): put(hall(24,7,9,ROOFT[1]),x_,224,G,1 if x_<290 else 3,0)
for x_,y0 in((274,98),(314,98),(274,134),(314,134)): q=box(x_-8,x_+8,y0,y0+18); K[q]=LAKE[1]
# ---- old town
site('markt',market(),566,448,0,m=3); site('tor',quangate(),720,452,1,c=COBB[0],c2=COBB[1],m=2)
# ---- high-rises in the west
site('landmark',landmark(),62,72,0,m=4); site('lotte',lotte(),60,250,0,m=3)
for k,(x_,y_,w,d,h,s) in enumerate(((150,40,24,20,120,style(WHITE,GL,3,1,2,5,.3)),(190,40,22,22,96,style(CONC,GS,4,1,2,5,.3)),(150,96,22,24,140,style(GS[1],GN,3,1,1,5,.22)),(190,100,26,20,84,style(STUC[5],GD,3,1,2,5,.3)),(40,170,24,20,110,style(WHITE2,GB,3,1,1,5,.25)),(100,172,22,22,90,style(SAND,GD,3,1,2,5,.3)),(140,170,20,24,128,style(WHITE,GN,4,1,1,5,.25)),(24,350,24,22,86,style(STUC[1],GD,3,1,2,5,.3)),(74,340,22,22,104,style(WHITE2,GL,3,1,2,5,.3)))): site(f'turm{k}',tower(w,d,h,s),x_,y_,0,m=3)
# ---- islets
put(turtletower(),640,192,WL-0,0,0); br=huc(26); put(br,673,264,G-1,0,0); put(hall(16,14,10,ROOFT[0]),642,264,G,1,0); V[634:652:8,255,U(G+2):30]=LAC; put(stupa(),228,655,G,0,0); put(hall(20,12,10,ROOFT[0]),240,632,G,1,0); wall(255,257,640,644,8,OCH[0]); wall(255,257,656,660,8,OCH[0]); V[255:257,644:656,Z(G+8,G+10)]=ROOFT[0]
pen=arr(16,16,34); xx,yy=grid(16,16); fill(pen,rect(xx,yy,8,8),0,8,STONE); [fill(pen,rect(xx,yy,5-k*1.5,5-k*1.5),8+k*8,min(28,16+k*8),STONE2) for k in range(3)]; fill(pen,rect(xx,yy,1.9,1.9),26,33,STONE); plot('pinsel',694,704,250,260,PLAZA2); put(pen,699,256,G,0,0)
occ|=park; garden=np.zeros((NX,NY),bool)
# ---- the railway: a narrow street, a viaduct, the bridge
RAILP=smooth([(436,-20),(436,150),(436,330),(438,430),(452,486),(492,516),(560,520),(700,520),(860,520),(960,520),(1060,520)],8); LD,LS,LE=line(RAILP.tolist(),12); s0=450.; s1=570.
sx=RAILP[:,0]; L=np.r_[0,np.cumsum(np.hypot(*np.diff(RAILP,axis=0).T))]; s_at=lambda x,y:float(L[np.argmin(np.hypot(RAILP[:,0]-x,RAILP[:,1]-y))]); up0,up1,dn0,dn1=s_at(437,400),s_at(500,518),s_at(918,520),s_at(1020,520)
RZ=np.where(LS<up0,0,np.where(LS<up1,(LS-up0)/(up1-up0),np.where(LS<dn0,1,np.clip(1-(LS-dn0)/(dn1-dn0),0,1))))*(HDL-GL_); RZ=np.where(LD<13,np.round(RZ),0).astype(int) # in layers
rail=LD<5; occ|=LD<6.5; park&=~(LD<6.5); K[LD<6.5]=WALK; K[LD<3.4]=GRAVEL
occ|=box(640,980,508,532)
# ---- streets
street=np.zeros((NX,NY),bool); SEG=[]; wet=LAKES|water|(RD<HW+14)
def road(pts,r=5):
    global street
    pts=smooth(pts,6).tolist() if len(pts)>2 else pts; d,s,e=line(pts,r+3); f=(d<r+2)&~wet&(~occ|(park&~grow8(LAKES,3))|street|(causeway&(d<r+2))|((LD<6.5)&(RZ==0))); k=f&(d<r); K[f&~k&~street]=WALK; K[k]=pick(cell(2,8),ASPH)[k]; K[k&(d<.6)&(s%6<3)]=MARK; street|=f; occ[f]=True; park[f]=False; return pts
ROADS=[road(p,r) for p,r in(([(700,-5),(704,120),(706,200),(692,330),(640,340),(580,334),(576,200),(580,100),(590,-5)],5),([(276,560),(280,650),(290,770)],5),([(326,540),(326,280),(340,276),(344,120),(350,-5)],5),([(-5,205),(120,210),(240,280),(330,285),(436,282),(490,285),(580,310)],5),([(232,-5),(236,120),(240,280),(240,330),(160,320),(130,420),(140,560)],5),
 ([(110,-5),(112,200),(112,400),(140,560),(276,560),(330,545),(436,550),(520,575),(600,600),(660,600)],5),([(344,60),(436,60),(580,64),(702,72),(840,62),(900,60)],5),([(700,195),(780,196),(860,200)],4),([(580,160),(436,165),(344,165)],5),([(470,285),(476,400),(484,500)],4),([(694,320),(692,400),(696,500),(640,580)],5),([(486,384),(600,386),(694,384),(770,400)],4),([(420,560),(424,640),(440,770)],5),([(-5,560),(140,560)],4))]
def shore(off,r): # the dyke road along the river
    p=[]; 
    for a in range(0,len(RIV)-1,3): t=RIV[a+1]-RIV[a]; t=t/np.hypot(*t); h=46+8*min(1,max(0,(RIV[a][1]-300)/200)); p.append((RIV[a][0]+t[1]*(h+off),RIV[a][1]-t[0]*(h+off)))
    return [tuple(q) for q in p]
ds=shore(20,5); ds=[q if q[0]<RIV[0][0]+900 else q for q in ds]
if LS is not None: ROADS.append(road(ds,5)) if not east[int(np.clip(ds[8][0],0,NX-1)),int(np.clip(ds[8][1],0,NY-1))] else print('dyke on the wrong side')
print('sights, lot',lot())
def zone(x,y):
    i,j=int(min(NX-1,max(0,x))),int(min(NY-1,max(0,y)))
    if east[i,j]: return 'rural'
    if 446<x and 326<y<590: return 'alt'
    if x>446 and y<326: return 'french'
    if x<120 and y<400: return 'modern'
    if 120<x<330 and 290<y<560: return 'french'
    return 'tube'
SIZE=dict(alt=(46,42,6),tube=(56,48,7),french=(62,54,8),modern=(66,60,8),rural=(56,50,6))
def blocks(x0,x1,y0,y1,out):
    k=zone((x0+x1)/2,(y0+y1)/2); mw,md,lane=SIZE[k]; w,d=x1-x0,y1-y0
    if w<=mw and d<=md: out.append((x0,x1,y0,y1)); return
    if w/mw>d/md: c=x0+int(w*rng.uniform(.42,.58)); SEG.append((c-lane//2,c+lane-lane//2,y0,y1,0)); blocks(x0,c-lane//2,y0,y1,out); blocks(c+lane-lane//2,x1,y0,y1,out)
    else: c=y0+int(d*rng.uniform(.42,.58)); SEG.append((x0,x1,c-lane//2,c+lane-lane//2,1)); blocks(x0,x1,y0,c-lane//2,out); blocks(x0,x1,c+lane-lane//2,y1,out)
bl=[]
for a in range(0,NX,128):
    for b in range(0,NY,128): blocks(a+1,a+127,b+1,b+127,bl)
tz=box(417,461,6,392)&~occ; occ|=tz; sm=np.zeros((NX,NY),bool)
for x0,x1,y0,y1,ew in SEG:
    q=(slice(x0,x1),slice(y0,y1)); f=~occ[q]; w=(y1-y0) if ew else (x1-x0); u=(Y[q]-y0) if ew else (X[q]-x0); K[q]=np.where(f,np.where((u>1)&(u<w-1),pick(cell(2,8),ASPH)[q] if zone(x0,y0)!='rural' else EARTH,WALK if zone(x0,y0)!='rural' else GRASS[2]),K[q]); sm[q]=True
gap=((X.astype(int)%128==0)|(X.astype(int)%128==127)|(Y.astype(int)%128==0)|(Y.astype(int)%128==127))&~occ&~east; K[gap]=WALK
sm&=~occ; street|=sm; occ|=sm; occ&=~tz
# ---- houses
def side(A,w,d,h,c): A[1,2:d,Z(0,h)]=c; A[w,2:d,Z(0,h)]=c # the blank side walls of a tube house
def front(A,w,h,fh,c,shops=True):
    s=ch(SIGN); i0,i1=1,w+1
    if shops:
        A[i0+1:i1-1,1,Z(0,4)]=0; A[i0+1:i1-1,2,Z(0,4)]=ch([LIT,WARM,LIT2]); A[i0:i1,0:2,Z(4,6)]=s; 
        if w>4: A[i0+1:i1-1,0,Z(4,6)]=ch([s,s,WHITE,STAR,ch(SIGN)])
        for i in range(i0+1,i1-1): 
            if rng.random()<.5: A[i,1,Z(0,int(rng.integers(1,3)))]=ch(CLO+FLOW+[WOOD,WOOD,RED]+RICE[:1]+LANT[:1])
    for z in range(fh,h-3,fh):
        r=rng.random(); l=U(z) # balcony: slab, railing, plants one layer each
        if r<.55: A[i0:i1,0:2,l]=WHITE; A[i0:i1,0,l+1]=ch([DARK,WHITE,SHUT]); (rng.random()<.6) and A[i0+1:i1-1:2,0,l+2].fill(ch(TREE+[BLOS[0]]))
        elif r<.7: A[i0:i1,0:2,l]=c
        if rng.random()<.25: i=int(rng.integers(i0,i1)); A[i,0:2,l+4]=RED; A[i,0,l+5]=RED
def house(w,d,kind): # front to the south, one cell of margin
    A=arr(w+2,d+2,150); M=np.zeros((w+2,d+2),bool); M[1:w+1,1:d+1]=True; r=rng.random(); fr=np.arange(d+2)[None]==1
    if kind in('alt','tube') or kind=='french' and w<11:
        if kind=='alt' and r<.38: # an old house with two low floors
            h=int(ch([9,10,11])); c=ch(PAST+OCH); skin(A,M,0,h,style(c,[SHUT,GD[0],WOOD],3,1,2,5,.3)); side(A,w,d,h,c); front(A,w,h,5,c); hip(A,M,h,ch(ROOFT),0,gable='y' if w<d*.6 else 'x',cap=9); return A
        st=int(rng.integers(3,6 if kind=='alt' else 8)); fh=6; h=st*fh; c=ch(PAST+PAST+OCH); skin(A,M,0,h,style(c,GD+[SHUT],3,1,2,fh,.3,wall2=ch([c,WHITE]))); side(A,w,d,h,ch([c,c,CONC,SAND2])); front(A,w,h,fh,c); q=rng.random()
        if q<.45: # roof garden with a water tank
            e=M&~shrink(M); fill(A,M,h,h+1,ch([BRK,CONC2,GRAVEL])); fill(A,e,h+1,h+2,WHITE)
            if d>9: n=int(rng.integers(3,6)); A[2:w,d-n:d,Z(h+1,h+6)]=c; A[1:w+1,d-n:d+1,Z(h+6)]=ch(TIN+ROOFT); A[2:4,d-n-3:d-n-1,Z(h+1,h+4)]=STEEL2
            for _ in range(5): i,j=int(rng.integers(2,max(3,w))),int(rng.integers(2,max(3,d-7))); A[i,j,Z(h+1,h+3)]=ch(TREE+BLOS) if not A[i,j,U(h+1)] else A[i,j,U(h+1)]
        elif q<.7: # a tin roof on posts
            t=ch(TIN); fill(A,M,h,h+1,CONC2); e=M&~shrink(M); i,j=np.indices(M.shape); fill(A,e&((i%4==1)|(i==w))&((j%4==1)|(j==d)),h+1,h+5,STEEL2); l=U(h+5); A[1:w+1,1:d+1,l:l+2]=t; A[2:w,1:d+1,l+2]=t # two equal layers below, or the middle has no hold on the posts
        else: fill(A,M&~shrink(M),h-1,h,WHITE); hip(A,M,h,ch(ROOFT),0,gable='y',cap=8,steep=1+(w<6))
        return A
    if kind=='french':
        st=int(rng.integers(2,4)); fh=8; h=st*fh; c=ch(OCH+OCH+[STUC[0],WHITE,PAST[0]]); skin(A,M,0,h,style(c,[SHUT,SHUT,GD[0]],4,2,2,fh,.3,wall2=ch([c,WHITE]),lits=[LIT,WARM])); fill(A,M&~shrink(M),h-1,h,WHITE); hip(A,M,h,ch(ROOFT+ROOFT+SLATE[:1]),0,cap=8); A[w//2:w//2+3,0:2,Z(0)]=STONE; A[w//2:w//2+3,1,Z(0,5)]=SHUT
        if w>13: A[w//2-1:w//2+4,0:2,Z(fh)]=WHITE; A[w//2-1:w//2+4,0,Z(fh+1)]=WHITE
        i=int(rng.integers(3,w-1)); A[i,d//2,Z(h,h+11)]=BRK2; return A
    if kind=='modern':
        st=int(rng.integers(8,18)); h=st*5; s=ch([style(WHITE2,GL,3,1,2,5,.25),style(SAND,GD,3,1,2,5,.25),style(CONC,GS,4,1,2,5,.25),style(PAST[3],GD,3,1,2,5,.25),style(PAST[4],GD,3,1,2,5,.25),style(STEEL,GN,4,1,1,5,.24)]); skin(A,M,0,h,s); crown(A,M,h,2,WHITE); gear(A,M,h,3); fill(A,M&~shrink(M)&fr&(np.arange(w+2)[:,None]%4!=1),0,4,ch([LIT2,GS[0],LIT])); return A
    h=int(ch([7,8,12])); c=ch(PAST+[BRK,STUC[0]]); skin(A,M,0,h,style(c,[WOOD,GD[0]],4,2,2,7,.3)); hip(A,M,h,ch(ROOFT),0,gable='x' if w>d else 'y'); return A
def free(x,y,w,d): return not occ[x:x+w,y:y+d].any()
def best(x,y,w,d,n=5):
    if free(x,y,w,d): return x,y,w,d
    o=occ[x:x+w,y:y+d]; b=None; m=0
    for x0 in range(0,w-n+1):
        for x1 in range(x0+n,w+1):
            r=~o[x0:x1].any(0); d_=np.diff(np.r_[0,r.astype(int),0])
            for p,q in zip(np.nonzero(d_==1)[0],np.nonzero(d_==-1)[0]):
                if q-p>=max(6,n) and (q-p)*(x1-x0)>m: m=(q-p)*(x1-x0); b=(x+x0,y+p,x1-x0,q-p)
    return b
built=np.zeros((NX,NY),bool); nh=0
def place(x,y,w,d,rot,kind=None):
    global nh
    if x<2 or y<2 or x+w>NX-2 or y+d>NY-2: return
    a,b=(w,d) if rot%2==0 else (d,w); k=kind or zone(x+w/2,y+d/2)
    if k=='modern' and min(a,b)<12: k='tube'
    if k=='french' and min(a,b)<9: k='tube'
    B=np.rot90(house(a,b,k),rot,(0,1)); v=V[x-1:x-1+B.shape[0],y-1:y-1+B.shape[1],GL_:GL_+B.shape[2]]; m=(B>0)&(v==0); v[m]=B[m]; occ[x:x+w,y:y+d]=True; built[x:x+w,y:y+d]=True; nh+=1
# both sides of the train street first
for sx_,rot in((-1,1),(1,3)):
    y=6
    while y<392:
        w=int(ch([5,6,6,7])); d=int(rng.integers(12,17)); x=int(436-6.5-d) if sx_<0 else 443
        if free(x,y,d,w): place(x,y,d,w,rot,'tube'); y+=w
        else: y+=1
LOTS=dict(alt=[5,5,6,6,7],tube=[5,6,6,7,8],french=[14,16,18,20,12],modern=[18,20,24],rural=[9,10,12]); yard=np.zeros((NX,NY),bool); field=np.zeros((NX,NY),bool)
for x0,x1,y0,y1 in bl:
    w,d=x1-x0,y1-y0; o=occ[x0:x1,y0:y1]; k=zone((x0+x1)/2,(y0+y1)/2)
    if o.all(): continue
    if k=='rural' and (rng.random()<.66 or RD[(x0+x1)//2,(y0+y1)//2]<70): field[x0:x1,y0:y1]=~o; occ[x0:x1,y0:y1]=True; continue
    yard[x0:x1,y0:y1]=~o; dp={'alt':20,'tube':19,'french':17,'modern':20,'rural':10}[k]; dp=min(dp,(d-(0 if k in('alt','tube') else 4))//2)
    for a,b,rot in((y0,y0+dp,0),(y1-dp,y1,2)):
        x=x0+(k=='french')
        while x<x1-4:
            lw=int(ch(LOTS[k])); mn=5 if k in('alt','tube') else 9; lw=lw if x1-x-lw>=mn else x1-x; q=best(x,a,min(lw,x1-x),b-a,mn)
            if q: place(*q,rot,k)
            x+=lw+(0 if k in('alt','tube') and rng.random()<.96 else 2+int(k in('modern','rural'))*3)
for y in range(3,NY-12,2): # gaps
    for x in range(3,NX-12,2):
        if not occ[x+4,y+4] and free(x,y,8,10) and not yard[x+4,y+4]: place(x,y,int(ch([6,7])),10,int(ch([0,2])),None)
yard&=~occ; print('houses',nh,'built',round(built.mean(),3),'lot',lot())
# ---- the solid ground
fk=cell(1,3); terr=((X.astype(int)//14+Y.astype(int)//11)%3); fedge=(X.astype(int)%14==0)|(Y.astype(int)%11==0); fr_=field|isle; K[fr_]=np.where(fedge,EARTH,np.asarray(RICE,np.uint8)[terr])[fr_]
WLL=U(WL); RWL=U(W) # surface of the lakes and of the river
# The water has a depth: thin blades of a second tone become rarer or more frequent towards the shore. The river is reddish brown, darker in the middle and sandy at its banks; the lakes are jade
dep=np.clip(1-RD/HW,0,1); b1,b2=blades(41,16),blades(42,16); rtop=np.where(b1<1.1*np.clip(1-dep*5,0,1),RIVER[1],np.where(b2<.16*dep,RIVER[2],RIVER[0]))
far=np.minimum(inset(LAKES&~isl_t,40)/np.where(HK|TB,26.,40.),1); ltop=np.where(b1<np.clip((far-.12)*2.2,0,1),LAKE[2],LAKE[0])
for l in range(GL_):
    c=np.full((NX,NY),SOIL,np.uint8)
    if l==GL_-1: c=K.copy()
    elif l>=GL_-4: c[:]=CONC2
    c[bank]=QUAY if l<GL_-1 else PLAZA3
    if l<RWL: c[water]=rtop[water] if l==RWL-1 else RIVER[0]
    else: c[water]=0
    if l<WLL: c[LAKES]=ltop[LAKES] if l==WLL-1 else LAKE[0]
    else: c[LAKES]=0
    keep=V[:,:,l]>0; V[:,:,l]=np.where(keep,V[:,:,l],c)
rice=fr_&~fedge&((X.astype(int)+Y.astype(int))%2==0)&(terr!=1); V[rice,GL_]=RICE[2]
# ---- viaduct and railway
I,J=np.nonzero((LD<5)&~((X>640)&(X<980)))
MUR=PAST+SIGN+BLOS
for i,j in zip(I,J): # all in layers
    h=RZ[i,j]; l=GL_+h; bed=TRUNK if int(LS[i,j])%3==0 and LD[i,j]<2.6 else GRAVEL
    if h>0:
        s=LS[i,j]%16; hole=h>10 and s<9
        lo=GL_+int((h-5)*math.sqrt(max(0,1-((s-4.5)/4.5)**2))) if hole else GL_
        V[i,j,GL_:l]=0; V[i,j,lo:l]=STONE
        if LD[i,j]>4.1: V[i,j,l:l+2]=STONE2
        if LD[i,j]>4.1 and not hole: V[i,j,GL_+1:GL_+9]=MUR[int(LS[i,j]//2)%len(MUR)]
    if LD[i,j]<=4.1 or h==0:
        if h>0 or LD[i,j]<3.4: V[i,j,l-1]=bed
        if 1<LD[i,j]<2: V[i,j,l]=RAIL
# ---- the Long Bien bridge with its iron humps
yb=520; pier=[668+k*38 for k in range(9)]
def hump(x): d=min(abs(x-p) for p in pier); return 18+int(20*max(0,1-d/19)**1.25) # all of the bridge in layers. The ribs in the deck move the joints of its middle layer, which otherwise lie above those of the lowest one
B=HDL
for x in range(640,980):
    d=min(abs(x-p) for p in pier); V[x,yb-10:yb+10,B-3:B]=IRON2; V[x,yb-10:yb+10,B-2]=IRON if x%12==5 else IRON2; V[x,yb-10:yb+10,B-1]=np.where(abs(np.arange(-10,10)+.5)>5,ASPH[0],GRAVEL)
    if x%3==0: V[x,yb-3:yb+3,B-1]=TRUNK
    V[x,[yb-2,yb+1],B]=RAIL; V[x,[yb-10,yb+9],B]=IRON; V[x,[yb-10,yb+9],B+2]=IRON
    if x%4==0: V[x,[yb-10,yb+9],B+1]=IRON
    if d<3: V[x,yb-10:yb+10,0:B-3]=STONE # as wide as the deck: two rows of it lie beyond the border of a field, where no brick reaches over
    elif d<5: V[x,yb-8:yb+8,B-5:B-3]=STONE2
    h=hump(x); h2=hump(min(979,x+1)); a,b=min(h,h2),max(h,h2)
    for j in(yb-5,yb+4):
        V[x,j,B:B+3]=IRON; V[x,j,B+a-1:B+b+2]=IRON
        if (x-pier[0])%6==0: V[x,j,B:B+h]=IRON2
    if d<1 or (h>24 and (x-pier[0])%6==0): V[x,yb-5:yb+5,B+h-1:B+h+1]=IRON
for k in range(640,974,6):
    if (k-pier[0])%6: k+=6-(k-pier[0])%6
    if k+6<979:
        for j in(yb-5,yb+4):
            u=((k-pier[0])//6)%2; t=B+min(hump(k+6),hump(k))-1.5; draw3(V,(k+.5,j+.5,B+1.5 if u else t),(k+6.5,j+.5,t if u else B+1.5),IRON,False)
# ---- the Nhat Tan bridge: five towers, cables like a fan
yn=688; r_=np.nonzero(RD[:,yn]<HW[:,yn]+16)[0]; nx0,nx1=int(r_.min())-6,int(r_.max())+6; zn=GL_+9; PY=[nx0+int((nx1-nx0)*(k+.5)/5) for k in range(5)]; PCOL=[C(123),C(191),C(15),C(10),C(321)] # all of it in layers
V[nx0-26:nx1+26,yn-9:yn+9,GL_:GL_+126]=0; occ[nx0-26:nx1+26,yn-9:yn+9]=True
for x in range(nx0-26,nx1+26):
    if x<0 or x>=NX: continue
    zd=zn-max(0,(nx0-x),(x-nx1+1))*5//16; zd=max(GL_,zd); V[x,yn-8:yn+8,(zn-4 if nx0<=x<nx1 else GL_-1):zd]=CONC; V[x,yn-8:yn+8,zd-1]=ASPH[0]; V[x,[yn-8,yn+7],zd:zd+2]=WHITE; V[x,yn-1:yn+1,zd-1]=MARK if x%6<3 else ASPH[0]
for p,c in zip(PY,PCOL):
    V[p-2:p+3,yn-8:yn+8,0:zn-1]=CONC
    for l in range(zn,zn+92):
        t=(l-zn)/92; o=8.5*max(0,1-t/.62) if t<.62 else 0; a=int(round(o))
        V[p-1:p+2,yn-1-a-(1 if t<.62 else 0):yn-a+1-(1 if a else 0),l]=c; V[p-1:p+2,yn+a:yn+a+2,l]=c
    V[p:p+1,yn,zn+92:zn+95]=REDL
    for k in range(1,6):
        for s in(-1,1): 
            for u in(-8,7): draw3(V,(p+s*(3*k)+.5,yn+u+.5,zn+2.5),(p+s*1.6+.5,yn+(.5 if u>0 else -.5),zn+48+k*7.5),LIT3,False)
# ---- the mosaic wall along the dyke
mw=(abs(RD-(HW+12.5))<1)&~east&~box(640,980,500,540)&(abs(Y-yn)>12)
I,J=np.nonzero(mw); pat=noise(5,77); 
for i,j in zip(I,J):
    if V[i,j,GL_]: continue
    for l in range(10): V[i,j,GL_+l]=MUR[int(pat[i,j]*9+math.sin(RS[i,j]/6+l*.4)*3+l*2//5)%len(MUR)]
# ---- what the town puts on its streets
clear=lambda i,j,z,r=1,h=6: not V[i-r:i+r+1,j-r:j+r+1,Z(z,z+h)].any() and V[i-r:i+r+1,j-r:j+r+1,U(z-1)].all()
drive=np.isin(K,ASPH+[MARK])&~water&~LAKES; nc=nm=0
def person(i,j,l,c=None): # from layer l on: body 3, head 1, hair or a hat of straw 1
    V[i,j,l:l+3]=c or ch(CLO+PAST[:4]); V[i,j,l+3]=SKIN; h=rng.random()
    if h<.1 and i%128 not in(0,127) and j%128 not in(0,127) and not V[i-1:i+2,j-1:j+2,l+4:l+6].any(): V[i:i+2,j:j+2,l+4]=HAT
    else: V[i,j,l+4]=HAT if h<.3 else ch(HAIR[:2])
def ride(i,j,ew,p=.5):
    global nc,nm
    if 535<i<706 and (380<=j<=384 or 387<=j<=390): return # free lanes for those that move
    if i<3 or j<3 or i>NX-12 or j>NY-12 or not drive[i,j]: return
    if rng.random()<.12:
        l,w=(4,2) if ew else (2,4)
        if drive[i:i+l,j:j+w].all() and not V[i-1:i+l+1,j-1:j+w+1,Z(G,G+5)].any(): car(i,j,GL_,ew,C(10) if rng.random()<.3 else None); nc+=1
        return
    l,w=(3,1) if ew else (1,3)
    if rng.random()<p and drive[i:i+l,j:j+w].all() and not V[i-1:i+l+1,j:j+w,Z(G,G+5)].any() and not V[i:i+l,j-1:j+w+1,Z(G,G+5)].any(): moped(V,i,j,GL_,ew); nm+=1
for x0,x1,y0,y1,ew in SEG:
    n=(y1-y0) if ew else (x1-x0); p=.6 if zone(x0,y0)=='alt' else .42 if zone(x0,y0)!='rural' else .1
    for a in range((x0 if ew else y0)+2,(x1 if ew else y1)-5,5):
        for u in range(1,n-1,2): ride(a+u%3,y0+u,1,p) if ew else ride(x0+u,a+u%3,0,p)
for pts in ROADS:
    p=np.array(pts,float); l=np.r_[0,np.cumsum(np.hypot(*np.diff(p,axis=0).T))]
    for a in np.arange(5,l[-1]-3,5):
        x,y=np.interp(a,l,p[:,0]),np.interp(a,l,p[:,1]); x2,y2=np.interp(a+2,l,p[:,0]),np.interp(a+2,l,p[:,1]); ux,uy=x2-x,y2-y; n=math.hypot(ux,uy) or 1; ew=abs(ux)>abs(uy)
        for s in(-3.6,-1.8,1.8,3.6): ride(int(x-uy/n*s),int(y+ux/n*s),int(ew),.55)
for x in range(644,974,6): # mopeds on the bridge
    for j in(yb-8,yb+7):
        if rng.random()<.6: moped(V,x,j,HDL,1); nm+=1
for x in range(nx0-20,nx1+16,7):
    for j in(yn-5,yn+4):
        if nx0<x<nx1 and rng.random()<.6: car(x,j,zn,1); nc+=1
print('cars',nc,'mopeds',nm,'lot',lot())
# ---- poles with tangled wires in the old town
np_=0; poles=[]
def pole(i,j):
    if 4<i<NX-5 and 4<j<NY-5 and clear(i,j,G,0,16) and sm[i,j] and not drive[i,j] and not wet[i,j] and not rail[i,j]: V[i,j,Z(G,G+17)]=CONC2; V[i,j,Z(G+13,G+16)]=BLACK; return True
for x0,x1,y0,y1,ew in SEG:
    if zone(x0,y0) not in('alt','tube') or (y1-y0 if ew else x1-x0)>9: continue
    last=None
    for a in range((x0 if ew else y0)+2,(x1 if ew else y1),13):
        i,j=(a,y0) if ew else (x0,a)
        if pole(i,j):
            np_+=1
            if last and abs(i-last[0])+abs(j-last[1])<15:
                for dz in(16,19): m=((i+last[0])/2+.5,(j+last[1])/2+.5,GL_+dz-1.4); draw3(V,(last[0]+.5,last[1]+.5,GL_+dz+.5),m,BLACK,False); draw3(V,m,(i+.5,j+.5,GL_+dz+.5),BLACK,False)
            last=(i,j)
        else: last=None
print('poles',np_,'lot',lot())
# ---- lamps round the lake
lp=np.zeros((NX,NY),bool)
for i,j in zip(*np.nonzero((grow8(HK,3)&~grow8(HK,2)&~isl_n)|(grow8(TB,3)&~grow8(TB,2)))):
    if not lp[i-7:i+8,j-7:j+8].any() and clear(i,j,G,0,10): lp[i,j]=True; V[i,j,Z(G,G+7)]=DARK; V[i,j,Z(G+7,G+9)]=ch(LANT)
# ---- trees
nt=0; used=np.zeros((NX,NY),bool)
def plant(i,j,r=None,h=None,c=None):
    global nt
    if not(5<=i%128<=122 and 5<=j%128<=122) or used[i-3:i+4,j-3:j+4].any() or V[i,j,Z(G,G+14)].any() or V[i-3:i+4,j-3:j+4,Z(G+4,G+15)].any() or not V[i,j,U(G-1)] or LD[i,j]<8 or drive[i,j]: return
    used[i,j]=True; nt+=1; tree(i,j,GL_,r or rng.uniform(2.3,3.4),h or U(rng.integers(5,9)),c or (ch(BLOS) if rng.random()<.14 else None))
lawn=np.isin(K,GRASS); okp=np.zeros((NX,NY),bool)
for n in('palast','zitadelle','literatur','fahne'): x0,x1,y0,y1=plots[n]; okp[x0+3:x1-3,y0+3:y1-3]=True
okp[372:384]=False; bad=box(250,318,330,520)
I,J=np.nonzero(((park|yard|okp)&lawn|((K==WALK)&~drive&(cell(1,5)<.10)&~prom)|(isle|field)&(cell(1,6)<.006))&(X>6)&(Y>6)&(X<NX-7)&(Y<NY-7)&~water&~LAKES&~bad)
for k in rng.permutation(len(I)):
    if rng.random()<.6: plant(int(I[k]),int(J[k]))
def palm(i,j):
    global nt
    if clear(i,j,G,1,20) and not V[i-3:i+4,j-3:j+4,Z(G+10,G+16)].any() and 5<=i%128<=122 and 5<=j%128<=122: V[i,j,Z(G,G+12)]=TRUNK; V[i-3:i+3,j,Z(G+12)]=TREE[1]; V[i,j-3:j+3,Z(G+13)]=TREE[2]; nt+=1
for y in range(334,518,12): palm(271,y); palm(315,y)
for y in range(566,760,12): palm(int(268+(y-650)*.12),y); palm(int(285+(y-650)*.12),y)
print('trees',nt,'lot',lot())
for i,j in zip(*np.nonzero((park|okp)&lawn&(cell(1,8)<.05))):
    if V[i,j,U(G)]==0 and V[i,j,U(G-1)]>0: V[i,j,Z(G)]=ch(FLOW)
for i,j in zip(*np.nonzero((WEST|TB)&(noise(18,21)>.62)&(cell(1,31)<.10))): # lotus
    if 1<i<NX-2 and 1<j<NY-2 and not V[i-1:i+2,j-1:j+2,U(WL)].any() and (WEST|TB)[i-1:i+2,j-1:j+2].all(): V[i:i+2,j:j+2,WLL]=LEAF; (rng.random()<.45) and V[i,j,WLL+1:WLL+2].fill(LOT)
# ---- stalls, soup kitchens with little stools, flower bicycles
def stall(i,j):
    if not clear(i+2,j+1,G,3,8) or drive[i:i+5,j:j+4].any(): return 0
    for a,b in((0,0),(4,0),(0,3),(4,3)): V[i+a,j+b,Z(G,G+6)]=WOOD
    V[i:i+5,j:j+4,Z(G+6)]=ch(SUN+LANT[:1]); V[i+1:i+4,j,Z(G,G+2)]=WOOD; V[i+1:i+4,j,Z(G+2)]=ch(FLOW+[CLO[6],CLO[3]]); person(i+2,j+2,GL_,ch(CLO)); return 1
def soup(i,j):
    if not clear(i,j,G,2,7) or drive[i-2:i+3,j-2:j+3].any(): return 0
    V[i,j,Z(G,G+2)]=ch([CLO[1],RED,WHITE]); 
    for a,b in((-1,0),(1,0),(0,-1),(0,1)):
        if rng.random()<.75: V[i+a,j+b,GL_]=ch([RED,CLO[1]]); V[i+a,j+b,GL_+1:GL_+3]=ch(CLO+PAST[:4]); V[i+a,j+b,GL_+3]=SKIN; V[i+a,j+b,GL_+4]=ch(HAIR[:2])
    return 1
ns=0; near=grow8(HK,14)|box(446,760,326,590)
for _ in range(16000):
    i,j=int(rng.integers(6,NX-8)),int(rng.integers(6,NY-8))
    if not wet[i,j] and not rail[i,j] and not LAKES[i,j] and (near[i,j] or rng.random()<.35) and K[i,j] in(WALK,PLAZA,PLAZA2,COBB[0],COBB[1]) and not isl_q[i,j]: ns+=(stall if rng.random()<.3 else soup)(i,j)
for y in range(10,392,5): # coffee on the train street, hands on the wall
    for x in(431,440):
        if rng.random()<.75 and not V[x-0:x+1,y:y+2,Z(G,G+6)].any(): V[x,y,GL_]=ch([RED,CLO[1]]); V[x,y,GL_+1:GL_+3]=ch(CLO); V[x,y,GL_+3]=SKIN; V[x,y,GL_+4]=ch(HAIR); V[x,y+1,GL_]=WOOD; ns+=1
for y in range(14,392,11): # lanterns across the rails
    z=G+15; ok=not V[430:442,y,Z(G+12,G+19)].any()
    if ok and V[428,y,U(z)] and V[443,y,U(z)]:
        V[429:443,y,Z(z,z+2)]=DARK
        for x in(431,434,437,440): V[x,y,Z(z-1)]=ch(LANT); V[x,y,Z(z)]=ch(LANT)
print('stalls',ns,'lot',lot())
place_ok=((np.isin(K,[WALK,PLAZA,PLAZA2,PLAZA3,BRK]+COBB)&~occ*0==0)&np.isin(K,[WALK,PLAZA,PLAZA2,PLAZA3,BRK]+COBB)|(park|okp)&(cell(1,12)<.15)|field&(cell(1,13)<.02)|isle&(cell(1,14)<.02))&~water&~LAKES&~built&~rail&~np.isin(K,LAKE)&~(bad&(X>268)); w_=np.where(grow8(HK,12)|box(446,760,326,590),2.2,1.)*place_ok; I,J=np.nonzero(w_>0); p=w_[I,J]; ppl=0; crowd=np.zeros((NX,NY),bool)
for k in rng.choice(len(I),min(90000,len(I)//2),replace=False,p=p/p.sum()):
    i,j=int(I[k]),int(J[k])
    if 2<i<NX-3 and 2<j<NY-3 and V[i,j,U(G-1)] and not V[i,j,Z(G,G+5)].any() and not V[i-1:i+2,j,Z(G,G+4)].any() and not V[i,j-1:j+2,Z(G,G+4)].any() and not (crowd[i-1:i+2,j-1:j+2].any() or crowd[i-2:i+3,j-2:j+3].sum()>1): person(i,j,GL_); crowd[i,j]=True; ppl+=1
    if ppl>=8000: break
print('people',ppl,'lot',lot())
for i in range(24): # visitors on the red bridge
    if i%3==1: x,y=660+i,263+(i%2)*2; l=int(np.nonzero(V[x,y])[0].max())+1; (V[x,y,l-1]==RED) and person(x,y,l)
