from geo import *
import re,time
T0=time.time(); NZ=128; WL=3; PAL=[None]; rng=np.random.default_rng(1791)
def C(c,glow=0,stud=0,fx=None):
    k=dict(color=c)
    if glow:k['glow']=glow
    if fx:k['effect']=fx
    if stud:k['stud']=1
    if k not in PAL:PAL.append(k)
    return PAL.index(k)
hl=lambda m:max(1,int(round(m*2/M)))
pick=lambda n,p:np.asarray(p,np.uint8)[np.clip((n*len(p)).astype(int),0,len(p)-1)]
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
GRASS=[C('#69a84b',stud=1),C('#5f9d43',stud=1),C('#76b457',stud=1)]; PARK=[C('#58963f',stud=1),C('#64a349',stud=1)]
PAVE=[C('#cbc6bb'),C('#c0bbb0')]; WALK=C('#dccfb2'); ASPH=C('#5a5f67'); ASPH_S=C('#5a5f67',stud=1); LINE=C('#f2dc8c'); LOT=C('#7b8087'); RAIL=C('#6c5a4c'); DIRT=C('#7a5b40',stud=1)
RIVER=[C('#2f78a8'),C('#3583b3'),C('#2b6f9e')]; POOL=C('#58b4dc',.08); MARB=C('#f5f2ea'); FLOW=[C(c,stud=1) for c in('#e8506a','#ffd84a','#ffffff','#c86fd0')]
K=pick(n25*.7+n9*.3,PAVE)
green=areas(lambda t:t.get('landuse') in('grass','forest','meadow','recreation_ground','village_green','religious') or t.get('leisure') in('park','garden','pitch','golf_course') or t.get('natural') in('wood','scrub','grass'))
wood=areas(lambda t:t.get('natural') in('wood','scrub') or t.get('landuse')=='forest'); lawn=areas(lambda t:t.get('landuse')=='grass' or t.get('leisure')=='garden')
K[green]=pick(n9*.8+n25*.2,GRASS)[green]; K[wood]=pick(n4,PARK)[wood]
K[areas(lambda t:t.get('amenity')=='parking' and t.get('parking') in(None,'surface') and t.get('layer')!='-1')]=LOT
K[areas(lambda t:t.get('leisure')=='pitch' and t.get('sport') in('tennis','basketball'))]=C('#4a8f86')
bed=areas(lambda t:t.get('landuse')=='flowerbed'); K[bed]=pick(rng.random((NX,NY)),FLOW)[bed]
def ways(f): return [pts(e['geometry']) for e in ROAD if e.get('geometry') and f(tag(e))]
ok=lambda t:not(t.get('tunnel') not in(None,'no') or str(t.get('layer','0')).startswith('-') or t.get('indoor')=='yes')
buf=lambda f,w:paint(ways(f),line=1,width=w); hw=lambda *k:(lambda t:t.get('highway') in k and ok(t))
foot=buf(hw('footway','path','cycleway','pedestrian','steps'),1); road=buf(hw('primary','trunk','motorway'),6)|buf(hw('secondary'),5)|buf(hw('tertiary','motorway_link','trunk_link','primary_link'),4)|buf(hw('residential','unclassified','secondary_link','tertiary_link','living_street'),3)|buf(hw('service'),1)
rail=buf(lambda t:t.get('railway')=='rail' and ok(t),2)
land=~water; K[foot&land&green]=WALK; K[areas(lambda t:t.get('man_made')=='pier')&land]=C('#a8794c'); K[rail&land]=RAIL; K[road&land]=ASPH
mid=buf(hw('primary','secondary','trunk'),1)&road&((np.floor((X+Y)/3)%2)==0); K[mid&land]=LINE
K[water]=POOL; K[river]=pick(n25*.6+n9*.4,RIVER)[river]
# bridges over water: a deck on piers, and the banks are raised to it
isb=lambda t:t.get('bridge') not in(None,'no') and ok(t)
deck=(buf(lambda t:isb(t) and t.get('highway') in('primary','trunk','motorway','secondary'),7)|buf(lambda t:isb(t) and t.get('highway') in('tertiary','motorway_link','trunk_link','primary_link'),5)|buf(lambda t:isb(t) and 'highway' in t,2)|buf(lambda t:isb(t) and t.get('railway') in('rail','subway'),3))&grow(river,2)&(river|road|rail|foot)
near=grow(deck,4)&~river; L[near]=np.maximum(L[near],WL+3); DZ=WL+4
# ---- shell of the ground: three layers and down to the neighbours, on pillars
V=np.zeros((NX,NY,NZ),np.uint8); p=np.pad(L,1,mode='edge'); lo=np.minimum(np.minimum(p[2:,1:-1],p[:-2,1:-1]),np.minimum(p[1:-1,2:],p[1:-1,:-2])); bot=np.clip(np.minimum(lo,L)-2,0,None)
xi,yi=X.astype(int),Y.astype(int); bot[(xi%128%14<2)&(yi%128%14<2)]=0; rim=np.zeros((NX,NY),bool); rim[:2]=rim[-2:]=True; rim[:,:2]=rim[:,-2:]=True; bot[rim]=0
EARTH=[C('#7a5f45'),C('#6a523b'),C('#8a6d50')]
for z in range(int(L.max())):
    m=(z<L)&(z>=bot); c=np.where(z==L-1,K,EARTH[(z//4)%3]); V[:,:,z][m]=c[m]
STONE=C('#d9d2c2')
I,J=np.nonzero(deck)
for i,j in zip(I,J):
    if river[i,j]:
        V[i,j,DZ-2]=STONE; V[i,j,DZ-1]=ASPH if road[i,j] else RAIL if rail[i,j] else WALK
        if (i%4==0 and j%4==0) or i%128 in(0,127) or j%128 in(0,127) or not(road[i,j] or rail[i,j]): V[i,j,WL-1:DZ-2]=STONE
busy=road|rail|foot|water|deck; bmask=np.zeros((NX,NY),bool); hollow=np.zeros((NX,NY),bool)
# ---- buildings from the map
WIN=C('#41596e'); WIN2=C('#5b7f98'); LIT=[C('#ffe0a0',.65),C('#ffd078',.5)]; GLASS=[C('#7fb0cc'),C('#6a9cba'),C('#94c0d6')]
ROOFS=[C('#a5a19a'),C('#8f9196'),C('#bdb8ae'),C('#7d8086')]; RHOUSE=[C('#5c6068'),C('#7b4a3c'),C('#6f7d74'),C('#48505a')]
OFF=[C(c) for c in('#d8cdb8','#c8b99c','#e2dccf','#b7b1a7','#b88d72','#cfd2d4','#a9adb0','#d3bfa0')]; HOUSE=[C(c) for c in('#9d5745','#b0705a','#c98f6e','#d9c4a2','#8a4c40','#a7b3b0','#d8b36a','#7e93a8')]; FED=[C('#ebe5d6'),C('#e2dac8'),C('#d9d2c2')]
FEDN=re.compile(r'Department|Internal Revenue|Environmental Pro|Archives|Treasury|Federal Trade|Federal Reserve|Senate Office|House Office|Interior|National Academy|Pharmacists|Constitution Hall|Red Cross|American States|Pan American|Whitten|Daly|Courthouse|Union Station|Postal Museum|Natural History|Gallery of Art|Supreme|Library of Congress|Trade Commission|Personnel|Mellon|Freer|Portrait|Reynolds|Yates|Engraving|Institute of Peace|Navy Medical')
SKIP=re.compile(r'^(United States Capitol|The White House|White House|Lincoln Memorial|Jefferson Memorial|Thomas Jefferson Memorial|Washington Monument)$')
SPEC={'National Museum of the American Latino':dict(h=12,w='#9c4a3c'),'Smithsonian Institution Building':dict(h=20,w='#9a4b3d'),'Hirshhorn Museum':dict(h=25,w='#cfc6b8',win=0),'National Museum of the American Indian':dict(h=30,w='#d9b98a'),'National Air and Space Museum':dict(h=25,w='#ece6da',glass=1),'Conservatory':dict(h=14,glass=2),'Capital One Arena':dict(h=32,w='#a8adb3'),'J. Edgar Hoover Building':dict(h=44,w='#c9b999'),'Dwight D. Eisenhower Executive Office Building':dict(h=30,w='#a9adb0'),'Eisenhower Executive Office Building':dict(h=30,w='#a9adb0'),'East Wing National Gallery of Art':dict(h=30,w='#e6d3c6',win=0),'National Museum of American History':dict(h=22,w='#efe9dd'),'United States National Archives':dict(h=32),'Washington Union Station':dict(h=24),'National Museum of Natural History':dict(h=24),'National Gallery of Art':dict(h=22,w='#f0dcd0'),'Library of Congress, Thomas Jefferson Building':dict(h=26,w='#d8d6cf'),'Embassy of Canada':dict(h=28,w='#f3f1ea'),'Supreme Court of the United States':dict(h=17,w='#fbf9f3'),'Museum of the Bible':dict(h=36,w='#a8674f'),'United States Department of the Treasury':dict(h=24),'Capitol Power Plant':dict(h=24,w='#a5604b')}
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
    for z in range(z0,z1):
        up=z-g; tall=h>12 and r<.93; per=6 if glass else 3 if fed or house else 5; f=wall if z<z1-2 else m; c=np.full(m.shape,w,np.uint8)
        if z==z1-1 and a>40 and not house: f=wall  # parapet around the roof
        elif z>=z1-2: c[:]=roof; c[wall]=w if not house else roof
        elif z==z1-3 and a>40 and not house: f=m; c[inner]=roof
        elif s.get('win',1) and h>5 and up>0 and z<z1-(3 if a>40 else 2):
            if glass: c=np.where((X_+Y_)%6!=0,GLASS[(up//4)%2] if glass!=2 else GLASS[2],w); k=up%4!=0
            elif fed: c=np.where(((X_+Y_)%3==0)&(up>=2),WIN,w); k=up%4 in(2,3)
            elif house: c=np.where((X_+Y_)%3!=0,WIN,w); k=up%3==1
            else: c=np.where((X_+Y_)%5!=0,WIN if r<.6 else WIN2,w); k=up%3!=0 if tall else up%2==1
            if not k and not(glass): c[:]=w
            if k: l=(lit[((X_+Y_)//per+31*(X_-Y_+900)//(9*31))%997]+(up//(3 if tall else 4 if glass else 2))*.37)%1; c=np.where((c!=w)&(l<.33),LIT[int(r*7)%2],c)
        V[bb][:,:,z][f]=c[f]
        if z>g and not mh: v=V[bb][:,:,z]; v[m&~f]=0
    if a>110 and not s and not house and not part: # machines on the roof
        for _ in range(min(6,1+a//260)):
            I,J=np.nonzero(inner); k=int(rng.integers(len(I))); i,j=I[k],J[k]; q=inner[i:i+4,j:j+3]
            if q.shape==(4,3) and q.all(): V[bb][i:i+4,j:j+3,z1-1:z1+1]=ROOFS[1]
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
print('buildings',stat['b'],round(time.time()-T0,1),'s')
exec(open('marks.py').read())
# nothing under the empty inside of houses
z=np.clip(L,0,NZ-1); free=np.take_along_axis(V,z[:,:,None],2)[:,:,0]==0; hollow&=free
for _ in range(2): hollow&=~grow8(~hollow)
hollow&=~rim
for z in range(int(L.max())): V[:,:,z][hollow&(z<L)]=0
print('hollow',hollow.sum())
import os
if os.path.exists('lost.json'): # ground that had come loose goes down to the bottom
    k=0
    for c,i,j,z in json.load(open('lost.json')):
        if z<L[i,j] or (z<=DZ and deck[i,j]):
            a=V[i:i+2,j:j+2,:z]; a[a==0]=EARTH[0] if not deck[i,j] else STONE; k+=1
    print('propped',k)
exec(open('items.py').read())
