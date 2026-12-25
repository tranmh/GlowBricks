import numpy as np, math
PAL=[None]
def C(c,glow=0,fx=None):
    k=dict(color=c)
    if glow:k['glow']=glow
    if fx:k['effect']=fx
    if k not in PAL:
        PAL.append(k); assert len(PAL)<=256,'too many colours'
    return PAL.index(k)
def vnoise(X,Y,s,seed):
    X=X-X.min();Y=Y-Y.min();a,b=X/s,Y/s;r=np.random.default_rng(seed).random((int(a.max())+3,int(b.max())+3));i,j=a.astype(int),b.astype(int);f,g=a-i,b-j;f=f*f*(3-2*f);g=g*g*(3-2*g)
    return (r[i,j]*(1-f)+r[i+1,j]*f)*(1-g)+(r[i,j+1]*(1-f)+r[i+1,j+1]*f)*g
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
