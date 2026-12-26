# Everything that moves. Heads look to the front (-y). Each model has its own voxels; most are drawn at half size.
from lib import *
import json,os
os.makedirs('m',exist_ok=True); OUT={}
class M:
    def __init__(s,name,w,d,h): # cells, 2.5 layers each; x is counted from the middle. A hair above the middle of a layer, so that 'below a whole cell' is the same everywhere
        s.name=name;s.V=np.zeros((w,d,U(h*2)),np.uint8);s.x,s.y,s.z=np.meshgrid(np.arange(w)+.5-w/2,np.arange(d)+.5,(np.arange(U(h*2))+.5)*.4+1e-4,indexing='ij');s.a=np.abs(s.x)
    def put(s,m,c,over=True):
        m=m&(True if over else s.V==0); s.V[m]=c[m] if isinstance(c,np.ndarray) else c; return s
    def ell(s,x,y,z,rx,ry,rz,c,both=False,over=True):
        X=s.a if both else s.x; return s.put(((X-x)/rx)**2+((s.y-y)/ry)**2+((s.z-z)/rz)**2<1,c,over)
    def save(s,hol=True):
        V=s.V
        if hol:
            W=np.pad(V,((0,0),(0,0),(4,0)));hollow(W);V=W[:,:,4:]
        I=np.nonzero(V);lo=[int(i.min()) for i in I];hi=[int(i.max())+1 for i in I];V=V[lo[0]:hi[0],lo[1]:hi[1],lo[2]:hi[2]]
        V.transpose(2,1,0).tofile(f'm/{s.name}.raw');OUT[s.name]=dict(dim=list(V.shape));print(s.name,V.shape,int((V>0).sum()))
BLK=C(0);WHT=C(15)
def ip(v,p,q): return np.interp(v,p,q)
def eyes(m,x,y,z,r=1.6,ring=WHT): m.ell(x,y,z,1.3,r,r,ring,True); m.ell(x+.6,y-.2,z,1.3,r*.6,r*.6,BLK,True)
def fish(name,L,W,Hh,prof,col,tail,fork,dors,anal,pect,zc,h,eye=1.8,tw=.3):
    """prof: half height along the body, as pairs; col(m,t,q): colours of body cells, q from -1 below to 1 above"""
    m=M(name,W+8,L+2,h);t=m.y/L;hh=ip(t,*prof)*Hh;ww=W/2*np.sqrt(np.clip(ip(t,*prof),0,1));q=(m.z-zc)/np.maximum(hh,.1)
    B=((m.x/np.maximum(ww,.6))**2+q**2<1)&(t<.8);cc=col(m,t,q)
    thin=m.a<1; e=ip(t,[.74,.8,1],[.12,.25,tail])*Hh; T=thin&(t>.74)&(np.abs(m.z-zc)<e)&~((t>1-fork*(1-np.abs(m.z-zc)/(tail*Hh))))
    m.put(T,cc)
    for(a,b,k,up) in [(*d,1) for d in dors]+[(*d,-1) for d in anal]:
        s=np.clip((t-a)/(b-a),0,1); m.put(thin&(t>a)&(t<b)&((m.z-zc)*up>0)&((m.z-zc)*up<hh+k*np.sin(s**.6*3.1)**.7*(1+.12*np.sin(m.y*2))),cc,False)
    m.put(B,cc)
    if pect: a,l,c=pect; m.put((np.abs(t-a-(m.a-W/2)*.02)<l)&(m.a>W/2*.7)&(m.a<W/2+3.6)&(np.abs(m.z-zc+Hh*.15+(m.a-W/2)*.5)<.6),c)
    ey=.13*L; m_x=float(np.interp(.13,*prof))**.5*W/2; eyes(m,m_x*.86,ey,zc+Hh*.18,eye); return m
P1=([0,.04,.14,.32,.55,.8],[.12,.42,.78,1,.8,.24]); PT=([0,.05,.15,.36,.6,.8],[.1,.4,.85,1,.82,.18])
# clownfish, blue tang, butterflyfish, parrotfish, wrasse
OR,WH,BK=C(462,.12,'#ff7a1a'),C(15,.1,'#ffffff'),C(0)
def clown(m,t,q):
    k=np.full(t.shape,OR,np.uint8);
    for a,w in((.24,.05),(.49,.055),(.74,.035)):
        b=np.abs(t-a-.03*np.cos(q*2)*(a==.49)*-1);k=np.where(b<w+.022,BK,k);k=np.where(b<w,WH,k)
    return np.where(t>.965,BK,k)
fish('clown',34,9,9,P1,clown,.75,.03,[(.3,.72,3.4)],[(.52,.74,3)],(.36,.07,OR),13,27).save()
BL,YE,NV=C(1,.18,'#2463ff'),C(14,.15,'#ffd91f'),C(272)
def tang(m,t,q): k=np.where((np.abs(q-.45+.9*(t-.3))<.26)&(t>.2)|(((t-.5)/.2)**2+((q-.25)/.45)**2<1)&~(((t-.5)/.1)**2+((q-.2)/.2)**2<1),NV,BL);return np.where((t>.8)&(np.abs(m.z-13)<(t-.76)*28),YE,k).astype(np.uint8)
fish('tang',36,8,10,PT,tang,.85,.06,[(.2,.76,2.6)],[(.45,.76,2.4)],(.33,.06,YE),13,27).save()
def butter(m,t,q): k=np.where((np.abs(t-.14)<.035),BK,np.where(((m.y*1.0+m.z)%5<1.1)&(t<.62),C(180),np.where(q*.5+t>.72,YE,C(15,.1,'#fff6c8'))));return np.where((np.hypot((m.y-23),(m.z-19.5))<2.4),BK,np.where(t>.93,YE,k)).astype(np.uint8)
fish('butterfly',32,6,12,([0,.08,.1,.3,.55,.8],[.08,.14,.4,.95,1,.16]),butter,.5,0,[(.2,.78,3)],[(.4,.78,3)],(.36,.05,YE),16,33,1.5).save()
TQ,PK,GN=C(11,.1,'#1fc7b6'),C(351,.12,'#ff6fae'),C(321,.1,'#3f9fe8')
def parrot(m,t,q): k=np.where(((m.y.astype(int)//2+m.z.astype(int)//2)%3==0),GN,TQ);k=np.where((np.abs(q-.75)<.13)|(np.abs(q+.7)<.13)|(np.abs(t-.2)<.02),PK,k);return np.where(t<.045,C(15),np.where((t>.96),YE,k)).astype(np.uint8)
fish('parrot',44,11,9.5,([0,.05,.14,.35,.6,.8],[.35,.62,.85,1,.85,.36]),parrot,.9,.05,[(.24,.76,2.2)],[(.5,.76,2)],(.33,.06,PK),13,27).save()
# grouper and reef shark
def grou(m,t,q): h=np.sin(m.y.astype(int)//2*12.9+m.z.astype(int)//1*7.3+m.a.astype(int)//2*3.1);return np.where(h>.72,C(213,.1,'#3f6fb0'),np.where(q<-.55,C(19),C(422))).astype(np.uint8)
fish('grouper',52,17,12,([0,.05,.16,.36,.6,.8],[.35,.6,.86,1,.75,.33]),grou,.62,0,[(.3,.76,3.2)],[(.56,.76,2.6)],(.34,.07,C(70)),16,31,2).save()
def shark(name,L,W,Hh,top,belly,tip,spots,h,zc):
    m=M(name,int(L*.62)//2*2,L+2,h);t=m.y/L;p=ip(t,[0,.05,.16,.34,.6,.84,1],[.25,.55,.85,1,.68,.2,.08]);hh=p*Hh;ww=p**.8*W/2;q=(m.z-zc)/np.maximum(hh,.4)
    def shade(c):return c
    n=lambda s:np.sin(m.y*.9+np.sin(m.x*.7)*2)*np.sin(m.x*.95+m.z*.8)
    cc=np.where(q<-.35,belly,top).astype(np.uint8)
    if spots: cc=np.where((q>-.25)&((m.y.astype(int)%5<2)&((m.x.astype(int)+500+((m.y.astype(int)//5)%2)*2)%5<2)|(m.y.astype(int)%10==4))&(t>.05)&((m.z/.4).astype(int)%9<5),spots,cc)
    def fin(y0,y1,y2,len_,k): # lying fins, swept back
        s=np.clip((m.a-W*.3)/len_,0,1);a=y0+(y2-y0)*s;b=y1+(y2+L*.03-y1)*s;m.put((m.a>W*.25)&(m.a<W*.3+len_)&(m.y>a)&(m.y<b)&(np.abs(m.z-(zc-Hh*.35-s*len_*.28))<.75),np.where(s>.86,tip,top))
    def up(y0,y1,y2,l,sg=1,z0=None):
        z0=zc if z0 is None else z0;s=np.clip((m.z-z0)*sg/l,0,1);m.put((m.a<1.05)&((m.z-z0)*sg>0)&((m.z-z0)*sg<l)&(m.y>y0+(y2-y0)*s)&(m.y<y1+(y2+L*.025-y1)*s),np.where(s>.8,tip,top))
    up(.36*L,.5*L,.5*L,Hh+L*.105);up(.7*L,.76*L,.77*L,Hh*.5+L*.04);up(.68*L,.74*L,.76*L,Hh*.5+L*.03,-1);up(.86*L,.95*L,.985*L,L*.17);up(.87*L,.94*L,.965*L,L*.1,-1)
    fin(.25*L,.36*L,.43*L,L*.19,1);fin(.58*L,.64*L,.67*L,L*.07,1)
    m.put(((m.x/np.maximum(ww,.6))**2+q**2<1)&(t<.96),cc)
    for k in range(4): m.put((np.abs(m.y-(.19+.018*k)*L)<.5)&(np.abs(q)<.45)&(((m.x/np.maximum(ww,.6))**2+q**2<1))&(m.a>ww*.6),BLK)
    if spots: m.put((t<.02+.01)&(np.abs(m.z-zc)<1)&(m.a<ww*.8)&(m.V>0),BLK)
    r=1.5 if L>90 else 1.2; eyes(m,float(np.interp(.075,[0,.05,.16],[.25,.55,.85]))**.8*W/2*.9,.075*L,zc+.5,r); return m
shark('whaleshark',118,24,10.5,C(72),C(15),C(379),C(15,.15,'#e9f6ff'),40,16).save()
shark('shark',74,12,6,C(7),C(15),C(0),0,26,11).save()
# manta: broad wings that hang down a little
m=M('manta',92,64,16);s=np.clip(m.a/45,0,1);a=12+20*s**1.5;b=40-3*s**.7;zc=9+3.2*np.sin(s*3.1)-3*s*s;th=np.where(m.a<10,3.6-1.6*(m.a/10)**2,2-1.15*s);k=np.clip((m.y-a)/(b-a),0,1);W_=(m.y>a)&(m.y<b)&(m.a<45);th=np.maximum(.55,th*np.sin(np.clip(k*.92+.05,0,1)*3.14)**.6)
bd=W_&(np.abs(m.z-zc)<th);m.put(bd,np.where(m.z<zc-th*.25,C(15,.05,'#f1f5f7'),np.where((np.abs(m.a-13)<4.5)&(np.abs(m.y-20-m.a*.25)<2.6),C(151),C(0))))
m.put((m.a<1.1)&(m.y>38)&(m.y<63)&(np.abs(m.z-zc)<.6),C(0));m.put((m.a<1.1)&(m.y>34)&(m.y<39)&(m.z>zc)&(m.z<zc+3.4),C(0));m.put((np.abs(m.a-7.5)<1.6)&(m.y>4)&(m.y<15)&(np.abs(m.z-9.5+(15-m.y)*.12)<1.4),C(0));m.put((m.a<6)&(np.abs(m.y-12.6)<.9)&(np.abs(m.z-8.6)<1),C(72))
eyes(m,9.2,15,9.5,1.1);m.save()
# green turtle
m=M('turtle',62,58,20);sh=((m.x/15)**2+((m.y-30)/18)**2);dz=8.5*np.sqrt(np.clip(1-sh,0,1));sc=np.minimum(np.abs(((m.y-30+(np.floor(m.a/7.5)%2)*4)%9)-4.5),np.abs((m.a%7.5)-3.75))
sx=((m.a+3.75)%7.5);sy=((m.y+(np.floor((m.a+3.75)/7.5)%2)*4.5)%9);line=(sx<1)|(sy<1);m.put((sh<1)&(m.z>7)&(m.z<7+dz),np.where(sh>.86,C(18),np.where(line,C(19,.08,'#e2cf8a'),np.where((np.floor(sx)+np.floor(sy))%4==0,C(288),C(330)))));m.put((sh<.92)&(m.z>4.6)&(m.z<=7),C(18))
sk=np.where((m.x.astype(int)+500+m.y.astype(int))%3==0,C(19),C(330))
u=np.clip((m.a-11)/19,0,1);m.put((m.a>10)&(m.a<30)&(m.y>14+17*u**1.4)&(m.y<23+13*u**.9)&(np.abs(m.z-7.5-3*np.sin(u*3))<1),sk);u=np.clip((m.a-7)/9,0,1);m.put((m.a>6)&(m.a<16)&(m.y>43+4*u)&(m.y<48+6*u)&(np.abs(m.z-6.5)<.8),sk)
m.put((m.a<3)&(m.y>8)&(m.y<15)&(np.abs(m.z-8)<2.4),sk);m.ell(0,7,9.2,4.4,6.4,4,sk);m.put((m.y<1.8)&(m.a<2)&(m.z<9)&(m.V>0),C(18));eyes(m,3.6,4.8,10,1.3);m.save()
# dugong
m=M('dugong',44,92,30);t=m.y/90;p=ip(t,[0,.05,.14,.24,.45,.7,.9],[.35,.55,.6,.72,1,.6,.14]);zc=13+np.where(t<.16,(t-.16)*22,0);q=(m.z-zc)/(p*11.5+.1);bd=(m.x/(p*12+.1))**2+q**2<1;m.put(bd&(t<.92),np.where(q<-.5,C(15),np.where(np.sin(m.y*.8+m.x*.6)*np.sin(m.z*1.1)>.8,C(71),C(503))))
f=np.clip((m.y-76)/13,0,1);m.put((m.y>76)&(m.y<89-(m.a<3)*3)&(m.a<3+15*f)&(m.a>0)&(np.abs(m.z-13)<.9),C(71));u=np.clip((m.a-7)/9,0,1);m.put((m.a>7)&(m.a<17)&(m.y>21+9*u)&(m.y<29+6*u)&(np.abs(m.z-9.5+u*5)<1),C(71))
m.put(bd&(m.y<2.2),C(503));m.put(bd&(m.y<2.6)&(np.abs(m.a-2.2)<.8)&(np.abs(m.z-zc-2)<.8),BLK);eyes(m,6.6,9,14.6,1.2,C(8));m.save()
# blue-spotted ray
m=M('ray',40,66,8);r=(m.x/18)**2+((m.y-19)/18)**2;zc=2.6;m.put((r<1)&(np.abs(m.z-zc)<.55+2.2*np.sqrt(np.clip(1-r,0,1))),np.where(m.z<1.6,C(15),np.where(((m.x.astype(int)+500)%6<2)&((m.y.astype(int)+((m.x.astype(int)+500)//6%2)*3)%6<2),C(321,.6,'#2f8fff'),C(509))));m.put((m.a<1.1)&(m.y>34)&(m.y<64)&(np.abs(m.z-zc)<.8),np.where((m.y%6)<3,C(321,.4,'#2f8fff'),C(509)));m.ell(4,10,5,1.6,1.8,1.6,C(14),True);m.ell(4.4,9.3,5.4,1.1,1.1,1.1,BLK,True);m.save()
# octopus on a rock
m=M('octopus',46,46,26);OC=[C(123,.08,'#e2583f'),C(4)];cx,cy=m.x,m.y-23
for k in range(8):
    an=k*math.pi/4+.39;
    for s in np.linspace(0,1,60): r=5+16*s;a=an+.7*math.sin(s*4.5+k);x,y,z=r*math.cos(a),r*math.sin(a),max(1.2,6-9*s+ (6*max(0,s-.7)/.3 if k%3==0 else 0));q=2.6-1.7*s;m.put((cx-x)**2+(cy-y)**2+(m.z-z)**2<q*q,OC[int(s*14)%2 if s>.3 else 0])
m.ell(0,25,13,8,9,9.5,OC[0]);m.put((m.V==OC[0])&(m.z>9)&(np.sin(m.x*1.1)*np.sin(m.y*1.2)*np.sin(m.z*1.1)>.5),OC[1]);m.ell(0,21,7,7,7,4.5,OC[0]);m.ell(5,16.4,10,2.6,2.4,2.4,C(18,.2,'#ffe28a'),True);m.ell(5,14.8,10,1.7,1.5,.8,BLK,True);m.save()
# seahorse, moray, jellyfish
m=M('seahorse',12,26,38);SE=[C(191,.12,'#ffb92e'),C(25)];pts=[(13,29,3.4),(14.5,25,3.2),(13,21,4.6),(11.5,17,5),(12.5,13,4.2),(15,9.5,3),(16.5,6.5,2.3),(15.5,3.6,1.8),(12.8,2.4,1.5),(11,4,1.2),(12,5.6,1)]
for(a,b)in zip(pts,pts[1:]):
    for s in np.linspace(0,1,8): y,z,r=[p+(q-p)*s for p,q in zip(a,b)];m.put((m.x/(.75*r+.4))**2+((m.y-y)/r)**2+((m.z-z)/r)**2<1,np.where((m.z/.4).astype(int)%6==0,SE[1],SE[0]))
m.ell(0,11.5,30.5,3.2,4.4,3.6,SE[0]);m.put((m.a<1.6)&(m.y>1.5)&(m.y<9)&(np.abs(m.z-29.6)<1.5),SE[0]);m.put((m.a<1)&(m.z>33)&(m.z<37)&(np.abs(m.y-13)<3)&((m.y.astype(int)%2==0)|(m.z<34.4)),SE[1]);m.put((m.a<1)&(np.abs(m.z-18)<4)&(m.y>15)&(m.y<21.5-abs(0)),C(226,.2,'#ffe9a0'),False);eyes(m,2.7,10.2,31.4,1.3);m.save()
m=M('moray',26,60,20)
for s in np.linspace(0,1,150): y=5+50*s;x=6*math.sin(s*8)*min(1,s*3);z=13-9*min(1,s*2.2);r=3.4*(1-.55*s);m.put(((m.x-x)/r)**2+((m.y-y)/2.4)**2+((m.z-z)/(r*1.25))**2<1,np.where(np.sin(m.y*1.4+m.z*.9)*np.sin(m.x*1.5+m.y*.5)>.35,C(308),C(14,.08,'#e8d23a')))
m.put((m.y<6)&(np.abs(m.z-12.3)<.6)&(m.V>0),C(320));eyes(m,2.7,5.4,15,1.1);m.save()
JE=[(C(29,.75,'#ff9de6'),C(77,.6,'#ffd6f7')),(C(322,.75,'#7fd4ff'),C(323,.6,'#d2f3ff')),(C(30,.75,'#b48bff'),C(31,.6,'#e6d8ff'))]
for i,(c,l) in enumerate(JE):
    m=M(f'jelly{i+1}',28,28,42);d=np.hypot(m.x,m.y-14);b=(d/12)**2+((m.z-29)/10)**2<1;m.put(b&(m.z>28)&~((d/9.4)**2+((m.z-28)/7.4)**2<1),np.where((np.arctan2(m.y-14,m.x)*8/np.pi+20)%2<.5,l,c));m.put((np.abs(d-11)<1.3)&(np.abs(m.z-28)<.8),l)
    for k in range(12): an=k*math.pi/6;x=9.6*math.cos(an);y=14+9.6*math.sin(an);n=9+(k*7)%15;m.put((np.abs(m.x-x-1.4*np.sin(m.z*.5+k))<.75)&(np.abs(m.y-y)<.75)&(m.z<28.5)&(m.z>28-n),l)
    for k in range(4): an=k*math.pi/2+.6;m.put((np.hypot(m.x-3.4*math.cos(an)-1*np.sin(m.z*.6+k),m.y-14-3.4*math.sin(an))<1.7+.5*np.sin(m.z*1.3))&(m.z<36)&(m.z>8+k*2),c)
    m.save(False)
# divers, swimming
for name,suit,fc in(('diver1',C(0),C(14,.1,'#ffd21f')),('diver2',C(272),C(353,.1,'#ff4f7a'))):
    m=M(name,20,62,20);SK=C(78);st=np.where(np.abs(m.a-3.6)<.7,fc,suit)
    m.ell(0,18,10,5,11,3.8,st);m.ell(0,27,9.6,4.6,5,3.4,suit)
    for sx,dz in((1,1.4),(-1,-1.4)):
        X=m.x*sx;z=9.6+dz*np.clip((m.y-28)/16,0,1);m.put((np.abs(X-2.7)<1.8)&(m.y>27)&(m.y<46)&(np.abs(m.z-z)<1.8),suit);m.put((np.abs(X-2.8)<1+2*np.clip((m.y-45)/12,0,1))&(m.y>45)&(m.y<59)&(np.abs(m.z-z-dz*.3)<.75),fc)
        r=np.clip((14-m.y)/12,0,1) if sx>0 else np.clip((m.y-10)/12,0,1)
    m.put((np.abs(m.x-5.2)<1.5)&(m.y>1)&(m.y<15)&(np.abs(m.z-8.6)<1.4),suit);m.put((np.abs(m.x+5.6)<1.5)&(m.y>11)&(m.y<25)&(np.abs(m.z-8)<1.4),suit);m.ell(5.2,1.2,8.6,1.6,1.8,1.5,SK);m.ell(-5.6,26,8,1.6,1.8,1.5,SK);m.put((np.abs(m.x-5.2)<1.2)&(m.y<1)&(np.abs(m.z-8.6)<1.2),C(18,1,'#fff6c0'))
    m.ell(0,5.6,11.4,3.5,4,3.7,C(6) if name=='diver1' else C(509));m.put((m.y<4.6)&(m.a<3)&(np.abs(m.z-11.2)<2.6)&(m.V>0),SK);m.put((m.y>1)&(m.y<4)&(m.a<3)&(np.abs(m.z-12)<1.6),C(322,.25,'#7fe0ff'));m.put((m.y>.6)&(m.y<3)&(m.a<1.1)&(np.abs(m.z-9.6)<.8),BLK)
    m.put((np.hypot(m.x,m.z-15.4)<2.6)&(m.y>11)&(m.y<28),np.where(np.abs(m.y-14)<1,BLK,fc));m.save()
# bubbles, coral spawn, shoals of small fish
def cloud(name,w,d,h,n,fn,seed):
    m=M(name,w,d,h);r=np.random.default_rng(seed);pos=[]
    for _ in range(n*30):
        p=r.uniform(-1,1,3)
        if (p**2).sum()>1:continue
        q=(int((p[0]*.46+.5)*w),int((p[1]*.4+.45)*d),int((p[2]*.44+.48)*h*2))
        if any(abs(q[0]-o[0])<3 and abs(q[1]-o[1])<9 and abs(q[2]-o[2])<6 for o in pos):continue
        pos.append(q);fn(m.V,*q,r)
        if len(pos)>=n:break
    m.save(False)
def small(body,belly,tail,l=6):
    def f(V,x,y,z,r): # five layers high, z in half cells
        X,Y,Z=V.shape
        if x+1>=X or y+l>=Y or z+4>=Z*.8:return
        z=U(z)
        V[x:x+2,y:y+l-2,z+1:z+4]=body;V[x:x+2,y+1:y+l-3,z]=belly;V[x:x+2,y+1:y+l-3,z+4]=body;V[x:x+2,y,z+3]=BLK;V[x:x+2,y+l-2,z+1:z+4]=tail;V[x:x+2,y+l-1,z:z+5]=tail
    return f
cloud('schwarmgelb',70,90,34,95,small(YE,C(226),YE),1);cloud('schwarmorange',60,70,34,95,small(C(123,.12,'#ff6a3a'),C(125),C(295)),2);cloud('schwarmblau',90,120,40,120,small(C(321,.15,'#38b6ff'),C(323),C(14,.15,'#ffd91f'),7),3);cloud('schwarmsilber',110,120,46,170,small(C(151,.06,'#c9d6de'),C(15,.1,'#ffffff'),C(71),7),4)
def bub(V,x,y,z,r): z=U(z);V[x:x+1+int(r.integers(2)),y:y+1,z:z+1+2*int(r.integers(2))]=C(323,.35,'#dff8ff')
cloud('blasen',12,14,44,26,bub,5)
SP=[C(295,.7,'#ff8fc0'),C(100,.7,'#ffb3a0'),C(351,.7,'#ff6fae')]
def sp(V,x,y,z,r): V[x,y,U(z)]=SP[int(r.integers(3))]
cloud('laich',120,110,60,520,sp,6)
# ---- from above: the heart reef, a sand island, a sailing boat and a seaplane
NX,NY=440,340;X,Y=np.meshgrid(np.arange(NX)+.5,np.arange(NY)+.5,indexing='ij');n=lambda s,k:vnoise(X,Y,s,k);a4,a10,a26,a60=n(4,11),n(10,12),n(26,13),n(60,14)
def inside(P):
    m=np.zeros((NX,NY),bool)
    for(x0,y0),(x1,y1)in zip(P,P[1:]+P[:1]):
        if y0==y1:continue
        m^=((Y<y0)!=(Y<y1))&(X<(x1-x0)*(Y-y0)/(y1-y0)+x0)
    return m
def grow(m,k):
    for i in range(k):
        p=np.pad(m,1);m=m|p[2:,1:-1]|p[:-2,1:-1]|p[1:-1,2:]|p[1:-1,:-2]
        if i%2: m=m|p[2:,2:]|p[:-2,:-2]|p[2:,:-2]|p[:-2,2:]
    return m
def dist(m,k):
    d=np.full((NX,NY),99.);o=m
    d[m]=0
    for i in range(1,k):g=grow(m,1) if i%2 else grow(m,2)&grow(m,1);n_=g&~m;d[n_]=i;m=g
    return d
heart=[(150+3.5*16*math.sin(t)**3,128+3.4*(13*math.cos(t)-5*math.cos(2*t)-2*math.cos(3*t)-math.cos(4*t))) for t in np.linspace(0,6.283,90)[:-1]]
hm=inside(heart)
big=(a60*.6+a26*.4+.42*np.clip((Y-215)/110,-1,1)+.02*(X/60)>.62)&~grow(hm,26);reef=hm|big;out=dist(reef,16);inn=dist(~reef,24)
isl=((X-318)/54)**2+((Y-92)/27)**2+.35*(a26-.5);ISL=isl<1;sho=(isl<2.3)
DEEP=C(1);DARK=[C(23),C(272)];SHA=[C(321),C(322)];LAG=[C(322),C(232)];RF=[C(28),C(424),C(330),C(371)];FO=C(15,.08,'#f4fdff')
# the sea: 1, passing in blades to 23 and a few of 272 where it is deep, and to 321 towards the reef (213, the tone between, is violet in daylight)
u=blades((NX,NY),21);p=np.clip((.52-a26*.7-a10*.3)*4,0,1);K=np.where((u<.1)&(p>.95),DARK[1],np.where(u<p,DARK[0],DEEP));K=np.where(out<16,np.where(u<np.clip(.85-(out-6)*.085,0,1),SHA[0],DEEP),K);K=np.where(out<7+4*a10,SHA[0],K);K=np.where(sho,np.where(isl<1.7,LAG[1],np.where(isl<2,SHA[1],SHA[0])),K)
K=np.where(reef,np.where(inn<8+5*a10,pick(a4*.6+a10*.4,RF),np.where(a10*.5+a4*.5>.62,RF[1],np.where(inn>16,LAG[1],LAG[0]))),K);w=blades((NX,NY),22,2);K=np.where((K==RF[1])&(w<.72)|(K==RF[3])&(w<.4),RF[0],K);K=np.where((out>0)&(out<2.2)&(a10>.4),FO,K)
K=np.where((np.abs(np.sin(X*.09+Y*.21+6*a26))>.992)&(out>14)&~sho,SHA[0],K)
SX=C(15);SX2=C(19)
V=np.zeros((NX,NY,90),np.uint8);V[:,:,:3]=DEEP;V[:,:,3]=K # water: four layers
Lh=np.where(ISL,4+np.round(6.25*np.sqrt(np.clip(1-isl,0,1))),4).astype(int)
for z in range(3,11): V[:,:,z][ISL&(z<Lh)]=SX2 if z<5 else SX
gr=isl<.52;V[:,:,:][gr,Lh[gr]-1]=np.where(a4>.5,C(10),C(2))[gr]
r=np.random.default_rng(9);CL=(10,2,10);trees=0 # codes of the palm leaves, in turn from tree to tree
def leaf(x,y,z,c):
    if V[x,y,z]==0:V[x,y,z]=c
for _ in range(900):
    x,y=int(r.uniform(265,372)),int(r.uniform(62,122))
    if isl[x,y]>.62 or V[x-3:x+4,y-3:y+4,15].any():continue
    z=int(Lh[x,y]);h=U(r.integers(13,22));V[x,y,z:z+h]=C(86)
    c=C(CL[trees%3]);trees+=1
    for k in range(8):
        an=k*math.pi/4;pu,pv=x,y
        for s in range(0,7): # every step of a leaf lies half on the one before, slanting leaves are two cells wide: else they fall off
            u,v=x+round(s*math.cos(an)),y+round(s*math.sin(an));q=z+h+(1 if s in(1,2,3) else 0 if s<5 else -1)
            for a,b in((u,v),(pu,v),(u,pv)):leaf(a,b,q,c)
            if s in(1,3,4,5):leaf(u,v,q-1,c)
            pu,pv=u,v
for x0,y0 in((300,78),(330,74),(345,98)): # huts
    z=int(Lh[x0:x0+9,y0:y0+8].min());V[x0-1:x0+10,y0-1:y0+9,z:z+40]=0;V[x0:x0+9,y0:y0+8,z:z+10]=C(15);V[x0+1:x0+8,y0+1:y0+7,z:z+10]=0;V[x0+3:x0+6,y0,z:z+7]=C(321);
    for k in range(8): V[x0-1+k*4//5:x0+10-k*4//5,y0-1:y0+9,z+10+k]=C(25)
for y in range(26,68): V[312:317,y,6:8]=C(84); 
for y in range(26,68,7): V[312,y,4:6]=V[316,y,4:6]=C(86)
OUTV=V;W=V[:,:,:int(np.nonzero(V.any((0,1)))[0].max())+1];W.transpose(2,1,0).tofile('m/herzriff.raw');OUT['herzriff']=dict(dim=list(W.shape),tiles=110);print('herzriff',W.shape,int((W>0).sum()))
m=M('segelboot',22,64,64);t=np.clip((m.y-2)/58,0,1);w=9*np.sin(np.clip(t*.8+.02,0,1)*3.1)**.6;m.put((m.a<w*np.clip(.45+m.z/9,0,1))&(m.z<7),np.where(m.z<2,C(4),np.where((m.z>4.5)&(m.z<5.6),C(1),WHT)));m.put((m.a<w-1.6)&(m.z>=6)&(m.z<7),C(509));m.put((m.a<4.5)&(m.y>24)&(m.y<42)&(m.z>=6)&(m.z<10.5),np.where((np.abs(m.z-8.7)<.8)&(m.y%5>1.5),C(272),WHT));m.put((m.a<1.05)&(np.abs(m.y-24)<1.05)&(m.z>6)&(m.z<62),C(151));s=np.clip((m.z-14)/45,0,1);m.put((m.a<1.05)&(m.z>14)&(m.z<60)&(m.y>25)&(m.y<25+30*(1-s)**.8),np.where((m.z*2).astype(int)%18<2,C(191),C(15,.06,'#fffdf4')));m.put((m.a<1.05)&(m.z>10)&(m.z<54)&(m.y<23)&(m.y>23-20*(1-(m.z-10)/44)),C(123,.05,'#ff7a4a'));m.save()
m=M('wasserflugzeug',72,54,24);R_=C(14);W2=C(15);t=m.y/52;p=ip(t,[0,.08,.25,.5,1],[.5,.85,1,.85,.22]);zc=12+np.clip(t-.5,0,1)*3;m.put(((m.x/(4.6*p))**2+((m.z-zc)/(4.8*p))**2<1),np.where(np.abs(m.z-zc+1)<.8,C(4),W2));m.put((np.abs(m.z-17.2)<.8)&(m.a<35)&(m.y>13)&(m.y<24),np.where(m.a>31,C(4),R_));m.put((m.a<11)&(np.abs(m.z-15)<.7)&(m.y>45)&(m.y<52),R_);m.put((m.a<1.05)&(m.z>13)&(m.z<22)&(m.y>43+(m.z-13)*.5)&(m.y<53),R_);m.put((np.abs(m.z-14)<1.1)&(m.a>2.4)&(m.V>0)&(m.y>10)&(m.y<34)&(m.y%5>1.4),C(272))
m.ell(8,18,2.5,2.2,17,2.4,W2,True);m.put((np.abs(m.a-8)<1.05)&((np.abs(m.y-14)<1)|(np.abs(m.y-24)<1))&(m.z>3)&(m.z<17.4),C(71));m.put((np.abs(m.z-9)<.6)&(m.a<9)&(np.abs(m.y-20)<1),C(71));m.put((m.y<1)&(m.a<1.05+6)&(np.abs(m.z-12)<1)&((m.z-12)*m.x>-9),BLK);m.save()
json.dump(dict(pal=PAL,models=OUT),open('m/models.json','w'));print('colours',len(PAL)-1)
