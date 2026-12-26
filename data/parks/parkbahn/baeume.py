# Trees and steam: kahl-1, kahl-2 (tall trees without leaves), tanne (a tall dark fir), weisstanne (a small one dusted white, with lamps), dampf-1 to dampf-3 (clouds of steam)
from teile import *
BARK=C(423); WOOD=[C(423),C(423),C(86)]
def line(B,p,q,w,t,c,empty=True):                  # cells along a line, one axis a step, w cells wide, t layers thick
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
def bare(name,seed,n,NZ,S,trunk,first):            # a tree that forks: every branch gives two or three thinner ones
    B=np.zeros((n,n,NZ),np.uint8); r=np.random.default_rng(seed); c=n//2; twigs=0
    def grow(p,d,l,w,depth):
        nonlocal twigs
        q=p+d*np.array([1,1,2.5])*l; q[:2]=np.clip(q[:2],2,n-3); q[2]=min(q[2],NZ-5)
        if np.abs(q-p).max()<2: return
        line(B,p,q,max(1,w),4 if w>1 else 2,BARK if w>1 else WOOD[int(r.integers(3))]); twigs+=1
        if depth==0: return
        for k in range(3 if depth>1 else 2):
            u=(.45,.72)[k-1]+r.uniform(-.1,.12) if k else 1.; e=p+(q-p)*u; a=r.uniform(0,6.283); s=r.uniform(.55,1.0); f=d+s*np.array([np.cos(a),np.sin(a),r.uniform(-.05,.45)]); f[2]=max(f[2],.12); f/=np.linalg.norm(f); grow(e,f,l*r.uniform(.68,.86),int(np.ceil(w*.5)) if w>1 else 1,depth-1)
    z=int(first*2.5); line(B,(c,c,0),(c+1,c,z),trunk,5,BARK); P=np.array([c+1.,c,z-4]); a0=r.uniform(0,6.283)
    for k in range(4): a=a0+k*1.571+r.normal(0,.2); s=.55 if k else .12; f=np.array([s*np.cos(a),s*np.sin(a),.75]); grow(P-np.array([0,0,k*9]),f/np.linalg.norm(f),27*r.uniform(.85,1.1),trunk-2,4)
    raw(name,B,S,(-c/S,-c/S,0)); print(name,'branches',twigs)
bare('kahl-1',3,126,255,14,6,24); bare('kahl-2',8,126,255,14,5,17)
def fir(name,S,H_,Rr,seed,G1,G2,lamps=0,snow=None):
    r_=np.random.default_rng(seed); n=2*int(Rr*S)+6; c=n//2; NZ=int(H_*S*2.5); B=np.zeros((n,n,NZ+2),np.uint8); a,b=np.ogrid[:n,:n]; d=np.hypot(a-c+.5,b-c+.5); step=int(.17*S*2.5)
    for z in range(NZ-int(.25*S)): B[:,:,z][d<max(1.2,.05*S*(1-z/NZ)+.6)]=BARK
    for z in range(int(.12*H_*S*2.5),NZ-int(.2*S)): B[:,:,z][(d<(Rr*S*.42)*(1-z/NZ)*(1-.35*((z%step)/step)))&(B[:,:,z]==0)]=G2
    h=.10*H_; dh=.06*H_/1.2 if S>12 else .30
    while h<H_-.12*H_/1.7:
        l=(Rr*(1-h/H_)**.85+.05*Rr)*S; k=int(6+l*.42); a0=r_.uniform(0,6.3)
        for q in range(k):
            t=a0+q*6.283/k+r_.normal(0,.12); ll=l*r_.uniform(.75,1.02); z=h*S*2.5+r_.uniform(-3,3); P=(c,c,z); Q=(c+np.cos(t)*ll,c+np.sin(t)*ll,max(3,z+r_.uniform(-.55,.05)*ll*1.1)); g=G1[int(r_.integers(len(G1)))]; line(B,P,Q,2,3,g)
            for u in np.arange(.4,1.,.2):
                m=[P[w]+(Q[w]-P[w])*u for w in range(3)]; s_=ll*(1.02-u)*.6+1.5
                for w in(-.85,.85): line(B,m,(m[0]+np.cos(t+w)*s_,m[1]+np.sin(t+w)*s_,m[2]+1.),1,3,g)
        h+=dh
    line(B,(c,c,NZ-int(.35*S)),(c,c,NZ-2),2,3,G1[0])
    if snow is not None:                           # white where nothing lies above
        top=(B>0)&(np.concatenate([B[:,:,1:],np.zeros((n,n,1),np.uint8)],2)==0)&(B!=BARK); q=np.nonzero(top); m=hsh(q[0],q[1],q[2]//4)<.72; B[q[0][m],q[1][m],q[2][m]]=snow
    k=0
    for _ in range(lamps*40):
        i,j=r_.integers(2,n-3,2); z=np.where(B[i,j]>0)[0]
        if k>=lamps or len(z)==0 or z[-1]>NZ-6: continue
        B[i,j,z[-1]:z[-1]+3]=LED; k+=1
    raw(name,B,S,(-c/S,-c/S,0))
fir('tanne',9,11.,2.1,4,[C(288),C(2),C(288)],C(288)); fir('weisstanne',22,2.3,.80,9,[C(378),C(2),C(151)],C(378),60,C(15))
# ---- steam: round heaps of white and grey, the middle at 0,0
for q in range(3):
    n=26; B=np.zeros((n,n,44),np.uint8); x,y,z=np.meshgrid(*[np.arange(a)+.5 for a in B.shape],indexing='ij'); r=np.random.default_rng(q+1); f=np.zeros(B.shape)
    for k in range(9): a=r.uniform(0,6.28); s=r.uniform(0,6.5); R_=r.uniform(4.,6.5); f=np.maximum(f,1-np.sqrt((x-13-s*np.cos(a))**2+(y-13-s*np.sin(a))**2+((z-20-r.uniform(-7,9))*.4*1.25)**2)/R_)
    m=f>.10+.22*noise(x*.6,y*.6,z*.25,q); B[m]=pick([C(15),C(151),C(15),C(151)],noise(x*.35,y*.35,z*.14,q+5))[m]; k0=np.where(B.any((0,1)))[0][0]; B=B[:,:,k0:]; raw('dampf-%d'%(q+1),B,20,(-.65,-.65,0))
names('baeume.json')
