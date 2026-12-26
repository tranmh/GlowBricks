# boden: 23 x 23 m around the dragon, 16 cells a metre: ground, both ways of the track, the timber hut into which the upper one leads, stones and dry bushes. gleis: the piece of track in front, finer (40), so that it can be seen from near.
# The upper track behind the dragon is straight for the train (see zug.py): height AH0 at x=-12, AS more a metre. Names in umland.json
from figur import *
from track import *
SX=16; OX,OY=-13.,-9.5; N=368; v=Vol(SX,OX,OX+23,OY,OY+23,-.1,6.4); B=v.V; ix=np.arange(N)[:,None]+np.zeros((1,N),int); iy=ix.T; x=v.X[:,:,0]+0*ix; y=v.Y[:,:,0]+0*iy; G0=4
MULCH=[C(308),C(423),C(308),C(423),C(70)]; GRASS=[C(330),C(28),C(330),C(378)]; PATH=[C(503),C(71),C(503),C(151)]; TIMBER=[C(423),C(308),C(423)]; BLACK=C(0); STEEL=C(8); RAIL=C(72); STONE=[C(71),C(503),C(7),C(503)]; WARM=C(18,.8,'#ffb95e'); PANE=C(272); SHING=[C(28),C(28),C(86),C(28)]
r=np.hypot(x,y); wob=.7*(noise(x*.6,y*.6,0,3)-.5); path=(y+.12*x<-7.6+wob)|((np.abs(y-8.3-wob*.6)<1.1)&(x>-6.5)); mul=(r<4.6+2.2*wob)
c=np.where(path,pick(PATH,hsh(ix//2,(iy+ix//2%2)//2,1)),np.where(mul,pick(MULCH,hsh(ix//2,iy,2)),pick(GRASS,hsh(ix//5,iy,3)))); B[:,:,0:3]=C(28); B[:,:,3]=c
lift=np.where(path|(r<2.1),0,(np.clip(r-2.0,0,2)*3.2*noise(x*.55,y*.55,0,9)).astype(int)); lift[np.abs(y+.12*x+7.6)<.8]=0
# where story.mjs puts rock, trees, visitors and the front track the ground is level and bare
gx,gy=x-2.25,y+5.05; ga=np.radians(25); gu,gw=gx*np.cos(ga)+gy*np.sin(ga),-gx*np.sin(ga)+gy*np.cos(ga)
bare=((x<-7.3)&(y>6.0))|((x<-11.2)&(y>.5)&(y<8.3))|((np.abs(gu)<FL/2+.05)&(np.abs(gw)<.95))
for px,py,q in((4.5,1.4,2.2),(-2.6,-.9,.6),(3.5,-1.5,.5),(-6.3,1.9,.95),(-3.6,-2.7,.85),(-2.2,8.7,.5)): bare|=np.hypot(x-px,y-py)<q
bare|=(x>6.1)&(x<8.9)&(np.abs(y+6.05)<.6)
lift[bare]=0
for z in range(6): m=lift>z; B[:,:,4+z][m]=c[m]
top=lambda i,j:int(np.where(B[i,j]>0)[0][-1])+1
# ---- track: two rails on a spine with struts, on bents of timber
way=lambda P:np.concatenate([p for p in P]); T=[]
def lay(W,step=.5,posts=2.0,skip=None):            # W: points along the middle of the track with heights (top of the rails)
    D=np.r_[0,np.cumsum(np.linalg.norm(np.diff(W[:,:2],axis=0),axis=1))]; s=np.arange(0,D[-1],.02); X_,Y_,H_=[np.interp(s,D,W[:,k]) for k in range(3)]; tx,ty=np.gradient(X_),np.gradient(Y_); l=np.hypot(tx,ty); nx,ny=ty/l,-tx/l
    def cell(k,o): return int((X_[k]+o*nx[k]-OX)*SX),int((Y_[k]+o*ny[k]-OY)*SX)
    def dot(k,o,h0,h1,c,w=2,empty=False):
        i,j=cell(k,o); 
        if not(1<i<N-3 and 1<j<N-3): return
        e=B[i-(w-1)//2:i+w//2+1,j-(w-1)//2:j+w//2+1,int((H_[k]+h0)*40+4):int((H_[k]+h1)*40+4)]
        if empty: e[e==0]=c
        else: e[:]=c
    for k in range(len(s)):
        if skip and skip(X_[k],Y_[k]): continue
        for o in(-.5,.5): dot(k,o,-.10,0,RAIL)
        dot(k,0,-.42,-.30,STEEL,3)
        q=(s[k]%step)/step
        if q<.18:
            for o in np.arange(-.5,.51,.05): dot(k,o,-.18,-.10,STEEL,1)
            for o in np.arange(-.5,.51,.05): dot(k,o,-.32+.20*abs(o)/.5,-.12,STEEL,1,True)
        for o in(-1,1): u=abs(2*q-1); dot(k,o*(.12+.36*u),-.34+.20*u,-.24+.20*u,STEEL,1,True)
    for t in np.arange(.9,s[-1],posts):
        k=int(t/.02)
        if skip and skip(X_[k],Y_[k]): continue
        for o in np.arange(-.75,.76,.05):
            for kk in range(max(0,k-5),min(len(s),k+6),5): dot(kk,o,-.60,-.42,TIMBER[0],1,True)
        for o in(-.62,.62):
            i,j=cell(k,o)
            if not(2<i<N-4 and 2<j<N-4): continue
            z1=int((H_[k]-.42)*40+4); w=B[i-1:i+2,j-1:j+2,3:z1]; w[(w==0)|(np.arange(3,z1)<12)]=TIMBER[1]
        i0,j0=cell(k,-.62); i1,j1=cell(k,.62); zt=int((H_[k]-.6)*40+4)
        for u in np.linspace(0,1,60) if zt>70 else []:
            for a,b in((0,1),(1,0)): i,j=int(i0+(i1-i0)*u+.5),int(j0+(j1-j0)*u+.5); z=int(14+(zt-22)*(u if a==0 else 1-u)); w=B[i:i+2,j:j+2,z:z+6]; w[w==0]=TIMBER[0]
lay(LOW,skip=lambda a,b:abs((a-FC[0])*FD[0]+(b-FC[1])*FD[1])<FL/2 and b<-2.); lay(UPPER)
# ---- the hut: two storeys of dark timber, shingles, a gate for the track on its right end
def hut(x0,x1,y0,y1,h1):
    b=lambda *a,**k:v.box(*a,**k)
    for a,q in((x0,y0),(x0,y1-.12)): b(x0,x1,q,q+.12,0,h1,TIMBER[0])
    for a in(x0,x1-.12): b(a,a+.12,y0,y1,0,h1,TIMBER[0])
    b(x0,x1,y0,y1,2.72,2.88,C(70)); b(x0,x1,y0,y1,0,.1,C(503))
    for a in np.arange(x0,x1+.01,(x1-x0)/6): b(a-.1,a+.1,y0-.12,y0+.06,0,h1,TIMBER[1])
    for h in(0,1.0,2.7,3.2,h1-.12): b(x0-.05,x1+.05,y0-.12,y0+.02,h,h+.14,TIMBER[1])
    w=(x1-x0)/6
    for i in range(6):
        for h0,h2 in((1.14,2.5),(3.34,h1-.2)):
            a=x0+i*w; b(a+.16,a+w-.16,y0-.02,y0+.10,h0,h2,WARM if (i*7+int(h0))%3 else PANE); b(a+w/2-.05,a+w/2+.05,y0-.08,y0+.06,h0,h2,TIMBER[1]); b(a+.1,a+w-.1,y0-.08,y0+.06,(h0+h2)/2-.04,(h0+h2)/2+.04,TIMBER[1])
    X,Y,H=v.X,v.Y,v.H; ym=(y0+y1)/2; hw_=(y1-y0)/2+.55; rise=.62; d=hw_-np.abs(Y-ym); t=h1-.30+rise*d; m=(d>0)&(X>x0-.55)&(X<x1+.55)&(H<t)&(H>t-.24); q=np.nonzero(np.broadcast_to(m,B.shape)); row=np.floor(d.ravel()[q[1]]/.30).astype(int); k=pick(SHING,hsh((q[0]+row*3)//3,row,5)); B[q]=k
    for a in(x0,x1-.12): m=(X>a)&(X<a+.12)&(H>=h1-.1)&(H<t-.1)&(d>.5); v.put(m,TIMBER[0],empty=True)
    for a in(-.2,.2): m=(np.abs(Y-ym-a)<.09)&(X>x0)&(X<x1)&(H<h1+rise*(hw_-.3)-.35)&(H>h1+.4)&(np.floor((X-x0)/1.5-.5)!=np.floor((X-x0)/1.5-.4)); v.put(m,TIMBER[1],empty=True)
    for i in range(0,6): m=(np.abs(X-(x0+(i+.5)*w))<.08)&(np.abs(Y-ym)<.09)&(H>2.8)&(H<h1+rise*hw_-.5); v.put(m,TIMBER[1],empty=True)
hut(HX0,HX1,HY0,HY1,HH)
g=(v.X>HX1-.2)&(v.X<HX1+.05)&(np.abs(v.Y-GATE[1])<1.0)&(v.H>GATE[2]-.55)&(v.H<GATE[2]+1.15); v.put(g,0); lay(UPPER[-26:],posts=9)
# a roof of sheet metal over the front of the hut, on posts
for i in range(int((HX0-.2-OX)*SX),int((HX1-1.2-OX)*SX)):
    for j in range(int((HY0-1.55-OY)*SX),int((HY0-.05-OY)*SX)): z=int((2.45+.28*((j+.5)/SX+OY-(HY0-1.55)))*40+4); B[i,j,z:z+4][B[i,j,z:z+4]==0]=C(71) if i%5<3 else C(72)
for a in np.linspace(HX0,HX1-1.5,5): v.box(a-.07,a+.07,HY0-1.5,HY0-1.36,0,2.5,TIMBER[1])
v.box(HX0-.1,HX1-1.4,HY0-1.5,HY0-1.36,2.36,2.5,TIMBER[1])
# ---- stones, dry bushes, lamps
tr=np.minimum(lines(x,y,[LOW[:,:2]]),lines(x,y,[UPPER[:,:2]])); busy=(tr<1.15)|((x>HX0-.9)&(x<HX1+.9)&(y>HY0-1.9))|path|(r<2.0)|bare
def stone(px,py,rx_,ry,h,seed):
    i=int((px-OX)*SX); j=int((py-OY)*SX)
    if busy[i,j]: return
    e=np.s_[max(0,i-24):i+24,max(0,j-24):j+24]; a,b=x[e]-px,y[e]-py; n=.34*(noise(x[e]*2.6,y[e]*2.6,0,seed)-.5)
    for z in range(3,4+int(h*40)): t=(z-3)/(h*40+1); m=((np.abs(a/rx_)**2.4+np.abs(b/ry)**2.4)<(1-t**2.4)+n)&(tr[e]>.95); w=B[e][:,:,z]; m&=~bare[e]; w[m]=pick(STONE,noise(x[e]*4,y[e]*4,z/12,seed+4))[m]
    busy[e]|=(np.abs(a)<rx_)&(np.abs(b)<ry)
rg=np.random.default_rng(21)
for px,py,a,b,h in((-1.9,-3.1,.62,.42,.34),(-.7,-3.7,.55,.40,.30),(-2.9,-2.2,.45,.38,.40),(.6,-3.3,.48,.36,.26),(-3.5,-3.6,.6,.45,.42),(-4.2,-1.2,.5,.4,.5),(1.6,-2.7,.42,.33,.30),(4.6,-1.5,.6,.5,.5),(5.6,.4,.7,.5,.62),(-5.4,1.4,.8,.6,.8),(-3.2,2.1,.5,.4,.45),(6.6,-1.0,.5,.4,.4)): stone(px,py,a,b,h,int(rg.integers(99)))
DRY=([C(28),C(423),C(335)],[C(423),C(70),C(28)],[C(330),C(28),C(330)],[C(288),C(378),C(330)]); nb=0
for _ in range(260):
    px,py=rg.uniform(-11.5,10),rg.uniform(-7,13); i=int((px-OX)*SX); j=int((py-OY)*SX); R_=rg.uniform(.18,.42); h=R_*rg.uniform(1.2,2.); q=int(R_*SX)+3; e=np.s_[max(0,i-q):i+q,max(0,j-q):j+q]
    if busy[e].any(): continue
    k=DRY[int(rg.integers(4))]; d=np.hypot(x[e]-px,y[e]-py); z0=3; n=int(h*40)
    for z in range(z0,z0+n+4): t=(z-z0)/(n+4); m=(d<R_*(1.0 if t<.45 else np.sqrt(max(.02,1-((t-.45)/.56)**2)))+.10*(noise(x[e]*7,y[e]*7,z/5,nb)-.5)); m&=~bare[e]; w=B[e][:,:,z]; m&=(w==0)|(z<8); w[m]=pick(k,hsh(ix[e]//2,iy[e]//2,z//3+nb))[m]
    busy[e]=True; nb+=1
print('bushes',nb)
for px,py in((-6.6,-8.5),(7.4,-4.6),(-5.9,7.1),(7.0,.7)):
    i,j=int((px-OX)*SX),int((py-OY)*SX); B[i-1:i+3,j-1:j+3,3:6]=BLACK; B[i:i+2,j:j+2,3:104]=BLACK; B[i-1:i+3,j-1:j+3,100:104]=BLACK; B[i-1:i+3,j-1:j+3,104:114]=C(18,1,'#ffc070'); B[i-1:i+3,j-1:j+3,114:117]=BLACK; B[i:i+2,j:j+2,117:121]=BLACK
v.V=B[:,:,:np.where(B.any((0,1)))[0][-1]+1]; save('boden',v)
# ================================================================ gleis: along its own x axis, middle at 0; the story turns it
v=Vol(40,-FL/2,FL/2,-.8,.8,0,FH+.02); X,Y,H=v.X,v.Y,v.H
n=lambda f:np.where(noise(X*5,Y*9,H*9,3)<f,C(0),C(8)); u=np.abs(((X/.6)%1)*2-1)
v.put((H<FH-.26)&(H>FH-.62)&(np.abs(np.abs(Y)-.10)<.03)&(np.abs((H-(FH-.60))/.34-u)<.13),C(0))
v.put((np.abs(Y)<.13)&(np.abs(H-(FH-.60))<.05),C(8)); v.put((np.abs(Y)<.13)&(np.abs(H-(FH-.27))<.05),C(8))
for a in np.arange(-FL/2+.15,FL/2,.6): v.put((np.abs(X-a)<.045)&(np.abs(Y)<.52)&(H>FH-.32)&(H<FH-.12),C(8)); v.put((np.abs(X-a)<.045)&(np.abs(H-(FH-.60)-(np.abs(Y)-.1)*1.05)<.06)&(np.abs(Y)<.5),C(0),empty=True)
for s in(-1,1): v.put((Y-s*.5)**2+(H-(FH-.062))**2<.062**2,np.where(H>FH-.05,C(72),np.where(H>FH-.09,C(8),C(0))))
for a in np.arange(-FL/2+.6,FL/2,1.2):
    for s in(-1,1): v.put((np.abs(X-a)<.05)&(np.abs(Y-s*(.10+.42*(1-H/(FH-.6))))<.06)&(H<FH-.58),C(8),empty=True); v.put((np.abs(X-a)<.11)&(np.abs(Y-s*.52)<.12)&(H<.03),C(0))
save('gleis',v)
# ================================================================ visitors, each group a build of its own
def group(name,x0,x1,y0,y1,l):
    v=Vol(24,x0,x1,y0,y1,0,2.4)
    for q in l: figure(v,*q[:2],0.,**q[2])
    save(name,v)
k=lambda **a:a
group('leute-links',-5.5,-1.5,-9.4,-7.6,[(-4.6,-8.6,k(turn=180,coat=1,pant=0,hat=14)),(-4.0,-8.4,k(turn=180,size=1.15,coat=4,pant=272,hat=15,arms=1)),(-3.3,-8.7,k(turn=180,coat=3,pant=0,hair=70,scarf=15)),(-2.4,-8.5,k(turn=180,size=1.3,coat=14,pant=272,hat=4,arms=2))])
group('leute-rechts',5.8,9.0,-7.2,-5.0,[(6.8,-6.1,k(turn=180,coat=28,pant=0,hair=308,extra='rucksack')),(7.5,-5.9,k(turn=180,size=1.2,coat=5,pant=22,hat=15,scarf=4,arms=1)),(8.2,-6.2,k(turn=180,coat=2,pant=272,hat=0))])
group('leute-hinten',-5.2,-2.4,7.4,9.2,[(-4.6,8.2,k(turn=90,coat=15,pant=272,hat=4,scarf=4)),(-3.9,8.5,k(turn=90,coat=320,pant=0,hair=19)),(-3.1,8.1,k(turn=90,size=1.25,coat=25,pant=0,hat=3))])
names('umland.json')
