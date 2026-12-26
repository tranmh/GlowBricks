# ==== hills, river, plots, streets and the solid ground
from lib import *
from PIL import Image, ImageDraw
def poly(pts): im=Image.new('1',(NX,NY)); ImageDraw.Draw(im).polygon([(float(a),float(b)) for a,b in pts],fill=1); return np.asarray(im).T.copy()
RIV=smooth([(350,900),(345,820),(318,772),(270,742),(205,715),(170,650),(172,570),(215,490),(262,440),(296,395),(308,350),(300,300),(262,240),(228,180),(218,100),(228,-4)])
WALL=[(456,872),(668,870),(870,862),(990,862),(990,722),(992,600),(992,392),(985,330),(972,250),(965,120),(945,36),(408,30),(248,34)]
WALL2=[(203,215),(185,222),(120,300),(58,400),(110,500),(160,548),(150,558)]
GATES=dict(Flaminia=(456,872),Salaria=(668,870),Nomentana=(870,862),Tiburtina=(992,600),Praenestina=(992,392),Asinaria=(972,250),Appia=(945,36),Ostiensis=(408,30),Portuensis=(185,222),Aurelia=(58,400),Septimiana=(160,548))
rv=RIV.tolist(); intown=poly(WALL+[p for p in rv[::-1] if 34<p[1]<880])|poly(WALL2[:-1]+[p for p in rv if 200<p[1]<560][0:]) 
H=np.zeros((NX,NY))
for cx,cy,a,b,h,e in((432,450,37,58,30,2.6),(590,345,96,60,28,4),(478,135,105,52,22,2),(860,285,85,45,20,2),(830,590,96,82,18,2.6),(770,770,120,104,14,2.6),(610,715,55,85,20,2),(555,835,80,30,18,2),(85,400,40,130,32,2)):
    d=(np.abs(X-cx)/a)**e+(np.abs(Y-cy)/b)**e; H=np.maximum(H,h*np.clip(1.6*(1-d),0,1))
edge=np.minimum(np.minimum(X,NX-X),np.minimum(Y,NY-Y)); H=np.maximum(H,np.where(intown,0,np.clip((noise(60,4)-.42)*22,0,9)))
RD,RS,RE=line(rv,70); wide=22+10*np.exp(-(((X-280)/60)**2+((Y-418)/60)**2)**2); H*=np.clip((RD-wide-3)/14,0,1)
L=np.maximum(G,G+np.round(H).astype(int)); water=RD<wide
a=math.atan2(395-440,296-262); iu=(X-280)*math.cos(a)+(Y-418)*math.sin(a); iv=-(X-280)*math.sin(a)+(Y-418)*math.cos(a); island=np.abs(iv)<11*np.clip(1-np.abs(iu/33)**3,0,None); water&=~island
import lib; lib.L=L; occ|=water|grow8(water,2)|island
grassy=pick(noise(10,1)*.5+cell(3,9)*.5,GRASS); K[:]=pick(cell(6,5)*.5+cell(9,6)*.5,LANE); K[~intown]=grassy[~intown]
# fields and vineyards outside
fx=cell(28,41); ff=~intown&(L<=G+2)&(edge>3); K[ff&(fx<.3)]=np.where((X.astype(int)//2)%2==0,FIELD,FURROW)[ff&(fx<.3)]; K[ff&(fx>=.3)&(fx<.45)]=FIELD
garden=np.zeros((NX,NY),bool)
for m in(((X-555)/82)**2+((Y-838)/32)**2<1,box(903,984,482,588),box(500,530,360,392),((X-85)/36)**2+((Y-400)/100)**2<1): garden|=m
garden&=intown&~water; K[garden]=grassy[garden]
bank=grow8(water,1)&~water; K[bank]=TRAV3; K[water]=pick(np.clip(1.25*(1-RD/wide)+.6*(noise(14,1)-.5),0,.999),TIBER)[water]; K[island]=TRAV2
# plots: x0,x1,y0,y1,height above G, colour
PL=dict(forum=(470,597,406,488,1,FORUM),jup=(402,458,396,456,30,FORUM2),juno=(414,446,460,500,30,FORUM2),pal=(508,672,298,392,28,FORUM2),circus=(413,757,195,271,0,SAND),col=(752,912,380,515,0,FORUM),venus=(664,752,444,508,3,TRAV2),max=(590,664,463,517,1,FORUM),
 fora=(462,560,489,548,1,FORUM),nerva=(566,590,489,541,1,FORUM),pax=(598,658,518,578,1,FORUM),traj=(463,567,545,692,1,FORUM),mark=(567,602,556,624,1,FORUM),marc=(330,392,386,470,0,FORUM2),pomp=(272,414,468,536,0,FORUM2),dom=(260,324,542,698,0,FORUM2),pan=(355,415,600,690,0,FORUM),agr=(350,414,556,604,0,FORUM2),
 saep=(414,450,588,692,0,FORUM),nero=(336,404,688,736,0,FORUM2),hadt=(414,446,690,734,0,FORUM),ma=(428,454,736,796,0,FORUM),aug=(394,456,790,852,0,None),hadm=(212,289,774,851,0,FORUM),carac=(670,844,38,182,2,None),dio=(674,866,690,858,14,None),ttra=(758,902,528,652,17,FORUM2),castra=(880,985,725,860,8,LANE[0]),
 const=(590,650,632,678,14,FORUM2),sera=(562,618,694,738,20,FORUM2),claud=(784,856,322,368,19,GRASS[0]),lat=(896,964,252,284,3,FORUM2),castr=(955,1000,310,350,0,LANE[1]),ludus=(918,962,452,488,0,LANE[0]),vest=(612,656,408,432,1,FORUM),boar=(338,364,318,366,0,FORUM2),janus=(417,433,327,343,0,FORUM2),emp=(262,348,132,168,0,FORUM2),test=(272,338,55,105,0,None),cest=(378,407,30,59,0,None),dian=(436,464,120,160,22,FORUM2),dec=(478,532,108,152,22,FORUM2),nerocirc=(22,170,774,816,0,SAND),peter=(30,120,828,880,2,LANE[0]),arch=(752,780,364,378,0,FORUM))
P={}
for k,(a0,a1,b0,b1,h,c) in PL.items(): P[k]=plot(a0,a1,b0,b1,G+h,c)
L[570:640,560:592]=np.minimum(L[570:640,560:592],G+30)
# terraces instead of cliffs next to the plots are left as walls of tuff. Streets
street=np.zeros((NX,NY),bool); big=np.zeros((NX,NY),bool)
ROADS=[([(456,508),(456,872),(456,896)],4,0),([(470,446),(590,446),(660,442),(752,440)],3,0),([(766,228),(766,386)],4,0),([(766,228),(858,190),(880,172),(935,100),(945,36),(956,0)],4,0),([(560,406),(485,400),(462,392),(450,330),(420,275)],3,1),([(560,490),(600,585),(680,655),(905,660),(992,600),(1024,596)],3,0),
 ([(566,655),(668,690),(668,862),(668,896)],3,0),([(912,448),(992,392),(1024,384)],3,0),([(905,420),(930,290),(972,250),(1024,236)],3,0),([(456,738),(340,738),(300,700),(250,708)],3,0),([(286,350),(180,350),(58,400),(0,404)],3,0),([(420,275),(345,200),(372,60),(408,30),(410,0)],3,0),([(250,760),(250,776)],4,0),([(870,862),(874,896)],3,0),
 ([(308,350),(352,372),(400,385),(462,392)],3,0),([(185,222),(230,300),(250,350),(180,440),(160,548),(120,650),(180,760),(250,770)],3,0),([(185,222),(150,180),(120,0)],3,0),([(456,508),(462,500),(466,446)],3,0),([(170,610),(260,610)],3,0),([(200,520),(262,536),(456,540)],3,0)]
for pts,r,w in ROADS:
    d,s,e=line(pts,r+2); m=(d<r)&~water&(~occ|w>0); street|=m; K[m]=np.where((cell(2,8)<.5),*PAVE)[m]; k=(d>=r)&(d<r+1)&~water&~occ; K[k]=TRAV3; street|=k
occ|=street
d,s,e=line([(420,275),(766,228)],3)
def soft(): # streets do not jump
    global L
    for _ in range(12):
        p=np.pad(L,1,mode='edge'); lo=np.minimum(np.minimum(p[2:,1:-1],p[:-2,1:-1]),np.minimum(p[1:-1,2:],p[1:-1,:-2])); m=street&(L>lo+1); L[m]=lo[m]+1
soft(); lib.L=L; lib.K=K; L[water]=W
def ground():
    p=np.pad(L,2,mode='edge'); lo=np.min([p[2+a:NX+2+a,2+b:NY+2+b] for a,b in((1,0),(-1,0),(0,1),(0,-1))],0); steep=L-lo>=4
    UL=U(L)
    for k in range(int(UL.max())):
        m=k<UL; c=np.full((NX,NY),EARTH,np.uint8); c[steep]=TUFF; c[bank|island]=TRAV3; c[water]=TIBER[0]; c=np.where(k==UL-1,K,c); V[:,:,k][m]=c[m]
lot()
