# lok, wagen-1, wagen-2: the narrow-gauge train of the park (gauge 0.61 m), after another photo of it: black engine with red wheels, gold bands and many little lamps, coaches with gold posts and white cloth on the red roofs. x to the front; the wheels rest on the rails (a=1)
from figur import *
RED=C(4); RED2=C(320); GOLD=C(424); GOLD2=C(14); WHEEL=C(0,a=1); WHEELR=C(4,a=1); STEEL=C(71); DARK=C(8); LED=C(18,1,'#ffdf9a'); LAMP=C(15,1,'#fff6da'); CLOTH=C(15); WOOD=C(70); GREEN=C(288); GLASS=C(379); LET=C(424)
def wheel(v,x,y,r,spokes=False,side=1):
    X,Y,H=v.X,v.Y,v.H; d=np.hypot(X-x,H-r); m=(np.abs(Y-y)<.045)&(d<r); low=H<.018
    if spokes: t=np.arctan2(H-r,X-x); k=(d>r-.09)|(d<.09)|(np.abs(((t/(2*np.pi)*12)%1)-.5)*d*2*np.pi/12>d*np.pi/12-.032); m=m&k
    v.put(m&~low,RED if spokes else BLACK); v.put(m&low,WHEELR if spokes else WHEEL); v.put((np.abs(Y-y)<.045)&(d<.05),GOLD if spokes else STEEL)
def dots(v,m,step=4): V=v.V; n=V.shape; i,j,k=np.ogrid[:n[0],:n[1],:n[2]]; v.put(np.broadcast_to(m,n)&((i+j+k//3)%step==0)&(V>0),LED)
def truck(v,x):
    for q in(-.24,.24):
        for s in(-1,1): wheel(v,x+q,s*.29,.17)
        v.box(x+q-.05,x+q+.05,-.27,.27,.12,.22,DARK)
    v.box(x-.42,x+.42,-.40,-.34,.12,.30,BLACK); v.box(x-.42,x+.42,.34,.40,.12,.30,BLACK); v.box(x-.12,x+.12,-.40,.40,.20,.37,BLACK); v.box(x-.42,x+.42,-.40,.40,.30,.37,BLACK)
# ================================================================ the engine
v=Vol(U,0,5.0,-16/24,16/24,0,2.4); X,Y,H=v.X,v.Y,v.H; ay=np.abs(Y)
truck(v,.72); truck(v,3.55)
v.put((X>.1)&(X<4.1)&(ay<.34)&(H>.36)&(H<.50),RED); v.put((((X>.1)&(X<1.85))|((X>2.95)&(X<4.1)))&(ay<.56)&(H>.36)&(H<.50),RED)
for s in(-1,1): wheel(v,2.4,s*.41,.44,True); v.put((X>2.36)&(X<3.55)&(np.abs(Y-s*.485)<.025)&(np.abs(H-.42)<.045),STEEL); v.box(3.35,3.75,s*.5-.08,s*.5+.08,.34,.56,BLACK); v.box(3.4,3.44,s*.5-.085,s*.5+.085,.33,.57,GOLD)
v.box(2.36,2.44,-.41,.41,.38,.46,STEEL)
m=(X>.1)&(X<.85)&(ay<.56)&(H>.50)&(H<1.0); v.put(m,BLACK); e=m&((H>.95)|(H<.55)|(X<.15)|(X>.80))&(ay>.52); v.put(e,GOLD); v.box(.62,.85,-.40,.40,.95,1.0,C(320))
m=(X>1.40)&(X<1.88)&(ay<.56)&(H>.50)&(H<2.05); v.put(m,BLACK); v.put(m&(X>1.46)&(X<1.82)&(ay>.5)&(H>1.55)&(H<1.93),0); v.put(m&(X>1.46)&(ay<.46)&(H>1.5)&(H<1.93),0); v.put(m&(ay>.54)&((X<1.44)|(X>1.84)|(H<.55)|(np.abs(H-1.5)<.03)),GOLD)
for s in(-1,1): v.box(.14,.20,s*.5-.03,s*.5+.03,1.0,2.05,GOLD)
r=np.hypot(Y,(H-1.0)); m=(X>1.8)&(X<3.82)&(r<.34); v.put(m,BLACK)
for a in(2.0,2.5,3.0,3.45,3.79): v.put((np.abs(X-a)<.03)&(r<.365),GOLD)
v.put((X>1.88)&(X<3.9)&(ay<.30)&(H>.46)&(H<.72),BLACK); v.put((X>3.82)&(X<3.87)&(r<.30),DARK); v.put((X>3.86)&(X<3.91)&(r<.08),GOLD2)
def turned(x,P,c):                                 # a body turned about an upright axis: heights and radii
    d=np.hypot(X-x,Y); hh=np.array([p[0] for p in P]); rr=np.interp(H.ravel(),hh,[p[1] for p in P])[None,None,:]; v.put((d<rr)&(H>hh[0])&(H<hh[-1]),c)
turned(2.2,[(1.25,.17),(1.42,.17),(1.44,.20),(1.50,.20),(1.52,.14),(1.68,.15),(1.76,.06),(1.88,.05)],GOLD); turned(2.72,[(1.25,.13),(1.42,.13),(1.44,.16),(1.49,.16),(1.58,.05),(1.64,.05)],GOLD); turned(3.05,[(1.28,.05),(1.40,.05),(1.41,.13),(1.47,.12),(1.58,.06),(1.63,.05)],GOLD2)
turned(3.5,[(1.25,.15),(1.33,.15),(1.36,.10),(1.62,.10),(1.66,.13),(1.98,.31),(2.02,.31),(2.10,.20),(2.11,.20)],BLACK); turned(3.5,[(1.40,.125),(1.46,.125)],GOLD); turned(3.5,[(1.955,.33),(2.0,.33)],GOLD)
v.box(3.78,3.95,-.05,.05,1.28,1.40,BLACK); v.box(3.72,4.02,-.17,.17,1.38,1.74,BLACK); m=(X>3.98)&(X<4.03)&(ay<.17)&(H>1.38)&(H<1.74); v.put(m,GOLD); v.put(m&(np.hypot(Y,(H-1.56))<.125),LAMP); v.box(3.74,4.0,-.12,.12,1.74,1.80,GOLD)
v.box(3.75,3.85,-.1,.1,1.2,1.4,BLACK)
v.box(3.85,4.35,-.5,.5,.44,.50,GOLD); v.box(3.95,4.3,-.5,.5,.32,.44,BLACK)
for k in range(int(.06*60),int(.5*60)): h=(k+.5)/60; l=4.32+.55*(1-(h/.5))**1.1; w=.55*(1-(np.clip(X[:,:,0]-4.3,0,9)/.62)**1.5*.75); m=(X[:,:,0]>4.22)&(X[:,:,0]<l+.05)&(ay[:,:,0]<w); v.V[:,:,k][np.broadcast_to(m,v.V.shape[:2])]=RED
for s in(-1,1): v.box(4.25,4.29,s*.46-.02,s*.46+.02,.5,1.0,GOLD); v.box(4.02,4.29,s*.46-.01,s*.46+.01,.74,.98,RED2)
v.put((X>.05)&(X<2.05)&(ay<.63)&(H>2.05)&(H<2.12),RED2); v.put((X>.05)&(X<2.05)&(ay<.50)&(H>2.12)&(H<2.17),RED2)
m=(X>.05)&(X<2.05)&(ay<.63)&(H>2.07)&(H<2.12)&((ay>.59)|(X<.09)|(X>2.01)); dots(v,m,5); dots(v,(X>4.2)&(ay<.6)&(H<.46)&(H>.1)&((np.floor(H*60)%8)<2),6)
dots(v,(ay>.54)&(X>1.4)&(X<1.88)&((X<1.44)|(X>1.84)|(np.abs(H-1.5)<.03)|(H<.55)&(H>.5)),5); dots(v,(ay>.52)&(X<.86)&(H>.95)&(H<1.),5); dots(v,(r>.33)&(np.abs(H-1.12)<.02)&(X>1.9)&(X<3.8),5)
figure(v,.72,0,1.0,90,1.72,coat=4,pant=0,hair=308,hat=0,sit=1,own=1,arms=2)
v.o=(0,TRACK-16/24,RAIL); save('lok',v)
# ================================================================ the coaches: seven benches for two
def coach(name,seed,letters):
    global rng
    v=Vol(U,0,126/24,-17/24,17/24,0,2.45); X,Y,H=v.X,v.Y,v.H; ay=np.abs(Y); L=126/24; truck(v,.8); truck(v,L-.8)
    v.put((ay<.62)&(H>.36)&(H<.49),RED); v.put((ay<.58)&(H>.49)&(H<.525),WOOD); v.put((X>1.4)&(X<L-1.4)&(ay<.5)&(H>.16)&(H<.37),BLACK)
    for s in(-1,1): 
        v.box(1.05,L-1.05,*sorted((s*.5,s*.60)),.10,.37,BLACK); v.box(1.09,L-1.09,*sorted((s*.60,s*.66)),.10,.385,GOLD); b=words(letters); n=b.shape[0]; i0=63-n//2; j=17+(-16 if s<0 else 15); z=int(.10*60)+2
        for i in range(n):
            for q in range(7):
                if b[i,q]: v.V[i0+i if s<0 else i0+n-1-i,j,z+2*q:z+2*q+2]=BLACK
    r_=np.random.default_rng(seed); p=.735
    for k in range(7):
        x0=.06+k*p; v.box(x0,x0+.08,-.56,.56,.52,1.22,BLACK); v.box(x0+.02,x0+.10,-.54,.54,.84,1.18,WOOD); v.box(x0+.06,x0+.42,-.54,.54,.82,.87,WOOD); v.box(x0+.10,x0+.36,-.50,.50,.52,.82,BLACK)
        for s in(-1,1):
            v.box(x0,x0+.46,*sorted((s*.58,s*.62)),.49,.94,BLACK); y_=s*.62; m=(X>x0+.06)&(X<x0+.40)&(np.abs(Y-s*.60)<.021)&(H>.60)&(H<.86); v.put(m&((H<.632)|(H>.828)|(X<x0+.10)|(X>x0+.36)),GOLD)
            for q in(.52,.60,.68): v.box(x0+q,x0+q+.02,*sorted((s*.58,s*.62)),.49,1.02,BLACK)
            v.box(x0+.44,x0+p,*sorted((s*.58,s*.62)),1.02,1.06,GOLD); v.box(x0+.40,x0+.46,*sorted((s*.58,s*.62)),.94,1.06,BLACK)
            if k%2==0 or k==6: v.box(x0,x0+.06,*sorted((s*.565,s*.62)),.5,2.02,GOLD)
        for y in(-.29,.29):
            child=r_.random()<.35; figure(v,x0+.30,y,.87,90,1.25 if child else 1.62,hat=R(HATS) if r_.random()<.6 else None,scarf=R(HATS) if r_.random()<.5 else None,sit=1,own=1)
    v.box(L-.10,L-.04,-.56,.56,.49,1.05,BLACK)
    for s in(-1,1): v.box(L-.10,L-.04,*sorted((s*.565,s*.62)),.5,2.02,GOLD)
    t=(H-2.02)/.30; m=(H>2.02)&(H<2.36); a=ay/.70; v.put(m&(H<2.09)&(ay<.70),RED); top=2.10+.22*np.sqrt(np.clip(1-a**2,0,1))+.03*(noise(X*3,Y*3,0,seed)); v.put(m&(H>=2.09)&(H<top)&(ay<.70),CLOTH); v.put(m&(H>=2.09)&(H<top)&(ay>.66),CLOTH)
    V=v.V; n=V.shape
    for q in range(3,n[0]-3,7):                    # lamps in a net, coloured balls and bows on the cloth
        for w in range(1,n[1]-1,5):
            j=min(n[1]-2,w+(q//7%2)*2); z=np.where(V[q,j,int(2.05*60):]>0)[0]; 
            if len(z): z=z[-1]+int(2.05*60)+1; V[q,j,z:z+2]=LED
    for q,x in enumerate(np.arange(.5,L-.3,.62)):
        for s in(-1,1): i,j=int(x*24),17+s*12; z=np.where(V[i,j,120:]>0)[0][-1]+121; V[i-1:i+2,j-1:j+2,z-3:z+4]=[C(4),C(2),C(22),C(4)][(q+(s>0))%4]
    v.o=(0,TRACK-17/24,RAIL); save(name,v)
coach('wagen-1',3,'PANORAMABAHN'); coach('wagen-2',8,'PANORAMABAHN'); names('zug.json')
