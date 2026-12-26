# The plan of the Louise Weiss building and of its surroundings in metres, x: east, y: north, from a point near the middle of the tower; the colours; helpers. Used by vox.py and land.py
import numpy as np
PAL=[None]
def C(c,glow=0,light=None,fx=None,g=0):          # c: LDraw code; light: free RGB of what shines out of it; g: the part of the building it belongs to
    k=dict(color=c)
    if glow:k['glow']=glow
    if light:k['glowColor']=light
    if fx:k['effect']=fx
    if g:k['g']=g
    if k not in PAL:PAL.append(k)
    return PAL.index(k)
def part(i,g):                                   # the same look in another part
    k={a:b for a,b in PAL[i].items() if a!='g'}; k['g']=g
    if k not in PAL:PAL.append(k)
    return PAL.index(k)
def hsh(a,b,c=0):
    a,b,c=[np.asarray(q).astype(np.int64) for q in(a,b,c)]; h=(a*73856093^b*19349663^c*83492791)&0xffffffff; h=(h^(h>>15))*0x5bd1e995&0xffffffff; h=(h^(h>>13))*0x27d4eb2d&0xffffffff
    return ((h^(h>>15))&0xffff)/65536.
pick=lambda p,k:np.asarray(p,np.uint8)[np.minimum((np.asarray(k)*len(p)).astype(int),len(p)-1)]
def near(P,x,y):                                  # distance to a line of points, and metres along it
    P=np.asarray(P,float); d=np.full(x.shape,1e9); s=np.zeros(x.shape); at=0
    for (a,b),(c,e) in zip(P[:-1],P[1:]):
        l=np.hypot(c-a,e-b); t=np.clip(((x-a)*(c-a)+(y-b)*(e-b))/l**2,0,1); q=np.hypot(x-a-t*(c-a),y-b-t*(e-b)); m=q<d; d[m]=q[m]; s[m]=(at+t*l)[m]; at+=l
    return d,s,at
def inside(P,gx,gy):
    P=np.asarray(P,float); r=np.zeros(gx.shape,bool)
    for (a,b),(c,e) in zip(P,np.roll(P,-1,0)):
        if b!=e: r^=((b>gy)!=(e>gy))&(gx<(c-a)*(gy-b)/(e-b)+a)
    return r
def soft(P,n=3):                                  # round the corners, keep the ends
    P=np.asarray(P,float)
    for _ in range(n): P=np.concatenate([P[:1],np.stack([.75*P[:-1]+.25*P[1:],.25*P[:-1]+.75*P[1:]],1).reshape(-1,2)[1:-1],P[-1:]])
    return P
EAST=soft([(20,140.3),(72,93.5),(122,46.5),(135,24),(138.6,0),(133,-26),(108,-59),(80,-88),(56,-111),(3,-148.8)])
TX,TY,TR=3.5,0.,49.2; GAP=55.                   # the tower, and the round gap between it and the wing
arc=[(TX+GAP*np.cos(a),TY+GAP*np.sin(a)) for a in np.radians(np.linspace(-93,85.5,80))]
WEST=[(3,-148.8),(arc[0][0],arc[0][1])]+arc[1:]+[(20,140.3)]
FOOT=np.concatenate([EAST,WEST[1:-1]])
