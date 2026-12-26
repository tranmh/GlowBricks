# python3 look.py <folder>: quick pictures of v.raw and meta.json of the current folder, without a server
import numpy as np,json,sys,zlib,struct,re,os
T={int(a):[int(b[i:i+2],16) for i in(0,2,4)] for a,b in re.findall(r"\[(\d+), '\w+', 0x([0-9a-f]{6})",open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../../src/engine/ldraw/colors.ts')).read())}
mix=lambda c:np.mean([T[k] for k in(c if isinstance(c,list) else [c])],0).tolist()
m=json.load(open('meta.json'));NX,NY,NZ=m['dim'];V=np.fromfile('v.raw',np.uint8).reshape(NZ,NY,NX)
P=np.array([[25,28,40]]+[mix(p['color']) for p in m['pal'][1:]],float)
def png(a,f):
    a=a.clip(0,255).astype(np.uint8);h,w=a.shape[:2];r=b''.join(b'\0'+a[i].tobytes() for i in range(h));c=lambda t,d:struct.pack('>I',len(d))+t+d+struct.pack('>I',zlib.crc32(t+d));open(f,'wb').write(b'\x89PNG\r\n\x1a\n'+c(b'IHDR',struct.pack('>IIBBBBB',w,h,8,2,0,0,0))+c(b'IDAT',zlib.compress(r))+c(b'IEND',b''))
def view(V,ax,f,flip=False):
    A=np.moveaxis(V,ax,0)
    if flip:A=A[::-1]
    d=(A>0).argmax(0);hit=A.any(0);c=np.take_along_axis(A,d[None],0)[0];k=1.5 if ax==0 else 1
    D=np.where(hit,d,200).astype(float);sc=1 if ax==0 else 1
    gy,gx=np.gradient(D);s=np.clip(1+.06*gx*1+.10*gy,.55,1.35)
    im=P[c]*np.where(hit,s,1)[...,None];im=im[::-1] if ax else im
    if ax: im=im[(np.arange(int(len(im)*.4))*2.5).astype(int)] # square cells
    png(im,f)
o=sys.argv[1]
B=np.isin(V,m['bone']);view(V,1,o+'/side.png');view(V[:,NY//2:],1,o+'/cut.png');view(np.where(B,V,0),1,o+'/bones.png');view(V,2,o+'/front.png');view(V,0,o+'/top.png',True)
view(V[475:,:,:300],1,o+'/head.png')
