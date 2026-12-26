# What stands around the mill, invented where the photo does not show it; the volumes are named in land.json.
#   boden: ground, paths, trees and a few houses, 4 cells of the scene each (0.48 m); umland: farther away, 8 each. platz: the square in front with visitors, firs and lamps, full size
#   zug-1: two trains on the spiral lift, zug-2: two trains on the way down; each is bent to the curve of its track, and they are opposite of each other, so that the middle of the build is the middle of the sphere
from plan import *
rng=np.random.default_rng(2018); R=lambda a:a[int(rng.integers(len(a)))]; names=['fluegel-%d'%k for k in range(1,10)]+['hecke']
def put(n,V,S,o,scale=1,grid=None,**m): names.append(n); save(n,V,S,o,scale,grid,**m)
PAVE=[C(503),C(503),C(503),C(151)]; EDGE=C(151); PATH=[C(503),C(503),C(151)]; ROAD=C(71); SOIL=C(71); GR=[C(330),C(10),C(330),C(10),C(2)]; LEAF=[(C(2),C(288)),(C(288),C(2)),(C(2),C(2))]; BARK=C(70); FIR=[C(288),C(288),C(2)]; B=C(18,1,BULB); WHITE=C(15); SNOWY=C(151)
WALLS=[C(15),C(19),C(503),C(78)]; ROOFS=[C(72),C(72),C(379),C(128)]; WIN=C(272); WARM=C(18,.7,'#ffcf8a'); BLACK=C(0); GREY=C(72)
# ================================================================ boden: 256 x 256 cells. Layers 0 to 2 are the ground; under the houses it is one plain layer more
N=240; S=U/4; O=N/2/S; OY=O+4; V=np.zeros((N,N,60),np.uint8); gx=((np.arange(N)+.5)/S-O)[:,None]*np.ones((1,N)); gy=((np.arange(N)+.5)/S-OY)[None,:]*np.ones((N,1)); ix=np.arange(N)[:,None]+np.zeros((1,N),int); iy=ix.T; rr=np.hypot(gx,gy)
top=pick(GR,hsh(ix//6,iy,2))
sq=(gy<-22)&(gy>-54)&(gx>-31)&(gx<22); ring=(rr>18)&(rr<22.5); way=(np.abs(gx-26+3*np.sin(gy/14))<3.2)|(np.abs(gx+34-3*np.sin(gy/17))<3.2)|(np.abs(gy-29-2*np.sin(gx/15))<3)|(np.abs(gy+50+2*np.sin(gx/19))<4)|((np.abs(gx-1)<2.5)&(gy>20))
top[way]=pick(PATH,hsh(ix//2,iy//2,3))[way]; top[ring]=pick(PATH,hsh(ix//2,iy//2,3))[ring]; top[sq]=pick(PAVE,hsh(ix//2,iy//2,4))[sq]; top[sq&((ix%12==0)|(iy%12==0))]=EDGE
V[:,:,0:2]=SOIL; V[:,:,2]=top; built=(rr<18)|((gx>-29.5)&(gx<17.5)&(gy>-38.5)&(gy<-15)); free=~(sq|ring|way|built|((gy<-50)&(gx>-31)&(gx<22)))     # in front of the square nothing stands: the camera is there
def tree(x,y,kind):
    i,j=int((x+O)*S),int((y+OY)*S); q={'f':4,'t':5}[kind]
    if not(8<i<N-9 and 8<j<N-9) or not free[i-2:i+4,j-2:j+4].all() or V[i-q-1:i+q+3,j-q-1:j+q+3,3:].any(): return 0
    a,b=np.ogrid[-q-1:q+3,-q-1:q+3]; d=np.hypot(a-.5,b-.5)
    if kind=='f':                                  # a fir
        h=int(rng.integers(26,42)); V[i:i+2,j:j+2,3:7]=BARK
        for z in range(h): k=z//2*2; w=max(1.,(q+.7)*(1-k/h)*(1.12 if k%6<4 else .85)); B_=V[i-q-1:i+q+3,j-q-1:j+q+3,6+z]; B_[d<w]=FIR[k//2%5==0]
    else:
        h=int(rng.integers(8,14)); V[i:i+2,j:j+2,3:3+h+14]=BARK; c=R(LEAF)
        n=int(q*5.2)
        for z in range(n): t=(z-n*.45)/(n*.56); w=q*np.sqrt(max(0,1-t*t)); B_=V[i-q-1:i+q+3,j-q-1:j+q+3,3+h+z]; B_[(d<max(w,1.5))&(B_==0)]=c[int(hsh(i,j,z//4)*2)]
    return 1
def house(x,y,w,d,h,rf,wa):
    i,j=int((x+O)*S),int((y+OY)*S)
    if not(3<i<N-w-3 and 3<j<N-d-3) or not free[i-1:i+w+1,j-1:j+d+1].all() or V[i-1:i+w+1,j-1:j+d+1,3:].any(): return 0
    B_=V[i:i+w,j:j+d,:]; X,Y=np.ogrid[0:w,0:d]; e=np.broadcast_to((X==0)|(X==w-1)|(Y==0)|(Y==d-1),(w,d))
    for z in range(h):
        k=np.where((Y==0)|(Y==d-1),X,Y); c=np.where((k%4>=1)&(k%4<3)&(k>0)&(z%8>=3)&(z%8<6),np.where(hsh(i+X//4,j+Y//4,z//8)<.4,WARM,WIN),wa); B_[:,:,3+z][e]=np.broadcast_to(c,(w,d))[e]
    m=min(w,d); t=np.minimum(np.minimum(X,w-1-X),np.minimum(Y,d-1-Y))
    for k in range((m+1)//2):
        for u in(0,1): a=np.broadcast_to((t>=k-(k>0))&(t<k+2),(w,d)); B_[:,:,3+h+2*k+u][a]=rf
    return 1
nh=nt=0
for x,y in((-58,-46),(-56,-32),(-57,-16),(-55,0),(-52,18),(36,-44),(36,-29),(37,-13),(36,4),(35,20),(-24,38),(-8,38),(12,38),(28,40)): nh+=house(x,y,int(rng.integers(20,28)),int(rng.integers(18,24)),int(R([24,24,32])),R(ROOFS),R(WALLS))
for a in np.linspace(0,2*np.pi,30)[:-1]: nt+=tree(24.5*np.cos(a),24.5*np.sin(a),'f' if rng.random()<.6 else 't')
for _ in range(1500): nt+=tree(rng.uniform(-O,O),rng.uniform(-OY,2*O-OY),R('ffft'))
for x,y in[(-29,q) for q in np.arange(-51,-39,6)]+[(20,q) for q in np.arange(-51,-23,7)]+[(q,24.5) for q in range(-20,24,9)]:
    i,j=int((x+O)*S),int((y+OY)*S)
    if not V[i-1:i+3,j-1:j+3,3:].any(): V[i,j,3:22]=BLACK; V[i,j,22:26]=B
print('trees',nt,'houses',nh); put('boden',V,S,(-O,-OY,-G/2.5/U),4,120)
# ================================================================ umland
N=240; S=U/8; O8=N/2/S; V=np.zeros((N,N,24),np.uint8); ix=np.arange(N)[:,None]+np.zeros((1,N),int); iy=ix.T; inn=(np.abs(ix-119.5)<60)&(np.abs(iy-119.5)<60)
V[:,:,0]=pick(GR,hsh(ix//5,iy,2)); V[:,:,0][((ix+iy//30)%41<1)|((iy+ix//40)%37<1)]=PATH[0]; V[inn]=0; ok=~inn; nb=0
for _ in range(7000):
    i,j=rng.integers(3,N-10,2); w,d=(int(q) for q in rng.integers(4,8,2)); e=np.s_[i-1:i+w+1,j-1:j+d+1]
    if not ok[e].all() or V[e][:,:,1:].any() or (V[e][:,:,0]==PATH[0]).any(): continue
    if hsh(i//19,j//19,4)<.7 or rng.random()<.4:
        c=R(LEAF)[0]; h=int(rng.integers(3,7)); V[i:i+4,j:j+4,1:h]=c; V[i+1:i+3,j+1:j+3,h:h+int(rng.integers(1,4))]=c; continue
    h=int(rng.integers(3,7)); V[i:i+w,j:j+d,1:1+h]=R(WALLS); rf=R(ROOFS); V[i:i+w,j:j+d,1+h]=rf; V[i+1:i+w-1,j+1:j+d-1,2+h]=rf; nb+=1
print('houses far away',nb); put('umland',V,S,(-O8,-O8-4,-G/2.5/U+.19),8,120)
# ================================================================ platz: visitors in winter coats, 1.7 m
X0,Y0=-28.,-52.6; NX,NY=370,120; V=np.zeros((NX,NY,150),np.uint8); COAT=[C(c) for c in(1,4,272,0,2,14,25,15,3,320,10022,28)]; PANT=[C(c) for c in(0,272,8,423,1)]; SKIN=[C(78),C(371),C(422),C(92)]; HAIR=[C(308),C(70),C(19),C(0)]; HAT=[C(c) for c in(4,1,15,14,3,0)]; BAG=C(25)
def man(i,j,turn=0,child=False,up=False):          # 6 cells wide, 3 deep
    k=.68 if child else 1; L=lambda z:int(round(z*k)); w,d=(6,3) if not turn%2 else(3,6); s=np.s_[i-1:i+w+1,j-1:j+d+1]
    if not(2<i<NX-9 and 2<j<NY-9) or V[s].any(): return 0
    def bx(a,b,c,e,z0,z1,col):
        x=(i+a,i+b,j+c,j+e) if not turn%2 else(i+c,i+e,j+a,j+b); V[x[0]:x[1],x[2]:x[3],L(z0):L(z1)]=col
    p,c,h,t=R(PANT),R(COAT),R(SKIN),R(HAIR+HAT); f=0 if turn<2 else 2
    bx(1,5,0,3,0,1,BLACK); bx(1,3,0,3,1,14,p); bx(3,5,0,3,1,14,p); bx(1,5,0,3,14,15,c); bx(1,5,0,3,15,27,c); bx(0,1,1,2,16,26,c); bx(5,6,1,2,16,26,c); bx(0,6,1,2,26,28,c); bx(1,5,0,3,27,28,R(HAT)); bx(2,4,0,3,28,34,h); bx(2,4,0,3,34,37,t); return 1
n=0
for x,y,q,ch in((-9.4,-41.5,2,0),(-8.3,-41.6,2,1),(-7.3,-41.4,2,0),(-4,-42.5,1,0),(-13,-43,3,0),(-12.1,-43.2,3,1),(1.5,-41,2,0),(2.6,-41.2,2,0),(-18,-41,2,0)): n+=man(int((x-X0)*U),int((y-Y0)*U),q,bool(ch))
def fir(x,y,h,q,c,lights,st=5):
    i,j=int((x-X0)*U),int((y-Y0)*U); V[i-3:i+5,j-3:j+5,0:9]=C(320); V[i:i+2,j:j+2,9:14]=BARK; a,b=np.ogrid[-q-2:q+4,-q-2:q+4]; d=np.hypot(a-.5,b-.5); an=np.arctan2(b-.5,a-.5)
    for z in range(h):
        k=z//2*2; w=max(1.2,(q+.5)*(1-k/h)*(1.15-.35*((k%10)/10))); B_=V[i-q-2:i+q+4,j-q-2:j+q+4,12+z]; m=d<w; B_[m]=c; e=m&(d>w-1.1)
        if lights and z%st<2: B_[e&((np.floor(an*w/1.0)+z//st*3)%6==0)]=B
    V[i:i+2,j:j+2,12+h:15+h]=B
fir(4.2,-40.0,84,8,C(288),True); fir(-1.2,-40.0,74,8,SNOWY,True); fir(-19.2,-39.8,70,7,C(2),True); fir(14.0,-41,96,10,C(288),True)
for x,y in((-23,-49),(12.6,-49.5)):
    i,j=int((x-X0)*U),int((y-Y0)*U); V[i-2:i+3,j-2:j+3,0:4]=BLACK; V[i-1:i+2,j-1:j+2,4:8]=BLACK; V[i,j,8:80]=BLACK; V[i-1:i+2,j-1:j+2,80:82]=BLACK; V[i-1:i+2,j-1:j+2,82:92]=C(18,1,'#ffe0a8'); V[i-2:i+3,j-2:j+3,92:94]=BLACK; V[i,j,94:97]=BLACK
while n<66:
    x,y=rng.uniform(-27,15),rng.uniform(-52,-38.8)
    if -13<x<5 and y<-43.5: continue                                                      # nobody stands in front of the camera
    n+=man(int((x-X0)*U),int((y-Y0)*U),int(rng.integers(4)),rng.random()<.3)
print('visitors',n); put('platz',V,U,(X0,Y0,0),1,124)
# ================================================================ the trains, in cells of the sphere (5.6 a metre, 14 layers); red, 7 cars with 2 seats each
S=5.6; HS=14; RED,RED2,GOLD,SEAT=C(4,.12,'#ff2a1a'),C(320),C(14,.35,'#ffc23a'),C(0); WHEEL=C(8,a=1); LIGHT=C(15,1,'#fff2cf'); FACE=SKIN[0]
def trains(rad,P,name):
    n=2*int(np.ceil((rad+1.1)*S)); p=abs(P)/2*HS; Z=int(p+abs(P)*HS*.45+44); V=np.zeros((n,n,Z),np.uint8); g=(np.arange(n)+.5-n/2)/S; X,Y=g[:,None]*np.ones((1,n)),g[None,:]*np.ones((n,1)); r=np.hypot(X,Y); a=np.arctan2(Y,X); L=1.52; seats=0; sg=np.sign(P)
    low=min(0,-sg*0); order=[]
    for t in(0,1):
        for c in range(7):
            s0=(c-3)*L; phi=s0/rad; z0=(phi+3*L/rad if P>0 else 3*L/rad-phi)/(2*np.pi)*abs(P)*HS+t*p; order.append((t,c,phi+t*np.pi,z0))
    for t,c,phi,z0 in order:
        u=((a-phi+np.pi)%(2*np.pi)-np.pi)*rad; v=r-rad; z=int(round(z0)); av=np.abs(v); body=(np.abs(u)<.70)&(av<.66); front=c==6                      # the trains run with growing angle
        def lay(m,z_0,z_1,col): 
            for q in range(z_0,z_1): V[:,:,z+q][m]=col
        lay(body&(av>.3)&(np.abs(u)<.5),0,2,WHEEL); lay((np.abs(u)<.95)&(av<.2),2,4,RED2) if not front else None; lay(body,2,4,RED2); lay(body,4,6,RED); lay(body&((av>.45)|(np.abs(u)>.52)),6,11,RED); lay(body&((av>.45)|(np.abs(u)>.52)),11,12,GOLD); lay(body&(u<-.45),12,20,RED)
        lay(body&(u>-.45)&(u<.05)&(av<.45),6,8,SEAT)
        for o in(-.3,.3): m=(np.abs(u+.2)<.18)&(np.abs(v-o)<.17); lay(m,8,14,R(COAT)); lay(m,14,18,R(SKIN)); lay(m,18,20,R(HAIR)); seats+=1
        if front: nose=(u>.5)&(u<1.15)&(av<.66-.45*(u-.5)); lay(nose,2,6,RED2); lay(nose,6,12,RED); lay(nose&(u>.9),12,13,GOLD); lay((u>1.0)&(u<1.2)&(av<.42)&nose,8,11,LIGHT)
    print(name,'seats',seats); z=[q for q in range(Z) if V[:,:,q].any()]; b=np.argwhere(V.any(2)); assert (b.min(0)+b.max(0)==n-1).all(),(b.min(0),b.max(0),n)
    put(name,V[:,:,:z[-1]+1],S,(-n/2/S,-n/2/S,0),1.5,rad=rad,first=0)
trains(R1,P1,'zug-1'); trains(R2,P2,'zug-2')
json.dump(names,open('land.json','w'))
