import numpy as np,json; from PIL import Image
m=json.load(open('meta.json')); NX,NY,NZ=m['dim']; P=np.array([[0,0,0]]+[[int(p['color'][i:i+2],16) for i in(1,3,5)] for p in m['pal'][1:]],float)
V=np.fromfile('v.raw',np.uint8).reshape(NZ,NY,NX).transpose(2,1,0)
def view(A):
    A=A[:,:,::-1]; f=A>0; d=f.argmax(2); a=f.any(2); c=np.take_along_axis(A,d[:,:,None],2)[:,:,0]; dd=d.astype(float); g=1-.6*np.clip((np.abs(np.gradient(dd,axis=1))+np.abs(np.gradient(dd,axis=0)))/10,0,1); im=P[c]*g[...,None]*(1-.35*(d/d.max()))[...,None]; im[~a]=(120,170,210); return im
def save(n,im,sx=1,sy=1): Image.fromarray(im.clip(0,255).astype(np.uint8)).resize((im.shape[1]*sx,im.shape[0]*sy),0).save(n)
save('east.png',view(V.transpose(2,1,0))[::-1],2,1); save('north.png',view(V.transpose(2,0,1))[::-1,::-1],3,2 if 0 else 1); save('south.png',view(V.transpose(2,0,1)[:,:,::-1])[::-1],2,1)
save('top.png',view(V.transpose(0,1,2)),2,2); a=101; b=256
save('cutc.png',view(V[a:].transpose(2,1,0)[:,:,::-1])[::-1],2,1); save('cuto.png',view(V[:b].transpose(2,1,0))[::-1],2,1)
