# Old Rome about 320 AD, condensed. python3 vox.py -> v.raw, meta.json, top.png in the current folder. Levels in meta.json are layers
import time,json; t0=time.time()
from city import *; from look import topview
P_=solid(V); V.transpose(2,1,0).tofile('v.raw'); json.dump(dict(pal=P_,dim=list(V.shape),g=U(G),w=U(W),roofs=ROOFS,pant=PANT,car=CAR,plots={k:[*PL[k][:4],U(int(P[k]))] for k in PL}),open('meta.json','w'))
print('voxels',int((V>0).sum()),'colours',len(P_)-1,'top',int(np.nonzero(V.any((0,1)))[0].max()),'s',round(time.time()-t0,1)); topview(V,P_,'top.png')
