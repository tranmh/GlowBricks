# What stands farther away: ferne (ground 49 x 49 m with a hole for boden, and coarse trees, 5 cells a metre), fels (the grey rock with the timber house on top, 10), rad-0 to rad-5 (the big wheel in six positions, 2.5 degrees apart: it has 24 gondolas, so then it looks as before; 8), radstuetze (its legs),
# weide, tanne, kiefer, foehre (trees). Names in fern.json. The wheel is a small one that stands near, so that it looks as large as in the photo: the real one is far away and about 55 m high.
from figur import *
from track import *
BARK=C(423); BLACK=C(0); TIMBER=[C(308),C(423),C(308)]; WARM=C(18,.8,'#ffb95e'); PANE=C(272)
def crop(v): v.V=v.V[:,:,:np.where(v.V.any((0,1)))[0][-1]+1]; return v
# ================================================================ ferne
S5=5; N=245; X0,Y0=-25.,-20.5; v=Vol(S5,X0,X0+49,Y0,Y0+49,-.1,8); B=v.V; ix=np.arange(N)[:,None]+np.zeros((1,N),int); iy=ix.T; x=(ix+.5)/S5+X0; y=(iy+.5)/S5+Y0
GR=[C(330),C(28),C(330),C(378)]; path=(y+.12*x<-7.6)&(y>-13.5+.8*np.sin(x*.4)); B[:,:,0]=np.where(path,pick([C(503),C(71),C(503)],hsh(ix//2,iy//2,3)),pick(GR,hsh(ix//5,iy,2))); hole=(x>-13)&(x<10)&(y>-9.5)&(y<13.5); B[hole]=0
rg=np.random.default_rng(4); ok=~hole&~path&(np.hypot(x,y+2)>16)&(y>-7); ok&=(np.hypot(x+4.8,y-22)>7.6)&~((x<-6.5)&(y>0)&(y<14.5)); FG=[C(288),C(2),C(288),C(378)]; BR=[C(28),C(330),C(423)]; nt=0
for _ in range(2600):
    i,j=rg.integers(2,N-14,2); fir=rg.random()<.62; a=int(rg.integers(8,13)); e=np.s_[i:i+a,j:j+a]
    if not ok[e].all() or B[e][:,:,1:].any(): continue
    h=int(rg.integers(45,85) if fir else rg.integers(40,66)); d=np.hypot(ix[e]-i-(a-1)/2,iy[e]-j-(a-1)/2); B[i+a//2-1:i+a//2+1,j+a//2-1:j+a//2+1,1:h-3]=BARK; c=(FG if fir else BR)[int(rg.integers(3))]
    for z in range(6 if fir else 14,h):
        t=(z-6)/(h-6); m=d<((a/2)*(1-t)*(1.15-.42*((z%9)/9))+.7 if fir else (a/2)*np.sqrt(max(.05,1-(2*(z-14)/(h-14)-1)**2))+.8*(hsh(ix[e],iy[e],z//3)-.5)); w=B[e][:,:,z]; w[m&(w==0)]=c
    nt+=1
print('trees far away',nt); crop(v); save('ferne',v)
# ================================================================ fels: 12.8 x 13 m, hollow; the tracks run into it from the right and from the front
S1=10; v=Vol(S1,-20,-7.2,.6,13.4,0,9.9); B=v.V; X,Y,H=np.broadcast_arrays(v.X,v.Y,v.H); n1=noise(X*.55,Y*.55,H*.16,3); n2=noise(X*1.5,Y*1.5,H*.35,4); n3=noise(X*3.3,Y*3.3,H*.9,5); wall=.95*(n1-.5)+.55*(n2-.5)+.22*(n3-.5)
main=np.minimum(np.minimum(X+19.7,-7.9-X),np.minimum(Y-6.5,13.1-Y)); arm=np.minimum(np.minimum(X+19.7,-11.6-X),np.minimum(Y-1.0,8-Y)); tm=5.9-1.25*np.clip((X+10.6)/2.6,0,1.6)**1.4+.35*(n1-.5); ta=6.0+.7*(noise(X[:,:,0]*.5,Y[:,:,0]*.5,0,8)[:,:,None]-.5); lean=.16*H
rock=((main-lean+wall>0)&(H<tm))|((arm-lean*.8+wall*.8>0)&(H<ta)); rock[:,:,0:3]|=rock[:,:,3:6].any(2)[:,:,None]
bore=((np.abs(Y-4.4)<1.75)&(H>1.25)&(H<5.12-.5*np.clip(np.abs(Y-4.4)-1.2,0,9)**2)&(X>-19.3))|((np.abs(X+12.2)<.95)&(H>.75)&(H<3.4)&(Y<4)); rock&=~bore
inner=rock.copy()
for _ in range(5): inner=erode(inner,1,2)
pillar=((np.floor((X+20)*S1)%18<2)&(np.floor((Y-.6)*S1)%18<2)); shell=rock&(~inner|pillar)
st=noise(X*2.4,Y*2.4,H*.28,11); GREY=[C(7),C(71),C(7),C(503)]; col=pick(GREY,np.clip(.55*st+.45*noise(X*.8,Y*.8,H*.5,12)+.0,0,.999)); crack=np.abs(noise(X*1.1,Y*1.1,H*.22,14)-.5)<.022; col=np.where(crack,C(72),col); col=np.where(noise(X*1.7,Y*1.7,H*.12,15)>.80,C(378),col); B[shell]=col[shell]; B[bore&(H<1.35)&(Y>2.6)&(X<-11.8)]=C(72)
for a,b,c,d in((-12.1,-11.8,2.55,2.8),(-12.1,-11.8,6.0,6.25)): v.box(a,b,c,d,0,4.98,TIMBER[1])                                     # timber frame of the portal
v.box(-12.1,-11.8,2.45,6.35,4.98,5.30,TIMBER[0])
# the house: dark boards, a long row of windows, a brown roof of sheet metal with a smaller one on top
x0,x1,y0,y1,h0,h1=-19.4,-9.6,8.0,12.4,5.3,7.55; b=lambda *a,**k:v.box(*a,**k)
for a in np.arange(x0,x1+.01,(x1-x0)/6): 
    for c in(y0+.05,y1-.25): b(a-.1,a+.2,c,c+.2,.0,h0,C(72),empty=True)
b(x0,x1,y0,y1,h0,h0+.14,C(70)); wall_=((X>x0)&(X<x1)&(Y>y0)&(Y<y1)&~((X>x0+.2)&(X<x1-.2)&(Y>y0+.2)&(Y<y1-.2)))&(H>h0)&(H<h1); B[wall_]=np.where(np.floor((X+Y)*S1)%6<1,C(0),C(308))[wall_]
for i in range(7):
    a=x0+.5+i*1.32; m=(X>a)&(X<a+1.05)&(np.abs(Y-y0-.1)<.1)&(H>6.25)&(H<7.15); B[m]=np.where((np.floor((X-a)*S1)%4==3)|(np.abs(H-6.7)<.03),C(72),WARM if i in(1,2,5) else PANE)[m]
ym=(y0+y1)/2
def roof(xa,xb,half,he,rise,c1,c2,over=.5,floor=None):
    d=half-np.abs(Y-ym); t=he+rise*d; m=(d>0)&(X>xa)&(X<xb)&(H<t)&(H>t-.26); B[m]=np.where(np.floor(X*S1)%4<1,c1,c2)[m]
    for q in(xa+over,xb-over-.2): m=(X>q)&(X<q+.2)&(d>over)&(H>he-.2)&(H<t-.2); B[m&(B==0)]=C(308)
roof(x0-.4,x1+.75,(y1-y0)/2+.7,h1-.42,.42,C(423),C(6),.75)
for a in np.arange(x0+1.2,x1,1.6): m=(np.abs(X-a)<.1)&(np.abs(Y-ym)<.12)&(H>h0)&(H<h1+.6); B[m]=C(308)
xa,xb=-17.4,-13.6; m=(X>xa)&(X<xb)&(np.abs(Y-ym)<.9)&~((X>xa+.2)&(X<xb-.2)&(np.abs(Y-ym)<.7))&(H>8.0)&(H<9.05); B[m]=np.where((np.floor(H*25)%5<2),C(0),C(308))[m]; roof(xa-.35,xb+.35,1.35,8.95,.38,C(423),C(6),.35)
save('fels',crop(v))
# ================================================================ the big wheel, seen from its front (it turns about y): 24 gondolas, white spokes, a rim of yellow-green
S8=8; R=5.7; HUBH=7.0; RIM=[C(330),C(326)]; WHITE=C(15); GOND=C(2); GOND2=C(288); LEDS=C(27,1,'#c8ff3a'); WL=C(15,.9,'#fff2d0')
def wheel(q):
    v=Vol(S8,-6.375,6.375,-.875,.875,.65,13.4); X,Y,H=np.broadcast_arrays(v.X,v.Y,v.H); B=v.V; r=np.hypot(X,H-HUBH); t=(np.arctan2(H-HUBH,X)-np.radians(2.5*q))/(2*np.pi)*24; near=np.abs(t-np.round(t))*2*np.pi/24*r; half=t-.5; nh=np.abs(half-np.round(half))*2*np.pi/24*r; deep=np.abs(np.abs(Y)-.44)<.13
    B[(np.abs(Y)<.32)&(np.abs(r-R)<.07)&(near<.09)]=WHITE
    for o in(-1,1):
        P_=np.stack([o*r*0+np.sign(o)*0+t],0)[0]
    # spokes run crosswise from the hub to the rim, as the wires of a bicycle wheel
    f=np.clip((r-.5)/(R-.5),0,1)
    for o in(-1,1): s=t-o*1.0*(1-f); k=np.abs(s-np.round(s))*2*np.pi/24*r; B[deep&(k<.075)&(r<R)&(r>.4)&((o>0)==(Y>0))]=WHITE
    B[deep&(np.abs(r-R*.62)<.07)]=WHITE
    B[deep&(np.abs(r-R)<.14)]=RIM[0]; B[deep&(r>R+.02)&(r<R+.16)]=C(27)
    B[deep&(np.abs(r-R)<.10)&(nh<.07)]=LEDS
    B[(np.abs(Y)<.8)&(r<.45)]=WHITE; B[(np.abs(Y)>.6)&(r<.30)]=C(15,a=1)
    for k in range(24):
        a=np.radians(2.5*q+15*k); cx,ch=R*np.cos(a),HUBH+R*np.sin(a)-.16; dx,dh=np.abs(X-cx),H-ch; m=(dx<.36)&(np.abs(Y)<.42)&(dh>-.42)&(dh<.42); B[m]=GOND; m2=m&(dh>-.12)&(dh<.24); B[m2]=np.where((dx>.28)&(np.abs(Y)>.3),GOND2,PANE)[m2]; B[m&(dh>.34)]=GOND2; m3=m&(np.abs(dh+.22)<.05)&(np.abs(Y)>.35)&(dx<.2); B[m3]=WL
    v.o=(-6.375,-.875,.65); return v
for q in range(6): save('rad-%d'%q,wheel(q))
v=Vol(S8,-4.,4.,-1.5,1.5,0,7.6); X,Y,H=np.broadcast_arrays(v.X,v.Y,v.H); B=v.V
for s in(-1,1):
    for o in(-1,1): m=(np.abs(np.abs(X)-3.5*(1-H/7.2))<.16)&(np.abs(Y-s*(1.05+.22*(1-H/7.)))<.14)&(H<7.1); B[m]=WHITE
    for h in(2.4,4.6): m=(np.abs(X)<3.5*(1-h/7.2)+.1)&(np.abs(Y-s*(1.05+.22*(1-h/7.)))<.14)&(np.abs(H-h)<.09); B[m]=WHITE
    B[(np.hypot(X,H-HUBH)<.42)&(np.abs(Y-s*1.05)<.18)]=C(71)
    B[(np.abs(X)<3.9)&(np.abs(Y-s*1.27)<.2)&(H<.14)]=C(71)
v.o=(-4,-1.5,0); save('radstuetze',crop(v))
# ================================================================ trees. line: cells along a line, one axis a step, w cells wide, t layers thick
def line(B,p,q,w,t,c,empty=True):
    p,q=np.array(p,float),np.array(q,float); n=int(np.abs(q-p).max()*2)+2; cur=np.floor(p+.5).astype(int); tg=np.floor(p+(q-p)*np.linspace(0,1,n)[:,None]+.5).astype(int); L_=[cur.copy()]
    for g in tg:
        for a in(2,0,1):
            while cur[a]!=g[a]: cur[a]+=np.sign(g[a]-cur[a]); L_.append(cur.copy())
    o=(w-1)//2
    for i,j,k in L_:
        b=B[max(0,i-o):max(0,i-o+w),max(0,j-o):max(0,j-o+w),max(0,k):max(0,k+t)]
        if empty: b[b==0]=c
        else: b[:]=c
class Raw: pass
def raw(name,B,S,o): w=Raw(); w.V=B[:,:,:np.where(B.any((0,1)))[0][-1]+1]; w.S=S; w.o=o; save(name,w)
def willow():                                      # bare, long yellow twigs that hang down
    S=24; n=100; c=50; NZ=252; B=np.zeros((n,n,NZ),np.uint8); r_=np.random.default_rng(6); TW=[C(330),C(28),C(27),C(330),C(424),C(28)]; WOOD=C(28); tw=0
    P=[(c,c,0),(c+2,c-1,50),(c-1,c+2,105)]; line(B,P[0],P[1],7,5,BARK); line(B,P[1],P[2],6,5,BARK)
    for q in range(15):
        a=q*2.39996; l=r_.uniform(16,42); z0=70+q*3; A=(c-1*(q>5),c+1,z0); M=(c+np.cos(a)*l*.5,c+np.sin(a)*l*.5,z0+r_.uniform(55,85)); E=(c+np.cos(a)*l,c+np.sin(a)*l,z0+r_.uniform(60,95)); line(B,A,M,3,5,WOOD); line(B,M,E,2,4,WOOD)
        for k in range(8):
            u=r_.uniform(.05,1); g=M if k%3 else A; h=E if k%3 else M; p=np.array(g)+(np.array(h)-np.array(g))*u; b=a+r_.uniform(-1.3,1.3); s=r_.uniform(4,15); e=p+np.array([np.cos(b)*s,np.sin(b)*s,r_.uniform(2,16)]); e[:2]=np.clip(e[:2],2,n-3); e[2]=min(e[2],NZ-6); line(B,p,e,1,3,WOOD); k_=TW[int(r_.integers(6))]; f=r_.uniform(60,150); d=np.array([np.cos(b)*r_.uniform(0,5),np.sin(b)*r_.uniform(0,5),-f]); e2=e+d; e2[:2]=np.clip(e2[:2],1,n-2); e2[2]=max(22,e2[2]); line(B,e,e2,1,3,k_); tw+=1
    raw('weide',B,S,(-c/S,-c/S,0)); print('twigs',tw)
willow()
def fir(name,S,H_,Rr,seed,G1,G2):
    r_=np.random.default_rng(seed); n=2*int(Rr*S)+6; c=n//2; NZ=int(H_*S*2.5); B=np.zeros((n,n,NZ+2),np.uint8); a,b=np.ogrid[:n,:n]; d=np.hypot(a-c+.5,b-c+.5); step=int(.17*S*2.5)
    for z in range(NZ-int(.25*S)): B[:,:,z][d<max(1.2,.07*S*(1-z/NZ)+.6)]=BARK
    for z in range(int(.3*S*2.5),NZ-int(.2*S)): B[:,:,z][(d<(Rr*S*.45)*(1-z/NZ)*(1-.35*((z%step)/step)))&(B[:,:,z]==0)]=G2
    h=.2
    while h<H_-.2:
        l=(Rr*(1-h/H_)**.85+.08)*S; k=int(5+l*.45); a0=r_.uniform(0,6.3)
        for q in range(k):
            t=a0+q*6.283/k+r_.normal(0,.12); ll=l*r_.uniform(.75,1.02); z=h*S*2.5+r_.uniform(-3,3); P=(c,c,z); Q=(c+np.cos(t)*ll,c+np.sin(t)*ll,z+r_.uniform(-.1,.35)*ll*1.4); g=G1[int(r_.integers(len(G1)))]; line(B,P,Q,2,3,g)
            for u in np.arange(.4,1.,.2):
                m=[P[w]+(Q[w]-P[w])*u for w in range(3)]; s_=ll*(1.02-u)*.6+1.5
                for w in(-.85,.85): line(B,m,(m[0]+np.cos(t+w)*s_,m[1]+np.sin(t+w)*s_,m[2]+1.5),1,3,g)
        h+=.165
    line(B,(c,c,NZ-int(.35*S)),(c,c,NZ-2),2,3,G1[0]); raw(name,B,S,(-c/S,-c/S,0))
fir('tanne',24,1.7,.62,4,[C(2),C(288),C(378)],C(288)); fir('kiefer',20,2.3,.85,9,[C(378),C(330),C(2)],C(330))
def pine():                                        # the tall dark pine behind the dragon
    S=14; n=66; c=33; NZ=235; B=np.zeros((n,n,NZ),np.uint8); r_=np.random.default_rng(5); X,Y=np.meshgrid(np.arange(n),np.arange(n),indexing='ij'); GRN=[C(288),C(288),C(2),C(288)]; line(B,(c,c,0),(c+1,c,120),6,5,BARK); line(B,(c+1,c,120),(c,c,NZ-30),4,5,BARK)
    for q in range(34):
        az=q*2.4; t=q/33; z0=62+t*150; l=(25*(1-t)**.7+3)*r_.uniform(.75,1.05); Q=(c+np.cos(az)*l,c+np.sin(az)*l,z0+r_.uniform(4,16)); line(B,(c,c,z0-6),Q,2,5,BARK); rr=r_.uniform(6.8,9.)*(1-.4*t); rz=r_.uniform(9,13); d=np.hypot(X-Q[0],Y-Q[1])
        for z in range(max(0,int(Q[2]-rz*.5)),min(NZ,int(Q[2]+rz))): k=(z-Q[2])/rz; w=rr*np.sqrt(max(0,1-max(k,-k*2)**2)); m=(d<w+2.6*(noise(X*.45,Y*.45,z*.16,q)-.5))&(B[:,:,z]==0); B[:,:,z][m]=pick(GRN,hsh(X//2,Y//2,z//4+q))[m]
    raw('foehre',B,S,(-c/S,-c/S,0))
pine(); names('fern.json')
