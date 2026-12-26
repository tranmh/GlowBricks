# Washington from OpenStreetMap and the Terrarium elevation tiles.
# The heights were first drawn in half cells and are still written like that: U turns such a height into layers (2.5 to a cell). V[x,y,z] speaks in half cells, too (see Half), A is the same
# space in layers. Levels are turned, never thicknesses, so that what touched still touches, and every test for free space gives the answer it always gave: all trees, cars and people keep their places.
# Round and sloping things, windows and the ground are written in layers; those lines say A or putl.
from geo import *
import re,time
T0=time.time(); NZ=128; WL=3; PAL=[None]; rng=np.random.default_rng(1791)
U=lambda h:int(math.floor(h*1.25+.5)); UA=lambda h:np.floor(np.asarray(h)*1.25+.5).astype(int); NL=U(NZ); A=np.zeros((NX,NY,NL),np.uint8)
class Half: # one half cell is one or two layers
    def key(self,k): *a,z=k; return (*a,slice(U(z.start or 0),NL if z.stop is None else U(z.stop)) if isinstance(z,slice) else slice(U(z),U(z+1)))
    def __setitem__(self,k,c): A[self.key(k)]=c
    def __getitem__(self,k): return A[self.key(k)]
V=Half()
def C(c,glow=0,light=None,stud=0,fx=None): # an LDraw code, or several that take turns from layer to layer; how bright, the free colour of the light
    k=dict(color=c)
    if glow:k['glow']=glow; k['glowColor']=light
    if fx:k['effect']=fx
    if stud:k['stud']=1
    if k not in PAL:PAL.append(k)
    return PAL.index(k)
hl=lambda m:max(1,int(round(m*2/M)))
blades=lambda seed,l=8:(lambda r:r.random((NX,NY//l+3))[X.astype(int),(Y.astype(int)+r.integers(0,l,NX)[X.astype(int)])//l])(np.random.default_rng(seed)); blade=blades(41); blade2=blades(42)
def pick(n,p): # a tone may be a mixture (tuple) of colours: blades, 1 wide and 8 long
    i=np.clip((n*len(p)).astype(int),0,len(p)-1)
    if not any(isinstance(t,tuple) for t in p): return np.asarray(p,np.uint8)[i]
    o=np.zeros(i.shape,np.uint8)
    for j,t in enumerate(p): m=i==j; o[m]=np.asarray(t,np.uint8)[(blade[m]*len(t)).astype(int)] if isinstance(t,tuple) else t
    return o
tag=lambda e:e.get('tags',{})
def num(s):
    s=str(s); v=re.match(r"[\d.]+",s); v=float(v[0]) if v else 0; return v*.3048 if "'" in s or 'ft' in s else v
def areas(f):
    o=[];h=[]
    for e in AREA:
        if f(tag(e)): a,b=shape(e); o+=a; h+=b
    return paint(o,h)
# ---- water and ground heights
water=np.zeros((NX,NY),bool)
for e in AREA:
    t=tag(e)
    if (t.get('natural')=='water' or t.get('leisure')=='swimming_pool' or t.get('amenity')=='fountain') and t.get('layer')!='-1': a,b=shape(e); water|=paint(a,b)
river=np.zeros((NX,NY),bool)
for e in AREA:
    if e['id'] in(1858408,5991610,26755238,359559): a,b=shape(e); river|=paint(a,b)
D=blur(dem(),2); L=WL+1+np.round(np.clip(D-1.2,0,None)*2/M).astype(int); L=np.minimum(L,WL+26); L[river]=WL
P=dict(monument=(-77.03524,38.88948,14),lincoln=(-77.05013,38.88927,15),jefferson=(-77.0365,38.88140,13),white=(-77.03654,38.89767,13),capitol=(-77.00905,38.88981,22))
XY={k:tuple(int(v) for v in cell(a,b)) for k,(a,b,_) in P.items()}; G={}
for k,(a,b,r) in P.items():
    x,y=XY[k]; m=(abs(X-x)<r)&(abs(Y-y)<(r if k!='capitol' else 40))&~river; G[k]=int(np.median(L[x-3:x+4,y-3:y+4])); G[k]=max(G[k],WL+3); L[m]=G[k]
print('ground',G,'max',L.max())
pool=water&~river # pools lie level with the lowest ground around them
def flat(m):
    lab=np.zeros(m.shape,int); n=0
    for i,j in zip(*np.nonzero(m)):
        if lab[i,j]: continue
        n+=1; st=[(i,j)]; lab[i,j]=n; cs=[]
        while st:
            a,b=st.pop(); cs.append((a,b))
            for u,v in((a+1,b),(a-1,b),(a,b+1),(a,b-1)):
                if 0<=u<NX and 0<=v<NY and m[u,v] and not lab[u,v]: lab[u,v]=n; st.append((u,v))
        I,J=np.array(cs).T; z=int(np.percentile(L[I,J],20)); L[I,J]=z
flat(pool)
# ---- what is on the ground
n9,n4,n25=noise(9,1),noise(3,2),noise(25,3)
g_,d_,m_=C(10,stud=1),C(2,stud=1),C(74,stud=1); GRASS=[g_,g_,(*[g_]*11,m_)]; PARK=[(*[g_]*5,d_),(*[g_]*8,d_)]
PAVE=[C(503)]; WALK=C(19); ASPH=C(72); ASPH_S=C(72,stud=1); LINE=C(18); LOT=C(7); RAIL=C(370); DIRT=C(86,stud=1)
DEEP,SHORE=C(1),C(321); POOL=C(322,.08,'#58b4dc'); MARB=C(15); FLOW=[C(c,stud=1) for c in(353,14,15,30)]
K=pick(n25*.7+n9*.3,PAVE)
green=areas(lambda t:t.get('landuse') in('grass','forest','meadow','recreation_ground','village_green','religious') or t.get('leisure') in('park','garden','pitch','golf_course') or t.get('natural') in('wood','scrub','grass'))
wood=areas(lambda t:t.get('natural') in('wood','scrub') or t.get('landuse')=='forest'); lawn=areas(lambda t:t.get('landuse')=='grass' or t.get('leisure')=='garden')
K[green]=pick(n9*.8+n25*.2,GRASS)[green]; K[wood]=pick(n4,PARK)[wood]
K[areas(lambda t:t.get('amenity')=='parking' and t.get('parking') in(None,'surface') and t.get('layer')!='-1')]=LOT
K[areas(lambda t:t.get('leisure')=='pitch' and t.get('sport') in('tennis','basketball'))]=C(378)
bed=areas(lambda t:t.get('landuse')=='flowerbed'); K[bed]=pick(rng.random((NX,NY)),FLOW)[bed]
def ways(f): return [pts(e['geometry']) for e in ROAD if e.get('geometry') and f(tag(e))]
ok=lambda t:not(t.get('tunnel') not in(None,'no') or str(t.get('layer','0')).startswith('-') or t.get('indoor')=='yes')
buf=lambda f,w:paint(ways(f),line=1,width=w); hw=lambda *k:(lambda t:t.get('highway') in k and ok(t))
foot=buf(hw('footway','path','cycleway','pedestrian','steps'),1); road=buf(hw('primary','trunk','motorway'),6)|buf(hw('secondary'),5)|buf(hw('tertiary','motorway_link','trunk_link','primary_link'),4)|buf(hw('residential','unclassified','secondary_link','tertiary_link','living_street'),3)|buf(hw('service'),1)
rail=buf(lambda t:t.get('railway')=='rail' and ok(t),2)
land=~water; K[foot&land&green]=WALK; K[areas(lambda t:t.get('man_made')=='pier')&land]=C(84); K[rail&land]=RAIL; K[road&land]=ASPH
mid=buf(hw('primary','secondary','trunk'),1)&road&((np.floor((X+Y)/3)%2)==0); K[mid&land]=LINE
K[water]=POOL; far=np.zeros((NX,NY)); q=river # the river: azure at the banks, blue far out, blades of both only in a band between
for _ in range(60): q=~grow(~q); far+=q
far+=16*(n25-.5)+6*(n9-.5); K[river]=np.where(blade2<np.clip((far-8)/28,0,1),DEEP,SHORE)[river]
# bridges over water: a deck on piers, and the banks are raised to it
isb=lambda t:t.get('bridge') not in(None,'no') and ok(t)
deck=(buf(lambda t:isb(t) and t.get('highway') in('primary','trunk','motorway','secondary'),7)|buf(lambda t:isb(t) and t.get('highway') in('tertiary','motorway_link','trunk_link','primary_link'),5)|buf(lambda t:isb(t) and 'highway' in t,2)|buf(lambda t:isb(t) and t.get('railway') in('rail','subway'),3))&grow(river,2)&(river|road|rail|foot)
near=grow(deck,4)&~river; L[near]=np.maximum(L[near],WL+3); DZ=WL+4
# ---- shell of the ground: three layers and down to the neighbours, on pillars
UL=UA(L); p=np.pad(L,1,mode='edge'); lo=np.minimum(np.minimum(p[2:,1:-1],p[:-2,1:-1]),np.minimum(p[1:-1,2:],p[1:-1,:-2])); bot=np.clip(UA(np.minimum(lo,L))-2,0,None); step=lo<L
xi,yi=X.astype(int),Y.astype(int); bot[(xi%128%14<2)&(yi%128%14<2)]=0; rim=np.zeros((NX,NY),bool); rim[:2]=rim[-2:]=True; rim[:,:2]=rim[:,-2:]=True; bot[rim]=0
EARTH=[C(86),C(370)]
for z in range(int(UL.max())): # layers
    m=(z<UL)&(z>=bot); c=np.where((z==UL-1)|step&(z>=UA(L-1)),K,np.where(rim,EARTH[(z//6)%2],EARTH[0])); A[:,:,z][m]=c[m]
STONE=C(503)
I,J=np.nonzero(deck)
for i,j in zip(I,J):
    if river[i,j]:
        V[i,j,DZ-2]=STONE; V[i,j,DZ-1]=ASPH if road[i,j] else RAIL if rail[i,j] else WALK
        if (i%4==0 and j%4==0) or i%128 in(0,127) or j%128 in(0,127) or not(road[i,j] or rail[i,j]): V[i,j,WL-1:DZ-2]=STONE
busy=road|rail|foot|water|deck; bmask=np.zeros((NX,NY),bool); hollow=np.zeros((NX,NY),bool)
# ---- buildings from the map
WIN=C(272); WIN2=C(379); LIT=[C(18,.65,'#ffe0a0'),C(18,.5,'#ffd078')]; GLASS=[C([9,73]),C([321,73]),C(9)]
ROOFS=[C(71),C(71),C(503),C(72)]; MACHINE=C(7); RHOUSE=[C(72),C(422),C(378),C(8)]
OFF=[C(c) for c in([151,19],[503,19],[151,151,19],503,92,151,71,[19,19,151])]; HOUSE=[C(c) for c in([128,335],128,92,19,216,7,424,379)]; FED=[C([151,151,19]),C(503),C([151,503])]
FEDN=re.compile(r'Department|Internal Revenue|Environmental Pro|Archives|Treasury|Federal Trade|Federal Reserve|Senate Office|House Office|Interior|National Academy|Pharmacists|Constitution Hall|Red Cross|American States|Pan American|Whitten|Daly|Courthouse|Union Station|Postal Museum|Natural History|Gallery of Art|Supreme|Library of Congress|Trade Commission|Personnel|Mellon|Freer|Portrait|Reynolds|Yates|Engraving|Institute of Peace|Navy Medical')
SKIP=re.compile(r'^(United States Capitol|The White House|White House|Lincoln Memorial|Jefferson Memorial|Thomas Jefferson Memorial|Washington Monument)$')
SPEC={'National Museum of the American Latino':dict(h=12,w=[216,335]),'Smithsonian Institution Building':dict(h=20,w=[216,335]),'Hirshhorn Museum':dict(h=25,w=503,win=0),'National Museum of the American Indian':dict(h=30,w=19),'National Air and Space Museum':dict(h=25,w=15,glass=1),'Conservatory':dict(h=14,glass=2),'Capital One Arena':dict(h=32,w=71),'J. Edgar Hoover Building':dict(h=44,w=[19,503]),'Dwight D. Eisenhower Executive Office Building':dict(h=30,w=71),'Eisenhower Executive Office Building':dict(h=30,w=71),'East Wing National Gallery of Art':dict(h=30,w=[151,151,78],win=0),'National Museum of American History':dict(h=22,w=15),'United States National Archives':dict(h=32),'Washington Union Station':dict(h=24),'National Museum of Natural History':dict(h=24),'National Gallery of Art':dict(h=22,w=[151,151,78]),'Library of Congress, Thomas Jefferson Building':dict(h=26,w=151),'Embassy of Canada':dict(h=28,w=15),'Supreme Court of the United States':dict(h=17,w=15),'Museum of the Bible':dict(h=36,w=128),'United States Department of the Treasury':dict(h=24),'Capitol Power Plant':dict(h=24,w=[128,335])}
FOOT={}; stat=dict(b=0,cells=0)
def building(e):
    t=tag(e); name=t.get('name',''); part='building:part' in t and 'building' not in t
    if SKIP.search(name) or t.get('building')=='no' or t.get('location')=='underground' or str(t.get('layer','')).startswith('-') or e['id'] in DROP: return
    o,h_=shape(e); al=[q for p in o for q in p]
    if not al: return
    x0=int(min(a for a,_ in al))-2; y0=int(min(b for _,b in al))-2; x1=int(max(a for a,_ in al))+3; y1=int(max(b for _,b in al))+3
    if x1<3 or y1<3 or x0>NX-3 or y0>NY-3: return
    m=paint(o,h_,box=(x0,y0,x1-x0,y1-y0)); a0,b0,a1,b1=max(x0,0),max(y0,0),min(x1,NX),min(y1,NY); m=m[a0-x0:a1-x0,b0-y0:b1-y0]; bb=(slice(a0,a1),slice(b0,b1)); m=m&~nobuild[bb]
    a=int(m.sum()); 
    if a<2: return
    s=SPEC.get(name,{}); lon=LON+(x0+x1)/2*M/KX; lat=LAT+(y0+y1)/2*M/KY; r=int(e['id'])*2654435761%2**32/2**32; kind=t.get('building'); lv=num(t.get('building:levels',0)); fed=bool(FEDN.search(name))
    small=a<36 or kind in('house','semidetached_house','terrace'); town=lat>38.8935 and -77.048<lon<-77.0125
    if 'h' in s: h=s['h']
    elif 'height' in t and num(t['height'])>2: h=num(t['height'])
    elif lv: h=lv*(4.3 if fed else 3.6)+1
    elif kind in('roof','guardhouse','shed','service','garage','no'): h=4.5
    elif small: h=(9+r*4) if not town else 12+r*14
    elif town: h=26+r*14
    elif a>150: h=18+r*10
    else: h=11+r*7
    if kind=='roof' and a<200: return
    mh=num(t.get('min_height',0)); L_=L[bb]; g=int(np.median(L_[m])); z1=min(NZ-1,g+hl(h)); z0=int(L_[m].min())-1 if not mh else g+hl(mh)-1
    if z1<=z0+2: z1=z0+3
    house=small and not town and h<16; glass=s.get('glass',0) or (not fed and not house and 'w' not in s and r>.80 and h>20)
    w=C(s['w']) if 'w' in s else FED[int(r*3)] if fed else HOUSE[int(r*977)%8] if house or a<30 else OFF[int(r*991)%8]
    if white[bb][m].mean()>.5: w=MARB; fed=True; h=min(h,9); z1=min(z1,g+hl(h))
    q=np.pad(m,1); inner=~grow8(~q)[1:-1,1:-1]; wall=m&~inner; X_,Y_=xi[bb],yi[bb]; lit=np.random.default_rng(int(e['id'])%99991).random(997); roof=(RHOUSE if house else ROOFS)[int(r*389)%4]
    if name.startswith('Conserv'): roof=GLASS[2]
    k0,k1=U(z0),U(z1); k0=U(int(L_[m].min()))-1 if not mh else k0; kg=U(g) # from here on in layers: a storey is 5 or 4
    for z in range(k0,k1):
        up=z-kg; tall=h>12 and r<.93; per=6 if glass else 3 if fed or house else 5; f=wall if z<k1-2 else m; c=np.full(m.shape,w,np.uint8)
        if z==k1-1 and a>40 and not house: f=wall; c[:]=MARB if fed else w  # parapet around the roof, of marble on the offices of the state
        elif z>=k1-2: c[:]=roof; c[wall]=w if not house else roof
        elif z==k1-3 and a>40 and not house: f=m; c[inner]=roof
        elif s.get('win',1) and h>5 and up>0 and z<k1-(3 if a>40 else 2):
            if glass: c=np.where((X_+Y_)%6!=0,GLASS[(up//5)%2] if glass!=2 else GLASS[2],w); k=up%5!=0
            elif fed: c=np.where(((X_+Y_)%3==0)&(up>=2),WIN,w); k=up%5>=2
            elif house: c=np.where((X_+Y_)%3!=0,WIN,w); k=up%4==1
            else: c=np.where((X_+Y_)%5!=0,WIN if r<.6 else WIN2,w); k=up%4!=0 if tall else up%5 in(1,3)
            if not k and not(glass): c[:]=w
            if k: l=(lit[((X_+Y_)//per+31*(X_-Y_+900)//(9*31))%997]+(up//(4 if tall and not fed or house else 5))*.37)%1; c=np.where((c!=w)&(l<.33),LIT[int(r*7)%2],c)
        A[bb][:,:,z][f]=c[f]
        if z>kg and not mh: v=A[bb][:,:,z]; v[m&~f]=0
    if a>110 and not s and not house and not part: # machines on the roof
        for _ in range(min(6,1+a//260)):
            I,J=np.nonzero(inner); k=int(rng.integers(len(I))); i,j=I[k],J[k]; q=inner[i:i+4,j:j+3]
            if q.shape==(4,3) and q.all(): A[bb][i:i+4,j:j+3,k1-1:k1+2]=MACHINE
    if not mh: A[bb][inner&(UL[bb]-1>kg)&(A[bb][:,:,kg+1]==0),:kg+1]=0 # a floor that has lost its top holds nothing
    bmask[bb]|=m; q=inner
    for _ in range(2): q=~grow8(~q)
    hollow[bb]|=q; stat['b']+=1
    if name: FOOT[name]=(m,a0,b0,g,z1)
inb=lambda k,r,ry=None:(abs(X-XY[k][0]-.5)<=r)&(abs(Y-XY[k][1]-.5)<=(ry or r))
nobuild=inb('monument',9)|inb('lincoln',13)|((X>40)&(X<108)&(abs(Y-330)<22))|inb('jefferson',12)|inb('white',10,7)
x,y=523,395; nobuild|=(abs(X-x)<13)&(abs(Y-y)<13)
white=(abs(X-XY['white'][0])<45)&(abs(Y-XY['white'][1])<18)
DROP={66418809}
BLD.sort(key=lambda e:('building:part' in tag(e),num(tag(e).get('min_height',0)),num(tag(e).get('height',0))))
cap=[e for e in BLD if e['id']==66418809][0]
for e in BLD:
    c=e.get('bounds'); cx,cy=cell((c['minlon']+c['maxlon'])/2,(c['minlat']+c['maxlat'])/2)
    if 'building:part' in tag(e) and abs(cx-XY['capitol'][0])<24 and abs(cy-XY['capitol'][1])<40: continue
    building(e)
flat_=np.isin(np.arange(256),[*ROOFS,MACHINE]) # parts of a house that overlap leave a gap of one layer between two roofs, or under a machine: the upper one stands on the lower one
for z in range(3,NL-1): m=(A[:,:,z]==0)&flat_[A[:,:,z+1]]&flat_[A[:,:,z-1]]&bmask; A[:,:,z][m]=A[:,:,z+1][m]
print('buildings',stat['b'],round(time.time()-T0,1),'s')
exec(open(src('marks.py')).read())
# nothing under the empty inside of houses
free=np.take_along_axis(A,UL[:,:,None],2)[:,:,0]==0; hollow&=free
for _ in range(2): hollow&=~grow8(~hollow)
hollow&=~rim
for z in range(int(UL.max())): A[:,:,z][hollow&(z<UL)]=0
print('hollow',hollow.sum())
exec(open(src('items.py')).read())
