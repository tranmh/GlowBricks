# Frankfurt am Main, condensed. python3 vox.py -> v.raw, meta.json, top.png in the current folder
import json
from city import *; from look import topview; from river import surface
surface().T.tofile('river.raw') # the colours of the river, laid by river.mjs
with open('v.raw','wb') as f: # layer by layer, so that no second copy is in memory
    for z in range(NZ): f.write(V[:,:,z].T.tobytes())
# A build is at most 256 layers high. The fields go up to there; what is higher stands on them in builds of its own, two or three towers in one: name: x0,x1,y0,y1
TOPS={'Spitzen One und Tower 185':[16,128,436,494],'Spitzen Messeturm und Westendgate':[92,180,552,650],'Spitze Grand Tower':[44,98,250,300],'Spitzen Silberturm und Skyper':[272,384,234,344],'Spitzen Westend und Trianon':[204,318,370,480],'Spitzen Marienturm und Deutsche Bank':[318,386,370,480],
 'Spitzen Commerzbank und Eurotower':[440,528,252,380],'Spitzen Main Tower und Taunusturm':[430,530,410,480],'Spitzen Omniturm und Four':[532,634,342,470],'Spitze Opernturm':[364,428,580,634],'Spitzen EZB':[900,1024,280,340],'Spitze Europaturm':[530,590,690,750]}
R0=G+HALL; ROOFS={'Dach des Hauptbahnhofs Süd':[0,128,318,384,R0,256],'Dach des Hauptbahnhofs Nord':[0,128,384,412,R0,256]} # two, because a build ends at every 128 cells
ROOFS|={k:v+[256,512] for k,v in TOPS.items()}|{'Antenne Europaturm':TOPS['Spitze Europaturm']+[512,NZ]}
json.dump(dict(pal=PAL,dim=[NX,NY,NZ],g=G,w=W,roofs=ROOFS,plots=plots,river=WATER),open('meta.json','w'))
hi=V[:,:,256:].any(2); c=np.zeros(hi.shape,int); [c.__setitem__((slice(*b[:2]),slice(*b[2:])),n+1) for n,b in enumerate(TOPS.values())]; cut=sum(int((hi.take(range(1,hi.shape[a]),a)&hi.take(range(hi.shape[a]-1),a)&(np.diff(c,axis=a)!=0)).sum()) for a in(0,1))
top=V[:,:,512:].any(2); b=TOPS['Spitze Europaturm']; top[b[0]:b[1],b[2]:b[3]]=False
print('voxels',int((V>0).sum()),'colours',len(PAL)-1,'high outside the boxes',int((hi&(c==0)).sum()),'cut by a box',cut,'above 512',int(top.sum()),'boxes without a tower',[k for k,b in TOPS.items() if not hi[b[0]:b[1],b[2]:b[3]].any()])
if (hi&(c==0)).any() or cut or top.any(): raise SystemExit('a tower does not fit into its box')
topview(V,PAL,'top.png')
