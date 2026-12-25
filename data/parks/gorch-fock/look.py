import numpy as np,json; from PIL import Image
m=json.load(open('meta.json')); NX,NY,NZ=m['dim']; P=np.array([[0,0,0]]+[[int(p['color'][i:i+2],16) for i in(1,3,5)] for p in m['pal'][1:]],float)
H=np.fromfile('h.raw',np.uint8).reshape(NZ,NY,NX); V=np.maximum(H,0).copy(); r=np.fromfile('r.raw',np.uint8).reshape(NZ,NY,NX); V[V==0]=r[V==0]
def view(A): # look along the last axis from its high end; A[row,col,depth]
    A=A[:,:,::-1]; f=A>0; d=f.argmax(2); any_=f.any(2); c=np.take_along_axis(A,d[:,:,None],2)[:,:,0]; g=1-.55*np.clip(np.abs(np.gradient(d.astype(float),axis=1))/6,0,1); im=P[c]*g[...,None]*(1-.25*(d/d.max()))[...,None]; im[~any_]=(120,170,210); return im
def save(n,im,sx=1,sy=1): Image.fromarray(im.clip(0,255).astype(np.uint8)).resize((im.shape[1]*sx,im.shape[0]*sy),0).save(n)
save('side.png',view(V)[::-1],2,1); save('front.png',view(V.transpose(0,2,1)[:,:,::-1])[::-1],4,2)
save('top.png',view(H.transpose(2,1,0)),3,3); save('cut.png',view(H[:240,:,:100])[::-1],3,2); save('bow.png',view(H[90:250,0:240])[::-1],6,3)
