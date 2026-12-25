# Niagara Falls from OpenStreetMap outlines and the Terrarium elevation tiles. 1.8 m per cell, heights 1.3 times.
from geo import *
import hashlib
VE=1.3; NZ=400; rng=np.random.default_rng(7); PAL=[None]
def C(c,glow=0,fx=None):
    k=dict(color=c); 
    if glow:k['glow']=glow
    if fx:k['effect']=fx
    if k not in PAL:PAL.append(k)
    return PAL.index(k)
lay=lambda m:np.round((np.asarray(m,float)-90)*VE*2/M).astype(int); hl=lambda m:int(round(m*VE*2/M))
def edt(m,R=260): # distance to the nearest cell of m, up to R
    n0,n1=m.shape; g=np.full(m.shape,1e6); d=np.full(n0,1e6)
    for j in range(n1): d=np.where(m[:,j],0,d+1); g[:,j]=d
    d=np.full(n0,1e6)
    for j in range(n1-1,-1,-1): d=np.where(m[:,j],0,d+1); g[:,j]=np.minimum(g[:,j],d)
    g=np.minimum(g,1e4)**2; o=g.copy()
    for k in range(1,R): o[k:]=np.minimum(o[k:],g[:-k]+k*k); o[:-k]=np.minimum(o[:-k],g[k:]+k*k)
    return np.sqrt(o)
def noise(s,seed,ani=1): # smooth, 0..1
    r=np.random.default_rng(seed).random((int(NX/s)+3,int(NY/(s*ani))+3)); a,b=X/s,Y/(s*ani); i,j=a.astype(int),b.astype(int); f,g=a-i,b-j; f=f*f*(3-2*f); g=g*g*(3-2*g)
    return (r[i,j]*(1-f)+r[i+1,j]*f)*(1-g)+(r[i,j+1]*(1-f)+r[i+1,j+1]*f)*g
def grow(m,n=1):
    for _ in range(n): p=np.pad(m,1); m=m|p[2:,1:-1]|p[:-2,1:-1]|p[1:-1,2:]|p[1:-1,:-2]
    return m
def shrink(m,n=1): return ~grow(~m,n)
W={e['id']:e for e in WATER}; way=lambda i:pts(W[i]['geometry'])
rv=np.zeros((NX,NY),bool)
for e in json.load(open('river.json'))['elements']: ms=e['members']; rv|=paint(rings([m for m in ms if m['role']=='outer']),rings([m for m in ms if m['role']=='inner']))
isl=paint([pts(e['geometry']) for e in WATER if e['type']=='way' and e.get('tags',{}).get('place')=='islet' and e['id']!=0]); rv&=~isl
# ---- the gorge: what the cliffs and the crests enclose
loops=paint([way(i) for i in(56539663,217355188,162157664)])|paint([way(i) for i in(56539663,217355188,162157664)],line=1)
wall=paint([way(i) for i in(80606049,162165150,197724736,1107419948,162157665)],line=1,width=2)
G=np.zeros((NX,NY),bool); x,y=[int(v) for v in cell(-79.0715,43.0860)]; G[x,y]=True; free=~wall|loops
stop=free&~loops
for _ in range(4000):
    n=grow(G)&stop
    if (n==G).all(): break
    G=n
print('gorge cells',G.sum(),'of',NX*NY,'reaches upper edge',G[:,-1].sum(),'lower',G[:,0].sum(),'left',G[0].sum(),'right',G[-1].sum())
G|=loops; G=shrink(grow(G,3),3); np.save('G.npy',G)
U=rv&~G; LOW=rv&G|loops&G
crest=U&grow(G); hs=crest&(Y<430); am=crest&(Y>=560)
dG=edt(G); dU=edt(U); dH,dA=edt(hs,400),edt(am,400); t=dH/(dH+dA+1e-6); level=152*(1-t)+155*t+np.minimum(np.minimum(dH,dA)*M*.012,9)
dW=edt(LOW&~loops); dC=edt(~G)
# ---- heights in metres and what is on top
DEM=dem(); H=np.zeros((NX,NY)); n8,n20,n3,n60=noise(8,1),noise(20,2),noise(3,3),noise(60,4); K=np.zeros((NX,NY),np.uint8)
GRASS=[C('#6aa84a'),C('#5f9c42'),C('#77b356')]; ROCK=[C('#8f8371'),C('#7d7262'),C('#a19580')]; PAVE=[C('#cfc8b8'),C('#c4bcaa')]; EARTH=[C('#7a5f45'),C('#6a523b')]
DEEP=[C('#1f6f78'),C('#2a828a'),C('#38959a')]; TEAL=[C('#2fa59a'),C('#46b8a8')]; FOAM=C('#ffffff'); FOAM2=C('#dff0f2'); POOL=[C('#1d7f78'),C('#23908a'),C('#2fa199'),C('#176d6a')]
FALL=[C('#ffffff',.2),C('#e6f4f6',.18),C('#c6e6ea',.15),C('#9ad3d6',.12)]; GREENLIP=C('#4fc0ae',.12); STRATA=[C('#9a8d79'),C('#857966'),C('#ab9f8a'),C('#6f6556')]; MIST=[C('#fbfdfd',.04),C('#e6f1f3',.04)]
pick=lambda n,p:np.asarray(p,np.uint8)[np.clip((n*len(p)).astype(int),0,len(p)-1)]
rnd=np.random.default_rng(3).random((NX//2+1,NY//4+1))[X.astype(int)//2,Y.astype(int)//4]
land=~G&~U; gc=np.random.default_rng(8).random((NX//4+1,NY//8+1))[X.astype(int)//4,Y.astype(int)//8]; H[land]=np.maximum(np.maximum(DEM,158),level+1.6)[land]; K[land]=pick(n8*.6+gc*.4,GRASS)[land]
H[U]=level[U]; near=np.minimum(dH,dA); rap=(n3*.6+noise(6,9,2)*.4>.70-.05*np.clip(near/150,0,1)+.10*(dH<16)); K[U]=np.where(rap,np.where(rnd<.6,FOAM,FOAM2),np.where(dH<22,pick(n8,TEAL),pick(n8*.7+n3*.3,DEEP)))[U]; H[U&rap&(near>8)]+=.7
dep=dC; slope=G&~LOW; f=np.clip(dW/(dW+dep+1e-6),0,1); H[slope]=(99.5+26*f**1.15+3*(n8-.5)+2*(n3-.5))[slope]; K[slope]=np.where(n8+.3*rnd>.62,pick(rnd,ROCK),pick(rnd,GRASS))[slope]
H[LOW]=98; streak=noise(5,11,3)*.55+noise(14,12,2)*.45; dF=np.minimum(edt(hs,400),dA); foam=streak>.56+.22*np.clip(dF/330,0,1); K[LOW]=np.where(foam,np.where(rnd<.5,FOAM,FOAM2),pick(n20*.7+n3*.3,POOL))[LOW]
# talus below the American Falls, with water between the rocks
tal=G&(dA<46)&(Y>=560)&(loops|(dA<20)); q=np.clip(1-dA/42,0,1); H[tal]=np.maximum(H,98.5+19*q+7*(n3-.4)+4*(n8-.5))[tal]; K[tal]=np.where(n3*.5+rnd*.2+.35*q>.55,FOAM,pick(rnd,ROCK))[tal]
# spray at the foot of the Horseshoe
sp=LOW&(dH<75); H[sp]=(98+30*np.exp(-np.maximum(dH-4,0)/17)*(.35+1.0*noise(9,21)*n3**.5+.35*(rnd-.5)))[sp]; m=sp&(H>99); K[m]=np.where(rnd<.6,MIST[0],MIST[1])[m]
# the falling water: four cells wide, steeper and steeper
falls=np.zeros_like(G); cr=np.zeros((NX,NY))
for d0,top in((dH,152.),(dA,155.)):
    m=G&(d0<4.3); drop=np.interp(d0,[1,1.5,2.3,3.2,4.3],[.8,2.5,8,20,38]); h=top-drop; falls|=m; H[m]=np.maximum(H,h)[m]
np.save('falls.npy',falls)
# ---- ways and places
def ways(f): return [e for e in ROAD if e.get('geometry') and f(e['tags'])]
def buf(es,w): return paint([pts(e['geometry']) for e in es],line=1,width=w)
area=lambda *k:paint([pts(e['geometry']) for e in WATER if e['type']=='way' and e.get('geometry') and any(e.get('tags',{}).get(a) in k for a in('landuse','leisure','natural'))])
wood=area('wood','forest','scrub'); beds=area('flowerbed'); city=area('commercial','retail','residential','industrial','construction'); swim=area('swimming_pool')
B=[e for e in BLD if e['type']=='way' and e.get('geometry') and ('building' in e['tags'] or 'building:part' in e['tags'])]
bm=paint([pts(e['geometry']) for e in B]); town=land&(city|(edt(bm,12)<5))&~wood&(isl==0); K[town]=pick(rnd*.5+n8*.5,PAVE)[town]
ok=lambda t:not t.get('bridge') and not t.get('tunnel') and t.get('level') is None
ASPH=C('#565b63'); WALK=C('#d9ccb0'); LINE=C('#f0e6c8'); DECKW=C('#a8623c')
big=buf(ways(lambda t:ok(t) and t.get('highway') in('trunk','primary','secondary','tertiary')),5); mid=buf(ways(lambda t:ok(t) and t.get('highway') in('trunk_link','residential','service','unclassified','tertiary_link','secondary_link','primary_link')),3); foot=buf(ways(lambda t:ok(t) and t.get('highway') in('footway','path','cycleway','steps','pedestrian')),1.6)
K[foot&land]=WALK; K[foot&slope]=DECKW; road=(big|mid)&(land|slope); K[road]=ASPH; K[beds&land&~road]=pick(rnd,[C('#e23b4e'),C('#ffcf33'),C('#d85fae'),C('#ffffff')])[beds&land&~road]; K[swim&land]=C('#45c4e8',.1)
L=lay(H); cl=buf(ways(lambda t:ok(t) and t.get('highway') in('trunk','primary','secondary')),1)&road&((np.floor(Y/3)%2)==0); K[cl]=LINE
# ---- solid shell: three layers, and down to the neighbours at every step
V=np.zeros((NX,NY,NZ),np.uint8); p=np.pad(L,1,mode='edge'); lo=np.minimum(np.minimum(p[2:,1:-1],p[:-2,1:-1]),np.minimum(p[1:-1,2:],p[1:-1,:-2])); bot=np.clip(np.minimum(lo,L)-2,0,None)
edge=np.zeros((NX,NY),bool); edge[:2]=edge[-2:]=True; edge[:,:2]=edge[:,-2:]=True; bot[edge]=0
wave=n20*5; fcol=noise(1.6,31); 
for z in range(int(L.max())):
    m=(z<L)&(z>=bot); top=z==L-1; band=((z+(wave//1))//7).astype(int)%4; c=np.asarray(STRATA,np.uint8)[band]; c=np.where((z>=L-4)&land,EARTH[0],c); c=np.where((U|LOW)&(z>=L-3)&~falls,DEEP[0],c)
    c=np.where(sp&(H>99)&~falls,np.where((z//3)%3==0,MIST[1],MIST[0]),c); c=np.where(tal&~falls,ROCK[1],c)
    c=np.where(edge&U&(z>L-9),DEEP[1],c)
    ft=np.clip(fcol*.62+.38*((noise_z:=(np.sin(z*.55+fcol*40)*.5+.5))),0,.999); fc=np.asarray(FALL,np.uint8)[(ft*4).astype(int)]; fc=np.where((dH<3)&(z>L-5)&(n8>.35),GREENLIP,fc); c=np.where(falls,fc,c); c=np.where(top&~falls,K,c); V[:,:,z][m]=c[m]
occ=road|foot|bm|U|LOW|falls
# ---- buildings
WALLS=['#d8c9a8','#c9b793','#e5dcc8','#b9b2a6','#a86f55','#cfd4d8','#9fb1bd','#e8e2d6','#b98a68']; WIN=C('#3f5870'); LIT=[C('#ffe2a0',.7),C('#ffd27a',.55)]; ROOF=[C('#8d8f94'),C('#77797f'),C('#a39f97')]
NAMES={'Marriott Niagara Falls Fallsview Hotel':78,'Hilton Niagara Falls':42,'Fallsview Casino Resort':30,'Skyline Hotel':20,'DoubleTree Fallsview by Hilton':28,'Wyndham':40,'Oakes Hotel Overlooking Niagara Falls':45,'Radisson Hotel & Suites Fallsview, ON':62,'Table Rock Centre':11,'Niagara Falls Entertainment Centre (opening 2020)':24,'The Hotel Niagara':48,'Sheraton At The Falls':24}
num=lambda s:float(str(s).split()[0].replace('m','').replace("'",''))
def building(e):
    t=e['tags']; m=paint([pts(e['geometry'])]); i=e['id']
    if t.get('layer')=='-1' or t.get('location')=='underground': return
    if not m.any(): return
    I_=np.nonzero(m.any(1))[0]; J_=np.nonzero(m.any(0))[0]; bb=(slice(max(0,I_[0]-3),I_[-1]+4),slice(max(0,J_[0]-3),J_[-1]+4)); m=m[bb]; L_,X_,Y_=L[bb],X[bb].astype(int),Y[bb].astype(int); a=int(m.sum()); h=t.get('height'); lv=t.get('building:levels')
    if t.get('name') in NAMES: h=NAMES[t['name']]
    elif h: h=num(h)
    elif lv and num(lv)>0: h=num(lv)*3.4+1
    else: h=16 if t.get('building')=='hotel' else 13 if a>900 else 7
    if h<2.5: return
    mh=num(t.get('min_height',0)); g=int(np.median(L_[m])); sky=43.0849<e['geometry'][0]['lat']<43.0854 and -79.0800<e['geometry'][0]['lon']<-79.0790
    if sky: g=SKYG
    z0=g+hl(mh)-(0 if sky else 4) if mh else int(L_[m].min())-1; z1=min(NZ-1,g+hl(h)); 
    if z1<=z0+2: z1=z0+3
    col=t.get('building:colour'); named=dict(green='#5f8f78',grey='#a9adb2',beige='#dccba6',white='#f0efea'); col=named.get(col,col) if col else WALLS[int(hashlib.md5(str(i).encode()).hexdigest(),16)%len(WALLS)]
    if not(str(col).startswith('#') and len(col)==7): col='#d8c9a8'
    w=C(col.lower()); core=np.pad(shrink(np.pad(m,3),2),0)[3:-3,3:-3]; rim=m&~core; roof=ROOF[i%3]
    pod=sky and h>123
    if pod: w=C('#e8dcc0'); roof=C('#f0c23c')
    cone=t.get('roof:shape') in('pyramidal','hipped','dome') and num(t.get('roof:height',0))>3; rh=hl(num(t.get('roof:height',0))) if cone else 0; dd=edt(~m,min(40,*m.shape)) if cone else None; dm=dd.max() if cone else 1; hs_=(np.random.default_rng(i%99991).random(m.shape) if a>12 else np.ones(m.shape))
    for z in range(z0,z1):
        q=rim if z<z1-2 and not(mh and z<z0+3) else m
        if cone and z>=z1-rh: q=m&(dd>=dm*(z-(z1-rh))/rh*.98)
        elif cone: q=m if z>=z1-rh-2 else rim
        if sky and mh and h>123: q=m
        c=np.full(m.shape,w,np.uint8)
        if h>6 and a>12 and z>g+1 and z<z1-2 and (z-g)%5 in(2,3) and not(sky and not mh): o=((X_+Y_)%5!=0); lit=hs_[(X_-X_[0,0])//5,(Y_-Y_[0,0])//5]; c=np.where(o,np.where((lit+((z-g)//5)*.37)%1<.42,LIT[i%2],WIN),c)
        if z>=z1-2: c[:]=roof
        a_=V[bb][:,:,z]; a_[q]=c[q]
x,y=[int(v) for v in cell(-79.07966,43.08517)]; SKYG=int(L[max(0,x),y]); print('Skylon at',x,y,'ground',SKYG)
B.sort(key=lambda e:('building:part' in e['tags'],num(e['tags'].get('min_height',0)),num(e['tags'].get('height',0) or 0)))
for e in B: building(e)
# the shaft of the Skylon goes through to its top
for z in range(SKYG,SKYG+hl(160)): r=3.2-1.4*min(1,(z-SKYG)/hl(124)) if z<SKYG+hl(147) else max(.8,1.6*(1-(z-SKYG-hl(147))/hl(13))); q=(X-x-.5)**2+(Y-y-.5)**2<r*r; a_=V[:,:,z]; a_[q&(a_==0)]=C('#e6dcc6')
for z in range(SKYG+hl(124),SKYG+hl(137)): r=8.2-abs(z-SKYG-hl(131))*.16; q=(X-x-.5)**2+(Y-y-.5)**2<r*r; a_=V[:,:,z]; a_[q]=C('#f2c23a') if (z//3)%3==0 else C('#ffe2a0',.7) if (z//3)%3==1 else C('#f4ecd8')
# ---- bridges
def deck(p,q,w,zp,zq,c,pier=14,rail=None):
    p,q=np.array(p),np.array(q); d=q-p; n=np.hypot(*d); d/=max(n,1e-6); u=(X-p[0])*d[0]+(Y-p[1])*d[1]; v=-(X-p[0])*d[1]+(Y-p[1])*d[0]; m=(u>-.6)&(u<n+.6)&(np.abs(v)<w/2); I,J=np.nonzero(m); zz=np.round(zp+(zq-zp)*np.clip(u[m]/n,0,1)).astype(int)
    for i,j,z,a,b in zip(I,J,zz,u[m],v[m]):
        z=max(z,L[i,j]) ; V[i,j,z-1:z+1]=c; V[i,j,z+1:z+4]=0
        if rail and abs(b)>w/2-1: V[i,j,z+1]=rail
        if pier and (a%pier)<2 and z-2>L[i,j] and abs(b)<w/2-.7: V[i,j,L[i,j]:z-1]=ROCK[2]
STONE=C('#cdbfa4'); WHT=C('#e9ebe8')
for e in ways(lambda t:t.get('bridge') and t.get('highway') in('tertiary','pedestrian','footway','secondary','cycleway','path','service')):
    P=pts(e['geometry']); 
    if any(not(3<=a<NX-3 and 3<=b<NY-3) for a,b in P) or e['id']==95261283 or min(b for a,b in P)>930: continue
    if G[int(P[0][0]),int(P[0][1])] and G[int(P[-1][0]),int(P[-1][1])]: continue
    z=[int(L[int(a),int(b)]) for a,b in P]; za,zb=max(z[0],1),max(z[-1],1)
    if min(za,zb)<lay(140): za=zb=max(za,zb)
    n=len(P)-1
    for k in range(n): deck(P[k],P[k+1],6 if e['tags']['highway'] in('tertiary','secondary') else 3,za+1+(zb-za)*k/n,za+1+(zb-za)*(k+1)/n,ASPH if e['tags']['highway'] in('tertiary','secondary') else STONE,rail=WHT)
# Rainbow Bridge
A_,B_=np.array(cell(-79.06985,43.09155)),np.array(cell(-79.06605,43.08885)); d=B_-A_; n=np.hypot(*d); d/=n; u=(X-A_[0])*d[0]+(Y-A_[1])*d[1]; v=-(X-A_[0])*d[1]+(Y-A_[1])*d[0]; on=(u>-8)&(u<n+8)&(np.abs(v)<5.5); inside=G&on; ua,ub=u[inside].min(),u[inside].max(); zd=int(max(L[on&~G].max(),lay(163)))+1; STEEL=C('#8fa3a0'); STEEL2=C('#a9bab7'); print('Rainbow Bridge',A_.round(),B_.round(),'deck layer',zd,'span',round((ub-ua)*M))
I,J=np.nonzero(on&(X>0)&(X<NX))
for i,j in zip(I,J):
    a,b=u[i,j],v[i,j]; V[i,j,zd-2:zd]=STONE; V[i,j,zd]=ASPH if abs(b)<3.6 else WALK; V[i,j,zd+1:zd+9]=0
    if abs(b)>4.5: V[i,j,zd+1]=WHT; 
    if abs(b)>4.5 and int(a)%14==0: V[i,j,zd+1:zd+8]=WHT; V[i,j,zd+8]=C('#ffe2a0',.9)
    if not(ua<=a<=ub): V[i,j,L[i,j]-1:zd-2]=STONE; continue
    s=(a-ua)/(ub-ua)*2-1; base=lay(112); az=zd-7-(zd-7-base)*s*s; sl=abs(2*(zd-7-base)*s/((ub-ua)/2)); th=5+sl
    if 2.4<abs(b)<4.6:
        k0,k1=int(max(L[i,j]-1,az-th/2)),int(az+th/2+1); V[i,j,k0:k1]=STEEL
        if int(a-ua)%9<1.0 or abs(s)>.985: V[i,j,min(k1,zd-2):zd-2]=STEEL2
        if abs(s)<.12: V[i,j,k1:zd-2]=STEEL2
    elif abs(b)<=2.4 and int(a-ua)%9<1: V[i,j,int(max(L[i,j]-1,az-1)):int(az+2)]=STEEL2
occ|=on
# ---- the big wheel on Clifton Hill
x,y=[int(v) for v in cell(-79.0757,43.0911)]; g=int(L[x,y]); R=19; zc=g+2*R+6; WL=[C(c,.8) for c in('#ff4f8b','#ffd23c','#45d0ff','#7be05a','#ff8a2a','#b27bff')]; print('wheel',x,y,g)
yy=np.arange(NY)[None,:]+.5-y; zz=(np.arange(NZ)[:,None]+.5-zc)/2; r=np.hypot(yy,zz); a=np.arctan2(zz,yy); ring=(r<R)&(r>R-1.7); spk=(r<R)&(np.abs(((a/np.pi*8)%1)-.5)*r<.95); hub=r<2.2; gon=(r>R-3.6)&(r<R-1.2)&(np.abs(((a/np.pi*8)%1)-.5)<.16)
for i in range(x-1,x+1):
    s=V[i]; m=(ring|spk|hub).T; s[m]=C('#f4f6f8',.25); s[gon.T]=np.asarray(WL,np.uint8)[((a+np.pi)/(2*np.pi)*16).astype(int)%6].T[gon.T]
for i in(x-2,x+1):
    for z in range(g,zc+1): w=(zc-z)/2*.42; V[i,int(y+w)-1:int(y+w)+1,z]=C('#f4f6f8',.25); V[i,int(y-w)-1:int(y-w)+1,z]=C('#f4f6f8',.25)
occ[x-5:x+6,y-22:y+23]=True
# ---- piers, trees, cars, people
for e in BLD:
    if e.get('tags',{}).get('man_made')=='pier' and e.get('geometry'): m=paint([pts(e['geometry'])])&LOW; V[:,:,int(lay(98)):int(lay(98))+2][m]=DECKW
P_=(wood|isl)&land|slope; park=land&~town&~P_; busy=grow(occ,2); used=np.zeros((NX,NY),bool); trees=0
LEAF=[[C('#2f7a35'),C('#3b8a3f')],[C('#4c9a3f'),C('#5cab49')],[C('#7aa83a'),C('#8bb848')],[C('#256b3c'),C('#2f7a48')]]; TRUNK=C('#6b4a30')
for k in rng.permutation(NX*NY):
    i,j=divmod(int(k),NY)
    if busy[i,j] or not(P_[i,j] or park[i,j] or (town[i,j] and rnd[i,j]<.03)) or i<4 or j<4 or i>NX-5 or j>NY-5: continue
    if park[i,j] and n20[i,j]*.5+rnd[i,j]*.5>.2: continue
    if used[i-3:i+4,j-3:j+4].any() or falls[max(0,i-4):i+5,j-4:j+5].any(): continue
    used[i,j]=True; z=L[i,j]; h=int(rng.integers(3,6)); R=rng.uniform(1.6,2.7); hh=rng.uniform(4,6.5); c=LEAF[int(rng.integers(0,4))]; V[i,j,z:z+h]=TRUNK; trees+=1; n=int(2*hh)
    for k in range(n): # crowns of even width: 2, 4 or 6 cells, the widest ones without corners
        w=max(1,min(3,round(R*1.12*math.sqrt(max(0,1-((k+.5-hh)/hh)**2)))))
        s=V[i-w:i+w,j-w:j+w,z+h+k]; q=s==0
        if w==3: q[[0,0,5,5],[0,5,0,5]]=False
        s[q]=c[(k//3)%2]
cars=0; CAR=[C(c) for c in('#d23b3b','#f2f2f2','#2f62b8','#30343a','#f0b429','#8c939b')]; I,J=np.nonzero(big&land&~cl&~edge)
for k in rng.permutation(len(I))[:900]:
    i,j=I[k],J[k]; z=L[i,j]
    if i<3 or j<3 or i>NX-4 or j>NY-4: continue
    s=V[i,j:j+3,z:z+3]
    if s.any() or not (L[i,j:j+3]==z).all() or not big[i,j:j+3].all(): continue
    V[i,j:j+3,z:z+2]=CAR[k%6]; cars+=1
ppl=0; SHIRT=[C(c) for c in('#e8413c','#2f7be0','#ffd23c','#ffffff','#3fae5a','#e86fb0','#f08a24')]; near=grow(G,14)&~G&foot|(foot&slope); I,J=np.nonzero(near&~big&~edge)
for k in rng.permutation(len(I))[:2600]:
    i,j=I[k],J[k]; z=L[i,j]
    if not V[i,j,z:z+3].any(): V[i,j,z:z+2]=SHIRT[k%7]; ppl+=1
# a railing along the Canadian rim
rim=land&grow(G)&(X<330)&~bm; I,J=np.nonzero(rim)
for i,j in zip(I,J):
    if not V[i,j,L[i,j]:L[i,j]+2].any(): V[i,j,L[i,j]]=STONE
V.transpose(2,1,0).tofile('v.raw'); json.dump(dict(pal=PAL,dim=[NX,NY,NZ],pool=int(lay(98)),crest=int(lay(152)),sky=SKYG),open('meta.json','w'))
print('voxels',int((V>0).sum()),'colours',len(PAL)-1,'trees',trees,'cars',cars,'people',ppl,'top',int(np.nonzero(V.any((0,1)))[0].max()),'L pool/crest',lay(98),lay(152))
# picture from above with shadows
top=NZ-1-(V[:,:,::-1]>0).argmax(2); rgb=np.array([[0,0,0]]+[[int(p['color'][i:i+2],16) for i in(1,3,5)] for p in PAL[1:]],float); im=rgb[np.take_along_axis(V,top[:,:,None],2)[:,:,0]]; g=np.gradient(top.astype(float),axis=0)+np.gradient(top.astype(float),axis=1); im*=np.clip(1-.03*g,.55,1.25)[...,None]; Image.fromarray(im.clip(0,255).astype(np.uint8).transpose(1,0,2)[::-1]).save('top.png')
