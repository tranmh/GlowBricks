# Parts that the engine and the coaches share: bogies, small bulbs, garlands, balls, bodies turned about an upright axis, letters on a side wall. All sizes in metres, h from the top of the rails
from plan import *
BLACK=C(0); DARK=C(8); IRON=C(72); STEEL=C(71); SILVER=C(151); RED=C(4); RED2=C(320); GOLD=C(424); GOLD2=C(14); BROWN=C(70); WHITE=C(15); BLACKR=C(0,a=1); REDR=C(4,a=1)
BULB='#ffd488'; LED=C(18,1,BULB); LAMP=C(15,1,'#fff6da'); GREENS=[C(288),C(2),C(288),C(10)]; BALLS=[C(4),C(10),C(151),C(4),C(2),C(14)]
def bulb(v,x,y,h,n,c=None):                        # one small lamp on a surface at x, y, h that looks to n: '+x', '-x', '+y', '-y', '+z'. It sits two cells deep in the wall and sticks out by one
    q=[(x-v.o[0])*v.S,(y-v.o[1])*v.S,(h-v.o[2])*v.HS]; a='xyz'.index(n[1]); s=1 if n[0]=='+' else -1; e=[]
    for k in range(3):
        if k==a: p=int(round(q[k])); b=(p-2,p+1) if s>0 else (p-1,p+2); b=(p-3,p+4) if k==2 else b
        else: w=2 if k<2 else 5; p=int(round(q[k]-w/2)); b=(p,p+w)
        e.append(slice(max(0,b[0]),min(v.V.shape[k],b[1])))
    v.V[tuple(e)]=LED if c is None else c
def row(v,P,step,n,c=None):                        # bulbs along a line of points
    P=np.array(P,float); D=np.r_[0,np.cumsum(np.linalg.norm(np.diff(P,axis=0),axis=1))]; k=max(1,int(round(D[-1]/step)))
    for t in np.linspace(0,D[-1],k+1): bulb(v,*[np.interp(t,D,P[:,a]) for a in range(3)],n,c)
    return k+1
def turned(v,x,y,P,c,inside=None):                 # P: heights and radii from below to above; inside: the same for a hollow
    w=v.sub(x-.7,x+.7,y-.7,y+.7,P[0][0],P[-1][0]); d=np.hypot(w.X-x,w.Y-y); hh=[p[0] for p in P]; m=d<np.interp(w.H.ravel(),hh,[p[1] for p in P])[None,None,:]
    if inside is not None: m=m&~((d<np.interp(w.H.ravel(),[p[0] for p in inside],[p[1] for p in inside])[None,None,:])&(w.H>inside[0][0]))
    w.put(m,c)
def lying(v,x0,x1,y,h,r,c):                        # a round body along x
    w=v.sub(x0,x1,y-r-.02,y+r+.02,h-r-.02,h+r+.02); w.put((np.hypot(w.Y-y,w.H-h)<r)&(w.X>x0)&(w.X<x1),c)
def across(v,x,h,y0,y1,r,c):                       # a round body along y
    w=v.sub(x-r-.02,x+r+.02,y0,y1,h-r-.02,h+r+.02); w.put((np.hypot(w.X-x,w.H-h)<r)&(w.Y>y0)&(w.Y<y1),c)
def ball(v,x,y,h,r,c):
    w=v.sub(x-r-.02,x+r+.02,y-r-.02,y+r+.02,h-r-.02,h+r+.02); w.put((w.X-x)**2+(w.Y-y)**2+(w.H-h)**2<r*r,c)
def garland(v,P,r,seed=0,empty=True):              # fir twigs along points
    P=np.array(P,float); lo,hi=P.min(0)-r-.05,P.max(0)+r+.05; w=v.sub(lo[0],hi[0],lo[1],hi[1],lo[2],hi[2]); X,Y,H=np.broadcast_arrays(w.X,w.Y,w.H); d=np.full(X.shape,9.)
    for a,b in zip(P[:-1],P[1:]):
        q=b-a; t=np.clip(((X-a[0])*q[0]+(Y-a[1])*q[1]+(H-a[2])*q[2])/(q@q),0,1); d=np.minimum(d,np.sqrt((X-a[0]-t*q[0])**2+(Y-a[1]-t*q[1])**2+(H-a[2]-t*q[2])**2))
    m=d<r*(.62+.75*noise(X*38,Y*38,H*38,seed)); c=pick(GREENS,noise(X*30,Y*30,H*40,seed+3)); w.put(m,c,empty=empty)
def side(v,b,x,h,y,s,px,ph,c,depth=2):             # a word b on the wall at y that looks to the side s (-1: to the front): its middle at x, h; one point is px cells wide and ph layers high; it lies in the wall, depth cells deep
    n,m=b.shape; i0=int(round((x-v.o[0])*v.S-n*px/2)); k0=int(round((h-v.o[2])*v.HS-m*ph/2)); j=int(round((y-v.o[1])*v.S)); e=slice(j,j+depth) if s<0 else slice(j-depth,j)
    for i in range(n):
        for q in range(m):
            if b[i,q]: a=i0+(i if s<0 else n-1-i)*px; v.V[a:a+px,e,k0+q*ph:k0+q*ph+ph]=c
def frame(v,x0,x1,h0,h1,y,s,t,c,r=.0,depth=2):     # a line around a field on a side wall, with round corners
    w=v.sub(x0-.01,x1+.01,y-.05,y+.05,h0-.01,h1+.01); j=(w.Y-y)*-s*v.S; X,H=w.X-(x0+x1)/2,w.H-(h0+h1)/2; q=lambda a,b,r_: np.hypot(np.maximum(np.abs(X)-a+r_,0),np.maximum(np.abs(H)-b+r_,0))-r_
    a,b=(x1-x0)/2,(h1-h0)/2; m=(np.maximum(np.maximum(np.abs(X)-a,np.abs(H)-b),q(a,b,r) if r else -1)<0)&~((np.maximum(np.abs(X)-a+t,np.abs(H)-b+t*.8)<0)&((q(a-t,b-t*.8,max(.001,r-t))<0) if r else True)); w.put(m&(j>0)&(j<depth),c)
def scroll(v,x,h,y,s,size,flip,c,depth=2):         # a curl of gold leaf, as sign painters like it
    w=v.sub(x-size*1.6,x+size*1.6,y-.05,y+.05,h-size*1.2,h+size*1.2); j=(w.Y-y)*-s*v.S; X,H=(w.X-x)*flip/size,(w.H-h)/size; r=np.hypot(X,H); t=np.arctan2(H,X); k=(r-.12-.105*((t+np.pi)%(2*np.pi)))%.66; m=(r<.80)&(k<.21)
    m=m|((np.abs(H-.75*np.sin(np.clip(X,0,1.5)*2.1))<.12)&(X>.3)&(X<1.5))|(np.hypot(X-1.35,H-.3)<.16); w.put(m&(j>0)&(j<depth),c)
def wheel(v,x,s,r=.165):                           # a small wheel, |y| .275 to .345
    y=s*.31; w=v.sub(x-r-.02,x+r+.02,y-.04,y+.04,0,2*r+.02); d=np.hypot(w.X-x,w.H-r); m=(d<r)&(np.abs(w.Y-y)<.035); low=w.H<.011; out=(w.Y-y)*s>.012; w.put(m&~low,BLACK); w.put(m&low,BLACKR); w.put(m&~low&out&(d<r-.035)&(d>r-.055),IRON); w.put(m&~low&out&(d<.05),STEEL); w.put(m&~low&(d<r-.055)&(d>.06)&out&(np.abs((np.arctan2(w.H-r,w.X-x)/(2*np.pi)*6)%1-.5)<.2),DARK)
def bogie(v,x,base,top,r=.165):                    # two pairs of wheels under a frame of flat iron; top: the underside of what rests on it
    a=base/2
    for q in(-a,a):
        for s in(-1,1): wheel(v,x+q,s,r)
        across(v,x+q,r,-.29,.29,.028,STEEL)
    for s in(-1,1):
        y=lambda p,q:sorted((s*p,s*q)); v.box(x-a-.16,x+a+.16,*y(.365,.40),r+.04,r+.10,BLACK); v.box(x-a+.10,x+a-.10,*y(.365,.40),r-.09,r-.045,BLACK)
        for q in(-1,1):
            v.box(x+q*a-.055,x+q*a+.055,*y(.35,.425),r-.06,r+.06,DARK); across(v,x+q*a,r,*y(.40,.44),.032,STEEL); v.box(x+q*(a-.12)-.02,x+q*(a-.12)+.02,*y(.365,.40),r-.09,r+.10,BLACK); v.box(x+q*(a+.14)-.018,x+q*(a+.14)+.018,*y(.33,.41),r-.03,r+.10,IRON)
        for q in(-.07,.07): turned(v,x+q,s*.385,[(r-.045,.03),(r+.04,.03)],IRON); [turned(v,x+q,s*.385,[(h,.036),(h+.011,.036)],STEEL) for h in np.arange(r-.04,r+.03,.022)]
        v.box(x-.13,x+.13,*y(.36,.42),r+.10,top,BLACK)
        for q in(-.10,0,.10): v.box(x+q-.012,x+q+.012,*y(.42,.432),r+.115,r+.14,STEEL)
    v.box(x-.10,x+.10,-.38,.38,r+.04,top,BLACK); v.box(x-a-.16,x-a-.12,-.38,.38,r+.04,r+.10,BLACK); v.box(x+a+.12,x+a+.16,-.38,.38,r+.04,r+.10,BLACK)
def regroup(v,m,g):                                # the cells of a mask become part g
    m=np.broadcast_to(m,v.V.shape)&(v.V>0); q=v.V[m]
    for i in np.unique(q): p=dict(PAL[i]); q[q==i]=C(p['color'],p.get('glow',0),p.get('glowColor'),g,p.get('a',0),p.get('s',0),p.get('effect'))
    v.V[m]=q
