# A coral reef, 10 cm per cell. x right, y back, z up in layers of 0.4 cells: a cell is 2.5 layers high.
# Heights are thought of in half cells (H, Lo, the h of the corals), as the park was first drawn; U() and stamp() turn them into layers. All tests for free ground
# use the half cells, so that every coral keeps its place.
from lib import *
import json,sys
from PIL import Image
NX,NY,NZ=600,480,256; rng=np.random.default_rng(23); DENS=float(sys.argv[1]) if len(sys.argv)>1 else 1
X,Y=np.meshgrid(np.arange(NX)+.5,np.arange(NY)+.5,indexing='ij'); N=lambda s,k:vnoise(X,Y,s,k); ss=lambda t:np.clip(t,0,1)**2*(3-2*np.clip(t,0,1))
n3,n8,n16,n40,n90=N(3,1),N(8,2),N(16,3),N(40,4),N(90,5)
# ---- ground
sand=9+5*n40+1.2*np.sin((Y+14*n40)/3.1+n16*3)
spur=np.sin(X/17+3.2*n90)*.5+.5
y0=205+60*(n90-.5)+34*(1-spur)+18*(n16-.5); wid=np.interp(X,[0,190,260,600],[34,42,105,95])
plat=112+34*n40+20*(n16-.5)+7*(n8-.5)
ramp=ss((Y-y0)/wid); back=ss((Y-395-20*(n40-.5))/85)
R=ramp*(plat-sand)*(1-.42*back)
cx=392+26*np.sin(Y/62); pas=np.exp(-(np.abs(X-cx)/ (25+5*n16))**4); R*=1-pas*.93
BOM=[(62,118,40,98),(478,122,46,124),(556,196,24,84),(300,122,25,58),(176,150,19,46),(352,62,17,24),(30,30,15,22),(560,50,14,18)]
for bx,by,r,h in BOM:
    d=np.hypot(X-bx,Y-by)/(r*(1+.38*(n16-.5)+.22*(n8-.5))); R=np.maximum(R,h*(np.clip(1-d**3.2,0,1)**.62)*(1+.16*(n8-.5)))
H=sand+R; Lo=np.clip(np.round(H),3,170).astype(int); L=np.clip(np.floor(H*1.25+.5),4,212).astype(int); reef=R>5
SAND=[C(19),C(78)]; ROCK=[C(c) for c in(373,218,330,84,378,335,371)]; STR=[C(19),C(19),C(19),C(28)]; UND=C(28)
V=np.zeros((NX,NY,NZ),np.uint8); top=np.where(reef,pick(n16*.6+n8*.4,ROCK),np.asarray(SAND,np.uint8)[((np.sin((Y+14*n40)/3.1+n16*3)<.1)).astype(int)]) # ripples: tan, every other band in nougat, which is pale under water
sg=np.max(np.abs(np.gradient(H)),0)
edge=np.zeros((NX,NY),bool); edge[:2]=edge[-2:]=True; edge[:,:2]=edge[:,-2:]=True
for z in range(int(L.max())):
    m=z<L; deep=L-z; c=np.where(deep<=1+(sg>.8)+(sg>1.2),top,np.where(reef&(deep>1)|~reef,np.where(reef,UND,SAND[0]),top))
    c=np.where(reef&(sg>3.2),pick((n16*.5+.5*(np.sin(z//5*.4+n40*9)*.5+.5)),ROCK),c)
    c=np.where(edge&(deep>4),np.asarray(STR,np.uint8)[((z+(n40*10).astype(int))*2//15)%4],c); V[:,:,z][m]=c[m]
# the swim-through in the big pinnacle, along y
TX,TZ,TR=478,20,14; zz=(np.arange(NZ)+.5)*.4
for z in range(0,int(2.5*(TZ+TR+3))):
    w=(np.hypot(X-TX-5*np.sin(Y/20),(zz[z]-TZ)*1.0)<TR+2.5*(n8-.5)*2)&(Y>55)&(Y<195)&(z>=sand*1.25); V[:,:,z][w]=0
tun=(np.abs(X-TX-5*np.sin(Y/20))<TR)&(Y>60)&(Y<190)
used=np.zeros((NX,NY),bool)
# ---- the tools of the corals
def stamp(x,y,z0,r,h,fn,down=0): # h, down: how far up and down from z0, in half cells; fn gets cells
    r=int(r)+1;h=U(h);down=U(down);a0,a1,b0,b1=max(0,x-r),min(NX,x+r+1),max(0,y-r),min(NY,y+r+1);k0,k1=max(0,z0-down),min(NZ,z0+h+1)
    if a0>=a1 or b0>=b1 or k0>=k1: return
    dx,dy,dz=np.meshgrid(np.arange(a0,a1)-x,np.arange(b0,b1)-y,(np.arange(k0,k1)-z0+.5)*.4+1e-4,indexing='ij'); c=fn(dx.astype(float),dy.astype(float),dz)
    s=V[a0:a1,b0:b1,k0:k1]; m=(s==0)&(c>0); s[m]=c[m]
def dot(x,y,z,c):
    if 0<=x<NX and 0<=y<NY and 0<=z<NZ and V[x,y,z]==0: V[x,y,z]=c
def free(x,y,r):
    return not used[max(0,x-r):x+r+1,max(0,y-r):y+r+1].any()
def claim(x,y,r):
    a,b=np.ogrid[-r:r+1,-r:r+1];m=a*a+b*b<=r*r+1;x0,y0_=max(0,x-r),max(0,y-r);x1,y1=min(NX,x+r+1),min(NY,y+r+1);used[x0:x1,y0_:y1]|=m[x0-x+r:x1-x+r,y0_-y+r:y1-y+r]
def base(x,y,r=1): return int(L[max(0,x-r):x+r+1,max(0,y-r):y+r+1].min())
REG=[0.]
def ch(l): # neighbours often have the same colour
    return l[int(REG[0]*7.3*len(l))%len(l)] if rng.random()<.6 else l[int(rng.integers(len(l)))]
STAG=[(C(431),C(31,.35,'#e9dcff')),(C(213),C(313,.35,'#bfe6ff')),(C(191),C(226,.35,'#fff3b0')),(C(10),C(326,.4,'#c8ffb0')),(C(351),C(77,.3,'#ffe0ea')),(C(509),C(78,.25,'#fff0d2')),(C(3),C(118,.4,'#b6fff2'))]
def staghorn(x,y,r):
    c,t=ch(STAG); n=max(3,int(r*r*.42)); z0=base(x,y)-1
    for _ in range(n):
        a=rng.uniform(0,6.283);d=r*.55*math.sqrt(rng.random());px,py=x+d*math.cos(a),y+d*math.sin(a);ix,iy=int(px),int(py)
        if not(0<=ix<NX and 0<=iy<NY):continue
        z=int(L[ix,iy])-1;ln=U(int(rng.uniform(.9,1.9)*r*1.6)+4);lean=rng.uniform(.05,.42);vx,vy=.8*lean*math.cos(a),.8*lean*math.sin(a);ox,oy=ix,iy
        for k in range(ln):
            px+=vx;py+=vy;jx,jy=int(px),int(py);cc=t if k>=ln-3 else c
            if k==ln//2: jx,jy=ox,oy
            elif jx!=ox: jy=oy # one cell sideways in a layer, and only along one axis: a corner of three cells holds in no bond
            if (jx,jy)!=(ox,oy): dot(ox,oy,z+k,cc)
            dot(jx,jy,z+k,cc);ox,oy=jx,jy
            if k==ln//2 and r>5: # a twig
                q=1 if rng.random()<.5 else -1;ux,uy=(q,0) if rng.random()<.5 else(0,q)
                dot(jx+ux,jy+uy,z+k,c)
                for m in range(U(rng.integers(3,7))): dot(jx+ux,jy+uy,z+k+m,t if m>4 else c)
TAB=[(C(378),C(17,.2,'#cfe8b0')),(C(84),C(19,.2,'#f5dfb4')),(C(30),C(31,.25,'#dccbff')),(C(321),C(313,.25,'#c5eeff')),(C(10022),C(77,.2,'#ffd6df'))]
def table(x,y,r):
    c,t=ch(TAB);h=int(rng.uniform(.45,.75)*r*2)+4;z0=base(x,y,2);ph=rng.uniform(0,6);e=rng.uniform(.8,1.15)
    def f(a,b,z):
        d=np.hypot(a*e,b/e);an=np.arctan2(b,a);rr=r*(1+.07*np.sin(5*an+ph)+.05*np.sin(11*an));st=d<np.maximum(1.6,(z-h/2+4)*r*.22);top_=(z>h/2)&(z<h/2+1)&(d<rr);tw=(z>=h/2+1)&(z<h/2+1.5+(np.sin(a*3+b*5)>.2))&(d<rr-1)&((a.astype(int)%3==0)&(b.astype(int)%3==0))
        o=np.where(st&(z<h/2+.1),c,0);o=np.where(top_,np.where(d>rr-1.6,t,c),o);return np.where(tw,t,o)
    stamp(x,y,z0,r*1.25,h+6,f,4)
BRAIN=[(C(27),C(330)),(C(424),C(86)),(C(74),C(288)),(C(430),C(26)),(C(10,.35,'#57c94f'),C(2))]
def brain(x,y,r):
    c,t=ch(BRAIN);z0=base(x,y,int(r*.6));p=rng.uniform(0,9,4)
    def f(a,b,z):
        m=(a/r)**2+(b/r)**2+(z/(r*.85))**2<1;w=np.sin(a*.9+2.2*np.sin(b*.45+p[0])+p[1])+np.sin(b*.9+2.2*np.sin(a*.42+z*.5+p[2])+p[3]);return np.where(m,np.where(np.abs(w)<.62,t,c),0)
    stamp(x,y,z0,r,int(r*1.8),f,int(r*.8))
POR=[C(371),C(330),C(378),C(84),C(373)]; WORM=[C(12,.5,'#ff4f4f'),C(14,.5,'#ffd23a'),C(321,.6,'#3fa9ff'),C(15,.4,'#ffffff')]
def boulder(x,y,r):
    c=ch(POR);z0=base(x,y,int(r*.6));l=[(rng.uniform(-.4,.4)*r,rng.uniform(-.4,.4)*r,rng.uniform(.0,.45)*r,rng.uniform(.5,.72)*r) for _ in range(6)]
    def f(a,b,z):
        m=np.zeros(a.shape,bool)
        for q in l:m|=(a-q[0])**2+(b-q[1])**2+(z-q[2])**2<q[3]**2
        return np.where(m,c,0)
    stamp(x,y,z0,r*1.1,int(r*2.5),f,int(r*.6))
    for _ in range(int(r*1.6)): # Christmas tree worms
        a,b=int(x+rng.uniform(-.7,.7)*r),int(y+rng.uniform(-.7,.7)*r)
        if 0<=a<NX and 0<=b<NY:
            z=int(np.nonzero(V[a,b])[0].max())+1;w=ch(WORM);[dot(a,b,z+k,w) for k in range(4)]
PLA=[(C(14),C(226,.2,'#fff0a8')),(C(10),C(326,.2,'#d8f5b0')),(C(10022),C(13,.2,'#ffc9e6')),(C(73),C(212,.2,'#cfe0ff'))]
def plates(x,y,r):
    c,t=ch(PLA);z0=base(x,y,2);n=int(rng.integers(3,6));o=[(rng.uniform(-.2,.2)*r,rng.uniform(-.25,.1)*r) for _ in range(n)]
    def f(a,b,z):
        q=np.where((np.hypot(a,b)<r*.28)&(z<n*r*.27),c,0)
        for i,(ox,oy) in enumerate(o):
            rr=r*(1-.13*i);d=np.hypot(a-ox,b-oy);an=np.arctan2(b,a);zc=1+i*r*.27+d*.33+.5*np.sin(6*an+i);m=(d<rr*(1+.06*np.sin(7*an)))&(z>zc-.5)&(z<zc+.5);q=np.where(m,np.where(d>rr-1.5,t,c),q)
        return q
    stamp(x,y,z0,r*1.25,int(2*(n*r*.3+r*.4))+4,f,4)
FAN=[(C(4),C(12,.2,'#ff8f6a')),(C(462),C(68,.2,'#ffd08a')),(C(5),C(29,.25,'#ff9df0')),(C(14),C(226,.2,'#fff2a0')),(C(85),C(31,.25,'#cfa8ff'))]
def fan(x,y,r):
    c,t=ch(FAN);z0=base(x,y)-1;turn=rng.random()<.25;k=rng.uniform(.8,1.2)
    def f(a,b,z):
        s,o=(b,a) if turn else(a,b);z=z-2;d=np.hypot(s,z);an=np.arctan2(s,z);rr=r*2*np.cos(np.clip(an*.85,-1.5,1.5))**.6*(1+.06*np.sin(an*13));nr=np.where(d<r*.6,7,np.where(d<r*1.2,14,24));rib=np.abs(((an*nr/3.14)%1)-.5)*3.14/nr*d<.42;arc=(d%4.2)<.8
        m=(o==0)&((d<rr)&(np.abs(an)<1.35)&(z>0)&(rib|arc)|(z<=1)&(np.abs(s)<1));return np.where(m,np.where(d>rr-2,t,c),0)
    stamp(x,y,z0,r*1.7,int(r*4.2)+6,f,2)
SPO=[(C(14),C(509)),(C(30),C(22)),(C(123),C(216)),(C(351),C(26)),(C(322),C(3))]
def tubes(x,y,r):
    r=min(r,6)
    c,t=ch(SPO)
    for _ in range(int(3+r)):
        a,b=int(x+rng.uniform(-1,1)*r*.7),int(y+rng.uniform(-1,1)*r*.7);q=rng.uniform(1.6,2.7);h=int(rng.uniform(.8,2.4)*r*2)+4
        stamp(a,b,base(min(NX-2,max(1,a)),min(NY-2,max(1,b))),q+.5,h,lambda u,v,z:np.where((np.hypot(u,v)<q+.35*np.sin(z*1.1))&~((np.hypot(u,v)<q-1)&(z>h/2-2)),np.where(z>h/2-.6,t,c),0),3)
def barrel(x,y,r):
    c,t=ch([(C(128),C(320)),(C(26),C(22))]);r=min(r,8);h=int(r*3.4)
    stamp(x,y,base(x,y,2),r+1,h,lambda a,b,z:np.where((np.hypot(a,b)<r*(.62+.38*np.sin(np.clip(z/(h/2),0,1)*2.5))+.45*np.sign(np.sin(np.arctan2(b,a)*9)))&~((np.hypot(a,b)<r*.5)&(z>h/2-r*.8)),np.where(np.hypot(a,b)<r*.6,t,c),0),5)
ANE=[(C(74),C(31,.7,'#e07bff')),(C(371),C(226,.6,'#ffef9a')),(C(11),C(118,.7,'#8affd8')),(C(30),C(29,.7,'#ffb3e6'))]
def anemone(x,y,r,which=None,tall=1):
    c,t=which or ch(ANE);z0=base(x,y,2);
    def f(a,b,z):
        d=np.hypot(a,b);dm=(r*.45)*np.sqrt(np.clip(1-(d/r)**2,0,1));i,j=a.astype(int),b.astype(int);h=tall*(2.2+1.2*np.sin(i*2.1+j*1.3)+.7*np.sin(i*.8-j*2.7));ten=(i%2==0)&(b.astype(int)%2==0)&(d<r)&(z<dm+h);return np.where((z<dm)&(d<r),C(26),np.where(ten,np.where(z>dm+h-1,t,c),0))
    stamp(x,y,z0,r,int(r+9*tall)+6,f,4)
SOFT=[(C(351,.12,'#ff6fa8'),C(77)),(C(121,.12,'#ff9a3d'),C(78)),(C(69,.15,'#d64fff'),C(31)),(C(353,.12,'#ff4f5f'),C(77)),(C(10015,.12,'#ffe45a'),C(15))]
def soft(x,y,r):
    c,t=ch(SOFT);z0=base(x,y);l=[]
    for _ in range(int(5+r)):
        a=rng.uniform(0,6.28);q=rng.uniform(.15,.62)*r;l.append((q*math.cos(a),q*math.sin(a),rng.uniform(.5,1.7)*r,rng.uniform(.24,.38)*r+.5))
    def f(a,b,z):
        o=np.where(np.hypot(a,b)<max(1.1,r*.2),np.where(z<1.7*r,t,0),0)
        for p in l:
            k=np.clip(z/p[2],0,1);o=np.where((np.hypot(a-p[0]*k,b-p[1]*k)<.8)&(z<p[2]),t,o)
            m=(a-p[0])**2+(b-p[1])**2+(z-p[2])**2<p[3]**2;o=np.where(m,np.where(((a.astype(int)//2)*3+(b.astype(int)//2)*5+(z*2).astype(int)//3)%5==0,t,c),o)
        return o
    stamp(x,y,z0,r,int(4.4*r)+2,f,3)
def clam(x,y,r):
    m1,m2=ch([(C(213,.6,'#1f6fff'),C(322,.8,'#3fe0ff')),(C(431,.6,'#8a3fff'),C(322,.7,'#5fd0ff')),(C(11,.6,'#1fb58a'),C(510,.7,'#b6ff5a'))]);s=C(15);s2=C(503);r=max(4,min(r,8))
    def f(a,b,z):
        w=1.1*np.sin(a*1.35);h=r*.95*np.sqrt(np.clip(1-(a/r)**2,0,1));o=np.abs(b-w*(z/r));g=.7+z*.42;sh=(o<g+1.1)&(z<h+.4*w);inn=(o<g)&(z>h*.45);return np.where(sh,np.where(inn,np.where(z<h-.7,np.where((a.astype(int)+z.astype(int))%3==0,m2,m1),0),np.where(z.astype(int)%2==0,s,s2)),0)
    stamp(x,y,base(x,y),r+1,int(r*2.2)+3,f,3)
NUB=[C(c) for c in(353,121,30,10,115,321,351,508,11)]; NUBT=[C(77,.2,'#ffd0dc'),C(78,.2,'#ffe6b8'),C(31,.2,'#e0ceff'),C(17,.2,'#c4ffd6'),C(226,.2,'#fffbc0'),C(313,.2,'#c8e6ff')]
def nub(x,y,r):
    c=ch(NUB);t=ch(NUBT)
    for _ in range(int(2+r*1.6)):
        a,b=int(x+rng.uniform(-1,1)*r),int(y+rng.uniform(-1,1)*r)
        if 0<=a<NX and 0<=b<NY:
            h=U(rng.integers(2,5+int(r)));z=int(L[a,b]);[dot(a,b,z+k,t if k==h-1 else c) for k in range(h)]
def urchin(x,y,r=3):
    c=C(0);t=C(219,.5,'#6a5cff');z=int(L[x,y]);stamp(x,y,z,3,7,lambda a,b,q:np.where((a**2+b**2+(q-1.2)**2<5)|(a**2+b**2+(q-1.2)**2<14)&(q>1)&((a+2*b)%3==0),np.where((q>1)&(q<1.6)&(np.hypot(a,b)<1.6),t,c),0))
def star(x,y,r=4):
    c=ch([C(1,.25,'#2f6bff'),C(123,.15,'#ff6a2f'),C(353,.15,'#ff3f6a'),C(191,.15,'#ffc23a')]);z=int(L[max(0,x-3):x+4,max(0,y-3):y+4].max());p=rng.uniform(0,6)
    stamp(x,y,z,5,2,lambda a,b,q:np.where((np.hypot(a,b)<1.4+3.4*np.clip(np.cos(5*np.arctan2(b,a)+p),0,1)**1.3)&(q<.5)|(np.hypot(a,b)<1.5)&(q<1),c,0),2)
# ---- the wreck on the sand
WX,WY,LEN=205,52,132
rust=[C(422),C(128),C(370),C(330)];deckc=C(86)
def wreck(hz,n): # its voxels in n layers of hz cells
    c,s=math.cos(.09),math.sin(.09);hx=LEN/2+3;xs=np.arange(int(WX-hx),int(WX+hx));ys=np.arange(WY-26,WY+27);gx,gy,gz=np.meshgrid(xs+.5,ys+.5,(np.arange(n)+.5)*hz,indexing='ij');u=(gx-WX)*c+(gy-WY)*s;v=-(gx-WX)*s+(gy-WY)*c;z=gz-4;til=.22;v,z=v*math.cos(til)+z*math.sin(til),-v*math.sin(til)+z*math.cos(til)
    t=u/(LEN/2);hw=12.5*np.clip(1-np.abs(t)**3.4,0,1)**.7;hh=17+5*np.clip(t,0,1)**2*1.6+3*np.clip(-t,0,1)**2;prof=hw*np.clip((z+5)/12,0,1)**.45;ins=(np.abs(v)<prof)&(z>-5)&(z<hh);inn=(np.abs(v)<prof-1.7)&(z>-3.2)
    dck=ins&(np.abs(z-(hh-4))<.55)&~((np.abs(u-28)<9)&(np.abs(v)<6))&~((np.abs(u+40)<8)&(np.abs(v)<6));hull=ins&~inn
    hole=(np.hypot((u-20)/9,(z-7)/5)<1+.25*np.sin(u*1.7))&(v<0)|(np.hypot((u+34)/6,(z-9)/4)<1+.2*np.sin(u*2.1))&(v<0);port=(np.hypot(((u+66)%11)-5.5,z-11.5)<1.3);rib=ins&~(np.abs(v)<prof-3)&((u%8)<1.2)
    w=np.sin(u*.33+1.7*np.sin(z*.6))+np.sin(v*.5+z*.41+u*.12);col=np.where(w>.9,rust[1],np.where(w<-.9,rust[2],np.where(np.abs(w)<.12,rust[3],rust[0])));o=np.where(hull&~hole&~port|rib,col,0);o=np.where(hull&port,C(0),o);o=np.where(dck,deckc,o)
    cab=(np.abs(u+12)<11)&(np.abs(v)<7.5)&(z>hh-4)&(z<hh+11);ci=(np.abs(u+12)<9.6)&(np.abs(v)<6.1)&(z<hh+9.7);win=((u%5)>1.6)&(z>hh+3)&(z<hh+6.5);o=np.where(cab&~ci&~win,np.where(w>.6,rust[1],C(503)),o)
    fun=(np.hypot(u+16,v)<3.4)&(z>=hh+9)&(z<hh+20)&~((np.hypot(u+16,v)<1.9)&(z>hh+12));o=np.where(fun,np.where((z>hh+14)&(z<hh+17),C(4),rust[2]),o)
    mast=(np.abs(u-42)<1.1)&(np.abs(v)<1.1)&(z>hh-5)&(z<hh+24)|(np.abs(z-hh-17)<.6)&(np.abs(v)<7)&(np.abs(u-42)<1.1);o=np.where(mast,rust[0],o)
    return (slice(xs[0],xs[-1]+1),slice(ys[0],ys[-1]+1)),o,ins.any(2)
q,o,i=wreck(.5,120); used[q]|=i; To=Lo-1; To[q]=np.where(o.any(2),np.maximum(To[q],119-(o[:,:,::-1]>0).argmax(2)),To[q]) # tops in half cells: where something may grow
q,o,_=wreck(.4,150); a=V[q][:,:,:150]; m=(o>0)&(a==0); a[m]=o[m]
# things growing on the wreck
keepL=L.copy()
zone=np.zeros((NX,NY),bool);zone[WX-60:WX+60,WY-15:WY+16]=True; tops=NZ-1-(V[:,:,::-1]>0).argmax(2); on=zone&(To>Lo+16)
L=np.where(on,tops+1,L); I,J=np.nonzero(on)
for k in rng.permutation(len(I))[:95]:
    x,y=int(I[k]),int(J[k]); (soft,nub,nub,fan,nub,tubes,staghorn)[int(rng.integers(7))](x,y,int(rng.integers(2,5)))
L=keepL
# ---- heroes: anemones on the small rock in front, a clam garden
hero=[]
for x,y,r,w in((348,58,8,0),(360,68,6,3),(339,70,5,2)): claim(x,y,r+1);anemone(x,y,r,ANE[w],1.6);hero.append([x,y,r,int(L[x,y])])
# ---- planting
for q in((350,40,20),(330,40,12),(372,42,12)): claim(*q)
slope=np.max(np.abs(np.gradient(H)),0); ok=~edge&~tun
def plant(n,rmin,rmax,mask,kinds,gap=.8,power=1.7):
    I,J=np.nonzero(mask&ok);made=0;tr=rng.integers(0,len(I),int(n*14));w=np.array([k[1] for k in kinds],float);w/=w.sum()
    for t in tr:
        x,y=int(I[t]),int(J[t]);r=rmin+(rmax-rmin)*rng.random()**power;q=max(1,int(r*gap))
        if x<q+2 or y<q+2 or x>NX-q-3 or y>NY-q-3 or not free(x,y,q):continue
        claim(x,y,q);REG[0]=float(n40[x,y]);kinds[int(rng.choice(len(kinds),p=w))][0](x,y,int(round(r)));made+=1
        if made>=n:break
    return made
top_=reef&(slope<1.6);wall=reef&(slope>=1.3);D=DENS
print('big',plant(int(150*D),10,19,top_,[(table,5),(boulder,2),(brain,2.2),(plates,2),(staghorn,1.6)]))
print('wall',plant(int(430*D),6,14,wall,[(fan,5),(plates,2.5),(soft,2),(tubes,1.5),(barrel,1)],.6))
print('mid',plant(int(1500*D),5,10,reef,[(staghorn,5),(table,2.6),(brain,2),(soft,2),(tubes,1.2),(plates,1.4),(fan,1),(anemone,.7),(barrel,.4),(clam,.35)],.75))
print('small',plant(int(1600*D),2.5,5,reef,[(staghorn,5),(soft,2),(brain,1.6),(nub,3),(tubes,.8),(anemone,.5),(fan,.8),(clam,.2)],.75))
print('nubs',plant(int(450*D),1,2.6,reef,[(nub,1)],.8))
flat=~reef&~used; near_=flat&(n40>.42)
print('sand',plant(330,2,5,near_&(Y<330),[(star,3),(urchin,1),(clam,1),(nub,2),(staghorn,1.5),(brain,1),(tubes,.6),(soft,1)],1.2))
# seagrass, and garden eels
GR=[C(10),C(10),C(2)];mead=~reef&~used&(Y>8)&(Y<74)&(X>392)&(X<586)&(n16*.6+n8*.4>.33);hit=rng.random((NX,NY));hh=U((4+9*n8+3*hit*2).astype(int))
for x,y in zip(*np.nonzero(mead&(hit<.36))): V[x,y,L[x,y]:L[x,y]+hh[x,y]]=GR[(x*7+y*3)%3]
for _ in range(60):
    x,y=int(rng.uniform(85,140)),int(rng.uniform(88,112))
    if reef[x,y] or used[x,y]:continue
    z=int(L[x,y]);h=U(rng.integers(8,16));[dot(x,y,z+k,C(15) if (k*2//5)%2 else C(25)) for k in range(h)];dot(x,y-1,z+h-1,C(25))
solid=int((V>0).sum()); hollow(V); assert not V[:,:,NZ-1].any()
V.transpose(2,1,0).tofile('reef.raw')
json.dump(dict(pal=PAL,dim=[NX,NY,NZ],hero=hero,plateau=int(L[200,340]),lv={f'{x},{y}':int(L[x,y]) for x in range(0,600,20) for y in range(0,480,20)}),open('reef.json','w'))
print('generator',rng.random()); print('voxels',solid,'->',int((V>0).sum()),'colours',len(PAL)-1,'top',int(np.nonzero(V.any((0,1)))[0].max()))
rgb=np.array([[8,60,95]]+[RGB(p['color']) for p in PAL[1:]],float)
t=NZ-1-(V[:,:,::-1]>0).argmax(2);im=rgb[np.take_along_axis(V,t[:,:,None],2)[:,:,0]];g=np.gradient(t.astype(float),axis=0)-np.gradient(t.astype(float),axis=1);im*=np.clip(1-.02*g,.5,1.3)[...,None];Image.fromarray(im.clip(0,255).astype(np.uint8).transpose(1,0,2)[::-1]).resize((1200,960),0).save('top.png')
f=(V>0).argmax(1);im=rgb[np.take_along_axis(V,f[:,None,:],1)[:,0,:]]*(1-.0011*f)[...,None];im[~V.any(1)]=rgb[0];Image.fromarray(im.clip(0,255).astype(np.uint8).transpose(1,0,2)[::-1]).resize((1200,int(NZ*.8)),0).save('front.png')
