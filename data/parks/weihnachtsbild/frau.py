# The woman on the left: frau. A figure, not a likeness. Dark blue evening dress with embroidered flowers, wide sleeves of thin cloth, long wavy hair, glasses, pearls.
from plan import *
from muster import *
from gesicht import *
v=Vol(SF,-.50,.12,-.31,.32,0,1.69); V=v.V; X,Y,H=v.X,v.Y,v.H; e1=1/SF; CX=-.122
SKIN=C(78); SHADE=C(125); CHEEK=C(100); LIP=C(353); LIP2=C(335); WHITE=C(15); IRIS=C(70); BLACK=C(0); FRAME=C(308); BROWS=C(70)
NAVY=C(272); MIX=C((272,23)); BLUE=C(23); DEEP=C((272,0)); SHEER=C(379); SHEER2=C(379); SHEER3=C(373); YOKE=C((272,0))
PETAL=C(112); EDGE=C(20); LEAF=C(112); LEDGE=C(73); STEM=C(73); PEARL=C(15,.10,'#fff4e0'); GLITTER=C(15,.45,'#eef4ff'); SILVER=C(151); SILVER2=C(71)
# ---------------------------------------------------------------- sheets with the embroidery: one as seen from the front, one that goes round the back
x1,h1=X.ravel(),H.ravel(); FX,FH=np.meshgrid(x1,h1,indexing='ij'); TF=np.zeros(FX.shape,np.uint8); Q=lambda *l:[(float(px(a)),float(py(b))) for a,b in l]
def sp(P,F,**k): spray(TF,FX,FH,Q(*P),[(*Q(f[:2])[0],*f[2:]) for f in F],**k)
sp([(236,566),(285,600),(312,622),(345,672),(352,705),(338,735),(345,775)],[(312,622,1.1),(352,684),(334,733,1.1)],seed=1)
sp([(330,640),(372,655),(400,690)],[],seed=2); sp([(338,735),(385,745)],[],seed=3,step=.02)
sp([(408,868),(425,820),(447,772),(470,735),(490,715),(530,700)],[(408,862,1.05),(447,772,1.1),(483,722,1.1)],seed=4); sp([(447,772),(495,800),(512,790)],[],seed=5); sp([(483,722),(520,750),(548,745)],[],seed=6,step=.02)
sp([(408,862),(375,815),(330,795),(262,790)],[(300,795,.9)],seed=7); sp([(408,862),(360,868),(318,850)],[],seed=8); sp([(408,862),(445,880),(470,860)],[],seed=9,step=.02); sp([(395,905),(350,905),(335,895)],[],seed=10); sp([(420,900),(455,912),(480,895)],[],seed=11)
sp([(330,985),(300,1020),(284,1055),(300,1110),(292,1165),(320,1215)],[(284,1055,1.15),(345,1070,1.05),(330,990,.95)],seed=12); sp([(284,1055),(320,1062),(378,1045)],[],seed=13); sp([(300,1110),(262,1160)],[],seed=14)
sp([(484,975),(494,1022),(520,1062),(524,1120),(518,1160)],[(494,1024,1.05),(522,1080,.95)],seed=15); sp([(524,1100),(552,1150),(556,1200)],[],seed=16)
sp([(318,1290),(290,1340),(272,1405),(290,1470),(275,1530)],[(272,1405,1.15),(300,1322,1.)],seed=17); sp([(272,1405),(315,1440)],[],seed=18); sp([(272,1405),(228,1450)],[],seed=19)
sp([(500,1300),(480,1370),(505,1440),(490,1520)],[(482,1375,1.05),(505,1448,.95)],seed=20)
r=np.random.default_rng(12)                         # below the edge of the photo the pattern goes on, denser towards the hem
for k,(a,b) in enumerate([(200,1640),(330,1650),(450,1690),(560,1640),(130,1820),(250,1850),(380,1880),(500,1850),(610,1830),(180,2010),(310,2060),(440,2050),(560,2040),(90,2060)]):
    s=1 if k%2 else -1; sp([(a-s*25,b-95),(a+s*8,b-45),(a,b),(a-s*28,b+50),(a-s*10,b+100)],[(a,b,1.15),(a-s*24,b+52,.95)],seed=30+k); sp([(a,b),(a+s*50,b+30)],[],seed=60+k)
ARC=np.arange(int(-1.1*SF),int(1.1*SF)); BU,BH=np.meshgrid((ARC+.5)/SF,h1,indexing='ij'); TB=np.zeros(BU.shape,np.uint8)
for k,(u,h) in enumerate([(s*a,b) for s in(-1,1) for a,b in((.36,1.33),(.27,1.22),(.42,1.19),(.36,1.0),(.50,.93),(.42,.80),(.62,.78),(.52,.62),(.74,.60),(.46,.44),(.64,.42),(.86,.40),(.56,.24),(.76,.22),(.98,.22),(.48,.12),(.66,.10),(.88,.10))]):
    s=1 if (k+k//18)%2 else -1; spray(TB,BU,BH,[(u-s*.02,h+.075),(u+s*.008,h+.035),(u,h),(u-s*.022,h-.04),(u-s*.008,h-.08)],[(u,h,1.1),(u-s*.02,h-.042,.95)],seed=100+k); spray(TB,BU,BH,[(u,h),(u+s*.042,h-.022)],[],seed=150+k)
def sheet(w,th,arc,lim=.85):                       # what is embroidered at a place
    i=np.broadcast_to(np.arange(w.V.shape[0])[:,None,None]+w.q[0].start,th.shape); k=np.broadcast_to(np.arange(w.V.shape[2])[None,None,:]+w.q[2].start,th.shape); j=np.clip(np.floor(arc*SF).astype(int)-ARC[0],0,len(ARC)-1); return np.where(np.abs(th)<lim,TF[i,k],TB[j,k])
def sewn(t,base):                                  # colours of the thread on a cloth
    i,k=np.ogrid[:t.shape[0],:t.shape[2]]; tw=np.broadcast_to(((i*3+k)%7<2)[:,None,:],t.shape); c=np.where(t>0,np.array([0,PETAL,EDGE,PEARL,LEAF,LEDGE,STEM],np.uint8)[t],base); return np.where((t==2)&tw,SILVER,np.where((t==5)&tw,EDGE,np.where((t==6)&tw,SILVER,c)))
# ---------------------------------------------------------------- legs are hidden: the skirt is solid. Shoes
for x in(-.205,-.075): v.egg((x,-.215,.004),(.036,.085,.034),lambda w,a,b,k:np.where((k>.62)&(b<-.1),SILVER2,NAVY),keep=lambda a,b,c:c>0); v.egg((x,-.215,.0),(.040,.090,.010),SILVER,keep=lambda a,b,c:c>0)
# ---------------------------------------------------------------- skirt: soft folds that spread from the waist
SK=smooth([(1.10,-.122,0,.122,.122,.100,.098),(1.04,-.124,0,.134,.134,.112,.108),(.95,-.130,0,.156,.150,.130,.128),(.82,-.138,0,.180,.168,.150,.150),(.69,-.142,0,.200,.184,.168,.170),(.50,-.145,0,.238,.196,.194,.198),(.25,-.150,0,.282,.206,.226,.232),(.0,-.155,0,.318,.214,.254,.262)])
w=v.sub((-.6,-.4,0),(.2,.4,1.105)); d,th,arc=ring(w,SK,2.15); depth=np.interp(w.H,[0,.4,.8,1.0,1.08],[.017,.014,.010,.006,.002]); ph=th*13+1.5*np.sin(th*3+1.2)+.9*np.sin(th*5+w.H*1.6)+.5*np.sin(w.H*4+th*2); fo=np.cos(ph); fo=np.sign(fo)*np.abs(fo)**.8; fine=np.cos(th*31+2*np.sin(th*4)+w.H*2)
D=d-depth*(fo-.5)-.25*depth*fine; t=sheet(w,th,arc); low=np.where(w.H<.030,-.035,0.); m=D<low+e1*.9*((t>0)&(w.H>.05)); lit=fo*.8+.35*fine
base=np.where(lit<-.55,DEEP,np.where(lit<.10,NAVY,np.where(lit<.72,MIX,BLUE))); hem=(w.H<.052)&(w.H>.036); base=np.where(hem,np.where((w.H>.045)&(w.H<.049),STEM,NAVY),base); w.put(m,sewn(t,base))
# ---------------------------------------------------------------- body: bare above the neckline, thin cloth above the breast, embroidered cloth below
BO=smooth([(1.06,-.122,0,.120,.120,.098,.096),(1.10,-.122,0,.121,.121,.100,.096),(1.16,-.122,0,.128,.128,.112,.100),(1.22,-.122,0,.138,.137,.128,.104),(1.27,-.122,0,.146,.144,.134,.106),(1.32,-.121,.002,.155,.152,.118,.104),(1.36,-.120,.006,.160,.156,.096,.094),(1.385,-.120,.010,.150,.146,.080,.082),(1.41,-.119,.012,.108,.104,.066,.070),(1.43,-.118,.012,.070,.068,.056,.060)])
w=v.sub((-.35,-.2,1.075),(.12,.2,1.44)); d,th,arc=ring(w,BO,2.25); front=w.Y<.01; bx=np.abs(w.X+.115); neck=np.where(front,1.350+.050*(bx/.078)**2.2,1.400); bust=.010*np.exp(-((np.abs(w.X+.122)-.062)/.040)**2-((w.H-1.262)/.045)**2)*front; d=d-bust
t=np.where(w.H<neck-.012,sheet(w,th,arc),0); m=d<e1*.9*(t>0); yo=w.H>1.293+.030*np.cos((np.abs(w.X+.122)-.062)/.05*1.4).clip(-1,1)*(bx<.14); dr=np.cos(w.X*150+w.H*30+2*np.sin(w.H*25)); base=np.where(yo,YOKE,np.where(dr>.55,MIX,NAVY)); base=np.where(np.abs(yo.astype(int)-np.roll(yo,2,2).astype(int))>0,BLUE,base)
c=sewn(t,base); rim=(w.H>neck-.010)&(w.H<=neck); c=np.where(rim,NAVY,c); c=np.where(rim&(w.H>neck-.004)&(np.broadcast_to(np.arange(d.shape[0])[:,None,None]%2==0,d.shape)),STEM,c); c=np.where(w.H>neck,SKIN,c); w.put(m,c)
# waistband, gathered
w=v.sub((-.3,-.2,1.066),(.05,.2,1.114)); d,th,arc=ring(w,BO,2.25); g=np.cos((w.H-1.09)*560+3*np.sin(th*2.5)+th*2); m=d<.010+.003*g; w.put(m,np.where(g<-.35,DEEP,np.where(g<.45,NAVY,MIX)))
# ---------------------------------------------------------------- neck and head; hy: where the middle of the head is
hy=-.030; v.rod([(CX+.004,.006,1.36),(CX+.002,.000,1.42),(CX,-.008,1.49)],[.056,.050,.050],SKIN)
HD=smooth([(1.450,CX,hy,.012,.012,.060,.012),(1.456,CX,hy,.024,.024,.076,.018),(1.468,CX,hy,.037,.037,.085,.03),(1.485,CX,hy,.049,.049,.088,.055),(1.51,CX,hy,.059,.059,.088,.075),(1.54,CX,hy,.066,.066,.087,.088),(1.57,CX,hy,.069,.069,.085,.092),(1.60,CX,hy,.069,.069,.085,.092),(1.63,CX,hy,.063,.063,.077,.084),(1.652,CX,hy,.048,.048,.058,.066),(1.668,CX,hy,.022,.022,.028,.034)])
w=v.sub((-.23,-.16,1.448),(-.01,.10,1.672)); d,th,_=ring(w,HD,2.25); d=d-.004*np.exp(-((np.abs(w.X-CX)-.042)/.018)**2-((w.H-1.515)/.018)**2)+.004*np.exp(-((np.abs(w.X-CX)-.031)/.018)**2-((w.H-1.558)/.010)**2)*(w.Y<hy); m=d<0; w.put(m,SKIN)
face(w,CX,hy,1.558,1.497,.031,.0235,IRIS,BROWS,1.5815,LIP,LIP2,.0055,CHEEK)
v.rod([(CX,hy-.082,1.562),(CX,hy-.094,1.538),(CX,hy-.101,1.528)],[.0065,.0085,.0100],SKIN)
for s in(-1,1): v.egg((CX+s*.009,hy-.092,1.5265),(.0075,.010,.0065),SKIN); v.box(CX+s*.007-.0024,CX+s*.007+.0024,hy-.110,hy-.089,1.519,1.5215,SHADE)
# ---------------------------------------------------------------- hair: a cap, and locks that fall from the parting in waves
ROOT=[C(308),C(70),C(308),C(6)]; MIDDLE=[C(70),C(6),C(484),C(70),C(86)]; ENDS=[C(86),C(422),C(84),C(484),C(86)]; TIP=[C(84),C(28),C(371),C(84)]
shell=smooth([(1.36,CX,.010,.100,.098,.05,.100),(1.42,CX,.004,.108,.104,.07,.104),(1.50,CX,-.012,.096,.095,.085,.110),(1.56,CX,-.022,.088,.088,.092,.108),(1.61,CX,-.026,.084,.084,.094,.102),(1.645,CX,-.026,.070,.070,.080,.086),(1.666,CX,-.024,.050,.050,.060,.064),(1.679,CX,-.02,.024,.024,.032,.034)])
def opening(w):                                # where the face looks out of the hair
    x=np.abs(w.X-CX); top=1.640-.0*x; return (w.Y<-.022)&(x<np.interp(w.H,[1.36,1.45,1.50,1.56,1.60,1.625,1.645],[.050,.056,.062,.0655,.060,.040,.004]))&(w.H<top+.006)
w=v.sub((-.26,-.16,1.37),(.02,.12,1.679)); d,th,_=ring(w,shell,2.2); s=np.cos(th*26+5*np.sin(w.H*14+th)+w.H*20); m=(d<.004*s)&~opening(w)&(w.V!=SKIN); n=hsh(np.floor((th*26+5*np.sin(w.H*14+th)+w.H*20)/6.2832+.5).astype(int),7); part=(np.abs(w.X-CX+.012)<.0035)&(w.Y<.03)&(w.H>1.655); w.put(m,np.where(s<-.72,C(308),np.where(w.H>1.50,pick(ROOT,n),pick(MIDDLE,n)))); w.put(m&part,SHADE)
rr=np.random.default_rng(5)
def lock(a,end,out,r=.0140,amp=.015,wave=.075,fwd=0.,seed=0):       # a: where it starts, seen from above (0: front, + right); end: height of its tip
    hs=np.arange(1.655,end,-.008); cx,cy,l,rt,f,b=shell(np.maximum(hs,1.38)); W=np.where(np.sin(a)<0,l,rt); D=np.where(np.cos(a)>0,f,b); t=np.clip((1.52-hs)/(1.52-end),0,1); ph=seed*2.4; am=amp*(.25+1.25*t); o=out*t**1.3
    x=cx+(W+o)*np.sin(a)+am*np.sin((1.6-hs)/wave*6.283+ph)*np.cos(a); y=cy-(D+o*.5)*np.cos(a)+am*np.cos((1.6-hs)/wave*6.283+ph)-fwd*t**1.2; R=r*np.interp(t,[0,.3,.8,1],[.62,1.0,1.1,.45])
    n=seed
    def col(w,u,q,m):
        g=float(hsh(n,3)); h=w.H+.05*(g-.5); inn=q>.80; return np.where(h>1.53,np.where(inn,C(308),pick(ROOT,g)),np.where(h>1.455,np.where(inn,C(308),pick(MIDDLE,g)),np.where(h>1.385,np.where(inn,C(70),pick(ENDS,g)),np.where(inn,C(86),pick(TIP,g)))))
    v.rod(list(zip(x,y,hs)),R,col,only=lambda w:~opening(w)&((w.V==0)|(w.H<1.40)|(np.abs(w.X-CX)>.05)))
k=0
for a in np.linspace(1.12,2*np.pi-1.12,34):    # round the back
    s=np.sin(a); f=np.cos(a); end=1.33+rr.uniform(-.03,.03)-.03*(f<-.3); lock(a,end,.030+.02*abs(s),seed=k); k+=1
for a,end,o,fw in((1.02,1.295,.012,.055),(1.12,1.310,.024,.055),(1.22,1.325,.036,.050),(1.34,1.345,.046,.035),(1.02,1.345,.000,.045),(-1.02,1.385,.030,.030),(-1.12,1.372,.044,.030),(-1.22,1.365,.058,.026),(-1.36,1.365,.070,.018),(-1.52,1.360,.074,.010)): lock(a%(2*np.pi),end,o,r=.0160,amp=.019,wave=.070,fwd=fw,seed=k); k+=1
# ---------------------------------------------------------------- arms, hands, sleeves like bells
def hand(x,y,h,s,Z=1):                       # hangs down; s: which side the thumb is on
    v.egg((x,y,h-.030),(.0190,.0150,.044),SKIN); v.egg((x+s*.004,y-.004,h-.052),(.0205,.0130,.024),SKIN)
    for j,(a,l) in enumerate(((-.0140,.052),(-.0050,.062),(.0045,.062),(.0140,.054))): v.rod([(x+a,y-.004,h-.062),(x+a*1.12+s*.002,y-.012*Z,h-.062-l*.55),(x+a*1.05+s*.004,y-.016*Z,h-.062-l)],[.0066,.0060,.0050],SKIN)
    for a in(-.0095,-.0003,.0092): v.rod([(x+a*1.05,y-.0145,h-.070),(x+a*1.12+s*.002,y-.017,h-.100)],.0024,SHADE,only=lambda w:w.V>0)
    v.rod([(x+s*.016,y-.006,h-.022),(x+s*.028,y-.016,h-.050),(x+s*.027,y-.018,h-.076)],[.0095,.0078,.0060],SKIN)
def sleeve(top,bot,rt,rb,slant,seed,only=None):  # a wide shell of thin cloth
    f=smooth([(h,top[0]+(bot[0]-top[0])*u**1.1,top[1]+(bot[1]-top[1])*u,*(2*[(rt[0]+(rb[0]-rt[0])*u**.9)*g]),*(2*[(rt[1]+(rb[1]-rt[1])*u**.9)*g])) for u,h,g in((u,top[2]+(bot[2]-top[2])*u,np.sqrt(min(1,.10+u/.11))) for u in(0,.02,.05,.08,.12,.2,.4,.6,.8,1))]); w=v.sub((min(top[0],bot[0])-.13,-.2,bot[2]-.05),(max(top[0],bot[0])+.13,.25,top[2]+.03)); d,th,arc=ring(w,f,2.1); u=np.clip((top[2]-w.H)/(top[2]-bot[2]),0,1); fo=np.cos(th*7+seed+2.*np.sin(w.H*7+seed)+.8*np.sin(th*3)); D=d-.009*u*fo; hem=bot[2]+slant*(w.X-bot[0])+.006*np.sin(th*7+seed); T=.0125
    m=(D<0)&((D>-T)|(w.H>top[2]-.040))&(w.H>hem)&(w.H<top[2])
    if only is not None: m=m&only(w)
    k=np.broadcast_to(np.floor((w.X*SF)).astype(int),d.shape); arm=behind(w); c=np.where(arm,np.where(fo<-.55,SHEER,SHEER3),np.where(fo>.5,SHEER2,np.where(fo<-.45,NAVY,SHEER))); c=np.where(u<.12,NAVY,c); c=np.where(w.H<hem+.010,np.where(w.H<hem+.0045,STEM,NAVY),c); return w,m,c,th,hem,arc,D
EL=(-.312,.012,1.100); WR=(-.264,-.112,.900)
def behind(w): return (np.abs(w.X-np.interp(w.H,[.9,1.10,1.36],[-.264,-.312,-.278]))<.034)&(w.Y<.0)&(w.H<1.37)
v.rod([(-.264,.006,1.352),(-.290,.010,1.25),EL],[.040,.038,.034],SKIN); v.rod([EL,(-.290,-.045,1.00),WR],[.035,.032,.0235],SKIN); hand(-.256,-.146,.884,1)
S_=np.zeros((V.shape[0],V.shape[2]),np.uint8)      # flowers on the sleeve, as seen from the front
for P,F,s in(([(214,612),(232,630),(243,668)],[(231,626,.95)],200),([(158,700),(142,745),(128,800),(150,850),(182,885)],[(140,745,1.2),(150,852,1.0)],201),([(142,745),(120,790),(116,850),(118,915)],[],202),([(256,1008),(212,1016),(165,1032),(120,1052)],[(206,1014,1.05),(150,1036,.95)],203)): spray(S_,FX,FH,Q(*P),[(*Q(f[:2])[0],f[2]) for f in F],seed=s)
w,m,c,th,hem,arc,D=sleeve((-.262,.006,1.412),(-.300,-.004,1.012),(.054,.060),(.088,.094),.33,.4); i=np.arange(m.shape[0])+w.q[0].start; k=np.arange(m.shape[2])+w.q[2].start; t=np.broadcast_to(S_[np.ix_(i,k)][:,None,:],m.shape)*(np.abs(th)<1.05); tb=np.zeros_like(TB)
for a,b,s in((.20,1.27,1),(.30,1.14,-1),(.17,1.09,1),(-.22,1.25,-1),(-.30,1.12,1)): spray(tb,BU,BH,[(a,b+.06),(a+s*.012,b+.02),(a,b-.02),(a-s*.02,b-.06)],[(a,b,1.05)],seed=int(a*100)+300)
t=np.where(np.abs(th)<1.05,t,tb[np.clip(np.floor(arc*SF).astype(int)-ARC[0],0,len(ARC)-1),np.broadcast_to(k[None,None,:],m.shape)]); out=(D>=0)&(D<e1*.9)&(t>0)&(w.H>hem+.006)&(w.H<1.385); w.put((m|out)&(w.V!=SKIN)|m&(w.V==0),sewn(np.where(D>-.0125,t,0),c))
# her other arm hangs at her side, half behind her
v.rod([(.006,.030,1.350),(.002,.078,1.24),(-.006,.102,1.10)],[.036,.034,.031],SKIN); v.rod([(-.006,.102,1.10),(.000,.120,1.0),(.010,.146,.900)],[.031,.029,.0235],SKIN); hand(.014,.158,.884,-1,-1)
behind=lambda w:(np.abs(w.X+.004)<.030)&(w.Y>.10)
w,m,c,th,hem,arc,D=sleeve((.006,.026,1.408),(-.010,.104,1.012),(.050,.056),(.052,.074),-.2,2.); t=np.where(np.abs(th)<9,tb[np.clip(np.floor(arc*SF).astype(int)-ARC[0],0,len(ARC)-1),np.broadcast_to((np.arange(m.shape[2])+w.q[2].start)[None,None,:],m.shape)],0); w.put(m&(w.V==0),sewn(t,c))
# ---------------------------------------------------------------- pearls and silver
def pearl(c,r,col=PEARL): v.egg(c,(r,r,r),lambda w,a,b,k:np.where(k<-.45,SILVER,col))
for q in np.linspace(0,2*np.pi,15)[:-1]: pearl((-.264+.0265*np.sin(q),-.115-.0265*np.cos(q),.905+.003*np.sin(q)-.006*np.cos(q)),.0062)      # bracelet
BX,BH_=float(px(437)),float(py(953)); by=-.112; v.rod([(BX,by+.03,BH_),(BX,by+.008,BH_)],.0285,SILVER2,only=lambda w:w.Y>by+.004); v.rod([(BX,by+.03,BH_),(BX,by+.004,BH_)],.0180,NAVY,only=lambda w:w.Y>by)
for q in np.linspace(0,2*np.pi,12)[:-1]: c=(BX+.0245*np.sin(q),by-.003,BH_+.0250*np.cos(q)); v.egg((c[0],c[1]+.006,c[2]),(.0074,.012,.0074),SILVER); pearl(c,.0070,GLITTER if int(q*10)%3==0 else PEARL)
# necklace: a fine chain on the skin, a small oval pendant
w=v.sub((-.22,-.16,1.33),(0,.04,1.46)); ch=np.minimum(lines(w.X,w.H,[(-.170,1.452),(-.158,1.415),(-.130,1.380),(-.0955,1.357)]),lines(w.X,w.H,[(-.0955,1.357),(-.078,1.385),(-.068,1.415),(-.066,1.452)])); w.put((w.V==SKIN)&(ch<.0030)&(w.Y<-.01),SILVER)
y0=-.095; i=int((-.0955-v.o[0])*SF); yy=np.where(V[i,:,int(1.335*v.HS)]>0)[0]; y0=v.o[1]+yy[0]/SF; v.egg((-.0955,y0,1.336),(.0090,.0085,.0145),lambda w,a,b,k:np.where(a*a+k*k<.35,GLITTER,SILVER)); v.egg((-.0955,y0+.002,1.3535),(.0045,.007,.005),SILVER)
for x,h in((-.1815,1.492),(-.0625,1.494)): v.rod([(x,-.045,h+.012),(x,-.078,h+.010)],.0058,SILVER); pearl((x,-.079,h+.006),.0062); pearl((x,-.079,h-.010),.0092)
glasses_at(v,CX,hy,1.5565,.0345,.0290,.0185,.1010,(.0056,.0034),.0675,.02,FRAME)
print('core',core(V,np.where(H>1.415,SKIN,NAVY)))
save('frau',v); names('frau')
