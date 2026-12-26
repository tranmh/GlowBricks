# map data -> grid. x: east, y: north. One cell is M metres; a cell of height is 2.5 layers. The data (dem/, osm/, not under version control) lie next to this script; nothing is downloaded.
import json,math,os,numpy as np
from PIL import Image,ImageDraw
src=lambda f:os.path.join(os.path.dirname(os.path.abspath(__file__)),f)
M=3.35; NX,NY=1280,768; LON,LAT=-77.0528,38.8793; KX=111320*math.cos(math.radians(38.891)); KY=111014
def cell(lon,lat): return (lon-LON)*KX/M,(lat-LAT)*KY/M
def pts(g): return [cell(p['lon'],p['lat']) for p in g if p]
X,Y=np.meshgrid(np.arange(NX)+.5,np.arange(NY)+.5,indexing='ij')
def dem():
    T=[tuple(map(int,l.split())) for l in open(src('tiles.txt'))]; xs=sorted({a for a,_ in T}); ys=sorted({b for _,b in T}); A=np.zeros((256*len(ys),256*len(xs)))
    for a,b in T:
        q=np.asarray(Image.open(src(f'dem/{a}_{b}.png')).convert('RGB')).astype(float); i,j=ys.index(b)*256,xs.index(a)*256; A[i:i+256,j:j+256]=q[...,0]*256+q[...,1]+q[...,2]/256-32768
    lon,lat=LON+X*M/KX,LAT+Y*M/KY; Z=2**15; px=((lon+180)/360*Z-xs[0])*256-.5; py=((1-np.arcsinh(np.tan(np.radians(lat)))/math.pi)/2*Z-ys[0])*256-.5
    i,j=np.floor(py).astype(int),np.floor(px).astype(int); fy,fx=py-i,px-j; return (A[i,j]*(1-fx)+A[i,j+1]*fx)*(1-fy)+(A[i+1,j]*(1-fx)+A[i+1,j+1]*fx)*fy
def paint(polys,holes=(),line=0,width=1,box=None):
    x0,y0,w,h=box or (0,0,NX,NY); im=Image.new('L',(w,h)); d=ImageDraw.Draw(im); f=lambda p:[(a-x0-.5,b-y0-.5) for a,b in p]
    for p in polys:
        if line and len(p)>1:
            d.line(f(p),fill=1,width=max(1,round(width)))
            if width>=4:
                r=width/2-.6
                for a,b in f(p): d.ellipse((a-r,b-r,a+r,b+r),fill=1)
        elif len(p)>2: d.polygon(f(p),fill=1)
    for p in holes:
        if len(p)>2: d.polygon(f(p),fill=0)
    return np.asarray(im).T>0
def rings(ms):
    L=[[(round(p['lon'],7),round(p['lat'],7)) for p in m['geometry'] if p] for m in ms if m.get('geometry')]; L=[l for l in L if len(l)>1]; out=[]
    while L:
        r=L.pop(0); go=True
        while r[0]!=r[-1] and go:
            go=False
            for k,l in enumerate(L):
                if l[0]==r[-1]: r=r+l[1:]; L.pop(k); go=True; break
                if l[-1]==r[-1]: r=r+l[::-1][1:]; L.pop(k); go=True; break
        out.append([cell(*p) for p in r])
    return out
def shape(e): # outer and inner rings of a way or relation
    if e['type']=='way': return [pts(e.get('geometry',[]))],[]
    m=e.get('members',[]); return rings([q for q in m if q.get('role')!='inner']),rings([q for q in m if q.get('role')=='inner'])
def blur(a,n):
    for ax in(0,1):
        p=np.pad(a,[(n,n) if k==ax else (0,0) for k in(0,1)],mode='edge'); c=np.cumsum(p,axis=ax); c=np.insert(c,0,0,axis=ax); k=2*n+1
        a=(np.take(c,range(k,c.shape[ax]),ax)-np.take(c,range(0,c.shape[ax]-k),ax))/k
    return a
def grow(m,n=1):
    for _ in range(n): p=np.pad(m,1); m=m|p[2:,1:-1]|p[:-2,1:-1]|p[1:-1,2:]|p[1:-1,:-2]
    return m
def grow8(m): p=np.pad(m,1); q=p[2:]|p[:-2]|p[1:-1]; return q[:,2:]|q[:,:-2]|q[:,1:-1]
def noise(s,seed):
    r=np.random.default_rng(seed).random((int(NX/s)+3,int(NY/s)+3)); a,b=X/s,Y/s; i,j=a.astype(int),b.astype(int); f,g=a-i,b-j; f=f*f*(3-2*f); g=g*g*(3-2*g)
    return (r[i,j]*(1-f)+r[i+1,j]*f)*(1-g)+(r[i,j+1]*(1-f)+r[i+1,j+1]*f)*g
BLD,AREA,ROAD,TREE=[json.load(open(src(f'osm/{f}.json')))['elements'] for f in('bld','area','road','tree')]
