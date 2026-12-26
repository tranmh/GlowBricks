# map data -> grids of the model. x: right = American side, y: back = down the river. One cell is M metres.
import json,math,os,numpy as np
from PIL import Image,ImageDraw
M=1.8; NX,NY=600,1080; TH=math.radians(24); LON,LAT=-79.0738,43.0832; KX=111320*math.cos(math.radians(43.083)); KY=111130
OX,OY=315,520
src=lambda f:os.path.join(os.path.dirname(os.path.abspath(__file__)),f) # the map data lie next to this script
def cell(lon,lat):
    e,n=(np.asarray(lon)-LON)*KX,(np.asarray(lat)-LAT)*KY
    return (e*math.cos(TH)-n*math.sin(TH))/M+OX,(e*math.sin(TH)+n*math.cos(TH))/M+OY
def pts(g): return [tuple(float(v) for v in cell(p['lon'],p['lat'])) for p in g if p]
X,Y=np.meshgrid(np.arange(NX)+.5,np.arange(NY)+.5,indexing='ij')
def dem():
    T=[l.split() for l in open(src('tiles.txt'))]; xs=sorted({int(a) for a,_ in T}); ys=sorted({int(b) for _,b in T}); A=np.zeros((256*len(ys),256*len(xs)))
    for a,b in T:
        q=np.asarray(Image.open(src(f'dem/{a}_{b}.png')).convert('RGB')).astype(float); i,j=ys.index(int(b))*256,xs.index(int(a))*256; A[i:i+256,j:j+256]=q[...,0]*256+q[...,1]+q[...,2]/256-32768
    u,v=(X-OX)*M,(Y-OY)*M; e=u*math.cos(TH)+v*math.sin(TH); n=-u*math.sin(TH)+v*math.cos(TH); lon,lat=LON+e/KX,LAT+n/KY; Z=2**15
    px=((lon+180)/360*Z-xs[0])*256-.5; py=((1-np.arcsinh(np.tan(np.radians(lat)))/math.pi)/2*Z-ys[0])*256-.5
    i,j=np.floor(py).astype(int),np.floor(px).astype(int); fy,fx=py-i,px-j; return (A[i,j]*(1-fx)+A[i,j+1]*fx)*(1-fy)+(A[i+1,j]*(1-fx)+A[i+1,j+1]*fx)*fy
def paint(polys,holes=(),line=0,width=1):
    im=Image.new('L',(NX,NY)); d=ImageDraw.Draw(im)
    for p in polys:
        if len(p)>1: d.line(p,fill=1,width=max(1,round(width))) if line else (len(p)>2 and d.polygon(p,fill=1))
    for p in holes:
        if len(p)>2: d.polygon(p,fill=0)
    return np.asarray(im).T>0
def rings(ms): # ways of a relation -> closed rings
    L=[[(round(p['lon'],7),round(p['lat'],7)) for p in m['geometry'] if p] for m in ms if m.get('geometry')]; L=[l for l in L if len(l)>1]; out=[]
    while L:
        r=L.pop(0); go=True
        while r[0]!=r[-1] and go:
            go=False
            for k,l in enumerate(L):
                if l[0]==r[-1]: r+=l[1:]; L.pop(k); go=True; break
                if l[-1]==r[-1]: r+=l[::-1][1:]; L.pop(k); go=True; break
        out.append([tuple(float(v) for v in cell(*p)) for p in r])
    return out
WATER,BLD,ROAD=[json.load(open(src(f+'.json')))['elements'] for f in('water','bld','road')]
