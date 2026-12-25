import sys,json,numpy as np
from look import *
V=np.load('v.npy',mmap_mode='r'); PAL=json.load(open('meta.json'))['pal']
for a in sys.argv[1:]: n,x0,x1,y0,y1,s,*r=a.split(','); oblique(V,PAL,f'shots/o-{n}.png',*map(int,(x0,x1,y0,y1,s)),*map(int,r))
