# Frankfurt am Main, condensed. python3 vox.py -> v.raw, meta.json, top.png
import json,os
from city import *; from look import topview
SP=os.environ.get('SP','/tmp'); V.transpose(2,1,0).tofile('v.raw')
ROOFS={'Dach des Hauptbahnhofs':[0,128,318,412,G+10,256]} # name: x0,x1,y0,y1,z0,z1
TOPS={'Spitzen Commerzbank und Omniturm':[448,576,312,432],'Spitze Four':[576,640,320,440],'Spitze Main Tower':[470,598,432,512],'Spitze Messeturm':[90,146,552,608],'Spitzen Tower 185 und One':[0,128,424,500],'Spitzen Westend und Trianon':[204,331,366,484],'Spitzen EZB':[900,1024,280,340],'Spitze Europaturm':[530,590,690,750]}
ROOFS|={k:v+[256,512] for k,v in TOPS.items()}
json.dump(dict(pal=PAL,dim=[NX,NY,NZ],g=G,w=W,roofs=ROOFS,plots=plots),open('meta.json','w')); np.save(SP+'/v.npy',V)
hi=V[:,:,256:].any(2); c=np.zeros_like(hi); [c.__setitem__((slice(*b[:2]),slice(*b[2:])),True) for b in TOPS.values()]; print('voxels',int((V>0).sum()),'colours',len(PAL)-1,'high outside the boxes',int((hi&~c).sum()),[k for k,b in TOPS.items() if not hi[b[0]:b[1],b[2]:b[3]].any()]); topview(V,PAL,'top.png')
