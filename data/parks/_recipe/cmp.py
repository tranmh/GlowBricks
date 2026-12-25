import numpy as np,json
def load(d):
    m=json.load(open(d+'/meta.json')); X,Y,Z=m['dim']; return m['pal'],np.fromfile(d+'/v.raw',np.uint8).reshape(Z,Y,X)
po,o=load('oldrun'); pn,n=load('run')
# solid volume, in cells^3, and where the outer hull differs by more than 1 old layer
co,cn=(o>0).sum(0)*.5,(n>0).sum(0)*.4; print('volume',co.sum(),cn.sum()); d=np.abs(co-cn); print('columns with > 1.5 cells difference',(d>1.5).sum(),'of',(co>0).sum())
def tops(v,s): t=v[::-1]>0; return np.where(t.any(0),(v.shape[0]-t.argmax(0))*s,0)
d=np.abs(tops(o,.5)-tops(n,.4)); print('height of the top: mean diff',d[tops(o,.5)>0].mean(),'>1 cell',(d>1).sum())
for r,s in((o,.5),(n,.4)): print('drawn-from-side silhouettes',[(r>0).any(a).sum()*s for a in(1,2)])
