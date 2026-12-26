# The man on the right: mann. A figure, not a likeness. Navy suit, pale blue shirt, patterned tie and pocket square, dark glasses, short dark hair, grey at the sides.
# Where the two touch, the woman comes first: her cells are taken out of him. One of his arms is behind her.
from plan import *
from muster import *
from gesicht import *
v=Vol(SF,-.24,.49,-.18,.36,0,1.80); V=v.V; X,Y,H=v.X,v.Y,v.H; e1=1/SF; CX,CY=.205,.115
SKIN=C(78); SHADE=C(125); LIP=C(12); LIP2=C(335); WHITE=C(15); IRIS=C(70); BLACK=C(0); GREY=C(72); SILVER=C(71); LIGHT=C(151)
SUIT=C(272); DARK=C(0); SOFT=C(272); SHIRT=C(212); FOLD=C(73); CUFF=C(313)
T_=[C(272),C(151),C(73),C(219),C(23)]              # tie and pocket square: ground, line, light blue, lilac, blue
Q=lambda *l:[(float(px(a)),float(py(b))) for a,b in l]
# ---------------------------------------------------------------- shoes, legs
def leg(x,y,s):
    v.egg((x+s*.012,y-.075,.030),(.047,.150,.062),BLACK,keep=lambda a,b,c:c>-.35); v.box(x+s*.012-.036,x+s*.012+.036,y+.01,y+.070,0,.05,BLACK)
    w=v.sub((x-.1,y-.25,0),(x+.1,y+.12,.012)); m=(((w.X-x-s*.012)/.050)**2+((w.Y-y+.075)/.153)**2<1); w.put(m,C(8))
    f=smooth([(.045,x+s*.008,y,.054,.054,.066,.062),(.09,x+s*.008,y,.056,.056,.066,.064),(.25,x+s*.006,y,.062,.062,.070,.072),(.48,x+s*.002,y-.004,.071,.071,.080,.078),(.65,x,y,.080,.080,.090,.090),(.80,x-s*.004,y,.088,.088,.100,.098),(.93,x-s*.006,y,.092,.092,.100,.092)])
    w=v.sub((x-.13,y-.15,.045),(x+.13,y+.16,.955)); d,th,arc=ring(w,f,2.25); wr=.0035*np.cos(w.H*46+3*np.sin(th+w.H*9))*np.exp(-((w.H-.10)/.09)**2)+.003*np.cos(w.H*60+2*th)*np.exp(-((w.H-.50)/.06)**2); m=d<wr; cr=(np.abs(th)<.055)|(np.abs(np.abs(th)-np.pi)<.05)
    w.put(m,np.where(cr,DARK,np.where(wr<-.0027,DARK,SUIT)))
leg(.128,.128,-1); leg(.290,.120,1)
# ---------------------------------------------------------------- hips, shirt, belt
TR=smooth([(.78,.208,.12,.176,.176,.095,.108),(.88,.208,.12,.172,.172,.108,.112),(.97,.207,.118,.156,.156,.112,.104),(1.05,.206,.115,.152,.152,.115,.100),(1.15,.205,.115,.158,.158,.118,.100),(1.27,.205,.115,.172,.172,.120,.105),(1.36,.203,.118,.170,.170,.100,.095),(1.41,.198,.120,.120,.120,.078,.085),(1.45,.185,.118,.072,.072,.068,.070)])
w=v.sub((.0,-.05,.80),(.42,.26,1.45)); d,th,arc=ring(w,TR,2.3); m=(d<0)&(w.H>.86-.05*np.cos((w.X-.208)*9)); fly=(np.abs(w.X-.200-.004)<.003)&(w.Y<.1); w.put(m,np.where(w.H<.955,np.where(fly,DARK,SUIT),np.where(np.cos(w.X*95+6*np.sin(w.H*13))>.86,FOLD,SHIRT)))
b=(d<.007)&(w.H>.952)&(w.H<.996); w.put(b,BLACK); BK=(float(px(706)),.974); k=np.maximum(np.abs(w.X-BK[0])/.024,np.abs(w.H-BK[1])/.021); f=w.Y<.06; w.put((d<.012)&f&(k<1),np.where(k>.68,LIGHT,BLACK)); w.put((d<.013)&f&(np.abs(w.H-BK[1])<.0028)&(w.X>BK[0]-.004)&(w.X<BK[0]+.022),LIGHT)
# ---------------------------------------------------------------- jacket: a second skin over the shirt, open in front. ED: its two edges as seen from the front
JA=smooth([(.79,.208,.12,.188,.186,.122,.126),(.88,.208,.12,.184,.184,.126,.124),(.98,.207,.118,.174,.174,.130,.116),(1.08,.206,.115,.169,.169,.133,.111),(1.18,.206,.115,.176,.176,.134,.112),(1.28,.206,.115,.190,.192,.132,.117),(1.35,.206,.118,.198,.202,.114,.110),(1.385,.205,.121,.186,.190,.097,.102),(1.415,.202,.123,.150,.156,.084,.093),(1.445,.192,.122,.102,.106,.077,.084),(1.475,.180,.118,.074,.076,.073,.078)])
EL=np.array(Q((700,425),(688,470),(684,500),(676,560),(650,690),(641,800),(640,930),(620,1060),(600,1200),(588,1300)))[::-1]; ER=np.array(Q((838,400),(846,440),(842,480),(822,580),(790,700),(752,830),(733,915),(727,1000),(742,1110),(775,1190),(820,1255),(880,1297)))[::-1]
def edges(h): return np.interp(h,EL[:,1],EL[:,0]),np.interp(h,ER[:,1],ER[:,0])
w=v.sub((-.02,-.06,.785),(.43,.29,1.476)); d,th,arc=ring(w,JA,2.3); el,er=edges(w.H); front=w.Y<.10; low=np.where(front,np.where(w.X>.27,.806+np.clip(w.X-.27,0,.06)*1.3,.80),.795); wr=.004*np.cos(w.H*34+5*(w.X-.2)+2*np.sin(th*2))*np.exp(-((w.H-1.03)/.13)**2)
m=(d<wr)&(w.H>low)&~(front&(w.X>el)&(w.X<er)); x,h=w.X[:,0,:],w.H[:,0,:]; J=np.zeros((x+h).shape,np.uint8)
J[(lines(x,h,[tuple(q) for q in EL])<.0056)|(lines(x,h,[tuple(q) for q in ER])<.0056)]=1
LAP=[Q((684,470),(650,500),(618,540),(640,556),(604,585),(622,740),(636,905),(655,690),(684,500)),Q((846,432),(893,470),(906,503),(872,524),(908,545),(850,690),(737,900),(790,700),(842,480))]    # lapels: a little above the cloth
lap=np.zeros(J.shape,bool)
for P in LAP: lap|=inside(x,h,P)
for P in LAP: J[(lines(x,h,P+P[:1])<.0044)&lap]=1
J[(lines(x,h,Q((862,1022),(1003,992)))<.0032)|(lines(x,h,Q((862,1022),(876,1077),(1000,1050)))<.0030)]=1; J[(np.abs(lines(x,h,Q((862,1022),(1003,992)))-.006)<.0016)&(h<1.03)]=2          # flap of the pocket
J[lines(x,h,Q((826,712),(946,684),(944,658),(828,690),(826,712)))<.0026]=1; J[(lines(x,h,Q((893,770),(893,1000)))<.0022)]=1; J[lines(x,h,Q((868,556),(884,561)))<.0030]=1      # pocket at the breast, seam, buttonhole
for a in((736,922),(752,1055)): J[lines(x,h,Q((a[0]+4,a[1]),(a[0]+30,a[1]-3)))<.0026]=1
hip=J[:,None,:]; back=np.zeros(d.shape,bool)|(np.abs(np.abs(th)-np.pi)<.022)|((np.abs(np.abs(th)-1.75)<.02)&(w.H<1.30)); col=np.where(front,np.where(hip==1,DARK,np.where(hip==2,SOFT,SUIT)),np.where(back,DARK,np.where(wr<-.0038,DARK,SUIT))); w.put(m,col); w.put((d<wr+e1*1.05)&front&lap[:,None,:]&(w.H>low),np.where(hip==1,DARK,SOFT))
# buttons on the left edge
for a in((625,932),(611,1056)):
    X0,H0=Q(a)[0]; i=int((X0-v.o[0])*SF); k=int(H0*v.HS); y=v.o[1]+np.where(V[i,:,k]>0)[0][0]/SF; v.rod([(X0,y+.01,H0),(X0,y-.0045,H0)],.0125,GREY); v.rod([(X0,y+.01,H0),(X0,y-.0095,H0)],.0080,BLACK)
# ---------------------------------------------------------------- neck and head
HX,hy=.160,.055; v.rod([(.178,.112,1.42),(.170,.098,1.47),(.164,.080,1.54)],[.062,.058,.056],SKIN)
HD=smooth([(1.484,HX,hy,.022,.022,.070,.012),(1.490,HX,hy,.034,.034,.082,.022),(1.503,HX,hy,.048,.048,.090,.045),(1.522,HX,hy,.060,.060,.093,.065),(1.55,HX,hy,.070,.070,.093,.085),(1.58,HX,hy,.076,.076,.092,.098),(1.62,HX,hy,.079,.079,.090,.103),(1.66,HX,hy,.077,.077,.088,.102),(1.695,HX,hy,.066,.066,.076,.090),(1.720,HX,hy,.044,.044,.052,.064),(1.735,HX,hy,.018,.018,.022,.030)])
w=v.sub((.05,-.06,1.482),(.27,.19,1.735)); d,th,_=ring(w,HD,2.35); d=d+.004*np.exp(-((np.abs(w.X-HX)-.035)/.018)**2-((w.H-1.615)/.010)**2)*(w.Y<hy); w.put(d<0,SKIN)
for s in(-1,1): v.egg((HX+s*.083,hy+.012,1.592),(.013,.020,.034),SKIN); v.egg((HX+s*.092,hy+.008,1.594),(.006,.008,.016),SHADE)
face(v.sub((.05,-.06,1.482),(.27,.19,1.735)),HX,hy,1.6145,1.5505,.036,.027,IRIS,BLACK,1.643,LIP,LIP2,.0060,None)
v.rod([(HX,hy-.087,1.618),(HX,hy-.100,1.590),(HX,hy-.107,1.578)],[.0075,.0100,.0118],SKIN)
for s in(-1,1): v.egg((HX+s*.0115,hy-.097,1.5765),(.0090,.011,.0075),SKIN); v.box(HX+s*.009-.0024,HX+s*.009+.0024,hy-.116,hy-.093,1.568,1.5705,SHADE)
# hair: a cap, longer and ruffled on top
HA=smooth([(1.53,HX,hy,.078,.078,.09,.100),(1.58,HX,hy,.083,.083,.095,.109),(1.63,HX,hy,.087,.087,.098,.114),(1.67,HX,hy,.087,.087,.099,.114),(1.705,HX,hy,.080,.080,.094,.106),(1.732,HX,hy,.062,.062,.078,.086),(1.750,HX,hy,.034,.034,.046,.050),(1.756,HX,hy,.018,.018,.026,.03)])
w=v.sub((.05,-.08,1.52),(.27,.20,1.80)); d,th,_=ring(w,HA,2.35); x=np.abs(w.X-HX); dy=w.Y-hy; line=np.interp(dy,[-.1,-.05,-.028,-.012,.012,.030,.050,.12],[1.688,1.682,1.655,1.590,1.622,1.620,1.560,1.535])+.010*(x<.05)*(dy<-.05); m=(d<.003*np.cos(th*30+w.H*60))&(w.H>line)&(w.V!=SHADE)&(w.H<1.756)
g=hsh(np.floor(th*24+w.H*30).astype(int),(w.H*60).astype(int),4); side=(w.H<1.690+.022*(g-.5))&(x>.050)|(w.H<1.60); w.put(m,np.where(side,pick([GREY,BLACK,C(8),SILVER,GREY],g),pick([BLACK,BLACK,C(8),BLACK,BLACK,BLACK,BLACK],g)))
r=np.random.default_rng(4)
for _ in range(210):                               # tufts
    a=r.uniform(-np.pi,np.pi); q=np.sqrt(r.uniform(0,1)); x0=HX+.066*q*np.sin(a); y0=hy+.006-.082*q*np.cos(a); h0=1.752-.050*q**2.6; l=r.uniform(.012,.024); v.rod([(x0,y0,h0-.012),(x0+l*.6*np.sin(a)+.004,y0-l*.7*np.cos(a)-.006,h0+l*(.95-.45*q))],[.0062,.0036],BLACK if r.random()<.86 else C(8),only=lambda w:(w.H>1.69)|(w.Y>0.0))
glasses_at(v,HX,hy,1.6125,.0395,.0340,.0220,.1080,(.0072,.0046),.0790,.022,BLACK)
# ---------------------------------------------------------------- collar and tie
w=v.sub((.02,-.10,.97),(.36,.24,1.50)); x,h=w.X[:,0,:],w.H[:,0,:]; TR2=smooth([(.95,.206,.115,.154,.154,.112,.100),(1.05,.206,.115,.152,.152,.115,.100),(1.15,.205,.115,.158,.158,.118,.100),(1.27,.205,.115,.172,.172,.120,.105),(1.36,.203,.118,.170,.170,.100,.095),(1.41,.198,.117,.120,.120,.088,.085),(1.45,.182,.110,.082,.082,.084,.076),(1.485,.172,.102,.068,.068,.074,.072),(1.50,.170,.10,.066,.066,.070,.070)]); d,th,arc=ring(w,TR2,2.3); top=np.interp(w.Y,[-.05,.03,.12],[1.452,1.478,1.492]); f=(w.Y<.10)
el,er=edges(w.H); V_=w.V; w.put((d<.005)&(w.H>1.405)&(w.H<top)&(V_!=SUIT)&(V_!=DARK)&(V_!=SOFT)&((w.H>1.476)|(w.Y<.06)&(w.X>el)&(w.X<er)|(w.H>1.455)&(w.Y<.06)),SHIRT)
COL=[Q((692,452),(684,545),(700,540),(735,512),(738,500),(712,478)),Q((842,402),(848,450),(806,531),(790,525),(752,512),(745,500),(800,470))]
for P in COL: q=inside(x,h,P); q2=(lines(x,h,P+P[:1])<.0030)&q; w.put(f&(d<.0125)&q[:,None,:],np.where(q2[:,None,:],FOLD,SHIRT))
BL=np.array(Q((722,548),(706,640),(683,780),(662,920),(650,1030),(690,1072)))[::-1]; BR=np.array(Q((757,548),(757,640),(750,780),(741,920),(733,1030),(692,1072)))[::-1]; xl,xr=np.interp(h,BL[:,1],BL[:,0]),np.interp(h,BR[:,1],BR[:,0]); tie=(x>xl)&(x<xr)&(h>BL[0,1])&(h<BL[-1,1]); ax=(xl+xr)/2; pa=paisley(x-ax+.005,h); rim=np.minimum(x-xl,xr-x)<.0032
w.put(f&(d<.0145)&tie[:,None,:],np.where(rim,T_[0],np.array(T_,np.uint8)[pa])[:,None,:]); KN=Q((706,506),(772,504),(757,552),(723,552)); kn=inside(x,h,KN); pk=paisley(x*.8+h*.6,h*.8-x*.6,.030); w.put(f&(d<.0225)&(d>-.02)&kn[:,None,:],np.array(T_,np.uint8)[pk][:,None,:]); w.put(f&(d<.0165)&(tie&(h>1.385)&(h<1.4035)&(np.abs(x-ax)<.0032))[:,None,:],DARK)
# pocket square
w=v.sub((.2,-.08,1.30),(.36,.10,1.37)); d,th,_=ring(w,JA,2.3); x,h=w.X[:,0,:],w.H[:,0,:]; P=Q((840,694),(846,655),(868,628),(884,632),(905,616),(924,622),(934,662)); q=inside(x,h,P); pk=paisley(x+h*.4,h-x*.4,.030); w.put((w.Y<.08)&(d<.0095)&(d>-.012)&q[:,None,:],np.where(lines(x,h,P+P[:1])<.0030,T_[2],np.array(T_,np.uint8)[pk])[:,None,:]); q=inside(x,h,Q((826,714),(946,686),(945,664),(828,693))); w.put((w.Y<.08)&(d<.0105)&q[:,None,:],np.where((lines(x,h,Q((826,714),(946,686)))<.003)|(lines(x,h,Q((828,693),(945,664)))<.003),DARK,SUIT)[:,None,:])
# ---------------------------------------------------------------- arms
def cloth(w,t,q,m): f=np.cos(w.H*55+w.X*25+w.Y*18+3*np.sin(t*9)); g=np.exp(-((t-.5)/.16)**2); return np.where(f*g<-.965,DARK,SUIT)
P=curve([(.374,.122,1.350),(.414,.135,1.27),(.427,.150,1.12),(.419,.120,1.00),(.383,.078,.905)],6); v.rod(P,np.interp(np.linspace(0,1,len(P)),[0,.2,.5,.8,1],[.052,.056,.052,.049,.045]),cloth)
a,b=np.array(P[-1]),np.array((.366,.062,.866)); u=(b-a)/np.linalg.norm(b-a); v.rod([a-u*.01,a+u*.016],.0385,CUFF); v.rod([a,(.352,.045,.862),(.336,.030,.825)],[.030,.031,.026],SKIN); v.rod([(.345,.028,.868),(.322,.012,.838)],[.012,.010],SKIN)
for k in(0,1,2): c=a-u*(.014+k*.013); v.egg((c[0]+.040,c[1]-.018,c[2]+.004),(.0085,.0085,.0060),BLACK)
w=v.sub((.28,-.05,.76),(.42,.12,.87)); x,h=w.X[:,0,:],w.H[:,0,:]; p=lines(x,h,[(.300,.852),(.330,.800),(.352,.770)])<.0040; bulge=((w.X-.322)/.050)**2+((w.Y-.030)/.036)**2+((w.H-.795)/.065)**2<1; w.put(bulge&(w.H<.838),SUIT); w.put((w.V==SUIT)&p[:,None,:]&(w.Y<.05),DARK)
v.rod(curve([(.040,.138,1.345),(.000,.205,1.27),(-.020,.245,1.165),(-.080,.215,1.115),(-.135,.165,1.100)],6),[.054]*8+[.052]*8+[.047]*9,cloth); v.rod([(-.120,.180,1.103),(-.146,.158,1.098)],.036,CUFF); v.rod([(-.140,.160,1.098),(-.185,.132,1.090)],[.026,.028],SKIN)
for k in range(4): v.rod([(-.178,.134,1.112-k*.014),(-.225,.112,1.106-k*.016)],[.0085,.0070],SKIN)
# ---------------------------------------------------------------- she comes first
m=json.load(open('frau.json')); F=np.fromfile('frau.raw',np.uint8).reshape(m['dim'][::-1]).transpose(2,1,0)>0; o=[int(round(q)) for q in(m['o'][0]*SF/U,m['o'][1]*SF/U)]; lo=[max(o[0],v.i0[0]),max(o[1],v.i0[1])]; hi=[min(o[k]+F.shape[k],v.i0[k]+V.shape[k]) for k in(0,1)]; n=min(F.shape[2],V.shape[2]); a=V[lo[0]-v.i0[0]:hi[0]-v.i0[0],lo[1]-v.i0[1]:hi[1]-v.i0[1],:n]; b=F[lo[0]-o[0]:hi[0]-o[0],lo[1]-o[1]:hi[1]-o[1],:n]; print('cells of the man inside of the woman, cut away',int(((a>0)&b).sum())); b=b|shift(b,1,2)|shift(b,-1,2); a[b]=0      # and one layer above and below, so that no mended cell of hers meets one of his
print('core',core(V,np.where(H>1.48,SKIN,SUIT))); save('mann',v); names('mann')
