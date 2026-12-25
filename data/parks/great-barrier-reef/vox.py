# A coral reef, 10 cm per cell. x right, y back, z up in layers of half a cell.
from lib import *
import json,sys
from PIL import Image
NX,NY,NZ=600,480,230; rng=np.random.default_rng(23); DENS=float(sys.argv[1]) if len(sys.argv)>1 else 1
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
H=sand+R; L=np.clip(np.round(H),3,NZ-60).astype(int); reef=R>5
SAND=[C('#f0dfb4'),C('#e8d3a2'),C('#f7ebc9')]; ROCK=[C(c) for c in('#8a6f86','#a0708f','#7b7a5a','#b08a6a','#6f8a7a','#93607a','#c59a76')]; STR=[C('#cdb98f'),C('#bda67c'),C('#d9c79f'),C('#a8926d')]; UND=C('#9b8a72')
V=np.zeros((NX,NY,NZ),np.uint8); top=np.where(reef,pick(n16*.6+n8*.4,ROCK),pick(np.clip(.5+.5*np.sin((Y+14*n40)/3.1+n16*3),0,.99)*.66,SAND))
sg=np.max(np.abs(np.gradient(H)),0)
edge=np.zeros((NX,NY),bool); edge[:2]=edge[-2:]=True; edge[:,:2]=edge[:,-2:]=True
for z in range(int(L.max())):
    m=z<L; deep=L-z; c=np.where(deep<=1+(sg>1.2),top,np.where(reef&(deep>1)|~reef,np.where(reef,UND,SAND[1]),top))
    c=np.where(reef&(sg>3.2),pick((n16*.5+.5*(np.sin(z//4*.4+n40*9)*.5+.5)),ROCK),c)
    c=np.where(edge&(deep>3),np.asarray(STR,np.uint8)[((z+(n40*8).astype(int))//6)%4],c); V[:,:,z][m]=c[m]
# the swim-through in the big pinnacle, along y
TX,TZ,TR=478,20,14; zz=(np.arange(NZ)+.5)/2
for z in range(0,2*(TZ+TR+3)):
    w=(np.hypot(X-TX-5*np.sin(Y/20),(zz[z]-TZ)*1.0)<TR+2.5*(n8-.5)*2)&(Y>55)&(Y<195)&(z>=sand); V[:,:,z][w]=0
tun=(np.abs(X-TX-5*np.sin(Y/20))<TR)&(Y>60)&(Y<190)
used=np.zeros((NX,NY),bool)
# ---- the tools of the corals
def stamp(x,y,z0,r,h,fn,down=0):
    r=int(r)+1;a0,a1,b0,b1=max(0,x-r),min(NX,x+r+1),max(0,y-r),min(NY,y+r+1);k0,k1=max(0,z0-down),min(NZ,z0+h+1)
    if a0>=a1 or b0>=b1 or k0>=k1: return
    dx,dy,dz=np.meshgrid(np.arange(a0,a1)-x,np.arange(b0,b1)-y,(np.arange(k0,k1)-z0+.5)/2,indexing='ij'); c=fn(dx.astype(float),dy.astype(float),dz)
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
STAG=[(C('#7a5cd6'),C('#e9dcff',.35)),(C('#2f7fe0'),C('#bfe6ff',.35)),(C('#e8b23a'),C('#fff3b0',.35)),(C('#3fae6a'),C('#c8ffb0',.4)),(C('#e2708f'),C('#ffe0ea',.3)),(C('#c98d4e'),C('#fff0d2',.25)),(C('#20a8a8'),C('#b6fff2',.4))]
def staghorn(x,y,r):
    c,t=ch(STAG); n=max(3,int(r*r*.42)); z0=base(x,y)-1
    for _ in range(n):
        a=rng.uniform(0,6.283);d=r*.55*math.sqrt(rng.random());px,py=x+d*math.cos(a),y+d*math.sin(a);ix,iy=int(px),int(py)
        if not(0<=ix<NX and 0<=iy<NY):continue
        z=int(L[ix,iy])-1;ln=int(rng.uniform(.9,1.9)*r*1.6)+4;lean=rng.uniform(.05,.42);vx,vy=lean*math.cos(a),lean*math.sin(a);ox,oy=ix,iy
        for k in range(ln):
            px+=vx;py+=vy;jx,jy=int(px),int(py);cc=t if k>=ln-2 else c
            if (jx,jy)!=(ox,oy): dot(ox,oy,z+k,cc)
            if jx!=ox and jy!=oy: dot(jx,oy,z+k,cc)
            dot(jx,jy,z+k,cc);ox,oy=jx,jy
            if k==ln//2 and r>5: # a twig
                q=1 if rng.random()<.5 else -1;ux,uy=(q,0) if rng.random()<.5 else(0,q)
                dot(jx+ux,jy+uy,z+k,c)
                for m in range(rng.integers(3,7)): dot(jx+ux,jy+uy,z+k+m,t if m>3 else c)
TAB=[(C('#5f8f6a'),C('#cfe8b0',.2)),(C('#b98a5a'),C('#f5dfb4',.2)),(C('#8a6fc0'),C('#dccbff',.25)),(C('#4f8fb0'),C('#c5eeff',.25)),(C('#c9708a'),C('#ffd6df',.2))]
def table(x,y,r):
    c,t=ch(TAB);h=int(rng.uniform(.45,.75)*r*2)+4;z0=base(x,y,2);ph=rng.uniform(0,6);e=rng.uniform(.8,1.15)
    def f(a,b,z):
        d=np.hypot(a*e,b/e);an=np.arctan2(b,a);rr=r*(1+.07*np.sin(5*an+ph)+.05*np.sin(11*an));st=d<np.maximum(1.6,(z-h/2+4)*r*.22);top_=(z>h/2)&(z<h/2+1)&(d<rr);tw=(z>=h/2+1)&(z<h/2+1.5+(np.sin(a*3+b*5)>.2))&(d<rr-1)&((a.astype(int)%3==0)&(b.astype(int)%3==0))
        o=np.where(st&(z<h/2+.1),c,0);o=np.where(top_,np.where(d>rr-1.6,t,c),o);return np.where(tw,t,o)
    stamp(x,y,z0,r*1.25,h+6,f,4)
BRAIN=[(C('#8fae3a'),C('#4f6b24')),(C('#d9a94a'),C('#8f6426')),(C('#5fb38c'),C('#2f6b58')),(C('#c9828f'),C('#7d3f55')),(C('#57c94f',.35),C('#26703a'))]
def brain(x,y,r):
    c,t=ch(BRAIN);z0=base(x,y,int(r*.6));p=rng.uniform(0,9,4)
    def f(a,b,z):
        m=(a/r)**2+(b/r)**2+(z/(r*.85))**2<1;w=np.sin(a*.9+2.2*np.sin(b*.45+p[0])+p[1])+np.sin(b*.9+2.2*np.sin(a*.42+z*.5+p[2])+p[3]);return np.where(m,np.where(np.abs(w)<.62,t,c),0)
    stamp(x,y,z0,r,int(r*1.8),f,int(r*.8))
POR=[C('#b7a05a'),C('#9a8f4a'),C('#7f9a6a'),C('#a98468'),C('#8f7fa8')]; WORM=[C('#ff4f4f',.5),C('#ffd23a',.5),C('#3fa9ff',.6),C('#ffffff',.4)]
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
            z=int(np.nonzero(V[a,b])[0].max())+1;w=ch(WORM);[dot(a,b,z+k,w) for k in range(3)]
PLA=[(C('#d9b84a'),C('#fff0a8',.2)),(C('#7fae5a'),C('#d8f5b0',.2)),(C('#b0658f'),C('#ffc9e6',.2)),(C('#5f86c9'),C('#cfe0ff',.2))]
def plates(x,y,r):
    c,t=ch(PLA);z0=base(x,y,2);n=int(rng.integers(3,6));o=[(rng.uniform(-.2,.2)*r,rng.uniform(-.25,.1)*r) for _ in range(n)]
    def f(a,b,z):
        q=np.where((np.hypot(a,b)<r*.28)&(z<n*r*.27),c,0)
        for i,(ox,oy) in enumerate(o):
            rr=r*(1-.13*i);d=np.hypot(a-ox,b-oy);an=np.arctan2(b,a);zc=1+i*r*.27+d*.33+.5*np.sin(6*an+i);m=(d<rr*(1+.06*np.sin(7*an)))&(z>zc-.5)&(z<zc+.5);q=np.where(m,np.where(d>rr-1.5,t,c),q)
        return q
    stamp(x,y,z0,r*1.25,int(2*(n*r*.3+r*.4))+4,f,4)
FAN=[(C('#e0304a'),C('#ff8f6a',.2)),(C('#ff8a1f'),C('#ffd08a',.2)),(C('#c23fa8'),C('#ff9df0',.25)),(C('#f2c832'),C('#fff2a0',.2)),(C('#7a3fc9'),C('#cfa8ff',.25))]
def fan(x,y,r):
    c,t=ch(FAN);z0=base(x,y)-1;turn=rng.random()<.25;k=rng.uniform(.8,1.2)
    def f(a,b,z):
        s,o=(b,a) if turn else(a,b);z=z-2;d=np.hypot(s,z);an=np.arctan2(s,z);rr=r*2*np.cos(np.clip(an*.85,-1.5,1.5))**.6*(1+.06*np.sin(an*13));nr=np.where(d<r*.6,7,np.where(d<r*1.2,14,24));rib=np.abs(((an*nr/3.14)%1)-.5)*3.14/nr*d<.42;arc=(d%4.2)<.8
        m=(o==0)&((d<rr)&(np.abs(an)<1.35)&(z>0)&(rib|arc)|(z<=1)&(np.abs(s)<1));return np.where(m,np.where(d>rr-2,t,c),0)
    stamp(x,y,z0,r*1.7,int(r*4.2)+6,f,2)
SPO=[(C('#f5c92f'),C('#a87a12')),(C('#a35fd6'),C('#5a2f86')),(C('#ff7a3d'),C('#a33d14')),(C('#e86fa8'),C('#8f3462')),(C('#4fb8d6'),C('#1f6478'))]
def tubes(x,y,r):
    r=min(r,6)
    c,t=ch(SPO)
    for _ in range(int(3+r)):
        a,b=int(x+rng.uniform(-1,1)*r*.7),int(y+rng.uniform(-1,1)*r*.7);q=rng.uniform(1.6,2.7);h=int(rng.uniform(.8,2.4)*r*2)+4
        stamp(a,b,base(min(NX-2,max(1,a)),min(NY-2,max(1,b))),q+.5,h,lambda u,v,z:np.where((np.hypot(u,v)<q+.35*np.sin(z*1.1))&~((np.hypot(u,v)<q-1)&(z>h/2-2)),np.where(z>h/2-.6,t,c),0),3)
def barrel(x,y,r):
    c,t=ch([(C('#b5563f'),C('#6f2d20')),(C('#a8577a'),C('#5f2a44'))]);r=min(r,8);h=int(r*3.4)
    stamp(x,y,base(x,y,2),r+1,h,lambda a,b,z:np.where((np.hypot(a,b)<r*(.62+.38*np.sin(np.clip(z/(h/2),0,1)*2.5))+.45*np.sign(np.sin(np.arctan2(b,a)*9)))&~((np.hypot(a,b)<r*.5)&(z>h/2-r*.8)),np.where(np.hypot(a,b)<r*.6,t,c),0),5)
ANE=[(C('#7fb56a'),C('#e07bff',.7)),(C('#c9a86a'),C('#ffef9a',.6)),(C('#4fb5a0'),C('#8affd8',.7)),(C('#b06fa0'),C('#ffb3e6',.7))]
def anemone(x,y,r,which=None,tall=1):
    c,t=which or ch(ANE);z0=base(x,y,2);
    def f(a,b,z):
        d=np.hypot(a,b);dm=(r*.45)*np.sqrt(np.clip(1-(d/r)**2,0,1));i,j=a.astype(int),b.astype(int);h=tall*(2.2+1.2*np.sin(i*2.1+j*1.3)+.7*np.sin(i*.8-j*2.7));ten=(i%2==0)&(b.astype(int)%2==0)&(d<r)&(z<dm+h);return np.where((z<dm)&(d<r),C('#a8506a'),np.where(ten,np.where(z>dm+h-1,t,c),0))
    stamp(x,y,z0,r,int(r+9*tall)+6,f,4)
SOFT=[(C('#ff6fa8',.12),C('#ffd0e4')),(C('#ff9a3d',.12),C('#ffe6c4')),(C('#d64fff',.15),C('#f3d4ff')),(C('#ff4f5f',.12),C('#ffd6d6')),(C('#ffe45a',.12),C('#fff7cf'))]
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
    m1,m2=ch([(C('#1f6fff',.6),C('#3fe0ff',.8)),(C('#8a3fff',.6),C('#5fd0ff',.7)),(C('#1fb58a',.6),C('#b6ff5a',.7))]);s=C('#e6dcc4');s2=C('#c4b494');r=max(4,min(r,8))
    def f(a,b,z):
        w=1.1*np.sin(a*1.35);h=r*.95*np.sqrt(np.clip(1-(a/r)**2,0,1));o=np.abs(b-w*(z/r));g=.7+z*.42;sh=(o<g+1.1)&(z<h+.4*w);inn=(o<g)&(z>h*.45);return np.where(sh,np.where(inn,np.where(z<h-.7,np.where((a.astype(int)+z.astype(int))%3==0,m2,m1),0),np.where(z.astype(int)%2==0,s,s2)),0)
    stamp(x,y,base(x,y),r+1,int(r*2.2)+3,f,3)
NUB=[C(c) for c in('#e2557a','#f2a03d','#8f5fd6','#3fa66f','#d6d04a','#3f8fd6','#d67fb8','#c95f3f','#58c0b0')]; NUBT=[C(c,.2) for c in('#ffd0dc','#ffe6b8','#e0ceff','#c4ffd6','#fffbc0','#c8e6ff')]
def nub(x,y,r):
    c=ch(NUB);t=ch(NUBT)
    for _ in range(int(2+r*1.6)):
        a,b=int(x+rng.uniform(-1,1)*r),int(y+rng.uniform(-1,1)*r)
        if 0<=a<NX and 0<=b<NY:
            h=int(rng.integers(2,5+int(r)));z=int(L[a,b]);[dot(a,b,z+k,t if k==h-1 else c) for k in range(h)]
def urchin(x,y,r=3):
    c=C('#26203a');t=C('#6a5cff',.5);z=int(L[x,y]);stamp(x,y,z,3,7,lambda a,b,q:np.where((a**2+b**2+(q-1.2)**2<5)|(a**2+b**2+(q-1.2)**2<14)&(q>1)&((a+2*b)%3==0),np.where((q>1)&(q<1.6)&(np.hypot(a,b)<1.6),t,c),0))
def star(x,y,r=4):
    c=ch([C('#2f6bff',.25),C('#ff6a2f',.15),C('#ff3f6a',.15),C('#ffc23a',.15)]);z=int(L[max(0,x-3):x+4,max(0,y-3):y+4].max());p=rng.uniform(0,6)
    stamp(x,y,z,5,2,lambda a,b,q:np.where((np.hypot(a,b)<1.4+3.4*np.clip(np.cos(5*np.arctan2(b,a)+p),0,1)**1.3)&(q<.5)|(np.hypot(a,b)<1.5)&(q<1),c,0),2)
# ---- the wreck on the sand
WX,WY,LEN=205,52,132
rust=[C('#7a4a34'),C('#8f5a3c'),C('#5f4038'),C('#6d6a58')];deckc=C('#8a6a4a')
def wreck():
    c,s=math.cos(.09),math.sin(.09);hx=LEN/2+3;xs=np.arange(int(WX-hx),int(WX+hx));ys=np.arange(WY-26,WY+27);gx,gy,gz=np.meshgrid(xs+.5,ys+.5,(np.arange(0,120)+.5)/2,indexing='ij');u=(gx-WX)*c+(gy-WY)*s;v=-(gx-WX)*s+(gy-WY)*c;z=gz-4;til=.22;v,z=v*math.cos(til)+z*math.sin(til),-v*math.sin(til)+z*math.cos(til)
    t=u/(LEN/2);hw=12.5*np.clip(1-np.abs(t)**3.4,0,1)**.7;hh=17+5*np.clip(t,0,1)**2*1.6+3*np.clip(-t,0,1)**2;prof=hw*np.clip((z+5)/12,0,1)**.45;ins=(np.abs(v)<prof)&(z>-5)&(z<hh);inn=(np.abs(v)<prof-1.7)&(z>-3.2)
    dck=ins&(np.abs(z-(hh-4))<.55)&~((np.abs(u-28)<9)&(np.abs(v)<6))&~((np.abs(u+40)<8)&(np.abs(v)<6));hull=ins&~inn
    hole=(np.hypot((u-20)/9,(z-7)/5)<1+.25*np.sin(u*1.7))&(v<0)|(np.hypot((u+34)/6,(z-9)/4)<1+.2*np.sin(u*2.1))&(v<0);port=(np.hypot(((u+66)%11)-5.5,z-11.5)<1.3);rib=ins&~(np.abs(v)<prof-3)&((u%8)<1.2)
    n=np.sin(u*.33+1.7*np.sin(z*.6))+np.sin(v*.5+z*.41+u*.12);col=np.where(n>.9,rust[1],np.where(n<-.9,rust[2],np.where(np.abs(n)<.12,rust[3],rust[0])));o=np.where(hull&~hole&~port|rib,col,0);o=np.where(hull&port,C('#1f2a30'),o);o=np.where(dck,deckc,o)
    cab=(np.abs(u+12)<11)&(np.abs(v)<7.5)&(z>hh-4)&(z<hh+11);ci=(np.abs(u+12)<9.6)&(np.abs(v)<6.1)&(z<hh+9.7);win=((u%5)>1.6)&(z>hh+3)&(z<hh+6.5);o=np.where(cab&~ci&~win,np.where(n>.6,rust[1],C('#b9b8a4')),o)
    fun=(np.hypot(u+16,v)<3.4)&(z>=hh+9)&(z<hh+20)&~((np.hypot(u+16,v)<1.9)&(z>hh+12));o=np.where(fun,np.where((z>hh+14)&(z<hh+17),C('#b5402f'),rust[2]),o)
    mast=(np.abs(u-42)<1.1)&(np.abs(v)<1.1)&(z>hh-5)&(z<hh+24)|(np.abs(z-hh-17)<.6)&(np.abs(v)<7)&(np.abs(u-42)<1.1);o=np.where(mast,rust[0],o)
    a=V[xs[0]:xs[-1]+1,ys[0]:ys[-1]+1,:120];m=(o>0)&(a==0);a[m]=o[m];used[xs[0]:xs[-1]+1,ys[0]:ys[-1]+1]|=(ins.any(2))
wreck()
# things growing on the wreck
G=V[:,:,:120]; keepL=L.copy()
zone=np.zeros((NX,NY),bool);zone[WX-60:WX+60,WY-15:WY+16]=True; tops=NZ-1-(V[:,:,::-1]>0).argmax(2); on=zone&(tops>L+16)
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
GR=[C('#4f9a3a'),C('#67b548'),C('#3f8445')];mead=~reef&~used&(Y>8)&(Y<74)&(X>392)&(X<586)&(n16*.6+n8*.4>.33);hit=rng.random((NX,NY));hh=(4+9*n8+3*hit*2).astype(int)
for x,y in zip(*np.nonzero(mead&(hit<.36))): V[x,y,L[x,y]:L[x,y]+hh[x,y]]=GR[(x*7+y*3)%3]
for _ in range(60):
    x,y=int(rng.uniform(85,140)),int(rng.uniform(88,112))
    if reef[x,y] or used[x,y]:continue
    z=int(L[x,y]);h=int(rng.integers(8,16));[dot(x,y,z+k,C('#f4f0dc') if (k//2)%2 else C('#d9892f')) for k in range(h)];dot(x,y-1,z+h-1,C('#d9892f'))
solid=int((V>0).sum()); hollow(V); assert not V[:,:,NZ-1].any()
V.transpose(2,1,0).tofile('reef.raw')
json.dump(dict(pal=PAL,dim=[NX,NY,NZ],hero=hero,plateau=int(L[200,340]),lv={f'{x},{y}':int(L[x,y]) for x in range(0,600,20) for y in range(0,480,20)}),open('reef.json','w'))
print('voxels',solid,'->',int((V>0).sum()),'colours',len(PAL)-1,'top',int(np.nonzero(V.any((0,1)))[0].max()))
rgb=np.array([[8,60,95]]+[[int(p['color'][i:i+2],16) for i in(1,3,5)] for p in PAL[1:]],float)
t=NZ-1-(V[:,:,::-1]>0).argmax(2);im=rgb[np.take_along_axis(V,t[:,:,None],2)[:,:,0]];g=np.gradient(t.astype(float),axis=0)-np.gradient(t.astype(float),axis=1);im*=np.clip(1-.02*g,.5,1.3)[...,None];Image.fromarray(im.clip(0,255).astype(np.uint8).transpose(1,0,2)[::-1]).resize((1200,960),0).save('top.png')
f=(V>0).argmax(1);im=rgb[np.take_along_axis(V,f[:,None,:],1)[:,0,:]]*(1-.0011*f)[...,None];im[~V.any(1)]=rgb[0];Image.fromarray(im.clip(0,255).astype(np.uint8).transpose(1,0,2)[::-1]).resize((1200,230),0).save('front.png')
