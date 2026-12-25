# quick shaded views of the voxels: python look.py out.png view [x0 x1 y0 y1 z0 z1]
import numpy as np,json,sys,os,re
from PIL import Image
W=np.load('w.npy');pal=json.load(open('meta.json'))['pal'];T={int(a):[int(b[i:i+2],16) for i in(0,2,4)] for a,b in re.findall(r"\[(\d+), '\w+', 0x([0-9a-f]{6})",open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../../src/engine/ldraw/colors.ts')).read())}; P=np.array([[0,0,0]]+[T[c['color'] if isinstance(c['color'],int) else c['color'][0]] for c in pal[1:]],float)
b=list(map(int,sys.argv[3:9])) or [0,W.shape[0],0,W.shape[1],0,W.shape[2]];W=W[b[0]:b[1],b[2]:b[3],b[4]:b[5]];v=sys.argv[2]
A={'star':lambda:W,'port':lambda:W[::-1,::-1],'top':lambda:W.transpose(0,2,1)[:,::-1],'bow':lambda:W.transpose(1,0,2)[:,::-1],'stern':lambda:W.transpose(1,0,2)[::-1]}[v]()
h=(A>0);d=h.argmax(1);m=h.any(1);c=np.take_along_axis(A,d[:,None,:],1)[:,0];im=P[c]*np.clip(1.05-d/ (A.shape[1]*1.6),.35,1)[...,None]
e=np.zeros_like(d,float);e[1:]+=np.clip(d[1:]-d[:-1],-3,3);e[:,1:]+=np.clip(d[:,1:]-d[:,:-1],-3,3);im*=np.clip(1-.05*e,.75,1.15)[...,None];im[~m]=[120,170,205]
im=im.transpose(1,0,2)[::-1] ;s=1 if v=='top' else 2.5
I=Image.fromarray(np.clip(im,0,255).astype(np.uint8));k=max(1,int(1800/max(I.width,1)));f=min(k,4);I=I.resize((I.width*f,int(I.height*f/s)),Image.BOX if f==1 else Image.NEAREST);I.save(sys.argv[1]);print(I.size)
