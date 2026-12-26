# drache.raw: the iron dragon, 93 cells and 232.5 layers a metre. Head (its own places p, s, q, see hw in plan.py), cage of ribs with a fire basket in it, back of scales, wings, gears.
# g=1: the front of the cage, which the story lifts away: it has two posts of its own that stand on the base. masse.json: what the story says and needs (number of teeth and ribs)
from plan import *
v=Vol(S,-2.3,2.3,-1.75,1.25,0,4.25); V=v.V; NX,NY,NZ=V.shape; TAU=2*np.pi
def cut(lo,hi):                                    # a part of the box, in metres
    r=[]
    for a,b,o,k,n in zip(lo,hi,v.o,(S,S,S*2.5),V.shape): r.append(slice(max(0,int((a-o)*k)),min(n,int((b-o)*k)+1)))
    return tuple(r)
class At:                                          # the cells of a mask, with their places
    def __init__(s,e,m):
        s.i,s.j,s.k=np.nonzero(m); s.i+=e[0].start; s.j+=e[1].start; s.k+=e[2].start; s.x=v.X.ravel()[s.i]; s.y=v.Y.ravel()[s.j]; s.h=v.H.ravel()[s.k]
        f=-np.sin(TURN)*s.x-np.cos(TURN)*(s.y-AXIS); s.p=f-HINGE; s.s=np.cos(TURN)*s.x-np.sin(TURN)*(s.y-AXIS); s.q=s.h-HEAD
    def set(s,c,m=None):
        if m is None: V[s.i,s.j,s.k]=c
        else: V[s.i[m],s.j[m],s.k[m]]=c[m] if np.ndim(c) else c
def coords(e): return v.X[e[0]],v.Y[:,e[1]],v.H[:,:,e[2]]
def rod(P,R,c,flat=1.,empty=False,caps=True):                # a round bar along points, each with its own radius
    P=[np.array(q,float) for q in P]; R=np.broadcast_to(R,len(P))
    for a,b,r0,r1 in zip(P[:-1],P[1:],R[:-1],R[1:]):
        r=max(r0,r1)+.02; e=cut(np.minimum(a,b)-r,np.maximum(a,b)+r); x,y,h=coords(e); d=b-a; l=d@d or 1e-9; t0=((x-a[0])*d[0]+(y-a[1])*d[1]+(h-a[2])*d[2])/l; t=np.clip(t0,0,1); w=V[e]
        m=(x-a[0]-t*d[0])**2+(y-a[1]-t*d[1])**2+((h-a[2]-t*d[2])*flat)**2<(r0+(r1-r0)*t)**2
        if not caps: m=m&(t0>=0)&(t0<=1)
        if empty: m=m&(w==0)
        if callable(c): q=At(e,m); q.v=((h-a[2]-t*d[2])/(r0+(r1-r0)*t))[m]; c_=c(q); q.set(c_,c_>0)
        else: w[m]=c
def ball(c,r,col): c=np.array(c,float); rod([c,c],r,col)
H=lambda P:[hw(*q) for q in P]
# ================================================================ colours
STEEL=C(8); BLACK=C(0); IRON=C(72); SILVER=C(71); RIVET=C(71); WHITE=C(151); DARK=C(308); BRONZE=C(423); GOLD=C(28); GOLD2=C(424); OLD=C(86); RUST=C(216); COPPER=C(128); BLOOD=C(320); SAND=C(335)
FIRE='#ff2408'; GLOWS=[C(4,.70,FIRE),C(4,.42,FIRE),C(320,.30,FIRE),C(320,.14,FIRE),C(308,.05,FIRE),DARK]; EYE=C(10,1,'#12ff52'); EYE2=C(10,1,'#7dffa0'); TONGUE=C((4,320)); TONGUE2=C(320); EMBER=C(320,.45,'#ff3a10')
HAM=[DARK,BRONZE,DARK,BLACK]
def hammered(q,g=.085,tones=HAM,vein=OLD,w=.085,seed=1): a,b,n=worley(q.p,q.s,q.q,g,seed); return np.where(b-a<w,vein,pick(tones,n))
def scaly(q,g=.11,tones=(COPPER,RUST,SAND,RUST),seam=DARK,seed=3): a,b,n=worley(q.p,q.s,q.q,g,seed); return np.where(b-a<.16,seam,pick(tones,n))
def iron(q,seed=5): n=noise(q.x*9,q.y*9,q.h*14,seed); return np.where(n<.40,BLACK,np.where(n<.80,STEEL,IRON))
def brass(q,seed=6): n=.5*(noise(q.x*13,q.y*13,q.h*18,seed)-.5)+q.v; return np.where(n<-.20,DARK,np.where(n<.18,BRONZE,np.where(n<.50,OLD,np.where(n<.95,GOLD,GOLD2))))     # q.v: how far above the middle of its bar, -1 to 1
def rivet(p,out,r=.021,col=RIVET): p=np.array(p,float); out=np.array(out,float)/np.linalg.norm(out); rod([p-out*.035,p+out*.012],r,col)
def hdir(p,s,q=0): return np.array(hw(p,s,q))-np.array(hw(0,0,0))
# ================================================================ neck and chest: front, back and half width for a height; the rings lean back to the front as the neck bends over
TH=[0,.5,1.,1.5,2.,2.4,2.75,3.15]; YF=[-.80,-.80,-.70,-.50,-.27,-.10,-.02,.06]; YB=[.86,.88,.86,.80,.74,.70,.66,.58]; RX=[.84,.83,.76,.64,.53,.46,.42,.36]
sm=lambda T:(lambda C_:(lambda h:np.interp(h,C_[:,0],C_[:,1])))(curve(np.stack([TH,T],1)))
yf,yb,rx=sm(YF),sm(YB),sm(RX)
def ring(x,y,h):                                   # -> metres outside of the skin, angle (0 in front, pi behind), height along the bent neck
    a,b=yf(h),yb(h); c,r=(a+b)/2,(b-a)/2; w=rx(h); e=(np.abs(x/w)**2.3+np.abs((y-c)/r)**2.3)**(1/2.3); th=np.arctan2(x/w,-(y-c)/r); return (e-1)*np.minimum(w,r),th,np.broadcast_to(h-.42*np.clip((h-1.3)/1.2,0,1)*(y-.25),e.shape)
PER=.172; BAND=.092; T=.044; RIB0=.20; TOP=2.62; BACK=1.92; PW=(0,8); PA=.88         # PW: the ribs that belong to the front that can be lifted, PA: up to which angle
side=lambda f,th:(np.sin(th)*rx(f),(yf(f)+yb(f))/2-np.cos(th)*(yb(f)-yf(f))/2,f)
e=cut((-1.0,-.95,0),(1.0,1.05,3.3)); x,y,h=coords(e); d,th,w=ring(x,y,h); at=np.abs(th)
k=np.floor((w-RIB0)/PER); u=(w-RIB0)/PER-k; q_=(np.broadcast_to(h,d.shape)-HEAD); throat=(at<1.15)&(q_>-.72)
bul=.016*np.sin(np.pi*np.clip(u*PER/BAND,0,1)); rib=(d<bul)&(d>-T)&(u*PER<BAND)&(w>RIB0)&(w<TOP)&(at<BACK+.12)&~throat; panel=(k>=PW[0])&(k<PW[1])&(at<PA)
RIBS=int(np.ceil((TOP-RIB0)/PER))
m=rib; q=At(e,m); dd,uu,kk,aa,pp=d[m],(u*PER)[m],k[m],th[m],panel[m]; n=noise(aa*2.2+kk*3.7,kk*5.1,uu*8,7); n2=noise(aa*9+kk,uu*40,kk*3,8); lay=q.k%3==0
def two(f): return np.where(pp,f(1),f(0))         # the same colour for the cage and for the front that can be lifted
cd=lambda c,gl=0,li=None:(C(c,gl,li),C(c,gl,li,g=1)); choose=lambda t,c:np.where(pp,c[1],c[0])
col=choose(0,cd(308)); 
for lo,c in((.26,cd(423)),(.44,cd(8)),(.60,cd(308)),(.70,cd(216)),(.80,cd(320,.16,FIRE)),(.90,cd(4,.30,FIRE))): m2=(.72*n+.28*n2>lo*.86+.02)&~((c[0]==C(8))&(n2<.4)); col=np.where(m2,choose(0,c),col)
col=np.where((uu>BAND-.012),choose(0,cd(72)),col); col=np.where((uu<.012),choose(0,cd(4,.40,FIRE)),col)                 # upper edge worn bright, lower edge lit from inside
ins=(dd<-T+.014)&~lay; col=np.where(ins,np.where(np.abs(q.h-1.3)+.5*n<.75,choose(0,cd(4,.5,FIRE)),choose(0,cd(320,.22,FIRE))),col); q.set(col)
# posts inside of the ribs; the two of the front stand on the base
def post(th0,h0,h1,g):
    c0,c1=C(8,g=g),C(4,.4,FIRE,g=g); hh=np.arange(h0,h1,.02); P=[]
    for f in hh: a=side(f,th0); m0=((0,(yf(f)+yb(f))/2)); k=1-(T-.004)/np.hypot(a[0]-m0[0],a[1]-m0[1]); P.append((a[0]*k,m0[1]+(a[1]-m0[1])*k,f))
    rod(P,.027,lambda q:np.where((q.k//5)%6<1,c1,c0),empty=True)
for s in(-1,1): post(s*.55,.216,1.43,1); post(s*1.12,.10,2.50,0); post(s*1.72,.10,2.62,0)
# the back: scales that overlap like tiles, thicker towards their lower edge; its rim is ragged
WS,HS_=.150,.135; r1=np.floor(w/HS_); fr=w/HS_-r1; arc=th*(rx(h)*.55+.42); c1=arc/WS+.5*(r1%2); fc=c1-np.floor(c1)-.5; drop=.5*(2*np.abs(fc))**2.2; r2=np.where(fr<drop,r1-1,r1); f2=np.where(fr<drop,fr+1-drop*0,fr); c2=arc/WS+.5*(r2%2); g2=c2-np.floor(c2)-.5; low=f2-.5*(2*np.abs(g2))**2.2
edge=BACK+.10*(hsh(np.floor(w/.045).astype(int),(th>0).astype(int),4)-.5)+.10*(((w/.17)%1)-.5); thick=.050*(1-np.clip(low,0,1)); m=(at>edge)&(d>-.050)&(d<.012+thick)&(w>.10)&(h<3.12); q=At(e,m); dd=d[m]; lo=low[m]; n=hsh((r2[m]+50).astype(int),(np.floor(c2[m])+80).astype(int),9); 
col=pick([RUST,COPPER,BLOOD,RUST,SAND],n); col=np.where((noise(q.x*14,q.y*14,q.h*22,3)>.66),pick([COPPER,C(508),RUST],n),col); col=np.where(lo<.10,DARK,col); col=np.where((dd<-.026)&(q.k%3>0),pick(GLOWS[1:],.10+.55*noise(q.x*6,q.y*6,q.h*5,4)+.55*np.minimum(np.abs(q.h-1.35)/1.2,.8)-.12*(q.k%9<3)),col); q.set(col)
# fins along the spine
for f in np.arange(.35,3.0,.29):
    yy=float(yb(f)); P=[(0,yy-.05,f-.10),(0,yy+.17,f+.13)]; rod(P,[.085,.012],lambda q:np.where(np.abs(q.x)<.022,np.where(noise(q.y*12,q.h*12,0,5)<.6,BLOOD,RUST),0)); 
V[V==0]=0
# ================================================================ base: a steel ring with bolts, and the fire basket
e=cut((-1.05,-1.05,0),(1.05,1.12,.22)); x,y,h=coords(e); d,th,w=ring(x,y,np.minimum(h,.2)*0+h); m=(d<.10)&(h<.12)&(V[e]==0)|(d<.05)&(d>-.09)&(h<.21)&(V[e]==0); q=At(e,m); q.set(np.where(noise(q.x*8,q.y*8,0,2)<.35,BLACK,np.where(q.h>.115,STEEL,DARK)))
for a in np.arange(0,TAU,TAU/26): p=side(.1,a); ball((p[0]*1.055,(yf(.1)+yb(.1))/2+(p[1]-(yf(.1)+yb(.1))/2)*1.055,.12),.028,SILVER)
FX,FY=0,.02
def turned(cx,cy,P,c,empty=False):                 # a body turned about an upright line: heights and radii
    P=np.array(P); r=P[:,1].max()+.03; e=cut((cx-r,cy-r,P[0,0]),(cx+r,cy+r,P[-1,0])); x,y,h=coords(e); rr=np.interp(h,P[:,0],P[:,1]); d=np.hypot(x-cx,y-cy); m=(d<rr)&(h>P[0,0])&(h<P[-1,0]); 
    if empty: m=m&(V[e]==0)
    if callable(c): q=At(e,m); q.set(c(q))
    else: V[e][m]=c
turned(FX,FY,[(.10,.20),(.16,.20),(.18,.10),(.45,.06),(.50,.12),(.56,.14)],iron)
turned(FX,FY,[(.54,.10),(.60,.22),(.70,.30),(.80,.335)],lambda q:np.where((np.floor(np.arctan2(q.x-FX,q.y-FY)/TAU*16)%2==0)|(q.h>.765)|(q.h<.60)|(np.abs(q.h-.68)<.014),BLACK,pick(GLOWS[:2],hsh(q.i//3,q.j//3,q.k//5))))
turned(FX,FY,[(.78,.31),(.81,.30),(.85,.22),(.88,.10)],lambda q:pick([C(25,1,'#ff6a10'),GLOWS[0],BLACK,GLOWS[1]],hsh(q.i//4,q.j//4,q.k//5)))
FL=[C(4,1,'#ff3208',fx='flicker'),C(25,1,'#ff7a12',fx='flicker'),C(14,1,'#ffc636',fx='flicker')]
def flame(cx,cy,r,h0,h1,ph):
    e=cut((cx-r*2,cy-r*2,h0),(cx+r*2,cy+r*2,h1)); x,y,h=coords(e); t=(h-h0)/(h1-h0); sx=cx+.06*np.sin(t*5+ph)*t*2*r/.12; sy=cy+.05*np.cos(t*4+ph)*t; rr=r*np.maximum(1-t,0)**.75*(.72+.9*np.minimum(t,.32)); d=np.hypot(x-sx,y-sy)/np.maximum(rr,1e-6); m=(d<1)&(t<1)&((V[e]==0)|np.isin(V[e],FL)); q=At(e,m); f=np.broadcast_to(t,d.shape)[m]+.5*(noise(q.x*16,q.y*16,q.h*7,3)-.5); q.set(np.where(f<.40,FL[2],np.where(f<.72,FL[1],FL[0])))
for cx,cy,r,h1,ph in((.0,.02,.17,1.66,0),(-.15,.07,.12,1.30,2),(.15,-.03,.12,1.38,4),(.03,.17,.11,1.24,1),(-.05,-.15,.11,1.18,5)): flame(cx,cy,r,.80,h1,ph)
# ================================================================ gears and axle on both sides
AH,AY=1.10,.10
def disc(sx,x0,x1,y0,h0,fn):                       # an upright wheel: fn(r, angle, x) -> colours, 0 where there is nothing
    a,b=sorted((sx*x0,sx*x1)); e=cut((a,y0-.62,max(0,h0-.62)),(b-1/S,y0+.62,h0+.62)); x,y,h=coords(e); r=np.hypot(y-y0,h-h0); t=np.arctan2(h-h0,y-y0); q=At(e,np.broadcast_to(r<.6,(x.size,y.size,h.size))); R=np.hypot(q.y-y0,q.h-h0); c=fn(R,np.arctan2(q.h-h0,q.y-y0),np.abs(q.x)); q.set(c,c>0)
def gear(R,teeth,holes,ph=0,seed=1):
    def f(r,t,x): z=((t/TAU*teeth+ph)%1)<.5; o=r<R+.045*z; g=np.where(r>R-.05,STEEL,np.where(np.abs(r-R*.62)<R*.18,np.where(((t/TAU*holes)%1-.5)**2*(TAU*R*.62/holes)**2+(r-R*.62)**2<(R*.19)**2,0,BLACK),STEEL)); g=np.where((np.abs(r-(R-.02))<.012),IRON,g); return np.where(o,g,0)
    return f
for s in(-1,1):
    e=cut((min(s*.5,s*.9),AY-.3,AH-.3),(max(s*.5,s*.9),AY+.3,AH+.3)); x,y,h=coords(e); d,th,w=ring(x,y,h); m=(d<.03)&(d>-T-.012)&(np.hypot(y-AY,h-AH)<.21); q=At(e,m); q.set(iron(q))   # a round plate that joins some ribs and carries the axle
    for a in np.arange(0,TAU,TAU/8): yy,hh=AY+.17*np.cos(a),AH+.17*np.sin(a); xx=s*float(rx(hh)*(1-abs((yy-(yf(hh)+yb(hh))/2)/((yb(hh)-yf(hh))/2))**2.3)**(1/2.3)); rivet((xx+s*.028,yy,hh),(s,0,0),.02)
    rod([(s*.66,AY,AH),(s*1.20,AY,AH)],.075,iron)
    disc(s,.90,.965,AY,AH,gear(.40,20,6)); disc(s,.98,1.10,AY,AH,lambda r,t,x:np.where(r<.27,np.where(np.abs(x-1.04)<.012,BLACK,STEEL),0)); disc(s,1.10,1.14,AY,AH,lambda r,t,x:np.where(r<.34,np.where(r>.29,IRON,np.where(((t/TAU*5)%1<.24)|(r<.17),STEEL,0)),0))
    for x0,x1,a,b in((1.14,1.19,.20,.17),(1.19,1.24,.14,.11),(1.24,1.40,.10,.012)):
        n=int((x1-x0)*S+.5)
        for i in range(n): r0=a+(b-a)*i/n; disc(s,x0+i/S,x0+(i+1)/S,AY,AH,lambda r,t,x:np.where(r<r0,SILVER if x0<1.2 else IRON,0))
    for a in np.arange(0,TAU,TAU/10): rivet((s*1.135,AY+.315*np.cos(a),AH+.315*np.sin(a)),(s,0,0),.02)
    y2,h2=AY+.52,AH-.46; rod([(s*.60,y2,h2),(s*1.03,y2,h2)],.05,iron); disc(s,.90,.965,y2,h2,gear(.245,12,5,.5)); disc(s,.965,1.03,y2,h2,lambda r,t,x:np.where(r<.10,SILVER,0))
    for dy in(-.42,.36): rod([(s*1.04,AY,AH),(s*1.04,AY+dy,.03)],[.05,.042],iron,empty=True)                      # the stand of the axle
    a,b=sorted((s*.96,s*1.12)); v.box(a,b,AY-.52,AY+.48,0,.055,BLACK)
# ================================================================ wings
def inside(P,x,y):                                 # which points lie in a polygon
    r=np.zeros(np.broadcast(x,y).shape,bool); P=np.asarray(P)
    for (a,b),(c,d) in zip(P,np.roll(P,-1,0)): r^=((b>y)!=(d>y))&(x<(c-a)*(y-b)/((d-b) or 1e-12)+a)
    return r
ROOT,HUB,F1,F2,F3=(.46,1.86),(1.08,2.66),(2.16,2.34),(1.76,1.42),(.90,1.36); TOPC=curve([HUB,(1.42,2.70),(1.82,2.60),F1],10)
def scallop(a,b,k): t=np.linspace(0,1,14)[:,None]; a,b=np.array(a),np.array(b); n=np.array([-(b-a)[1],(b-a)[0]]); return a+(b-a)*t+n*k*np.sin(np.pi*t)**.8
POLY=np.vstack([[ROOT,HUB],TOPC,scallop(F1,F2,-.20),scallop(F2,F3,-.24),scallop(F3,ROOT,-.10)])
wy=lambda x:.60+.16*(np.abs(x)-.46)               # the wings point a little to the back
RED=C((4,216)); MEM=[RUST,RED,RED,C((508,216)),RUST]
for s in(-1,1):
    e=cut((min(s*.46,s*2.25),.5,1.25),(max(s*.46,s*2.25),1.0,2.8)); x,y,h=coords(e); X_=np.abs(x)[:,0,:]; Hh=h[:,0,:]; m2=inside(POLY,X_,Hh); m=(np.abs(y-wy(x))<.021)&m2[:,None,:]; q=At(e,m&(V[e]==0)); X1=np.abs(q.x)
    a,b,n=worley(X1,q.h,0*X1,.36,21); st=noise(X1*26,q.h*5+X1*9,0,6); c=pick(MEM,n); c=np.where(st<.26,BLOOD,np.where(st>.80,COPPER,c)); c=np.where(b-a<.045,DARK,c); q.set(c)                                                 # sheets, sewn together
    f=At(e,(np.abs(y-wy(x)+.024)<.0075)&m2[:,None,:]&(V[e]==0)); X1=np.abs(f.x); a,b,n=worley(X1,f.h,0*X1,.36,21); m=(b-a<.11)&((f.i//2+f.k//5)%3==0)&((f.k//5)%2==0); f.set(IRON,m)   # stitches across the seams
    pt=lambda p,o=0:(s*p[0],float(wy(p[0]))+o,p[1])
    for P,r in((TOPC,.044),([ROOT,HUB],.05),([HUB,F2],.036),([HUB,F3],.036)): P=[np.array(p) for p in P]; rod([pt(p) for p in P],[r*(1-.35*i/len(P)) for i in range(len(P))],lambda q:np.where(noise(q.x*7,q.h*9,0,3)<.45,BLACK,STEEL))
    for P,step in((TOPC,.17),([HUB,F2],.17),([HUB,F3],.17),([ROOT,HUB],.17)):
        P=np.array(P); D=np.r_[0,np.cumsum(np.linalg.norm(np.diff(P,axis=0),axis=1))]
        for t in np.arange(.14,D[-1]-.03,step): p=(np.interp(t,D,P[:,0]),np.interp(t,D,P[:,1])); rivet(pt(p,-.038),(0,-1,0),.019); rivet(pt(p,.038),(0,1,0),.019)
    for a,b in((TOPC[-2],F1),(HUB,F2),(HUB,F3)): a,b=np.array(a),np.array(b); d=(b-a)/np.linalg.norm(b-a); rod([pt(b-d*.10),pt(b+d*.02),pt(b+d*.10+np.array([0,-.03]))],[.045,.036,.008],IRON)   # claws
    p=pt(HUB); rod([(p[0],p[1]-.085,p[2]),(p[0],p[1]+.085,p[2])],.10,iron,caps=False); rod([(p[0],p[1]-.10,p[2]),(p[0],p[1]+.10,p[2])],.066,SILVER,caps=False); ball((p[0],p[1]-.10,p[2]),.05,RIVET)
# ================================================================ head: upper part
P_=lambda T:(lambda A:(lambda p:np.interp(p,A[:,0],A[:,1])))(curve(T,10))
LIP=P_([(-.6,.06),(-.2,.03),(0,.0),(.2,-.07),(.37,-.16),(.55,-.14),(.78,-.02),(1.02,.07),(1.24,.06),(1.38,.0),(1.46,-.05)])
TOPQ=P_([(-.6,.42),(-.42,.70),(-.2,.86),(.05,.90),(.3,.84),(.5,.70),(.68,.58),(.9,.54),(1.1,.52),(1.28,.42),(1.40,.26),(1.46,.10)])
WID=P_([(-.6,.20),(-.45,.36),(-.2,.43),(.1,.435),(.35,.40),(.55,.375),(.8,.42),(1.02,.43),(1.2,.37),(1.35,.25),(1.43,.12),(1.46,.05)])
def width(p,q): o=np.clip((q-LIP(p))/np.maximum(TOPQ(p)-LIP(p),.02),0,1); return WID(p)*(1-(np.clip(o-.28,0,1)/.72)**2.3)**(1/2.3)*(.97+.03*np.sin(np.minimum(o,.3)*5))
e=cut((-1.15,-1.45,HEAD-1.55),(1.15,1.12,HEAD+1.0)); x,y,h=coords(e); f=-np.sin(TURN)*x-np.cos(TURN)*(y-AXIS); p=np.broadcast_to(f-HINGE,V[e].shape); s=np.broadcast_to(np.cos(TURN)*x-np.sin(TURN)*(y-AXIS),V[e].shape); q0=np.broadcast_to(h-HEAD,V[e].shape); as_=np.abs(s)
ell=lambda c,r:((p-c[0])/r[0])**2+((as_-c[1])/r[1])**2+((q0-c[2])/r[2])**2<1
occ=(p>-.58)&(p<1.45)&(q0>LIP(p))&(as_<width(p,q0))&(q0<TOPQ(p))
occ|=ell((.10,.36,.17),(.34,.13,.20))|ell((.34,.29,.66),(.36,.19,.17))|ell((.47,.31,.375),(.19,.115,.115))|ell((1.02,.19,.50),(.17,.11,.10))|ell((.72,0,.60),(.30,.11,.12))
hole=(p>.06)&(as_<WID(np.minimum(p+.07,1.46))-.075)&(q0<LIP(p)+.03+.20*(1-(as_/.36)**2)*np.clip((p-.05)/.2,0,1)); occ&=~hole
inner=erode(occ,4,9); shell=occ&~inner; near2=erode(occ,2,0); out=occ&~near2; o1=occ&~erode(occ,1,2)
q=At(e,shell); c=hammered(q); a,b,n=worley(q.p,q.s,q.q,.085,1)
back=(q.p<.30)&(q.q<.62); skull=(q.q>.60)&(q.p<.62)|(q.p<-.25); c=np.where(back,np.where(noise(q.p*9,q.s*9,q.q*12,4)<.45,BRONZE,np.where(noise(q.p*17,q.s*17,q.q*17,9)<.5,DARK,RUST)),c); c=np.where(skull,scaly(q),c)
deep=~erode(~hole,4,9)[shell]; pal=(q.q<LIP(q.p)+.30)&deep&(np.abs(q.s)<WID(np.minimum(q.p+.05,1.46))-.05)&(q.p>.0); c=np.where(pal,np.where((np.floor(q.p*S/6)%2==0),DARK,BLOOD),c); q.set(c)
sk=o1&shell; q=At(e,sk); a,b,n=worley(q.p,q.s,q.q,.085,1); a2,b2,_=worley(q.p,q.s,q.q,.11,3); sk2=(q.q>.60)&(q.p<.62)|(q.p<-.25); m=np.where(sk2,b2-a2<.16,(b-a<.085)&(q.p>.30))&(q.q>LIP(q.p)+.12); q.set(0,m)                # beaten: the veins lie one cell deeper
# straps with rivets over the cheek
def onside(p,q,s=1,o=0): return (p,s*(float(width(p,q))+o),q)
for s in(-1,1):
    for A in([(.36,.20),(.10,.26),(-.14,.30),(-.36,.36)],[(.36,.10),(.12,.12),(-.12,.14),(-.38,.20)]):
        K=curve([(*a,) for a in A],8); rod(H([(a,s*(max(float(width(a,b)),.13*np.sqrt(max(0,1-((a-.1)/.34)**2-((b-.17)/.2)**2))+.36)),b) for a,b in K]),.030,lambda q:np.where(noise(q.x*15,q.y*15,q.h*18,1)<.5,BRONZE,SAND))
        for a,b in K[2::4]: d=hdir(.0,s); w=max(float(width(a,b)),.13*np.sqrt(max(0,1-((a-.1)/.34)**2-((b-.17)/.2)**2))+.36); rivet(hw(a,s*(w+.028),b),d,.020)
# eyes: green light between two lids
for s in(-1,1):
    c0,s0=np.cos(.22),np.sin(.22); a=(p-.47)*c0+(q0-.375)*s0; b=-(p-.47)*s0+(q0-.375)*c0; al=np.abs(b)/np.maximum(.078*(1-(np.abs(a)/.175)**2.2),1e-4); near=(as_>.22)&(s_ if False else (np.sign(np.cos(TURN)*x-np.sin(TURN)*(y-AXIS))==s))&(q0>.22)&(q0<.53)&(np.abs(a)<.175)
    m=near&(al<1)&occ&~erode(occ,3,0); q=At(e,m); aa=(q.p-.47)*c0+(q.q-.375)*s0; q.set(np.where(np.hypot(aa-.015,q.q-.385)<.036,EYE2,EYE))
    K=[(.47+.178*np.cos(t)*c0-.09*np.sin(t)*abs(np.sin(t))**.3*s0,.375+.178*np.cos(t)*s0+.09*np.sin(t)*c0) for t in np.linspace(0,TAU,29)]
    rod(H([(a,s*(.31+.115*np.sqrt(max(.05,1-((a-.47)/.2)**2-((b-.375)/.125)**2))+.012),b) for a,b in K]),.024,lambda q:np.where(noise(q.x*12,q.y*12,q.h*12,1)<.5,BLACK,BRONZE))
# old gold: brows that end in a curl, a scroll before the eye, leaves on the bridge of the nose
def curl(c,r,a0,turns,sg=1,n=16): return [(c[0]+r*(1-.72*t)*np.cos(a0+sg*t*turns*TAU),c[1]+r*(1-.72*t)*np.sin(a0+sg*t*turns*TAU)) for t in np.linspace(0,1,int(n*turns)+1)]
for s in(-1,1):
    B=[(.80,.14,.60),(.68,.24,.66),(.54,.33,.66),(.40,.40,.70),(.24,.44,.76),(.08,.46,.74),(-.03,.47,.64)]; K=curve(B,8); E=[(a,.475,b) for a,b in curl((.065,.585),.130,np.pi*.85,1.35)]
    rod(H([(a,s*b,c) for a,b,c in K]+[(a,s*b,c) for a,b,c in E]),list(np.linspace(.045,.082,len(K)))+list(np.linspace(.070,.028,len(E))),brass); rod(H([(a,s*(b-.05),c-.115) for a,b,c in K[8:]]),.062,brass)
    B=[(.86,.24,.50),(.74,.33,.50),(.60,.38,.53),(.46,.42,.555),(.30,.44,.58),(.20,.45,.56)]; K=curve(B,8); E=[(a,.40,b) for a,b in curl((.735,.415),.092,np.pi*.5,1.4)]
    rod(H([(a,s*b,c) for a,b,c in K]),np.linspace(.038,.052,len(K)),brass); rod(H([(a,s*b,c) for a,b,c in E]),np.linspace(.042,.022,len(E)),brass); ball(hw(.20,s*.465,.555),.045,brass); ball(hw(.735,s*.41,.425),.028,brass)
    for i,(p0,s0,q1,p1,s1,q2,r) in enumerate(((.90,.05,.60,.62,.10,.82,.054),(.88,.12,.58,.56,.20,.84,.054),(.84,.19,.55,.52,.28,.80,.048),(.94,.02,.62,.74,.02,.80,.050))): 
        K=curve([(p0,s0,q1),((p0+p1)/2+.04,(s0+s1)/2,(q1+q2)/2+.05),(p1,s1,q2),(p1-.05,s1+.01,q2+.07)],6); rod(H([(a,s*b,c) for a,b,c in K]),np.r_[np.linspace(.02,r,7),np.linspace(r,.014,len(K)-7)],brass)
# nostrils: thick rings that look forwards and up
for s in(-1,1):
    c=np.array(hw(1.10,s*.19,.555)); ax=np.array(hw(1.10+.30,s*.26,.555+.12))-c; ax/=np.linalg.norm(ax); rod([c-ax*.12,c+ax*.055],[.10,.092],lambda q:np.where(q.v>.45,OLD,np.where(noise(q.x*12,q.y*12,q.h*12,1)<.6,BRONZE,DARK))); rod([c-ax*.04,c+ax*.13],[.062,.068],BLACK); q=np.array(hw(1.10+.30,s*.26,.555+.12)); rod([c+ax*.03,c+ax*.14],[.056,.058],0); rivet(hw(1.03,s*.29,.57),hdir(0,s),.022)
# the thick rim of the upper lip and its rivets
Kp=np.r_[np.linspace(.0,1.36,40),1.40,1.43,1.445]; L=[(a,float(WID(a)),float(LIP(a))+.02) for a in Kp]; L=[(a,b,c) for a,b,c in L]+[(1.452,0,float(LIP(1.45))+.02)]+[(a,-b,c) for a,b,c in L[::-1]]
rod(H(L),.062,lambda q:np.where(noise(q.x*9,q.y*9,q.h*14,3)<.42,BLACK,np.where(q.q-LIP(np.clip(q.p,0,1.45))>.055,BRONZE,DARK)))
def along(L,step,start): 
    L=np.array(L); D=np.r_[0,np.cumsum(np.linalg.norm(np.diff(L,axis=0),axis=1))]
    for t in np.arange(start,D[-1],step): yield [np.interp(t,D,L[:,k]) for k in range(3)],[np.interp(min(t+.01,D[-1]),D,L[:,k])-np.interp(t-.01,D,L[:,k]) for k in range(3)]
for a,t in along(L,.165,.10): n=np.array([-t[1],t[0]])*1.; n/=np.hypot(*n) or 1; n=n if n@np.array([a[0]-.5,a[1]*3])>0 else -n; rivet(hw(a[0]+n[0]*.058,a[1]+n[1]*.058,a[2]+.012),hdir(*n),.022)
# ================================================================ lower jaw
J1=P_([(-.10,.12),(.0,.10),(.05,-.12),(.13,-.42),(.26,-.60),(.48,-.655),(.83,-.625),(1.04,-.58),(1.10,-.57)]); J0=P_([(-.10,-.10),(.0,-.34),(.08,-.64),(.22,-.88),(.42,-1.03),(.72,-1.07),(.96,-.94),(1.06,-.75),(1.10,-.62)]); WJ=P_([(-.10,.36),(.0,.37),(.2,.355),(.5,.345),(.8,.32),(.98,.24),(1.06,.14),(1.10,.06)])
o=np.clip((q0-J0(p))/np.maximum(J1(p)-J0(p),.02),0,1); wj=WJ(p)*(1-(np.clip(.62-o,0,1)/.62)**2.2)**(1/2.2); occ=(p>-.10)&(p<1.10)&(q0>J0(p))&(q0<J1(p))&(as_<wj); trough=np.where(p<.24,as_<WJ(p)-.075,(as_<WJ(np.minimum(p+.06,1.10))-.065)&(q0>J1(p)-.075)); occ&=~trough; shell=occ&~erode(occ,4,9)
q=At(e,shell); a,b,n=worley(q.p,q.s,q.q,.105,31); c=np.where(b-a<.15,np.where(noise(q.x*4,q.y*4,q.h*4,2)<.62,EMBER,GOLD),pick([BRONZE,DARK,OLD,BRONZE],n)); fl=(q.q>J1(q.p)-.13)&(np.abs(q.s)<WJ(q.p)-.05)&(q.p>.2); c=np.where(fl,np.where(np.floor(q.p*S/5)%2==0,DARK,BLOOD),c); c=np.where(q.p<.22,np.where(noise(q.x*9,q.y*9,q.h*9,3)<.5,DARK,BLACK),c); q.set(c)
q=At(e,shell&~erode(occ,1,2)); a,b,n=worley(q.p,q.s,q.q,.105,31); q.set(0,(b-a<.13)&(q.p>.24)&(q.q<J1(q.p)-.13))
Kp=np.r_[-.04,np.linspace(.03,.30,10),np.linspace(.34,1.02,16),1.06,1.085]; M=[(a,float(WJ(a))+.005,float(J1(a))) for a in Kp]; M=M+[(1.105,0,float(J1(1.10)))]+[(a,-b,c) for a,b,c in M[::-1]]; rod(H(M),.056,brass)
for a,t in along(M,.16,.12): n=np.array([-t[1],t[0]]); n=n/(np.hypot(*n) or 1); n=n if n@np.array([a[0]-.4,a[1]*3])>0 else -n; n=n if abs(t[2])<.8*np.linalg.norm(t) else np.array([0,np.sign(a[1])]); rivet(hw(a[0]+n[0]*.052,a[1]+n[1]*.052,a[2]),hdir(*n),.021)
# dark bands of sheet metal from the hinge down to the chest
for s in(-1,1):
    for i,(A,r) in enumerate((([(-.06,.42,-.08),(-.20,.43,-.26),(-.16,.42,-.55),(.02,.36,-.84),(.16,.30,-.96)],.045),([(-.12,.42,-.02),(-.33,.43,-.22),(-.32,.42,-.52),(-.12,.38,-.90),(.10,.28,-1.12)],.040))):
        K=curve(A,8); rod(H([(a,s*b,c) for a,b,c in K]),r,lambda q:np.where(noise(q.x*8,q.y*8,q.h*12,4)<.5,BLACK,np.where(noise(q.x*15,q.y*15,q.h*12,8)<.55,STEEL,EMBER)))
        for a,b,c in K[4::7]: rivet(hw(a,s*(b+r-.006),c),hdir(0,s),.020)
# medallion on the hinge: a silver boss in a wreath of beads
for s in(-1,1):
    d=hdir(0,s); c=np.array(hw(.0,s*.40,.0)); bar=lambda a,b,r,col,o=c:rod([o+d*a,o+d*b],r,col,caps=False)
    bar(-.09,.085,.165,iron); bar(.05,.105,.14,BLACK)
    for a in np.arange(0,TAU,TAU/16): k=np.array(hw(.175*np.cos(a),s*.40,.175*np.sin(a))); bar(-.05,.11,.036,brass,k); bar(.06,.125,.013,BLACK,k)
    for r0,x0 in((.105,.12),(.098,.135),(.086,.150),(.066,.162),(.042,.172)): bar(.05,x0,r0,SILVER if r0>.09 else RIVET)
    a,b=np.array(hw(0,s*.40,-.07)),np.array(hw(0,s*.40,.07)); rod([a+d*.150,b+d*.150],.012,STEEL)
# ================================================================ teeth. Those above hang from the rim, those below stand on it
def silver(q): n=noise(q.x*14,q.y*14,q.h*9,7); return np.where(n+.25*q.v<.34,STEEL,np.where(n+.25*q.v<.52,IRON,np.where(n<.86,SILVER,WHITE)))
up=[(1.42,.085,.17),(1.34,.225,.22),(1.17,.345,.21),(.97,.395,.19),(.76,.375,.23),(.57,.34,.14),(.42,.34,.11)]; low=[(1.05,.10,.13),(.93,.215,.18),(.75,.285,.15),(.57,.305,.17),(.40,.315,.14)]
for s in(-1,1):
    for a,b,l in up: c=float(LIP(a)); r=.030+.115*l+.0; rod(H([(a,s*b,c+.02),(a-.01,s*b*.985,c-.05-l*.35),(a-.045,s*b*.94,c-.04-l)]),[r*1.05,r*.95,.009],silver)
    for a,b,l in low: c=float(J1(a)); r=.030+.10*l; rod(H([(a,s*b,c-.02),(a,s*b*.98,c+.05+l*.3),(a-.02,s*b*.93,c+.04+l)]),[r*1.05,r*.95,.009],silver)
# ================================================================ tongue: a band of red sheet metal that hangs over the lower lip in waves and ends in three tips
def ribbon(A,S0,Wd,th=.021):
    A=curve(A,8); n=len(A); S0=np.interp(np.linspace(0,1,n),np.linspace(0,1,len(S0)),S0); Wd=np.interp(np.linspace(0,1,n),np.linspace(0,1,len(Wd)),Wd)
    best=np.full(p.shape,9.,np.float32); wh=np.zeros(p.shape,np.float32); gx=(p>A[:,0].min()-.05)&(p<A[:,0].max()+.05)&(q0>A[:,1].min()-.05)&(q0<A[:,1].max()+.05)&(as_<.45); ii=np.nonzero(gx); pp,qq,ss=p[ii],q0[ii],s_[ii]; bd=np.full(pp.shape,9.); bs=np.zeros(pp.shape); bw=np.zeros(pp.shape); bt=np.zeros(pp.shape)
    for i in range(n-1): (a,b),(c,d)=A[i],A[i+1]; dx,dy=c-a,d-b; t=np.clip(((pp-a)*dx+(qq-b)*dy)/(dx*dx+dy*dy),0,1); dd=np.hypot(pp-a-t*dx,qq-b-t*dy); m=dd<bd; bd=np.where(m,dd,bd); bs=np.where(m,S0[i]+(S0[i+1]-S0[i])*t,bs); bw=np.where(m,Wd[i]+(Wd[i+1]-Wd[i])*t,bw); bt=np.where(m,i+t,bt)
    m=(bd<th)&(np.abs(ss-bs)<bw); w=V[e]; c=np.where((np.abs(np.abs(ss-bs)-bw)<.014),TONGUE2,TONGUE); w[tuple(k[m] for k in ii)]=c[m]
s_=s
s_=np.broadcast_to(np.cos(TURN)*x-np.sin(TURN)*(y-AXIS),V[e].shape)
ribbon([(.10,-.80),(.22,-.64),(.40,-.545),(.70,-.515),(.94,-.475),(1.10,-.465),(1.195,-.55),(1.19,-.68),(1.16,-.76)],[0,0,.0,.02,.02],[.06,.13,.15,.15,.16])
ribbon([(1.19,-.68),(1.21,-.76),(1.31,-.84),(1.29,-.94),(1.39,-1.03),(1.37,-1.13),(1.46,-1.23)],[-.06,-.10,-.14,-.19],[.075,.07,.065,.045]); ribbon([(1.19,-.68),(1.16,-.78),(1.22,-.89),(1.14,-1.01),(1.19,-1.13),(1.11,-1.25),(1.13,-1.35)],[.09,.13,.12,.15],[.085,.08,.075,.04]); ribbon([(1.19,-.68),(1.15,-.76),(1.12,-.86),(1.17,-.94),(1.12,-1.04)],[.01,.0,-.01],[.05,.04,.02])
# ================================================================ horns, crest, ears
for s in(-1,1):
    K=curve([(.02,.25,.70),(-.02,.29,.86),(-.14,.36,1.04),(-.32,.42,1.21),(-.55,.44,1.35),(-.78,.40,1.42)],10); n=len(K); t=np.linspace(0,1,n); seg=np.array([0,.20,.42,.62,.80,1.0001]); i=np.searchsorted(seg,t,'right')-1; f=(t-seg[i])/(seg[i+1]-seg[i]); R=.165*(1-t)**.72*(1.06-.16*f)+.012
    rod(H([(a,s*b,c) for a,b,c in K]),R,lambda q:np.where(noise(q.x*22,q.y*22,q.h*7,4)<.36,BLACK,np.where(noise(q.x*10,q.y*10,q.h*10,6)<.72,STEEL,IRON)))
    for j in(10,20,31): rod(H([(K[j][0],s*K[j][1],K[j][2]),(K[j+1][0],s*K[j+1][1],K[j+1][2])]),R[j]+.012,lambda q:np.where(noise(q.x*10,q.y*10,q.h*10,6)<.5,STEEL,IRON))
    a=K[7]; ax=np.array(hw(K[8][0],s*K[8][1],K[8][2]))-np.array(hw(K[6][0],s*K[6][1],K[6][2])); ax/=np.linalg.norm(ax); u1=np.cross(ax,[0,0,1]); u1/=np.linalg.norm(u1); u2=np.cross(ax,u1); c=np.array(hw(a[0],s*a[1],a[2]))
    for g in np.arange(0,TAU,TAU/9): d=u1*np.cos(g)+u2*np.sin(g); rivet(c+d*(R[7]+.004),d,.021)
    # ears: a cup with red inside
    B_,T_=np.array(hw(-.06,s*.38,.30)),np.array(hw(-.34,s*.86,.36)); ax=(T_-B_)/np.linalg.norm(T_-B_); L_=np.linalg.norm(T_-B_); up_=np.array([0,0,1.])-ax*ax[2]; up_/=np.linalg.norm(up_); no=np.cross(ax,up_); no=no if no@hdir(1,0)>0 else -no; e2=cut(np.minimum(B_,T_)-.2,np.maximum(B_,T_)+.2); x2,y2,h2=coords(e2)
    a=(x2-B_[0])*ax[0]+(y2-B_[1])*ax[1]+(h2-B_[2])*ax[2]; b=(x2-B_[0])*up_[0]+(y2-B_[1])*up_[1]+(h2-B_[2])*up_[2]; c=(x2-B_[0])*no[0]+(y2-B_[1])*no[1]+(h2-B_[2])*no[2]; t=np.clip(a/L_,0,1); wd=.155*np.sin(np.pi*np.minimum(t*.78+.24,1))**.8; z=c+.10*(1-(b/np.maximum(wd,.01))**2)-.03; m=(a>-.02)&(a<L_)&(np.abs(b)<wd)&(z>-.045)&(z<.012)&(V[e2]==0)
    q=At(e2,m); bb,zz,ww=b[m],z[m],np.broadcast_to(wd,m.shape)[m]; q.set(np.where((zz>-.016)&(np.abs(bb)<ww-.03),np.where(noise(q.x*12,q.y*12,q.h*12,2)<.5,BLOOD,EMBER),np.where(noise(q.x*12,q.y*12,q.h*12,4)<.6,BRONZE,OLD)))
    rod([B_+up_*0-ax*.10,B_+ax*.10],[.10,.07],lambda q:np.full(q.x.shape,BRONZE),empty=True)
m=(np.abs(p+.10)<.026)&(q0>.80)&(q0<1.17-3.2*s_**2-.09*np.abs(((s_/.09+.5)%1)-.5)*2)&(np.abs(s_)<.13+.34*(q0-.80)); w=V[e]; m&=w==0; q=At(e,m); q.set(np.where(noise(q.s*9,q.q*9,0,3)<.55,BLOOD,DARK))
z=np.where(V.any((0,1)))[0]; print('height m',round((z[-1]+1)/v.HS,3),'width m',round(np.ptp(np.where(V.any((1,2)))[0])/S,2),'depth m',round(np.ptp(np.where(V.any((0,2)))[0])/S,2))
json.dump(dict(up=len(up)*2,low=len(low)*2,ribs=RIBS,height=(z[-1]+1)/v.HS),open('masse.json','w')); print(open('masse.json').read())
xs,ys=[np.where(V.any(a))[0] for a in((1,2),(0,2))]; i,j=xs[0]//1,ys[0]//1; o=v.o; v.V=V[i:xs[-1]+1,j:ys[-1]+1,:z[-1]+1]; v.o=(o[0]+i/S,o[1]+j/S,0); save('drache',v)
