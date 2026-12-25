# Statue of Liberty: 5 cells and 12.5 layers per metre (a layer is 0.4 of a cell). x: right, y: back (she looks to the front, y < 0), z: up from the ground.
# Heights are written in metres. ck() rounds a level always to the same side, and H, the middle of a layer, is taken a hair lower: so boxes and masks end at the same layer.
import numpy as np, json
S=5; N=480; NZ=1170; V=np.zeros((N,N,NZ),np.uint8); PAL=[None]; F=np.float32
def C(c,glow=0,fx=None,light=None):   # c: LDraw code, or several that take turns from layer to layer (build.mjs), light: colour of the glow (free)
    k=dict(color=c)
    if light:k['glowColor']=light
    if glow:k['glow']=glow
    if fx:k['effect']=fx
    if k not in PAL:PAL.append(k)
    return PAL.index(k)
# Copper with patina, eight tones from light to dark. LDraw has only 118 and 378 for it (323 looks white in the sun): the tone between them is one layer of each in turn
PAT=[C(c) for c in(118,118,118,118,(118,378),378,378,8)]; LINE=C(8); COPP=[C(128),C(422),C(128)]
GRAN=[C((503,19)),C(503),C((503,19)),C(503)]; GR2=[C(503)]; LEDGE=C(15); CONC=[C((503,71)),C((503,71)),C(503)]; FORT=[C((71,28))]*3+[C(71)]
IRON=C(423); IRON2=C(370); STAIR=C(424); LAMP=C(18,.95,light='#ffe2a0'); WIN=C(18,.85,light='#ffd684'); GLASS=C(18,.95,light='#ffcf6a'); GOLD=C(14,.75,light='#ffc42e'); GOLD2=C(226,.95,light='#ffdc5c'); FLOOR=C(15); FLOOR2=C(503); DARK=C(0); BRONZE=C(86); PAVE=[C(503)]; GRASS=[C(10)]*7+[C(2)]; RED=C(4); BLUE=C(1); WHITE=C(15); LIFT=C(9,.35,light='#8fd0e8'); SHIELD=C(371)
def hsh(a,b,c=0):
    a,b,c=[np.asarray(q).astype(np.int64) for q in(a,b,c)]
    h=(a*73856093^b*19349663^c*83492791)&0xffffffff; h=(h^(h>>15))*0x5bd1e995&0xffffffff; h=(h^(h>>13))*0x27d4eb2d&0xffffffff
    return ((h^(h>>15))&0xffff)/65536.
pick=lambda p,k:np.asarray(p,np.uint8)[np.minimum((k*len(p)).astype(int),len(p)-1)]
ci=lambda x:int(round((x+48)*S)); ck=lambda h:int(np.floor(h*12.5+.5+1e-6)) # a level in metres -> layers
def box(x0,x1,y0,y1,h0,h1):
    a=[max(0,ci(x0)),min(N,ci(x1)),max(0,ci(y0)),min(N,ci(y1)),max(0,ck(h0)),min(NZ,ck(h1))]
    return (slice(a[0],a[1]),slice(a[2],a[3]),slice(a[4],a[5])),((np.arange(a[0],a[1])+.5)/S-48).astype(F)[:,None,None],((np.arange(a[2],a[3])+.5)/S-48).astype(F)[None,:,None],((np.arange(a[4],a[5])+.5)/12.5-1e-3).astype(F)[None,None,:]
def put(s,m,c,only=None):
    v=V[s]; m=np.broadcast_to(m,v.shape)
    if only=='empty': m=m&(v==0)
    if only=='full': m=m&(v>0)
    v[m]=np.broadcast_to(c,v.shape)[m]
def bx(x0,x1,y0,y1,h0,h1,c,only=None): put(box(x0,x1,y0,y1,h0,h1)[0],True,c,only)
rng=np.random.default_rng(1886); R=lambda a:a[int(rng.integers(len(a)))]
# ================================================================ Fort Wood: a star with eleven points
s,X,Y,H=box(-48,48,-48,48,0,10.6); r=np.hypot(X,Y); hs=np.pi/11; th=np.arctan2(Y,X)-np.pi/2; q=np.abs((th+hs)%(2*hs)-hs); Ro,Ri=46.,33.
rb=Ro*Ri*np.sin(hs)/(Ro*np.sin(q)+Ri*np.sin(hs-q)); d=(rb-r)*.62        # metres from the wall, inwards
ar=(np.floor((th+hs)/(2*hs))*2+(((th+hs)%(2*hs))>hs)); along=np.where(q<hs*2,r,r)
blk=hsh(np.floor(along*.8+np.floor(H/.8)%2*.5+ar*37),np.floor(H/.8),5); wall=(d>.55*np.clip(1-H/7.5,0,1)-.55)&(d<1.3)&(H<10.2)
put(s,wall,pick(FORT,blk)); put(s,wall&(np.abs(H-8.2)<.25)&(d<.4),LEDGE); put(s,wall&(H>10.0),LEDGE)
emb=(d>-.6)&(d<.4)&(H>3.4)&(H<5.0)&((r%4.2)<.8)&(r<43)&(r>34.5); put(s,emb,DARK)
ins=(d>=1.3)
put(s,ins&(H<.4),pick(CONC,hsh(np.floor(X/2),np.floor(Y/2),1))); put(s,ins&(H>=4.4)&(H<4.6),GR2[0]); put(s,ins&(H>=4.6)&(H<4.8),np.where((np.floor(X)+np.floor(Y))%2==0,FLOOR,FLOOR2))
put(s,ins&(H>=.4)&(H<8.6)&((X%4)<.6)&((Y%4)<.6),GR2[0]); put(s,ins&(H>=.4)&(H<8.6)&(((np.abs(X)%12)<.4)&((Y%4)>1.4)|((np.abs(Y)%12)<.4)&((X%4)>1.4)&(np.abs(Y)>2)),pick(CONC,hsh(np.floor(X),np.floor(Y),np.floor(H))))
lawn=ins&(d>3.6)&(np.maximum(np.abs(X),np.abs(Y))>19)&(np.abs(X)>2.6)&(np.abs(Y)>2.6); put(s,ins&(H>=8.6)&(H<9.0),GR2[0]); put(s,ins&(H>=8.8)&(H<9.0),pick(PAVE,hsh(np.floor(X*1.25),np.floor(Y*1.25),2))); put(s,lawn&(H>=8.8)&(H<9.0),pick(GRASS,hsh(np.floor(X*2.5),np.floor(Y*2.5),3)))
put(s,ins&(((X%4)-2.2)**2<.05)&(((Y%4)-2.2)**2<.05)&(((H>8.4)&(H<8.6))|((H>4.2)&(H<4.4))),LAMP)
# show cases on the ground floor, the old torch among them
for x in range(-26,28,4):
    for y in(2,6,10,-6,-10):
        if abs(x)>13 and np.hypot(x,y)<30: bx(x+1,x+2.2,y+1.2,y+1.8,.4,1.2,BRONZE); bx(x+1.2,x+2,y+1.2,y+1.8,1.2,2.4,R([SHIELD,PAT[1],RED,BLUE,GOLD]))
bx(-1.6,1.6,-40,-31.5,.4,4,0) ; s,X,Y,H=box(-2.2,2.2,-36,-30,0,5); put(s,(np.abs(X)<1.6)&(H<3.8)&(V[s]>0)&(H>.4),BRONZE)
# ================================================================ foundation and pedestal, square
def sq(h0,h1,hf,c,a0=0,thick=None):
    s,X,Y,H=box(-15,15,-15,15,h0,h1); A=np.maximum(np.abs(X),np.abs(Y)); h=hf(H) if callable(hf) else hf; m=(A<h)
    if thick: put(s,A<h-thick,0); m=m&(A>=h-thick)
    put(s,m,c(X,Y,H,A) if callable(c) else c)
lat=lambda X,Y:np.where(np.abs(Y)>=np.abs(X),X,Y)
stone=lambda p,w,hh,k=0:(lambda X,Y,H,A:pick(p,hsh(np.floor(lat(X,Y)/w+np.floor(H/hh)%2*.5+50)+np.where(np.abs(Y)>=np.abs(X),0,99)+np.where(X+Y>0,0,777),np.floor(H/hh),k)))
sq(.4,20,lambda H:np.where(H<9,14.2,13.9-np.floor((H-9)/1.1)*.36),stone(CONC,2,1.1),thick=1.4)
sq(20,22.6,9.7,stone(GRAN,1.6,.65),thick=1.0); sq(22.6,23,10.1,LEDGE,thick=1.6); sq(23,25.6,9.3,stone(GR2,2,.9),thick=1.0); sq(25.6,26,9.8,LEDGE,thick=1.6); sq(19.6,20,10.4,LEDGE,thick=2)
sh=lambda H:8.7-(H-26)*.088
sq(26,43,lambda H:sh(H)-.2*((H%1.0)<.2),stone(GRAN,1.5,1.0,4),thick=1.0)
s,X,Y,H=box(-15,15,-15,15,20,47); A=np.maximum(np.abs(X),np.abs(Y)); T=lat(X,Y); aT=np.abs(T)
put(s,(aT>sh(H)-1.6)&(A<sh(H)+.2)&(A>=sh(H)-.4)&((H%2)<1)&(H>26)&(H<43),GRAN[2])                                   # corner stones
put(s,(A<9.75)&(A>=9.2)&(np.hypot((T+20.35)%1.85-.925,(H-24.8))<.82)&(aT<9.0),SHIELD); put(s,(A<9.75)&(A>=9.4)&(np.hypot((T+20.35)%1.85-.925,(H-24.8))<.42)&(aT<9.0),LEDGE)
lo=(aT<4.2)&(H>30.5)&(H<39.2); put(s,lo&(A<sh(H)+.4)&(A>sh(H)-2.8),0); put(s,(aT<5)&(H>30)&(H<39.8)&(A<=sh(H)-2.8)&(A>sh(H)-3.8),pick(GR2,hsh(np.floor(T+60),np.floor(H*1.2),6)))
put(s,(aT>=4.2)&(aT<5)&(H>30)&(H<39.8)&(A<sh(H)-.2)&(A>sh(H)-3.8),GR2[0]); put(s,(aT<5)&(((H>30.1)&(H<=30.6))|((H>39.1)&(H<39.8)))&(A<sh(H)+.3)&(A>sh(H)-3.8),LEDGE)
for t in(-1.45,1.45): put(s,(np.abs(T-t)<.45)&(H>30.5)&(H<39.2)&(A<sh(H))&(A>sh(H)-.9),LEDGE)
for t in(-1.45,1.45,-4.1,4.1): put(s,(np.abs(T-t)<.7)&(((H>30.5)&(H<31.2))|((H>38)&(H<39.2)))&(A<sh(H)+.2)&(A>sh(H)-1.1),GRAN[2])
for t in(-2.9,0,2.9): put(s,(np.abs(T-t)<.7)&(H>31.2)&(H<35.5)&(A<=sh(H)-2.8)&(A>sh(H)-3.8),WIN)
for t in(-3,0,3): put(s,(np.abs(T-t)<.55)&(H>27.2)&(H<29.3)&(A<sh(H)+.1)&(A>sh(H)-1),WIN); put(s,(np.abs(np.abs(T-t)-.75)<.2)&(H>27)&(H<29.5)&(A<sh(H)+.15)&(A>sh(H)-.7),LEDGE)
for t in(-4,-2,0,2,4): put(s,(np.abs(T-t)<.4)&(H>40.7)&(H<42.2)&(A<sh(H)+.1)&(A>sh(H)-1),WIN)
put(s,(aT<1.3)&(H<22.3)&(A<9.8)&(A>8.7),BRONZE); put(s,(np.abs(aT-1.5)<.21)&(H<22.6)&(A<9.9)&(A>8.7),LEDGE)
sq(42.6,43.2,7.7,LEDGE,thick=1.8); sq(43.2,43.8,8.5,LEDGE,thick=3.4); put(s,(A<8.5)&(A>8.0)&(H>=43.8)&(H<45.0)&((((T+30)%1.0)<.6)|(H>44.7)|(H<44.1)),GRAN[2]); sq(43.8,46.2,6.5,stone(GRAN,1.4,.8,7),thick=1.0)
put(s,(A<6.6)&(A>5.4)&(H>43.8)&(H<45.6)&(((T+30)%2.6)<.9)&(aT<5),WIN); sq(46.2,47.0,6.3,PAT[3],thick=None)
# inside: floors, lift, stairs
def floors(hs_,half_):
    for h in hs_: s,X,Y,H=box(-14,14,-14,14,h,h+.4); a=half_(h); A=np.maximum(np.abs(X),np.abs(Y)); put(s,(A<a+.7*(H<h+.2))&(A>1.6),np.where(H<h+.2,GR2[0],np.where((np.floor(X/1.2)+np.floor(Y/1.2))%2==0,FLOOR,FLOOR2)),None); s,X,Y,H=box(-14,14,-14,14,h-.2,h); put(s,(np.maximum(np.abs(X),np.abs(Y))<a-.6)&(np.maximum(np.abs(X),np.abs(Y))>2)&(((X%3)-1.5)**2<.05)&(((Y%3)-1.5)**2<.05),LAMP)
FL=[4.4,8.8,12.6,16.2,20,24,28,32,36,40,43.4]; floors(FL,lambda h:(12.7-max(0,h-9)*.33 if h<20 else 8.6 if h<26 else sh(h)-.9 if h<30 or h>39 else sh(h)-3.7))
s,X,Y,H=box(-2,2,-2,2,.4,46.2); A=np.maximum(np.abs(X),np.abs(Y)); put(s,A<1.8,0); put(s,(A<1.8)&(A>=1.4)&((np.abs(np.abs(X)-np.abs(Y))<.5)|((H%4)<.6)),IRON2); put(s,((A<1.4)&((H>20.6)&(H<23.4)|(H>4.6)&(H<7.4)))|((A<1.8)&((H>20.6)&(H<20.8)|(H>4.6)&(H<4.8))),LIFT)
put(s,(np.abs(np.abs(X)-1.5)<.11)&(np.abs(np.abs(Y)-.1)<.11),IRON); bx(-.2,.2,-.2,.2,.4,46.2,IRON)
s,X,Y,H=box(-7,7,-7,7,.4,46.2)
for i,(a,b) in enumerate(zip([.4]+[f+.4 for f in FL],FL+[46.2])):   # flights along the back of the lift, and a well in the floor above
    k=(H-a)/(b+.4-a); sg=1 if i%2 else -1; xp=X*sg; m=(Y>2.2)&(Y<3.6)&(H>=a)&(H<b+.4); put(s,m&(np.abs(xp)<3.4)&(H>b-2.2)&(xp>-1)&(xp<2.4),0); put(s,m&(np.abs(xp-(k*6.4-3.2))<.55),STAIR)
bx(-.4,0,3.6,4,16.6,18.4,IRON); bx(-.4,0,3,4,18.16,18.4,IRON,only='empty') # a post with an arm beside the well: the flight up to 20 m passes from one build into the next here
# ================================================================ the figure, z = height above her heels, made of smooth shapes
Z0=47.0; bs,X,Y,H=box(-11,11,-10,10,46.2,93.6); z=H-Z0; fr=-Y
sm=lambda a,b,k:(lambda h:b+(a-b)*h-k*h*(1-h))(np.clip(.5+.5*(b-a)/k,0,1))
def cap(p,q,r0,r1): # capsule from p to q, front is positive y here
    p,q=np.array(p,F),np.array(q,F); u=q-p; t=np.clip(((X-p[0])*u[0]+(fr-p[1])*u[1]+(z-p[2])*u[2])/(u@u),0,1); return np.sqrt((X-p[0]-u[0]*t)**2+(fr-p[1]-u[1]*t)**2+(z-p[2]-u[2]*t)**2)-(r0+(r1-r0)*t)
def ell(c,r): k=np.sqrt(((X-c[0])/r[0])**2+((fr-c[1])/r[1])**2+((z-c[2])/r[2])**2); return (k-1)*min(r)
ip=lambda zs,vs:np.interp(z,zs,vs).astype(F)
ridge=lambda a:1-2*np.abs(np.sin(a))                                   # sharp valleys, round ridges
zk=[-1,0,1,6,12,17,20,23,25,26.2,27.2,28.2,30]
rx=ip(zk,[5.1,5.0,4.85,4.5,4.65,4.65,4.35,4.2,3.9,3.0,1.75,1.38,1.35]); ry=ip(zk,[4.6,4.5,4.3,3.8,3.75,3.5,3.15,2.85,2.4,1.9,1.5,1.35,1.35])
ang=np.arctan2(X/rx,fr/ry)                                             # 0 in front, positive to her left (viewer's right)
k=np.sqrt((X/rx)**2+(fr/ry)**2); body=(k-1)*ry; body=np.where(z>28.6,9,body)
leg=np.minimum(cap((-1.7,1.0,16),(-1.9,2.9,9.8),2.0,1.75),cap((-1.9,2.9,9.8),(-2.3,1.6,1.2),1.75,1.5)); body=sm(body,leg,1.0)
for i in(-1,1): body=sm(body,ell((i*1.65,1.75,22.6),(1.45,1.35,1.4)),.7)
hem=9.6+.62*X+.5*np.sin(ang*3); pal=np.clip((z-hem)/.25,0,1); topl=15.5+1.25*(X+4.3); chest=(z>topl)&(X<3.2)&(fr>-1)
wob=.35*np.sin(z*.33+ang*2)+.25*np.sin(z*.71+1.3)
low=.40*ridge(ang*6.5+wob)+.16*ridge(ang*15+wob*2+1); low=low*(1-.55*np.exp(-((ang+.55)/.33)**2)*(z<13))
c=z-.95*X*np.where(fr>0,1,-.7)-.25*fr; diag=.34*ridge(c*.95+.5*np.sin(ang*2))+.13*ridge(c*2.3+ang)+.28
up=.17*ridge(ang*11+.4*np.sin(z*.5))+.05
f=np.where(chest,up*np.clip((26.6-z)/2,0,1),low*(1-pal)+diag*pal*np.clip((26.8-z)/2.5,0,1)); body=body-f
body=np.maximum(body,-z-.2)
fall=cap((4.9,.6,18.6),(4.4,1.0,9.5),1.35,1.75)-.30*ridge(np.arctan2(X-4.6,fr-.8)*4+.3*np.sin(z*.6)); fall=np.maximum(fall,8.8-z+.5*np.sin(X*3)); body=sm(body,fall,.5)          # cloth over her left arm
collar=np.maximum(np.abs(k*1.0-1)*1.4-.35,np.abs(z-26.6+.35*fr)-.35); body=np.minimum(body,collar)
# right arm with the torch
arm=cap((-3.2,.0,24.9),(-4.75,.25,31.0),1.75,1.25); arm=sm(arm,cap((-4.75,.25,31.0),(-4.85,.55,36.9),1.2,.82),.5)
slv=cap((-3.0,-.1,24.4),(-4.7,.2,30.4),2.05,1.75)-.2*ridge(np.arctan2(X+4.2,fr)*4+z*.7); slv=np.maximum(slv,z-30.6-.35*(X+4.7)-.3*fr); drape=cap((-3.9,-.5,29),(-4.0,-.6,21.5),1.2,1.1)-.18*ridge(c*1.3); fig=sm(sm(body,slv,.8),drape,.7); fig=np.minimum(fig,arm)
tx,ty=-4.85,1.0; rt=np.hypot(X-tx,fr-ty); ang_t=np.arctan2(X-tx,fr-ty)
fig=sm(fig,ell((-4.85,.55,37.7),(.85,.75,1.15)),.3)
for i in range(4): zc=37.0+i*.52; ring=np.sqrt((np.hypot(X-tx,fr-ty)-.68)**2+(z-zc)**2)-.29; fig=np.minimum(fig,np.where(ang_t*1>-2.2,ring,9))
fig=np.minimum(fig,cap((-5.4,.6,37.4),(-5.0,1.75,38.9),.33,.26))
torch=np.maximum(rt-ip([35.2,36,39.4,40.2,40.7],[.12,.42,.6,1.0,1.95]),np.maximum(35.2-z,z-40.8)); torch=np.minimum(torch,np.maximum(rt-2.1,np.abs(z-41.0)-.25)); torch=np.minimum(torch,np.maximum(np.abs(rt-1.9)-.2,np.maximum(41-z,z-42.2))); torch=np.minimum(torch,np.maximum(rt-1.05,np.maximum(41-z,z-42.6)))
rail_=(np.abs(rt-1.9)<.25)&(z>41.35)&(z<41.95)&((ang_t*8/np.pi%1)<.5)
fl=np.maximum(rt-ip([42.4,42.8,43.6,44.6,45.6,46.2],[.9,1.35,1.55,1.15,.5,.05])*(1+.16*np.sin(ang_t*5+z*2.4)),np.maximum(42.5-z,z-46.2))
# left arm and the tablet
fig=sm(fig,cap((3.1,-.1,24.7),(5.0,-.2,19.6),1.8,1.5)-.16*ridge(z*1.5+X),.7); fig=sm(fig,cap((5.0,-.2,19.6),(4.9,2.9,19.0),1.35,.95)-.1*ridge(fr*2.2),.4)
a_=.42; ca,sa=np.cos(a_),np.sin(a_); tl=.16; tu=(X-5.0)*ca-(fr-3.0)*sa; tn=(X-5.0)*sa+(fr-3.0)*ca+tl*(z-22.2)+0; tz=z-22.2   # u along its width, n out of its face
tab=np.maximum(np.maximum(np.abs(tu)-1.95,np.abs(tz)-3.55),np.abs(tn)-.42); fig=np.minimum(fig,tab)
for i in range(4): u0=1.0-.52*i; fig=np.minimum(fig,np.where((np.abs(tu-u0)<.23)&(np.abs(tz+3.45)<.5)&(np.abs(tn)<.75),-.1,9))
fig=np.minimum(fig,np.where((np.abs(tu-1.6)<.55)&(np.abs(tz+3.3)<.3)&(np.abs(tn+.3)<.6),-.1,9))
# neck and head
w=z-28.5; hf=fr-.45; hx=np.abs(X)
fig=sm(fig,cap((0,-.1,26),(0,.05,29.6),1.3,1.02),.4)
def he(x,f0,w0,a,b,c_): k=np.sqrt(((hx-x)/a)**2+((hf-f0)/b)**2+((w-w0)/c_)**2); return (k-1)*min(a,b,c_)
head=sm(he(0,-.05,3.25,1.48,1.85,1.95),he(0,.42,1.75,1.42,1.3,1.72),.5); head=sm(head,he(0,1.36,.46,.62,.42,.44),.35); head=sm(head,he(.72,.95,2.05,.55,.6,.65),.4)
head=np.maximum(head,-(he(.62,2.02,2.88,.44,.40,.24))); head=np.minimum(head,he(.60,1.44,2.86,.38,.30,.24)); head=sm(head,he(.64,1.52,3.42,.62,.24,.14),.25)
nose=np.maximum(np.maximum(hx-ip([28.5+1.85,28.5+2.2,28.5+3.3],[.36,.26,.2]),hf-(1.78+np.clip((3.35-w)/1.45,0,1)*.62)),np.maximum(1.88-w,w-3.4)); nose=np.maximum(nose,1.0-hf); head=np.minimum(head,nose)
head=np.minimum(head,he(0,1.62,1.46,.52,.24,.13)); head=np.minimum(head,he(0,1.60,1.12,.42,.24,.15)); head=np.maximum(head,-he(0,1.95,.83,.4,.25,.12))
hair=he(0,-.35,3.35,2.08,2.05,2.1)-.12*ridge(w*3.2+hf*2.2+hx); hair=np.maximum(hair,-np.maximum(np.maximum(hx-(1.24-.30*np.clip(w-3.0,0,1.4)),.35-hf),w-4.35)); hair=np.maximum(hair,1.2-w); hair=sm(hair,cap((0,-1.9,2.3),(0,-2.0,1.4),1.05,.8)-.1*ridge(w*4),.3)
for i in(-1,1): hair=np.minimum(hair,cap((i*1.35,-.7,1.6),(i*1.55,-.3,-1.0),.42,.25)-.07*ridge(z*5))
fig=np.minimum(fig,np.minimum(head,hair))
e=np.sqrt((X/2.15)**2+((hf+.15)/2.3)**2); wc=w-.12*hf       # the crown leans forward a little
band=np.maximum(np.abs(e-1)*2.2-.36,np.abs(wc-4.35)-.62); band=np.maximum(band,-hf-1.0); rim=np.maximum(np.abs(e-1.06)*2.2-.34,np.abs(wc-5.0)-.17); rim=np.maximum(rim,-hf-1.0); rim2=np.maximum(np.abs(e-1.05)*2.2-.34,np.abs(wc-3.75)-.17); rim2=np.maximum(rim2,-hf-1.0)
dome=np.maximum(he(0,-.15,4.0,2.1,2.25,1.55),4-w); fig=np.minimum(np.minimum(fig,dome),np.minimum(band,np.minimum(rim,rim2)))
for p in np.radians([-81,-54,-27,0,27,54,81]):
    v=np.array([np.sin(p),.50*np.cos(p),.13+.92*np.cos(p)]); v/=np.linalg.norm(v); a=np.array([np.sin(p)*2.0,.45-.15+2.1*np.cos(p),28.5+4.75+.12*2*np.cos(p)]); fig=np.minimum(fig,cap(a,a+v*3.9,.38,.13))
# feet and the broken chain
fig=np.minimum(fig,ell((1.5,4.35,.35),(.75,1.5,.55))); fig=np.minimum(fig,ell((-2.4,3.4,.4),(.7,1.4,.6)))
for i in range(6): fig=np.minimum(fig,np.sqrt((np.hypot((X+.9-i*.62)*1.2,fr-4.9-.25*np.sin(i*2))-.34)**2+(z-.18)**2)-.17)
solid=fig<0; solid|=torch<0; solid&=~rail_; solid|=(torch<0)&~rail_
gl=np.abs(fl)<9; flame=fl<0; solid&=~flame
def er(m,a,b):
    m=m.copy()
    for _ in range(a): n=m.copy(); n[1:]&=m[:-1]; n[:-1]&=m[1:]; n[:,1:]&=m[:,:-1]; n[:,:-1]&=m[:,1:]; m=n
    for _ in range(b): n=m.copy(); n[:,:,1:]&=m[:,:,:-1]; n[:,:,:-1]&=m[:,:,1:]; m=n
    return m
def blur(m,a):
    o=m.astype(F)
    for ax,n in((0,a),(1,a),(2,5*a//2)):
        p=np.pad(o,[(n+1,n) if i==ax else (0,0) for i in range(3)],mode='edge'); cs=np.cumsum(p,ax,dtype=np.float64); hi=np.take(cs,range(2*n+1,cs.shape[ax]),ax); lo_=np.take(cs,range(0,cs.shape[ax]-2*n-1),ax); o=((hi-lo_)/(2*n+1)).astype(F)
    return o
full=solid|flame; ao=(blur(full,2)-.5)*1.5+(blur(full,5)-.5)*1.5; nz=hsh(np.floor(X*2.5),np.floor(Y*2.5),np.floor(z*1.1)); streak=hsh(np.floor(X*2.5)+np.floor(Y*2.5)*3,0,8)
tone=np.clip(np.floor(2.9+ao*6.0+(nz-.5)*.7+(streak-.5)*.8),0,7).astype(int); col=np.asarray(PAT,np.uint8)[tone]
ins2=er(solid,3,5); col[er(solid,1,0)]=0
for _ in range(2):                                                     # behind the surface the same colour goes on, so that plates of the ridges reach inwards and hold
    for ax in(0,1):
        for d in(1,-1): t=np.roll(col,d,ax); m=(col==0)&solid&(t>0); col[m]=t[m]
col[col==0]=PAT[3]; v=V[bs]; old=v.copy(); v[solid]=col[solid]
inner=er(solid,2,4)&~ins2; v[inner]=pick(COPP,np.broadcast_to(hsh(np.floor(X*1.2),np.floor(Y*1.2),np.floor(z)),v.shape))[inner]
hollow=ins2&(z>.6); v[hollow]=0; v[flame]=np.where(np.sin(ang_t*5+z*2.4)>.1,GOLD2,GOLD)[flame] if 0 else np.broadcast_to(np.where(np.sin(ang_t*5+z*2.4)>.1,GOLD2,GOLD),v.shape)[flame]
fc=lambda m,c:v.__setitem__(m&solid&~ins2,c)
face=(hf>1.05)&(hx<1.2)&(w>.2)&(w<3.8); fore=(w>3.05)&(w<3.75)&(hx<1.05); smooth=np.where(fore,1,np.clip(np.floor(1.5+ao*2.2),1,3)).astype(int); v[face&solid&~ins2&(head<.02)]=np.asarray(PAT,np.uint8)[smooth][face&solid&~ins2&(head<.02)]
eye=(hf>1.2)&(np.abs(hx-.62)<.42); fc(eye&(np.abs(w-2.84)<.13),PAT[2]); fc((np.abs(hx-.62)<.12)&(hf>1.2)&(np.abs(w-2.84)<.13),LINE); fc(eye&(np.abs(w-3.04)<.06),PAT[5]); fc((hx<.45)&(np.abs(w-1.24-.4*hx**2)<.06)&(hf>1.3),LINE); fc((np.abs(hx-.66)<.5)&(np.abs(w-3.40+.35*np.clip(hx-.5,0,1))<.06)&(hf>1.2),PAT[4]); fc((np.abs(hx-.2)<.1)&(np.abs(w-1.92)<.06)&(hf>1.5),LINE)
cw=np.arctan2(X/2.15,(hf+.15)/2.3); fc((np.abs(wc-4.4)<.36)&(np.abs(e-1)<.24)&(hf>-.6)&(((cw*11/np.pi)%1)<.66)&(w>3.4)&(band<.01),GLASS)
# writing on the tablet
F5={'J':['..#','..#','..#','#.#','.#.'],'U':['#.#','#.#','#.#','#.#','###'],'L':['#..','#..','#..','#..','###'],'Y':['#.#','#.#','.#.','.#.','.#.'],'I':['#','#','#','#','#'],'V':['#.#','#.#','#.#','#.#','.#.'],'M':['#.#','###','###','#.#','#.#'],'D':['##.','#.#','#.#','#.#','##.'],'C':['###','#..','#..','#..','###'],'X':['#.#','#.#','.#.','#.#','#.#'],' ':['.']*5}
fc((tab<0)&(tn>.1),PAT[2])
for word,zt in(('JULY',2.9),('IV',1.55),('MDCC',.2),('LXXVI',-1.15)):
    rows=['.'.join(F5[ch][i] for ch in word) for i in range(5)]; g=np.array([[ch=='#' for ch in r_] for r_ in rows]); W_=g.shape[1]; px=.2; iu=np.floor(X*S).astype(int)-(int(round(5.17*S))-W_//2); iv=np.floor((zt-tz)/.2).astype(int)
    ok=(iu>=0)&(iu<W_)&(iv>=0)&(iv<5)&(tn>.0); fc(ok&g[np.clip(iv,0,4),np.clip(iu,0,W_-1)]&(tab<0),PAT[7])
fc((tab<0)&(tn>.1)&(np.maximum(np.abs(tu)-1.82,np.abs(tz)-3.35)>0),PAT[1])
# ---------------- Eiffel's frame and the double stair
hol=hollow; r2=np.hypot(X,fr); leg_=ip([0,26,33],[2.1,1.15,1.0]); A=np.maximum(np.abs(X),np.abs(fr)); B=np.minimum(np.abs(X),np.abs(fr)); T=np.where(np.abs(fr)>=np.abs(X),X,fr); per=3.0; k=(z%per)/per
g=(z<26.5)&(np.abs(A-leg_)<.2)&((B>leg_-.2)|((z%per)<.35)|(np.abs(T-leg_*(2*k-1))<.22)); v[hol&g]=IRON
bar=(z<27)&((z%per)<.35)&((np.abs(np.abs(X)-leg_)<.2)|(np.abs(np.abs(fr)-leg_)<.2)); v[hol&bar]=IRON; ribs=(ins2&~er(ins2,1,0)|inner)&((z%1.5)<.3)&(z>.6); v[ribs]=IRON2
a=np.arctan2(fr,X)/(2*np.pi); dd=np.abs((a*2-z/1.5)%1-.5); st=hol&(z<30.6)&((r2<.21)|((r2<.98)&(dd<.10))); v[st]=STAIR
v[hol&(np.abs(z-32.1)<.2)&(w>2)]=FLOOR; v[hol&(r2<.25)&(z>30)&(z<32.2)]=STAIR; v[hol&(np.abs(z-34.2)<.15)&(r2<.5)]=LAMP
ladder=hol&(np.hypot(X-ip([24,31,37],[-3.0,-4.75,-4.85]),fr-ip([24,31.5,31.51,37],[-.3,-.3,.3,.6]))<.24)&(z>24); v[ladder]=IRON2
for h in np.arange(2.9,26,3): v[hol&(np.abs(z-h)<.1)&(np.abs(A-leg_)<.12)&(B<.12)]=LAMP   # they hang from the frame
# ================================================================ people
COAT=[C(c) for c in(0,320,1,2,180,503,10022,219,123,3)]; PANT=[C(c) for c in(0,8,112,28)]; SKIN=[C(c) for c in(78,371,422)]; HAIR=[C(c) for c in(308,70,19)]; cnt=0
def person(x,y,h):
    global cnt
    i,j,k=ci(x),ci(y),ck(h)
    if not(3<i<N-3 and 3<j<N-3) or V[i-1:i+3,j-1:j+2,k:k+24].any() or (V[i:i+2,j,k-1]==0).any(): return
    c=R(COAT); V[i:i+2,j,k:k+10]=R(PANT); V[i:i+2,j,k+10:k+18]=c; V[i:i+2,j,k+18:k+21]=R(SKIN); V[i:i+2,j,k+21:k+22]=R(HAIR); cnt+=1
for _ in range(650): t=rng.random()*6.283; q=rng.uniform(14,41); person(q*np.cos(t),q*np.sin(t),9.0)
for _ in range(150): q=rng.uniform(-8,8); o=rng.uniform(6.9,7.7)*rng.choice([-1,1]); person(*((q,o) if rng.random()<.5 else (o,q)),43.8)
for h in FL[:-1]:
    for _ in range(34): person(rng.uniform(-12,12),rng.uniform(-12,12),h+.4)
for _ in range(500): person(rng.uniform(-34,34),rng.uniform(-34,34),R([.4,4.8]))
for _ in range(60): person(rng.uniform(-1.6,1.6),rng.uniform(-2,1.6),Z0+32.3)
print('people',cnt,'state of rng',rng.bit_generator.state['state']['state']%10**9)
V.transpose(2,1,0).tofile('v.raw'); json.dump(dict(pal=PAL,dim=[N,N,NZ],o=[-N//2,-N//2]),open('meta.json','w')); print('cells',int((V>0).sum()),'colours',len(PAL)-1,[np.argwhere(V.any(a))[[0,-1],0].tolist() for a in((1,2),(0,2),(0,1))])
