# The mushroom at 44 cells a metre: hut (the dome of the cap), werk (everything that turns below it: arms, hub with its gear ring, gills, collar, chains and seats), stiel (stem with the painted fence, mast, motor), ritzel (the small gear of the motor), leute (riders for the hanging seats).
# hut-leicht: cap with gills once more at 16.8 cells a metre, one build whose middle is the axis, for the scenes in which it turns. gestell and nabe: the same without the dome, for the scene that shows the motor: the outer part, and hub and gear ring at full scale. Volumes rest on each other where a palette entry has a=1.
from schaukel import *
BROWN=[C(86),C(86),C(370),C(86)]; SEAM=C(308); BOLT=C(423); CREAM=C(15); GILL=C(423); GILL2=C(308); BEAM=C(72); BEAM2=C(8); GEAR=C(424); LAMP=C(18,1,'#ffd9a0'); RIB=C(71)
N=16; TG,TP=40,8; RG,RZ=.705,.141; AX=RG+RZ+.008; MA=np.radians(-90+11.25)       # arms; teeth of the big and of the small gear, their radii; the small gear is at AX, between two arms, towards the front
def polar(w): return np.hypot(w.X,w.Y),np.arctan2(w.Y+0*w.X,w.X+0*w.Y)
def dome(r,h,d=0.,n=2.25): return ((r/(R-d))**n+(np.abs(h-HC)/np.where(h>HC,TOP-HC-d,.92-d))**n)<1
def under(r): return 5.32+.86*np.clip((r-.95)/2.65,0,1)**.72                                               # the lower side of the cap: like a funnel, deepest at the stem
def hood(v,light=False):                           # the dome, with ribs inside below its seams
    w=v.sub(-R-.1,R+.1,-R-.1,R+.1,HR-.02,TOP+.1); r,a=polar(w); H=w.H; t=.17 if light else .07; sh=dome(r,H)&~dome(r,H,t)&(H>HR); arc=(a/(2*np.pi)*N)%1; arc=np.minimum(arc,1-arc)*2*np.pi/N*r      # distance from the nearest seam
    n=noise(a*7+9,H*1.1,r*1.4,3)*.6+noise(a*13,H*1.8,r*2,8)*.4; w.put(sh,pick(BROWN,n));
    skin=sh&dome(r,H)&~dome(r,H,2.1/w.S); seam=arc<.60/w.S+.004; w.put(skin&seam,SEAM); s=np.where(r>2.6,H*1.0,r)       # bolts beside the seams
    if not light: w.put(skin&(np.abs(arc-.055)<.013)&((s/.16)%1<.17),BOLT); w.put(sh&(np.abs(H-6.52)<.02)&dome(r,H)&~dome(r,H,1.2/w.S),SEAM)
    rib=dome(r,H,t-.01)&~dome(r,H,t+(.03 if light else .07))&(arc<.045)&(H>6.80)&(r>.25); w.put(rib,RIB,empty=True); w.put(dome(r,H,t-.01)&(r<.30)&(H>TOP-.24),RIB,empty=True)
    w.put(dome(r,H,t-.02)&(r>3.42)&(H>6.755)&(H<6.81),RIB,empty=True)                                      # the ledge with which it lies on the arms
def gills(v,light=False):                                      # cream below, 80 dark ridges, from r 1.9 inwards every other one
    w=v.sub(-R,R,-R,R,5.05,6.35); r,a=polar(w); H=w.H; h=under(r); q=(a/(2*np.pi)*80)%1; q=np.abs(q-.5)*2; q2=(a/(2*np.pi)*40+.25)%1; q2=np.abs(q2-.5)*2; g=np.where(r>1.95,q>.56,q2>.50); inn=(r>.94)&(r<3.63)
    w.put(inn&(H>h)&(H<h+(.13 if light else .065)+.10*np.exp(-(r-.95)/.2)),np.where(g,GILL,CREAM)); w.put(inn&(H>h-(.07 if light else .055))&(H<=h)&g&(r<3.60),np.where(H<h-.03,GILL2,GILL)); w.put((r>3.50)&(r<3.64)&(H>6.13)&(H<6.28),GILL2)
    w.put((r>.94)&(r<1.06+.10*np.clip((H-5.1)/.35,0,1)**2)&(H>5.08)&(H<5.50),GILL)                       # the collar
def frame(v,light=False):                          # 16 arms on a hub, two rings that carry the bars for the chains
    w=v.sub(-R,R,-R,R,5.2,7.1); r,a=polar(w); H=w.H; q=(a/(2*np.pi)*N+.0)%1; q=np.minimum(q,1-q)*2*np.pi/N*r; arm=(r>.45)&(r<3.52); fl=(H>6.42)&(H<6.75)
    w.put(arm&fl&(q<.024),BEAM); w.put(arm&(q<.055)&((H>6.42)&(H<6.48)|(H>6.69)&(H<6.75)),BEAM2)
    for x in(RP,RI): w.put((np.abs(r-x)<.026)&fl,BEAM); w.put((np.abs(r-x)<.05)&fl&((H<6.48)|(H>6.69)),BEAM2)
    w.put((r>3.40)&(r<3.56)&fl&((H<6.48)|(H>6.69)),BEAM2); w.put((np.abs(r-3.50)<.026)&fl,BEAM); w.put((r>3.47)&(r<3.53)&(H>6.2)&(H<6.5),BEAM2,empty=True)         # the edge ring reaches down to the gills
    for x in(1.35,RI,RP): w.put((np.abs(r-x)<.045)&(q<.045)&(H>under(x)+.06)&(H<6.45),BEAM2,empty=True)
    for ang,rp,two in SEATS:                       # hangers down through the gills to the short bars
        s=Local(v,ang,rp,0.,HP); t=.30 if two else .13
        for y in((-t,t) if two else (0,)): s.box(-.045,.045,y-.045,y+.045,-.0,.55,BEAM2)
        s.box(-.05,.05,-t-.05,t+.05,-.005,.055,BEAM2)
        s.box(-.05,.05,-t-.05,t+.05,.42,.55,BEAM2)
    lamp=[((k+.5)*2*np.pi/N,3.38) for k in range(N)]+[(k*2*np.pi/8+.196*0+.1,1.42) for k in range(8)]     # lamps between the gills
    for t,x in lamp: h=float(under(x)); s=Local(v,t,x,0.,h); s.box(-.065,.065,-.065,.065,-.09,.08,LAMP); s.box(-.075,.075,-.075,.075,.05,.16,BEAM2)
    if light: w.put((r<.62)&fl,BEAM); return
    w.put((r>.345)&(r<.60)&(H>6.42)&(H<6.98),BEAM); w.put((r>.345)&(r<.63)&(H>6.70)&(H<6.76),BEAM2); th=np.abs((((a-MA)/(2*np.pi)*TG+.5)%1)-.5)*2; w.put((r>.56)&(r<RG+np.where(th>.52,.026,-.028))&(H>6.80)&(H<6.95),GEAR)
def turning(v,m,k=1):                              # cells of a mask get the mark a: they rest on another volume
    m=np.broadcast_to(m,v.V.shape)&(v.V>0)
    for i in np.unique(v.V[m]): p=PAL[i]; v.V[m&(v.V==i)]=C(p['color'],p.get('glow',0),p.get('glowColor'),a=1)
# ================================================================ stem
R1,R2,R3=1.15,1.02,.885; H1,H2,H3=2.85,3.95,5.20
SPOT=C(335); SPOT2=C(370); PALE=[C(15),C(15),C(15),C(503)]; PALE2=[C(19),C(503),C(503),C(15)]; STAIN=C(19); YEL=[C(226),C(18),C(14),C(424)]; GRN=[C(330),C(28),C(330),C(10)]; PALI=[C(71),C(503),C(28),C(7)]; LINE=C(28)
def stem():
    v=Vol(U,-51/U,51/U,-51/U,51/U,0,7.95); w=v; r,a=polar(w); H=w.H; a2=a[:,:,0]; rr=r[:,:,0]
    for z in range(v.V.shape[2]):
        h=float(H[0,0,z]); 
        if h>H3: break
        rt=R1 if h<H1 else R2 if h<H2 else R3; foot=h<.80; k=66; st=np.floor((a2/(2*np.pi)+.5)*k).astype(int); f=np.abs(((a2/(2*np.pi)+.5)*k)%1-.5)*2; top=.70+.10*hsh(st,3)-.09*f**2         # the little fence: 66 pointed pales around the foot
        m=(rr<rt)&(rr>rt-.08); L_=v.V[:,:,z]; s=a2*rt; col=pick(PALE if h<H2 else PALE2,noise(s*3+20,h*1.2,0,2)*.55+noise(s*6+20,h*3,0,4)*.45)
        col=np.where((noise(s*6+30,h*.7,0,6)>.80-(.10 if h>H2 else 0)),STAIN,col)                         # rust and water stains
        if 1.75<h<3.86:                            # rows of small dark drops, like the stem of a bolete
            step=.125; row=int(h/step); e=(h/step)%1; c=s/.128+.5*(row%2); cc=np.abs(c%1-.5)*2; big=(.60 if h>H1 else .52)*np.clip((h-1.65)/.7,.45,1); d=(cc<big*1.12*np.sqrt(np.clip(1-((e-.36)/.37)**2,0,1)))&(e<.74)&(hsh(np.floor(c).astype(int),row,2)<.93); col=np.where(d,np.where(hsh(np.floor(c).astype(int),row,5)<.7,SPOT,SPOT2),col)
        if .55<h<1.75:                             # the painted meadow: a yellow haze, blades of grass, flowers
            u=(h-.7)/.62; ha=noise(s*4+9,h*4,0,7); col=np.where(ha>.22+.62*max(0,u),pick(YEL,noise(s*13,h*9,0,9)),col)
            for q in range(2): b=np.floor(s/.11+q*.33).astype(int); tip=.85+.85*hsh(b,q,21)**1.6; x=(s/.11+q*.33)%1-.5-(h-.7)*(hsh(b,q,22)-.5)*1.2; col=np.where((np.abs(x)<.13*(1.2-h/tip)+.06)&(h<tip)&(hsh(b,q,23)<.62),pick(GRN,hsh(b,q,24)),col); fl=(np.abs(x)<.25)&(np.abs(h-tip)<.03)&(hsh(b,q,25)<.45); col=np.where(fl,pick([C(14),C(4),C(14),C(15),C(25)],hsh(b,q,26)),col)
        for t0,t1,n in((0,H1,8),(H1,H2,8),(H2,H3,8)):
            if t0<=h<t1: ps=((a2/(2*np.pi)*n+.30)%1); col=np.where(np.minimum(ps,1-ps)*2*np.pi/n*rt<.55/U,LINE,col)
        for t in(H1,H2,H3):
            if 0<=t-h<.03: col=np.where(rr>rt-.03,LINE,col)
        L_[m]=col[m]
        if foot: g=(rr<rt-.001)&(rr>rt-.05)&(h<top)&(f<.80); L_[g]=pick(PALI,hsh(st,7)*.8+.2*noise(s*30,h*4,0,3))[g]; g=(rr<=rt)&(rr>rt-.05)&(h<top+.0)&(f>=.80); L_[g]=C(423)
        if any(0<=t-h<.10 for t in(H1,H2,H3)): L_[(rr<rt-.02)&(L_==0)]=RIB                                  # floors at the ledges
        if h<.08: L_[(rr<rt-.05)&(L_==0)]=RIB
        L_[(rr<.30)&(rr>.20)&(L_==0)]=RIB
    w=v.sub(-1.2,1.2,-1.2,1.2,5.1,7.95); r,a=polar(w); H=w.H; w.put((r<.30)&(H>5.1)&(H<7.36),RIB); w.put((r<.50)&(H>6.15)&(H<6.40),BEAM2); w.put((r<.40)&(H>5.9)&(H<6.2),BEAM2)
    X_,Y_=AX*np.cos(MA),AX*np.sin(MA); c,s=np.cos(MA),np.sin(MA); u=w.X*c+w.Y*s; q=np.abs(-w.X*s+w.Y*c); w.put((u>-.30)&(u<AX+.15)&(q<.12)&(H>7.20)&(H<7.30),BEAM2)
    d=np.hypot(w.X-X_,w.Y-Y_); fin=(np.arctan2(w.Y-Y_,w.X-X_+0*w.Y)/(2*np.pi)*20)%1<.5; w.put((d<.15)&(H>=7.30)&(H<7.74),C(1)); w.put((d<.175)&fin&(H>7.36)&(H<7.66),C(1)); w.put((d<.11)&(H>=7.74)&(H<7.86),C(8)); w.put((d<.17)&(H>=7.30)&(H<7.34),C(8)); w.put((u>AX-.12)&(u<AX+.12)&(q>.12)&(q<.24)&(H>7.45)&(H<7.60),C(71))
    top=(H>7.30)&(H<7.36)&(r<.26); w.put(top,GEAR)
    m=np.broadcast_to((r<.50)&(H>6.38)&(H<6.40),w.V.shape)&(w.V>0); w.V[m]=C(8,s=1); crop(v); save('stiel',v)
    p=Vol(U,X_-.25,X_+.25,Y_-.25,Y_+.25,6.80,7.19); d=np.hypot(p.X-X_,p.Y-Y_); t=np.arctan2(p.Y-Y_,p.X-X_+0*p.Y); th=np.abs(((((t-MA-np.pi)/(2*np.pi))*TP)%1)-.5)*2; p.put((d<RZ+np.where(th>.50,.024,-.030))&(p.H<6.95),GEAR); p.put((d<.05),C(71)); p.put((d<.05)&(p.H<6.82),C(71,a=1)); v=crop(p); v.o=(v.o[0]-X_,v.o[1]-Y_,v.o[2]); save('ritzel',v)
def model():
    n=168/U; v=Vol(U,-n,n,-n,n,HR-.02,TOP+.02); hood(v); hut=v
    w=Vol(U,-n,n,-n,n,.18,7.0); frame(w); gills(w); frame(w); swings(w)                                   # the second frame puts hangers and lamps through the gills
    a,b=[int(round((x.o[2])*110)) for x in(hut,w)]; k=a-b; m=(w.V[:,:,k:]>0); c=min(m.shape[2],hut.V.shape[2]); hut.V[:,:,:c][m[:,:,:c]]=0; turning(hut,(hut.H<6.765)&(hut.H>6.75)); turning(w,(w.H<6.43)&(w.H>6.415)&(np.hypot(w.X,w.Y)<.5))
    z=np.where(hut.V.any((0,1)))[0]; hut.V=hut.V[:,:,z[0]:z[-1]+1]; hut.o=(hut.o[0],hut.o[1],hut.o[2]+z[0]/110); save('hut',hut)
    z=np.where(w.V.any((0,1)))[0]; w.V=w.V[:,:,z[0]:z[-1]+1]; w.o=(w.o[0],w.o[1],w.o[2]+z[0]/110); save('werk',w)
    l=Vol(U,-n,n,-n,n,w.o[2],w.o[2]+2.6); l.V[w.V[:,:,:l.V.shape[2]]>0]=255; riders(l); own=(l.V>0)&(l.V<255); below=np.zeros(own.shape,bool); below[:,:,1:]=(l.V[:,:,:-1]==255); l.V[l.V==255]=0; turning(l,below&own); save('leute',l)
    n=64/SL; v=Vol(SL,-n,n,-n,n,5.07,TOP+.01); frame(v,True); gills(v,True); frame(v,True); hood(v,True); f=(v.H<v.o[2]+1.01/v.HS); turning(v,f); save('hut-leicht',v)
    v=Vol(SL,-n,n,-n,n,5.07,6.9); frame(v,True); gills(v,True); frame(v,True); r=np.hypot(v.X,v.Y); v.V[np.broadcast_to(r<1.44,v.V.shape)]=0; turning(v,(v.H>6.42)&(v.H<6.45)&(r<1.7)); turning(v,v.H<v.o[2]+1.01/v.HS); crop(v); save('gestell',v)
    n=62/U; v=Vol(U,-n,n,-n,n,5.07,7.0); frame(v); gills(v); frame(v); r=np.hypot(v.X,v.Y); v.V[np.broadcast_to(r>1.40,v.V.shape)]=0; turning(v,(v.H<6.43)&(v.H>6.415)&(r<.5)); crop(v); save('nabe',v)
if __name__=='__main__': stem(); model(); json.dump(dict(gear=TG/TP,ax=AX,ma=float(np.degrees(MA))),open('masse.json','w')); names('pilz.json')
