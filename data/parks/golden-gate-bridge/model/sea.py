# The strait: four quarters of N x N cells, drawn SCALE times as large, that meet in the middle of the bridge. x runs with the current, y along the bridge; all distances in the units of story.mjs.
import numpy as np
from vlib import hsh
N=128; SCALE=7
LAND=[(40,742,896),(40,-896,-742)]   # both shores with headland, pylons and arch: half width, y from, to
PIER=[(21,13,480),(21,13,-480)]      # foundations of the towers: half width, half depth, y
# STOPS: at that distance from land the shares of the codes. Between two stops they pass into each other and every stroke draws its own code, so there is no edge anywhere.
# 321 at the shores and foundations, 1 as the water, and in mid-stream 23 with less of 272 between them. Tried and left: more 272 than 23 (slate grey in daylight), 321 further out than 75 or in strokes
# longer than 5 (floating sticks), short crests of 15 (crumbs), cells of 8 or more (coarse beside the ship).
STOPS=[(0,{321:.95,1:.05}),(22,{321:.7,1:.3}),(48,{321:.2,1:.8}),(75,{1:.96,23:.04}),(200,{1:.64,272:.1,23:.26}),(420,{1:.38,272:.2,23:.42}),(740,{1:.24,272:.28,23:.48})]
def far(x,y):   # a shore reaches further along the current than across it; the shoal around a foundation is small: ten units there count as thirty-five
    d=min(np.hypot(max(0,abs(x)-w)*.45,max(a-y,0,y-b)) for w,a,b in LAND); return min(d,min(np.hypot(max(0,abs(x)-w)*.6,max(0,abs(y-c)-h))*3.5+12 for w,h,c in PIER))
def surface(stops=STOPS,long=(6,18),shore=(2,5),swell=.3):   # codes of the top layer, 2N x 2N
    G=np.zeros((2*N,2*N),np.int16); codes=sorted({c for _,m in stops for c in m}); at=[a for a,_ in stops]; T=[[m.get(c,0) for _,m in stops] for c in codes]; h=lambda *a:float(hsh(*a))
    for j in range(2*N):
        y=(j+.5-N)*SCALE; i=-int(h(j,1,3)*long[1]); k=0
        while i<2*N:
            lo,hi=shore if min(far((i+n-N)*SCALE,y) for n in(0,4,8,12))<70 else long; l=lo+int(h(k,j,2)*(hi-lo+1)); x=(i+l/2-N)*SCALE; d=far(x,y)
            w=.5+.25*np.sin(x/150+y/47+1.3*np.sin(y/61))+.25*np.sin(y/27-x/210+1.7*np.sin(x/190))   # the swell: long flat tongues of more and of less dark water
            p=np.array([np.interp(d,at,t)*(1+swell*(1-2*w) if c==272 else 1-swell*(1-2*w) if c==1 else 1) for c,t in zip(codes,T)]); q=np.cumsum(p); c=codes[min(len(codes)-1,int((h(k,j,5)*q[-1]>=q).sum()))]
            G[max(0,i):max(0,i+l),j]=c
            i+=l; k+=1
    return G
