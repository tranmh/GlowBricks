# The plan in metres, the colours and helpers. Used by rinne.py, boot.py, pfahl.py, fels.py, teich.py and baum.py.
# x to the right, y to the back, h up from the surface of the pond. Whoever stands on the bank in front (y about -13) sees what the photo shows.
# The scene is measured in cells of 40 a metre, 100 layers a metre. Channel, boat, posts and rock are built finer or as fine, what lies around them coarser and drawn larger.
import numpy as np, json
U=40; G=20                                         # cells of the scene per metre; the layer of the scene at which the pond's surface lies
SC,SB,SP,SF,SH,SL=35.7,60,28,22,19,28                # cells a metre: channel in front, boat, posts, face of the rock, house, light copies of the boat
WL,TOPW=1.55,5.60                                  # surface of the water in the channel, down in the pond and up on the rock
IW=.95                                             # half the width of the channel inside
# ---- the course, a closed line through the middle of the channel: straight pieces and arcs, from the foot of the drop on; the boats travel counter-clockwise, seen from above
c10,s10=np.cos(np.radians(10)),np.sin(np.radians(10)); L6=(18+3.4*s10-(-9.3-3.1*s10+2*45*s10))/c10
SEG=[(11.5,0),(np.pi*2.9,-1/2.9),(10.3,0),(np.radians(170)*3.1,1/3.1),(np.radians(20)*45,1/45),(L6,0),(np.radians(80)*3.4,1/3.4),(None,0),(np.pi/2*3.4,1/3.4),(34.5,0),(np.pi*3.0,1/3.0),(6.0,0)]
def course(ds=.02):
    P=[(-10.5,8.4)]; A=[0.]; K=[]; ends=[0.]; s=0.
    for l,k in SEG:
        if l is None: l=14.4-3.4-P[-1][1]
        n=max(2,int(round(l/ds))); d=l/n
        for _ in range(n): x,y=P[-1]; a=A[-1]+k*d/2; P.append((x+d*np.cos(a),y+d*np.sin(a))); A.append(A[-1]+k*d); K.append(k)
        s+=l; ends.append(s)
    P=np.array(P); q=np.concatenate([[0],np.cumsum(np.hypot(*np.diff(P,axis=0).T))]); return P[:-1],np.array(A[:-1]),np.array(K),q[:-1],q[-1],ends
CP,CA,CK,CS,LEN,ENDS=course(); assert np.hypot(*(CP[-1]-CP[0]))<.05,CP[-1]
def level(s):                                      # surface of the water in the channel, along the course: up the lift, along the rock, down the drop; the bends in it are rounded
    e=ENDS; a,b=e[9]+.6,e[9]+7.6; c,d=e[11]+.5,e[11]+5.5; g=np.linspace(-1.25,1.25,26); s=np.asarray(s,float)[...,None]%LEN+g; return np.interp(s%LEN,[0,a,b,c,d,LEN],[WL,WL,TOPW,TOPW,WL,WL]).mean(-1)
CH=level(CS)
def near(x,y,s0,s1):                               # for places in the plan: how far along the course, how far to the left of it (right: negative); outside of the piece s0 to s1: nan
    i=np.where((CS>=s0-.3)&(CS<=s1+.3))[0][::2]; P=CP[i]; sh=np.broadcast(x,y).shape; x=np.broadcast_to(x,sh).ravel(); y=np.broadcast_to(y,sh).ravel(); b=np.empty(len(x),int)
    for k in range(0,len(x),20000): b[k:k+20000]=((x[k:k+20000,None]-P[:,0])**2+(y[k:k+20000,None]-P[:,1])**2).argmin(1)
    j=i[b]; dx,dy=x-CP[j,0],y-CP[j,1]; t=dx*np.cos(CA[j])+dy*np.sin(CA[j]); d=-dx*np.sin(CA[j])+dy*np.cos(CA[j]); s=CS[j]+t; bad=(s<s0)|(s>=s1)|(np.abs(t)>.2); s=np.where(bad,np.nan,s); return s.reshape(sh),d.reshape(sh)
PAL=[None]; ALT={}
def C(c,glow=0,light=None,g=0,a=0,s=0,fx=None):     # c: LDraw code, or several that take turns layer by layer; light: free RGB of what shines out of it; fx: how it shines (flicker, pulse); g: the part it belongs to; a: it rests on something outside of its volume; s: it keeps its studs
    if isinstance(c,tuple):
        k=dict(turns=[C(q,glow,light,g,a,s,fx) for q in c])
    else:
        k=dict(color=c)
        if glow:k['glow']=glow
        if light:k['glowColor']=light
        if fx:k['effect']=fx
        if g:k['g']=g
        if a:k['a']=a
        if s:k['s']=s
    if k not in PAL:PAL.append(k)
    i=PAL.index(k)
    if 'turns' in k:ALT[i]=k['turns']
    return i
def hsh(a,b,c=0):
    a,b,c=[np.asarray(q).astype(np.int64) for q in(a,b,c)]; h=(a*73856093^b*19349663^c*83492791)&0xffffffff; h=(h^(h>>15))*0x5bd1e995&0xffffffff; h=(h^(h>>13))*0x27d4eb2d&0xffffffff
    return ((h^(h>>15))&0xffff)/65536.
pick=lambda p,k:np.asarray(p,np.uint8)[np.minimum((np.asarray(k)*len(p)).astype(int),len(p)-1)]
def noise(x,y,z=0,seed=0):                         # smooth, 0 to 1
    x,y,z=np.broadcast_arrays(x,y,z); a,b,c=[np.floor(q).astype(int) for q in(x,y,z)]; u,v,w=[(lambda t:t*t*(3-2*t))(q-np.floor(q)) for q in(x,y,z)]; r=0
    for i in(0,1):
        for j in(0,1):
            for k in(0,1): r=r+hsh(a+i+99,b+j+71*seed+50,c+k+30)*(u if i else 1-u)*(v if j else 1-v)*(w if k else 1-w)
    return r
class Vol:                                         # a box of voxels that is spoken to in metres. S cells a metre; x0.. in metres, on whole cells
    def __init__(s,S,x0,x1,y0,y1,h0,h1):
        s.S=S; s.HS=S*2.5; s.o=(x0,y0,h0); n=[int(round((x1-x0)*S)),int(round((y1-y0)*S)),int(round((h1-h0)*S*2.5))]; s.V=np.zeros(n,np.uint8)
        s.X=((np.arange(n[0])+.5)/S+x0)[:,None,None]; s.Y=((np.arange(n[1])+.5)/S+y0)[None,:,None]; s.H=((np.arange(n[2])+.5)/s.HS+h0-1e-5)[None,None,:]
    def box(s,x0,x1,y0,y1,h0,h1,c,empty=False):    # cells whose middle lies inside; at least one
        q=[]
        for lo,hi,o,k,n in((x0,x1,s.o[0],s.S,s.V.shape[0]),(y0,y1,s.o[1],s.S,s.V.shape[1]),(h0,h1,s.o[2],s.HS,s.V.shape[2])):
            a=int(np.floor((lo-o)*k+.5+1e-6)); b=int(np.floor((hi-o)*k+.5+1e-6)); b=max(b,a+1); q.append(slice(max(0,a),min(n,max(b,0))))
        v=s.V[tuple(q)]
        if empty: v[v==0]=c
        else: v[...]=c
    def sub_index(s,x0,x1,y0,y1,h0,h1): return tuple(slice(max(0,int(np.floor((a-o)*k+.5+1e-6))),max(0,int(np.floor((b-o)*k+.5+1e-6)))) for a,b,o,k in((x0,x1,s.o[0],s.S),(y0,y1,s.o[1],s.S),(h0,h1,s.o[2],s.HS)))
    def put(s,m,c,empty=False):                    # m: a mask that can be spread over the box; c: colour or colours
        m=np.broadcast_to(m,s.V.shape)
        if empty: m=m&(s.V==0)
        if np.ndim(c)==0: s.V[m]=c
        else: s.V[m]=np.broadcast_to(c,s.V.shape)[m]
    def tube(s,P,r,c,w=1.,empty=False):            # a round bar along points; w: how flat (heights count w times)
        for a,b in zip(P[:-1],P[1:]):
            lo=[min(a[k],b[k])-r-.06 for k in range(3)]; hi=[max(a[k],b[k])+r+.06 for k in range(3)]; ix=[np.where((q.ravel()>=lo[k])&(q.ravel()<=hi[k]))[0] for k,q in enumerate((s.X,s.Y,s.H))]
            if any(len(i)==0 for i in ix): continue
            e=tuple(slice(i[0],i[-1]+1) for i in ix); x,y,h=s.X[e[0]],s.Y[:,e[1]],s.H[:,:,e[2]]; d=[b[k]-a[k] for k in range(3)]; l=sum(q*q for q in d) or 1e-9; t=np.clip(((x-a[0])*d[0]+(y-a[1])*d[1]+(h-a[2])*d[2])/l,0,1)
            m=(x-a[0]-t*d[0])**2+(y-a[1]-t*d[1])**2+((h-a[2]-t*d[2])*w)**2<r*r; v=s.V[e]
            if empty: m=m&(v==0)
            v[m]=c
    def sub(s,x0,x1,y0,y1,h0,h1):                  # a part of the box, for work with masks: shares the cells
        w=object.__new__(Vol); w.S,w.HS=s.S,s.HS; q=[]
        for lo,hi,o,k,n in((x0,x1,s.o[0],s.S,s.V.shape[0]),(y0,y1,s.o[1],s.S,s.V.shape[1]),(h0,h1,s.o[2],s.HS,s.V.shape[2])): a=max(0,int(np.floor((lo-o)*k))); b=min(n,int(np.ceil((hi-o)*k))); q.append(slice(a,max(a,b)))
        w.V=s.V[tuple(q)]; w.o=tuple(o+c.start/k for o,c,k in zip(s.o,q,(s.S,s.S,s.HS))); w.X,w.Y,w.H=s.X[q[0]],s.Y[:,q[1]],s.H[:,:,q[2]]; return w
def grow(m):
    p=np.pad(m,1); return m|p[2:,1:-1,1:-1]|p[:-2,1:-1,1:-1]|p[1:-1,2:,1:-1]|p[1:-1,:-2,1:-1]|p[1:-1,1:-1,2:]|p[1:-1,1:-1,:-2]
def erode(m,n,nz):                                 # n cells sideways, nz layers up and down
    for _ in range(n): p=np.pad(m,1); m=m&p[2:,1:-1,1:-1]&p[:-2,1:-1,1:-1]&p[1:-1,2:,1:-1]&p[1:-1,:-2,1:-1]
    for _ in range(nz): p=np.pad(m,1); m=m&p[1:-1,1:-1,2:]&p[1:-1,1:-1,:-2]
    return m
NAMES=[]
def save(n,v,scale=None,grid=None,label=None,**more):         # v: Vol. Colours that take turns are settled here
    V=v.V.copy()
    for i,t in ALT.items():
        for k in range(len(t)):
            w=V[:,:,k::len(t)]; w[w==i]=t[k]
    assert V.max()<len(PAL)<256; V.transpose(2,1,0).tofile(n+'.raw')
    pal=[p if p and 'turns' not in p else {'color':0} if p else None for p in PAL]
    if label is not None: label.astype(np.uint8).T.tofile(n+'.label'); more['label']=1    # which build each column belongs to
    json.dump(dict(pal=pal,dim=list(V.shape),o=[v.o[0]*U,v.o[1]*U,G+v.o[2]*U*2.5],scale=scale or U/v.S,grid=grid,**more),open(n+'.json','w')); NAMES.append(n); print(n,V.shape,'cells',int((V>0).sum()),'colours',len(np.unique(V))-1)
def names(f): json.dump(NAMES,open('namen-'+f,'w'))
def seg(x,y,a,b):                                 # distance to a line
    (p,q),(r,s)=a,b; l=(r-p)**2+(s-q)**2; t=np.clip(((x-p)*(r-p)+(y-q)*(s-q))/l,0,1) if l else 0; return np.hypot(x-p-t*(r-p),y-q-t*(s-q))
def lines(x,y,L):                                 # distance to the nearest of some lines of points
    d=np.full(np.broadcast(x,y).shape,1e9)
    for P in L:
        for a,b in zip(P[:-1],P[1:]): d=np.minimum(d,seg(x,y,a,b))
    return d
def curve(P,n=12):                                 # a smooth line through points (any number of values each)
    P=np.array(P,float); Q=np.vstack([2*P[0]-P[1],P,2*P[-1]-P[-2]]); r=[]
    for i in range(1,len(P)):
        a,b,c,d=Q[i-1:i+3]; t=np.arange(n)[:,None]/n; r.append(.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3))
    return np.vstack(r+[P[-1:]])
