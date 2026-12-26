# People, 1.7 m tall, standing and sitting; made of boxes in metres in a Vol of plan.py. A figure rests on what lies under it, outside of its volume (a=1), unless own=1
from plan import *
COAT=[4,1,272,0,2,14,25,15,3,320,28,379,22]; PANT=[0,272,8,423,1,379]; SKIN=[78,78,371,422]; HAIR=[308,70,19,0]; HATS=[4,1,15,14,3,5,0]; BLACK=C(0)
rng=np.random.default_rng(1975); R=lambda a:a[int(rng.integers(len(a)))]
def figure(v,x,y,h=0.,turn=0,size=1.7,coat=None,pant=None,hair=None,hat=None,skin=None,scarf=None,step=.12,arms=0,sit=0,extra=None,own=0,g=0):   # turn: quarters to look away from the front (90: to the right); sit: the seat is at height h
    k=size/1.7; c,s=[(1,0),(0,1),(-1,0),(0,-1)][turn//90%4]; q_=lambda z:C(z,g=g); r=(lambda z:q_(z)) if own else (lambda z:C(z,a=1,g=g)); coat,pant,skin,hair=[a if a is not None else R(b) for a,b in((coat,COAT),(pant,PANT),(skin,SKIN),(hair,HAIR))]; rest=r(0) if not sit else r(pant); coat,pant,skin,hair=map(q_,(coat,pant,skin,hair)); scarf=None if scarf is None else q_(scarf); hat=None if hat is None else q_(hat); dz=-.86*1 if sit else 0
    def b(x0,x1,y0,y1,h0,h1,col): X=sorted((x0*c-y0*s,x1*c-y1*s)); Y=sorted((x0*s+y0*c,x1*s+y1*c)); v.box(x+X[0]*k,x+X[1]*k,y+Y[0]*k,y+Y[1]*k,h+(h0+dz)*k,h+(h1+dz)*k,col)
    if sit:
        b(-.18,.18,-.10,.12,.86,.89,rest)
        for q in(-1,1): b(*sorted((q*.02,q*.18)),-.46,.12,.88,1.03,pant); b(*sorted((q*.02,q*.18)),-.46,-.31,.50,1.03,pant); b(*sorted((q*.02,q*.18)),-.54,-.31,.44,.52,BLACK)
    else:
        for q,d in((-1,step),(1,-step)): b(*sorted((q*.02,q*.19)),d-.17,d+.09,0,.035,rest); b(*sorted((q*.02,q*.19)),d-.17,d+.09,.035,.09,BLACK); b(*sorted((q*.02,q*.18)),d-.08,d+.08,.09,.48,pant); b(*sorted((q*.02,q*.18)),d*.5-.08,d*.5+.09,.46,.88,pant)
        b(-.18,.18,-.09,.10,.80,.90,pant)
    b(-.21,.21,-.12,.12,.95 if sit else .88,1.40,coat); b(-.16,.16,-.10,.10,1.40,1.44,coat); b(-.02,.02,-.13,-.11,.9,1.36,BLACK) if hsh(int(x*50),int(y*50))<.5 else None
    for q in(-1,1):
        if arms and (q>0 or arms>1) or sit: b(*sorted((q*.17,q*.29)),-.08,.06,1.12,1.40,coat); b(*sorted((q*.17,q*.29)),-.36,.0,1.08,1.20,coat); b(*sorted((q*.17,q*.29)),-.43,-.36,1.08,1.17,skin)
        else: b(*sorted((q*.17,q*.30)),-.07,.07,.92,1.39,coat); b(*sorted((q*.19,q*.29)),-.06,.06,.82,.92,skin)
    b(-.07,.07,-.07,.07,1.40,1.50,skin); b(-.12,.12,-.10,.10,1.48,1.70,skin); b(-.10,.10,-.12,.12,1.48,1.70,skin); b(-.12,.12,.02,.12,1.44,1.70,hair); b(-.12,.12,-.10,.12,1.68,1.75,hair)
    for q in(-1,1): b(*sorted((q*.12,q*.125)),-.04,.10,1.52,1.70,hair); b(*sorted((q*.03,q*.07)),-.125,-.11,1.60,1.635,BLACK)
    b(-.04,.04,-.125,-.11,1.525,1.545,q_(320))
    if hat is not None: b(-.13,.13,-.13,.13,1.655,1.77,hat); b(-.09,.09,-.09,.09,1.77,1.81,hat); b(-.04,.04,-.04,.04,1.81,1.87,q_(15))
    if scarf is not None: b(-.14,.14,-.14,.13,1.40,1.48,scarf); b(.03,.11,-.15,-.11,1.12,1.44,scarf)
    if extra=='rucksack': b(-.14,.14,.12,.28,.98,1.38,q_(R([1,4,0,14])))
    if extra=='koffer': b(.33,.60,-.14,.16,.05,.60,q_(R([4,1,3]))); b(.33,.60,-.14,.16,0.,.05,r(0)); b(.42,.50,-.02,.04,.60,.86,BLACK); b(.26,.46,-.04,.04,.82,.86,BLACK)
