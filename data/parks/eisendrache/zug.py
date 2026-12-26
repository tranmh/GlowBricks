# zug: five little mine cars in a row, 24 cells a metre, on the straight upper track behind the dragon. Each car stands level, a little higher than the one behind it; the wheels rest on the rails (a=1). The people sit in them.
from figur import *
from track import *
S2=24; CAR=1.45; NC=5; v=Vol(S2,0,CAR*NC,-.625,.625,-.2,2.1); BLACK=C(0); WOOD=C(308); WOOD2=C(70); GOLD=C(424); IRON=C(8); WHEEL=C(8,a=1); LAMP=C(18,1,'#ffd890'); RED=C(4); rg=np.random.default_rng(3)
for n in range(NC):
    a=n*CAR; h=round((AS*CAR*n)*60)/60; b=lambda x0,x1,y0,y1,h0,h1,c,**k:v.box(a+x0,a+x1,y0,y1,h+h0,h+h1,c,**k); front=n==NC-1
    for q in(.30,1.05):
        for s in(-1,1): X=v.X-a-q; Z=v.H-h-.13; m=(X**2+Z**2<.13**2)&(np.abs(v.Y-s*.50)<.065); v.put(m,IRON); v.put(m&(v.H<h+.018),WHEEL)
        b(q-.05,q+.05,-.5,.5,.09,.20,IRON)
    b(.06,1.33,-.42,.42,.18,.27,BLACK); b(.04,1.35,-.56,.56,.25,.34,WOOD2)
    if n<NC-1: b(1.3,CAR+.12,-.06,.06,.18,.26,IRON)
    for s in(-1,1): y=sorted((s*.50,s*.58)); b(.04,1.35,*y,.34,.74,WOOD); b(.04,1.35,*y,.70,.76,GOLD); b(.04,1.35,*y,.34,.39,GOLD); [b(q,q+.05,*sorted((s*.50,s*.60)),.30,.76,GOLD) for q in(.04,.66,1.30)]
    b(.04,.12,-.56,.56,.34,1.08,WOOD2); b(.02,.14,-.58,.58,1.04,1.10,GOLD); b(1.27,1.35,-.56,.56,.34,.80,WOOD2); b(.12,.62,-.5,.5,.34,.56,BLACK)
    if front: b(1.31,1.41,-.40,.40,.36,.70,RED); b(1.27,1.39,-.12,.12,.78,1.02,GOLD); b(1.37,1.43,-.08,.08,.82,.98,LAMP)
    for y in(-.25,.25): child=rg.random()<.4; figure(v,a+.42,y,h+.56,90,1.2 if child else 1.6,sit=1,own=1,arms=2,hat=R(HATS) if rg.random()<.6 else None,scarf=R(HATS) if rg.random()<.4 else None)
v.o=(0,AY_-.625,AH0-.2); save('zug',v); names('zuege.json')
