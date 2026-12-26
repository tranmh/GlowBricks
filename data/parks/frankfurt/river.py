# The river Main: its course, and the colours of its surface. python3 river.py -> river.raw alone, for a look at other mixtures
from lib import *
RIV=smooth([(-20,158),(120,170),(280,164),(430,152),(560,152),(700,160),(850,178),(1044,196)]); RD,RS,RE=line(RIV.tolist(),60); HALF=27; water=RD<HALF # RD: cells from the middle of the river, RS: cells along it, RE: which side
# STOPS: at that many cells from the bank the shares of the codes. Between two stops they pass into each other, and every stroke draws its own code, so there is no edge anywhere.
# 321 and a little 379 at the quay, 1 as the water itself, 272 in mid-stream. Tried and left: 3 (turquoise flecks), 23 (violet), 379 in mid-stream (driftwood), strokes two rows wide (camouflage).
STOPS=[(0,{321:.55,379:.15,1:.3}),(8,{321:.2,379:.08,1:.65,272:.07}),(14,{321:.04,379:.03,1:.68,272:.25}),(21,{1:.47,272:.53})]
def surface(stops=STOPS,wide=1,long=(5,16)): # codes of the top layer, 0 where there is no river. Strokes lie along the current, `wide` rows wide
    r=np.random.default_rng(1240); S=np.zeros((NX,NY),np.int16); J=np.nonzero(water.any(0))[0]; codes=sorted({c for _,m in stops for c in m}); at=[a for a,_ in stops]; T=[[m.get(c,0) for _,m in stops] for c in codes]
    for y in range(int(J[0])//wide*wide,int(J[-1])+1,wide):
        x=-int(r.integers(0,long[1]))
        while x<NX:
            l=int(r.integers(long[0],long[1]+1)); i,j=min(NX-1,max(0,x+l//2)),min(NY-1,y+wide//2); a,b=RS[i,j],RD[i,j]*(1 if RE[i,j]>0 else -1); u=r.random()
            if RD[i,j]<HALF+4:
                swell=math.sin(a/31+b/7+1.3*math.sin(a/67))+math.sin(a/19-b/5+1.7*math.sin(a/43)); d=max(0,HALF-RD[i,j]+1.8*swell) # long, flat tongues of the one water in the other
                p=np.cumsum([np.interp(d,at,t) for t in T]); S[max(0,x):max(0,x+l),y:y+wide]=codes[min(len(codes)-1,int((u*p[-1]>=p).sum()))]
            x+=l
    S[~water]=0; return S
if __name__=='__main__': surface().T.tofile('river.raw')
