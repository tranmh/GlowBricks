# Hanoi, condensed. python3 vox.py -> v.raw, meta.json, top.png
import json,os
from city import *; from look import topview
V.transpose(2,1,0).tofile('v.raw'); x0,x1,y0,y1=plots['markt']
json.dump(dict(pal=PAL,dim=[NX,NY,NZ],g=G,w=W,wl=WL,hd=HD,roofs={'Dach der Markthalle':[x0+3,x1-3,y0+9,y1,G+22,256]},plots=plots,nt=[nx0,nx1,yn,zn]),open('meta.json','w')); np.save(os.environ.get('SP','/tmp')+'/v.npy',V)
print('voxels',int((V>0).sum()),'colours',len(PAL)-1,'floating columns',int(((V>0).any(2)&(V[:,:,0]==0)).sum())); topview(V,PAL,'top.png',1.9)
