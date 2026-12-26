# What stands around the ride; nothing here is counted. feld-1 to feld-4: 23 x 23 m of ground with the round platform, gravel, the low fence with its line of light, shrubs (11 cells a metre); kies: gravel, two pale lamps and two upright stones behind the fence in front (22);
# balken: 11.6 m of the high beam of the monorail with a column (11); huette: hut with moss on its roof (11); haus: yellow and blue house with a turret (8.8); ferne: everything farther away (2.2); leute-l, leute-r: visitors (24);
# kahl-1, kahl-2: bare trees (14); tanne: a dark fir (9); weiss: a fir dusted white with small lamps, as in the photo (22)
from plan import *
from figur import figure
rg=np.random.default_rng(1999); D=128/11
CONC=[C(71),C(71),C(503),C(71)]; KERB=C(378); STONE=[C(71),C(72),C(503),C(71),C(151),C(8)]; PAVE=[C(503),C(503),C(151),C(503)]; MULCH=[C(308),C(423),C(308),C(70)]; GRASS=[C(330),C(28),C(330),C(2)]; PINE=([C(288),C(2),C(288)],[C(288),C(2),C(288),C(288)],[C(288),C(378),C(2)]); WOOD=[C(70),C(308),C(70)]; LEDL=C(18,1,'#ffab45'); BARK=C(423); LED=C(18,1,'#ffce80')
v=Vol(11,-D,D,-D,D,-8/110,3.6); B=v.V; ix=np.arange(256)[:,None]+np.zeros((1,256),int); iy=ix.T; x=v.X[:,:,0]+0*ix; y=v.Y[:,:,0]+0*iy; r=np.hypot(x,y); an=np.arctan2(y,x)
W_=7.92; inside=(np.abs(x)<W_)&(y>-FENCE)&((y<0)|(r<W_)); edge=np.where(y<0,np.abs(x),r)-W_; edge=np.where(y<-FENCE,9,edge)
c=pick(PAVE,hsh((ix+iy//4%2*3)//6,iy//4,3)); back=(y>0)&(r>8.4)&(r<11.5)|(np.abs(x)>8.4)&(y>-7)&(np.abs(x)<11); path=(np.abs(y-11.0+.05*x)<.0)
n=noise(x*.8,y*.8,0,4); c[back]=pick(MULCH,hsh(ix//2,iy,2))[back]; k=back&(n>.55); c[k]=pick(GRASS,hsh(ix//4,iy,7))[k]; far=(r>=11.5)&(y>-7); c[far]=pick(GRASS,hsh(ix//4,iy,7))[far]
c[inside]=pick(STONE,hsh(ix,iy//2,5))[inside]; disc=r<PLATE; c[disc]=pick(CONC,noise(x*1.7,y*1.7,0,5))[disc]; j=disc&((np.abs((an/(2*np.pi)*16)%1-.5)*2*np.pi/16*r<.05)|(np.abs(r-3.0)<.045)); c[j]=C(72)
B[:,:,0]=C(71); B[:,:,1]=c; kb=(r<PLATE)&(r>PLATE-.26); B[:,:,1][kb]=C(71); B[:,:,2][kb]=KERB; B[:,:,3][kb&(r>PLATE-.17)]=KERB
up=inside&~disc&(hsh(ix,iy,9)>.62)&(y>-5.0); B[:,:,2][up]=c[up]; up=back&(hsh(ix,iy,8)>.7)&(np.hypot(x+3.3,y-8.8)>.8)&~((np.abs(x+4.2)<3.2)&(np.abs(y-11.6)<3.2)); B[:,:,2][up]=c[up]
# ---- the low fence around the ride, with a line of light on its inner side; a gate on the right
L=lambda h:2+int(np.floor(h*27.5+.5)); arc=np.where(y<0,y*11,an*W_*11); gate=(x>0)&(np.abs(y+2.4)<.75); f=(edge>=0)&(edge<.10)&~gate; e2=(edge>-.10)&(edge<0)&~gate; f&=(y>-FENCE+.35); e2&=(y>-FENCE+.35)
for z in range(1,L(1.05)): m=f&(np.floor(arc)%3<2)|(f if L(.2)<=z<L(.3) or L(.78)<=z<L(.90) else f&False); B[:,:,z][m]=pick(WOOD,hsh(np.floor(arc/3).astype(int),3))[m]
m=e2; B[:,:,L(.78)][m]=C(8); B[:,:,L(.78)+1][m]=LEDL; B[:,:,L(.78)+2][m]=LEDL; m=e2&(np.floor(arc)%16<2); B[:,:,1:L(.78)][m]=C(8)
for q in(-3.2,-1.6): a,b=int((W_+.05+D)*11),int((q+D)*11); B[a-1:a+2,b-1:b+2,1:L(1.45)]=C(308); B[a-1:a+2,b-1:b+2,L(1.45):L(1.6)]=LED; B[a-1:a+2,b-1:b+2,L(1.6):L(1.66)]=C(72)
# ---- dark pines and shrubs
busy=np.zeros(r.shape,bool); busy|=(edge>-.35)&(edge<.35)|disc|(r<8.3)&~((np.abs(np.abs(x)-6.75)<1.0)&(np.abs(y+7.0)<1.1)); busy|=(np.hypot((x+4.4)/1.3,y-11.6)<2.6)|(y<-8.7)|(gate&(x>7))|((x>7.9)&(np.abs(y+2.4)<1.2))
for px,py,q in((-3.3,8.8,.8),(-10.1,-2.6,1.45),(.9,9.9,1.05),(9.9,7.,1.45)): busy|=np.hypot(x-px,y-py)<q
def bush(px,py,rad,h,k,seed):
    i,j=int((px+D)*11),int((py+D)*11); q=int(rad*11)+3
    if i<q or j<q or i+q>255 or j+q>255 or i//128!=(i-q)//128 or i//128!=(i+q)//128 or j//128!=(j-q)//128 or j//128!=(j+q)//128: return 0
    e=np.s_[i-q:i+q,j-q:j+q]; d=np.hypot(x[e]-px,y[e]-py)
    if (busy[e]&(d<rad)).any(): return 0
    for z in range(2,2+int(h*27.5)):
        t=(z-2)/(h*27.5); rr=rad*(.75+.25*t/.35 if t<.35 else np.sqrt(max(.02,1-((t-.35)/.66)**2))); m=(d<rr+.34*(noise(x[e]*3.4,y[e]*3.4,z/6,seed)-.5))&(B[e][:,:,z]==0); B[e][:,:,z][m]=pick(k,hsh(ix[e]//2,iy[e]//2,z//2+seed))[m]
    busy[e]|=d<rad*.8; return 1
nb=bush(-6.75,-7.0,.85,1.35,PINE[2],1)+bush(6.8,-7.0,.8,1.25,PINE[1],2)
for _ in range(900): R_=rg.uniform(.4,1.05); nb+=bush(rg.uniform(-11.2,11.2),rg.uniform(-6.5,11.2),R_,R_*rg.uniform(1.2,2.3),PINE[int(rg.integers(3))],int(rg.integers(99)))
print('shrubs',nb)
v.V=B[:,:,:np.where(B.any((0,1)))[0][-1]+1]; save('feld',v,grid=128)
# ================================================================ kies
v=Vol(22,-64/22,64/22,-FENCE+.12,-FENCE+2.94,0,1.5); B=v.V; nx,ny=B.shape[:2]; ix=np.arange(nx)[:,None]+np.zeros((1,ny),int); iy=np.arange(ny)[None,:]+np.zeros((nx,1),int); X,Y=v.X[:,:,0]+0*ix,v.Y[:,:,0]+0*iy
SEED=rg.uniform(0,1,(900,4)); best=np.full(X.shape,9.); own=np.zeros(X.shape,int)
for k,(a,b,s,_) in enumerate(SEED): d=np.hypot(X-(v.o[0]+a*nx/22),Y-(v.o[1]+b*ny/22))/(.7+.6*s); m=d<best; best[m]=d[m]; own[m]=k
hh=(1+4*SEED[own,3]).astype(int); hh=np.where(best<.055,hh+1,np.where(best<.085,hh,1)); col=pick(STONE,hsh(own,3)); keep=np.hypot(X,Y)>PLATE+.15
for z in range(7): m=(hh>z)&keep; B[:,:,z][m]=np.where(z==0,C(72),col)[m]
def lamp(px,py):                                   # an egg of milky glass on a dark foot
    w=v.sub(px-.4,px+.4,py-.4,py+.4,0,1.2); d=np.hypot(w.X-px,w.Y-py); w.put((d<.12)&(w.H<.16),C(8)); w.put((d/.21)**2+((w.H-.50)/.38)**2<1,C(78,.75,'#ffe2b0'))
def rock(px,py,h,s,seed):
    for z in range(int(h*55)): t=z/(h*55); q=s*(1-.55*t**2)*(1-.9*max(0,t-.85)/.15*.8); m=(np.abs(X-px-.06*np.sin(t*4))/1.15<q*(.8+.4*noise(Y*6,t*4,0,seed)))&(np.abs(Y-py)<q*(.8+.4*noise(X*6,t*4,0,seed+1))); B[:,:,z][m]=pick([C(15),C(151),C(15),C(72),C(15)],noise(X*5+t*9,Y*5,t*11,seed))[m]
lamp(.1,-7.55); lamp(-2.35,-7.5); rock(-.72,-7.35,1.15,.13,3); rock(1.75,-7.3,.85,.15,8)
v.V=B[:,:,:np.where(B.any((0,1)))[0][-1]+1]; save('kies',v)
# ================================================================ the beam of the monorail: dark green steel; along x from 0, a column at its beginning
BL=128/11; BH=4.15; BT=5.0; v=Vol(11,0,BL,-6/11,6/11,0,5.12); X,Y,H=v.X,v.Y,v.H; a=np.abs(Y); v.put((a<.30)&(H>BH)&(H<BT)&~((a<.16)&(H>BH+.12)&(H<BT-.12)),C(288)); v.put((a<.42)&((H>BH)&(H<BH+.10)|(H>BT-.10)&(H<BT)),C(378)); v.put((a<.10)&(H>=BT)&(H<BT+.07),C(8)); v.put((a<.38)&(a>.25)&(np.abs(X%1.6-.8)<.05)&(H>BH+.1)&(H<BT-.1),C(2))
q=np.abs(X-.5); v.put((q<.24)&(a<.24)&(H<=BH)&~((q<.12)&(a<.12)&(H>.4)&(H<BH-.3)),C(288)); v.put((q<.4)&(a<.4)&(H<.12),C(71)); v.put((q<.36)&(a<.42)&(H>BH-.2)&(H<=BH),C(288)); save('balken',v)
# ================================================================ the hut
v=Vol(11,-2.9,2.9,-2.4,2.4,0,4.0); X,Y,H=v.X,v.Y,v.H; b=v.box; T=[C(308),C(70),C(308)]; wall=(np.abs(X)<2.2)&(np.abs(Y)<1.6)&~((np.abs(X)<2.0)&(np.abs(Y)<1.4))&(H<2.3); v.put(wall,np.where(np.floor(H*27.5)%6<1,C(423),C(308)))
b(-1.7,1.7,-1.65,-1.35,1.0,2.0,C(18,.8,'#ffbf6a')); [b(q-.05,q+.05,-1.72,-1.35,.9,2.1,C(70)) for q in(-1.7,-.6,.6,1.7)]; b(-1.8,1.8,-1.85,-1.35,.9,1.0,C(70)); b(-1.8,1.8,-1.72,-1.35,2.0,2.12,C(70))
d=2.35-np.abs(Y); t=2.05+.72*d; m=(d>0)&(np.abs(X)<2.75)&(H<t)&(H>t-.26); row=np.floor(d/.26).astype(int); MOSS=[C(330),C(330),C(28)]; q=np.nonzero(np.broadcast_to(m,v.V.shape)); v.V[q]=np.where((d/.26).ravel()[q[1]]%1<.3,C(86),pick(MOSS,hsh((q[0]+row.ravel()[q[1]]*2)//3,row.ravel()[q[1]],5)))
v.put((np.abs(np.abs(X)-2.1)<.1)&(np.abs(Y)<1.6)&(H>=2.25)&(H<t-.2),C(308),empty=True); [v.put((np.abs(X-q)<.08)&(np.abs(Y)<.1)&(H<3.6)&(H>2.2),C(308),empty=True) for q in(-1.,0,1.)]; b(-2.2,2.2,-.1,.1,2.2,2.3,C(308)); b(-1.0,1.0,-2.45,-2.3,2.02,2.42,C(70)); b(-.9,.9,-2.5,-2.4,2.1,2.34,C(14)); save('huette',v)
# ================================================================ the yellow and blue house with a turret and two flags
v=Vol(8.8,-5.6,5.6,-4,4,0,11.4); X,Y,H=v.X,v.Y,v.H; b=v.box; ins=(np.abs(X)<4.8)&(np.abs(Y)<3.1); wl=ins&~((np.abs(X)<4.5)&(np.abs(Y)<2.8))&(H<5.2); v.put(wl,C(226)); v.put(wl&(H<2.4),C(73)); v.put(wl&(np.abs(H-2.45)<.12),C(15)); v.put(ins&(H>5.0)&(H<5.2),C(70))
for i in range(5):
    q=-3.8+i*1.9
    for h in(.9,3.2): b(q-.5,q+.5,-3.2,-2.75,h-.1,h+1.4,C(15)); b(q-.38,q+.38,-3.25,-2.75,h,h+1.3,C(18,.7,'#ffcf8a') if (i*3+int(h))%4 else C(272)); b(q-.05,q+.05,-3.3,-2.75,h,h+1.3,C(15))
d=3.8-np.abs(Y); t=4.75+.85*d; v.put((d>0)&(np.abs(X)<5.3)&(H<t)&(H>t-.45),C(128)); v.put((np.abs(np.abs(X)-4.65)<.17)&(np.abs(Y)<3)&(H>5.1)&(H<t-.3),C(226),empty=True); [v.put((np.abs(X-q)<.1)&(np.abs(Y)<.15)&(H>5.1)&(H<t-.2),C(70),empty=True) for q in(-2.5,0,2.5)]
rr=np.hypot(X-1.2,Y+.6); v.put((rr<1.35)&(rr>1.0)&(H>4.8)&(H<8.9),C(92)); v.put((rr<1.4)&(np.abs(H-8.0)<.55)&(rr>1.0)&(np.abs((np.arctan2(Y+.6,X-1.2)/(2*np.pi)*8)%1-.5)<.22),C(18,.7,'#ffcf8a')); v.put((rr<1.6)&(H>8.8)&(H<9.0),C(15)); v.put((rr<1.5*(1-(H-9.0)/1.5))&(H>=9.0)&(H<10.5),C(128)); 
for q,cc in((-3.9,C(4)),(4.0,C(1))): b(q-.06,q+.06,-.06,.06,7.6,10.9,C(151)); [b(q,q+1.1,-.06,.06,9.7+k*.35,10.05+k*.35,e) for k,e in enumerate((cc,C(15),C(14)))]
save('haus',v)
# ================================================================ far away: 58 x 58 m, 20 cells of the scene each
S2=2.2; N=128; v=Vol(S2,-N/2/S2,N/2/S2,-N/2/S2,N/2/S2,-20/110,15); B=v.V; ix=np.arange(N)[:,None]+np.zeros((1,N),int); iy=ix.T; x=v.X[:,:,0]+0*ix; y=v.Y[:,:,0]+0*iy; hole=(np.abs(x)<D-.3)&(np.abs(y)<D-.3); path=(np.abs(y+15)<4.2)|(np.abs(x-17-2*np.sin(y*.2))<1.6)|(np.abs(y-17.5)<1.3); B[:,:,0]=np.where(path,pick(PAVE,hsh(ix,iy,3)),pick(GRASS,hsh(ix//4,iy,2))); B[hole]=0
ok=~hole&~path&((y>-9)|(y<-24))&~((np.abs(x-9.5)<6.3)&(np.abs(y-22)<5))&~((np.abs(x*.6-y*.8+9)<1.6)); ok&=~((np.abs(x-4)<4)&(y<18)&(y>0))&~((np.abs(x+4.4)<4)&(y>0)&(y<15.5)); nt=0
for px,py in((-13.5,14.5),(-.4,19.),(14.8,9.5),(-16.5,3.5),(15.2,-3.)): ok&=np.hypot(x-px,y-py)>2.2
for _ in range(5000):
    i,j=rg.integers(1,N-11,2); a=int(rg.integers(5,10)); e=np.s_[i:i+a,j:j+a]
    if not ok[e].all() or B[e][:,:,1:].any(): continue
    d=np.hypot(ix[e]-i-(a-1)/2,iy[e]-j-(a-1)/2)
    h=int(rg.integers(26,48)*a/8); k=PINE[0]; B[e][:,:,1:h][d<=d.min()+.1]=BARK
    for z in range(3,h): t=(z-3)/(h-3); m=(d<(a/2+.2)*(1-t)**.9*(1.12-.42*((z%7)/7))+.55); w=B[e][:,:,z]; w[m]=pick(k,hsh(ix[e]//2,iy[e]//2,z//2))[m]
    nt+=1
print('trees far away',nt); v.V=B[:,:,:np.where(B.any((0,1)))[0][-1]+1]; save('ferne',v)
# ================================================================ visitors, looking at the ride
def group(name,l):
    v=Vol(24,-2.4,2.4,-.8,.8,0,2.3)
    for px,py,o in l: figure(v,px,py,0.,turn=180,**o)
    save(name,v)
k=lambda **a:a
group('leute-l',[(-1.7,.1,k(size=1.76,coat=272,pant=0,hat=0)),(-1.0,-.1,k(size=1.15,coat=4,pant=1,hat=14,scarf=15,arms=2)),(-.3,.1,k(size=1.68,coat=28,pant=272,hair=70,scarf=4,arms=1)),(.9,.0,k(size=1.7,coat=2,pant=0,hat=15)),(1.7,.1,k(size=1.25,coat=25,pant=272,hat=3,arms=1))])
group('leute-r',[(-1.6,.0,k(size=1.7,coat=3,pant=0,hair=19,scarf=14)),(-.6,.1,k(size=1.8,coat=8,pant=272,hat=4,extra='rucksack')),(.3,-.1,k(size=1.1,coat=14,pant=1,hat=4,arms=2)),(1.3,.1,k(size=1.66,coat=320,pant=0,hair=308,scarf=15,arms=1))])
# ================================================================ trees
def line(B,p,q,w,t,c,empty=True):                  # cells along a line, one axis a step, w cells wide, t layers thick
    p,q=np.array(p,float),np.array(q,float); n=int(np.abs(q-p).max()*2)+2; cur=np.floor(p+.5).astype(int); L_=[cur.copy()]
    for g in np.floor(p+(q-p)*np.linspace(0,1,n)[:,None]+.5).astype(int):
        for a in(2,0,1):
            while cur[a]!=g[a]: cur[a]+=np.sign(g[a]-cur[a]); L_.append(cur.copy())
    o=(w-1)//2
    for i,j,k in L_:
        b=B[max(0,i-o):max(0,i-o+w),max(0,j-o):max(0,j-o+w),max(0,k):max(0,k+t)]
        if empty: b[b==0]=c
        else: b[:]=c
class Raw: pass
def raw(name,B,S,o): w=Raw(); w.V=B[:,:,:np.where(B.any((0,1)))[0][-1]+1]; w.S=S; w.o=o; save(name,w)
TWIG=[C(423),C(423),C(86)]
def bare(name,seed,n,NZ,S,trunk,first):            # a tree that forks: every branch gives two or three thinner ones
    B=np.zeros((n,n,NZ),np.uint8); r=np.random.default_rng(seed); c=n//2
    def grow(p,d,l,w,depth):
        q=p+d*np.array([1,1,2.5])*l; q[:2]=np.clip(q[:2],2,n-3); q[2]=min(q[2],NZ-5)
        if np.abs(q-p).max()<2: return
        line(B,p,q,max(1,w),4 if w>1 else 2,BARK if w>1 else TWIG[int(r.integers(3))])
        if depth==0: return
        for k in range(3 if depth>1 else 2):
            u=(.45,.72)[k-1]+r.uniform(-.1,.12) if k else 1.; e=p+(q-p)*u; a=r.uniform(0,6.283); s=r.uniform(.5,.9); f=d+s*np.array([np.cos(a),np.sin(a),r.uniform(.05,.5)]); f[2]=max(f[2],.2); f/=np.linalg.norm(f); grow(e,f,l*r.uniform(.68,.86),int(np.ceil(w*.5)) if w>1 else 1,depth-1)
    z=int(first*2.5); line(B,(c,c,0),(c+1,c,z),trunk,5,BARK); P=np.array([c+1.,c,z-4]); a0=r.uniform(0,6.283)
    for k in range(4): a=a0+k*1.571+r.normal(0,.2); s=.42 if k else .1; f=np.array([s*np.cos(a),s*np.sin(a),.75]); grow(P-np.array([0,0,k*9]),f/np.linalg.norm(f),27*r.uniform(.85,1.1),trunk-2,4)
    raw(name,B,S,(-c/S,-c/S,0))
bare('kahl-1',3,126,255,14,6,26); bare('kahl-2',8,126,255,14,5,20)
def fir(name,S,H_,Rr,seed,G1,G2,step,lamps=0,white=None):
    r_=np.random.default_rng(seed); n=2*int(Rr*S)+8; c=n//2; NZ=int(H_*S*2.5); B=np.zeros((n,n,NZ+2),np.uint8); a,b=np.ogrid[:n,:n]; d=np.hypot(a-c+.5,b-c+.5); st=int(.17*S*2.5)
    for z in range(NZ-int(.25*S)): B[:,:,z][d<max(1.2,.05*S*(1-z/NZ)+.6)]=BARK
    for z in range(int(.05*H_*S*2.5),NZ-int(.2*S)): B[:,:,z][(d<(Rr*S*.40)*(1-z/NZ)*(1-.35*((z%st)/st)))&(B[:,:,z]==0)]=G2
    h=.05*H_
    while h<H_-.07*H_:
        l=(Rr*(1-h/H_)**.85+.05*Rr)*S; k=int(6+l*.36); a0=r_.uniform(0,6.3)
        for q in range(k):
            t=a0+q*6.283/k+r_.normal(0,.14); ll=l*r_.uniform(.70,1.02); z=h*S*2.5+r_.uniform(-3,3); P=(c,c,z); Q=(c+np.cos(t)*ll,c+np.sin(t)*ll,max(3,z+r_.uniform(-.35,.25)*ll)); g=G1[int(r_.integers(len(G1)))]; line(B,P,Q,2,3,g)
            for u in np.arange(.35,1.,.13 if ll>14 else .2):
                m=[P[w]+(Q[w]-P[w])*u for w in range(3)]; s_=ll*(1.05-u)*.5+2
                for w in(-.8,.8): line(B,m,(m[0]+np.cos(t+w)*s_,m[1]+np.sin(t+w)*s_,m[2]+1.),1,3,g)
        h+=step
    line(B,(c,c,NZ-int(.35*S)),(c,c,NZ-2),2,3,G1[0])
    if white is not None:                          # white where nothing lies above, and most of the tips
        air=np.concatenate([B[:,:,1:],np.zeros((n,n,1),np.uint8)],2)==0; tip=d[:,:,None]>Rr*S*.80*(1-np.arange(NZ+2)/NZ)**.85; q=np.nonzero((B>0)&(air|tip)&(B!=BARK)); m=hsh(q[0]//2,q[1]//2,q[2]//3)<.86; B[q[0][m],q[1][m],q[2][m]]=pick(white,hsh(q[0][m]//3,q[1][m]//3,q[2][m]//4))
    k=0; pr=[]
    for _ in range(lamps*60):
        i,j=r_.integers(3,n-4,2); z=np.where(B[i,j]>0)[0]
        if k>=lamps or len(z)==0: continue
        z=int(z[int(r_.integers(max(0,len(z)-4),len(z)))]); 
        if z>NZ-6 or any((i-a_)**2+(j-b_)**2+((z-c_)*.4)**2<18 for a_,b_,c_ in pr): continue
        B[i,j,z:z+4]=LED; B[i-1:i+2,j,z+1:z+3]=LED; pr.append((i,j,z)); k+=1
    raw(name,B,S,(-c/S,-c/S,0)); print(name,'lamps',k)
fir('tanne',9,11.,2.3,4,[C(288),C(2),C(288)],C(288),.62); fir('weiss',22,4.62,1.72,9,[C(378),C(378),C(2)],C(288),.27,170,[C(15),C(15),C(151)])
names('umland.json')
