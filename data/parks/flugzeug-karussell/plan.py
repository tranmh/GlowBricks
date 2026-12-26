# The plan in metres (x: to the right, y: to the back, h: up from the ground; 0,0 is the middle of the big circle), the colours and helpers. Used by flieger.py, maschine.py, turm.py and umland.py
# The scene is measured in cells of 17 a metre, 42.5 layers a metre. The planes are built twice as fine (34 a metre) and drawn at scale .5.
import numpy as np, json
U=17; G=4                                          # cells of the scene per metre; the layer of the scene on which the ground ends
R0=112/17; RC=45/17                                # metres: middle of the ride to the middle of a cross, middle of a cross to the axis of a plane
HX=17; HA=19; YN,YT=-26/17,17/17                   # a plane: half its span in cells of the scene, its front and back end in metres from its axis
TOPP=2.80; CR0,CR1=TOPP,3.36                       # height of the top of a plane's bearing = underside of the cross; upper side of the cross
PLAZA=11.35; FENCE=11.62                           # radius of the paved circle, of the fence
PAL=[None]; ALT={}
def C(c,glow=0,light=None,g=0,a=0,s=0):            # c: LDraw code, or several that take turns layer by layer; light: free RGB of what shines out of it; g: the part it belongs to; a: it rests on something outside of its volume; s: it keeps its studs
    if isinstance(c,tuple):
        k=dict(turns=[C(q,glow,light,g,a,s) for q in c])
    else:
        k=dict(color=c)
        if glow:k['glow']=glow
        if light:k['glowColor']=light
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
def grow(m):
    p=np.pad(m,1); return m|p[2:,1:-1,1:-1]|p[:-2,1:-1,1:-1]|p[1:-1,2:,1:-1]|p[1:-1,:-2,1:-1]|p[1:-1,1:-1,2:]|p[1:-1,1:-1,:-2]
def erode(m,n,nz):                                 # n cells sideways, nz layers up and down
    for _ in range(n): p=np.pad(m,1); m=m&p[2:,1:-1,1:-1]&p[:-2,1:-1,1:-1]&p[1:-1,2:,1:-1]&p[1:-1,:-2,1:-1]
    for _ in range(nz): p=np.pad(m,1); m=m&p[1:-1,1:-1,2:]&p[1:-1,1:-1,:-2]
    return m
NAMES=[]
def save(n,v,scale=None,grid=None,**more):         # v: Vol. Colours that take turns are settled here
    V=v.V.copy()
    for i,t in ALT.items():
        for k in range(len(t)):
            w=V[:,:,k::len(t)]; w[w==i]=t[k]
    assert V.max()<len(PAL)<256; V.transpose(2,1,0).tofile(n+'.raw')
    pal=[p if p and 'turns' not in p else {'color':0} if p else None for p in PAL]
    json.dump(dict(pal=pal,dim=list(V.shape),o=[v.o[0]*U,v.o[1]*U,G+v.o[2]*U*2.5],scale=scale or U/v.S,grid=grid,**more),open(n+'.json','w')); NAMES.append(n); print(n,V.shape,'cells',int((V>0).sum()),'colours',len(np.unique(V))-1)
def names(f): json.dump(NAMES,open(f,'w'))
BULB='#ffc873'
