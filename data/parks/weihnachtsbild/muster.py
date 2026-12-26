# Patterns, drawn on a flat sheet: u to the right, w up, both in metres. Every function gives numbers; who calls it chooses the colours.
# stickerei: 1 petal, 2 edge of a petal, 3 pearl, 4 leaf, 5 edge of a leaf, 6 stem of small beads, 0 cloth
from plan import *
def flower(A,U_,W,u,w,R,rot=0.):
    x,y=U_-u,W-w; r=np.hypot(x,y); m=r<R*1.05
    if not m.any(): return
    f=np.arctan2(x,y)-rot; k=np.abs(np.cos(2.5*f)); e=R*(.58+.42*k**.7); q=r/e; A[m&(q<1.02)]=2; A[m&(q<.74)&(k>.38)]=1; A[r<max(R*.24,.0036)]=3
def leaf(A,U_,W,u,w,a,l,b):                        # from u,w in direction a (0: up, + to the right)
    x,y=U_-u,W-w; t=(x*np.sin(a)+y*np.cos(a))/l; n=np.abs(x*np.cos(a)-y*np.sin(a)); m=(t>0)&(t<1); e=b*np.sin(np.pi*np.clip(t,0,1)**.85)**.8; A[m&(n<e)]=5; A[m&(n<e*.55)]=4
def spray(A,U_,W,P,flowers,R=.024,l=.027,step=.026,seed=1,start=0.,both=True):   # a stem through points, leaves on both sides, flowers
    r=np.random.default_rng(seed); C_=curve(P,14); D=np.concatenate([[0],np.cumsum(np.hypot(*np.diff(C_,axis=0).T))]); b=C_.min(0)-.05; c=C_.max(0)+.05; box=(U_>b[0])&(U_<c[0])&(W>b[1])&(W<c[1])
    d=np.where(box,1.,9.); i=np.where(box); d[i]=lines(U_[i],W[i],C_); A[(d<.0030)]=6; s=1
    for t in np.arange(start+.012,D[-1]+.004,step):
        p=[np.interp(t,D,C_[:,k]) for k in(0,1)]; q=[np.interp(min(t+.004,D[-1]),D,C_[:,k])-np.interp(t-.004,D,C_[:,k]) for k in(0,1)]; a=np.arctan2(q[0],q[1])
        for z in((s,-s) if both and r.random()<.45 else (s,)): leaf(A,U_,W,p[0],p[1],a+z*r.uniform(.6,1.05),l*r.uniform(.8,1.12),.0068)
        s=-s
    p,q=C_[-1],C_[-1]-C_[-3]; leaf(A,U_,W,p[0],p[1],np.arctan2(q[0],q[1]),l,.0066)
    for f in flowers: flower(A,U_,W,f[0],f[1],R*(f[2] if len(f)>2 else 1.),r.uniform(0,1.2))
def paisley(U_,W,t=.040):                          # curled drops. 1 white line, 2 light blue, 3 lilac, 4 blue, 0 dark ground
    A=np.zeros(np.broadcast(U_,W).shape,np.uint8); g=np.floor(W/(t*1.05)); row=W/(t*1.05)-g; o=.5*(g%2); c=np.floor(U_/t+o); x=(U_/t+o-c-.5); y=(row-.45); s=np.where((c+g)%2>0,1.,-1.); x=x*s; y=y*np.where(hsh(c.astype(int)+50,g.astype(int)+50,3)<.5,1.,-1.)
    x2=x-.55*np.clip(y,-.2,1)**2*1.6+.06; d=np.hypot(x2/(.40*np.clip(1-.9*np.clip(y,0,1),.18,1)),np.where(y<0,(y+.05)/.36,y/.52)); A[d<1.02]=1; A[d<.76]=np.where(hsh(c.astype(int)+50,g.astype(int)+50,5)<.5,4,3)[d<.76]; A[d<.42]=2; A[np.hypot(x-.42,y+.36)<.10]=2; A[np.hypot(x+.40,y-.40)<.09]=3
    return A
