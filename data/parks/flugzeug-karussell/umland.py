# What stands around the ride; the volumes are named in umland.json.
#   platz: the paved circle (counted); feld: 30 x 30 m of ground around it with fence, hedge, lanterns, visitors, holly and small firs, both 17 cells a metre and cut in the same 16 fields
#   baum, weide: a bare tree, a weeping willow; haus-creme, haus-ocker, palais, huette: houses (8.5 cells a metre); ferne: everything farther away (2.125); kugel: the silver sphere (2.5)
from plan import *
rng=np.random.default_rng(1989); R=lambda a:a[int(rng.integers(len(a)))]
N=512; O=N/2/U; NZ=236
EYE=(6.6,-14.6); MAST=np.radians(88)                                                                         # the camera of the scene like the photo: nothing high may stand in front of it
STONES=[C(503),C(28),C(71),C(503),C(370),C(28),C(71)]; JOINT=C(330); SUB=C(71); KERB=C(503); KERB2=C(151)
SOIL=C(423); PATH=[C(503),C(503),C(151),C(71)]; GRASS=[C(330),C(10),C(330),C(2)]; GREEN=C(2); GREEN2=C(288); HEDGE=[C(288),C(2),C(288),C(288),C(2),C(330)]; BLACK=C(0); BARK=C(70); BARK2=C(423); LED=C(15,1,'#fff6e4'); LANT=C(18,1,'#ffb347')
ix=np.arange(N)[:,None]+np.zeros((1,N),int); iy=ix.T; gx=(ix+.5)/U-O; gy=(iy+.5)/U-O; rr=np.hypot(gx,gy); an=np.arctan2(gy,gx)
disc=rr<PLAZA
# ================================================================ the circle: cobbles in rows along the circle, with moss between them
p=Vol(U,-O,O,-O,O,-4/42.5,0); p.V[:,:,0:3][disc]=SUB
row=np.floor(rr*U/4).astype(int); per=np.maximum(6,np.round(2*np.pi*(row+.5)*4/5)).astype(int); u=(an/(2*np.pi)+.5)*per+.5*(row%2); st=np.floor(u).astype(int)%per; joint=((rr*U)%4<.9)|((u%1)<.17)
top=pick(STONES,hsh(row,st,3)); top[joint&(hsh(ix//2,iy//2,8)<.8)]=JOINT; ring=(rr>PLAZA-.32); top[ring]=np.where(np.floor(an*PLAZA*1.2).astype(int)%2==0,KERB,KERB2)[ring]; p.V[:,:,3][disc]=top[disc]; save('platz',p,grid=128)
# ================================================================ the field around it
v=Vol(U,-O,O,-O,O,-4/42.5,(NZ-4)/42.5); V=v.V; L=lambda h:4+int(np.floor(h*42.5+.5)); I=lambda x:int(np.floor((x+O)*U+1e-6)); out=~disc
V[:,:,0:3][out]=SUB; bed=(rr>=PLAZA)&(rr<13.3); path=(rr>=13.3)&(rr<15.6)|((np.abs(gy+13.6)<1.4))|(np.abs(gx-13.7)<1.2)&(gy<0); g=pick(GRASS,hsh(ix//7,iy,2)); q=pick(PATH,hsh(ix//4+(iy//4%2)*2//1,iy//4,3)); g[path]=q[path]; g[bed]=SOIL; k=(rr>=PLAZA)&(rr<PLAZA+.42); g[k]=np.where(np.floor(an*12*1.4).astype(int)%5==0,KERB2,KERB)[k]
deg=np.degrees(an); GATES=[(-118,-106),(150,160)]; gate=np.zeros(rr.shape,bool)
for a,b in GATES: gate|=(deg>a)&(deg<b)
g[gate&bed]=q[gate&bed]; V[:,:,3][out]=g[out]
arc=np.floor(an*FENCE*U).astype(int); f1=(np.abs(rr-FENCE)<1.05/U)&~gate
def put(m,h0,h1,c,empty=True):
    w=V[:,:,L(h0):L(h1)][m]; 
    if empty: w[w==0]=c
    else: w[:]=c
    V[:,:,L(h0):L(h1)][m]=w
put(f1,.10,.15,GREEN2); put(f1,1.02,1.09,GREEN2); put(f1&(np.abs(rr-FENCE)<.6/U)&(arc%4<1.),0,1.02,GREEN2)
POSTS=[]; n=44
for a in range(n):
    t=2*np.pi*(a+.5)/n; x,y=FENCE*np.cos(t),FENCE*np.sin(t)
    if gate[I(x),I(y)]: continue
    i,j=I(x),I(y); V[i-1:i+2,j-1:j+2,4:L(1.14)]=GREEN2; V[i-1:i+2,j-1:j+2,L(1.14):L(1.22)]=GREEN; POSTS.append((x,y))
    if a%2==0: xx,yy=(FENCE-.16)*np.cos(t),(FENCE-.16)*np.sin(t); i,j=I(xx),I(yy); w=V[i:i+1,j:j+1,L(.22):L(.95)]; w[w==0]=LED; V[i,j,4:L(.22)]=BLACK
for a,b in GATES:                                                                           # gate posts
    for t in(a,b): t=np.radians(t); i,j=I(FENCE*np.cos(t)),I(FENCE*np.sin(t)); V[i-2:i+2,j-2:j+2,4:L(1.5)]=GREEN2; V[i-1:i+1,j-1:j+1,L(1.5):L(1.62)]=C(14)
hedge=(np.hypot(gx-12.25*np.cos(MAST),gy-12.25*np.sin(MAST))>.42)&(rr>12.15)&(rr<12.95)&~(np.abs(((deg-np.mean(GATES[0]))+180)%360-180)<9)&~(np.abs(((deg-np.mean(GATES[1]))+180)%360-180)<8)
for z in range(4,L(1.0)):
    h=(z-4)/42.5; w=.40*(1-max(0,h-.55)**2*1.6)+.07*(noise(gx*5,gy*5,h*5,4)-.5); m=hedge&(np.abs(rr-12.55)<w)&(h<.86+.16*noise(gx*4,gy*4,0,5)); V[:,:,z][m]=pick(HEDGE,hsh(ix//3+z//3,iy//3,z//4))[m]
free=np.ones(rr.shape,bool); free[rr<13.2]=False
# ---------------------------------------------------------------- people, 1.7 m, 9 cells wide
COAT=[C(c) for c in(1,4,272,0,2,14,25,15,3,320,28,22)]; PANT=[C(c) for c in(0,272,8,423,1)]; SKIN=[C(78),C(78),C(371),C(422)]; HAIR=[C(308),C(70),C(19),C(0)]; HATS=[C(c) for c in(4,1,15,14,3,5)]
def mensch(x,y,turn=0,size=1.7,coat=None,pant=None,hair=None,hat=None,skin=None,shoe=None,extra=None,step=.12,arms=0,to=None):    # turn: degrees to look away from the front, in quarters
    k=size/1.7; V,i,j=(to,14,14) if to is not None else (globals()['V'],I(x),I(y)); c,s=[(1,0),(0,1),(-1,0),(0,-1)][turn//90%4]; coat,pant,skin,hair=coat or R(COAT),pant or R(PANT),skin or R(SKIN),hair or R(HAIR); shoe=C(PAL[shoe or BLACK]['color'],a=1)
    if V[i-7:i+7,j-7:j+7,5:60].any(): return 0
    def b(x0,x1,y0,y1,h0,h1,col):
        P=[(x0*c-y0*s,x0*s+y0*c),(x1*c-y1*s,x1*s+y1*c)]; X=sorted(q[0]*k for q in P); Y=sorted(q[1]*k for q in P); e=lambda q:int(np.floor(q*U+.5)); V[i+e(X[0]):max(i+e(X[1]),i+e(X[0])+1),j+e(Y[0]):max(j+e(Y[1]),j+e(Y[0])+1),L(h0*k):max(L(h1*k),L(h0*k)+1)]=col
    for q,d in((-1,step),(1,-step)): b(*sorted((q*.02,q*.20)),d-.16,d+.09,0,.07,shoe); b(*sorted((q*.02,q*.18)),d-.07,d+.09,.07,.45,pant); b(*sorted((q*.02,q*.18)),d*.5-.08,d*.5+.09,.45,.86,pant)
    b(-.21,.21,-.12,.12,.80,1.40,coat); b(-.15,.15,-.10,.10,1.40,1.45,coat)
    for q in(-1,1):
        if arms and q>0: b(.13,.30,-.08,.05,1.14,1.40,coat); b(.18,.30,-.42,.0,1.10,1.22,coat); b(.18,.30,-.50,-.42,1.10,1.20,skin)
        else: b(*sorted((q*.13,q*.30)),-.07,.07,.90,1.38,coat); b(*sorted((q*.18,q*.30)),-.07,.07,.80,.90,skin)
    b(-.06,.06,-.06,.06,1.36,1.52,skin); b(-.12,.12,-.12,.06,1.50,1.70,skin); b(-.12,.12,.0,.12,1.46,1.70,hair); b(-.12,.12,-.12,.12,1.69,1.76,hat or hair)
    if hat: b(-.13,.13,-.13,.13,1.64,1.78,hat)
    for q in(-1,1): b(*sorted((q*.03,q*.09)),-.12,-.06,1.61,1.635,BLACK)
    if extra=='rucksack': b(.24,.46,-.12,.12,.34,.80,C(272)); b(.28,.42,-.13,.12,.42,.60,C(1)); b(.24,.32,-.03,.03,.78,.92,C(272))
    if extra=='tasche': b(-.13,.13,.12,.28,.95,1.38,R(COAT))
    return 1
W=C(15); nm=0
# the people of the photo lend their clothes: near the camera, only while the ride stands; each is a build of its own
CAST=[('leute-1',2.0,-8.9,90,1.62,C(0),W,C(308),None,None,1),('leute-2',8.7,-7.4,0,1.8,C(1),C(379),C(0),None,'rucksack',0),('leute-3',9.6,-6.0,90,1.5,C(19),C(379),C(70),C(1),None,1)]
for name,x,y,t,sz,co,pa,ha,hu,ex,ar in CAST: w=Vol(U,x-14/17,x+14/17,y-14/17,y+14/17,-4/42.5,2.); mensch(x,y,t,sz,co,pa,ha,hu,extra=ex,shoe=W if pa==W else None,arms=ar,to=w.V); w.V=w.V[:,:,4:]; w.o=(w.o[0],w.o[1],0.); save(name,w)
# ---------------------------------------------------------------- lanterns, holly, small firs with snow
def lantern(x,y):
    i,j=I(x),I(y); V[i-3:i+3,j-3:j+3,4:L(.25)]=GREEN2; V[i-2:i+2,j-2:j+2,L(.25):L(.6)]=GREEN2; V[i-1:i+1,j-1:j+1,L(.6):L(2.7)]=GREEN2; V[i-3:i+3,j-3:j+3,L(2.7):L(2.76)]=GREEN2; V[i-2:i+2,j-2:j+2,L(2.76):L(3.2)]=LANT
    for a in(-3,2):
        for b in(-3,2): V[i+a,j+b,L(2.76):L(3.2)]=BLACK
    V[i-3:i+3,j-3:j+3,L(3.2):L(3.26)]=BLACK; V[i-2:i+2,j-2:j+2,L(3.26):L(3.38)]=BLACK; V[i-1:i+1,j-1:j+1,L(3.38):L(3.5)]=BLACK; free[i-12:i+12,j-12:j+12]=False
for x,y in((4.5,13.4),(-12.2,7.4),(13.55,3.),(-10.3,-9.1),(9.8,-9.6)): lantern(x,y)
def krone(x,y,h0,h1,rad,cols,dots=None,cone=False,p=.1,trunk=BARK):
    i,j=I(x),I(y); V[i-2:i+2,j-2:j+2,4:L(h0+.4)]=trunk; q=int(rad*U)+2; e=np.s_[max(0,i-q):i+q,max(0,j-q):j+q]; d=np.hypot(gx[e]-x,gy[e]-y)
    for z in range(L(h0),L(h1)):
        t=(z-L(h0))/(L(h1)-L(h0)); r=rad*(1-t)*(1-.22*((z//2)%9)/9)+.06 if cone else rad*np.sqrt(max(.02,1-(2*t-1)**2))*(1-.12*t); r_=r+.16*(noise(gx[e]*4,gy[e]*4,z/12,7)-.5)*(0 if cone else 1); m=(d<r_)&((d>r_-.42)|(d<.12)|(z%24<3)); c=pick(cols,hsh(ix[e]//2,iy[e]//2+z//3,z//3)); 
        if dots is not None: c=np.where((hsh(ix[e],iy[e]*3+1,z//2)<p)&(d>r_-.09),dots,c)
        V[e][:,:,z][m]=c[m]
    free[e]=False
krone(8.9,10.3,.7,4.7,1.25,[GREEN2,GREEN2,C(2),GREEN2],C(4),p=.13)
for x,y,h,r in((1.2,13.9,2.8,.95),(-4.9,13.2,2.4,.85),(6.6,14.1,2.2,.75),(-13.2,-3.,2.6,.85)): krone(x,y,.25,h,r,[C(2),C(288),C(378)],C(15),True,.55)
for x,y,h,r in((-12.9,11.6,4.6,1.1),(13.6,-12.2,3.6,1.),(-13.6,-12.6,4.9,1.15),(13.9,12.6,3.8,.9)): krone(x,y,.4,h,r,[C(288),C(2),C(288)],None,True)
sign=(np.hypot(gx,gy)>0)&(np.abs(gx+10.75)<.9/U)&(np.abs(gy-6.6)<.5)
for q in(6.18,7.0): i,j=I(-10.75),I(q); V[i-1:i+1,j-1:j+1,4:L(1.0)]=BLACK
put((np.abs(gx+10.75)<1.1/U)&(np.abs(gy-6.59)<.5),.62,1.0,C(15)); 
KEEP=[(10.6,14.0),(12.9,8.6),(-4.6,14.9),(-14.0,3.6)]                         # trunks of the big trees, which are actors of their own
# visitors on the path outside of the hedge
t0=0
while nm<44 and t0<4000:
    t0+=1; a=rng.uniform(-np.pi,np.pi); r=rng.uniform(13.5,15.4) if rng.random()<.8 else rng.uniform(15,19); x,y=r*np.cos(a),r*np.sin(a)
    if max(abs(x),abs(y))>14.6 or not free[I(x)-6:I(x)+6,I(y)-6:I(y)+6].all(): continue
    if y<-9 and abs(x-EYE[0])<4.2 : continue
    if any(np.hypot(x-p_,y-q_)<1.6 for p_,q_ in KEEP): continue
    ch=rng.random()<.3; nm+=mensch(x,y,int(rng.integers(4))*90,rng.uniform(1.15,1.4) if ch else rng.uniform(1.6,1.82),hat=R(HATS) if rng.random()<.5 else None,extra='tasche' if rng.random()<.25 else None)
print('people',nm); save('feld',v,grid=128)
# ================================================================ trees that are actors of their own: trunk and branches as lines of cells; each step goes along one axis, and every branch is two layers thick, so that the bricks overlap
def tree(name,n,h,seed,willow=False):
    r_=np.random.default_rng(seed); B=np.zeros((n,n,h),np.uint8); c=n/2; COL=C(423) if not willow else C(370); T1=[C(330),C(28),C(326),C(330),C(84)]; tips=[]
    def cell(x,y,z,w):
        i,j,k=int(x),int(y),int(z); a=max(1,int(round(w))); o=(a-1)//2; q=B[max(0,i-o):max(0,i-o)+a,max(0,j-o):max(0,j-o)+a,max(0,k):k+2]; q[q==0]=COL
    def turned(d,ang,az):                           # d, leaned by ang towards az
        d=d/np.linalg.norm(d); a=np.cross(d,[0,0,1.] if abs(d[2])<.9 else [1.,0,0]); a/=np.linalg.norm(a); b=np.cross(d,a); return d*np.cos(ang)+(a*np.cos(az)+b*np.sin(az))*np.sin(ang)
    def branch(pos,d,l,w0,w1,lev,bend):
        pos=np.array(pos,float); d=np.array(d,float); cur=np.floor(pos*[1,1,2.5]).astype(int); cell(*cur,w0); way=[]
        for s in range(int(l)):
            d=d+r_.normal(0,.045,3)+[0,0,bend]; d/=np.linalg.norm(d); pos=pos+d; new=np.floor(pos*[1,1,2.5]).astype(int)
            if not(2<new[0]<n-3 and 2<new[1]<n-3 and new[2]<h-4 and new[2]>2): break
            w=w0+(w1-w0)*s/l
            while cur[2]!=new[2]: cur[2]+=np.sign(new[2]-cur[2]); cell(*cur,w)
            for a in(0,1):
                while cur[a]!=new[a]: cur[a]+=np.sign(new[a]-cur[a]); cell(*cur,w)
            way.append((pos.copy(),d.copy(),w))
        return way
    def grow_(pos,d,l,w,lev,last):
        way=branch(pos,d,l,w,max(1,w*.6),lev,(.004 if not willow else [0,-.012,-.030,-.05][min(lev,3)]))
        if not way: return
        if willow and lev>=1: tips.extend(p for p,_,_ in way[len(way)//4:])
        if lev==last: return
        k=int(r_.integers(3,5)) if lev else 6; az=r_.uniform(0,6.3)
        for q in range(k):
            p,e,ww=way[-1] if q<3 else way[int(len(way)*r_.uniform(.35,.9))]; grow_(p,turned(e,r_.uniform(.35,.75) if not willow or lev else r_.uniform(.45,.95),az+q*6.283/k+r_.normal(0,.3)),l*(r_.uniform(.66,.86) if lev else r_.uniform(.75,1.)),max(1,ww*.8),lev+1,last)
        if not willow and lev>1:
            for q in range(4): p,e,ww=way[int(len(way)*r_.uniform(.2,.95))]; branch(p,turned(e,.8,r_.uniform(0,6.3)),l*.35,1,1,9,0)
    H=h/2.5; grow_((c,c,2.),(0.04,0,1),H*(.26 if not willow else .30),6.5 if not willow else 9,0,4 if not willow else 3); B[int(c)-4:int(c)+4,int(c)-4:int(c)+4,0:7]=COL
    if willow:                                      # hanging twigs: threads one cell wide
        r_.shuffle(tips)
        for p in tips[:3200]:
            x,y,z=np.floor(p*[1,1,2.5]).astype(int); l=int(r_.integers(30,60+int(z*.6)))
            if (x+y)%2 or hsh(x//2,y//2,3)<.2: continue
            q=B[x,y,max(7+int(r_.integers(0,14)),z-l):z]; q[q==0]=pick(T1,r_.random())
    return B[:,:,:np.where(B.any((0,1)))[0][-1]+1]
class Raw: pass
def raw(name,B,S,at,scale): w=Raw(); w.V=B; w.S=S; w.o=(at[0]-B.shape[0]/2*scale/U,at[1]-B.shape[1]/2*scale/U,at[2] if len(at)>2 else 0.); save(name,w,scale=scale)
raw('baum',tree('baum',120,236,5),0,(0,0),1.55); raw('weide',tree('weide',120,200,12,True),0,(0,0),1.55)
# ================================================================ houses, 8.5 cells a metre; the front looks to the ride
S=8.5; WIN=C(272); WIN2=C(379); WARM=C(18,.75,'#ffcf8a'); 
def haus(name,w,d,h,x,y,wall,trim,roof,rh,fach=None,arch=False,mans=False,storey=2.8,every=2.0):
    v=Vol(S,-w/2-.7,w/2+.7,-d/2-.7,d/2+.7,0,h+rh+1.2); X,Y,H=v.X,v.Y,v.H; ax,ay=np.abs(X),np.abs(Y); ins=(ax<w/2)&(ay<d/2); core=(ax<w/2-.3)&(ay<d/2-.3); wl=ins&~core&(H<h); v.put(wl,wall); v.put(wl&(H<.6),trim)
    v.put(ins&(H>h-.24)&(H<h),wall)
    for f,(u,o,L_) in enumerate(((X,Y+d/2,w),(X,d/2-Y,w),(Y,X+w/2,d),(Y,w/2-X,d))):
        n=int(L_//every); t=(u+L_/2)/L_*n; k=np.floor(t); c=(t-k-.5)*L_/n; sk=(o>=0)&(o<.12)&(np.abs(u)<L_/2-.3)&wl
        for s in range(int(h//storey)):
            z=H-s*storey; m=sk&(np.abs(c)<.5)&(z>.9)&(z<2.2)&((np.abs(c)**2+np.clip(z-1.7,0,9)**2<.27)|(z<1.75) if arch and s==0 else True); v.put(m,np.where((np.abs(c)>.40)|(z<1.0)|(z>2.1),trim,np.where((np.abs(c)<.06)|(np.abs(z-1.6)<.05),trim,np.where(hsh(k+5*f,s+3,seedh(name))<.4,WARM,WIN))))
            v.put(sk&(np.abs(z-storey+.12)<.07),trim)
            if fach is not None: v.put(sk&(v.V>0)&(np.abs(c)>.52)&((np.abs(np.abs(c)-L_/n/2)<.10)|(np.abs(z-.8)<.07)|(np.abs(z-(np.abs(c)-.5)*2.6-.9)<.13)&(z>.8)),fach)
    if mans:                                        # a steep roof of copper with a flat top
        for k in range(int(rh*v.HS)):
            q=k/v.HS; i=.55*q if q<rh*.62 else .55*rh*.62+(q-rh*.62)*1.6; z=int(round(h*v.HS))+k; a=(ax[:,:,0]<w/2+.25-i)&(ay[:,:,0]<d/2+.25-i); b=(ax[:,:,0]<w/2-.25-i)&(ay[:,:,0]<d/2-.25-i); v.V[:,:,z][a&(~b|(k%18<2)|(k>rh*v.HS-3))]=roof
        for q in np.arange(-w/2+1.5,w/2-1,2.4): m=(np.abs(X-q)<.45)&(ay<d/2)&(ay>d/2-1.3)&(H>h+.3)&(H<h+1.5); v.put(m,trim); v.put(m&(np.abs(X-q)<.27)&(ay>d/2-.12)&(H>h+.55)&(H<h+1.25),WARM)
    else:
        v.put((ax<w/2+.5)&(ay<d/2+.66)&(H>h)&(H<h+.12),roof)
        for k in range(int(rh*v.HS)):
            t=k/(rh*v.HS); z=int(round((h+.1)*v.HS))+k; a=(ax[:,:,0]<w/2+.45)&(ay[:,:,0]<(d/2+.55)*(1-t)+.12); b=(ay[:,:,0]<(d/2+.55)*(1-t)-.40)&(ax[:,:,0]<w/2-.3); v.V[:,:,z][a&~b]=roof; e=(ax[:,:,0]>w/2-.35)&(ax[:,:,0]<w/2+.1)&(ay[:,:,0]<(d/2+.55)*(1-t)-.35); v.V[:,:,z][e]=wall
        for q in(-w*.28,w*.3): v.box(q-.3,q+.3,.3,.9,h+rh*.3,h+rh+.7,C(128))
    v.o=(v.o[0]+x,v.o[1]+y,0); save(name,v)
seedh=lambda n:sum(map(ord,n))
haus('haus-creme',12.6,5.4,6.6,-4.6,20.4,(C(19)),C(503),C(28),2.6,arch=True); haus('haus-ocker',8.4,6.0,5.9,9.2,24.6,C(180),C(422),C(422),3.6,fach=C(70)); haus('palais',12.0,6.,7.4,3.4,35.5,C(78),C(15),C(118),3.0,mans=True)
w=Vol(S,-2.6,2.6,-2.6,2.6,0,4.6); X,Y,H=w.X,w.Y,w.H; ax=np.abs(X); PL=np.where(np.floor(H*S*2.5)%5<1,C(308),C(70)); m=(ax<2.1)&(np.abs(Y)<2.1)&~((ax<1.9)&(np.abs(Y)<1.9))&(H<2.4); w.put(m,PL); w.put((X<-1.85)&(np.abs(Y)<.8)&(H<2.),0); w.put((X>-1.7)&(X<-1.4)&(np.abs(Y)<1.)&(H<2.2),C(0))      # the wooden hut; its open side looks to the ride
for k in range(int(1.9*w.HS)): t=k/(1.9*w.HS); z=int(2.35*w.HS)+k; a=(np.abs(Y[0,:,0])<2.55*(1-t)+.12); b=(np.abs(Y[0,:,0])<2.55*(1-t)-.35); yy=np.where(a&~b)[0]; xx=np.where(ax[:,0,0]<2.5)[0]; w.V[np.ix_(xx,yy,[z])]=C(423) if k%6 else C(70); e=np.where(b)[0]; w.V[np.ix_(np.where((ax[:,0,0]>1.8)&(ax[:,0,0]<2.1))[0],e,[z])]=C(70)
w.o=(17.7+w.o[0],2.2+w.o[1],0); save('huette',w)
# ================================================================ far away: 120 x 120 m, 8 cells of the scene each
N8=256; S8=U/8; B=np.zeros((N8,N8,26),np.uint8); ix=np.arange(N8)[:,None]+np.zeros((1,N8),int); iy=ix.T; x8=(ix+.5)/S8-N8/2/S8; y8=(iy+.5)/S8-N8/2/S8; hole=(np.abs(x8)<O)&(np.abs(y8)<O); B[:,:,0]=pick(GRASS,hsh(ix//5,iy,2)); road=(np.abs(y8+20-3*np.sin(x8/14))<2.2)|(np.abs(x8-24-3*np.sin(y8/11))<1.8)|(np.hypot(x8,y8)<27); B[:,:,0][road]=pick(PATH[:3],hsh(ix//2,iy//2,3))[road]; B[hole]=0
ball=(np.hypot(x8+24,y8-43)<24.5); B[:,:,0][ball]=C(71); ok=~hole&~ball&~road&~(np.hypot(x8-17.6,y8-15.6)<5)&~((np.abs(x8-2)<14)&(y8>14)&(y8<41)); ok&=~((np.abs(x8-EYE[0])<16)&(y8<-15)&(y8>-34)); WA=[C(15),C(19),C(503),C(78)]; RO=[C(72),C(128),C(422),C(379)]; nb=0
for _ in range(9000):
    i,j=rng.integers(3,N8-20,2); a,b=(int(q) for q in rng.integers(8,16,2)); e=np.s_[i-1:i+a+1,j-1:j+b+1]
    if rng.random()<.72:
        a=b=int(rng.integers(3,6)); e=np.s_[i-1:i+a+1,j-1:j+b+1]
        if not ok[e].all() or B[e][:,:,1:].any() or i//128!=(i+a-1)//128 or j//128!=(j+b-1)//128: continue
        h=int(rng.integers(6,14)); c=R([C(288),C(2),C(370),C(28),C(28)]); d=np.hypot(ix[e]-i-(a-1)/2,iy[e]-j-(b-1)/2); B[i+a//2,j+b//2,1:h]=C(70)
        for z in range(3,h+3): t=(z-3)/h; m=d<(a/2+.3)*np.sqrt(max(.08,1-(2*t-1)**2)); w_=B[e][:,:,z]; w_[m]=c
        continue
    if not ok[e].all() or B[e][:,:,1:].any() or nb>55 or i//128!=(i+a-1)//128 or j//128!=(j+b-1)//128: continue
    h=int(rng.integers(10,16)); c=R(WA); rf=R(RO); X,Y=np.ogrid[0:a,0:b]; ed=np.broadcast_to((X==0)|(X==a-1)|(Y==0)|(Y==b-1),(a,b))
    for z in range(h): k=np.where((Y==0)|(Y==b-1),X,Y); q=np.broadcast_to(np.where((k%3==1)&(k<np.where((Y==0)|(Y==b-1),a,b)-1)&(z%5>1)&(z%5<4),np.where(hsh(i+X,j+Y,z//5)<.35,WARM,WIN),c),(a,b)); B[i:i+a,j:j+b,1+z][ed]=q[ed]
    t=np.minimum(Y,b-1-Y)
    for k in range((b+1)//2):
        for u in(0,1):
            if 1+h+2*k+u<26: m=np.broadcast_to((t>=k-(k>0))&(t<k+2),(a,b)); B[i:i+a,j:j+b,1+h+2*k+u][m]=rf
    nb+=1
print('houses far away',nb); w=Raw(); w.V=B; w.o=(-N8/2/S8,-N8/2/S8,-8/42.5-.0); save('ferne',w,scale=8,grid=128)
# ================================================================ the silver sphere: the geodesic ball of the park rote-muehle (here every edge of the icosahedron is cut in 6, not 9, because it is far away and small, each triangle a low pyramid), 43 m across
S=2.5; HS=6.25; RK,ZC,HP=21.5,18.5,1.35; F=6; n=int(2*(RK+HP)*S)+2; n+=n%2; nz=int(40.4*HS); B=np.zeros((n,n,nz),np.uint8); SIL=[C(15),C(151),C(71),C(72)]; GX=((np.arange(n)+.5)/S-n/2/S)[:,None]*np.ones((1,n)); GY=GX.T; RR=np.hypot(GX,GY)
t=(1+5**.5)/2; ico=np.array([[-1,t,0],[1,t,0],[-1,-t,0],[1,-t,0],[0,-1,t],[0,1,t],[0,-1,-t],[0,1,-t],[t,0,-1],[t,0,1],[-t,0,-1],[-t,0,1]],float); ico/=np.linalg.norm(ico[0]); a=np.arctan2(ico[5,1],ico[5,2]); ico=ico@np.array([[1,0,0],[0,np.cos(a),np.sin(a)],[0,-np.sin(a),np.cos(a)]])
FC=np.array([(i,j,k) for i in range(12) for j in range(i+1,12) for k in range(j+1,12) if all(np.linalg.norm(ico[p_]-ico[q_])<1.06 for p_,q_ in((i,j),(j,k),(i,k)))]); cen=ico[FC].mean(1); inv=np.linalg.inv(ico[FC].transpose(0,2,1)); unit=lambda v:v/np.linalg.norm(v); nrm=np.zeros((20,F,F,2,3,3)); dst=np.zeros((20,F,F,2,3))
for f in range(20):
    A_,B_,Q_=ico[FC[f]]; pt=lambda i,j:unit(A_*(F-i-j)+B_*i+Q_*j)*RK
    for i in range(F):
        for j in range(F-i):
            for u in(0,1):
                if u and i+j>F-2: continue
                T=[pt(i,j),pt(i+1,j),pt(i,j+1)] if not u else [pt(i+1,j+1),pt(i,j+1),pt(i+1,j)]; m=sum(T)/3; ap=m+unit(m)*HP
                for k in range(3): a_,b_=T[k],T[(k+1)%3]; nn=unit(np.cross(b_-a_,ap-a_)); nn=nn if nn@m>0 else -nn; nrm[f,i,j,u,k]=nn; dst[f,i,j,u,k]=nn@a_
SUN=unit(np.array([-.55,-.6,.85]))
for z in range(nz):
    h=(z+.5)/HS-ZC; q=np.sqrt(RR**2+h*h); m=(q>RK-1.5)&(q<RK+HP+.1); pp=np.stack([GX[m],GY[m],np.full(m.sum(),h)],-1)
    if not len(pp): continue
    f=(pp@cen.T).argmax(1); w_=np.einsum('nij,nj->ni',inv[f],pp); w_=w_/w_.sum(1)[:,None]*F; i=np.clip(np.floor(w_[:,1]).astype(int),0,F-1); j=np.clip(np.floor(w_[:,2]).astype(int),0,F-1); ov=i+j>F-1; i=np.where(ov&(i>=j),i-1,i); j=np.where(i+j>F-1,j-1,j); u=((w_[:,1]-i+w_[:,2]-j)>1).astype(int); u=np.where(i+j>F-2,0,u)
    d=np.einsum('nki,ni->nk',nrm[f,i,j,u],pp)-dst[f,i,j,u]; k=d.argmax(1); nn=nrm[f,i,j,u,k]; o_=pp/np.linalg.norm(pp,axis=1)[:,None]; l=.55*(nn@SUN)+1.9*((nn-o_)@SUN)+.12*o_[:,2]; c=np.asarray(SIL)[np.digitize(-l,[-.62,-.12,.34])]; L_=B[:,:,z]; q_=np.zeros(len(pp),np.uint8); s_=d.max(1)<=0; q_[s_]=c[s_]; L_[m]=q_
B=B[:,:,:np.where(B.any((0,1)))[0][-1]+1]; w=Raw(); w.V=B; w.o=(-24-n/2/S,43-n/2/S,0.); save('kugel',w,scale=U/S)
names('umland.json')
