# The plan in metres, the colours and helpers. Used by frau.py, mann.py, baum.py, pakete.py and zimmer.py.
# x to the right, y to the back, h up from the floor. Whoever stands in front (y about -2.2) with the eyes 1.27 m above the floor sees what the photo shows.
# px(), py(): places read off the photo (1086 x 1448 points), for things as far away as the two people.
import numpy as np, json, sys
SF,ST,SP=200,165,110                               # cells a metre: the two figures, the tree, the parcels
U=200; G=24                                        # cells of the scene per metre; the layer of the scene on which the figures stand (top of the floor)
px=lambda p:(np.asarray(p,float)-543)/1250
py=lambda p:1.76-(np.asarray(p,float)-105)/1250
TREE=(-.50,.86)                                    # the trunk
BOXES=[(-.88,-.42,.44,.80,0,.33),(-.83,-.44,.48,.79,.33,.60),(-.80,-.43,.50,.78,.60,.72),(-1.36,-.98,.40,.74,0,.23),(-1.30,-1.06,.46,.68,.23,.35),(-1.06,-.76,.06,.33,0,.16),(-.34,-.06,.46,.72,0,.19)]    # parcels: x, y, h
PAL=[None]; ALT={}
def C(c,glow=0,light=None,fx=None,a=0,s=0):        # c: LDraw code, or several that take turns layer by layer; light: free RGB of what shines out of it; fx: how it shines (pulse, flicker); a: it rests on something outside of its volume; s: it keeps its studs
    if isinstance(c,tuple): k=dict(turns=[C(q,glow,light,fx,a,s) for q in c])
    else:
        k=dict(color=c)
        if glow:k['glow']=glow
        if light:k['glowColor']=light
        if fx:k['effect']=fx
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
class Vol:                                         # a box of voxels that is spoken to in metres. S cells a metre; x0.. in metres, laid on whole cells
    def __init__(s,S,x0,x1,y0,y1,h0,h1):
        s.S=S; s.HS=S*2.5; s.i0=[int(round(x0*S)),int(round(y0*S)),int(round(h0*s.HS))]; s.o=(s.i0[0]/S,s.i0[1]/S,s.i0[2]/s.HS); n=[int(round(x1*S))-s.i0[0],int(round(y1*S))-s.i0[1],int(round(h1*s.HS))-s.i0[2]]; s.V=np.zeros(n,np.uint8)
        s.X=((np.arange(n[0])+.5)/S+s.o[0])[:,None,None]; s.Y=((np.arange(n[1])+.5)/S+s.o[1])[None,:,None]; s.H=((np.arange(n[2])+.5)/s.HS+s.o[2]-1e-5)[None,None,:]
    def sub(s,lo,hi):                              # a part of the box, for work with masks: shares the cells
        w=object.__new__(Vol); w.S,w.HS=s.S,s.HS; q=[]
        for a_,b_,o,k,n in zip(lo,hi,s.o,(s.S,s.S,s.HS),s.V.shape): a=min(n,max(0,int(np.floor((a_-o)*k)))); b=max(0,min(n,int(np.ceil((b_-o)*k)))); q.append(slice(a,max(a,b)))
        w.V=s.V[tuple(q)]; w.o=tuple(o+c.start/k for o,c,k in zip(s.o,q,(s.S,s.S,s.HS))); w.X,w.Y,w.H=s.X[q[0]],s.Y[:,q[1]],s.H[:,:,q[2]]; w.q=q; return w
    def put(s,m,c):                                # m: mask, c: one colour or as many as there are cells; 0 leaves a cell as it is
        m=np.broadcast_to(m,s.V.shape)
        if np.ndim(c)==0: s.V[m]=c
        else: c=np.broadcast_to(c,s.V.shape); m=m&(c>0); s.V[m]=c[m]
    def box(s,x0,x1,y0,y1,h0,h1,c,empty=False):    # cells whose middle lies inside; at least one
        q=[]
        for lo,hi,o,k,n in((x0,x1,s.o[0],s.S,s.V.shape[0]),(y0,y1,s.o[1],s.S,s.V.shape[1]),(h0,h1,s.o[2],s.HS,s.V.shape[2])):
            a=int(np.floor((lo-o)*k+.5+1e-6)); b=int(np.floor((hi-o)*k+.5+1e-6)); b=max(b,a+1); q.append(slice(min(n,max(0,a)),min(n,max(b,0))))
        v=s.V[tuple(q)]
        if empty: v[v==0]=c
        else: v[...]=c
    def rod(s,P,R,c,flat=1.,empty=False,only=None): # a round bar along points, each with its own radius. c: colour, or a function of (part of the box, how far along 0-1, how far from the middle 0-1, mask)
        P=[np.array(q,float) for q in P]; R=np.broadcast_to(R,len(P)); n=max(1,len(P)-1)
        for i in range(n):
            a,b=P[i],P[min(i+1,len(P)-1)]; r0,r1=R[i],R[min(i+1,len(P)-1)]; r=max(r0,r1)+.012; w=s.sub(np.minimum(a,b)-r,np.maximum(a,b)+r)
            if not w.V.size: continue
            d=b-a; l=d@d or 1e-9; t=np.clip(((w.X-a[0])*d[0]+(w.Y-a[1])*d[1]+(w.H-a[2])*d[2])/l,0,1); D=np.sqrt((w.X-a[0]-t*d[0])**2+(w.Y-a[1]-t*d[1])**2+((w.H-a[2]-t*d[2])*flat)**2)/(r0+(r1-r0)*t); m=D<1
            if empty: m=m&(w.V==0)
            if only is not None: m=m&only(w)
            w.put(m,c(w,(i+t)/n,D,m) if callable(c) else c)
    def egg(s,c,r,col,keep=None,empty=False):      # c: middle, r: radii
        r=np.broadcast_to(r,3).astype(float); w=s.sub(np.array(c)-r-.01,np.array(c)+r+.01); a,b,k=(w.X-c[0])/r[0],(w.Y-c[1])/r[1],(w.H-c[2])/r[2]; q=a*a+b*b+k*k; m=q<1
        if keep: m=m&keep(a,b,k)
        if empty: m=m&(w.V==0)
        w.put(m,col(w,a,b,k) if callable(col) else col)
def smooth(rows,key=0):                            # rows of values at growing heights -> function of the height that gives all others, smooth in between
    R=np.array(rows,float); R=R[np.argsort(R[:,key])]; h=R[:,key]; d=np.gradient(R,h,axis=0)
    def f(x):
        x=np.clip(np.asarray(x,float),h[0],h[-1]); i=np.clip(np.searchsorted(h,x)-1,0,len(h)-2); e=h[i+1]-h[i]; t=((x-h[i])/e)[...,None]; e=e[...,None]; a,b,p,q=R[i],R[i+1],d[i]*e,d[i+1]*e; r=(2*t**3-3*t*t+1)*a+(t**3-2*t*t+t)*p+(3*t*t-2*t**3)*b+(t**3-t*t)*q; return [r[...,k] for k in range(R.shape[1]) if k!=key]
    return f
def ring(w,f,n=2.3):                               # a body given by cuts: f(h) -> middle x, middle y, half width left, right, half depth in front, behind. -> how far outside of the skin in metres, angle (0 in front, + to the right), way round from the middle of the front
    cx,cy,l,r,a,b=[q for q in f(w.H)]; dx,dy=w.X-cx,w.Y-cy; W=np.where(dx<0,l,r); D=np.where(dy<0,a,b); u,v=dx/W,dy/D; e=(np.abs(u)**n+np.abs(v)**n)**(1/n); th=np.arctan2(u,-v); return (e-1)*np.minimum(W,D),th,th*(W*.62+D*.38)
def curve(P,n=12):                                 # a smooth line through points (any number of values each)
    P=np.array(P,float); Q=np.vstack([2*P[0]-P[1],P,2*P[-1]-P[-2]]); r=[]
    for i in range(1,len(P)):
        a,b,c,d=Q[i-1:i+3]; t=np.arange(n)[:,None]/n; r.append(.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3))
    return np.vstack(r+[P[-1:]])
def seg(x,y,a,b):                                  # distance to a line
    (p,q),(r,s)=a,b; l=(r-p)**2+(s-q)**2; t=np.clip(((x-p)*(r-p)+(y-q)*(s-q))/l,0,1) if l else 0; return np.hypot(x-p-t*(r-p),y-q-t*(s-q))
def lines(x,y,P):                                  # distance to a line of points
    d=np.full(np.broadcast(x,y).shape,1e9)
    for a,b in zip(P[:-1],P[1:]): d=np.minimum(d,seg(x,y,a,b))
    return d
def inside(x,y,P):                                 # inside of a polygon
    r=np.zeros(np.broadcast(x,y).shape,bool)
    for (a,b),(c,d) in zip(P,P[1:]+P[:1]): r^=((b>y)!=(d>y))&(x<(c-a)*(y-b)/((d-b) or 1e-9)+a)
    return r
def shift(m,k,ax):
    r=np.zeros_like(m); s=[slice(None)]*3; t=[slice(None)]*3
    if k>0: s[ax]=slice(k,None); t[ax]=slice(None,-k)
    else: s[ax]=slice(None,k); t[ax]=slice(-k,None)
    r[tuple(s)]=m[tuple(t)]; return r
def core(V,col,where=True,up=4):                   # what nobody can see gets one plain colour: two to five cells below the skin, in turn, so that skin and core hold on to each other
    m=V>0; lv=[]
    for k in range(5): m=m&shift(m,1,0)&shift(m,-1,0)&shift(m,1,1)&shift(m,-1,1); lv.append(m)
    full=V>0; cov=full.copy()
    for k in range(1,up+1): cov&=shift(full,k,2)&shift(full,-k,2)
    kk=np.arange(V.shape[2]); r=np.zeros_like(full)
    for j,n in enumerate((1,1,1,3,3,3,2,2,2,4,4,4)): r[:,:,kk%12==j]=lv[n][:,:,kk%12==j]
    r&=cov&np.broadcast_to(where,V.shape)
    for q in range(0,V.shape[2]-2,3): r[:,:,q:q+3]=r[:,:,q:q+3].all(2,keepdims=True)      # the same in three layers: one real brick
    r[:,:,V.shape[2]//3*3:]=False; V[r]=np.broadcast_to(col,V.shape)[r]; return int(r.sum())
NAMES=[]
def save(n,v,**more):                              # v: Vol. Colours that take turns are settled here
    V=v.V.copy()
    for i,t in ALT.items():
        for k in range(len(t)):
            w=V[:,:,k::len(t)]; w[w==i]=t[k]
    assert V.max()<len(PAL)<256; V.transpose(2,1,0).tofile(n+'.raw'); pal=[p if p and 'turns' not in p else {'color':0} if p else None for p in PAL]
    json.dump(dict(pal=pal,dim=list(V.shape),o=[v.o[0]*U,v.o[1]*U,G+v.o[2]*U*2.5],scale=U/v.S,**more),open(n+'.json','w')); NAMES.append(n); print(n,V.shape,'cells',int((V>0).sum()),'colours',len(np.unique(V))-1)
def names(f): json.dump(NAMES,open('namen-'+f+'.json','w'))
