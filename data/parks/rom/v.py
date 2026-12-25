import sys,json,numpy as np
from look import *
V=np.load('/tmp/claude-1000/s/689136293094/scratchpad/v.npy',mmap_mode='r'); PAL=json.load(open('pal.json'))
for a in sys.argv[1:]: n,x0,x1,y0,y1,s,*r=a.split(','); oblique(V,PAL,f'shots/o-{n}.png',*map(int,(x0,x1,y0,y1,s)),*map(int,r))
