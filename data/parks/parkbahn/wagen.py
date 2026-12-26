# wagen.raw: one passenger coach; it stands twice in the train. leute-a, leute-b: its passengers in winter clothes. fahrer: the driver. x from the rear end of the frame, h from the top of the rails
# Photo: red beams, black seat ends with gold lines, low railings between them, gold posts, a roof of red wood under white cloth with a net of small lamps, balls and parcels; a board with the name of the park
from teile import *
from figur import figure,R,HATS,rng
v=Vol(SC,-.17,6.02,-.65,.65,0,2.32); X,Y,H=v.X,v.Y,v.H; ay=np.abs(Y); n=0
bogie(v,.95,.72,.38); bogie(v,LC-.95,.72,.38)
v.box(0,LC,-.52,.52,.495,.53,BROWN); v.box(0,LC,-.26,-.16,.38,.50,BLACK); v.box(0,LC,.16,.26,.38,.50,BLACK)
for x in np.arange(0,LC,.58): v.box(x,x+.06,-.52,.52,.40,.50,BLACK)
for e in(0,LC-.05): v.box(e,e+.05,-.58,.58,.40,.54,RED)
for e in(-.17,LC-.02): v.box(e,e+.19 if e<0 else LC+.12,-.05,.05,.41,.47,BLACK)
for s in(-1,1):
    Q=lambda a,b:sorted((s*a,s*b)); q='%sy'%('+' if s>0 else '-'); v.box(0,LC,*Q(.50,.58),.40,.54,RED); v.box(0,LC,*Q(.50,.565),.395,.402,DARK)
    # the deep black sill with the golden board
    w=v.sub(1.2,LC-1.2,*Q(.40,.56),.10,.41); w.put((np.abs(w.X-LC/2)<1.28+(w.H-.14)*1.6)&(w.H>.14)&(np.abs(w.Y)>.44)&(np.abs(w.Y)<.52),BLACK)
    v.box(LC/2-.74,LC/2+.74,*Q(.47,.555),.165,.375,GOLD); frame(v,LC/2-.74,LC/2+.74,.165,.375,s*.555,s,.016,BROWN,0); side(v,words('EUROPA PARK',SERIF,2),LC/2,.27,s*.555,s,1,3,BLACK)
    for f in(-1,1): scroll(v,LC/2+f*.86,.30,s*.53,s,.075,-f,GOLD); v.box(LC/2+f*.86-.1,LC/2+f*.86+.1,*Q(.50,.53),.25,.27,GOLD)
# ---- eight rows of seats; the passengers look forwards
def panel(x0,s):                                   # the black end of a seat with its gold lines
    w=v.sub(x0,x0+.42,*sorted((s*.52,s*.58)),.53,1.20); a,h=w.X-x0,w.H; inside=(a<.40)&~((a>.26)&(h>1.02)&(np.hypot(a-.26,(h-1.02))>.135)); hole=(a>.07)&(a<.33)&(h>.92)&(h<1.07)&~((a>.24)&(np.hypot(a-.24,h-.98)>.09)); w.put(inside&~hole,BLACK)
    e=(np.abs(w.Y)>.555); line=(a>.02)&(a<.38)&~((a>.25)&(h>1.01)&(np.hypot(a-.25,h-1.01)>.12)); core=(a>.032)&(a<.368)&~((a>.25)&(h>1.01)&(np.hypot(a-.25,h-1.01)>.106)); w.put(inside&~hole&e&(line&~core|(line&(h>.548)&(h<.56)))&(h>.548),GOLD)
    y=s*.58; frame(v,x0+.055,x0+.345,.60,.86,y,s,.016,GOLD,.03)
    for k in range(3): v.box(x0+.12+.055*k,x0+.17+.055*k,*sorted((y,y-s*.02)),.70+.022*k,.722+.022*k,GOLD)
    v.box(x0+.30,x0+.40,*sorted((s*.56,s*.60)),.90,.97,BLACK); frame(v,x0+.305,x0+.395,.905,.965,s*.60,s,.013,GOLD)
for k in range(ROWS):
    x0=.05+k*PITCH; v.box(x0,x0+.055,-.55,.55,.53,1.19,BLACK); v.box(x0+.03,x0+.07,-.52,.52,.93,1.16,BROWN)
    for h in(.985,1.05,1.11): v.box(x0+.055,x0+.075,-.52,.52,h,h+.012,C(308))
    for y in(-.26,.26): 
        w=v.sub(x0-.01,x0+.03,y-.2,y+.2,.8,1.18); g=(np.abs(np.hypot((w.Y-y)/.17,(w.H-1.0)/.12)-1)<.09)|((np.abs(np.sin((w.Y-y)*26)*.05-(w.H-1.0))<.012)&(np.abs(w.Y-y)<.12)); w.put(g&(w.V>0),GOLD)
    v.box(x0+.05,x0+.44,-.52,.52,SEAT-.045,SEAT,BROWN); v.box(x0+.40,x0+.44,-.52,.52,SEAT-.09,SEAT-.01,BLACK); [v.box(x0+.10,x0+.36,y-.02,y+.02,.53,SEAT-.04,BLACK) for y in(-.42,-.21,0,.21,.42)]; v.box(x0+.10,x0+.13,-.44,.44,.53,SEAT-.04,BLACK)
    for s in(-1,1):
        Q=lambda a,b:sorted((s*a,s*b)); panel(x0,s); xb=min(x0+PITCH,LC-.07)
        v.box(x0+.39,xb,*Q(.545,.575),.56,.585,BLACK); v.box(x0+.39,xb,*Q(.54,.58),1.02,1.045,BLACK)
        for a in np.arange(x0+.455,xb-.03,.055): v.box(a-.006,a+.006,*Q(.55,.57),.53,1.03,GOLD if s else BLACK)
        v.box(xb-.06,xb,*Q(.54,.58),.53,1.04,BLACK)
        v.box(x0+.0,x0+.035,*Q(.54,.58),1.16,1.99,GOLD); v.box(x0-.01,x0+.045,*Q(.53,.59),1.16,1.20,GOLD); v.box(x0-.01,x0+.045,*Q(.53,.59),1.92,1.95,GOLD)
        if k==1:                                   # the post wrapped in white cloth
            w=v.sub(x0-.05,x0+.09,*Q(.49,.63),1.22,1.88); d=np.hypot(w.X-x0-.0175,w.Y-s*.56); w.put(d<.036+.014*np.abs(np.sin(w.H*24)),WHITE)
v.box(LC-.08,LC-.03,-.55,.55,.53,1.10,BLACK); 
for s in(-1,1): v.box(LC-.075,LC-.04,*sorted((s*.52,s*.56)),1.08,1.99,GOLD)
frame(v,LC/2,LC/2+.01,.6,.61,-.5,-1,.01,BLACK)
for y in np.arange(-.45,.46,.09): v.box(LC-.032,LC-.02,y-.006,y+.006,.56,1.06,GOLD)
# ---- the roof: red boards with a wavy hem, white cloth over it like snow, gathered at both ends
XA,XB=-.16,LC+.10; t=np.clip(1-ay**2/.64**2,0,1); lo=1.955+.10*np.sqrt(t); rim=(X>XA+.04)&(X<XB-.04)&(ay<.63); hem=1.90+.028*np.abs(np.sin(X*np.pi/.715+.2)); v.put(rim&(H>lo)&(H<lo+.035),RED2); v.put((X>XA+.04)&(X<XB-.04)&(ay>.60)&(ay<.63)&(H>hem)&(H<2.0),RED2); v.put(((X<XA+.075)&(X>XA+.04)|(X>XB-.075)&(X<XB-.04))&(ay<.63)&(H>1.915)&(H<lo+.02),RED2)
for x in np.arange(.06,LC,PITCH): v.box(x,x+.04,-.60,.60,1.945,1.975,RED2)
x=X[:,:,0]; y=Y[:,:,0]; fold=.030*noise(x*5,y*4,0,3)+.020*noise(x*13,y*9,0,4)+.012*np.abs(np.sin(x*9+3*noise(x*2,y*2,0,8))); under=(1.955+.10*np.sqrt(t[:,:,0])+.03); top=under+.032+fold; drop=.050*noise(x*6,0,0,9)+.02
low=np.where(np.abs(y)>.60,2.012-drop*.8,under); m=(x>XA+.03)&(x<XB-.03)&(np.abs(y)<.648); v.put(m[:,:,None]&(H>low[:,:,None])&(H<top[:,:,None]),WHITE,empty=True)
for e,sg in((XA+.06,-1),(XB-.06,1)):               # cloth that hangs over the ends
    w=v.sub(e-.12,e+.12,-.64,.64,1.84,2.2); d=np.abs(w.X-e-sg*(.035+.02*np.sin(w.Y*14)))<.030; w.put(d&(np.abs(w.Y)<.63)&(w.H>1.90+.05*noise(w.Y*7,0,0,5+sg))&(w.H<2.08+.05*np.sqrt(np.clip(1-w.Y**2/.4,0,1))),WHITE,empty=True)
hi=lambda i,j:int(np.where(v.V[i,j]>0)[0][-1])+1
def on(x_,y_): i,j=int((x_-v.o[0])*SC),int((y_-v.o[1])*SC); return i,j,hi(i,j)
WIRE=C(330)                                        # the net of wires with its lamps
for i in range(int(.10*SC),int((LC+.08)*SC)):
    for j in range(3,v.V.shape[1]-3):
        a,b=(i+j*1.0)%30,(i-j*1.0)%30
        if (a<1 or b<1): k=hi(i,j); v.V[i,j,k-2:k]=WIRE if v.V[i,j,k-1]==WHITE else v.V[i,j,k-1]
for i in range(int(.10*SC),int((LC+.08)*SC),15):
    for j in range(5,v.V.shape[1]-5):
        if (i+j)%30<1 and (i-j)%30<2 or (i+j)%30<1 and abs((i-j)%30-15)<1: k=hi(i,j); v.V[i:i+2,j:j+2,k-2:k+3]=LED; n+=1
for s in(-1,1): n+=row(v,[(.05,s*.628,1.952),(LC,s*.628,1.952)],.14,'%sy'%('+' if s>0 else '-'))
for q,x_ in enumerate(np.arange(.42,LC-.2,.56)):
    for s in(-1,1):
        i,j,k=on(x_,s*.52); z=(k)/v.HS+.018
        if (q+(s>0)*2)%5==2:                       # a parcel with a ribbon
            v.box(x_-.055,x_+.055,s*.52-.05,s*.52+.05,z-.05,z+.075,C(22) if q%2 else C(85)); v.box(x_-.012,x_+.012,s*.52-.051,s*.52+.051,z-.05,z+.079,RED); v.box(x_-.056,x_+.056,s*.52-.012,s*.52+.012,z-.05,z+.079,RED); v.box(x_-.035,x_+.035,s*.52-.02,s*.52+.02,z+.079,z+.095,RED)
        else: ball(v,x_,s*.52,z+.01,.042,[RED,C(10),C(151),C(14),C(2)][(q*2+(s>0))%5])
def carve(v,n):                                    # they sit on the seats and not in them: cells of the people that would be inside of the engine or the coach n, or have one of its cells in them, are taken away
    L=json.load(open(n+'.json')); E=np.fromfile(n+'.raw',np.uint8).reshape(L['dim'][::-1]); o=(L['o'][0]/U,L['o'][1]/U,(L['o'][2]-G)/(U*2.5)); q=U/L['scale']; ks=(q,q,q*2.5); kv=(v.S,v.S,v.HS); was=(v.V>0).sum()
    def look(a,oa,ka,ob,kb,dim): i=[np.floor(((a[:,m]+.5)/ka[m]+oa[m]-ob[m])*kb[m]).astype(int) for m in range(3)]; ok=np.all([(i[m]>=0)&(i[m]<dim[m]) for m in range(3)],0); return i,ok
    a=np.argwhere(v.V>0); i,ok=look(a,v.o,kv,o,ks,L['dim']); h=ok.copy(); h[ok]=E[i[2][ok],i[1][ok],i[0][ok]]>0; v.V[tuple(a[h].T)]=0
    a=np.argwhere(E>0)[:,::-1]; i,ok=look(a,o,ks,v.o,kv,v.V.shape); v.V[tuple(q[ok] for q in i)]=0; print('taken away',was-(v.V>0).sum(),'of',was)
save('wagen',v); json.dump(dict(bulbs=n),open('masse-wagen.json','w')); print('bulbs on a coach',n)
# ================================================================ the passengers: two to a row, many children
WINTER=[1,272,0,4,28,379,8,3,320,2,22,5]
def people(name,seed):
    v=Vol(42,0,LC,-.62,.62,SEAT-.52,1.98); r=np.random.default_rng(seed); kids=0
    for k in range(ROWS):
        for y in(-.262,.262):
            child=r.random()<.42; kids+=child; figure(v,.05+k*PITCH+.21,y,SEAT+.005,90,1.12 if child else 1.42,coat=int(r.choice(WINTER)),pant=int(r.choice([0,272,8,423])),hat=int(r.choice(HATS)) if r.random()<.62 else None,scarf=int(r.choice(HATS)) if r.random()<.5 else None,sit=1)
    v.o=(.03,)+tuple(v.o[1:]); carve(v,'wagen'); save(name,v); print(name,'children',kids,'of',2*ROWS)
people('leute-a',5); people('leute-b',12)
# ================================================================ the driver: a long red coat with a cape and white braid, a dark cap; he sits on the box behind the cab
S=68; v=Vol(S,.25,1.30,-.40,.40,.462,1.94); COAT=C(4); COATR=C(4,a=1); CAPE=C(320); BR=C(15); SKIN=C(78); NAVY=C(0); HAIR=C(308); SEAT_=1.092; b=v.box; PANTR=C(272,a=1)
b(.34,.62,-.19,.19,SEAT_,SEAT_+.02,COATR); b(.33,.66,-.20,.20,SEAT_+.02,SEAT_+.12,COAT)
for s in(-1,1):
    Q=lambda p,q:sorted((s*p,s*q)); b(.60,.84,*Q(.03,.17),SEAT_+.005,SEAT_+.13,COAT); b(.80,.90,*Q(.03,.16),.56,SEAT_+.11,C(272)); b(.79,1.03,*Q(.03,.16),.48,.58,NAVY); b(.79,1.03,*Q(.03,.16),.465,.485,C(0,a=1))
b(.60,.86,-.175,.175,SEAT_+.10,SEAT_+.135,COAT); b(.835,.86,-.175,.175,SEAT_-.05,SEAT_+.13,COAT); b(.835,.86,-.175,.175,SEAT_-.05,SEAT_-.03,BR)
b(.36,.60,-.20,.20,SEAT_+.10,SEAT_+.56,COAT)
w=v.sub(.25,.75,-.36,.36,SEAT_+.28,SEAT_+.62); d=np.hypot((w.X-.48)/.19,w.Y/.29); f=np.clip((SEAT_+.60-w.H)/.30,0,1); w.put(d<.62+.42*f**.6,COAT); w.put((d<.62+.42*f**.6)&(w.H<SEAT_+.312)&(d>.86),BR)
for s in(-1,1):                                    # arms: the left hand on the desk in the cab, the right one on the box
    if s>0: v.tube([(.50,s*.25,SEAT_+.50),(.78,s*.27,SEAT_+.34),(1.12,s*.24,SEAT_+.38)],.055,COAT); v.tube([(1.02,s*.25,SEAT_+.368),(1.06,s*.245,SEAT_+.374)],.062,BR); ball(v,1.16,s*.24,SEAT_+.385,.05,NAVY)
    else: v.tube([(.50,s*.25,SEAT_+.50),(.76,s*.27,SEAT_+.36),(1.10,s*.26,SEAT_+.33)],.055,COAT); v.tube([(1.0,s*.262,SEAT_+.34),(1.04,s*.262,SEAT_+.336)],.062,BR); ball(v,1.14,s*.26,SEAT_+.325,.05,NAVY)
b(.44,.54,-.05,.05,SEAT_+.58,SEAT_+.66,SKIN); b(.39,.60,-.095,.095,SEAT_+.62,SEAT_+.80,SKIN); b(.41,.58,-.105,.105,SEAT_+.63,SEAT_+.80,SKIN); b(.37,.45,-.108,.108,SEAT_+.63,SEAT_+.80,HAIR); b(.60,.625,-.02,.02,SEAT_+.68,SEAT_+.72,SKIN)
b(.42,.60,-.13,.13,SEAT_+.60,SEAT_+.625,BR)
for s in(-1,1): b(.595,.608,*sorted((s*.03,s*.06)),SEAT_+.72,SEAT_+.745,NAVY)
b(.595,.608,-.03,.03,SEAT_+.655,SEAT_+.668,C(320)); b(.36,.62,-.115,.115,SEAT_+.765,SEAT_+.835,NAVY); b(.39,.59,-.09,.09,SEAT_+.835,SEAT_+.86,NAVY); b(.355,.625,-.12,.12,SEAT_+.765,SEAT_+.785,C(8))
v.o=(v.o[0],v.o[1],v.o[2]+.03); carve(v,'lok'); save('fahrer',v); names('wagen-namen.json')
