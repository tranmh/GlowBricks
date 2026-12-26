# oblique pictures of parts of the saved voxels, in the work folder of make.sh after `NPY=v.npy python3 vox.py`: python3 crops.py name:x0,x1,y0,y1[,rot] ... -> c-name.png
import sys,json,numpy as np; from concurrent.futures import ThreadPoolExecutor
from look import oblique
V=np.load('v.npy',mmap_mode='r'); P=json.load(open('meta.json'))['pal']
def f(a): n,b=a.split(':'); b=list(map(int,b.split(','))); oblique(np.array(V[b[0]:b[1],b[2]:b[3]]),P,f'c-{n}.png',0,b[1]-b[0],0,b[3]-b[2],s=3,rot=b[4] if len(b)>4 else 0)
with ThreadPoolExecutor(4) as e: list(e.map(f,sys.argv[1:]))
