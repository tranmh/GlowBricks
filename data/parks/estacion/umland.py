# What stands around the station; the volumes are named in umland.json. Nothing here is counted.
#   boden: 32 x 32 m of ground with the track, 12 cells a metre; ferne: farther away (3); haus: the white house (12); fels: the rock (8); pinie (10), palme (20), tanne-gross, tanne-klein (24), eimer: the yellow bin (72); leute-*: visitors (24)
from figur import *
class Raw: pass
def raw(name,B,S,o,scale=None,grid=None): w=Raw(); w.V=B; w.S=S; w.o=o; save(name,w,scale=scale,grid=grid)
LED=C(18,1,'#ffcf7a'); BARK=C(423); TILE=[C(q) for q in(128,92,128,335,371)]; WIN=C(272); WARM=C(18,.75,'#ffcf8a'); IRON=C(0)
# ================================================================ boden
S=12; N=384; OX,OY=-13.5,-14.; B=np.zeros((N,N,60),np.uint8); ix=np.arange(N)[:,None]+np.zeros((1,N),int); iy=ix.T; x=(ix+.5)/S+OX; y=(iy+.5)/S+OY
STONES=[C(72),C(71),C(72),C(503),C(71),C(379),C(8)]; B[:,:,0:3]=C(71); row=iy//2; B[:,:,3]=pick(STONES,hsh((ix+row%2)//2,row,3))
GR=[C(330),C(10),C(330),C(2)]; grass=(x<-6.4+.8*np.sin(y*.5))|(y>13.0+.5*np.sin(x*.6))&(x<30)|(y>10.9)&(x>-1.2)|(x>11.)&(y>.5); B[:,:,3][grass]=pick(GR,hsh(ix//6,iy,2))[grass]
edge=grass&~(np.roll(grass,2,0)&np.roll(grass,-2,0)&np.roll(grass,2,1)&np.roll(grass,-2,1)); B[:,:,3][edge]=C(503)
a=np.abs(y-TRACK); bal=a<.92; cross=(x>-5.6)&(x<-1.0); B[:,:,3][bal&~cross]=pick([C(503),C(71),C(151),C(503)],hsh(ix//2,iy//2,5))[bal&~cross]
tie=(a<.6)&(ix%7<3)&~cross; B[:,:,4][tie]=C(308); r=(np.abs(iy+.5-(TRACK-OY)*S)>3)&(np.abs(iy+.5-(TRACK-OY)*S)<4); B[:,:,4][r]=C(72); B[:,:,5][r]=C(71)
B[:,:,4][cross&(a<.9)&~r&((np.abs(iy+.5-(TRACK-OY)*S)<3)|(np.abs(iy+.5-(TRACK-OY)*S)>4))]=C(70)
free=~bal
def bush(px,py,rad,h,cols,seed):
    i,j=int((px-OX)*S),int((py-OY)*S); q=int(rad*S)+2; e=np.s_[max(0,i-q):i+q,max(0,j-q):j+q]; d=np.hypot(x[e]-px,y[e]-py)
    if not free[e].all(): return
    for z in range(4,4+int(h*30)):
        t=(z-4)/(h*30); rr=rad*np.sqrt(max(.03,1-(1.7*t-.6)**2)) if t>.35 else rad*.97; m=(d<rr+.18*(noise(x[e]*3,y[e]*3,z/8,seed)-.5))&(B[e][:,:,z]==0); B[e][:,:,z][m]=pick(cols,hsh(ix[e]//2,iy[e]//2,z//3+seed))[m]
    free[e]=False
rg=np.random.default_rng(12); LEAFS=([C(2),C(288),C(2)],[C(330),C(28),C(330)],[C(288),C(2),C(330)],[C(10),C(2),C(330)])
for px,py in[(-8.6,-11),(-8.2,-6.5),(-9.0,-2.5),(-8.4,1.4),(-9.2,5.2),(-11.5,-8.),(-11.6,-3.6),(-11.9,1.),(-12,6.),(-8.6,15.2),(-5.4,16.2),(2.6,15.6),(5.6,14.6),(8.6,16.),(11.5,16.4)]: bush(px,py,rg.uniform(.7,1.15),rg.uniform(.9,1.7),LEAFS[int(rg.integers(4))],int(rg.integers(99)))
def lamp(px,py):
    i,j=int((px-OX)*S),int((py-OY)*S); B[i-1:i+2,j-1:j+2,4:8]=C(288); B[i,j,8:50]=C(288); B[i-1:i+2,j-1:j+2,48:50]=C(288); B[i-1:i+2,j-1:j+2,50:56]=C(18,1,'#ffd28a'); B[i-1:i+2,j-1:j+2,56:58]=C(288); B[i,j,58:60]=C(288)
for q in((-7.6,-5.),(-6.2,3.3),(-8.4,12.6),(1.5,-12.6),(8.4,13.6)): lamp(*q)
raw('boden',B,S,(OX,OY,-8/60),2,128)
# ================================================================ ferne
S=3; N=256; o=N/2/S; FX,FY=2.5,2.; B=np.zeros((N,N,40),np.uint8); ix=np.arange(N)[:,None]+np.zeros((1,N),int); iy=ix.T; x=(ix+.5)/S-o+FX; y=(iy+.5)/S-o+FY; hole=(x>OX)&(x<OX+32)&(y>OY)&(y<OY+32); B[:,:,0]=pick(GR,hsh(ix//5,iy,2)); road=(np.abs(y+17.5-2*np.sin(x/9))<2.6)|(np.abs(x+3.5-2*np.sin((y-9)/11))<2.4)&(y>10)|(np.abs(x-25-2*np.sin(y/8))<1.7)&(y<5)|(np.abs(x+19-2*np.sin(y/8))<1.7); B[:,:,0][road]=pick([C(503),C(71),C(503)],hsh(ix//2,iy//2,3))[road]
tr=np.abs(y-TRACK)<1.; B[:,:,0][tr]=C(503); B[:,:,0][np.abs(np.abs(y-TRACK)-.33)<.2]=C(72); B[hole]=0; ok=~hole&~road&~tr&~((np.abs(x-19.5)<9.5)&(np.abs(y-3.2)<6.5))&~((np.abs(x+18)<5)&(np.abs(y-9)<8)); ok&=~((x<4)&(y<-14)&(x>-30)); WA=[C(15),C(19),C(503),C(15),C(191)]; RO=[C(128),C(92),C(128),C(335)]; nb=0
rg=np.random.default_rng(7)
for _ in range(9000):
    i,j=rg.integers(3,N-20,2); a,b=(int(q) for q in rg.integers(10,19,2)); tree=rg.random()<.75
    if tree: a=b=int(rg.integers(5,10))
    e=np.s_[i-1:i+a+1,j-1:j+b+1]
    if not ok[e].all() or B[e][:,:,1:].any() or i//128!=(i+a-1)//128 or j//128!=(j+b-1)//128 or not tree and nb>42: continue
    if tree:
        h=int(rg.integers(14,30)); c=LEAFS[int(rg.integers(4))][0]
        if 13<(i+.5)/S-o+FX<26 and 11<(j+.5)/S-o+FY<25: ok[e]=False; continue                                         # room for the camera of the train that leaves
        d=np.hypot(ix[e]-i-(a-1)/2,iy[e]-j-(b-1)/2); B[i+a//2,j+b//2,1:h]=C(70)
        for z in range(3,h+3): t=(z-3)/h; m=d<(a/2+.3)*np.sqrt(max(.08,1-(2*t-1)**2)); w=B[e][:,:,z]; w[m]=c
        continue
    h=int(rg.integers(20,30)); c=R(WA); rf=R(RO); X,Y=np.ogrid[0:a,0:b]; ed=np.broadcast_to((X==0)|(X==a-1)|(Y==0)|(Y==b-1),(a,b)); t=np.minimum(np.minimum(X,a-1-X),np.minimum(Y,b-1-Y))
    for z in range(h): k=np.where((Y==0)|(Y==b-1),X,Y); q=np.broadcast_to(np.where((k%4==1)&(k<np.where((Y==0)|(Y==b-1),a,b)-2)&(z%10>3)&(z%10<8),np.where(hsh(i+X,j+Y,z//10)<.35,WARM,WIN),c),(a,b)); B[i:i+a,j:j+b,1+z][ed]=q[ed]
    for k in range((min(a,b)+1)//2):
        if 1+h+k<40: m=np.broadcast_to((t>=k-(k>0))&(t<k+2),(a,b)); B[i:i+a,j:j+b,1+h+k][m]=rf
    nb+=1
print('houses far away',nb); raw('ferne',B,S,(-o+FX,-o+FY,-8/60),8,128)
# ================================================================ the white house with the yellow cornice; its left side looks to the square
S=12; W,D,Hh=68,112,250; B=np.zeros((W,D,Hh),np.uint8); i,j=np.ogrid[0:W,0:D]; A=lambda h:int(h*30+.5); X0=8
ins=(i>=X0)&(i<W-6)&(j>=6)&(j<D-6); core=(i>=X0+2)&(i<W-8)&(j>=8)&(j<D-8); wall=np.broadcast_to(ins&~core,(W,D)); WH=C(15); 
for z in range(A(6.6)): B[:,:,z][wall]=WH
B[:,:,0:A(.5)][wall]=C(503)
def win(s,h0,h1,lit):
    e=np.s_[X0:X0+1,s-6:s+6]; B[e][...,A(h0):A(h1)]=C(70); B[X0,s-5:s+5,A(h0)+3:A(h1)-3]=WARM if lit else WIN; B[X0,s-1:s+1,A(h0)+3:A(h1)-3]=C(70); B[X0-3:X0,s-8:s+8,A(h1)+1:A(h1)+4]=C(70); B[X0-2:X0,s-8:s+8,A(h1)+4:A(h1)+6]=C(128)
for q,s in enumerate((22,48,74,98)): win(s,3.6,5.2,q%2); win(s,1.0,2.6,(q+1)%2)
for s in(20,44,68,92): B[W-7:W-6,s-5:s+5,A(3.6):A(5.2)]=WIN; B[W-7:W-6,s-5:s+5,A(1.):A(2.6)]=WARM
for s in(20,36,52): B[s-4:s+4,6:7,A(3.6):A(5.2)]=WARM; B[s-4:s+4,D-7:D-6,A(3.6):A(5.2)]=WIN; B[s-4:s+4,6:7,A(1.):A(2.6)]=WIN
for k,(h0,h1) in enumerate(((5.75,6.0),(6.0,6.3),(6.3,6.6))): m=np.broadcast_to((i>=X0-1-k)&(i<W-5+k)&(j>=5-k)&(j<D-5+k)&~((i>=X0+2)&(i<W-8)&(j>=8)&(j<D-8)),(W,D)); B[:,:,A(h0):A(h1)][m]=C(191) if k!=1 else C(424)
x0,x1,y0,y1=2,W-1,1,D-1; I,J=np.meshgrid(np.arange(W),np.arange(D),indexing='ij'); dd=np.stack([I-x0,x1-1-I,J-y0,y1-1-J]); d=dd.min(0); sd=dd.argmin(0); t=np.where(sd<2,J,I); ht=A(6.6)+3+(d*.45*2.5).astype(int); pr=np.array([1,2,0])[t%3]+(d%4<1); so=np.sort(dd,0); cap=(so[1]-so[0]<2)&(d>1); top=np.where(cap,ht+3,ht+pr); tc=pick(TILE,hsh(t//3,d//4,sd)); tc[cap]=C(128)
for z in range(A(6.6),Hh): m=(d>=0)&(z<top)&((z>=ht-4)|(d<8)); B[:,:,z][m]=np.where(z>=ht-1,tc,C(70))[m]
raw('haus',B[:,:,:np.where(B.any((0,1)))[0][-1]+1],S,(9.75-X0/12+5/12,-10.,0),2)
# ================================================================ the rock, hollow, of layered sandstone
S=8; W,D,Hh=126,72,246; B=np.zeros((W,D,Hh),np.uint8); X,Y=np.meshgrid((np.arange(W)+.5)/W*2-1,(np.arange(D)+.5)/D*2-1,indexing='ij'); GX,GY=np.meshgrid(np.arange(W)/8,np.arange(D)/8,indexing='ij'); prev=None; SA=[C(371),C(19),C(371),C(503)]
def rock(z,s=0): h=z/20; t=h/12.2; q=h+.35*noise(GX*.6,GY*.6,h*.3,8); led=.055*((q*1.1)%1); rr=(np.abs(X)**2.6+np.abs(Y)**2.6)**(1/2.6); n=.30*(noise(GX*.35,GY*.35,h*.16,3)-.5)+.20*(noise(GX*.9,GY*.9,h*.35,4)-.5)+.07*(noise(GX*2.4,GY*2.4,h*.8,5)-.5); tp=12.2-2.6*noise(GX*.3,GY*.3,0,6)-3.2*np.clip(X-.1,0,1); return (rr<.93-.30*t**1.7-led+n-s*.2)&(h<tp)
for z in range(Hh):
    m=rock(z); inn=rock(z)&rock(min(Hh-1,z+7))&rock(max(0,z-7)); p=np.pad(m,3); 
    for a,b in((3,0),(-3,0),(0,3),(0,-3)): inn&=np.roll(p,(a,b),(0,1))[3:-3,3:-3]
    k=noise(GX*.5,GY*.5,z/20*2.2,9); c=np.where(k<.46,SA[0],np.where(k<.80,SA[1],SA[3])); B[:,:,z][m&~inn]=c[m&~inn]
B[(np.arange(W)%16<2)[:,None]&(np.arange(D)%16<2)[None,:],:]=np.where((B[(np.arange(W)%16<2)[:,None]&(np.arange(D)%16<2)[None,:],:]==0)&np.stack([rock(z) for z in range(Hh)],2)[(np.arange(W)%16<2)[:,None]&(np.arange(D)%16<2)[None,:],:],C(371),B[(np.arange(W)%16<2)[:,None]&(np.arange(D)%16<2)[None,:],:])
raw('fels',B[:,:,:np.where(B.any((0,1)))[0][-1]+1],S,(11.2,-.55,-1/60),3)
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
def fir(name,H,Rr,seed):                             # a fir sprayed white, with tiny lights
    r_=np.random.default_rng(seed); n=2*int(Rr*24)+8; c=n//2; NZ=int(H*60); B=np.zeros((n,n,NZ+2),np.uint8); COL=[C(15),C(151),C(151),C(15),C(151),C(71)]; IN=C(378); IN2=C(71); a,b=np.ogrid[:n,:n]; d=np.hypot(a-c+.5,b-c+.5); lights=0
    for z in range(NZ-20): B[:,:,z][d<max(1.2,2.6*(1-z/NZ))]=BARK
    for z in range(int(.25*60),NZ-14): B[:,:,z][(d<(Rr*24*.42)*(1-z/NZ)*(1-.35*((z%13)/13)))&(B[:,:,z]==0)]=IN if (z//13)%2 else IN2
    h=.16; tips=[]
    while h<H-.16:
        l=(Rr*(1-h/H)**.88+.07)*24; k=int(5+l*.42); a0=r_.uniform(0,6.3)
        for q in range(k):
            t=a0+q*6.283/k+r_.normal(0,.12); ll=l*r_.uniform(.78,1.04); z=h*60+r_.uniform(-3,3); up=r_.uniform(-.05,.32)*ll; col=COL[int(r_.integers(6))]; P=(c,c,z); Q=(c+np.cos(t)*ll,c+np.sin(t)*ll,z+up*1.4); line(B,P,Q,2,3,col); tips.append(Q)
            for u in np.arange(.38,1.,.17):
                m=[P[g]+(Q[g]-P[g])*u for g in range(3)]; s_=ll*(1.02-u)*.62+1.5
                for w in(-.85,.85): line(B,m,(m[0]+np.cos(t+w)*s_,m[1]+np.sin(t+w)*s_,m[2]+1.5),1,3,col)
        h+=.155
    line(B,(c,c,NZ-26),(c,c,NZ-6),2,3,C(15)); 
    for Q in tips:
        if r_.random()<.55:
            i,j=int(Q[0]*.94+c*.06),int(Q[1]*.94+c*.06); z=np.where(B[i,j]>0)[0]; z=z[np.abs(z-Q[2])<12]
            if len(z) and z[-1]+3<NZ and B[i,j,z[-1]+1]==0: B[i,j,z[-1]+1:z[-1]+3]=LED; lights+=1
    print(name,'lights',lights); raw(name,B[:,:,:np.where(B.any((0,1)))[0][-1]+1],24,(-c/24,-c/24,0))
fir('tanne-gross',4.2,1.0,4); fir('tanne-klein',2.4,.72,9)
def palm():
    S=20; n=126; c=63; NZ=255; B=np.zeros((n,n,NZ),np.uint8); r_=np.random.default_rng(3); a,b=np.ogrid[:n,:n]; d=np.hypot(a-c+.5,b-c+.5); GR=[C(2),C(288),C(330),C(2)]; TH=int(4.15*50)
    for z in range(TH+6): B[:,:,z][d<2.7+.7*((z%9)/9)]=C(70) if z%9<6 else C(423)
    for q in range(27):
        el=np.radians(-42+q*4.3); az=q*2.39996; l=(.80 if q<22 else .55)*S; p=np.array([c,c,TH-4+q*.42]); e=np.array([np.cos(az)*np.cos(el),np.sin(az)*np.cos(el),np.sin(el)*2.5]); k=p+e*l; col=GR[q%4]; line(B,p,k,2,3,C(330)); tn=np.array([-np.sin(az),np.cos(az),0.]); upv=np.array([-np.cos(az)*np.sin(el),-np.sin(az)*np.sin(el),np.cos(el)*2.5]); 
        for w in np.linspace(-1.35,1.35,13):
            dr=e*np.cos(w)+tn*np.sin(w); m=k+dr*.56*S*(1-.12*abs(w)); m2=m+dr*.16*S+np.array([0,0,-.16*50]); line(B,k,m,1,3,col); line(B,m,m2,1,3,col)
    for q in range(40): az=q*2.4; line(B,(c+np.cos(az)*3,c+np.sin(az)*3,TH-2),(c+np.cos(az)*6,c+np.sin(az)*6,TH-30-(q%5)*3),2,4,C(28))
    raw('palme',B[:,:,:np.where(B.any((0,1)))[0][-1]+1],S,(-c/24*1.2,-c/24*1.2,0),1.2)
palm()
def pine():
    S=10; n=108; c=54; NZ=254; B=np.zeros((n,n,NZ),np.uint8); r_=np.random.default_rng(5); T=[(c,c,0),(c+2,c,60),(c-1,c+1,120),(c+1,c,165)]; X,Y=np.meshgrid(np.arange(n),np.arange(n),indexing='ij'); GRN=[C(2),C(288),C(2),C(330)]
    for p,q,w in zip(T[:-1],T[1:],(7,6,5)): line(B,p,q,w,6,C(422))
    for q in range(17):
        az=q*2.4; l=(12+3.0*(q%17)**.5*3.0); l=min(l,42); z0=100+q*3.4; Q=(c+np.cos(az)*l,c+np.sin(az)*l,178+18*(1-(l/42)**2)+r_.uniform(-6,6)); line(B,(c,c,z0),Q,3,6,C(422)); rr=r_.uniform(9.5,13); rz=r_.uniform(15,21); d=np.hypot(X-Q[0],Y-Q[1])
        for z in range(int(Q[2]-rz*.35),int(Q[2]+rz)): 
            if z>=NZ: break
            t=(z-Q[2])/rz; w=rr*np.sqrt(max(0,1-max(t,-t*2.2)**2)); m=(d<w+3.2*(noise(X*.33,Y*.33,z*.12,q)-.5))&(B[:,:,z]==0)&((d>w-5)|(z%16<2)); B[:,:,z][m]=pick(GRN,hsh(X//2,Y//2,z//5+q))[m]
    for z in range(196,NZ-4): t=(z-196)/50; d=np.hypot(X-c,Y-c); w=24*np.sqrt(max(0,1-t*t)); m=(d<w+4*(noise(X*.3,Y*.3,z*.1,77)-.5))&(B[:,:,z]==0)&((d>w-5)|(z%16<2)); B[:,:,z][m]=pick(GRN,hsh(X//2,Y//2,z//5))[m]
    raw('pinie',B[:,:,:np.where(B.any((0,1)))[0][-1]+1],S,(-c/10,-c/10,0),2.4)
pine()
# ================================================================ the yellow bin: a red label on the side that looks to the left, bands of painted flowers on the edges
S=72; W,D,Hh=54,44,206; B=np.zeros((W,D,Hh),np.uint8); i,j=np.meshgrid(np.arange(W),np.arange(D),indexing='ij'); Y1=C(14); GREY=C(71); T=1.02*180; rad=16
for z in range(int(T)):
    y=z*.4; top=T*.4; lim=0 if y<top-rad else rad-np.sqrt(max(0,rad**2-(y-top+rad)**2)); m=(i>=lim)&(i<W-(lim if lim<rad*.5 else rad*.5)*.6); z2=(z+6)*.4; l2=0 if z2<top-rad else 99 if z2>=top else rad-np.sqrt(max(0,rad**2-(z2-top+rad)**2)); core=(i>=l2+4)&(i<W-l2*.6-4)&(j>=4)&(j<D-4)&(z>5); q=m&~core; B[:,:,z][q]=Y1; f=q&((j<2)|(j>=D-2))&((i<lim+3)|(i>=W-3)|(z<6)|(z>T-7)); B[:,:,z][f]=GREY
band=lambda u,z:np.where((u==0)|(u==8),C(19),np.where(np.hypot(u-4,((z%22)-10.5)*.4)<1.6,C(4),np.where(np.hypot(u-4,((z%22)-10.5)*.4)<3.4,C(15),np.where((np.abs(u-4)>2)&(np.abs((z%22)-10.5)>7),C(70),C(191)))))
for a in(4,W-13):
    for z in range(8,int(T)-8-(34 if a==4 else 0)): u=np.arange(9); f=B[a:a+9,0,z]; g=band(u,z); f[f>0]=g[f>0]; f=B[a:a+9,D-1,z]; f[f>0]=g[f>0]
for z in range(int(T*.66),int(T)-14):                       # the label follows the rounded edge
    l=np.argmax(B[:,D//2,z]>0); B[l:l+2,3:D-3,z]=C(4); B[l,3,z]=C(15); B[l,D-4,z]=C(15)
B[0:2,3:D-3,int(T*.66):int(T*.66)+2]=C(15)
for z in(20,int(T*.62)): B[0,6:D-6,z:z+2]=C(424)
for a in(6,D-7): B[0,a,20:int(T*.62)]=C(424)
for t,z0 in(('DRÜCKEN',int(T*.66)+20),('PUSH',int(T*.66)+5)):
    b=words(t); w=b.shape[0]; k=2
    for a in range(w):
        for q in range(7):
            if b[a,q]:
                for z in range(z0+q*k,z0+q*k+k): l=np.argmax(B[:,D//2,z]>0); B[l,D//2+w//2-a,z]=C(15)
r_=np.random.default_rng(2)
for _ in range(420): a,b=int(r_.integers(14,W-12)),int(r_.integers(6,D-6)); z=np.where(B[a,b]>0)[0][-1]+1; B[a-1:a+2,b:b+1,z:z+2][B[a-1:a+2,b:b+1,z:z+2]==0]=C(2) if r_.random()<.85 else C(4)
raw('eimer',B,S,(-.24,-2.95,0),1/3)
# ================================================================ visitors, each group a build of its own
def group(name,x0,x1,y0,y1,h,l): 
    v=Vol(24,x0,x1,y0,y1,h,h+2.4)
    for q in l: figure(v,*q[:2],q[2] if len(q)>2 else h,**(q[3] if len(q)>3 else {}))
    save(name,v)
F=3/60; k=lambda **a:a
group('leute-weg',-4.5,-1.5,3.,6.5,0,[(-2.3,4.0,0,k(turn=180,coat=272,pant=0,hair=71,step=.16)),(-3.0,4.4,0,k(turn=180,coat=0,pant=0,hat=71,extra='rucksack')),(-2.6,5.4,0,k(turn=180,coat=0,pant=0,hair=308)),(-3.7,5.2,0,k(turn=180,size=1.6,coat=320,pant=272,hat=15)),(-3.9,3.7,0,k(turn=180,size=1.15,coat=1,pant=0,hat=4,step=.1))])
group('leute-platz',-5.5,-2.5,-5.5,-2.,0,[(-3.2,-2.7,0,k(turn=90,size=1.2,coat=4,pant=272,hat=14,arms=1)),(-3.9,-3.0,0,k(turn=90,size=1.68,coat=3,pant=0,hair=70,scarf=15)),(-4.6,-2.6,0,k(turn=90,size=1.78,coat=28,pant=272,hair=308,extra='rucksack')),(-3.6,-3.9,0,k(turn=180,size=1.05,coat=5,pant=22,hat=15,scarf=4))])
group('leute-tuer',.5,4.,.8,4.2,F,[(2.75,1.25,F,k(turn=270,coat=0,pant=0,hat=0,skin=78)),(1.95,2.6,F,k(turn=0,coat=1,pant=8,hair=19,extra='koffer'))])
SE=.42+3/60
group('leute-halle',4.4,9.3,4.,8.72,F,[(4.9,6.68,SE,k(turn=180,sit=1,coat=4,hat=15)),(5.5,6.68,SE,k(turn=180,sit=1,size=1.2,coat=14,hat=4)),(6.1,6.68,SE,k(turn=180,sit=1,coat=272)),(7.4,6.68,SE,k(turn=180,sit=1,coat=2,hair=71)),(8.3,6.68,SE,k(turn=180,sit=1,coat=5,hair=19)),(7.6,5.88,SE,k(turn=0,sit=1,coat=379,hat=0)),
 (5.6,8.05,F,k(turn=180,coat=25,arms=1)),(6.2,7.85,F,k(turn=180,size=1.2,coat=1,hat=14)),(6.9,8.0,F,k(turn=180,coat=320,scarf=14,hair=19)),(8.5,7.9,F,k(turn=180,coat=28,extra='rucksack')),(8.6,7.45,F,k(turn=90,size=1.62,coat=15,hat=3)),(6.5,5.0,F,k(turn=180,coat=3,extra='koffer')),(5.2,4.6,F,k(turn=90,size=1.3,coat=4,hat=1))])
group('leute-fluegel',5.,7.25,-7.5,-2.25,F,[(6.25,-6.82,SE,k(turn=180,sit=1,coat=272,hair=19)),(6.3,-5.53,SE,k(turn=0,sit=1,coat=0,hat=4)),(6.5,-3.73,SE,k(turn=180,sit=1,coat=2,hair=308)),(6.05,-3.65,SE,k(turn=180,sit=1,size=1.2,coat=14,hat=5))])
names('umland.json')
