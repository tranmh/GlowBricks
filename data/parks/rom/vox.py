# Old Rome about 320 AD, condensed. python3 vox.py -> v.raw, meta.json, top.png
import time,json; t0=time.time()
from city import *; from look import topview
V.transpose(2,1,0).tofile('v.raw'); json.dump(dict(pal=PAL,dim=[NX,NY,NZ],g=G,roofs=ROOFS,pant=PANT,car=CAR,plots={k:[*PL[k][:4],int(P[k])] for k in PL}),open('meta.json','w')); json.dump(PAL,open('pal.json','w'))
np.save('/tmp/claude-1000/s/689136293094/scratchpad/v.npy',V); print('voxels',int((V>0).sum()),'colours',len(PAL)-1,'top',int(np.nonzero(V.any((0,1)))[0].max())); topview(V,PAL,'top.png'); 
