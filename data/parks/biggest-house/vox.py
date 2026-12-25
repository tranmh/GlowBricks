# The biggest house in the world: 4 cells and 10 layers per metre. x: right, y: back (the front looks to y < 0), z: up.
# Heights are written in metres, in steps of 1/8. ck() rounds LEVELS, never thicknesses, so that what touches in metres also touches in layers; a storey is 40 layers.
# Everything is cut open at y = 0: the walls between front and back stand just in front of it.
import numpy as np, json
F=np.float32; NX,NY,NZ=512,320,600; V=np.zeros((NX,NY,NZ),np.uint8); PAL=[None]
# Every call makes an entry of its own, also for a code that is there already: some tests below ask for the entry (white of a frame or white of a wall). build.mjs joins
# equal ones. c: LDraw code, or a tuple of codes that take turns from layer to layer: fine courses that look like one colour from afar, where the palette has none. light: colour of the glow, free RGB.
def C(c,glow=0,fx=None,light=None):
    k=dict(color=c)
    if glow:k.update(glow=glow,glowColor=light)
    if fx:k['effect']=fx
    PAL.append(k); return len(PAL)-1
def hsh(a,b,c=0):
    a,b,c=[np.asarray(q).astype(np.int64) for q in(a,b,c)]
    h=(a*73856093^b*19349663^c*83492791)&0xffffffff; h=(h^(h>>15))*0x5bd1e995&0xffffffff; h=(h^(h>>13))*0x27d4eb2d&0xffffffff
    return ((h^(h>>15))&0xffff)/65536.
pick=lambda p,k:np.asarray(p,np.uint8)[np.minimum((k*len(p)).astype(int),len(p)-1)]
rng=np.random.default_rng(1000000); R=lambda a:a[int(rng.integers(len(a)))]
ci=lambda x:min(NX,max(0,int(round((x+64)*4)))); cj=lambda y:min(NY,max(0,int(round((y+48)*4)))); ck=lambda h:min(NZ,max(0,int(np.floor(h*10+.5))))
def sl(x0,x1,y0,y1,h0,h1):
    if y0>y1:y0,y1=y1,y0
    return slice(ci(x0),ci(x1)),slice(cj(y0),cj(y1)),slice(ck(h0),ck(h1))
def bx(x0,x1,y0,y1,h0,h1,c,only=None):
    s=sl(x0,x1,y0,y1,h0,h1); v=V[s]
    if only=='empty': v[v==0]=c
    elif only=='full': v[v>0]=c
    else: v[...]=c
def box(*a):   # the middles of the cells; heights a hair lower, so that H<h ends at the same layer as ck(h)
    s=sl(*a); return s,((np.arange(s[0].start,s[0].stop)+.5)/4-64).astype(F)[:,None,None],((np.arange(s[1].start,s[1].stop)+.5)/4-48).astype(F)[None,:,None],((np.arange(s[2].start,s[2].stop)+.5)/10-1e-3).astype(F)[None,None,:]
def put(s,m,c,only=None):
    v=V[s]; m=np.broadcast_to(m,v.shape)
    if only=='empty':m=m&(v==0)
    if only=='full':m=m&(v>0)
    v[m]=np.broadcast_to(c,v.shape)[m]
BRICK=[C(c) for c in((128,128,4),(128,128,216),(128,128,4),(128,508,4))]; STONE=[C(c) for c in(15,(78,15),15)]; WHITE=C(15); ROOF=[C(c) for c in((1,8),(110,8),(1,8),(1,8))]; PLINTH=[C(c) for c in(503,71,503)]
WARM=C(18,.8,light='#ffd98a'); COOL=C(9,.25,light='#a5dcf2'); GOLD=C(14,.6,light='#ffc42e'); GOLDD=C(180); LAMP=C(18,1,light='#fff0c0'); DOOR=C(288); WOOD=[C(422),C(484),C(84)]; DARKW=C(6); BLACK=C(0); GREY=C(71); STEEL=C(151); SLAB=C(503); WATER=C(322,.35,light='#38b6e8'); WATER2=C(232,.45,light='#7ad6f5'); RED=C(4); BLUE=C(1); YEL=C(14); GRN=C(2); PINK=C(351); PURP=C(431); ORA=C(462); TEAL=C(11); CREAM=C(19); SCREEN=C(322,.9,light='#6ec8ff'); FIRE=C(462,1,'flicker','#ff7a1c'); LEAF=[C(2),C(10),C(2)]; GRASS=[C(10),C(10),C(10),C(74)]; PATH=[C(503),C(503),C(503),C(151)]; TRUNK=C(70); SPORT=C(509)
PAPER=[C(c) for c in(78,323,20,77,31,120,118,68)]; COLS=[RED,BLUE,YEL,GRN,PINK,PURP,ORA,TEAL]
brk=lambda X,Y,H,k=0:pick(BRICK,hsh(np.floor(X+np.floor(H*4)%2*.5),np.floor(Y+np.floor(H*4)%2*.5),np.floor(H*4)+k*999))
B0=1.5; ST=4.; fl=lambda s:B0+ST*s
# x0,x1,y0,y1,storeys
VOL=[(-18,18,-18,22,6),(-46,-18,-12,12,5),(18,46,-12,12,5),(-58,-46,-22,22,5),(46,58,-22,22,5)]
TOW=[(sx*58,sy*21) for sx in(-1,1) for sy in(-1,1)]
# ================================================================ ground and garden
s,X,Y,H=box(-64,64,-48,32,0,.25); put(s,H<.125,SLAB); g=pick(GRASS,hsh(np.floor(X/2),np.floor(Y/2),3))
ell=lambda a,b:np.hypot(X/a,(Y+36)/b)
drive=((np.abs(X)<4)&(Y<-24))|((np.abs(ell(26,9)-1)<.17))|((np.abs(np.abs(X)-32)<2.5)&(Y<-12)&(Y>-36))|((np.abs(Y+36)<2)&(np.abs(X)>25))|((np.abs(X)<62)&(Y>24)&(Y<31.5))
put(s,H>.125,np.where(drive|(np.hypot(X,Y+36)<8),pick(PATH,hsh(np.floor(X),np.floor(Y),4)),g))
s,X,Y,H=box(-9,9,-45,-27,.25,7); r=np.hypot(X,Y+36)
put(s,(r<6)&(H<.5),STONE[1]); put(s,(r<6)&(r>5.2)&(H<1.25),STONE[0]); put(s,(r<5.2)&(H>.5)&(H<.875),np.where(hsh(np.floor(X*2),np.floor(Y*2),1)<.7,WATER,WATER2)); put(s,(r<.75)&(H<5),STONE[2])
for hh,rr in((2,3),(3.5,2)): put(s,(r<rr-.75)&(H>hh-.25)&(H<hh),STONE[0]); put(s,(r<rr)&(H>hh)&(H<hh+.25),STONE[0]); put(s,(r<rr)&(r>rr-.4)&(H>hh+.25)&(H<hh+.5),STONE[2]); put(s,(r<rr-.4)&(H>hh+.25)&(H<hh+.375),WATER2)
put(s,(r<.5)&(H>=5)&(H<6),WATER2); put(s,(np.abs(r-(1+(5-H)*.5))<.3)&(H>3.7)&(H<5)&((np.arctan2(Y+36,X)*8/np.pi)%2<.7),WATER2,'empty')
# hedges, flower beds, trees, lamp posts
def hedge(x0,x1,y0,y1,h=1.25): bx(x0,x1,y0,y1,.25,h,LEAF[2],'empty'); bx(x0,x1,y0,y1,h-.25,h,LEAF[1],'empty')
def tree(x,y,h=7,rad=2.6,cols=LEAF,cone=False):
    s,X,Y,H=box(x-rad-.5,x+rad+.5,y-rad-.5,y+rad+.5,.25,h+.5); r=np.hypot(X-x,Y-y); put(s,(r<.4)&(H<h-1),TRUNK,'empty')
    m=(r<rad*(h-H)/(h-1.2))&(H>1.2)&(H<h) if cone else (r/rad)**2+((H-h*.65)/(h*.35))**2<1
    q=np.floor(H*10+.1)%2*.4   # every other layer is shifted, so that the leaves hold each other
    put(s,m,pick(cols,hsh(np.floor((X+q)*1.4),np.floor((Y+q)*1.4),np.floor(H*2)+int(x*7))))
BLOS=[C(29),C(351),C(77)]; AUT=[C(180),C(462),C(191)]
for sx in(-1,1):
    for x in range(8,24,3): bx(sx*x-1,sx*x+1,-46.5,-45.5,.25,.5,TRUNK); [bx(sx*x+a,sx*x+a+.5,-46.25+b,-46+b,.5,1,R(COLS)) for a in(-1,-.5,0,.5) for b in(0,.25)]
    hedge(sx*34-28+(0 if sx>0 else 0),sx*34+28,-47.75,-47.0) if 0 else None
    for a,b in((5,63.5),): hedge(min(sx*a,sx*b),max(sx*a,sx*b),-47.75,-47)
    hedge(min(sx*63,sx*63.75),max(sx*63,sx*63.75),-47,31.5)
    for x,y in((38,-42),(46,-42),(54,-42),(60,-34),(38,-31),(52,-31)): tree(sx*x,y,R([7,8,9]),R([2.6,3,3.2]),R([LEAF,LEAF,BLOS,AUT]))
    for x in(7,10.5,14,17.5): tree(sx*x,-24.2 if x<12 else -23.5,4,1.1,cone=True) if x>12 else None
    for x in(22.5,26.5,36.5,40.5): tree(sx*x,-15.5,5,1.2,cone=True)
    for y in(-44,-40,-32,-28): bx(sx*5-.25,sx*5+.25,y,y+.5,.25,3,BLACK); bx(sx*5-.5,sx*5+.5,y-.25,y+.75,3,3.75,LAMP); bx(sx*5-.5,sx*5+.5,y-.25,y+.75,3.75,3.875,BLACK)
    for x in range(12,24,2):
        for y in(-39,-36,-33):
            if (x/24)**2+((y+36)/6.5)**2<.9: bx(sx*x-.5,sx*x+.5,y-.5,y+.5,.25,.625,R(COLS))
bx(-62,62,31,31.75,.25,1.25,LEAF[2])
bx(-5.5,-4,-47.75,-46.5,.25,4,STONE[0]); bx(4,5.5,-47.75,-46.5,.25,4,STONE[0]); bx(-5.25,-4.25,-47.5,-46.75,4,5,LAMP); bx(4.25,5.25,-47.5,-46.75,4,5,LAMP)
def car(x,y,c,z=.25,along='x'):
    def b(a0,a1,b0,b1,h0,h1,k): bx(x+a0,x+a1,y+b0,y+b1,z+h0,z+h1,k) if along=='x' else bx(x+b0,x+b1,y+a0,y+a1,z+h0,z+h1,k)
    for a in(-1.5,1): 
        b(a,a+.5,-.75,.75,0,.5,BLACK)
    b(-2.25,2.25,-.75,.75,.375,1,c); b(-1.25,1,-.75,.75,1,1.5,COOL); b(-1.25,1,-.75,.75,1.5,1.625,c); b(-2.25,-2,-.5,.5,.625,.875,LAMP); b(2,2.25,-.5,.5,.625,.875,RED)
for x,y,c in((-31.5,-22,RED),(31.5,-20,BLUE),(-32.5,-30,YEL),(32,-29,TEAL)): car(x,y,c,along='y')
# ================================================================ shells
for k,(x0,x1,y0,y1,n) in enumerate(VOL):
    top=fl(n); s,X,Y,H=box(x0-1,x1+1,y0-1,y1+1,.25,top+.75); d=np.minimum(np.minimum(X-x0,x1-X),np.minimum(Y-y0,y1-Y))
    put(s,(d>0)&(H<B0),np.where(d<.5,pick(PLINTH,hsh(np.floor(X),np.floor(Y),np.floor(H*2))),0)); put(s,(d>-.25)&(d<.5)&(H<B0),pick(PLINTH,hsh(np.floor(X),np.floor(Y),np.floor(H*2))))
    q=np.where(np.minimum(X-x0,x1-X)<np.minimum(Y-y0,y1-Y),np.minimum(Y-y0,y1-Y),np.minimum(X-x0,x1-X))
    put(s,(d>0)&(d<.5)&(H>=B0)&(H<top),np.where(q<np.where((H%1)<.5,1.25,.75),STONE[0],brk(X,Y,H)))
for k,(x0,x1,y0,y1,n) in enumerate(VOL):   # hollow, so that nothing of a neighbour stays inside; the pillars of the cellar hold the floor
    i=0 if k in(1,2) else .5; bx(x0+i,x1-i,y0+.5,y1-.5,.25,fl(n)+.5,0)
    s,X,Y,H=box(x0+i,x1-i,y0+.5,y1-.5,.25,B0); put(s,(((X+100)%4)<.5)&(((Y+100)%4)<.5),PLINTH[1])
for cx,cy in TOW:
    s,X,Y,H=box(cx-6,cx+6,cy-6,cy+6,.25,40); r=np.hypot(X-cx,Y-cy); T=fl(6)+1; ang=np.arctan2(Y-cy,X-cx)
    put(s,(r<5)&(H<T),0); put(s,(r<5)&(r>4.3)&(H<T),brk(ang*5+60,H*0,H)); put(s,(r<5.25)&(r>4.3)&(H<B0),PLINTH[0])
    for f in range(6):
        h=fl(f); put(s,(r<4.4)&(H>=h-.375)&(H<h),np.where(H<h-.125,SLAB,np.where((np.floor(r)+np.floor(ang*4/np.pi))%2==0,WOOD[0],CREAM))); put(s,(r<5.25)&(r>4.3)&(H>=h-.25)&(H<h),STONE[2])
        w=((ang*4/np.pi+.5)%1-.5)*np.pi/4*4.6; put(s,(r<5)&(r>4.3)&(np.abs(w)<.85)&(H>h+.75)&(H<h+3.25),WHITE); put(s,(r<5)&(r>4.3)&(np.abs(w)<.6)&(H>h+1)&(H<h+3),np.where(hsh(np.floor(ang*4/np.pi+.5),f,int(cx+cy)+99)<.65,WARM,COOL))
        put(s,(r<.4)&(H>h)&(H<h+4),WHITE); kk=(H-h)/4; dd=np.abs((ang/(2*np.pi)-kk)%1-.5)*2*np.pi*r; put(s,(r<2)&(r>.3)&(H>h)&(H<h+4.)&(dd<.45),WOOD[1]) ; put(s,(r<2)&(H>=h+3.6)&(H<h+4)&(f<5)&(dd>.45)&(r>.4),0)
    put(s,(r<5.6)&(r>3.8)&(H>=T-.25)&(H<T),STONE[2]); put(s,(r<6)&(r>3.8)&(H>=T)&(H<T+.25),WHITE)
    co=5.8*(1-(H-T-.25)/10); put(s,(H>=T+.25)&(r<co)&(r>co-.9),pick(ROOF,hsh(np.floor(ang*6),np.floor(H*2),2))); put(s,(r<.4)&(H>T+9),GOLD)
    s,X,Y,H=box(cx-2,cx+2,cy-2,cy+2,T+10,T+16); r=np.hypot(X-cx,Y-cy); put(s,(r<.4),GOLD); put(s,(r**2+(H-T-12)**2<1),GOLD); sg=1 if cx>0 else -1
    s,X,Y,H=box(cx-1,cx+4 if cx<0 else cx+2,cy-.25,cy+.25,T+13,T+16)
# ================================================================ floors, windows, cornices
insvol=[]
def towermask(X,Y,g=5.0): return np.logical_or.reduce([np.hypot(X-a,Y-b)<g for a,b in TOW])
for k,(x0,x1,y0,y1,n) in enumerate(VOL):
    for f in range(n+1):
        h=fl(f); i=-.25 if k in(1,2) else .25; s,X,Y,H=box(x0+i,x1-i,y0+.25,y1-.25,h-.375,h); put(s,~towermask(X,Y),np.where(H<h-.125,SLAB,pick(WOOD,hsh(np.floor(X*2),np.floor(Y/2+np.floor(X*2)%2*.5),f))))
        out=.25 if f<n else .75; s,X,Y,H=box(x0-1,x1+1,y0-1,y1+1,h-.375,h+(.25 if f==n else 0)); d=np.minimum(np.minimum(X-x0,x1-X),np.minimum(Y-y0,y1-Y)); o=np.logical_or.reduce([(X>a+.5)&(X<b-.5)&(Y>c+.5)&(Y<e-.5)&(H<fl(m)) for j,(a,b,c,e,m) in enumerate(VOL) if j!=k])
        put(s,(d>-out)&(d<.25)&~o&~towermask(X,Y)&((H>=h-.25)|(d>-.25)),STONE[2])
    for f in range(n):
        h=fl(f)
        def win(horizontal,c,wall,outer):   # c: centre along the wall
            w,(a,b)=.75,(1,3.125); hs=hsh(int(c*3+500),int(wall*5+500),f); g=WARM if hs<.62 else COOL
            for e,z0,z1,col in((1.,a-.25,b+.375,WHITE),(w,a,b,g)):
                p=(c-e,c+e,min(wall,wall+outer*.5),max(wall,wall+outer*.5)); 
                bx(*(p if horizontal else p[2:]+p[:2]),h+z0,h+z1,col)
            p=(c-.125,c+.125,min(wall,wall+outer*.5),max(wall,wall+outer*.5))
            q=(wall-.25,wall+.25)   # the sill reaches one cell into the wall, which holds it
            bx(*((c-1.25,c+1.25,*q) if horizontal else (*q,c-1.25,c+1.25)),h+a-.375,h+a-.125,STONE[2])
            bx(*((c-w,c+w,*p[2:]) if horizontal else (*p[2:],c-w,c+w)),h+2.25,h+2.375,WHITE)
        for c in np.arange(-56,57,4):
            if x0<c<x1:
                for wall,outer in((y0,1),(y1,-1)):
                    if not any(np.hypot(c-a,wall-b)<6.3 for a,b in TOW) and not(k==0 and f<4 and wall==y0 and False): win(True,c,wall,outer)
        for c in np.arange(-20,21,4):
            if y0<c<y1:
                for wall,outer in((x0,1),(x1,-1)):
                    if any(np.hypot(wall-a,c-b)<6.3 for a,b in TOW): continue
                    if any(a<=wall-outer*.6<=b and cc<c<e and f<m for j,(a,b,cc,e,m) in enumerate(VOL) if j!=k): continue
                    win(False,c,wall,outer)
# ================================================================ roofs
def slate(X,Y,H,k=0): return pick(ROOF,hsh(np.floor(X+Y+np.floor(H*2)%2*.5),np.floor(H*2),k))
for sx in(-1,1):
    a,b=(18,46) if sx>0 else(-46,-18); T=fl(5)+.25; s,X,Y,H=box(a,b,-13,13,T,T+10); t=T+(12.75-np.abs(Y))*.75; put(s,(H<t)&(H>t-1.0),slate(X,Y*0,H)); put(s,(np.abs(Y)<.5)&(H>T+8.9)&(H<T+9.75),GOLDD); 
    for cx in np.arange(20,46,4)*sx:    # dormers
        for sy in(-1,1):
            s,X,Y,H=box(cx-1.75,cx+1.75,*(sorted((sy*4,sy*11.5))),T,T+5.5); ay=np.abs(Y); t=T+(12.75-ay)*.75; ax=np.abs(X-cx); rt=T+5-ax*.9; m=(H>t-.5)&(ay<11)
            put(s,m&(ax<1.25)&(H<rt),0); put(s,m&(ax<1.25)&((ax>.95)|(ay>10.5))&(H<rt),WHITE); put(s,(ay>10.5)&(ay<11)&(ax<.75)&(H>T+1.75)&(H<T+3.5),WARM); put(s,m&(ax<1.75)&(H<rt+.375)&(H>=rt-.25),slate(X,Y,H,3))
    for cx in(26,38): 
        for y in(-3,3): bx(sx*cx-.75,sx*cx+.75,y-.75,y+.75,T+6,T+11.5,BRICK[1]); bx(sx*cx-1,sx*cx+1,y-1,y+1,T+11,T+11.5,STONE[0]); bx(sx*cx-.5,sx*cx+.5,y-.5,y+.5,T+11.5,T+12.25,BLACK)
    a,b=(46,58) if sx>0 else(-58,-46); s,X,Y,H=box(a-1,b+1,-23,23,T,T+9.5); d=np.minimum(np.minimum(X-a,b-X),np.minimum(Y+22,22-Y))+.75; t=T+d*1.3; put(s,(H<t)&(H>t-1.25)&~towermask(X,Y,5),slate(X,Y,H,1)); bx(sx*52-.25,sx*52+.25,-15.5,15.5,T+8.5,T+9.25,GOLDD)
T=fl(6)+.25; s,X,Y,H=box(-19,19,-19,23,T,T+7.5); d=np.minimum(np.minimum(X+18,18-X),np.minimum(Y+18,22-Y))+.75; t=T+d*1.5; put(s,(d>0)&(H<t)&(H>t-1.25)&(H<T+7),slate(X,Y,H,2)); put(s,(H<t)&(H>=T+6.5)&(H<T+7),np.where(H<T+6.75,SLAB,pick(PATH,hsh(np.floor(X),np.floor(Y),6))))
e=(d>4.75)&(d<5.1)&(H>=T+7); 
for cx in(-12,-8,-4,4,8,12):
    for sy,yw in((-1,-18),(1,22)):
        s,X,Y,H=box(cx-1.75,cx+1.75,*sorted((yw-sy*.5,yw-sy*5)),T,T+5.5); ay=(yw-Y)*sy; ax=np.abs(X-cx); t=T+(ay+.75)*1.5; rt=T+5-ax*.9; m=(H>t-.75)&(ay>1); put(s,m&(ax<1.25)&(H<rt),0); put(s,m&(ax<1.25)&((ax>.95)|(ay<1.5))&(H<rt),WHITE); put(s,(ay>1)&(ay<1.5)&(ax<.75)&(H>T+1.75)&(H<T+3.5),WARM); put(s,m&(ax<1.75)&(H<rt+.375)&(H>=rt-.25),slate(X,Y,H,3))
TR=T+7; s,X,Y,H=box(-19,19,-19,23,TR,TR+1.5); d=np.minimum(np.minimum(X+18,18-X),np.minimum(Y+18,22-Y)); put(s,(d>4.25)&(d<4.75)&((((X+Y+100)%1)<.5)|(H>TR+1)|(H<TR+.25)),STONE[2])
# dome with the observatory; near the top the golden ribs are only skin, with whole plates between, or they would hang on nothing
s,X,Y,H=box(-12,12,-12,12,TR,NZ/10); r=np.hypot(X,Y); ang=np.arctan2(Y,X); T2=TR+5
put(s,(r<9.5)&(r>8.8)&(H<T2),STONE[0]); w=((ang*8/np.pi+.5)%1-.5)*np.pi/8*9.2; put(s,(r<9.5)&(r>8.8)&(np.abs(w)<1)&(H>TR+.75)&(H<TR+4),WHITE); put(s,(r<9.5)&(r>8.8)&(np.abs(w)<.75)&(H>TR+1)&(H<TR+3.75),WARM); put(s,(r<10)&(r>9.4)&(np.abs(np.abs(w)-1.8)<.3)&(H<T2),WHITE)
put(s,(r<10.4)&(r>8.6)&(H>=T2-.375)&(H<T2+.25),WHITE); R3=np.sqrt(r**2+((H-T2)*.95)**2); put(s,(H>=T2+.25)&(R3<9.6)&(R3>8.7),np.where((np.abs(((ang*8/np.pi)%1)-.5)>.38)&((r>4.5)|(R3>9.3)|(R3<9)),GOLD,pick(ROOF,hsh(np.floor(ang*8/np.pi*2),np.floor(H*2),5)))); L=T2+10.0
put(s,(r<2)&(H>L-.6)&(H<L),WHITE); put(s,(r<1.6)&(H>=L)&(H<L+2.5),np.where(np.abs(((ang*4/np.pi)%1)-.5)>.3,WHITE,LAMP)); put(s,(r<2.2-(H-L-2.5))&(H>=L+2.5)&(H<L+4.5),GOLDD); put(s,(r<.4)&(H>=L+4)&(H<L+7),GOLD); put(s,r**2+(H-L-5.5)**2<.8,GOLD); print('top',L+7,'m; layers',ck(TR),ck(T2))
bx(-4,4,-3,4,TR,TR+.25,RED); bx(-1,1,5,7,TR,TR+2,GREY)
for i in range(28): h=TR+2+i*.125; y=6-i*.125; bx(-.75,.75,y-1,y+1,h,h+.125,BLUE if i%9 else GOLDD)
for x in(-6,5): bx(x,x+1.5,1,3,TR,TR+1,WOOD[0]); bx(x+.25,x+1.25,1.75,2.25,TR+1,TR+2,SCREEN)
# ================================================================ portico, stairs, door
bx(-13,13,-24,-18.25,.25,B0,STONE[1]); bx(-13,13,-24,-18.25,B0-.125,B0,STONE[2])
for i in range(10): bx(-9,9,-24-(10-i)*.375,-24,.25+i*.125,.375+i*.125,STONE[i%3])
Hc=fl(4)
for x in(-11.5,-7,-2.75,2.75,7,11.5):
    s,X,Y,H=box(x-1.5,x+1.5,-24,-21,B0,Hc); r=np.hypot(X-x,Y+22.5); fa=np.arctan2(Y+22.5,X-x); put(s,r<.9,np.where((np.floor(fa*8/np.pi)%2)==0,STONE[2],WHITE)); put(s,(r<1.3)&((H<B0+.5)|(H>Hc-.5)),STONE[0]); put(s,(r<1.1)&(H>Hc-1)&(H<Hc-.5),GOLDD)
s,X,Y,H=box(-14,14,-24.5,-17.75,Hc,Hc+9.75); ax=np.abs(X); put(s,(ax<13)&(H<Hc+1.5)&(Y>-24)&(Y<-18),np.where((H<Hc+.25)|(H>Hc+1.25),WHITE,STONE[0])); ph=Hc+1.5+(13.25-ax)*.55; put(s,(H>=Hc+1.5)&(H<ph)&(Y>-23.5)&(Y<-18),0); put(s,(H>=Hc+1.5)&(H<ph)&(Y>-23.5)&(Y<-22.75),STONE[1]); put(s,(H>=Hc+1.5)&(H<ph+.25)&(H>ph-.5)&(Y>-24)&(Y<-17.9),np.where(Y<-23,WHITE,slate(X,Y,H,4))); bx(-1.5,1.5,-22.75,-18.25,Hc+1.5,fl(6),STONE[0],'empty')   # a pier under the ridge, out of sight
G={'1':['.#.','##.','.#.','.#.','###'],'0':['###','#.#','#.#','#.#','###'],' ':['.']*5}
def text(t,x,y,z,px,c):
    rows=['.'.join(G[ch][i] for ch in t) for i in range(5)]; w=len(rows[0])*px
    for i,q in enumerate(rows):
        for j,ch in enumerate(q):
            if ch=='#': bx(x-w/2+j*px,x-w/2+(j+1)*px,y,y+.25,z+(4-i)*px,z+(5-i)*px,c)
text('1 000 000',0,-23.5,Hc+1.875,.5,BLUE)
bx(-2,2,-18.25,-17.5,B0,B0+3.75,WHITE); bx(-1.5,1.5,-18.25,-17.5,B0,B0+3.25,0); bx(-1.5,-.0,-18,-17.75,B0,B0+3.25,DOOR); bx(0,1.5,-18,-17.75,B0,B0+3.25,DOOR); bx(-.25,0,-18.25,-17.75,B0+1.25,B0+1.5,GOLD); bx(-1.25,1.25,-18,-17.75,B0+2.5,B0+3,WARM)
for x in(-4.5,4): bx(x,x+.5,-18.5,-18,B0,B0+2,BLACK); bx(x-.25,x+.75,-18.75,-18,B0+2,B0+2.75,LAMP)
# back terrace door
# ================================================================ rooms
class Room:
    def __init__(r,x0,x1,yb,sg,D,h,paper): r.x0,r.W,r.yb,r.sg,r.D,r.h,r.p=x0,x1-x0,yb,sg,D,h,paper
    def b(r,u0,u1,d0,d1,z0,z1,c,only=None):   # half cells always to the same side, or a post of one cell gets no width in some rooms
        u0,u1,d0,d1=[np.floor(q*4+.5)/4 for q in(u0,u1,d0,d1)]; bx(r.x0+max(0,u0),r.x0+min(r.W,u1),r.yb+r.sg*max(0,d0),r.yb+r.sg*min(r.D,d1),r.h+z0,r.h+z1,c,only)
    def rug(r,u0,u1,d0,d1,c,c2=None):
        r.b(u0,u1,d0,d1,-.125,0,c,'full')
        if c2: r.b(u0+.5,u1-.5,d0+.5,d1-.5,-.125,0,c2,'full')
    def checker(r,a,b,n=1):
        s,X,Y,H=box(r.x0,r.x0+r.W,r.yb,r.yb+r.sg*r.D,r.h-.125,r.h); put(s,True,np.where((np.floor(X/n)+np.floor(Y/n))%2==0,a,b),'full')
def chair(r,u,d,c,back='far'):
    r.b(u,u+.5,d,d+.5,0,.5,c)
    e={'far':(u,u+.5,d+.25,d+.5),'near':(u,u+.5,d,d+.25),'l':(u,u+.25,d,d+.5),'r':(u+.25,u+.5,d,d+.5)}[back]; r.b(*e,.5,1.125,c)
def table(r,u0,u1,d0,d1,c,z=.75):
    for u in(u0,u1-.25):
        for d in(d0,d1-.25): r.b(u,u+.25,d,d+.25,0,z,c)
    r.b(u0,u1,d0,d1,z-.125,z+.125,c)
def shelf(r,u0,u1,d0,d1,z=3,wide='u'):
    r.b(u0,u1,d0,d1,0,z,DARKW)
    n=int((z-.25)/.5)
    for i in range(n):
        a=np.arange(u0+.25,u1-.25,.25) if wide=='u' else np.arange(min(d0,d1)+.25,max(d0,d1)-.25,.25)
        for q in a:
            if rng.random()<.9:
                c=R(COLS+[CREAM,DARKW]); r.b(*((q,q+.25,d0,d0+.25) if wide=='u' else ((u1-.25,u1) if u0<r.W/2 else (u0,u0+.25))+(q,q+.25)),.25+i*.5,.625+i*.5,c)
def picture(r,u,z=1.5,w=1.5):   # on the far wall, next to the windows, on a shelf of its own
    r.b(u,u+w,r.D-.25,r.D,0,z,r.p); r.b(u,u+w,r.D-.25,r.D,z,z+1.25,GOLDD); r.b(u+.25,u+w-.25,r.D-.25,r.D,z+.25,z+1,R(COLS))
def lampfloor(r,u,d): r.b(u,u+.25,d,d+.25,0,1.75,BLACK); r.b(u-.25,u+.5,d-.25,d+.5,1.75,2.25,LAMP)
def plant(r,u,d): r.b(u,u+.5,d,d+.5,0,.5,ORA); r.b(u,u+.5,d,d+.5,.5,1.5,LEAF[1]); r.b(u-.25,u+.75,d-.25,d+.75,.875,1.25,LEAF[0])
def sofa(r,u,d,w,c,face='near'):
    r.b(u,u+w,d,d+1,0,.5,c); r.b(*((u,u+w,d+.75,d+1) if face=='near' else (u,u+w,d,d+.25)),.5,1.125,c); r.b(u,u+.25,d,d+1,.5,.75,c); r.b(u+w-.25,u+w,d,d+1,.5,.75,c)
def fireplace(r,side='l',d=4):
    a,b=(0,.75) if side=='l' else(r.W-.75,r.W); r.b(a,b,d,d+2.5,0,3.6,STONE[1]); r.b(*((.25,.75) if side=='l' else (r.W-.75,r.W-.25)),d+.5,d+2,.125,1.25,BLACK); r.b(*((.25,.75) if side=='l' else (r.W-.75,r.W-.25)),d+.75,d+1.75,.125,.75,FIRE); r.b(*((0,1) if side=='l' else (r.W-1,r.W)),d-.25,d+2.75,1.5,1.75,WHITE)
def bed(r,u,d,c,w=1.5): r.b(u,u+w,d,d+2.25,0,.375,WOOD[1]); r.b(u,u+w,d,d+2.25,.375,.625,WHITE); r.b(u,u+w,d,d+1.5,.625,.75,c); r.b(u+.25,u+w-.25,d+1.75,d+2.25,.625,.875,WHITE); r.b(u,u+w,d+2.25,d+2.5,0,1.5,WOOD[1])
rep=lambda a,b,st:np.arange(a,b+1e-6,st)
def bedroom(r):
    c=R(COLS); r.rug(1,r.W-1,2,min(r.D-1,7),R([CREAM,PINK,TEAL,BLUE]),c); w=2 if r.W>5 else 1.5
    for d in rep(3,r.D-4,6): bed(r,r.W/2-w/2,d,c,w); r.b(r.W/2-w/2-.75,r.W/2-w/2-.25,d+1.75,d+2.25,0,.625,WOOD[0]); r.b(r.W/2-w/2-.75,r.W/2-w/2-.25,d+1.75,d+2.25,.625,1,LAMP)
    r.b(0,.75,2,4.5,0,2.5,WOOD[0]); r.b(.5,.75,3.125,3.25,.25,2.25,DARKW); table(r,r.W-1,r.W,2.5,4.5,WHITE); r.b(r.W-.25,r.W,3,4,.875,2,COOL); chair(r,r.W-1.75,3.25,c,'l'); plant(r,r.W-1,r.D-1.25)
def kids(r):
    r.checker(R(PAPER),CREAM); c=R(COLS)
    for u in(.25,1.5):
        for d in(3,5.25): r.b(u,u+.25,d,d+.25,0,2.5,RED)
    for z in(0,1.5): r.b(.25,1.75,3,5.5,z+.25,z+.5,WOOD[0]); r.b(.25,1.75,3,5.5,z+.5,z+.75,R(COLS)); r.b(.5,1.5,5,5.5,z+.75,z+.875,WHITE)
    for i in range(9): u,d=rng.integers(8,max(10,int(r.W*4)-5))/4,rng.integers(8,int(r.D*4)-8)/4; [r.b(u,u+.5,d,d+.5,z*.5,z*.5+.5,R(COLS)) for z in range(int(rng.integers(1,4)))]
    u=r.W-2; r.b(u,u+1,3,3.5,0,1,YEL); r.b(u,u+1,3.5,4,0,.75,YEL); r.b(u,u+1,4,4.5,0,.5,YEL); r.b(u,u+1,4.5,5,0,.25,YEL); r.b(u,u+1,2,3,0,1,RED)
    shelf(r,r.W/2-1,r.W/2+1,r.D-.5,r.D,1)
def kitchen(r):
    r.checker(WHITE,R([TEAL,BLACK,BLUE])); c=R([TEAL,RED,CREAM,BLUE])
    for a,b in((0,.75),(r.W-.75,r.W)): r.b(a,b,2,r.D-1,0,.875,c); r.b(a,b,2,r.D-1,.875,1,WHITE)
    r.b(0,.75,2,3.5,0,2.5,STEEL); r.b(.5,.75,2.25,2.5,1,2,BLACK)
    for d in rep(5,r.D-3,3): r.b(0,.75,d,d+1,.875,1,BLACK); r.b(.25,.5,d+.25,d+.5,1,1.125,RED); r.b(.25,.5,d+.25,d+.75,1.125,1.5,STEEL); r.b(r.W-.5,r.W-.25,d,d+.5,1,1.25,R([RED,GRN,ORA,YEL]))
    r.b(r.W/2-1,r.W/2+1,3,min(r.D-2,7),0,.875,WOOD[0]); r.b(r.W/2-1.25,r.W/2+1.25,2.75,min(r.D-1.75,7.25),.875,1,WHITE)
    for d in rep(3.25,min(r.D-3,6.5),.75): r.b(r.W/2-.25,r.W/2+.25,d,d+.25,1,1.25,R(COLS))
def dining(r):
    r.rug(1,r.W-1,1.5,r.D-1.5,R([RED,BLUE,PURP]),CREAM); c=R(COLS); m=r.W/2; table(r,m-1,m+1,3,r.D-2.5,WOOD[1])
    for d in rep(3.25,r.D-3.25,1): chair(r,m-1.75,d,c,'l'); chair(r,m+1.25,d,c,'r'); r.b(m-.75,m-.5,d,d+.25,.875,1,WHITE); r.b(m+.5,m+.75,d,d+.25,.875,1,WHITE)
    for d in rep(4,r.D-4,2): r.b(m,m+.25,d,d+.25,.875,1.25,GOLDD); r.b(m,m+.25,d,d+.25,1.25,1.5,LAMP)
    r.b(0,.75,3,5,0,1.25,WOOD[0]); [r.b(.25,.5,3.25+i*.5,3.5+i*.5,1.25,1.5,R(COLS)) for i in range(3)]; plant(r,r.W-1,r.D-1)
def living(r):
    c=R(COLS); r.rug(1.25,r.W-1.25,2,6.5,R([CREAM,TEAL,RED]),R(COLS)); fireplace(r,'l',3); sofa(r,r.W/2-1.25,5.5,2.5,c); table(r,r.W/2-.75,r.W/2+.75,3.75,4.5,WOOD[0],.375); r.b(r.W-.5,r.W,2.5,5,0,.5,WOOD[1]); r.b(r.W-.5,r.W-.25,2.75,4.75,.5,1.75,SCREEN); lampfloor(r,r.W/2+1.75,6); plant(r,.5,r.D-1.25); shelf(r,r.W/2-1,r.W/2+1,r.D-.5,r.D,.875)
    if r.D>14: sofa(r,1,10,2.5,R(COLS)); sofa(r,r.W-3.5,10,2.5,R(COLS)); table(r,r.W/2-1,r.W/2+1,12,14,WOOD[0])
def library(r):
    r.rug(1,r.W-1,1.5,r.D-1,RED,GRN); shelf(r,0,.5,1.5,r.D-1,3.25,'d'); shelf(r,r.W-.5,r.W,1.5,r.D-1,3.25,'d')
    for d in rep(6,r.D-2,2.5): shelf(r,1.5,r.W-1.5,d,d+.5,2)
    table(r,r.W/2-1,r.W/2+1,3,4,WOOD[1]); chair(r,r.W/2-.25,4.25,GRN); r.b(r.W/2-.75,r.W/2-.5,3.25,3.5,.875,1.25,LAMP); r.b(r.W/2,r.W/2+.5,3.25,3.5,.875,1,CREAM)
def bath(r):
    r.checker(COOL,WHITE,.5); r.b(.25,1.5,3,5.5,0,.75,WHITE); r.b(.5,1.25,3.25,5.25,.5,.75,WATER); r.b(.75,1,5.25,5.5,.75,1.25,GOLDD); r.b(r.W-.75,r.W,2.5,5,0,.875,WHITE); r.b(r.W-.25,r.W,2.75,4.75,.875,2.5,COOL)
    r.b(r.W/2-.25,r.W/2+.25,4,4.75,0,.5,WHITE); r.b(r.W/2-.25,r.W/2+.25,4.75,5,0,1,WHITE); r.b(r.W-1.5,r.W,6.5,8,0,.125,STEEL); r.b(r.W-1.5,r.W-1.25,6.5,8,0,2.25,WATER2); [r.b(1+i*.5,1.25+i*.5,6.5,6.75,0,.5,YEL) for i in range(3)]; plant(r,.5,r.D-1.25)
def music(r):
    r.rug(1,r.W-1,2,r.D-2,PURP,CREAM); m=r.W/2; 
    for u in(m-1,m+.75): r.b(u,u+.25,3,3.25,0,.75,BLACK)
    r.b(m,m+.25,5,5.25,0,.75,BLACK); r.b(m-1,m+1,3,5.25,.75,1.125,BLACK); r.b(m-1,m+1,2.75,3,.75,1,BLACK); r.b(m-1,m+1,2.75,3,.875,1,WHITE); r.b(m+.75,m+1,3.25,5,1.125,1.75,BLACK); chair(r,m-.25,2,RED,'near')
    r.b(.75,1.75,3,4,0,.875,RED); r.b(.5,.75,2.5,2.75,0,1.5,GOLDD); r.b(.25,1,2.25,3,1.5,1.7,GOLDD); r.b(2,2.5,3,3.5,0,.625,WHITE)
    u=r.W-1; r.b(u,u+.75,3,3.75,0,1,ORA); r.b(u+.25,u+.5,3.25,3.5,1,2.25,DARKW); r.b(u,u+.75,5,5.5,0,1.75,GOLDD); r.b(u,u+.25,5,5.5,1.75,2.75,GOLDD)
    for d in rep(7,r.D-1.5,1):
        for q in rep(1,r.W-1.5,.75): chair(r,q,d,RED)
def gym(r):
    r.b(0,r.W,0,r.D,-.125,0,SPORT,'full'); r.rug(1,3,3,6,BLUE); [ (r.b(u,u+.75,3,5,0,.25,BLACK),r.b(u,u+.75,4.75,5,.25,1.25,GREY),r.b(u,u+.75,4.75,5,1.25,1.5,SCREEN)) for u in rep(4,r.W-1,1.25)]
    for d in rep(7,r.D-2,2.5):
        for u in rep(1,r.W-2.5,3): r.b(u,u+.25,d,d+.25,0,1,STEEL); r.b(u+1.25,u+1.5,d,d+.25,0,1,STEEL); r.b(u-.25,u+1.75,d,d+.25,1,1.125,STEEL); r.b(u-.25,u,d,d+.25,1.125,1.5,RED); r.b(u+1.5,u+1.75,d,d+.25,1.125,1.5,RED); r.b(u+.5,u+1,d+.25,d+1.75,0,.5,BLACK)
def cinema(r):
    r.b(0,r.W,0,r.D,-.125,0,PURP,'full'); r.b(1,r.W-1,r.D-.5,r.D-.25,0,.75,BLACK); r.b(1,r.W-1,r.D-.5,r.D-.25,.75,3.25,SCREEN); r.b(.25,1,r.D-.5,r.D,0,3.5,RED); r.b(r.W-1,r.W-.25,r.D-.5,r.D,0,3.5,RED)
    for d in rep(2,r.D-3,1.25):
        for u in rep(.75,r.W-1.25,.75): chair(r,u,d,RED,'near')
    r.b(.25,1,.25,1,0,1,YEL); r.b(.25,1,.25,1,1,1.75,COOL); r.b(.25,1,.25,1,1.75,2,RED)
def pool(r):
    r.checker(WHITE,COOL); s,X,Y,H=box(r.x0+1.75,r.x0+r.W-1.75,r.yb+r.sg*2,r.yb+r.sg*(r.D-2),r.h-.125,r.h+.5); lo=r.h+.125; put(s,True,STONE[2]); s,X,Y,H=box(r.x0+2,r.x0+r.W-2,r.yb+r.sg*2.25,r.yb+r.sg*(r.D-2.25),r.h+.25,r.h+.5); put(s,True,np.where(np.floor(X/2)%2==0,WATER,WATER2)); 
    for d in rep(3,r.D-4,2.5): r.b(.25,1,d,d+1.75,0,.375,R(COLS)); r.b(.25,1,d+1.5,d+1.75,.375,.875,WHITE); r.b(r.W-1,r.W-.25,d,d+.5,0,.375,ORA)
    m=r.W/2; r.b(m-.5,m+.5,r.D-2,r.D-1.5,0,2,BLUE); r.b(m-.5,m+.5,r.D-3,r.D-1.5,1.75,2,WHITE); r.b(m-1.5,m-1,5,5.5,.5,.75,ORA); r.b(m+1,m+1.5,7,7.5,.5,.875,YEL)
def garage(r):
    r.b(0,r.W,0,r.D,-.125,0,GREY,'full')
    for i,u in enumerate(rep(2,r.W-1.5,2.75)):
        for d in rep(4.5,r.D-3,6): car(r.x0+u,r.yb+r.sg*d,R(COLS),r.h,'y')
    r.b(0,.5,1,3,0,1,RED); r.b(0,.25,1,3,1,2,STEEL)
def bowling(r):
    r.b(0,r.W,0,r.D,-.125,0,BLUE,'full')
    for i,u in enumerate(rep(.75,r.W-1.75,2)):
        r.b(u,u+1.25,2.5,r.D-.5,-.125,0,SPORT,'full'); r.b(u+1.5,u+1.75,2.5,r.D-.5,0,.25,BLACK)
        for a,b in((.5,1.5),(.25,1.0),(.75,1.0),(0,.5),(.5,.5),(1,.5)): r.b(u+a,u+a+.25,r.D-b-.5,r.D-b-.25,0,.5,WHITE); r.b(u+a,u+a+.25,r.D-b-.5,r.D-b-.25,.5,.625,RED)
        r.b(u+.5,u+.75,3+i*1.75%5,3.25+i*1.75%5,0,.25,R(COLS))
    r.b(.5,r.W-.5,r.D-.25,r.D,0,2.75,BLACK); r.b(.75,r.W-.75,r.D-.25,r.D,2,2.5,SCREEN)
def ballroom(r):
    r.checker(CREAM,WOOD[0],1.5); m=r.W/2
    for d in rep(2.5,r.D-1,4):
        for u in(.25,r.W-.75): r.b(u,u+.5,d,d+.5,0,3.6,WHITE); r.b(u,u+.5,d,d+.5,3,3.6,GOLDD); r.b(u,u+.5,d,d+.5,0,.25,GOLDD)
    for d in rep(3.5,r.D-5,3):
        for u in rep(1.75,r.W-2.25,2.25): person(r.x0+u,r.yb+r.sg*d,r.h); person(r.x0+u+.5,r.yb+r.sg*d,r.h)
    r.b(1,r.W-1,r.D-3,r.D-.5,0,.5,RED); [person(r.x0+u,r.yb+r.sg*(r.D-1.5),r.h+.5) for u in rep(2,r.W-2,1.5)]
def gallery(r):
    r.checker(WHITE,GREY,2)
    for d in rep(3,r.D-2,3):
        for u in rep(1.5,r.W-2,3): r.b(u,u+.75,d,d+.75,0,1,WHITE); c=R(COLS+[GOLDD]); [r.b(u+.25*(i%2),u+.5+.25*(i%2),d+.25*((i//2)%2),d+.5+.25*((i//2)%2),1+i*.25,1.25+i*.25,c) for i in range(int(rng.integers(3,7)))]
    for d in rep(2,r.D-3,2.5): r.b(0,.25,d,d+1.75,1,2.75,GOLDD) if 0 else None
def office(r):
    r.rug(1,r.W-1,2,6,BLUE,CREAM)
    for d in rep(3,r.D-3,3.5):
        for u in rep(1,r.W-2.75,3): table(r,u,u+1.75,d,d+1,WOOD[0]); r.b(u+.75,u+1,d+.5,d+.75,.875,1,BLACK); r.b(u+.5,u+1.25,d+.5,d+.75,1,1.625,SCREEN); chair(r,u+.75,d-1,R(COLS),'near')
    r.b(r.W-.5,r.W,1.5,2.5,0,1.5,GREY)
def garden(r):
    r.b(0,r.W,0,r.D,-.125,0,GRASS[1],'full'); r.b(r.W/2-.75,r.W/2+.75,0,r.D,-.125,0,PATH[0],'full')
    for d in rep(2,r.D-1.5,1.75):
        for u in rep(.5,r.W-1,1.75):
            if abs(u+.25-r.W/2)<1.25: continue
            k=int(rng.integers(3))
            if k==0: plant(r,u,d)
            elif k==1: r.b(u,u+.25,d,d+.25,0,2,TRUNK); r.b(u-.5,u+.75,d-.5,d+.75,2,2.25,LEAF[0]); r.b(u-.25,u+.5,d-.25,d+.5,2.25,2.75,LEAF[1])
            else: r.b(u,u+1,d,d+1,0,.25,TRUNK); [r.b(u+a,u+a+.25,d+b,d+b+.25,.25,.625,R(COLS)) for a in(0,.5) for b in(0,.5)]
def games(r):
    r.rug(1,r.W-1,2,r.D-2,GRN,ORA); m=r.W/2
    for d in rep(3,r.D-4,4): 
        for u in(m-1.25,m+1): [r.b(u,u+.25,e,e+.25,0,.625,DARKW) for e in(d,d+2.25)]
        r.b(m-1.25,m+1.25,d,d+2.5,.625,.875,DARKW); r.b(m-1,m+1,d+.25,d+2.25,.75,.875,GRN); [r.b(m-.75+.25*int(rng.integers(7)),m-.5+.25*0+.25*int(1)+0,d+.5,d+.75,.875,1,RED) for _ in range(0)]; [r.b(m-.75+i*.5,m-.5+i*.5,d+.5+(i%3)*.5,d+.75+(i%3)*.5,.875,1,R(COLS)) for i in range(4)]
    for d in rep(2,r.D-2,1.25): r.b(0,.75,d,d+.75,0,1,R(COLS)); r.b(0,.5,d,d+.75,1,2,R(COLS)); r.b(.25,.5,d+.25,d+.5,1.25,1.75,SCREEN)
def laundry(r):
    r.checker(WHITE,YEL); [ (r.b(0,.75,d,d+.75,0,1,WHITE),r.b(.5,.75,d+.25,d+.5,.25,.75,BLUE)) for d in rep(2,r.D-1.5,1)]; r.b(r.W-1,r.W,3,5,0,2.5,WOOD[0]); [r.b(r.W/2-.5+i*.0,r.W/2+.5,3+i,3.5+i,0,.5+.25*(i%2),R(COLS)) for i in range(4)]
def attic(r):
    for _ in range(int(r.W*1.6)): u,d,k=rng.integers(1,int(r.W*4)-6)/4,rng.integers(2,int(r.D*4)-6)/4,rng.integers(2,5)/4; r.b(u,u+k+.25,d,d+k+.25,0,k,R(WOOD+COLS),'empty')
COAT=COLS+[CREAM,BLACK]; SKIN=[C(78),C(371),C(422)]; HAIR=[C(308),C(70),C(19)]; PANT=[BLACK,C(112),C(28)]; cnt=0
def person(x,y,h):   # 16 layers: legs 8, body 5, head 2, hair 1; needs 18
    global cnt
    i,j,k=ci(x),cj(y),ck(h)
    if not(2<i<NX-4 and 2<j<NY-4) or V[i:i+2,j,k:k+18].any() or (V[i:i+2,j,k-1]==0).any(): return
    c=R(COAT); V[i:i+2,j,k:k+8]=R(PANT); V[i:i+2,j,k+8:k+13]=c; V[i:i+2,j,k+13:k+15]=R(SKIN); V[i:i+2,j,k+15:k+16]=R(HAIR); cnt+=1
SMALL=[bedroom,bedroom,kids,kitchen,living,bath,library,music,office,games,laundry,dining,garden]; BIG=[pool,garage,cinema,bowling,gym,ballroom,gallery,dining,library,garden,living]; names={}
def make(x0,x1,yb,sg,D,h,fn,door=True,sw=(1,1)):   # x0..x1 inside the walls
    p=R(PAPER); r=Room(x0,x1,yb,sg,D,h,p); s=sl(x0-.25,x1+.25,min(yb,yb+sg*(D))-.25,max(yb,yb+sg*D)+.25,h,h+3.625); v=V[s]; e=np.zeros(v.shape,bool); e[1:-1,1:-1]=1; keep=np.isin(v,[0,WARM,COOL,WHITE]); v[~e&~keep]=p; n=ck(h+.25)-ck(h); bb=v[:,:,:n]; bb[(~e&~keep)[:,:,:n]]=WHITE
    fn(r); names[fn.__name__]=names.get(fn.__name__,0)+1
    m=(x0+x1)/2
    for u in([m] if x1-x0<9 else [m-2.5,m+2.5]):
        for d in rep(D*.35,D-1,5): bx(u-.5,u+.5,yb+sg*d-.5,yb+sg*d+.5,h+3.5,h+3.625,LAMP,'empty')
    for _ in range(int(1+(x1-x0)*D/40)): person(rng.uniform(x0+.6,x1-1),yb+sg*rng.uniform(1.5,D-1),h)
    return r
def wallx(x,y0,y1,h): bx(x-.25,x+.25,y0,y1,h,h+3.625,WHITE)
def wally(x0,x1,y,h,doors):   # wall between y-.5 and y
    bx(x0,x1,y-.5,y,h,h+3.625,STONE[0])
    for d in doors: bx(d-1,d+1,y-.5,y,h,h+2.75,DARKW); bx(d-.75,d+.75,y-.5,y,h,h+2.5,0)
deck={}
def nxt(kind,L):
    if not deck.get(kind): deck[kind]=[L[i] for i in rng.permutation(len(L))]
    return deck[kind].pop()
SPL=[(8,12,8),(12,8,8),(8,8,12),(8,8,4,8),(12,4,12)]
for f in range(5):
    h=fl(f)
    for sx in(-1,1):
        lay=SPL[(f+(sx>0)*2)%5]; xs=[18]
        for w in lay: xs.append(xs[-1]+w)
        if sx<0: xs=[-x for x in xs][::-1]
        cs=[(a+b)/2 for a,b in zip(xs,xs[1:])]; lo,hi=xs[0]+(.5 if sx<0 else 0),xs[-1]-(0 if sx<0 else .5)
        lo,hi=(xs[0],xs[-1]); wally(lo,hi,0,h,cs); wally(lo,hi,-3,h,cs)
        for x in xs[1:-1]: wallx(x,0,11.5,h); wallx(x,-11.5,-3.5,h)
        for i,(a,b) in enumerate(zip(xs,xs[1:])):
            a+=.25 if i else(0 if sx>0 else .0); b-=.25 if i<len(xs)-2 else 0; 
            small=[bath,laundry,kids] if b-a<5 else SMALL
            make(a,b,0,1,11.5,h,nxt('n' if b-a<5 else 's',small)); make(a,b,-3.5,-1,8,h,nxt('n' if b-a<5 else 's',small))
        bx(min(xs),max(xs),-3,-.5,h-.125,h,RED,'full'); [bx(c-.25,c+.25,-2,-1.5,h+3.5,h+3.625,LAMP,'empty') for c in cs]
        px=(46.5,57.5) if sx>0 else(-57.5,-46.5); m=(px[0]+px[1])/2; wally(*px,0,h,[m]); wally(*px,-3,h,[m])
        T1=[[garage,pool],[cinema,bowling],[ballroom,gym],[gallery,garden],[library,games]][f]
        make(*px,0,1,21.5 if 0 else 16,h,T1[sx>0]); make(*px,-3.5,-1,12.5,h,nxt('b',BIG)); wallx
        for x in(sx*18,sx*46): bx(x-.5,x+.5,-2.5,-1,h,h+2.5,0)
    make
for f in range(6):
    h=fl(f)
    for sx in(-1,1):
        a,b=(6.25,17.5) if sx>0 else(-17.5,-6.25); m=(a+b)/2; wallx(sx*6,0,21.5,h); wallx(sx*6,-17.5,-.5,h); wally(a,b,0,h,[m]); make(a,b,0,1,21.5,h,[[kitchen,dining],[library,ballroom],[pool,cinema],[games,gallery],[gym,office],[living,garden]][f][sx>0]); wally(a,b,-3,h,[m]); make(a,b,-3.5,-1,14,h,nxt('b',BIG) if f%2 else nxt('s',SMALL))
        bx(sx*6-.25,sx*6+.25,-2.5,-1,h,h+2.5,0); bx(sx*6-.25,sx*6+.25,1,2.5,h,h+2.5,0); bx(min(a,b),max(a,b),-3,-.5,h-.125,h,RED,'full')
    r=Room(-5.75,5.75,-17.5,1,39,h,PAPER[0]); r.checker(WHITE,BLACK if f==0 else TEAL); s=sl(-5.75,5.75,21.5,21.75,h,h+3.625); v=V[s]; v[np.isin(v,BRICK+STONE)]=PAPER[0]; s=sl(-5.75,5.75,-17.75,-17.5,h,h+3.625); v=V[s]; v[np.isin(v,BRICK+STONE)]=PAPER[0]; bx(-1.5,1.5,-17.5,2,h-.125,h,RED,'full')
    if f:   # the hall is open over all floors
        bx(-4.5,4.5,3,14.5,h-.375,h,0); s,X,Y,H=box(-4.75,4.75,2.75,14.75,h,h+1.125); d=np.maximum(np.abs(X)-4.5,np.abs(Y-8.75)-5.75); put(s,(d>0)&(H>h+1),GOLDD); put(s,(d>0)&(H<=h+1)&(((X*4+Y*4+400.0)//1)%3==0),WHITE)
    if f<5:
        s,X,Y,H=box(-6,6,11.5,14,h,h+4); sg=1 if f%2 else -1; q=(H-h)/4; put(s,(np.abs(X*sg-(q*9-4.5))<.6)&(np.abs(X)<5),np.where((Y<11.75)|(Y>13.75),GOLDD,np.where(np.abs(Y-12.75)<.6,RED,STONE[2]))); bx(-4.75 if sg>0 else 3.9,-3.9 if sg>0 else 4.75,11.5,14.25,h,h+1.2,0); s,X,Y,H=box(-6,6,11.5,14,h,h+4); put(s,(np.abs(X*sg-(q*9-4.5))<.6)&(np.abs(X)<5)&(H<h+1.2),STONE[2]); e=sg*4.5; bx(e-.5,e+.5,11.5,14,h+3.9,h+5.2,0) ; bx(min(e,e+sg),max(e,e+sg),11.5,14,h+3.625,h+4,SLAB); bx(sg*4,sg*5,11.5,14,h+3.75,h+4,STONE[2])
    for x in(-5,4.5): plant(Room(-5.75,5.75,-17.5,1,39,h,0),x+5.75,20); plant(Room(-5.75,5.75,-17.5,1,39,h,0),x+5.75,4)
    for _ in range(9): person(rng.uniform(-5,5),rng.uniform(-16,2),h); person(rng.uniform(-5,5),rng.uniform(15,20),h)
for sx in(-1,1):   # what is still bare brick inside the pavilions
    s,X,Y,H=box(sx*52-5.75,sx*52+5.75,-21.75,21.75,B0,fl(5)-.375); d=np.minimum(5.75-np.abs(X-sx*52),21.75-np.abs(Y)); put(s,(d<.25)&np.isin(V[s],BRICK+STONE)&~towermask(X,Y,5.1),PAPER[1])
# chandelier through the open hall
top=fl(6)-.375; bx(-.25,.25,7,7.5,fl(1),top,GOLDD); s,X,Y,H=box(-4,4,3,11.5,fl(1)-1,top); r=np.hypot(X,Y-7.25)
for hh,rr in((fl(1),2.75),(fl(2),2.25),(fl(3),2.25),(fl(4),1.75),(fl(5),1.75)): put(s,((r<rr)&(r>rr-.5)|((np.abs(X)<.25)|(np.abs(Y-7.25)<.25))&(r<rr))&(H>=hh-.25)&(H<hh+.25),GOLDD); put(s,(r<rr)&(r>rr-.5)&(H>=hh+.25)&(H<hh+.75)&((np.floor(X*2)+np.floor(Y*2))%2==0),LAMP)
# attics
for sx in(-1,1):
    a,b=(18.5,45.5) if sx>0 else(-45.5,-18.5); attic(Room(a,b,0,1,7,fl(5),0)); attic(Room(a,b,-.5,-1,7,fl(5),0)); [person(rng.uniform(a,b),rng.uniform(1,6),fl(5)) for _ in range(8)]
attic(Room(-14,14,0,1,17,fl(6),0)); attic(Room(-14,14,-.5,-1,13,fl(6),0)); [bx(x-.25,x+.25,y-.25,y+.25,fl(6),TR-.5,WOOD[1]) for x in(-9,-3,3,9) for y in(-9,-4.5,5,9.5,15)]; bx(-9,9,.5,1,TR-.75,TR-.5,WOOD[1])
for _ in range(420): person(rng.uniform(-62,62),rng.uniform(-46,-19),.25)
for _ in range(90): person(rng.uniform(-60,60),rng.uniform(24,30),.25)
for _ in range(40): person(rng.uniform(-12,12),rng.uniform(-23.5,-18.5),B0); person(rng.uniform(-13,13),rng.uniform(-13,17),TR)
print('rng',rng.bit_generator.state['state']['state'],'(this number is the plan: if it changes, other rooms and people come out)'); print('people',cnt,'rooms',sum(names.values()),names)
np.save('w.npy',V); V.transpose(2,1,0).tofile('v.raw'); json.dump(dict(pal=PAL,dim=[NX,NY,NZ],o=[-256,-192]),open('meta.json','w')); print('cells',int((V>0).sum()),'colours',len(PAL)-1,[np.argwhere(V.any(a))[[0,-1],0].tolist() for a in((1,2),(0,2),(0,1))])

fl0=V[ci(-5.5):ci(5.5),cj(0):cj(21),ck(1.5)-4:ck(1.5)]; print('holes in the hall floor',np.argwhere(fl0==0)[:5].tolist(),(fl0==0).sum())
