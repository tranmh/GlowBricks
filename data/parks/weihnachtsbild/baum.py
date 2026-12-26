# The Christmas tree: baum. A fir with open tiers of branches round a pale trunk, 165 cells a metre, drawn about a quarter larger than it is laid; on it glass balls, lamps, a star, a pointed ornament on top.
# Every branch has twigs on both sides, every twig a comb of needles. Balls hang on a wire from the needles above them.
from plan import *
R_=.66; v=Vol(ST,TREE[0]-R_,TREE[0]+R_,TREE[1]-R_,TREE[1]+R_,0,2.10); V=v.V; S=ST; NX,NY,NZ=V.shape; OX,OY=v.i0[0],v.i0[1]; r=np.random.default_rng(24)
BARK=[C(503),C(28),C(503),C(86)]; WOOD=C(28); TWIG=C(86); G1=C(288); G2=C(2); G3=C(330); NEED=[G1,G1,G1,G2,G1,G3]; TIPS=[G2,G1,G3,G2]
WARM=[C(18,1,'#ffdca0'),C(18,.9,'#ffd18a','pulse'),C(18,.95,'#ffe9c4')]; COLD=C(212,.8,'#7f9cff','pulse')
SIL=C(151); SIL2=C(71); WHITE=C(15); GLEAM=C(15,.35,'#ffffff'); GOLD=C(19); GOLD2=C(28); GOLD3=C(18,.25,'#ffe6ac')
cell=lambda x,y,h:np.array([(x*S-OX),(y*S-OY),h*S*2.5])
def line(p,q,w,t,c,over=False):                    # cells along a line, one axis a step, w cells wide, t layers thick
    p,q=np.array(p,float),np.array(q,float); n=int(np.abs(q-p).max()*2)+2; cur=np.floor(p).astype(int); L=[cur.copy()]
    for g in np.floor(p+(q-p)*np.linspace(0,1,n)[:,None]).astype(int):
        for a in(2,0,1):
            while cur[a]!=g[a]: cur[a]+=np.sign(g[a]-cur[a]); L.append(cur.copy())
    o=(w-1)//2
    for i,j,k in L:
        b=V[max(0,i-o):max(0,i-o+w),max(0,j-o):max(0,j-o+w),max(0,k):max(0,k+t)]
        if over: b[:]=c
        else: b[b==0]=c
c0=cell(*TREE,0)
# ---------------------------------------------------------------- stand and trunk
w=v.sub((TREE[0]-.2,TREE[1]-.2,0),(TREE[0]+.2,TREE[1]+.2,.14)); d=np.hypot(w.X-TREE[0],w.Y-TREE[1]); w.put((d<.150-.05*np.clip(w.H/.05,0,1)**2)&(w.H<.05),C(288)); w.put((d<.052)&(w.H<.125),C(288)); w.put((d<.0545)&(np.abs(w.H-.115)<.006),C(2))
TOP=1.945; w=v.sub((TREE[0]-.05,TREE[1]-.05,.03),(TREE[0]+.05,TREE[1]+.05,TOP)); d=np.hypot(w.X-TREE[0]-.004*np.sin(w.H*5),w.Y-TREE[1]-.003*np.cos(w.H*4)); th=np.arctan2(w.X-TREE[0],w.Y-TREE[1]); m=d<np.maximum(.029*(1-w.H/2.15),.0085); w.put(m,pick(BARK,noise(th*2,w.H*22,w.H*3,3)*.99))
# ---------------------------------------------------------------- branches
SPOTS=[]; LOW=.74                                   # nothing grows down into the parcels
def twig(p,q,comb,nl,lift=.0,full=True):           # wood and a comb of needles; nl: length of the needles in cells
    p,q=np.array(p,float),np.array(q,float); d=q-p; l=np.hypot(*d[:2]); 
    if l<1.5: return
    a=np.arctan2(d[1],d[0]); line(p,q,1,2,G1,True); SPOTS.extend(p+d*u for u in(.55,.9)); n=int(l/comb); c=NEED[int(r.integers(len(NEED)))]
    for k in range(n+1):
        u=(k+.5)/(n+1); m=p+d*u; k_=nl*(1.0 if u<.75 else 1.25-u*.35)*r.uniform(.82,1.1); cc=TIPS[int(r.integers(4))] if u>.72 else c
        for s in(-1,1): b=a+s*r.uniform(.80,1.05); line(m+(0,0,1),(m[0]+np.cos(b)*k_,m[1]+np.sin(b)*k_,m[2]+1+r.uniform(-.3,1.4)),1,2,cc)
        if full and k%2==0: line(m+(0,0,2),(m[0]+np.cos(a)*k_*.6,m[1]+np.sin(a)*k_*.6,m[2]+k_*1.5),1,2,cc)
    line(q,q+(np.cos(a)*nl*.7,np.sin(a)*nl*.7,1.5),1,2,TIPS[0])
def branch(h,a,l,rise,droop,side=.034,tw=.42,LOW=LOW):     # h: height at the trunk, a: direction, l: length in metres
    P=[]; 
    for t in np.linspace(0,1,9): z=h+l*(rise*t-droop*t*t+.16*t**4); P.append(c0+np.array([np.cos(a)*l*S*t,np.sin(a)*l*S*t,max(z,LOW if t>.25 else h-.02)*S*2.5]))
    for i,(p,q) in enumerate(zip(P[:-1],P[1:])): line(p,q,2 if i<4 and l>.2 else 1,3,WOOD if i<5 else TWIG,True)
    P=np.array(P); at=lambda t:np.array([np.interp(t,np.linspace(0,1,9),P[:,k]) for k in range(3)]); s=1
    n=int(l/side)
    for k in range(n):
        t=.16+.84*(k+.5)/n; m=at(t); ll=l*S*tw*(1.08-t)*r.uniform(.75,1.1)*(1 if t>.3 else t/.3)+3; b=a+s*r.uniform(.72,.95); s=-s; q=m+np.array([np.cos(b)*ll,np.sin(b)*ll,ll*r.uniform(-.25,.40)]); q[2]=max(q[2],LOW*S*2.5); twig(m,q,2.1,3.3)
        if ll>13:                                  # smaller twigs on the large ones
            for u in(.38,.66):
                for z in(-1,1): e=m+(q-m)*u; g=b+z*.8; f=ll*.40*(1.1-u)+2; twig(e,(e[0]+np.cos(g)*f,e[1]+np.sin(g)*f,e[2]+1),2.4,3.0,full=False)
    twig(at(.30),at(1.),2.4,3.6)
TIER=[(.80,.575,8,.02,.10),(.93,.535,8,.06,.10),(1.06,.480,7,.10,.10),(1.19,.425,7,.16,.10),(1.32,.370,7,.22,.12),(1.45,.310,6,.30,.12),(1.575,.250,6,.40,.12),(1.69,.190,5,.52,.10),(1.79,.120,5,.8,.10)]
for i,(h,l,n,ri,dr) in enumerate(TIER):
    for k in range(n): branch(h+r.uniform(-.015,.015),i*.55+k*6.2832/n+r.uniform(-.12,.12),l*r.uniform(.88,1.05),ri,dr)
    if i<7:
        for k in range(n-3): branch(h+.065+r.uniform(-.015,.015),i*.9+.3+k*6.2832/(n-3)+r.uniform(-.2,.2),l*r.uniform(.42,.60),ri+.12,dr)
for h,l,A in((.67,.56,(-32,-4,24,52,80,108,136,164,192)),(.54,.50,(-18,12,40,68,95,124,152,180)),(.42,.40,(0,34,70,106,142,176))):       # below, only where no parcels lie
    for a in A: branch(h,np.radians(a+r.uniform(-5,5)),l*r.uniform(.88,1.05),.06,.12,LOW=h-.10)
for h in np.arange(1.80,1.92,.012): a=r.uniform(0,6.28); line(cell(*TREE,h),cell(*TREE,h)+(np.cos(a)*3.4,np.sin(a)*3.4,5),1,2,TIPS[int(r.integers(4))])
def seen(p,q,y): y0=-2.165; k=(y-y0)/2.165; return float(px(p))*k,y,1.265+(float(py(q))-1.265)*k     # the place at depth y that the photo shows at point p, q
PHOTO=((227,328,.60,.036,0),(143,537,.42,.042,1),(47,535,.45,.038,2),(78,780,.40,.044,1),(222,466,.62,.026,3),(40,668,.42,.024,3),(183,305,.72,.022,3),(190,700,.55,.034,4),(18,900,.45,.038,4),(100,1010,.40,.040,2),(150,890,.45,.030,0),(60,1110,.42,.036,1))      # the balls of the photo: point, depth, size, colour; each gets a branch of its own
for x,y,h in [np.add(seen(p,q,y),(0,0,rad+.040)) for p,q,y,rad,_ in PHOTO]+[np.add(seen(45,240,.62),(0,0,.075))]: dx,dy=x-TREE[0],y-TREE[1]; l=np.hypot(dx,dy)*1.12+.02; branch(h-l*.25,np.arctan2(dy,dx),l,.22,.10)
print('needles and wood',int((V>0).sum()))
# ---------------------------------------------------------------- glass balls: light from above on the left, a dark lower side
BLUE=([C(1),C(23),C(272),C(321)],C(73)); TEAL=([C(3),C(288),C(288),C(378)],C(9)); PALE=([C(73),C(379),C(379),C(212)],C(15)); SILV=([C(151),C(71),C(72),C(15)],C(15)); DEEP=([C(23),C(272),C(272),C(1)],C(212)); PEARL_=([C(19),C(28),C(86),C(18)],C(15))
taken=[]
def ball(c,rad,kind,cap=SIL):                      # c: middle in cells; hangs from what is above it
    cs,shine=kind; R=rad*S; i,j,k=[int(q) for q in c]; n=int(R)+2; a,b,z=np.meshgrid(np.arange(-n,n+1),np.arange(-n,n+1),np.arange(-int(n*2.5),int(n*2.5)+1),indexing='ij'); u,f,h=(a+.5)/R,(b+.5)/R,(z+.5)/R/2.5; q=u*u+f*f+h*h; m=q<1; i0,j0,k0=i+a,j+b,k+z; ok=(i0>=0)&(j0>=0)&(k0>=0)&(i0<NX)&(j0<NY)&(k0<NZ)
    if not ok[m].all(): return False
    L=.62*h-.45*u-.50*f; col=np.where(L>.62,cs[3],np.where(L>-.05,cs[0],np.where(L>-.55,cs[1],cs[2]))); band=(np.abs(h+.12)<.07)&(L<.5); col=np.where(band,cs[2],col); col=np.where((np.abs(u+.36)<.17)&(np.abs(h-.48)<.17)&(f<0),GLEAM if kind is not TEAL else GLEAM,col); m2=ok&(q<1.25)&~m; old=V[i0[m2],j0[m2],k0[m2]]; V[i0[m2],j0[m2],k0[m2]]=np.where((old==WOOD)|(old==TWIG),old,0); V[i0[m],j0[m],k0[m]]=col[m]
    t=k+int(R*2.5); V[i-1:i+1,j-1:j+1,t-1:t+3]=cap; s=t+3
    while s<min(NZ-1,t+int(.10*S*2.5)) and not V[i-1:i+1,j-1:j+1,s+1].any(): V[i-1:i,j-1:j,s]=SIL2; s+=1
    V[i-1:i+1,j-1:j+1,s:s+2]=np.where(V[i-1:i+1,j-1:j+1,s:s+2]==0,TWIG,V[i-1:i+1,j-1:j+1,s:s+2]); return True
def under(x,y,h):                                  # hang a ball at a place: it is moved sideways to the nearest wood or needles above
    p=cell(x,y,h); best=None
    for a in range(-9,10):
        for b in range(-9,10):
            i,j=int(p[0])+a,int(p[1])+b
            if not(2<=i<NX-2 and 2<=j<NY-2): continue
            col=np.where(V[i-1:i+1,j-1:j+1].any((0,1)))[0]; z=col[(col>p[2]+8)&(col<p[2]+60)]
            if len(z): e=a*a+b*b+((z[0]-p[2]-22)*.4)**2; best=min(best,(e,i,j,int(z[0]))) if best else (e,i,j,int(z[0]))
    return best
def hang(x,y,h,rad,kind):
    b=under(x,y,h)
    if not b: print('no twig for a ball at',x,y,h); return
    _,i,j,z=b; c=np.array([i,j,z-3-rad*S*2.5-2.])
    for o,q in taken:
        if np.hypot(np.hypot(o[0]-c[0],o[1]-c[1]),(o[2]-c[2])*.4)<(q+rad)*S+3: return
    x,y,h=(c[0]+OX)/S,(c[1]+OY)/S,c[2]/S/2.5
    if any(b[0]-rad-.02<x<b[1]+rad+.02 and b[2]-rad-.04<y<b[3]+rad+.02 and h<b[5]+rad+.09 for b in BOXES): return
    if ball(c,rad,kind): taken.append((c,rad))
for p,q,y,rad,kind in PHOTO: hang(*seen(p,q,y),rad,(PALE,BLUE,TEAL,DEEP,SILV)[kind])
KIN=[BLUE,SILV,TEAL,PALE,DEEP,SILV,BLUE]; n=0
for i,(h,l,m,ri,dr) in enumerate(TIER[:8]):
    for k in range(7 if i<4 else 5 if i<7 else 3): a=i*1.1+k*6.2832/(7 if i<4 else 5 if i<7 else 3)+r.uniform(-.2,.2); d=l*r.uniform(.66,.98); hang(TREE[0]+d*np.cos(a),TREE[1]+d*np.sin(a),h-.03,r.uniform(.026,.040)*(1 if i<6 else .75),KIN[n%7]); n+=1
print('balls',len(taken))
# ---------------------------------------------------------------- the star of silver rays, and the ornament on the top of the tree
x,y,h=seen(45,240,.62); b=under(x,y,h+.06); c=np.array([b[1],b[2],b[3]-34.]); D=[(a+.3927*k) for k in range(8) for a in(0,)]
V[int(c[0])-10:int(c[0])+11,int(c[1])-3:int(c[1])+4,int(c[2])-26:int(c[2])+22]=0
for k,a in enumerate(D):
    a=k*np.pi/8*2; l=9.5 if k%2==0 else 6.5; q=c+(np.sin(a)*l,0,np.cos(a)*l*2.5); line(c,q,2,3,SIL if k%2==0 else GLEAM,True)
    for u in(.62,.95): m=c+(q-c)*u; V[int(m[0])-1:int(m[0])+2,int(m[1]):int(m[1])+2,int(m[2])-2:int(m[2])+3]=WHITE if k%2==0 else SIL
V[int(c[0])-2:int(c[0])+3,int(c[1])-2:int(c[1])+3,int(c[2])-5:int(c[2])+6]=GLEAM; V[b[1]-1:b[1]+1,b[2]-1:b[2]+1,b[3]-18:b[3]+7]=SIL2
def turned(P,col):                                 # a body turned about the trunk: heights and radii in metres
    P=np.array(P); w=v.sub((TREE[0]-.06,TREE[1]-.06,P[0,0]),(TREE[0]+.06,TREE[1]+.06,P[-1,0])); d=np.hypot(w.X-TREE[0],w.Y-TREE[1])*S; R=np.interp(w.H,P[:,0],P[:,1])*S; w.put((d<np.maximum(R,1.45)),col(w,d/np.maximum(R,1.45)))
def gold(w,q): L=-.55*(w.X-TREE[0])*S-.6*(w.Y-TREE[1])*S; return np.where(L>2.6,GOLD3,np.where(L<-1.5,GOLD2,np.where(np.floor(w.H*S*2.5)%9<1,SIL,GOLD)))
turned([(1.895,.010),(1.905,.013),(1.915,.013),(1.925,.034),(1.940,.040),(1.955,.040),(1.972,.034),(1.985,.013),(1.992,.012),(2.000,.021),(2.010,.021),(2.022,.010),(2.050,.007),(2.085,.004)],gold)
# ---------------------------------------------------------------- lamps: at the ends of twigs and in between, all round
G=np.floor(np.array(SPOTS)).astype(int); r.shuffle(G); Lp=[]; GRID={}
for i,j,k in G:
    if len(Lp)>=640: break
    if k<.36*S*2.5 or not V[min(i,NX-1),min(j,NY-1),min(k,NZ-1)] or np.hypot(i-c0[0],j-c0[1])<.35*(1-k/NZ)*R_*S or not(2<i<NX-3 and 2<j<NY-3 and k<NZ-9): continue
    z=(i//9,j//9,k//20)
    if any((z[0]+a,z[1]+b,z[2]+c_) in GRID for a,b,c_ in((0,0,0),(1,0,0),(-1,0,0),(0,1,0),(0,-1,0),(0,0,1),(0,0,-1))): continue
    if any(np.hypot(np.hypot(o[0]-i,o[1]-j),(o[2]-k)*.4)<q*S+3 for o,q in taken) or np.hypot(np.hypot(c[0]-i,c[1]-j),(c[2]-k)*.4)<13: continue
    GRID[z]=1; V[i:i+2,j:j+2,k+2:k+8]=COLD if r.random()<.07 else WARM[int(r.choice([0,1,1,2]))]; V[i:i+2,j:j+2,k:k+2]=G1; Lp.append((i,j,k))
print('lamps',len(Lp))
for x0,x1,y0,y1,h0,h1 in BOXES: v.box(x0-.01,x1+.01,y0-.01,y1+.01,h0,h1+.03,0)
V[:,int((1.440-v.o[1])*S):,:]=0         # the curtain hangs there
B=np.argwhere(V>0); print('reaches',B.min(0),B.max(0),V.shape); json.dump(dict(balls=len(taken),lamps=len(Lp)),open('baum-masse.json','w')); save('baum',v); names('baum')
