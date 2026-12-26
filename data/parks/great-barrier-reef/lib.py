import numpy as np, math, os, re
PAL=[None]
# colours: c is an LDraw code, or several that take turns from layer to layer (build.mjs); what glows keeps a free colour for its light
def C(c,glow=0,light=None):
    k=dict(color=c)
    if glow:k['glowColor']=light;k['glow']=glow
    if k not in PAL:
        PAL.append(k); assert len(PAL)<=256,'too many colours'
    return PAL.index(k)
def RGB(c): # of a code, for the pictures of this script
    if not _T:_T.update({int(a):[int(b[i:i+2],16) for i in(0,2,4)] for a,b in re.findall(r"\[(\d+), '\w+', 0x([0-9a-f]{6})",open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../../src/engine/ldraw/colors.ts')).read())})
    return _T[c[0] if isinstance(c,(tuple,list)) else c]
_T={}
def U(h): # half cells to layers of 0.4 cells: levels, never thicknesses
    k=np.floor(np.asarray(h)*1.25+.5).astype(int); return k if k.ndim else int(k)
def vnoise(X,Y,s,seed):
    X=X-X.min();Y=Y-Y.min();a,b=X/s,Y/s;r=np.random.default_rng(seed).random((int(a.max())+3,int(b.max())+3));i,j=a.astype(int),b.astype(int);f,g=a-i,b-j;f=f*f*(3-2*f);g=g*g*(3-2*g)
    return (r[i,j]*(1-f)+r[i+1,j]*f)*(1-g)+(r[i,j+1]*(1-f)+r[i+1,j+1]*f)*g
def blades(shape,seed,l=8): # one random number for every blade of l x 1 cells: with it two codes are mixed to a tone that LDraw does not have
    r=np.random.default_rng(seed);o=r.integers(0,l,shape[1]);u=r.random((shape[0]//l+2,shape[1]));x,y=np.indices(shape);return u[(x+o[y])//l,y]
def pick(n,p): return np.asarray(p,np.uint8)[np.clip((n*len(p)).astype(int),0,len(p)-1)]
def hollow(V,a=2,b=3):
    """removes what is enclosed on all sides; below the ground counts as solid"""
    S=V>0
    for ax,n in((0,a),(1,a),(2,b)):
        o=S.copy()
        for k in range(1,n+1):
            s=np.zeros_like(S);sl=[slice(None)]*3;tl=[slice(None)]*3
            sl[ax]=slice(k,None);tl[ax]=slice(None,-k);s[tuple(tl)]=S[tuple(sl)];o&=s
            s=np.full_like(S,ax==2);s[tuple(sl)]=S[tuple(tl)];o&=s
        S=o
    V[S]=0
