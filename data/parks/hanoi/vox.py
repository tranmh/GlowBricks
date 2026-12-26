# Hanoi, condensed. python3 vox.py -> v.raw, meta.json, top.png in the current folder. NPY=name also keeps the voxels for crops.py
import json,os
from city import *; from look import topview
P=solid(V)
with open('v.raw','wb') as f: # layer by layer, so that no second copy is in memory
    for l in range(NZ): f.write(V[:,:,l].T.tobytes())
x0,x1,y0,y1=plots['markt']; a0,a1,b0,b1=plots['landmark']
# A build is at most 256 layers high: the top of the highest tower stands on its field as a build of its own, from the floor of its last setback on
ROOFS={'Dach der Markthalle':[x0+3,x1-3,y0+9,y1,U(G+22),256],'Spitze Landmark 72':[a0,a1,b0,b1,U(G+190),NZ]}
hi=V[:,:,256:].any(2); hi[a0:a1,b0:b1]=False
if hi.any(): raise SystemExit('something else is higher than 256 layers')
json.dump(dict(pal=P,dim=[NX,NY,NZ],g=GL_,w=RWL,wl=WLL,hd=HDL,roofs=ROOFS,plots=plots,nt=[nx0,nx1,yn,zn]),open('meta.json','w'))
if os.environ.get('NPY'): np.save(os.environ['NPY'],V)
print('voxels',int((V>0).sum()),'colours',len(P)-1,'top layer',int(np.nonzero(V.any((0,1)))[0].max())+1,'floating columns',int(((V>0).any(2)&(V[:,:,0]==0)).sum())); topview(V,P,'top.png',1.9)
