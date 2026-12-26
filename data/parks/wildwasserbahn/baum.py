# Plants: kahl-1, kahl-2 (bare trees, 14 cells a metre), tanne, fichte (tall dark conifers, 9), kiefer (a broad dark pine, 11), weide (a weeping willow with bare yellow twigs, 20), pampas (tufts of pale grass with plumes, 18), schilf-1, schilf-2 (long dry grass on the bank in front, 32), bambus (green leaves, 20)
from plan import *
BARK=C(423)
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
    def grow_(p,d,l,w,depth):
        q=p+d*np.array([1,1,2.5])*l; q[:2]=np.clip(q[:2],2,n-3); q[2]=min(q[2],NZ-5)
        if np.abs(q-p).max()<2: return
        line(B,p,q,max(1,w),4 if w>1 else 2,BARK if w>1 else TWIG[int(r.integers(3))])
        if depth==0: return
        for k in range(3 if depth>1 else 2):
            u=(.45,.72)[k-1]+r.uniform(-.1,.12) if k else 1.; e=p+(q-p)*u; a=r.uniform(0,6.283); s=r.uniform(.5,.9); f=d+s*np.array([np.cos(a),np.sin(a),r.uniform(.05,.5)]); f[2]=max(f[2],.2); f/=np.linalg.norm(f); grow_(e,f,l*r.uniform(.68,.86),int(np.ceil(w*.5)) if w>1 else 1,depth-1)
    z=int(first*2.5); line(B,(c,c,0),(c+1,c,z),trunk,5,BARK); P=np.array([c+1.,c,z-4]); a0=r.uniform(0,6.283)
    for k in range(4): a=a0+k*1.571+r.normal(0,.2); s=.42 if k else .1; f=np.array([s*np.cos(a),s*np.sin(a),.75]); grow_(P-np.array([0,0,k*9]),f/np.linalg.norm(f),27*r.uniform(.85,1.1),trunk-2,4)
    raw(name,B,S,(-c/S,-c/S,0))
def fir(name,S,H_,Rr,seed,G1,G2,step,droop=0.,first=.05):
    r_=np.random.default_rng(seed); n=2*int(Rr*S)+8; c=n//2; NZ=int(H_*S*2.5); B=np.zeros((n,n,NZ+2),np.uint8); a,b=np.ogrid[:n,:n]; d=np.hypot(a-c+.5,b-c+.5); st=int(.17*S*2.5)
    for z in range(NZ-int(.25*S)): B[:,:,z][d<max(1.2,.05*S*(1-z/NZ)+.6)]=BARK
    for z in range(int(first*H_*S*2.5),NZ-int(.2*S)): B[:,:,z][(d<(Rr*S*.38)*(1-z/NZ)*(1-.35*((z%st)/st)))&(B[:,:,z]==0)]=G2
    h=first*H_
    while h<H_-.07*H_:
        l=(Rr*(1-h/H_)**.85+.05*Rr)*S; k=int(6+l*.36); a0=r_.uniform(0,6.3)
        for q in range(k):
            t=a0+q*6.283/k+r_.normal(0,.14); ll=l*r_.uniform(.62,1.02); z=h*S*2.5+r_.uniform(-3,3); P=(c,c,z); Q=(c+np.cos(t)*ll,c+np.sin(t)*ll,max(3,z+(r_.uniform(-.35,.25)-droop)*ll)); g=G1[int(r_.integers(len(G1)))]; line(B,P,Q,2,3,g)
            for u in np.arange(.35,1.,.13 if ll>14 else .2):
                m=[P[w]+(Q[w]-P[w])*u for w in range(3)]; s_=ll*(1.05-u)*.5+2
                for w in(-.8,.8): line(B,m,(m[0]+np.cos(t+w)*s_,m[1]+np.sin(t+w)*s_,m[2]+1.),1,3,g)
        h+=step
    line(B,(c,c,NZ-int(.35*S)),(c,c,NZ-2),2,3,G1[0]); raw(name,B,S,(-c/S,-c/S,0))
def pine():                                        # broad, with many heads
    S=11; n=88; c=44; NZ=235; B=np.zeros((n,n,NZ),np.uint8); r_=np.random.default_rng(5); X,Y=np.meshgrid(np.arange(n),np.arange(n),indexing='ij'); GRN=[C(288),C(288),C(2),C(288)]; line(B,(c,c,0),(c+1,c,120),6,5,BARK); line(B,(c+1,c,120),(c,c,NZ-30),4,5,BARK)
    for q in range(58):
        az=q*2.4; t=q/57; z0=28+t*178; l=(33*(1-t)**.75+4)*r_.uniform(.7,1.05); Q=(c+np.cos(az)*l,c+np.sin(az)*l,z0+r_.uniform(4,16)); line(B,(c,c,z0-6),Q,2,5,BARK); rr=r_.uniform(8,10.5)*(1-.45*t); rz=r_.uniform(10,15); d=np.hypot(X-Q[0],Y-Q[1])
        for z in range(max(0,int(Q[2]-rz*.5)),min(NZ,int(Q[2]+rz))): k=(z-Q[2])/rz; w=rr*np.sqrt(max(0,1-max(k,-k*2)**2)); m=(d<w+2.6*(noise(X*.45,Y*.45,z*.16,q)-.5))&(B[:,:,z]==0); B[:,:,z][m]=pick(GRN,hsh(X//2,Y//2,z//4+q))[m]
    raw('kiefer',B,S,(-c/S,-c/S,0))
def willow():                                      # bare, long yellow twigs that hang down
    S=20; n=120; c=60; NZ=252; B=np.zeros((n,n,NZ),np.uint8); r_=np.random.default_rng(6); TW=[C(28),C(19),C(371),C(330),C(19),C(28)]; WOOD=C(28)
    P=[(c,c,0),(c+2,c-1,50),(c-1,c+2,105)]; line(B,P[0],P[1],7,5,BARK); line(B,P[1],P[2],6,5,BARK)
    for q in range(20):
        a=q*2.39996; l=r_.uniform(18,50); z0=66+q*2.4; A=(c-1*(q>5),c+1,z0); M=(c+np.cos(a)*l*.5,c+np.sin(a)*l*.5,z0+r_.uniform(55,85)); E=(c+np.cos(a)*l,c+np.sin(a)*l,z0+r_.uniform(50,95)); line(B,A,M,3,5,WOOD); line(B,M,E,2,4,WOOD)
        for k in range(11):
            u=r_.uniform(.05,1); g=M if k%3 else A; h=E if k%3 else M; p=np.array(g)+(np.array(h)-np.array(g))*u; b=a+r_.uniform(-1.3,1.3); s=r_.uniform(4,15); e=p+np.array([np.cos(b)*s,np.sin(b)*s,r_.uniform(2,16)]); e[:2]=np.clip(e[:2],2,n-3); e[2]=min(e[2],NZ-6); line(B,p,e,1,3,WOOD); k_=TW[int(r_.integers(6))]; f=r_.uniform(60,165); d=np.array([np.cos(b)*r_.uniform(0,6),np.sin(b)*r_.uniform(0,6),-f]); e2=e+d; e2[:2]=np.clip(e2[:2],1,n-2); e2[2]=max(16,e2[2]); line(B,e,e2,1,3,k_)
    raw('weide',B,S,(-c/S,-c/S,0))
def blades(B,r,px,py,count,hmin,hmax,spread,cols,S,plume=None):    # a tuft: blades that rise, lean outwards and bend down at their tips
    n0,n1,NZ=B.shape
    for _ in range(count):
        a=r.uniform(0,6.283); h=r.uniform(hmin,hmax)*S*2.5; s=r.uniform(.15,1.)*spread*S; c=cols[int(r.integers(len(cols)))]; p=np.array([px+r.normal(0,.10*S),py+r.normal(0,.10*S),0.]); bend=r.uniform(.0,.42)
        P=[p+np.array([np.cos(a)*s*t**1.9,np.sin(a)*s*t**1.9,h*(t-bend*t**3)]) for t in np.linspace(0,1,7)]
        for q in P: q[0]=np.clip(q[0],1,n0-3); q[1]=np.clip(q[1],1,n1-3); q[2]=np.clip(q[2],0,NZ-5)
        for u,w in zip(P[:-1],P[1:]): line(B,u,w,1,3,c)
        if plume and r.random()<.6: line(B,P[-1]-np.array([0,0,.16*S*2.5]),P[-1],3,3,plume[int(r.integers(len(plume)))],True)
def reeds(name,seed,lx,ly,tufts,cols,hmin,hmax,spread,count,S=32,plume=None,NZ=124):
    B=np.zeros((int(lx*S),int(ly*S),NZ),np.uint8); r=np.random.default_rng(seed); B[:,:,0:2]=0
    for x,y,k in tufts: B[int(x*S)-4:int(x*S)+4,int(y*S)-4:int(y*S)+4,0:2]=C(28); blades(B,r,x*S,y*S,int(count*k),hmin*k**.5,hmax*k**.5,spread*k**.5,cols,S,plume)
    raw(name,B,S,(-lx/2,-ly/2,0))
def bamboo():
    S=20; B=np.zeros((120,46,86),np.uint8); r=np.random.default_rng(3); LEAF=[C(10),C(2),C(10),C(330),C(74)]; X,Y=np.meshgrid(np.arange(120),np.arange(46),indexing='ij')
    for k in range(34):
        px,py=r.uniform(8,112),r.uniform(8,36); h=r.uniform(26,66); q=(px+r.uniform(-7,7),py+r.uniform(-6,6),h); line(B,(px,py,0),q,1,3,C(330))
        for m in range(8):
            u=r.uniform(.45,1.); p=np.array([px,py,0])+(np.array(q)-np.array([px,py,0]))*u; a=r.uniform(0,6.283); l=r.uniform(7,14); c=LEAF[int(r.integers(5))]; dz=r.uniform(-.3,1.2)
            for t in np.linspace(0,1,int(l*2)):    # pointed leaves
                w=1.55*np.sin(np.pi*min(1,t*1.05+.03))**.8; i,j,z=p[0]+np.cos(a)*l*t,p[1]+np.sin(a)*l*t,p[2]+dz*l*t-.9*l*t*t; e=np.s_[max(0,int(i-3)):int(i+4),max(0,int(j-3)):int(j+4)]; m_=np.hypot(X[e]+.5-i,Y[e]+.5-j)<max(.72,w); z=int(np.clip(z,1,82)); b=B[e][:,:,z:z+2]; b[m_[:,:,None]&(b==0)]=c
    raw('bambus',B,S,(-3.,-1.15,0))
if __name__=='__main__':
    bare('kahl-1',3,126,255,14,6,26); bare('kahl-2',8,126,255,14,5,20)
    fir('tanne',9,11.,2.3,4,[C(288),C(2),C(288)],C(288),.62); fir('fichte',9,11.2,2.9,11,[C(288),C(288),C(2),C(330)],C(288),.80,.15,.16); pine(); willow(); r=np.random.default_rng(8)
    STRAW=[C(28),C(19),C(28),C(371),C(330),C(86)]; reeds('schilf-1',1,3.98,2.,[(.7,1.0,.9),(1.4,.9,1.1),(2.1,1.1,1.25),(2.9,.9,1.1),(3.4,1.1,.8)],STRAW,.6,1.2,.7,230); reeds('schilf-2',2,3.98,2.,[(.6,1.1,.8),(1.5,.9,1.),(2.3,1.0,1.15),(3.3,1.0,.9)],STRAW,.5,1.15,.7,200)
    reeds('pampas',4,4.6,3.,[(1.2,1.4,1.3),(2.4,1.7,1.7),(3.5,1.3,1.3)],[C(28),C(19),C(28),C(86)],.7,1.25,.62,120,18,[C(19),C(503),C(19)],100); bamboo(); names('baum.json')
