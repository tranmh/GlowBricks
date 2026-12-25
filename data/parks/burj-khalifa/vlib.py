import numpy as np, json
class Lib:
    def __init__(s): s.pal=[None]; s.parts={}; s.asm=[]
    def C(s,c,glow=0,fx=None,stud=False,light=None):   # c: LDraw code, light: colour of the glow (free)
        assert isinstance(c,int); k=dict(color=c)
        if light:k['glowColor']=light
        if glow:k['glow']=glow
        if fx:k['effect']=fx
        if stud:k['_stud']=1
        if k not in s.pal:s.pal.append(k)
        assert len(s.pal)<255
        return s.pal.index(k)
    def part(s,name,V,lo,mode='ground',anchor=-1,top=False):
        nz=np.argwhere(V); a=nz.min(0); b=nz.max(0)+1; W=V[a[0]:b[0],a[1]:b[1],a[2]:b[2]]
        W.transpose(2,1,0).tofile(name.replace(' ','_')+'.raw'); s.parts[name]=dict(dim=[int(q) for q in W.shape],lo=[int(l+q) for l,q in zip(lo,a)],mode=mode,anchor=int(anchor-a[2]) if anchor>=0 else -1,top=bool(top and b[2]==V.shape[2]),cells=int((W>0).sum()))
    def assembly(s,name,kids,n=1): s.asm.append(dict(name=name,kids=kids,n=n))   # kids: [part, dx, dy, dz(layers), rot]
    def save(s): json.dump(dict(pal=s.pal,parts=s.parts,asm=s.asm),open('meta.json','w'))
def U(h): return np.floor(np.asarray(h)*1.25+.5).astype(int)   # a level in the old layers of half a cell -> layers of 0.4 of a cell. For levels only, never for thicknesses
def hsh(a,b,c=0):
    a,b,c=[np.asarray(q).astype(np.int64) for q in(a,b,c)]; h=(a*73856093^b*19349663^c*83492791)&0xffffffff; h=(h^(h>>15))*0x5bd1e995&0xffffffff; h=(h^(h>>13))*0x27d4eb2d&0xffffffff
    return ((h^(h>>15))&0xffff)/65536.
def erode(m):
    p=np.pad(m,1); return m&p[2:,1:-1]&p[:-2,1:-1]&p[1:-1,2:]&p[1:-1,:-2]
def dilate(m):
    p=np.pad(m,1); return m|p[2:,1:-1]|p[:-2,1:-1]|p[1:-1,2:]|p[1:-1,:-2]
