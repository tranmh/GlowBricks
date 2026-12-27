# a quick picture of the voxels from three sides, without the engine: python3 look.py [file.png]
import numpy as np, json, sys, math
from PIL import Image
V=np.load('v.npy'); P=json.load(open('meta.json'))['pal']; R=np.array([[38,42,60]]+[[int(p['color'][i:i+2],16) for i in(1,3,5)] for p in P[1:]],float)
def view(yaw,pitch,s=6,w=92,h=92):
    a,b=math.radians(yaw),math.radians(pitch); f=np.array([-math.sin(a)*math.cos(b),math.cos(a)*math.cos(b),-math.sin(b)]); r=np.array([math.cos(a),math.sin(a),0]); u=np.cross(r,f); c=np.array([V.shape[0]/2,V.shape[1]/2,V.shape[2]/2])
    i,j=np.meshgrid((np.arange(w*s)+.5)/s-w/2,h/2-(np.arange(h*s)+.5)/s); o=c+i[...,None]*r+j[...,None]*u-f*70; im=np.full(i.shape+(3,),R[0]); live=np.ones(i.shape,bool); last=np.zeros(i.shape+(3,),int)
    for t in np.arange(0,140,.25):
        q=np.floor((o+f*t)).astype(int); ok=live&((q>=0)&(q<V.shape)).all(-1); v=np.zeros(i.shape,int); v[ok]=V[tuple(q[ok].T)]; hit=v>0
        if hit.any(): d=q!=last; g=np.where(d[...,2],1.1,np.where(d[...,1],.88,.7)); im[hit]=(R[v]*g[...,None])[hit]; live&=~hit
        last=q
    return im
im=np.concatenate([view(*a) for a in((0,8),(32,16),(180,10))],1); Image.fromarray(np.clip(im,0,255).astype(np.uint8)).save(sys.argv[1] if len(sys.argv)>1 else 'look.png')
