# RMS Titanic, 3 cells per metre, 7.5 layers of 0.4 cells per metre. x: right = bow, y: back = port, z: up from the keel.
# One half (port) is modelled with a level deck line, then mirrored, given its sheer, then rigging, letters and people.
import numpy as np, json
S=3; XO=142.; NX,NH=852,50; NZO=456; NZ=NZO*5//4; V=np.zeros((NX,NH,NZ),np.uint8)
# The plan is written in half cells (6 per metre), as levels: U turns a level into a layer of 0.4 cells (7.5 per metre). ibx, bx, put, col and K take half cells;
# rbx takes layers. A thickness is always the difference of two levels. Pale carpets, planks and lamps are one layer: top(k) is the layer below level k.
U=lambda k: np.floor(np.asarray(k)*1.25+.5).astype(int); K=lambda a,b: slice(int(U(a)),int(U(b))); top1=lambda k:int(U(k))-1; M=lambda h:int(np.floor(h*7.5+.5))
PAL=[None]
def C(c,glow=0,light=None,fx=None):   # an LDraw code; the light may have any colour
    k=dict(color=c)
    if light:k['glowColor']=light
    if glow:k['glow']=glow
    if fx:k['effect']=fx
    if k not in PAL:PAL.append(k)
    return PAL.index(k)
BLACK=[C(0)]*3; RED=[C(216)]*3; GOLDL=C(14); WHITE=C(15); WHITE2=C(15)
WOOD=[C(371),C(371),C(19)]; DWOOD=C(70); OAK=C(422); OAK2=C(84); BUFF=[C(424),C(424)]; FBLK=C(0); STEEL=C(72); STEEL2=C(71); DSTEEL=C(8)
BRONZE=C(180); GOLD=C(14,.3,'#f0bf45'); LAMP=C(18,.95,'#ffe2a0'); WIN=[C(18,.85,'#ffd684'),C(18,.7,'#ffc968'),C(18,.9,'#ffe3ad')]; DARKW=C(272); GLASSD=C(18,.8,'#fff0c8'); FIRE=C(366,1,'#ff6a1c','flicker'); EMB=C(191,1,'#ffb02e','flicker')
COAL=C(0); COPPER=C(128); BOILER=C(8); BOIL2=C(72); STEAM=C(151,.15,'#b8c4cc'); REDL=C(4,1,'#ff3b30'); GREENL=C(10,1,'#2fe06a'); MASTL=C(18,1,'#fff6da'); CANVAS=C(19); ROPE=C(423); WIRE=C(72)
CARPR=C(320); CARPB=C(1); CARPG=C(288); LINO=C(151); LINO2=C(503); CREAM=C(19); ROSE=C(100); BLUEW=C(20); GREENW=C(17); YELW=C(18); LILAC=C(31); TILEB=C(321); TILEW=C(323); POOL=C(322,.45,'#38b6e0'); TEAL=C(3)
SKIN=C(78); BLUE=C(89); REDC=C(4); GREENC=C(2); YEL=C(14); BRN=C(86); CRATE=C(509); CRATE2=C(84); MAIL=C(19); LEAF=C(10); GREY=C(71)
X=((np.arange(NX)+.5)/S-XO)[:,None,None]; Y=((np.arange(NH)+.5)/S)[None,:,None]; H=((np.arange(NZ)+.5)/7.5-1e-4)[None,None,:]
cx=lambda x:int(round((x+XO)*S)); cy=lambda y:int(round(y*S)); ck=lambda h:h*6
def hsh(a,b,c=0):
    a,b,c=[np.asarray(q).astype(np.int64) for q in(a,b,c)]
    h=(a*73856093^b*19349663^c*83492791)&0xffffffff; h=(h^(h>>15))*0x5bd1e995&0xffffffff; h=(h^(h>>13))*0x27d4eb2d&0xffffffff
    return ((h^(h>>15))&0xffff)/65536.
def pick(p,k):
    return np.asarray(p,np.uint8)[np.minimum((k*len(p)).astype(int),len(p)-1)]
def one(i0,i1,j0,j1,k,c,only=None): rbx(i0,i1,j0,j1,top1(k),top1(k)+1,c,only)   # one layer, just below level k
def ibx(i0,i1,j0,j1,k0,k1,c,only=None): rbx(i0,i1,j0,j1,int(U(k0)),int(U(k1)),c,only)   # box in cells and half cells of height
def rbx(i0,i1,j0,j1,k0,k1,c,only=None):   # box in cells and layers
    s=(slice(max(0,i0),max(0,min(NX,i1))),slice(max(0,j0),max(0,min(NH,j1))),slice(max(0,k0),max(0,min(NZ,k1)))); v=V[s]
    if only=='empty': v[v==0]=c
    elif only=='in': v[INT[s]]=c
    else: v[...]=c
def bx(x0,x1,y0,y1,k0,k1,c,only=None): ibx(cx(x0),cx(x1),cy(y0),cy(y1),k0,k1,c,only)
def put(m,c,only=None,x=(-142,142),k=(0,NZO)):
    s=(slice(max(0,cx(x[0])),min(NX,cx(x[1]))),slice(None),slice(max(0,int(U(k[0]))),min(NZ,int(U(k[1]))))); v=V[s]
    if callable(m): m=m(X[s[0]],Y,H[:,:,s[2]])
    m=np.broadcast_to(m,v.shape)
    if only=='empty': m=m&(v==0)
    if only=='in': m=m&INT[s]
    if only=='full': m=m&(v>0)
    if callable(c): c=c(X[s[0]],Y,H[:,:,s[2]])
    v[m]=np.broadcast_to(c,v.shape)[m]
def lerp(a,b,t): return a+(b-a)*np.clip(t,0,1)
# ---------------------------------------------------------------- levels: first layer of each deck
L=dict(T=10,O=41,G=56,F=70,E=85,D=101,C=118,B=134,A=151,S=169,R=186)
# ---------------------------------------------------------------- hull form
def half(x,h):
    xs=np.where(h<5,133.4-10*(np.clip(5-h,0,5)/5)**2.2,133.4+(h-5)*.06); Lf=lerp(88,58,h/20); p=lerp(1.75,2.15,h/20); t=np.clip((xs-x)/Lf,0,1); f=1-(1-t**lerp(1.25,1.02,h/16))**p
    xe=np.where(h>=15.4,-134.3,np.where(h>10.4,-134.3+8.6*(np.clip(15.4-h,0,5)/5)**1.5,-124.4)); q=(h-9)/7
    La=np.where(h<10.4,lerp(96,66,h/10.4),lerp(66,34,q)); pa=np.where(h<10.4,lerp(1.35,1.9,h/10.4),lerp(1.9,2.7,q)); e=np.where(h<10.4,lerp(1.5,1.15,h/10.4),1.0); t=np.clip((x-xe)/La,0,1); a=(1-(1-t**e)**pa)**np.where(h>10.4,lerp(1,.62,(h-10.4)/6),1.0)
    b=14.1*np.minimum(f,a); r=np.minimum(3.2,b); d=np.clip(r-h,0,None); return b-r*(1-np.sqrt(np.clip(1-(d/np.maximum(r,.01))**2,0,1)))*(h<3.2)
HB=half(X[:,0,:],H[0,0,:][None,:])                      # NX,NZ
xx=X[:,0,0]; isl=(xx>-87.6)&(xx<80); fc=xx>95.5; poop=xx<-102.2; top=np.where(isl|fc|poop,L['B'],L['C'])
kk=(np.searchsorted(U(np.arange(NZO+1)),np.arange(NZ),'right')-1)[None,None,:]   # the half cell in which a layer lies
I=(Y<np.maximum(HB,.67*(HB>0))[:,None,:])&(kk<top[:,None,None])
def er(m,nxy,nz):
    a=m.copy()
    for i in range(nxy):
        b=a.copy(); b[1:]&=a[:-1]; b[:-1]&=a[1:]; b[:,:-1]&=a[:,1:]; b[0]=False; b[-1]=False; a=b
    for i in range(nz): b=a.copy(); b[:,:,1:]&=a[:,:,:-1]; b[:,:,0]=False; a=b
    return a
INT=er(I,2,3); shell=I&~INT
plate=lambda x,y,h:hsh(np.floor((x+np.floor(h/1.5)*4.5)/9),np.floor(h/1.5),3)
put(shell,lambda x,y,h:np.where(h<10.9,pick(RED,plate(x,y,h)),np.where(h<19.6,pick(BLACK,plate(x,y,h)),WHITE)))
put(shell&(kk>=L['C']-1)&(kk<L['C']+2),GOLDL)
inn=shell&er(I,1,1); put(inn&(kk>=L['G'])&(kk<L['C']-1),WHITE2); put(inn&(kk<L['G'])&(kk>=L['T']),STEEL2)
# double bottom with frames, bulkheads
fr=(np.arange(NX)%6==0)[:,None,None]; put(INT&(kk<L['T']-1)&(fr|(np.arange(NH)%8==7)[None,:,None]),STEEL); put(INT&(kk>=L['T']-1)&(kk<L['T']+1),DSTEEL)
def slab(l,x0,x1,c,under=WHITE2):
    k=L[l]; s=(slice(cx(x0),cx(x1)),slice(None),K(k,k+2)); v=V[s]; q=I[s]&(v==0); v[q]=under; v[...,-1][q[...,-1]]=c
slab('O',72,134,LINO2,STEEL2); slab('O',-134,-72,LINO2,STEEL2)
slab('G',72,134,LINO2); slab('G',-134,-56,LINO2)
for d in 'FED': slab(d,-134.4,134.4,LINO)
planks=lambda x,y,h:pick(WOOD,hsh(np.floor(y*S),np.floor((x+np.floor(y*S)*2.3)/5),9))
def deckwood(l,x0,x1,c0=WHITE2):
    k=L[l]; i0,i1=cx(x0),cx(x1); base=I[i0:i1,:,U(min(k,L['B'])-2)]; w=np.broadcast_to(planks(X[i0:i1],Y,0)[:,:,0],base.shape)
    for z in range(U(k),U(k+2)-1): v=V[i0:i1,:,z]; v[base&(v==0)]=c0
    v=V[i0:i1,:,top1(k+2)]; v[base]=w[base]
deckwood('C',-134.4,134.4); deckwood('B',95.5,134.4); deckwood('B',-134.4,-102.2); deckwood('B',-87.6,80)
SUP=[(-74,76),(-73,74)]
def supmask(x0,x1,yb,rf=5.0,ra=1.0):  # plan of a house with a rounded front
    t=np.clip((X[:,:,0]-(x1-rf))/rf,0,1); yy=yb-ra*0; return (X[:,:,0]>x0)&(X[:,:,0]<x1-(Y[0,:,0][None,:]/yb)**2*rf*.45)&(Y[:,:,0]<np.minimum(yy,I[:,:,U(L['B']-2)].sum(1)[:,None]/S+.01))
def ring(m,n=1,diag=False):
    a=m.copy()
    for i in range(n):
        b=a.copy(); b[1:]&=a[:-1]; b[:-1]&=a[1:]; b[:,:-1]&=a[:,1:]
        if diag or n>1: b[1:,:-1]&=a[:-1,1:]; b[:-1,:-1]&=a[1:,1:]
        a=b
    return m&~a
def col(m,k0,k1,c,only=None):
    v=V[:,:,K(k0,k1)]; q=np.broadcast_to(m[:,:,None],v.shape); q=q&(v==0) if only=='empty' else q; v[q]=np.broadcast_to(c if not callable(c) else c(X,Y,H[:,:,K(k0,k1)]),v.shape)[q]
mB=supmask(-76,79,14.2); mAh=supmask(-72,73,10.4,4); mAs=supmask(-73,76,14.2); mS=mAs.copy()
col(mB&ring(mB,2),L['B']+2,L['A'],WHITE)
def floor(m,l): col(m,L[l],L[l]+2,WHITE2); v=V[:,:,top1(L[l]+2)]; v[m]=np.broadcast_to(planks(X,Y,0)[:,:,0],m.shape)[m]
floor(mAs,'A')
col(mAh&ring(mAh,1,True),L['A']+2,L['S'],WHITE)
floor(mS,'S')
# lengthways walls of the promenade: closed with windows in front, posts and rails behind
e=ring(mAs,1,True); ff=(X[:,:,0]>4); i_=np.arange(NX)[:,None]; onside=e
col(e&ff,L['A']+2,L['A']+7,WHITE); col(e&ff,L['S']-3,L['S'],WHITE); col(e&ff,L['A']+7,L['S']-3,np.where((i_%5==0)|(X[:,:,0]>72)&(np.arange(NH)[None,:]%5==0),WHITE,WIN[2])[:,:,None])
col(e&~ff&(i_%8<1),L['A']+2,L['S'],WHITE); 
def rail(m,k,c=WHITE,step=4,hh=6):
    j_=np.arange(NH)[None,:]; r=ring(m,1,True); post=r&((i_+j_)%step==0); col(post,k,k+hh,c,'empty'); col(r,k+hh-2,k+hh,c,'empty'); col(r,k+2,k+3,c,'empty')
rail(mAs&~(X[:,:,0]>4),L['A']+2); 
# ---------------------------------------------------------------- windows in hull and houses
rnd=lambda a,b,c=0:hsh(a,b,c)
def lit(i,l): r=float(rnd(i,l,5)); return WIN[int(r*2.99)] if r<.0 or float(rnd(i,l,6))<.86 else DARKW
def port(l,dk,every,off,x0,x1,w=1,hh=2,pal=None):
    k0=L[l]+dk
    for i in range(cx(x0),cx(x1)):
        if (i-off)%every>=w: continue
        g=(i-off)//every; c=lit(g,L[l]+dk)
        v=V[i,:,K(k0,k0+hh)]; sh=shell[i,:,K(k0,k0+hh)] if k0<L['B'] else (v>0)
        v[sh]=c
def clearport(): pass
port('G',9,9,2,-100,118); port('F',9,6,1,-112,122); port('F',9,6,3,-70,72); port('E',10,6,0,-122,126); port('E',10,6,2,-60,62)
port('D',10,5,0,-128,129); port('D',10,15,2,-60,66); port('C',9,5,1,-131,131); port('C',9,10,3,-86,78)
for i in range(cx(-75),cx(78)):
    g=i//4
    if i%4 in(1,2) and not(g%9==8):
        v=V[i,:,K(L['B']+7,L['B']+13)]; jj=np.nonzero(mB[i])[0]
        if len(jj): j=jj[-1]; v[j-1:j+1,:]=np.where(v[j-1:j+1,:]>0,lit(g,77),0)
def frontwin(m,k0,k1,x):   # windows to the bow
    for j in range(1,40):
        if j%4 in(1,2):
            ii=np.nonzero(m[:,j])[0]
            if len(ii) and ii[-1]>cx(x-6): v=V[ii[-1]-1:ii[-1]+1,j,K(k0,k1)]; v[v>0]=lit(j//4,k0)
frontwin(mB,L['B']+7,L['B']+12,79); frontwin(mAh,L['A']+7,L['A']+12,73)
for i in range(cx(-71),cx(71)):
    if i%5 in(1,2,3): v=V[i,cy(10.4)-1:cy(10.4)+1,K(L['A']+7,L['A']+13)]; v[v==WHITE]=lit(i//5,88)
# ---------------------------------------------------------------- rooms
UP=dict(O='G',G='F',F='E',E='D',D='C',C='B',B='A',A='S',S='R')
IN=np.zeros_like(I); IN[...]=INT
for l,m in(('B',mB&~ring(mB,2)),('A',mAh&~ring(mAh,1,True))): IN[:,:,K(L[l]+2,L[UP[l]])]|=m[:,:,None]
INT=IN
def lamp(x,y,l,n=1): k=L[UP[l]]; one(cx(x),cx(x)+n,cy(y),cy(y)+n,k,LAMP)
rng=np.random.default_rng(1912); R=lambda a:a[int(rng.integers(len(a)))]
BLK=[CARPR,CARPB,CARPG,ROSE,BLUEW,GREENW,YELW,LILAC,TEAL]
def bed(i,j,k,c,along=True,bunk=False):
    a,b=(6,3) if along else (3,6)
    for q in((0,7) if bunk else (0,)):
        ibx(i,i+a,j,j+b,k+q+(1 if not q else 0),k+q+2,OAK,'in'); ibx(i,i+a,j,j+b,k+q+2,k+q+3,c,'in'); ibx(i,i+(2 if along else 3),j,j+(3 if along else 2),k+q+2,k+q+3,WHITE,'in')
    for (p,q) in((0,0),(a-1,0),(0,b-1),(a-1,b-1)): ibx(i+p,i+p+1,j+q,j+q+1,k,k+(9 if bunk else 2),OAK,'in')
def accom(l,x0,x1,cls,step=11):
    k,k1=L[l]+2,L[UP[l]]; i0,i1=cx(x0),cx(x1); hall={1:CREAM,2:OAK2,3:WHITE2}[cls]
    for (j,) in((13,),(17,)): ibx(i0,i1,j,j+1,k,k1,hall,'in')
    one(i0,i1,14,17,k,{1:CARPR,2:CARPG,3:LINO2}[cls],'in')
    for n,i in enumerate(range(i0,i1,step)):
        wall={1:R([CREAM,ROSE,BLUEW,GREENW,YELW,LILAC]),2:R([OAK2,CREAM,GREENW]),3:R([WHITE2,CREAM,LINO])}[cls]; fl={1:R([CARPR,CARPB,CARPG,ROSE,TEAL]),2:R([CARPG,CARPR,LINO2]),3:LINO2}[cls]; e=min(i+step,i1)
        ibx(i,i+1,0,13,k,k1,wall,'in'); ibx(i,i+1,18,50,k,k1,wall,'in'); one(i+1,e,0,13,k,fl,'in'); ibx(i+1,e,12,13,k,k1,wall,'in'); ibx(i+1,e,13,14,k,k1,hall,'in')
        one(i+1,e,18,50,k,fl,'in'); ibx(i+5,i+8,12,14,k,k+11 if k1-k>12 else k1-1,DWOOD,'in'); ibx(i+5,i+8,17,18,k,k1-2,DWOOD,'in'); one(i+6,i+8,15,16,k1,LAMP,'in')
        bk=R(BLK); bn=cls>1
        bed(i+2,2,k,bk,True,bn); ibx(i+9,i+11 if i+11<=e else e,3,7,k,k+9,OAK if cls<3 else STEEL2,'in'); ibx(i+3,i+4,9,11,k,k+5,WHITE,'in'); one(i+5,i+7,6,8,k1,LAMP,'in')
        bed(i+2,21,k,R(BLK),True,bn); ibx(i+9,i+10,20,24,k,k+9,OAK,'in'); one(i+5,i+7,25,27,k1,LAMP,'in')
        if cls==1: table(i+3,29,k,OAK,WHITE)
def table(i,j,k,leg,top): z=int(U(k+4)); rbx(i+1,i+2,j+1,j+2,int(U(k)),z,leg,'in'); rbx(i,i+3,j,j+3,z,z+2,top,'in'); return z+2   # two layers of top: a rim round one leg would hang on nothing
def clear(x0,x1,y1,k0,k1): # inside only
    bx(x0,x1,0,y1,k0,k1,0,'in')
def room(l,x0,x1,y1,floor,wall,floor2=None,top=None,lamps=True):
    k,k1=L[l]+2,L[UP[top or l]]; clear(x0,x1,y1,k,k1); i0,i1,j1=cx(x0),cx(x1),cy(y1)
    if floor2 is None: one(i0,i1,0,j1,k,floor,'in')
    else:
        q=(((np.arange(i0,i1)//2)[:,None]+(np.arange(0,j1)//2)[None,:])%2==0); v=V[i0:i1,0:j1,top1(k)]; n=INT[i0:i1,0:j1,U(k)+1]; v[n]=np.where(q,floor,floor2)[n]
    ibx(i0,i0+1,0,j1,k,k1,wall,'in'); ibx(i1-1,i1,0,j1,k,k1,wall,'in'); 
    if y1<13: ibx(i0,i1,j1-1,j1,k,k1,wall,'in')
    if y1>=13: [ibx(i,i+1,j,j+1,k,k1,wall,'in') for i in range(i0+9,i1-3,14) for j in(15,31)]
    if lamps:
        for i in range(i0+5,i1-3,9):
            for j in range(3,j1-3,9): one(i,i+2,j,j+2,k1,LAMP,'in')
    return k,k1
def panel(l,x0,x1,y,c1,c2,k,k1):  # panelled wall with pilasters, seen from the middle
    j=cy(y)-1
    for i in range(cx(x0)+1,cx(x1)-1): ibx(i,i+1,j,j+1,k,k1,c2 if i%6==0 else c1,'in')
    ibx(cx(x0)+1,cx(x1)-1,j,j+1,k+4,k+5,c2,'in')
def tables(l,x0,x1,ya,yb,cloth=WHITE,chair=CARPG,dx=9,dy=8,lampc=None):
    k=L[l]+2
    for i in range(cx(x0)+3,cx(x1)-5,dx):
        for j in range(cy(ya)+2,cy(yb)-4,dy):
            z=table(i,j,k,OAK,cloth); rbx(i+1,i+2,j+1,j+2,z,z+1,lampc or GOLD,'in')
            for(a,b,o) in((-2,1,-3),(4,1,5)): ibx(i+a,i+a+1,j+b,j+b+1,k,k+3,chair,'in'); 
            for b in(-2,4): ibx(i+1,i+2,j+b,j+b+1,k,k+3,chair,'in')
def sofa(i,j,k,c,w=6): ibx(i,i+w,j,j+2,k,k+2,c,'in'); ibx(i,i+w,j+2,j+3,k,k+5,c,'in'); ibx(i,i+1,j,j+3,k,k+4,c,'in'); ibx(i+w-1,i+w,j,j+3,k,k+4,c,'in')
def pillar(i,j,k,k1,c): ibx(i,i+2,j,j+2,k,k1,c,'in'); ibx(i-1,i+3,j-1 if j else 0,j+3,k1-2,k1,c,'in')
def palm(i,j,k,h=6):
    ibx(i,i+1,j,j+1,k,k+h,BRN,'in'); ibx(i-1,i+2,j,j+1,k+h,k+h+1,LEAF,'in'); ibx(i,i+1,max(0,j-1),j+2,k+h+1,k+h+2,LEAF,'in'); z=int(U(k+h+2)); rbx(i-1,i+2,max(0,j-1),j+2,z,z+2,LEAF,'in')
# cabins everywhere first
accom('G',82,126,3); accom('G',-118,-57,3); accom('F',63,126,3); accom('F',-126,-39,3); accom('E',-130,127,3); accom('E',-10,60,2)
accom('D',-131,130,3); accom('D',-46,72,1); accom('C',-131,131,3); accom('C',-86,79,1,12); accom('B',96,131,3); accom('B',-131,-103,3) if 0 else None; accom('B',-75,77,1,13); accom('A',26,72,1,13); accom('A',-30,26,1,13)
# mail, squash, pool, baths
k,k1=room('G',72,82,5,LINO,WHITE,top='F'); panel('G',72,82,5,CREAM,OAK2,k,k1); ibx(cx(77),cx(77)+1,0,cy(5),k,k+5,REDC,'in')
k,k1=room('G',60,71,1,LINO,WHITE) if 0 else (0,0)
k,k1=room('F',52.5,62.5,6,TILEW,TILEB,TILEB); ibx(cx(53.5),cx(61.5),0,cy(4),k,k+4,TILEW,'in'); ibx(cx(53.5)+1,cx(61.5)-1,0,cy(4)-1,k+1,k+4,POOL,'in'); panel('F',52.5,62.5,6,TILEW,TILEB,k,k1)
k,k1=room('F',34,45,5.5,TILEB,TEAL,C(424)); panel('F',34,45,5.5,TEAL,GOLD,k,k1); [sofa(i,9,k,REDC) for i in range(cx(35),cx(43),9)]; [pillar(i,4,k,k1,GOLD) for i in(cx(37),cx(41.5))]
k,k1=room('F',2,14,14,LINO,WHITE); tables('F',2,14,0,13,WHITE2,OAK,8,8); k,k1=room('F',24.5,33,14,LINO,WHITE); tables('F',24.5,33,0,13,WHITE2,OAK,8,8)
# first class: reception and dining saloon, D deck
k,k1=room('D',40,47,14,CARPR,WHITE); [sofa(i,8,k,CARPG,5) for i in(cx(41),)]; palm(cx(44),3,k); palm(cx(44),20,k)
k,k1=room('D',24.5,29,14,CARPR,WHITE); palm(cx(26),3,k); palm(cx(26),18,k); sofa(cx(25.5),9,k,CARPG,6)
k,k1=room('D',-6.5,15.5,14,TEAL,WHITE,CARPR); tables('D',-6.5,15.5,0,14,WHITE,CARPG,8,8,LAMP); [pillar(i,j,k,k1,WHITE) for i in range(cx(-3),cx(14),16) for j in(14,30)]
k,k1=room('D',-37,-16,14,LINO,WHITE,GREY); [ (ibx(i,i+5,4,7,k,k+5,STEEL),ibx(i,i+5,4,7,k+5,k+6,FIRE if n%2 else STEEL2),ibx(i,i+4,14,17,k,k+5,WHITE),ibx(i+1,i+3,15,16,k+5,k+7,COPPER)) for n,i in enumerate(range(cx(-35),cx(-18),8))]
k,k1=room('D',-66,-46.5,14,CARPR,OAK2,LINO); tables('D',-66,-46.5,0,14,WHITE,CARPR,8,8,LAMP); [pillar(i,14,k,k1,OAK) for i in range(cx(-62),cx(-48),14)]
# second class library, C; restaurant and cafe, B
k,k1=room('C',-66,-50,9,CARPG,OAK2); panel('C',-66,-50,9,OAK2,OAK,k,k1)
for i in range(cx(-65),cx(-52),9): [ibx(i+a,i+a+1,cy(9)-3,cy(9)-1,k,k+10,[REDC,BLUE,GREENC,YEL,BRN,WHITE,CARPB][(i+a)%7],'in') for a in range(7)]
tables('C',-66,-50,0,7,OAK,CARPG,9,9,LAMP)
k,k1=room('B',-61,-46.5,9,CARPR,OAK2); panel('B',-61,-46.5,9,OAK2,GOLD,k,k1); tables('B',-61,-46.5,0,8,WHITE,ROSE,8,8,LAMP)
k,k1=room('C',40,47,9,LINO,WHITE,WHITE2); ibx(cx(42),cx(45),8,10,k,k+6,OAK); 
# A deck: reading room, lounge, smoking room, palm court
k,k1=room('A',24,28.7,9,ROSE,WHITE); panel('A',24,28.7,9,WHITE,CREAM,k,k1); tables('A',24,28.7,0,8,WHITE,ROSE,9,9,LAMP)
k,k1=room('A',-6,15.5,10,CARPG,OAK2,TEAL); panel('A',-6,15.5,10,OAK2,GOLD,k,k1); tables('A',-6,15.5,0,5,OAK,CARPG,11,8,LAMP); [sofa(i,cy(10)-6,k,R([CARPG,CARPR,CARPB])) for i in range(cx(-4),cx(13),9)]; ibx(cx(4),cx(4)+6,cy(10)-3,cy(10)-1,k,k+8,WHITE); ibx(cx(4)+2,cx(4)+4,cy(10)-3,cy(10)-2,k,k+4,FIRE)
k,k1=room('A',-60,-46.5,10,TILEB,DWOOD,REDC); panel('A',-60,-46.5,10,DWOOD,GOLD,k,k1); tables('A',-60,-46.5,0,8,GREENC,CARPR,9,9,LAMP)
[ibx(i+a,i+a+2,cy(10)-1,cy(10),k+6,k+11,[C(4,.6,'#e04040'),C(1,.6,'#3f7fe0'),C(14,.6,'#f0c030'),C(10,.6,'#40b060')][(i+a//2)%4]) for i in range(cx(-58),cx(-49),7) for a in(0,2)]
k,k1=room('A',-71,-61,10,LINO,WHITE,GREENW); tables('A',-71,-61,0,9,WHITE,BRN,9,9); [palm(i,j,k) for i in(cx(-70),cx(-65),cx(-62.5)) for j in(6,18)]
# ---------------------------------------------------------------- cargo
for l,k0,kt in(('T',L['T']+1,L['O']),('O',L['O']+2,L['G'])):
    for xa,xb in((82,95),(97,107),(109,117),(-111,-99),(-96,-86)):
        for i in range(cx(xa)+1,cx(xb)-5,5):
            for j in range(0,40,5):
                n=int(rng.integers(1,5 if l=='T' else 2)); 
                for q in range(n):
                    if k0+q*6+6<kt: ibx(i,i+4+(q%2),j,j+4,k0+q*6,k0+q*6+6,R([CRATE,CRATE2,CRATE,MAIL,BRN,GREENC,STEEL2]),'in')
def car(x,k):
    i=cx(x); bx(x-2,x+7,0,3.2,k,L['G'],0,'in')
    for a in(2,11):
        put(lambda x_,y,h,a=a:((x_-(i+a+.5)/S+XO)**2+(h-(k/6+.45))**2<.24)&(y>.9)&(y<1.35),C(0)); 
    ibx(i,i+15,0,4,k+3,k+5,REDC); ibx(i+10,i+15,0,3,k+5,k+8,REDC); ibx(i+15,i+16,1,3,k+4,k+6,GOLD); ibx(i,i+8,0,4,k+5,k+7,REDC); ibx(i+1,i+7,0,3,k+7,k+8,BRN); ibx(i,i+1,0,4,k+7,k+10,C(0)); ibx(i+8,i+9,0,4,k+5,k+10,C(313)); rbx(i,i+9,0,4,int(U(k+10)),int(U(k+10))+2,C(0))
[ibx(i,i+1,j,j+1,L['T']+1,L['G'],STEEL2,'in') for a,b in((82,130),(-128,-57)) for i in range(cx(a),cx(b),14) for j in(4,14,24,34)]
car(99,L['O']+2)
# ---------------------------------------------------------------- watertight bulkheads
BH=[118.5,108,96,81,63.5,46.5,29.5,12.5,-4.5,-16.5,-38,-56,-76,-98,-112]
for b in BH:
    m=lambda x,y,h,b=b:(np.abs(x-b)<.34)&(h<14.2); put(m,STEEL2,'in',(b-1,b+1),(L['T'],L['E'])); 
# ---------------------------------------------------------------- boiler rooms: 29 boilers, the lengths cut open at the middle
FX=[50,19.5,-11,-41.5]
def boiler(x0,x1,yc,face):
    hc=L['T']/6+3.0; r=2.45
    s=lambda x,y,h:(np.hypot(y-yc,h-hc)<r)&(x>x0)&(x<x1); X_=(x0-1,x1+1); K_=(L['T'],L['T']+36)
    put(lambda x,y,h:(np.abs(y-yc)<1.5)&(h<hc-1)&(x>x0)&(x<x1),DSTEEL,'in',X_,K_); put(s,lambda x,y,h:np.where(np.floor(x)%2==0,BOILER,BOIL2),'in',X_,K_)
    if yc==0:
        put(lambda x,y,h:(np.hypot(y,h-hc)<r-.6)&(x>x0+.7)&(x<x1-.7),STEAM,'in',X_,K_); put(lambda x,y,h:(np.hypot(y,h-hc)<r-.6)&(x>x0+.7)&(x<x1-.7)&(h<hc+.8)&(np.floor(h*7.5)%2==0),COPPER,'in',X_,K_); put(lambda x,y,h:(np.hypot(y,h-hc)<r-.6)&(x>x0+.7)&(x<x1-.7)&(h<hc-.7),lambda x,y,h:np.where(hsh(np.floor(x*3),np.floor(h*6),2)<.5,FIRE,EMB),'in',X_,K_)
    for f in face:
        for o in(-1.35,0,1.35): put(lambda x,y,h,o=o,f=f:(np.hypot(y-yc-o,h-hc+.9+(.35 if o==0 else 0))<.5)&(np.abs(x-f)<.7),EMB,'full',X_,K_)
for a,b in zip(BH[3:9],BH[4:10]):
    w=a-b; mid=(a+b)/2
    ends=[(b+1.6,mid-1.1),(mid+1.1,a-1.6)] if w>14 else [(b+2.2,a-2.2)]
    for x0,x1 in ends:
        for yc in(0,5.25,10.4):
            if np.interp(max(abs(x0),abs(x1)) and x1,xx,HB[:,M(2.6)])>yc+2.4 and np.interp(x0,xx,HB[:,M(2.6)])>yc+2.4: boiler(x0,x1,yc,(x0,x1))
    for b_ in(a-1.3,b+.4): put(lambda x,y,h,b_=b_:(x>b_)&(x<b_+.95)&(h<4.8+1.6*hsh(np.floor(y*1.5),np.floor(x*2),4)),COAL,'in',(b_-1,b_+2),(L['T']+1,L['F']))
    [ibx(cx(mid)+q,cx(mid)+q+1,j,j+1,L['T']+1,L['F'],STEEL2,'in') for q in(0,) for j in(11,27)]
    [one(cx(mid)+q,cx(mid)+q+1,j,j+1,L['F'],LAMP,'in') for q in(-20,-8,8,20) for j in(6,20,34)]
def shaftbox(x0,x1,y1,k0,k1,wall,inner):
    i0,i1,j1=cx(x0),cx(x1),cy(y1); ibx(i0,i1,0,j1,k0,k1,wall); ibx(i0+1,i1-1,0,j1-1,k0,k1,inner)
SOOT=C(423)
for n,f in enumerate(FX):
    if n<3:
        put(lambda x,y,h:(np.abs(x-f)<3.6+11.5*np.clip(1-(h-7.3)/4.6,0,1))&(np.abs(x-f)>2.4+11.5*np.clip(1-(h-8.3)/4.6,0,1)-(h>11.2)*0)&(y<3.1),DSTEEL,'in',(f-17,f+17),(ck(7.2),L['F']+2))
        put(lambda x,y,h:(np.abs(x-f)<=2.4+11.5*np.clip(1-(h-8.3)/4.6,0,1))&(y<3.1)&((h>7.9)|(y>2.7)),lambda x,y,h:np.where(y>2.7,SOOT,0),'in',(f-17,f+17),(ck(7.2),L['F']+2))
    shaftbox(f-3.9,f+3.9,3.4,L['F'] if n<3 else L['E'],L['R']+5,WHITE2,0); i0,i1=cx(f-3.9)+1,cx(f+3.9)-1; ibx(i0,i1,cy(3.4)-2,cy(3.4)-1,L['F'] if n<3 else L['E'],L['R'],SOOT)
    [ibx(i,i+1,cy(3.4)-3,cy(3.4)-2,L['F'] if n<3 else L['E'],L['R'],STEEL2) for i in range(i0+3,i1-1,5)]; [ibx(i0,i1,cy(3.4)-3,cy(3.4),k,k+2,STEEL2) for k in range((L['F'] if n<3 else L['E'])+4,L['R'],24)]
# ---------------------------------------------------------------- engines
clear(-37.6,-16.8,14.2,L['T']+1,L['E']); clear(-55.6,-38.4,14.2,L['T']+1,L['F'])
ibx(cx(-37.6),cx(-16.8),0,45,L['T']+1,L['T']+2,GREY,'in')
kT=L['T']+1; hT=kT/6; yE=5.6
put(lambda x,y,h:(np.abs(y-yE)<2.2)&(x>-36)&(x<-18.5)&(h<hT+1.0),DSTEEL,'in',(-37,-17)); put(lambda x,y,h:(np.hypot(y-yE,h-hT-2.0)<.5)&(x>-38)&(x<-18),STEEL2,'in',(-39,-17))
for xc,r in((-34,1.75),(-29.6,1.5),(-25.2,1.9),(-20.8,1.75)):
    put(lambda x,y,h:(np.hypot(x-xc,y-yE)<r)&(h>hT+7.2)&(h<hT+11),lambda x,y,h:np.where(np.floor(h*2)%4==0,GOLD,TEAL),'in',(xc-3,xc+3)); put(lambda x,y,h:(np.hypot(x-xc,y-yE)<r*.5)&(h>=hT+11)&(h<hT+11.5),STEEL2,'in',(xc-3,xc+3))
    for a in(-1.4,1.4):
        put(lambda x,y,h,a=a:(np.abs(y-yE-a*(1+.35*(1-(h-hT)/7.4)))<.45)&(np.abs(x-xc)<.7)&(h<hT+7.4),STEEL,'in',(xc-2,xc+2),(kT,NZO))
    put(lambda x,y,h:(np.abs(y-yE)<.35)&(np.abs(x-xc)<.4)&(h>hT+2)&(h<hT+7.3),C(151),'in',(xc-2,xc+2)); put(lambda x,y,h:(np.hypot(y-yE,h-hT-2.0)<1.15)&(np.abs(np.abs(x-xc)-.8)<.34),COPPER,'in',(xc-2,xc+2))
for k in(kT+22,kT+42): put(lambda x,y,h:(x>-37)&(x<-17.5)&((np.abs(y-2.6)<.5)|(np.abs(y-8.8)<.7)),GREY,'empty',(-38,-17),(k,k+1)); 
[ibx(i,i+1,j,j+1,kT,kT+48,STEEL2,'in') for i in range(cx(-37),cx(-17),15) for j in(7,27)]
for k in(kT+22,kT+42): [ibx(i,i+1,7,8,k+1,k+6,YEL) for i in range(cx(-37),cx(-17),4)]; ibx(cx(-37),cx(-17.3),7,8,k+5,k+6,YEL)
[one(cx(q),cx(q)+2,j,j+2,L['E'],LAMP,'in') for q in(-35,-31,-27,-23,-19) for j in(3,16,30)]
# turbine on the centre shaft
hs=4.4; put(lambda x,y,h:(y<1.9)&(x>-52)&(x<-41)&(h<hs),DSTEEL,'in',(-54,-39),(kT,NZO)); put(lambda x,y,h:(np.hypot(y,h-hs-.4)<2.9*(1-.25*np.abs(np.abs(x+46.5)-3)/3))&(x>-52)&(x<-41),lambda x,y,h:np.where(np.floor(x*1.5)%3==0,GOLD,TEAL),'in',(-54,-39)); put(lambda x,y,h:(np.hypot(y,h-hs-.4)<2.0)&(x>-51)&(x<-42),lambda x,y,h:np.where(np.floor(x*3)%2==0,STEEL2,C(151)),'in',(-54,-39)); 
put(lambda x,y,h:(np.hypot(y-8,h-4.7)<2.4)&(x>-53)&(x<-41),lambda x,y,h:np.where(np.floor(x)%4==0,STEEL2,GREENC),'in',(-54,-39)); [one(cx(q),cx(q)+2,j,j+2,L['F'],LAMP,'in') for q in(-53,-48,-43) for j in(3,16,28)]
put(lambda x,y,h:(np.abs(y-8)<1.6)&(h<4.7)&(x>-53)&(x<-41),DSTEEL,'empty',(-54,-39),(kT,30))
# dynamos
for xc in(-60,-65,-70): put(lambda x,y,h:(np.hypot(y-2.6,h-3.4)<1.4)&(np.abs(x-xc)<1.0),lambda x,y,h:np.where(np.hypot(y-2.6,h-3.4)<.6,GOLD,COPPER),'in',(xc-2,xc+2),(kT,NZO)); put(lambda x,y,h:(np.abs(y-2.6)<1.2)&(np.abs(x-xc-2)<.9)&(h<3.9),GREENC,'in',(xc-1,xc+4),(kT,NZO)); put(lambda x,y,h:(np.abs(y-2.6)<1.5)&(np.abs(x-xc)<1.3)&(h<2.6),DSTEEL,'in',(xc-2,xc+2),(kT,NZO))
slab('O',-75.6,-56.4,LINO2,STEEL2); [one(cx(q),cx(q)+2,5,7,L['O'],LAMP,'in') for q in(-73,-67,-61)]
# ---------------------------------------------------------------- shafts, propellers, rudder
put(lambda x,y,h:(np.hypot(y,h-4.2)<.55)&(x<-41)&(x>-122.5),STEEL2,None,(-124,-40)); [ibx(cx(q),cx(q)+2,0,2,kT,ck(4),DSTEEL,'in') for q in range(-115,-55,5)]
put(lambda x,y,h:(np.hypot(y-lerp(5.6,6.1,(-38-x)/70),h-4.2)<.5)&(x<-36)&(x>-117),STEEL2,None,(-118,-35)); [ibx(cx(q),cx(q)+2,cy(5.3),cy(6.3),kT,ck(4),DSTEEL,'in') for q in range(-100,-55,5)]
put(lambda x,y,h:(np.hypot(y-6.1,(h-4.2))<np.clip(1.5*(x+116)/14,.0,1.5))&(x>-115.5)&(x<-99),RED[0],'empty',(-116,-98)); put(lambda x,y,h:(np.abs(h-4.2)<.55)&(y<6.1)&(x>-114.5)&(x<-106),RED[0],'empty',(-116,-98))
put(lambda x,y,h:(x>-124.2)&(x<-119.8)&(h>1.3)&(h<7.2),0,None,(-126,-119)); put(lambda x,y,h:(np.hypot(y,h-4.2)<.6)&(x<-119)&(x>-123.4),BRONZE,None,(-124,-118))
def prop(x0,yc,hc,r,n,ph):
    def f(x,y,h):
        a=np.arctan2(h-hc,y-yc); q=np.hypot(y-yc,h-hc); u=((a-ph)/(2*np.pi)*n)%1; u=np.minimum(u,1-u)*2*np.pi/n; w=r*.30*np.sqrt(np.clip(1-((q-r*.6)/(r*.45))**2,0,1))+.25*(q<r*.6); return (u*q<w)&(q<r)&(np.abs(x-x0-(((a-ph)/(2*np.pi)*n+.5)%1-.5)*.6)<.5)
    put(f,BRONZE,'empty',(x0-2,x0+2),(0,70)); put(lambda x,y,h:(np.hypot(y-yc,h-hc)<.8*np.clip((x-x0+1.9)/1.6,0,1))&(x<x0+1.0),BRONZE,None,(x0-3,x0+2),(0,70))
prop(-121.8,0,4.2,2.55,4,.78); prop(-116.3,6.1,4.2,3.55,3,np.pi/2); put(lambda x,y,h:(np.hypot(y-6.1,h-4.2)<.45)&(x<-112)&(x>-117.6),STEEL2,None,(-118,-111))
put(lambda x,y,h:(y<.4)&(x<-124.7)&(x>-124.9-5.0*np.sqrt(np.clip(1-((h-6.4)/6.4)**2,0,1)))&(h>.8)&(h<14.5),RED[1],'empty',(-132,-124)); put(lambda x,y,h:(y<.4)&(x<-124.2)&(x>-125.2)&(h>.3)&(h<14),RED[1],'empty',(-132,-124)); put(lambda x,y,h:(y<.4)&(x>-125)&(x<-119)&(h<1.3),RED[1],'empty',(-132,-118))
# ---------------------------------------------------------------- grand staircases
def stairs(x0,x1,levels,yw=5.0,dome=True):
    lo=L[levels[0]]+2; hi=L['R']; clear(x0,x1,yw,lo,L['S']); ibx(cx(x0)+1,cx(x1)-1,0,cy(yw)-1,L['S'],L['S']+2,0)
    for a,b in zip(levels,levels[1:]+['R']):
        k,k1=L[a]+2,L[b]; ibx(cx(x0),cx(x0)+1,0,cy(yw),k,k1,OAK2,'in' if a!='S' else None); ibx(cx(x1)-1,cx(x1),0,cy(yw),k,k1,OAK2,'in' if a!='S' else None); j=cy(yw)-1
        for i in range(cx(x0),cx(x1)): ibx(i,i+1,j,j+1,k,k1,OAK if i%5==0 else OAK2)
        ibx(cx(x0),cx(x1),j,j+1,k+5,k+6,OAK); [ibx(i,i+3,j-1,j,k+7,k+11,GLASSD if (i//10)%2 else R([ROSE,BLUEW,GREENW])) for i in range(cx(x0)+4,cx(x1)-4,10)]
        if a!='S': ibx(cx(x0),cx(x1),j-1,j+1,k1-2,k1,OAK); ibx(cx(x0),cx(x0)+2,0,j+1,k1-2,k1,OAK); ibx(cx(x1)-2,cx(x1),0,j+1,k1-2,k1,OAK)
        # floor with a well, a flight down the middle
        a!=levels[0] and ibx(cx(x0),cx(x1),0,j+1,L[a],L[a]+2,OAK); 
        q=(((np.arange(cx(x0)+1,cx(x1)-1)+1)//2)[:,None]+((np.arange(0,j)+1)//2)[None,:])%2; V[cx(x0)+1:cx(x1)-1,0:j,top1(L[a]+2)]=np.where(q,WHITE,C(0) if a!='S' else CREAM)
    w0,w1=cx(x0)+4,cx(x1)-4
    for a,b in zip(levels,levels[1:]):
        k0,k1=L[a]+2,L[b]+2; ibx(w0+6,w1,0,8,L[b],L[b]+2,0); z0,z1=int(U(k0)),int(U(k1)); n=z1-z0   # one step per layer
        for q in range(n):
            i=w0+int(q*(w1-w0-1)/n); z=z0+q; rbx(i,i+3,0,6,z,z+1,CARPR); rbx(i,i+3,5,6,z,z+1,OAK); rbx(max(w0,i-3),i,0,6,z,z+1,OAK); rbx(i+1,i+2,6,7,max(z0,z-2),min(z+8,int(U(L[b])) if q<n-8 else z1+5),OAK)
            if q%5==0: rbx(i+1,i+2,6,7,z+6,z+8,GOLD)
        ibx(w0+5,w1,8,9,k1,k1+5,OAK); ibx(w0+5,w0+6,6,9,k1,k1+5,OAK)
        [ibx(i,i+1,8,9,k1+1,k1+4,GOLD) for i in range(w0+6,w1,2)]
        ibx(w0+1,w0+2,6,7,k0,k0+8,OAK); ibx(w0+1,w0+2,6,7,k0+8,k0+10,LAMP)
    if dome:
        xm=(x0+x1)/2; kr=L['R']; ibx(cx(x0),cx(x1),0,cy(yw),kr,kr+2,WHITE)
        put(lambda x,y,h:(((x-xm)/4.2)**2+(y/3.6)**2<1),0,None,(x0,x1),(kr,kr+2))
        f=lambda x,y,h,q=0:(((x-xm)/(4.9-q))**2+(y/(4.3-q))**2+((h-kr/6)/(2.3-q*.7))**2<1); put(lambda x,y,h:f(x,y,h)&~f(x,y,h,.75),lambda x,y,h:np.where((np.floor(x*S)%5==0)|(np.floor(y*S)%5==0)|(np.floor(h*7.5)%9<2),WHITE,GLASSD),None,(x0-1,x1+1),(kr,kr+20))
        ibx(cx(xm)-1,cx(xm)+1,0,1,kr-2,kr+13,GOLD); put(lambda x,y,h:(((x-xm)/1.2)**2+(y/1.2)**2<1),LAMP,None,(x0,x1),(kr-3,kr-1))
# ---------------------------------------------------------------- boat deck houses
def house(x0,x1,y1,k0,k1,win=True,c=WHITE,rf=0,roof=True,every=5):
    m=(X[:,:,0]>x0)&(X[:,:,0]<x1-(Y[:,:,0]/y1)**2*rf)&(Y[:,:,0]<y1); r=ring(m,1,True); col(m&~r,k0,k1,0); col(r,k0,k1,c)
    if roof: col(m,k1,k1+1,WHITE2); col(m,k1+1,k1+2,C(151))
    if win:
        w=r&(((i_%every)<2)&(Y[:,:,0]>y1-.34)|((np.arange(NH)[None,:]%every<2)&(Y[:,:,0]<y1-.67))); col(w,k0+6,k0+11,np.where(hsh(i_//every,np.arange(NH)[None,:]//every,k0)<.85,WIN[1],DARKW)[:,:,None])
    return m
kS,kR=L['S']+2,L['R']
house(55,72,7.6,kS,kR,rf=2.2); house(40.5,55,5.6,kS,kR); stairH=house(28.7,40.5,5.2,kS,kR,roof=False); house(24,28.7,5.2,kS,kR); house(-6,15.5,6.4,kS,kR-6); house(15.5,24,4.2,kS,kR); house(-16,-6,4.2,kS,kR)
house(-37,-32,4.2,kS,kR-4); house(-46,-37,4.4,kS,kR); house(-59,-47,5.4,kS,kR-7); house(-71,-62,5,kS,kR-2)
house(-31.5,-21.5,5.2,kS,kR,roof=False)
stairs(28.7,40.5,['E','D','C','B','A','S']); stairs(-31.5,-21.5,['C','B','A','S'],5.0)
# rooms of the officers and the wheelhouse
for x in(59,63): bx(x,x+.34,0,7.3,kS,kR,OAK2)
bx(68,69,0,5,kR-1,kR,LAMP); ibx(cx(67.5),cx(67.5)+1,0,1,kS,kS+5,GOLD); put(lambda x,y,h:(np.hypot(y,h-(kS+6)/6)<.75)&(np.hypot(y,h-(kS+6)/6)>.4),OAK,None,(67.5,67.84),(kS,kR)); bx(56,57.5,2,4,kR-1,kR,LAMP); bx(60.5,61.5,2,4,kR-1,kR,LAMP); bed(cx(60),3,kS,CARPB); bed(cx(56),3,kS,CARPB)
# bridge wings with cabs, compass platform
bx(68.2,71.6,7.6,14.0,kS+6,kS+7,WHITE,'empty'); [bx(68.2+q,68.54+q,y,y+.34,kS,kS+7,WHITE) for q in(0,3.06) for y in(8.5,10.3,12)]
m=(X[:,:,0]>68.3)&(X[:,:,0]<71.7)&(Y[:,:,0]>11.9)&(Y[:,:,0]<14.3); r=ring(m,1,True)|(m&(Y[:,:,0]<12.3)); col(r,kS,kS+15,WHITE); col(r&(i_%3>0),kS+7,kS+12,WIN[2]); col(m,kS+15,kS+17,WHITE); bx(69.6,70.3,14.3,14.7,kS+9,kS+12,WHITE)
# casing tops, funnels
for f in FX:
    bx(f-5.2,f+5.2,0,4.4,kR,kR+5,WHITE); bx(f-3.4,f+3.4,0,2.9,kR,kR+6,0)
    ax=lambda x,h:(x-(f-(h-31)*.155))
    put(lambda x,y,h:((ax(x,h)/3.75)**2+(y/2.95)**2<1)&~((ax(x,h)/3.05)**2+(y/2.25)**2<1),lambda x,y,h:np.where(h>49.2,FBLK,pick(BUFF,hsh(np.floor(x),np.floor(h/1.3),1))),None,(f-9,f+6),(kR+3,ck(53.3)))
    for a in(49.0,40): put(lambda x,y,h:((ax(x,h)/4.05)**2+(y/3.25)**2<1)&~((ax(x,h)/3.05)**2+(y/2.25)**2<1)&(np.abs(h-a)<.2),BUFF[1] if a<45 else FBLK,None,(f-9,f+6),(kR+3,NZO))
    if f!=FX[3]: put(lambda x,y,h:(np.hypot(ax(x,h)-4.1,y)<.36),BUFF[1],None,(f-9,f+7),(kR+4,ck(51.5))); put(lambda x,y,h:(np.hypot(ax(x,h)-4.3,y)<.75),GOLD,None,(f-9,f+7),(ck(43),ck(44)))
    put(lambda x,y,h:(np.hypot(ax(x,h)+4.1,y)<.3),BUFF[1],None,(f-9,f+7),(kR+4,ck(49.5)))
# cowl vents, skylights, tanks
def cowl(x,y,k,h=9,c=WHITE):
    i,j=cx(x),cy(y); ibx(i,i+2,j,j+2,k,k+h,c); ibx(i-1,i+3,max(0,j-1),j+3,k+h,k+h+4,c); ibx(i+2,i+3,j,j+2,k+h+1,k+h+3,REDC)
for f in FX:
    for a in(-7.6,7.0):
        for y in(2.6,): cowl(f+a,y,kR+2 if V[cx(f+a),cy(y),top1(kR+2)] else kS,8)
    cowl(f-3,6.2,kS,12); cowl(f+3,6.2,kS,12)
def sky(x0,x1,y1,k):
    for q in range(5): bx(x0,x1,0,y1-q*.34,k+q,k+q+1,WHITE)
    for q in range(1,5): [ibx(i,i+2,cy(y1-q*.34)-1,cy(y1-q*.34),k+q,k+q+1,GLASSD) for i in range(cx(x0)+1,cx(x1)-2,3)]
sky(-3,11,3,kR-4); sky(-57,-49,2.6,kR-5); sky(-36.3,-32.8,2.2,kR-2)
# lifeboats: 16 and 2 collapsible ones, on chocks under their davits
def boat(xc,yc,k,l=9.1,hh=5):
    def f(x,y,h,g=0): t=np.abs(x-xc)/(l/2); z=(h-k/6)/(hh/6); return (np.abs(y-yc)<(1.35-g)*np.sqrt(np.clip(1-t**2.4,0,1))*np.clip(.45+z*.75,0,1))&(t<1)
    put(lambda x,y,h:f(x,y,h),lambda x,y,h:np.where(h>(k+hh-1)/6,C(84),WHITE),None,(xc-5,xc+5),(k,k+hh)); put(lambda x,y,h:f(x,y,h,.25+(h-(k+hh)/6)*1.5),CANVAS,None,(xc-5,xc+5),(k+hh,k+hh+3))
    for a in(-l*.3,l*.3): bx(xc+a,xc+a+.67,yc-1,yc+1,k-3,k,OAK)
    for a in(-l*.42,l*.42): i=cx(xc+a); j=cy(yc+1.55)-1; ibx(i,i+1,j,j+1,kS,k+13,WHITE); ibx(i,i+1,j-5,j+1,k+13,k+14,WHITE); ibx(i,i+1,j-5,j-4,k+7,k+14,ROPE,'empty')
for x in(62.0,50.5,40.5,30.5,-33.5,-44,-54.5,-65): boat(x,12.3,kS+3,7.8 if x==62 else 9.1)
boat(55.5,9.0,kS+1,7,3) if 0 else None
col(e&(X[:,:,0]<71)&~((np.abs(X[:,:,0]-62)<5)|(np.abs(X[:,:,0]-40.5)<15.6)|(np.abs(X[:,:,0]+49.3)<21)),kS+4,kS+6,WHITE,'empty'); col(e&(i_%4==0)&(X[:,:,0]<71)&~((np.abs(X[:,:,0]-62)<5)|(np.abs(X[:,:,0]-40.5)<15.6)|(np.abs(X[:,:,0]+49.3)<21)),kS,kS+4,WHITE,'empty'); col(e&(X[:,:,0]>=71),kS,kS+7,WHITE,'empty')
# benches
for l,y,xs in(('S',8.8,range(-20,28,6)),('A',11,range(-70,70,7))): [(ibx(cx(x),cx(x)+6,cy(y),cy(y)+2,L[l]+2,L[l]+5,OAK2,'empty'),ibx(cx(x),cx(x)+6,cy(y),cy(y)+1,L[l]+5,L[l]+8,OAK2,'empty')) for x in xs]
# ---------------------------------------------------------------- open decks fore and aft
kB,kC=L['B']+2,L['C']+2
deckB=I[:,:,U(L['B']-2)]; deckC=I[:,:,U(L['C']-2)]; x2=X[:,:,0]
col(ring(deckB,1,True)&(x2>112),kB,kB+7,WHITE); rail(deckB&(x2>95.5)&(x2<112.5),kB); rail(deckB&(x2<-102.2),kB); rail(deckB&(x2>-87.6)&(x2<-76),kB)
col(ring(deckC,1,True)&(((x2>80)&(x2<95.5))|((x2<-87.6)&(x2>-102.2))),kC,kC+7,WHITE)
for x in(95.5,79.6,-87.6,-102.6): col(deckC&(np.abs(x2-x-.17)<.35),kC,L['B'],WHITE); [ibx(cx(x),cx(x)+2,j,j+3,kC,kC+12,DWOOD,'full') for j in(8,26)]
def hatch(x0,x1,y1,k): bx(x0,x1,0,y1,k,k+4,STEEL); bx(x0+.33,x1-.33,0,y1-.33,k+4,k+5,CANVAS); [bx(q,q+.34,0,y1,k+5,k+6,OAK) for q in np.arange(x0+.5,x1-.5,1.33)]
hatch(101,106,2.8,kB); hatch(89.5,94,3,kC); hatch(81.5,86.5,3,kC); hatch(-94,-89.5,2.6,kC); hatch(-101,-97,2.6,kC); hatch(-110,-106,2.4,kB)
def crane(x,y,k,d=1): i,j=cx(x),cy(y); ibx(i-1,i+2,j-1,j+2,k,k+4,GREY); ibx(i,i+1,j,j+1,k+4,k+20,GREY); [ibx(i+d*q if d>0 else i-q,i+d*q+3 if d>0 else i-q+3,j,j+1,k+12+q*2//1,k+14+q*2,GREY) for q in range(0,15)]; e_=i+d*15; ibx(e_,e_+1,j,j+1,k+24,k+42,ROPE,'empty')
crane(87.9,7.5,kC,-1); crane(-95.5,7,kC,1); crane(-104,6,kB,-1); crane(77.5,0,kB,1) if 0 else None
for x,y in((121,1.8),(114.5,2.6)): put(lambda a,y_,h:(np.hypot(a-x,y_-y)<.75),GREY,None,(x-1,x+1),(kB,kB+5)); put(lambda a,y_,h:(np.hypot(a-x,y_-y)<1.0),STEEL,None,(x-2,x+2),(kB+5,kB+7))
bx(115,126,1.7,2.04,kB,kB+1,DSTEEL); bx(109.5,110,0,9,kB,kB+5,WHITE); put(lambda a,y,h:(np.abs(a-(110-y*.35))<.4)&(y<9.4),WHITE,None,(105,111),(kB,kB+5))
put(lambda a,y,h:(np.hypot(a-128,y)<.4),WHITE,None,(127,129),(kB,kB+18)); bx(124,131,0,.34,kB+17,kB+19,WHITE)      # anchor crane
for x,y in((118,6),(123,3.8),(100,8.5),(-128,6),(-117,10),(-107,11)): bx(x,x+.67,y,y+.67,kB,kB+4,STEEL); bx(x+1.33,x+2,y,y+.67,kB,kB+4,STEEL)
for x in(107.5,99,-104.5): cowl(x,4.6,kB,7)
# anchors
for i in range(cx(119.5),cx(123)):
    a=(i+.5)/S-XO
    for k in range(M(13.6),M(18)):
        h=(k+.5)/7.5; j=int(I[i,:,k].sum())
        if j and ((abs(a-121.3)<.35)or(h<14.5 and abs(a-121.3)<1.6)or(h<15.4 and 1.0<abs(a-121.3)<1.65)): V[i,j:j+2,k]=STEEL2
# poop: docking bridge, shelter, benches
house(-108,-103,3.5,kB,kB+14) if 0 else None
[ibx(cx(-113.5),cx(-113.5)+1,j,j+1,kB,kB+15,WHITE) for j in range(1,33,6)]; [ibx(cx(-111.5),cx(-111.5)+1,j,j+1,kB,kB+15,WHITE) for j in range(1,33,6)]; put(lambda a,y,h:(a<-111)&(a>-114)&(y<11.6),OAK2,None,(-115,-110),(kB+15,kB+17)); [ibx(i,i+1,0,35,kB+20,kB+22,WHITE) for i in(cx(-114),cx(-111.4))]; [ibx(i,i+1,j,j+1,kB+17,kB+20,WHITE) for i in(cx(-114),cx(-111.4)) for j in range(0,35,4)]; ibx(cx(-114),cx(-111),34,35,kB+17,kB+22,WHITE)
[(ibx(cx(x),cx(x)+6,cy(y),cy(y)+2,kB,kB+3,OAK2,'empty')) for x in(-118,-121.5,-125) for y in(2,4.5)]
# ================================================================ whole ship
W=np.concatenate([V[:,::-1,:],V],1); NY=2*NH; del V,IN
dI=I
def sheer(x): u=np.abs(x)/134.; return np.where(x>0,2.9,1.6)*u**2.3
sh=np.round(sheer(xx)*7.5).astype(int)
def srcmap(s):
    k=np.arange(NZ); a=15; b=100   # stretched between these layers
    return np.where(k<a,k,np.where(k<b+s,np.round(a+(k-a)*(b-a)/(b+s-a)).astype(int),k-s))
for i in range(NX): W[i]=W[i][:,np.clip(srcmap(sh[i]),0,NZ-1)]
SK=lambda x:int(sh[min(NX-1,max(0,cx(x)))])
# ---------------------------------------------------------------- names
F5={'T':['#####','..#..','..#..','..#..','..#..','..#..','..#..'],'I':['###','.#.','.#.','.#.','.#.','.#.','###'],'A':['.###.','#...#','#...#','#####','#...#','#...#','#...#'],'N':['#...#','##..#','##..#','#.#.#','#..##','#..##','#...#'],'C':['.####','#....','#....','#....','#....','#....','.####'],'L':['#...','#...','#...','#...','#...','#...','####'],'V':['#...#','#...#','#...#','.#.#.','.#.#.','.#.#.','..#..'],'E':['####','#...','#...','###.','#...','#...','####'],'R':['####.','#...#','#...#','####.','#.#..','#..#.','#...#'],'P':['####.','#...#','#...#','####.','#....','#....','#....'],'O':['.###.','#...#','#...#','#...#','#...#','#...#','.###.']}
def text(s): 
    rows=['']*7
    for ch in s: rows=[a+b+'.' for a,b in zip(rows,F5[ch])]
    return np.array([[c=='#' for c in r] for r in rows])
NAME=C(18,.35,'#f4d58a'); ROW=[15,13,10,8,5,3,0,18]; rows=lambda v:range(ROW[v],ROW[v]+[3,2,3,2,3,2,3][v]); t=text('TITANIC'); w=t.shape[1]
def sidename(x0,k0,sg,t):
    for u in range(t.shape[1]):
        i=cx(x0)+u if sg<0 else cx(x0)+t.shape[1]-1-u
        for v in range(7):
            if t[v,u]:
                for q in rows(v):
                    k=k0+q+int(sh[cx(x0)+t.shape[1]//2]); c=W[i,:,k]; jj=np.nonzero(c)[0]
                    if len(jj): j=jj[0] if sg<0 else jj[-1]; W[i,j,k]=NAME
for sg in(-1,1): sidename(107,int(U(L['D']+2)),sg,t)
for word,k0 in(('TITANIC',int(U(L['D']+2))),('LIVERPOOL',int(U(L['E']+3)))):
    t=text(word)
    for u in range(t.shape[1]):
        j=NH+t.shape[1]//2-u
        for v in range(7):
            if t[v,u]:
                k=k0+SK(-130)
                for q in rows(v):
                    ii=np.nonzero(W[:,j,k+q])[0]
                    if len(ii): W[ii[0],j,k+q]=NAME
# ---------------------------------------------------------------- masts and rigging, thin lines that never step diagonally
def setc(i,j,k,c,only=True):
    if 0<=i<NX and 0<=j<NY and 0<=k<NZ and (W[i,j,k]==0 or not only): W[i,j,k]=c
def line(p,q,c):
    if p[2]>q[2]: p,q=q,p
    i,j=int(p[0]),int(p[1]); n=q[2]-p[2]
    for k in range(p[2],q[2]+1):
        t=(k-p[2])/max(n,1); ti,tj=p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t; setc(i,j,k,c)
        di,dj=ti-i,tj-j
        if max(abs(di),abs(dj))<.6: continue
        if abs(di)>=abs(dj):
            while abs(ti-i)>=.6: i+=int(np.sign(ti-i)); setc(i,j,k,c)
        else:
            while abs(tj-j)>=.6: j+=int(np.sign(tj-j)); setc(i,j,k,c)
kB=int(U(kB)); kS=int(U(kS)); MASTC=C(509); rake=.105
def mast(x,k0,htop,r):
    for k in range(k0,M(htop)):
        h=k/7.5; f=(h-k0/7.5)/(htop-k0/7.5); c=x-(h-k0/7.5)*rake; rr=r*(1-.55*f); a=np.arange(cx(x)-40,cx(x)+8); b=np.arange(NH-4,NH+4); q=((a+.5)/S-XO-c)[:,None]**2+((b+.5-NH)/S)[None,:]**2<max(rr,.36)**2; g=W[a[0]:a[-1]+1,b[0]:b[-1]+1,k]; g[q]=MASTC
    return lambda h:(cx(x-(h-k0/7.5)*rake),NH,M(h))
kf=kB+SK(96); km=kB+SK(-85.5)
fm=mast(96.5,kf,73,.62); mm=mast(-85.5,km,72,.6)
i,j,k=fm(41); 
for a in range(-2,5):
    for b in range(-3,3):
        r=np.hypot(a-1,b+.5)
        if r<3.2: setc(i+a,j+b,k,WHITE,False); setc(i+a,j+b,k+1,WHITE,False)
        if 2.1<r<3.2:
            for q in range(2,9): setc(i+a,j+b,k+q,WHITE)
setc(i+3,j-1,k+8,MASTL) if 0 else None
for m_,h in((fm,47),(mm,46)):
    i,j,k=m_(h); 
    for q in range(4): setc(i+2,j,k+q,MASTL); setc(i+2,j-1,k+q,MASTL)
def deckk(x,y=None): return kB+SK(x)
def collar(m_,h):
    i,j,k=m_(h); W[i-4:i+5,j-3:j+3,k+1:k+3]=MASTC; return i,j,k
for m_,xm in((fm,96.5),(mm,-85.5)):
    for a in(-7,-4.5,-2,.5):
        for sg in(-1,1):
            xb=xm+a-1; hb=I[cx(xb),:,U(L['C']-3)].sum() if not(isl|fc|poop)[cx(xb)] else I[cx(xb),:,U(L['B']-3)].sum(); kd=int(U((L['B'] if (isl|fc|poop)[cx(xb)] else L['C'])+2))+int(sh[cx(xb)]); p=collar(m_,56); line((cx(xb),NH+(hb-2 if sg>0 else -hb+1),kd),(p[0]+[-3,-1,1,3][int((a+7)/2.5)],p[1]+(-3 if sg<0 else 2),p[2]),ROPE)
p=collar(fm,66); p=(p[0]+3,p[1],p[2]); line((cx(129.5),NH,deckk(129.5)),p,ROPE); p=collar(fm,56); p=(p[0]+4,p[1],p[2]); line((cx(118),NH,deckk(118)),p,ROPE); p=collar(mm,66); p=(p[0]-3,p[1],p[2]); line((cx(-129),NH,deckk(-129)),p,ROPE); p=collar(mm,56); p=(p[0]-4,p[1],p[2]); line((cx(-116),NH,deckk(-116)),p,ROPE)
# derricks on the foremast
i,j,k=fm(27); 
for sg in(-1,1): line((i-2,NH+(2 if sg>0 else -3),fm(28)[2]-22),(i-30,NH+(7 if sg>0 else -8),fm(28)[2]+34),MASTC) if 0 else None
for f in FX:
    for a0,a1 in((-1.5,-6),(1.5,5.5),(-.5,-1.5)):
        for sg in(-1,1):
            h=48.2; xt=f-(h-31)*.155+a0; ii=cx(xt); kt=M(h)+SK(xt); jj=np.nonzero(W[ii,:,kt])[0]; jt=(jj[-1] if sg>0 else jj[0]); xb=f+a1; line((cx(xb),NH+(24 if sg>0 else -25),kS+int(sh[cx(xb)])),(ii,int(jt)+(1 if sg>0 else -1),kt),WIRE); W[ii-1:ii+2,(int(jt)-1 if sg>0 else int(jt)-1):int(jt)+2,kt+1:kt+3]=BUFF[1]
# flags
i=cx(-132.6); k0=kB+SK(-132.6)
for k in range(k0,k0+70): setc(i,NH,k,BLUE if k>=k0+38 and k<k0+68 else WHITE,False)
UJ=['BWBBRBBWB','BBWBRBWBB','RRRRRRRRR','BBWBRBWBB','BWBBRBBWB']
for a in range(20):
    for q in range(28):
        row=int((27-q)/2.55); c=REDC if 0 else BLUE
        if a<9 and row<5: c={'B':BLUE,'W':WHITE,'R':REDC}[UJ[row][a]]
        setc(i-1-a,NH,k0+40+q-(a//5),c,False)
i=cx(133.2); k0=kB+SK(133)+8
for k in range(k0-8,k0+42): setc(i,NH,k,WHITE)
i,j,k=mm(70)
for a in range(16):
    for q in range(23):
        u=q*.8; setc(i-1-a,NH,k-28+q,WHITE if ((abs(u-9)<5 and abs(a-7)<1.2+abs(5-abs(u-9))*.35)) else REDC,False) ; W[i-1:i+1,NH-1:NH+1,k-28+q]=REDC # house flag, a white star on red
# lights of the ship
j=NH+cy(14.5); [W.__setitem__((slice(cx(70),cx(70)+2),slice(NH+cy(14.0),NH+cy(14.6)),slice(kS+SK(70)+10,kS+SK(70)+14)),REDL), W.__setitem__((slice(cx(70),cx(70)+2),slice(NH-cy(14.6),NH-cy(14.0)),slice(kS+SK(70)+10,kS+SK(70)+14)),GREENL)]
# ---------------------------------------------------------------- people
COAT=[C(0),C(6),C(320),C(1),C(288),C(86),C(19),C(10022),C(219)]; PANT=[C(0),C(8),C(423)]; HAT=[C(0),C(19),WHITE]
n=0; calls=0
# The steps of the sheer lie elsewhere than in the old half cells. So that everybody stays at the old place, these tries are decided as they were: no place / a place with only a step of the deck beside it
FULL={98,108,120,131,393,526,567,797,799,815,885,962,981,990,1063,1064,1079,1098,1106,1113,1115,1391}
FREE={270,399,425,606,820,830,837,909,923,985,1045,1049,1068,1082,1083,1084,1092,1118,1152,1211,1215,1246,1255,1627,1778,1797}
def person(i,j,k,crew=False):
    global n,calls
    calls+=1
    free=2<i<NX-2 and 2<j<NY-2 and not W[i-1:i+2,j-1:j+2,k:k+13].any() and bool(W[i,j,k-1])
    if calls in FULL or not(free or calls in FREE): return
    lady=rng.random()<.45 and not crew; c=C(272) if crew else R(COAT)
    W[i,j,k:k+5]=c if lady else R(PANT); W[i,j,k+5:k+10]=c; W[i,j,k+10:k+13]=SKIN; W[i,j,k+13]=C(272) if crew else R(HAT); n+=1
def crowd(l,x0,x1,y0,y1,num,crew=False):
    for _ in range(num): i=int(rng.integers(cx(x0),cx(x1))); j=int(rng.integers(cy(y0),cy(y1)))*(1 if rng.random()<.5 else -1)+NH; person(i,j,int(U(L[l]+2))+int(sh[i]),crew)
crowd('S',-70,66,6,13.4,420); crowd('A',-71,72,10.6,13.6,380); crowd('B',96,125,1,9,70); crowd('B',-130,-103,1,12,190); crowd('C',81,95,3,11,60); crowd('C',-101,-88,3,12,70); crowd('B',-87,-77,2,13,60)
crowd('S',66,71,1,11,14,True); crowd('S',28.9,40,0,4,14); crowd('A',29,40,0,4.5,24); crowd('B',29,40,0,4.5,20); crowd('C',29,40,0,4.5,20); crowd('D',24.5,47,0,12,50); crowd('D',-6,15,0,12,70); crowd('D',-66,-47,0,12,50); crowd('F',2,33,0,12,60); crowd('A',-6,15,0,9,40); crowd('A',-60,-47,0,9,36); crowd('B',-61,-47,0,8,30)
for _ in range(150):
    i=int(rng.integers(cx(-74),cx(80))); j=int(rng.integers(-36,36))+NH; person(i,j,int(U(L['T']+(2 if -37.6<xx[i]<-16.8 else 1))),True)
print('people',n,'plan',rng.bit_generator.state['state']['state']%10**9)
nz=[np.argwhere(W.any(a))[[0,-1],0].tolist() for a in((1,2),(0,2),(0,1))]
W.transpose(2,1,0).tofile('v.raw'); json.dump(dict(pal=PAL,dim=[NX,NY,NZ],o=[-NX//2,-NH]),open('meta.json','w')); print('cells',int((W>0).sum()),'colours',len(PAL)-1,nz)
