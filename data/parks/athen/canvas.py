# A voxel canvas (0 empty, 1-254 palette, 255 taken by a whole brick) with whole bricks: columns, slopes, cones, domes, flames.
import numpy as np,os,re
RGB={int(a):[int(b[i:i+2],16) for i in(0,2,4)] for a,b in re.findall(r"\[(\d+), '\w+', 0x([0-9a-f]{6}),",open(os.path.dirname(os.path.abspath(__file__))+'/../../../src/engine/ldraw/colors.ts').read())}
PAL=[None]; WAS=[None]
def C(code,was,glow=0,fx=None): # an LDraw code; was: the colour before there were codes, which is also the colour of the light
    assert code in RGB; k=dict(color=code)
    if glow:k['glow']=glow; k['glowColor']=was
    if fx:k['effect']=fx
    if (k,was) not in WAS:PAL.append(k); WAS.append((k,was))
    assert len(PAL)<255
    return WAS.index((k,was))
def dims(b):
    fam,_,s=b.rpartition('-')
    if b=='flame':return 1,1,4
    w,d=map(int,s.split('x')); return w,d,{'round-brick':3,'round-plate':1,'plate':1,'cone-brick':3 if w==1 else 6,'dome-brick':3 if w==2 else 5,'slope-brick':3}[fam]
class Canvas:
    def __init__(s,x,y,z): s.V=np.zeros((x,y,z),np.uint8); s.F=[]; s.shape=(x,y,z)
    def box(s,x0,x1,y0,y1,z0,z1,c):
        if x1>x0 and y1>y0 and z1>z0: s.V[max(0,int(x0)):max(0,int(x1)),max(0,int(y0)):max(0,int(y1)),max(0,int(z0)):max(0,int(z1))]=c
    def fix(s,b,x,y,z,c,rot=0):
        w,d,h=dims(b)
        if rot%2:w,d=d,w
        x,y,z=int(x),int(y),int(z)
        if x<0 or y<0 or z<0 or x+w>s.shape[0] or y+d>s.shape[1] or z+h>s.shape[2]: return
        s.V[x:x+w,y:y+d,z:z+h]=255; s.F.append((b,x,y,z,rot%4,c,w,d,h))
    def col(s,x,y,z,h,c,n=2): # a round column, h layers
        for k in range(0,h-h%3,3): s.fix(f'round-brick-{n}x{n}',x,y,z+k,c)
        for k in range(h-h%3,h): s.fix(f'round-plate-{n}x{n}',x,y,z+k,c)
    def turned(s,r):
        r%=4
        for _ in range(r):
            t=Canvas(1,1,1); t.V=np.rot90(s.V,1,(0,1)); t.shape=t.V.shape; D=s.shape[1]
            t.F=[(b,D-(y+d),x,z,(q+1)%4,c,d,w,h) for b,x,y,z,q,c,w,d,h in s.F]; s=t
        return s
    def put(s,a,x,y,z,rot=0,middle=True):
        a=a.turned(rot); n,m,k=a.shape; x,y,z=int(x)-(n//2 if middle else 0),int(y)-(m//2 if middle else 0),int(z)
        assert x>=0 and y>=0 and x+n<=s.shape[0] and y+m<=s.shape[1],(x,y,n,m)
        k=min(k,s.shape[2]-z); v=s.V[x:x+n,y:y+m,z:z+k]; q=a.V[:,:,:k]; v[q>0]=q[q>0]
        s.F+=[(b,i+x,j+y,l+z,r,c,w,d,h) for b,i,j,l,r,c,w,d,h in a.F if l+h<=k]; return x,y,n,m
    def finish(s): # whole bricks that something was built over are dropped
        taken=np.zeros(s.shape,bool); keep=[]
        for f in reversed(s.F):
            b,x,y,z,r,c,w,d,h=f; q=np.s_[x:x+w,y:y+d,z:z+h]
            if (s.V[q]==255).all() and not taken[q].any(): taken[q]=True; keep.append(f)
        s.V[(s.V==255)&~taken]=0; gone=[f for f in s.F if f not in keep] if len(s.F)<1000 else []; print('whole bricks',len(keep),'dropped',len(s.F)-len(keep),*[f[:4] for f in gone]); return [[b,x,y,z,r,int(c)] for b,x,y,z,r,c,*_ in keep[::-1]]
