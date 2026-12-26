# lok.raw: the engine without its big wheels; rad-0 to rad-7: the big wheels with their rods in eight positions (45 degrees apart), the pictures of a film. Measures from the photo, see FACTS.md: 5.3 m long, 2.04 m high.
# g=1: the near side of the boiler, which the story takes away: it stands on the ledge beside the boiler. Behind it there is a motor. masse.json: how many bulbs and spokes there are
from teile import *
n=0
v=Vol(SL,-.16,5.14,-.64,.64,0,2.048)
# ---- underneath: two bogies, frame, the ash pan behind the big wheel
bogie(v,.83,.70,.36); bogie(v,3.86,.88,.36)
v.box(0,4.76,-.26,-.17,.36,.47,BLACK); v.box(0,4.76,.17,.26,.36,.47,BLACK)
for x in(.02,1.0,1.86,2.95,3.6,4.2,4.68): v.box(x,x+.08,-.26,.26,.37,.46,BLACK)
v.box(1.88,2.04,-.46,.46,.36,.46,BLACK); v.box(1.90,2.10,-.27,.27,.12,.36,IRON); v.box(1.90,2.10,-.275,.275,.30,.325,DARK)
for s in(-1,1): v.box(1.93,2.05,*sorted((s*.40,s*.52)),.37,.51,GOLD)
v.box(-.15,.02,-.05,.05,.40,.46,BLACK); v.box(-.16,-.12,-.075,.075,.37,.49,DARK)
# ---- the red beams at the sides and the floor; a step for the driver between them
v.box(0,1.94,-.52,.52,.46,.51,BLACK)
for s in(-1,1):
    y=lambda a,b:sorted((s*a,s*b)); v.box(0,.74,*y(.50,.56),.36,.51,RED); v.box(1.08,1.94,*y(.50,.56),.36,.51,RED); v.box(.70,1.12,*y(.49,.55),.36,.43,RED); v.box(.74,1.08,*y(.30,.55),.43,.46,DARK); v.V[v.sub_index(.74,1.08,*y(.44,.56),.46,.52)]=0
    for x in np.arange(.06,1.92,.12):
        if not .70<x<1.12: v.box(x-.01,x+.01,*y(.555,.568),.455,.475,C(4))
    n+=row(v,[(.74,s*.55,.445),(1.08,s*.55,.445)],.085,'%sy'%('+' if s>0 else '-'))
    v.box(2.76,3.74,*y(.44,.50),.43,.54,RED); v.box(2.72,3.80,*y(.26,.50),.54,.565,BLACK); v.box(2.72,3.80,*y(.495,.51),.54,.565,GOLD)
    for x in(2.9,3.35,3.7): v.box(x,x+.05,*y(.24,.46),.44,.54,BLACK)
v.box(0,.03,-.56,.56,.36,.51,RED)
# ---- the seat box behind, with the name of the engine
m=lambda x0,x1,h0,h1,c,t=.045:[v.box(x0,x1,-.55,-.55+t,h0,h1,c),v.box(x0,x1,.55-t,.55,h0,h1,c),v.box(x0,x0+t,-.55,.55,h0,h1,c),v.box(x1-t,x1,-.55,.55,h0,h1,c)]
m(.06,.72,.51,.94,BLACK); v.box(.02,.74,-.555,.555,.925,.945,DARK)
for k in range(12): m(-.005+.06*(1-(k+1)/12)-.0,.72,.945+.018*k,.945+.018*(k+1),BLACK)
v.box(.0,.72,-.53,.53,.985,1.03,BLACK); v.box(0.,.72,-.56,-.50,1.145,1.165,DARK); v.box(0.,.72,.50,.56,1.145,1.165,DARK)
v.box(.30,.73,-.38,.38,1.03,1.075,C(308)); v.box(.31,.72,-.36,.36,1.075,1.09,BLACK); v.box(.27,.31,-.20,.20,1.03,1.34,BLACK); v.box(.26,.32,-.23,.23,1.22,1.40,BLACK)
lying(v,.08,.22,-.42,1.075,.045,RED); lying(v,.20,.235,-.42,1.075,.045,SILVER)
for s in(-1,1):
    q='%sy'%('+' if s>0 else '-'); y=s*.55; frame(v,.10,.69,.545,.905,y,s,.014,GOLD,.03); side(v,words('RASENDER',SMALL),.395,.812,y,s,1,3,GOLD); side(v,words('ROLAND',SERIF,2),.395,.690,y,s,1,3,GOLD)
    for f in(-1,1): scroll(v,.395+f*.05,.873,y,s,.024,f,GOLD); scroll(v,.395+f*.05,.578,y,s,.022,f,GOLD)
    v.box(.30,.49,*sorted((y,y-s*.02)),.602,.608,GOLD)
    n+=row(v,[(.12,y,.925),(.67,y,.925)],.10,q); n+=row(v,[(.12,y,.527),(.67,y,.527)],.10,q); n+=row(v,[(.085,y,.62),(.085,y,.84)],.10,q); n+=row(v,[(.705,y,.62),(.705,y,.84)],.10,q)
# ---- the cab: black walls, a window at each side and two in front; the driver reaches in from behind
CX0,CX1=1.10,1.95; w=v.sub(CX0,CX1,-.56,.56,.51,2.0); X,Y,H=w.X,w.Y,w.H; T=.03; shell=(np.abs(Y)<.55)&~((np.abs(Y)<.55-T)&(X>CX0+T)&(X<CX1-T))
rr=lambda a,b,ha,hb,r:np.hypot(np.maximum(np.abs(a)-ha+r,0),np.maximum(np.abs(b)-hb+r,0))-r
sidewin=rr(X-(CX0+CX1)/2,H-1.785,.345,.155,.05); front=rr(np.abs(Y)-.275,H-1.785,.20,.155,.05); back=rr(Y,H-1.66,.42,.29,.05); ends=(X<CX0+T)|(X>CX1-T); ay=np.abs(Y)
w.put(shell,BLACK); w.put(shell&(sidewin<0)&(ay>.5),0); w.put(shell&(X>CX1-T)&(front<0)&(ay<.52),0); w.put(shell&(X<CX0+T)&(back<0)&(ay<.52),0)
for z in(1.0,1.43): w.put(shell&(np.abs(H-z)<.006)&(ay>.53),DARK)
for x in(1.40,1.66): w.put(shell&(np.abs(X-x)<.006)&(ay>.53)&(H>1.0)&(H<1.43),DARK)
rim=(sidewin>0)&(sidewin<.018)&(ay>.535); w.put(shell&rim,DARK)
for s in(-1,1):
    y=s*.55; q='%sy'%('+' if s>0 else '-'); Q=lambda a,b:sorted((s*a,s*b))
    for h in(.60,.71,.90,.97):
        for x in np.arange(1.22,1.90,.17): v.box(x-.008,x+.008,*Q(.54,.558),h-.006,h+.006,STEEL)
    v.box(1.13,1.92,*Q(.535,.565),.785,.825,GOLD); v.box(1.115,1.135,*Q(.54,.56),.80,1.05,GOLD)
    n+=row(v,[(1.17,s*.565,.806),(1.90,s*.565,.806)],.085,q); n+=row(v,[(1.14,y,.535),(1.90,y,.535)],.085,q); n+=row(v,[(1.14,y,1.41),(1.92,y,1.41)],.085,q); n+=row(v,[(1.13,y,.88),(1.13,y,1.34)],.085,q); n+=row(v,[(1.925,y,.62),(1.925,y,1.95)],.085,q)
    frame(v,1.045,1.095,1.64,1.93,s*.55,s,.014,GOLD,.02,3); v.box(1.06,1.11,*Q(.52,.55),1.66,1.68,GOLD); v.box(1.06,1.11,*Q(.52,.55),1.89,1.91,GOLD); v.box(1.06,1.115,*Q(.52,.54),1.60,1.66,BLACK)
# inside: a desk with dials, levers and a wheel
v.box(1.13,1.92,-.52,.52,.51,.53,BROWN); v.box(1.62,1.92,-.52,.52,.53,1.38,DARK); v.box(1.66,1.93,-.48,.48,.56,1.35,0); [v.box(1.66,1.92,y-.03,y+.03,.53,1.38,DARK) for y in(-.24,0,.24)]; v.box(1.58,1.92,-.52,.52,1.38,1.42,BROWN); v.box(1.13,1.30,-.52,-.44,.53,1.30,DARK); v.box(1.13,1.30,.44,.52,.53,1.30,DARK)
for y in(-.36,-.12,.12,.36): across_=v.sub(1.60,1.64,y-.09,y+.09,1.1,1.36); d=np.hypot(across_.Y-y,across_.H-1.23); across_.put((d<.085)&(across_.X>1.61),GOLD); across_.put((d<.068)&(across_.X>1.61),C(15,.35,'#fff2d0')); across_.put((np.abs(across_.Y-y-(across_.H-1.23)*.6)<.008)&(across_.H>1.225)&(d<.06)&(across_.X>1.61),RED)
for y,c in((-.30,RED),(0,GOLD),(.30,RED)): v.box(1.66,1.69,y-.015,y+.015,1.42,1.60,STEEL); ball(v,1.675,y,1.61,.032,c)
v.box(1.14,1.17,-.45,-.42,1.30,1.50,STEEL); ball(v,1.155,-.435,1.50,.035,RED)
# ---- the roof: reaches back over the driver; cream below, dark red above, with a bulb at every hand's breadth
w=v.sub(-.13,2.09,-.62,.62,1.98,2.048); m=(w.X>-.13)&(w.X<2.09)&(np.abs(w.Y)<.62); hh=2.044-.028*(w.Y/.62)**2; w.put(m&(w.H>1.985)&(w.H<hh),RED2); w.put(m&(w.H<2.0)&(w.H>1.985)&(np.abs(w.Y)<.57)&(w.X>-.08)&(w.X<2.04),C(19)); w.put(m&(w.H<2.012)&(w.H>1.985)&((np.abs(w.Y)>.605)|(w.X<-.115)|(w.X>2.075)),RED)
for x in np.arange(.1,1.1,.22): v.box(x,x+.03,-.57,.57,1.975,1.988,C(19))
for s in(-1,1): n+=row(v,[(-.11,s*.62,2.003),(2.07,s*.62,2.003)],.085,'%sy'%('+' if s>0 else '-'))
n+=row(v,[(2.09,-.55,2.003),(2.09,.55,2.003)],.085,'+x'); n+=row(v,[(-.13,-.55,2.003),(-.13,.55,2.003)],.085,'-x')
# ---- the boiler: a hollow drum with bands of brass. Its axis lies at HC
HC,RB=.82,.265; BX0,BX1=1.95,3.68; w=v.sub(1.9,4.12,-.32,.32,.45,1.12); X,Y,H=w.X,w.Y,w.H; r=np.hypot(Y,H-HC)
w.put((X>1.95)&(X<4.04)&(np.abs(Y)<.26)&(H>.46)&(H<.60),BLACK); w.put((X>2.12)&(X<3.95)&(np.abs(Y)<.22)&(H>.455)&(H<.55)&((X*100%22)>5)&(np.abs(Y)>.03),0); w.put((X>BX0)&(X<BX1)&(r<RB)&((r>RB-.04)|(X<2.05)|(X>3.62)|(H<.60)),BLACK); w.put((X>2.05)&(X<3.62)&(r<RB-.026)&(r>RB-.04)&(H>.60),STEEL); w.put((X>BX1)&(X<4.02)&(r<RB-.006),DARK); w.put((X>BX1+.05)&(X<3.98)&(r<RB-.05)&(H>.63)&(np.abs(Y)>.03)&(np.abs(X-3.85)>.03),0)
w.put((X>2.05)&(X<2.06)&(r<RB-.03)&(H>.60),STEEL); w.put((X>3.61)&(X<3.62)&(r<RB-.03)&(H>.60),STEEL)
for x,b in((2.03,.045),(2.545,.05),(3.10,.05),(3.60,.055)): w.put((np.abs(X-x)<b/2)&(r<RB+.012)&(r>RB-.03)&((H>.60)|(r<RB)),GOLD)
w.put((X>3.68)&(X<3.70)&(r<RB+.004)&(r>RB-.02),GOLD)
for t in np.arange(0,2*np.pi,np.pi/10): 
    for x in(3.725,3.985): y,h=.262*np.cos(t),HC+.262*np.sin(t); (h>.62) and v.box(x-.008,x+.008,y-.008,y+.008,h-.006,h+.006,STEEL)
# the door of the smokebox
w.put((X>4.02)&(X<4.045)&(r<.225),BLACK); w.put((X>4.02)&(X<4.055)&(r<.225)&(r>.205),GOLD); w.put((X>4.02)&(X<4.075)&(r<.045),GOLD); w.put((X>4.02)&(X<4.065)&(np.abs(H-HC)<.012)&(r<.17),GOLD); w.put((X>4.02)&(X<4.06)&(r>.09)&(r<.10),IRON)
for h in(-.10,.10): v.box(4.02,4.065,.08,.23,HC+h-.012,HC+h+.012,IRON)
# a round air tank below the cab side, the board on top of the boiler
for s in(-1,1): turned(v,2.03,s*.42,[(.51,.075),(.66,.075),(.68,.055)],BLACK); [turned(v,2.03,s*.42,[(h,.082),(h+.012,.082)],DARK) for h in(.54,.58,.62)]
v.box(1.96,3.66,-.19,.19,1.075,1.092,BLACK); v.box(1.96,3.66,-.205,.205,1.092,1.108,BLACK); 
for s in(-1,1): v.box(1.96,3.66,*sorted((s*.18,s*.21)),1.088,1.112,GOLD); n+=row(v,[(2.0,s*.21,1.10),(3.62,s*.21,1.10)],.085,'%sy'%('+' if s>0 else '-'))
# ---- two domes, the bell with its cord, the big funnel
turned(v,2.25,0,[(1.10,.17),(1.135,.17),(1.15,.142),(1.36,.142)],BLACK); turned(v,2.25,0,[(1.15,.15),(1.165,.15)],GOLD); turned(v,2.25,0,[(1.335,.152),(1.36,.155),(1.385,.175),(1.415,.175),(1.44,.125),(1.49,.105),(1.52,.05),(1.53,.028),(1.63,.028),(1.645,.045),(1.74,.040),(1.77,.018),(1.80,.012)],GOLD)
turned(v,2.88,0,[(1.10,.135),(1.13,.135),(1.14,.108),(1.28,.108)],BLACK); turned(v,2.88,0,[(1.14,.116),(1.153,.116)],GOLD); turned(v,2.88,0,[(1.265,.118),(1.285,.14),(1.31,.14),(1.335,.08),(1.37,.045),(1.385,.022),(1.42,.02),(1.435,.008)],GOLD)
for x,r_,h in((2.25,.142,1.325),(2.25,.142,1.19),(2.88,.108,1.245),(2.88,.108,1.18)):
    for k in range(12): t=k*np.pi/6; bulb(v,x+(r_-.002)*np.cos(t),(r_-.002)*np.sin(t),h,('+x' if np.cos(t)>0 else '-x') if abs(np.cos(t))>.71 else('+y' if np.sin(t)>0 else '-y')); n+=1
for s in(-1,1): v.box(*sorted((3.30+s*.10,3.30+s*.125)),-.02,.02,1.108,1.37,GOLD); v.box(*sorted((3.30+s*.08,3.30+s*.145)),-.05,.05,1.108,1.125,GOLD)
v.box(3.175,3.425,-.02,.02,1.355,1.385,GOLD); ball(v,3.30,0,1.40,.025,GOLD); turned(v,3.30,0,[(1.165,.085),(1.18,.085),(1.21,.062),(1.29,.045),(1.33,.034),(1.36,.02)],GOLD2,[(1.16,.07),(1.18,.068),(1.21,.045),(1.24,.0)]); v.box(3.285,3.315,-.015,.015,1.15,1.24,GOLD); v.tube([(1.93,-.165,1.375),(2.5,-.16,1.30),(3.05,-.12,1.25),(3.19,-.02,1.33)],.008,GOLD)
turned(v,3.80,0,[(1.05,.135),(1.10,.135),(1.115,.105),(1.30,.085),(1.33,.088),(1.69,.355),(1.705,.365),(1.845,.215),(1.87,.215)],BLACK,[(1.60,.02),(1.70,.31),(1.845,.17),(1.88,.17)]); turned(v,3.80,0,[(1.115,.118),(1.135,.118)],GOLD); turned(v,3.80,0,[(1.20,.107),(1.225,.107)],GOLD); turned(v,3.80,0,[(1.285,.098),(1.305,.098)],GOLD)
w=v.sub(3.4,4.2,-.4,.4,1.68,1.88); d=np.hypot(w.X-3.80,w.Y); w.put((d<.372)&(d>.335)&(w.H>1.69)&(w.H<1.708),GOLD); w.put((d<.225)&(d>.17)&(w.H>1.85)&(w.H<1.87),GOLD)
def ringed(r_,h,k,c=None,off=0.):                  # bulbs around the funnel
    global n
    for i in range(k): t=(i+off)*2*np.pi/k; a,b=np.cos(t),np.sin(t); bulb(v,3.80+r_*a,r_*b,h,('+x' if a>0 else '-x') if abs(a)>.71 else('+y' if b>0 else '-y')); n+=1
ringed(.372,1.70,24); ringed(.225,1.86,14); ringed(.09,1.255,8)
for i in range(5): h=1.36+.065*i; ringed(np.interp(h,[1.33,1.69],[.088,.355])+.002,h,8,off=.5)
for i in range(1,3): h=1.70+.05*i; ringed(np.interp(h,[1.705,1.845],[.365,.215]),h,8,off=.5)
# ---- the lantern in front of the funnel, a black box with a frame of gold
v.box(3.92,4.47,-.20,.20,1.035,1.065,BLACK); v.box(3.95,4.49,-.21,.21,1.065,1.082,GOLD); v.box(4.0,4.44,-.18,.18,1.02,1.036,BLACK); v.box(3.70,4.02,-.10,.10,1.0,1.06,BLACK)
for k in range(24): v.box(4.02,4.10+.013*k,-.06,.06,.90+.005*k,.905+.005*k,BLACK)
LX0,LX1,LH0,LH1=4.10,4.46,1.082,1.44; v.box(LX0,LX1,-.18,.18,LH0,LH1,BLACK); v.box(LX0+.03,LX1-.03,-.15,.15,LH0+.03,LH1-.03,0)
w=v.sub(LX0-.01,LX1+.02,-.2,.2,LH0,LH1+.01); X,Y,H=w.X,w.Y,w.H; ex=(X<LX0+.028)|(X>LX1-.028); ey=np.abs(Y)>.155; eh=(H<LH0+.022)|(H>LH1-.022); inside=(X>LX0)&(X<LX1)&(np.abs(Y)<.186); w.put(inside&((ex&(np.abs(Y)>.15)&ey)|(ey&eh)|(ex&eh))&((np.abs(Y)>.165)|(X<LX0+.02)|(X>LX1-.02)),GOLD)
d=np.hypot(Y,H-1.262); w.put((X>LX1-.03)&(X<LX1+.012)&(d<.145),GOLD); w.put((X>LX1-.03)&(X<LX1+.006)&(d<.118),LAMP); w.put((X>LX1)&(X<LX1+.016)&(d<.03),C(151))
for s in(-1,1): n+=row(v,[(LX0+.015,s*.186,1.13),(LX0+.015,s*.186,1.40)],.09,'%sy'%('+' if s>0 else '-')); n+=row(v,[(LX1-.015,s*.186,1.13),(LX1-.015,s*.186,1.40)],.09,'%sy'%('+' if s>0 else '-')); n+=row(v,[(LX0+.10,s*.186,1.425),(LX1-.10,s*.186,1.425)],.08,'%sy'%('+' if s>0 else '-')); n+=row(v,[(4.0,s*.21,1.073),(4.46,s*.21,1.073)],.09,'%sy'%('+' if s>0 else '-'))
v.box(4.20,4.36,-.05,.05,1.44,1.475,BLACK); garland(v,[(4.13,-.13,1.455),(4.28,-.06,1.475),(4.43,.10,1.455)],.042,5); ball(v,4.38,-.12,1.475,.036,C(10)); ball(v,4.16,.09,1.475,.036,RED)
# ---- cylinders with red ends, boxes for the steam on top, guide bars, the rods that stand still
for s in(-1,1):
    Q=lambda a,b:sorted((s*a,s*b)); v.box(3.70,4.12,*Q(.24,.44),.34,.60,BLACK); lying(v,3.70,4.12,s*.46,.40,.098,BLACK); lying(v,3.68,3.725,s*.46,.40,.112,RED); lying(v,4.09,4.135,s*.46,.40,.112,RED); lying(v,4.09,4.15,s*.46,.40,.05,GOLD); v.box(3.74,4.08,*Q(.36,.56),.49,.635,BLACK); v.box(3.76,4.06,*Q(.55,.562),.33,.49,BLACK)
    frame(v,3.77,4.05,.345,.455,s*.562,s,.012,GOLD,.015); frame(v,3.77,4.05,.515,.60,s*.56,s,.012,GOLD,.015); v.box(3.73,4.09,*Q(.35,.57),.635,.65,DARK)
    for x in np.arange(3.76,4.09,.055): ball(v,x,s*.545,.657,.013,SILVER)
    for a in np.arange(0,6.28,np.pi/4): v.box(3.67,3.685,s*.46+.085*np.cos(a)-.008,s*.46+.085*np.cos(a)+.008,.40+.085*np.sin(a)-.006,.40+.085*np.sin(a)+.006,SILVER); v.box(4.13,4.145,s*.46+.085*np.cos(a)-.008,s*.46+.085*np.cos(a)+.008,.40+.085*np.sin(a)-.006,.40+.085*np.sin(a)+.006,SILVER)
    lying(v,3.345,3.69,s*.46,.40,.016,STEEL); v.box(3.36,3.42,*Q(.40,.50),.36,.545,BLACK); v.box(3.37,3.41,*Q(.48,.51),.37,.44,GOLD)
    n+=row(v,[(2.80,s*.51,.553),(3.76,s*.51,.553)],.085,'%sy'%('+' if s>0 else '-'))
    # the mudguard over the big wheel, black with a gold edge
    w=v.sub(1.98,2.86,min(s*.34,s*.53),max(s*.34,s*.53),.36,.80); d=np.hypot(w.X-WX,w.H-R0); ang=w.H>.46; m=(d>R0+.028)&(d<R0+.052)&ang; ya=np.abs(w.Y); w.put(m&(ya>.26)&(ya<.50),BLACK); w.put((d>R0+.024)&(d<R0+.058)&ang&(ya>.495)&(ya<.52),GOLD)
    v.box(1.98,2.06,*Q(.26,.50),.44,.52,BLACK); v.box(2.76,2.86,*Q(.26,.50),.44,.545,BLACK)
    for t in np.radians(np.arange(30,151,15)): bulb(v,WX+(R0+.045)*np.cos(t),s*.52,R0+(R0+.045)*np.sin(t),'%sy'%('+' if s>0 else '-')); n+=1
    for x in(2.30,3.10): v.box(x-.012,x+.012,*Q(.268,.292),.565 if x>2.7 else .76,1.10,GOLD); v.box(x-.012,x+.012,*Q(.17,.292),1.085,1.104,GOLD); [v.box(x-.012,x+.012,*Q(.20,.285),h,h+.024,GOLD) for h in((.80,.90) if x<2.7 else ())]
    n+=row(v,[(3.10,s*.292,.62),(3.10,s*.292,1.06)],.09,'%sy'%('+' if s>0 else '-'))
    # two strings of bulbs along the boiler, the name once more in white
    for h in(.90,.77): n+=row(v,[(2.08,s*(np.sqrt(RB**2-(h-HC)**2)+.001),h),(3.57,s*(np.sqrt(RB**2-(h-HC)**2)+.001),h)],.085,'%sy'%('+' if s>0 else '-'))
    b=words('RASENDER',SMALL); b2=words('ROLAND',SMALL)
    for t,x in((b,2.824 if s<0 else 3.33),(b2,3.35 if s<0 else 2.824)):
        for i in range(t.shape[0]):
            for q in range(7):
                if t[i,q]: h=.930+q*.008; yb=np.sqrt(RB**2-(h+.004-HC)**2); xx=x+((i-t.shape[0]/2) if s<0 else (t.shape[0]/2-1-i))/SL+.0; v.box(xx,xx+.0101,*Q(yb-.022,yb+.004),h,h+.008,WHITE)
# ---- the deck in front: gold on top, black below, a red beam and the cowcatcher
for x in np.arange(4.02,4.80,.01):
    h=np.interp(x,[4.02,4.12,4.3,4.6,4.80],[.60,.60,.56,.485,.475]); wd=np.interp(x,[4.02,4.12,4.16,4.8],[.30,.30,.50,.50]); v.box(x,x+.0101,-wd,wd,h-.05,h,GOLD); v.box(x,x+.0101,-wd+.01,wd-.01,h-.05,h-.026,BLACK)
    if x>4.16:
        for s in(-1,1): v.box(x,x+.0101,*sorted((s*(wd-.035),s*(wd-.0))),h-.17+.05*np.sin((x-4.16)/.64*np.pi),h-.024,BLACK)
v.box(4.70,4.80,-.26,.26,.36,.44,BLACK); v.box(4.76,4.84,-.52,.52,.31,.475,RED); v.box(4.78,4.845,-.50,.50,.445,.465,GOLD)
for s in(-1,1): v.box(4.72,4.80,*sorted((s*.12,s*.30)),.05,.36,BLACK)
w=v.sub(4.78,5.14,-.54,.54,.03,.32); X,Y,H=w.X,w.Y,w.H; t=np.clip((.32-H)/.28,0,1); ay=np.abs(Y); reach=4.84+.29*t**1.15; wd=.50-.10*t; nose=reach-(ay/wd)**1.5*(reach-4.82)*.80; m=(X>4.80)&(X<nose)&(ay<wd)&(H>.036); w.put(m,RED2); rib=np.floor((ay/wd)*22+.5)%2<1; w.put(m&((X>nose-.03)&rib|(H<.075)|(H>.295)),RED); w.put(m&(X<nose-.07)&(X>4.84)&(H>.07),0)
for i,h in enumerate(np.arange(.07,.31,.043)):
    t=np.clip((.32-h)/.28,0,1); re=4.84+.29*t**1.15; wd=.50-.10*t
    for y in np.arange(-.9,.91,.2 if i%2 else .1999)+(.1 if i%2 else 0):
        if abs(y)<.95: bulb(v,re-abs(y)**1.5*(re-4.82)*.80,y*wd,h,'+x'); n+=1
# ---- two small black flags with gold leaves on gold posts
for s in(-1,1):
    x,y=4.70,s*.44; turned(v,x,y,[(.45,.035),(.50,.035),(.51,.014),(.93,.014)],GOLD); turned(v,x,y,[(.66,.02),(.90,.02)],BLACK); turned(v,x,y,[(.90,.014),(.925,.026),(.95,.024),(.99,.008)],LAMP)
    v.box(4.30,4.71,y-.012,y+.012,.665,.885,BLACK)
    for q in(-1,1):
        yy=y+q*.012; frame(v,4.31,4.685,.675,.875,yy,q,.012,GOLD,0,1); scroll(v,4.36,.83,yy,q,.036,1,GOLD,1); scroll(v,4.63,.72,yy,q,.036,-1,GOLD,1)
        for k in range(3): v.box(4.45+.03*k,4.475+.03*k,*sorted((yy,yy-q*.01)),.755+.018*k,.772+.018*k,GOLD)
# ---- garlands of fir twigs with coloured balls: along the boiler, down over the front
for s in(-1,1):
    xs=np.arange(1.98,3.66,.07); garland(v,[(x,s*(.225+.008*np.sin(x*23)),1.062+.010*np.sin(x*17+s)) for x in xs],.040,11+s)
    garland(v,[(3.66,s*.225,1.06),(3.86,s*.262,.98),(4.05,s*.28,.86),(4.10,s*.29,.70),(4.18,s*.33,.625),(4.40,s*.36,.57),(4.66,s*.40,.515)],.044,21+s); ball(v,4.13,s*.33,.74,.042,RED); ball(v,4.05,s*.31,.93,.036,C(151))
# ---- the motor inside of the boiler: a model, where it sits in the real train we do not know
v.box(2.26,3.40,-.10,.10,.595,.64,IRON); v.box(2.30,3.36,-.15,.15,.63,.74,DARK); v.box(2.34,3.32,-.135,.135,.74,.86,C(1)); v.box(2.36,3.30,-.12,.12,.86,.91,STEEL); v.box(2.40,3.26,-.075,.075,.91,.955,RED); v.box(2.50,3.16,-.03,.03,.955,.965,SILVER)
for k in range(4):
    x=2.46+.22*k; v.box(x-.075,x+.075,-.145,-.13,.76,.845,C(1)); lying_=v.sub(x-.06,x+.06,-.16,-.13,.75,.86); d=np.hypot(lying_.X-x,lying_.H-.80); lying_.put((d<.04),SILVER); lying_.put((d<.018),BLACK); v.box(x-.015,x+.015,-.16,-.11,.875,.90,WHITE); v.box(x-.01,x+.01,-.16,-.145,.86,.93,C(14)); v.box(x-.01,x+.01,-.155,-.06,.92,.935,C(14))
across_=v.sub(3.34,3.50,-.2,.2,.60,1.0); d=np.hypot(across_.Y,across_.H-.79)
across_.put((np.hypot(across_.Y,across_.H-.79)<.035)&(across_.X>3.34),STEEL); across_.put((d<.145)&(across_.X>3.42)&(across_.X<3.455)&((np.abs((np.arctan2(across_.H-.79,across_.Y)/(2*np.pi)*6)%1-.5)<.26)|(d<.05)),C(14)); across_.put((d<.09)&(across_.X>3.36)&(across_.X<3.40),BLACK)
v.box(3.50,3.58,-.17,.17,.60,.97,IRON); [v.box(3.49,3.50,-.16,.16,h,h+.012,SILVER) for h in np.arange(.63,.96,.03)]
v.box(2.12,2.26,-.09,.09,.60,.72,STEEL); lying(v,2.10,2.34,0,.70,.075,STEEL); v.tube([(2.40,.10,.93),(2.24,.10,.96),(2.16,.06,.99),(2.10,.02,.99)],.022,C(84))
# ---- the near side of the boiler goes with the bands, bulbs and letters on it
w=v.sub(2.06,3.61,-.60,0,.60,1.03); r=np.hypot(w.Y,w.H-HC); m=np.broadcast_to((r>RB-.045)&(r<RB+.05)&(w.X>2.06)&(w.X<3.61)&(w.H>.725)&(w.H<.99)&(w.Y<-.02),w.V.shape)&(w.V>0)
m=m&~((np.cumsum((w.V>0)&~m,1)>0)); regroup(w,m,1)          # it goes away to the front: what has something else before it stays
for s in(-1,1):
    for k,x in enumerate((2.16,2.42,2.68,2.94,3.20,3.46)): ball(v,x,s*.262,1.032,.036,BALLS[(k+(s>0))%6])
def lamps():                                       # how many bulbs are really to be seen: groups of cells of light that touch
    q=np.isin(v.V,[i for i,p in enumerate(PAL) if p and p.get('glowColor')==BULB]); at=np.argwhere(q); left=set(map(tuple,at.tolist())); c=0
    while left:
        l=[left.pop()]; c+=1
        while l:
            i,j,k=l.pop()
            for d in((1,0,0),(-1,0,0),(0,1,0),(0,-1,0),(0,0,1),(0,0,-1)):
                t=(i+d[0],j+d[1],k+d[2])
                if t in left: left.remove(t); l.append(t)
    return c
# ================================================================ the big wheels with axle, rods and crossheads
RX0=2.06; AX=.40                                   # AX: height of the line on which the crosshead slides
def film(q):
    v=Vol(SL,RX0,RX0+1.28,-.56,.56,0,.72)
    for s in(-1,1):
        th=-2*np.pi*q/FRAMES+(0 if s<0 else -np.pi/2)-.95; y=s*.35; w=v.sub(WX-.35,WX+.35,y-.05,y+.05,0,.70); dx,dh=w.X-WX,w.H-R0; d=np.hypot(dx,dh); a=np.arctan2(dh,dx)-th; yy=np.abs(w.Y-y)
        sp=np.abs(((a/(2*np.pi)*SPOKES)%1)-.5)*2*np.pi/SPOKES*d; rim=(d<R0)&(d>R0-.055); turn=np.cos(a); m=(yy<.04)&rim|(yy<.022)&(d<R0)&((np.abs(sp-0)<.0145+.006*(1-d/R0)))|(yy<.045)&(d<.062)|(yy<.032)&(d<CRANK+.05)&(np.abs(d*np.sin(a))<.045)&(turn>0)
        weight=(yy<.03)&(d>.16)&(d<R0-.04)&(turn<-.86); low=w.H<.011; w.put((m|weight)&~low,RED); w.put(m&low,REDR); w.put((d<.045)&(yy<.05),BLACK); w.put((np.abs(d-(R0-.012))<.005)&((w.Y-y)*s>.028)&(yy<.04)&~low,C(320))
        cx,ch=WX+CRANK*np.cos(th),R0+CRANK*np.sin(th); X1=cx+np.sqrt(ROD**2-(AX-ch)**2); yr=s*.455; o=sorted((s*.36,s*.485)); across(v,cx,ch,*o,.024,STEEL)
        w=v.sub(WX-.2,RX0+1.28,yr-.03,yr+.03,.1,.7); l=ROD; u=((w.X-cx)*(X1-cx)+(w.H-ch)*(AX-ch))/l; p=(-(w.X-cx)*(AX-ch)+(w.H-ch)*(X1-cx))/l; k=np.abs(w.Y-yr)<.02; w.put(k&(u>-.02)&(u<l+.02)&(np.abs(p)<.030),BLACK); w.put(k&(np.abs(u)<.05)&(np.abs(p)<.045),GOLD); w.put(k&(np.hypot(u,p)<.018),STEEL); w.put(k&(np.hypot(u-l,p)<.036),STEEL)
        v.box(X1-.05,X1+.05,*sorted((s*.40,s*.51)),AX-.055,AX+.055,GOLD); v.box(X1-.02,X1+.02,*sorted((s*.50,s*.52)),AX-.02,AX+.02,STEEL)
        for x in np.arange(.10,l-.05,.09): bulb(v,cx+(X1-cx)*x/l,s*.475,ch+(AX-ch)*x/l,'%sy'%('+' if s>0 else '-'))
    across(v,WX,R0,-.36,.36,.032,STEEL); return v
for q in range(FRAMES):
    f=film(q); save('rad-%d'%q,f); a=[round((f.o[m]-v.o[m])*SL) for m in(0,1)]; e=np.s_[a[0]:a[0]+f.V.shape[0],a[1]:a[1]+f.V.shape[1],:f.V.shape[2]]; v.V[e][f.V>0]=0      # the rods get the room that they need in every position
save('lok',v); json.dump(dict(bulbs=n,lamps=lamps(),spokes=SPOKES,frames=FRAMES),open('masse.json','w')); print('bulbs on the engine',n,'to be seen',lamps())
names('lok-namen.json')
