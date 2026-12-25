# elevations and sections from v.raw. A layer is 0.4 of a cell: 5 x 2 pixels
import numpy as np,json,os,re; from PIL import Image
m=json.load(open('meta.json')); NX,NY,NZ=m['dim']; T={int(a):[int(b[i:i+2],16) for i in(0,2,4)] for a,b in re.findall(r"\[(\d+), '\w+', 0x([0-9a-f]{6})",open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../../src/engine/ldraw/colors.ts')).read())}; P=np.array([[0,0,0]]+[T[p['color']] for p in m['pal'][1:]],float)
V=np.fromfile('v.raw',np.uint8).reshape(NZ,NY,NX).transpose(2,1,0)
def view(A):
    A=A[:,:,::-1]; f=A>0; d=f.argmax(2); a=f.any(2); c=np.take_along_axis(A,d[:,:,None],2)[:,:,0]; dd=d.astype(float); g=1-.6*np.clip((np.abs(np.gradient(dd,axis=1))+np.abs(np.gradient(dd,axis=0)))/10,0,1); im=P[c]*g[...,None]*(1-.35*(d/d.max()))[...,None]; im[~a]=(120,170,210); return im
def save(n,im,sx=5,sy=2): Image.fromarray(im.clip(0,255).astype(np.uint8)).resize((im.shape[1]*sx,im.shape[0]*sy),0).save(n)
save('east.png',view(V.transpose(2,1,0))[::-1]); save('north.png',view(V.transpose(2,0,1))[::-1,::-1]); save('south.png',view(V.transpose(2,0,1)[:,:,::-1])[::-1])
save('top.png',view(V.transpose(0,1,2)),2,2); a=101; b=256
save('cutc.png',view(V[a:].transpose(2,1,0)[:,:,::-1])[::-1]); save('cuto.png',view(V[:b].transpose(2,1,0))[::-1])
