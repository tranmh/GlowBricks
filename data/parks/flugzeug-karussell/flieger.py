# The planes with their legs, and the people in them: flieger-<colour>.raw (34 cells a metre) and klein-<colour>.raw (17), gast-<n> and kgast-<n>: a rider on the right or on the left seat.
# A plane looks to the front (small y). x=y=0 is the axis of the bearing on which it hangs. Part g=1 is the nose, which the story lifts off.
from plan import *
WHITE=C(15); BLACK=C(0); DARK=C(8); STEEL=C(71); STEEL2=C(72); SILVER=C(151); GOLD=C(14); HUB=C(4); BLUE=C(9); FLOOR=C(72)
N=lambda c:C(c,g=1)
SCHEME={'gold':(C((84,424)),N((84,424)),C(320),N(320),C(484),N(484)),'rot':(C(320),N(320),C(12),N(12),C(4),N(4)),'gruen':(C(2),N(2),C(378),N(378),C(288),N(288)),'blau':(C(1),N(1),C(3),N(3),C(272),N(272))}
WH1=N(15); BK1=N(0); GD1=N(14); DK1=N(8); ST1=N(71)
def flieger(S,name):
    body,body1,acc,acc1,line,line1=SCHEME[name]; v=Vol(S,-HA/U,HA/U,YN,YT,.07,TOPP+.0); X,Y,H=v.X,v.Y,v.H; ax=np.abs(X); fine=S>20; c1=1/S
    ip=lambda y,p:np.interp(y,[q[0] for q in p],[q[1] for q in p])
    A=ip(Y,[(-1.40,.44),(-1.33,.52),(-1.2,.57),(-.8,.60),(0,.60),(.3,.55),(.6,.40),(.9,.18),(1.0,.12)]); LO=ip(Y,[(-1.40,.36),(-1.33,.30),(-1.15,.25),(-.7,.24),(.1,.27),(.5,.45),(.9,.70),(1.0,.76)]); HI=ip(Y,[(-1.40,1.16),(-1.33,1.23),(-1.15,1.29),(-.5,1.35),(.3,1.35),(.6,1.24),(.9,1.04),(1.0,.98)])
    inside=(Y>-1.40)&(Y<.97)&((ax/A)**3.4+(np.abs(H-(LO+HI)/2)/((HI-LO)/2))**3.4<1)
    t=3 if fine else 2; shell=inside&~erode(inside,t,6 if fine else 4)
    front=Y<-.46; open_=(Y>-.46)&(Y<.30)&(H>.88)|(Y>-.46)&(Y<-.02)&(H>.46)                                                     # the cockpit, and the way in at both sides
    band=lambda a,b:(H>a)&(H<b); col=np.where(band(.54,.71)|band(.88,1.06),WHITE,np.where(band(.71,.735)|band(.855,.88),line,np.where(band(.735,.855),acc,body))); col=np.where(front,np.where(band(.54,.71)|band(.88,1.06),WH1,np.where(band(.71,.735)|band(.855,.88),line1,np.where(band(.735,.855),acc1,body1))),col)
    low=H<.44                                                                                                                     # the bottom of the plane belongs to the body, only what is above it is lifted off
    col=np.where(front&low,body,col); v.put(shell&~open_,col)
    v.put(inside&(Y>-1.2)&(Y<.5)&band(.44,.485),FLOOR)                                                                            # floor
    for x in(-.3,.3): v.box(x-.05,x+.05,-1.15,.45,.24,.44,STEEL2,True)                                                             # two beams under it
    v.put(inside&(np.abs(Y-.36)<.05)&(H>.44)&(H<1.3),STEEL2,True)                                                                 # the wall behind the seats, and the post under the leg
    v.put(inside&(ax<.16)&(np.abs(Y-.46)<.13)&(H>.40)&(H<1.36),STEEL,True)
    # seats: a bench of two shells with head rests
    for sx in(-.285,.285):
        u=np.abs(X-sx); v.put((u<.27)&(Y>-.10)&(Y<.32)&band(.485,.64),BLACK); v.put((u<.27)&(u>.19)&(Y>-.06)&(Y<.32)&band(.62,.74),BLACK)
        back=.20+.10*(H-.64); w=np.interp(H.ravel(),[.6,1.18,1.3,1.42,1.60,1.68],[.27,.27,.17,.155,.145,.08])[None,None,:]
        v.put((u<w)&(Y>back)&(Y<back+.13)&band(.6,1.68),BLACK); v.put((u<.27)&(u>.20)&(Y>back-.09)&(Y<back+.02)&band(.62,1.12),BLACK)
        if fine: v.put((u<.15)&(np.floor((H-.6)*S*2.5)%9<1)&(Y>back)&(Y<back+c1*1.2)&band(.7,1.22),DARK)
    v.put((ax<.53)&(Y>.28)&(Y<.42)&band(.5,1.12),BLACK,True)
    # lap bar: a padded arch over the nose and a second pad below; it stands on the nose
    r=.042 if fine else .05; m=STEEL if fine else DARK
    for q in(-1,1): v.tube([(q*.50,-.56,1.20),(q*.50,-.52,1.44)],.03 if fine else .04,ST1); v.tube([(q*.50,-.52,1.44),(q*.42,-.46,1.51)],r,BK1)
    v.tube([(-.42,-.46,1.51),(.42,-.46,1.51)],r,BK1); v.tube([(-.50,-.50,1.385),(.50,-.50,1.385)],r,BK1)
    # nose: the big white ring, the disc in it, the propeller with golden stars
    rho=np.hypot(X,(H-.77)); v.put((rho<.33)&(Y>-1.42)&(Y<-1.30)&(H>=.44),body1); v.put((rho<.33)&(Y>-1.42)&(Y<-1.30)&(H<.44),body1)
    v.put(((rho-.375)/.095)**2+((Y+1.40)/.10)**2<1,WH1)
    v.put((rho<.055)&(Y>-1.50)&(Y<-1.40),BK1); v.put(rho**2+(Y+1.47)**2<.075**2,BK1); a=np.radians(-38); uu=X*np.cos(a)+(H-.77)*np.sin(a); vv=-X*np.sin(a)+(H-.77)*np.cos(a); blade=(np.abs(uu)>.03)&(np.abs(uu)<.44)&(np.abs(vv)<.075*np.interp(np.abs(uu),[0,.12,.36,.44],[.7,1,1,.35])); ny=2 if fine else 1; y=Y.ravel()[0]
    v.put(blade&(Y<y+(ny+.5)*c1),BK1)
    for s in(.16,.255,.35):
        for q in(-1,1):
            if not fine and s==.255: continue
            d=np.abs(uu-q*s)+np.abs(vv); v.put(((np.abs(uu-q*s)<.016)|(np.abs(vv)<.012))&(d<.040-.02*(s-.16)) if fine else (np.abs(uu-q*s)<.03)&(np.abs(vv)<.02),0); v.put((((np.abs(X-q*s*np.cos(a))<.036)&(np.abs(H-.77-q*s*np.sin(a))<.009))|((np.abs(X-q*s*np.cos(a))<.016)&(np.abs(H-.77-q*s*np.sin(a))<.034)) if fine else (np.abs(X-q*s*np.cos(a))<.04)&(np.abs(H-.77-q*s*np.sin(a))<.018))&(Y<y+(ny+.5)*c1),GD1)
    # wings: two on each side
    for h,a0,a1,b0,b1,th in((.985,-.0,.50,.10,.40,.075),(.60,-.02,.52,.12,.42,.07)):
        k=np.clip((ax-.45)/.65,0,1); f,b=a0+(b0-a0)*k,a1+(b1-a1)*k; e=np.minimum(np.minimum(Y-f,b-Y),(1.10-ax)); m=(ax>.42)&(ax<1.10)&(e>0)&(np.abs(H-h)<th*np.sqrt(np.clip(e/.09,.12,1))*(1-.25*k)); m=m&~(inside&~shell); v.put(m,np.where((ax>.80)&(ax<.93),acc,np.where(((ax>.78)&(ax<=.80))|((ax>=.93)&(ax<.95)),line,WHITE)) if h>.8 else WHITE)
    # tail: the upright fin and a small level one
    k=(Y-.70)/.28; fin=(ax<(.05 if fine else .06))&(Y>.66)&(Y<.985)&(H>.80)&(H<1.20+.32*np.clip(k,0,1)); v.put(fin,np.where(np.floor((H-.35*Y)*9)%2<1,acc,WHITE)); v.put((ax<.36)&(Y>.76)&(Y<.985)&(np.abs(H-.90)<.035),WHITE)
    # wheels at the back, steps at the sides
    for q in(-1,1):
        w=(X-q*.50); d=np.hypot(Y-.20,H-.25); v.put((np.abs(w)<.065)&(d<.175),BLACK); v.put((q*w>.0)&(np.abs(w)<.08)&(d<.095),HUB); v.put((q*w>.0)&(np.abs(w)<.08)&(d<.04),STEEL); v.put((np.abs(q*X-.40)<.05)&(np.abs(Y-.20)<.08)&band(.20,.34),STEEL2)
        v.box(*sorted((q*.42,q*.70)),-.42,-.06,.40,.44,SILVER)
        if fine: v.put((q*X>.5)&(q*X<.70)&(Y>-.42)&(Y<-.06)&band(.426,.44)&((np.floor(X*S)+np.floor(Y*S))%2<1),STEEL)
    # the leg: a white box with a coloured edge, bent, from behind the seats up to the bearing
    P=[(1.02,.52,.115),(1.35,.56,.11),(1.75,.50,.105),(2.15,.33,.10),(2.45,.12,.10),(2.62,.0,.11)]; cy=np.interp(H.ravel(),[p[0] for p in P],[p[1] for p in P])[None,None,:]; dy=np.interp(H.ravel(),[p[0] for p in P],[p[2] for p in P])[None,None,:]; wx=np.interp(H.ravel(),[1.0,2.6],[.135,.17])[None,None,:]
    leg=(ax<wx)&(np.abs(Y-cy)<dy)&band(1.0,2.62); v.put(leg,np.where((Y-cy<-dy*.25)&(ax>wx-.055),body if name!='gold' else line,WHITE))
    # the bearing under the end of the cross: a lying bolt with dark ends in a round housing
    v.put((np.hypot(Y,H-2.54)<.125)&(ax<.33),BLUE); v.put((np.hypot(Y,H-2.54)<.10)&(ax>.33)&(ax<.40),DARK); v.put((np.hypot(Y,H-2.54)<.045)&(ax>.36)&(ax<.40),STEEL)
    q=np.hypot(X,Y); v.put((ax>.20)&(ax<.31)&(np.abs(Y)<.16)&band(2.50,2.70),BLUE); v.put((q<.33)&band(2.64,TOPP),BLUE); v.put((q<.38)&band(2.70,2.735),BLUE)
    if fine: v.put((q>.305)&(q<.34)&(np.floor(np.arctan2(Y,X)*12/np.pi)%2<1)&band(2.655,2.69),SILVER)
    return v
# ---- riders. seat: +1 the right one (x>0). They are cut free from everything of the plane, and rest on it
JACK=dict(red=(4,320),blue=(1,),black=(0,8),turq=(3,),coral=(12,),sand=(19,),green=(2,),purple=(22,),white=(15,),yellow=(191,))
GUEST=[dict(j='red',hat=5,hair=70,sk=78,tr=1,gl=1,scarf=15),dict(j='turq',hat=None,hair=308,sk=78,tr=272),dict(j='coral',hat=None,hair=70,sk=78,tr=0),dict(j='blue',hat=14,hair=70,sk=371,tr=272),dict(j='black',hat=None,hair=19,sk=78,tr=1),dict(j='green',hat=4,hair=308,sk=422,tr=8),dict(j='yellow',hat=1,hair=70,sk=78,tr=0),dict(j='purple',hat=15,hair=0,sk=371,tr=272)]
def rider(S,g,plane,seat,child=False):
    v=Vol(S,-HA/U,HA/U,YN,YT,.07,TOPP); X,Y,H=v.X-seat*.285,v.Y,v.H; fine=S>20; k=.86 if child else 1; f=lambda h:.64+(h-.64)*k; band=lambda a,b:(H>f(a))&(H<f(b)); u=np.abs(X); J=[C(c) for c in JACK[g['j']]]; T=C(g['tr'],a=1); T2=C(g['tr']); SK=C(g['sk']); HR=C(g['hair']); SH=C(70)
    for q in(-1,1):
        w=np.abs(X-q*.095); v.put((w<.078)&(Y>-.36)&(Y<.20)&band(.64,.80),T2); v.put((w<.07)&(Y>-.38)&(Y<-.24)&(H>.53)&(H<f(.66)),T2); v.put((w<.07)&(Y>-.46)&(Y<-.24)&(H>.485)&(H<.54),SH)
    v.put((u<.20)&(Y>-.02)&(Y<.20)&band(.64,.66),T); tor=(u<.215)&(((u/.215)**4+((Y-.09)/.13)**4)<1)&band(.78,1.21); quilt=np.floor((H-.6)*S*2.5)%(10 if fine else 5)<1; v.put(tor,np.where(quilt,J[-1],J[0])); v.put((u<.15)&(np.abs(Y-.09)<.09)&band(1.21,1.25),J[0])
    for q in(-1,1):                                # arms to the bar
        P=[(q*.235,.08,1.15),(q*.25,-.05,.95),(q*.20,-.30,1.03),(q*.17,-.40,1.17)]; P=[(x+seat*.285,y,f(h)) for x,y,h in P]; v.tube(P[:3],.062 if fine else .065,J[0]); v.tube(P[2:],.05,SK)
    if g.get('scarf'): v.put((u<.125)&(np.abs(Y-.07)<.12)&band(1.21,1.30),C(g['scarf'])); v.put((np.abs(X+.05)<.04)&(Y<-.0)&(Y>-.075)&band(1.02,1.25),C(g['scarf']))
    else: v.put((u<.06)&(np.abs(Y-.09)<.06)&band(1.20,1.30),SK)
    hd=((u/.095)**2.6+(np.abs(Y-.075)/.11)**2.6+(np.abs(H-f(1.425))/(.145*k))**2.6)<1; v.put(hd,SK); face=hd&(Y<.02)
    hb=((u/.115)**2.4+(np.abs(Y-.095)/.12)**2.4+(np.abs(H-f(1.44))/(.155*k))**2.4)<1; long_=(u>.07)&(u<.125)&(Y>.0)&(Y<.19)&band(1.12,1.44)|(u<.12)&(Y>.13)&(Y<.21)&band(1.12,1.44); v.put((hb&((Y>.075)|(H>f(1.51))))|long_,HR,False); v.put(hd&(Y<.03)&band(1.28,1.505),SK)
    if g['hat']: hat=C(g['hat']); hh=((u/.125)**2.4+(np.abs(Y-.085)/.135)**2.4+(np.abs(H-f(1.52))/(.13*k))**2.4)<1; v.put(hh&(H>f(1.50)),hat); v.put((u/.13)**3+(np.abs(Y-.085)/.14)**3+0*H<np.where(band(1.485,1.53),1,-1),hat)
    if fine:
        s=(np.pad(hd,((0,0),(1,0),(0,0)))[:,:-1]==0)&hd        # the foremost skin
        for q in(-1,1): v.put(s&(np.abs(X-q*.042)<.016)&band(1.42,1.455),BLACK)
        v.put(s&(u<.036)&band(1.335,1.355),C(320)); v.put(s&(u>.03)&(u<.05)&band(1.355,1.375),C(320))
        if g.get('gl'): v.put(s&(np.abs(np.abs(X)-.042)<.036)&(band(1.40,1.412)|band(1.468,1.48)),DARK)
    v.V[np.broadcast_to(v.X*seat<0,v.V.shape)]=0; v.V[plane.V>0]=0
    # what rests on the plane: cells right above one of its cells
    return v
def rest(v,plane):                                 # the lowest cells of the rider that lie on the plane may rest there
    m=np.zeros(v.V.shape,bool); m[:,:,1:]=(v.V[:,:,1:]>0)&(plane.V[:,:,:-1]>0)&(v.V[:,:,:-1]==0)
    for c in np.unique(v.V[m]):
        p=dict(PAL[c]); q=C(p['color'],a=1) if 'turns' not in p else c; v.V[m&(v.V==c)]=q
if __name__=='__main__':
    # who sits where: number of the guest, seat, child
    for S,a,b in((34,'flieger-','gast-'),(17,'klein-','kgast-')):
        for n in SCHEME:
            p=flieger(S,n); save(a+n,p,parts=1)
        for i,g in enumerate(GUEST):
            for q,seat in(('r',1),('l',-1)):
                if i>1 and (i%2==0)!=(q=='r') : continue
                v=rider(S,g,p,seat,i in(1,2,6)); rest(v,p); save(b+str(i)+q,v)
    names('flieger.json')
