# Slanting views of the voxels in the current folder, without a server: python3 v.py name,x0,x1,y0,y1,scale[,turns] ... -> o-name.png
import sys,json,numpy as np
from look import *
M=json.load(open('meta.json')); X_,Y_,Z_=M['dim']; V=np.fromfile('v.raw',np.uint8).reshape(Z_,Y_,X_).transpose(2,1,0)
for a in sys.argv[1:]: n,x0,x1,y0,y1,s,*r=a.split(','); oblique(V,M['pal'],f'o-{n}.png',*map(int,(x0,x1,y0,y1,s)),*map(int,r))
