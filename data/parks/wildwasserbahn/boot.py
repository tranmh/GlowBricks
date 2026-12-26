# The boat: a hollowed tree trunk, 4.2 m long, 60 cells a metre (boot), and the man with the white beard who sits in it (mann). The bow points to +x, 0,0 is the middle, h=0 the surface of the water on which it floats.
# gast-*: the same boat with visitors, coarser and in one piece, level (gast-0) and tilted (degrees, bow up: gast-p15, gast-p30; bow down: gast-m10 to gast-m39), for the lift and the drop: a story cannot tilt anything
from plan import *
from figur import figure
DEEP=C(308); BARK=[C(308),C(423),C(423),C(423),C(86)]; HIGH=[C(86),C(72),C(28),C(86)]; GOLD=C((19,371)); GOLD2=C(19); LINE=C(84); RING=C(422); INNER=C(371); INNER2=C(84); BLACK=C(0); GREY=C(8); SEAT=C(308); KNOB=C(72)
L0,L1=-2.06,2.14
def shape(S):
    v=Vol(S,L0,L1,-.65,.65,0,1.5); X,Y,H=np.broadcast_arrays(v.X,v.Y,v.H); a=np.abs(Y)
    top=np.interp(X[:,:,:1],[-2.1,-1.75,-1.45,-1.15,-.9,-.6,.9,1.12,1.3,1.75,1.95],[1.20,1.30,1.22,.92,.66,.56,.54,.70,.92,.86,.74]); wid=np.interp(X[:,:,:1],[-2.1,-1.8,-1.,0,1.0,1.5,1.9,2.0],[.50,.55,.56,.55,.55,.55,.50,.44])
    # the trunk: round at the sides, flat below; the bark in long furrows
    hh=np.clip(H,0,None); th=np.arctan2(hh-.35,Y); f1=noise(X*1.5+3*noise(X*.7,th*2,0,5),th*7.5,0,1); f2=noise(X*2.6,th*17,0,2); f3=noise(X*7,th*30,0,3); fur=.60*f1+.28*f2+.12*f3; slit=np.abs(noise(X*1.3+2*f1,th*13,0,21)-.5)<.055; ridge=np.abs(noise(X*1.7,th*15,0,22)-.5)<.05; fur=np.where(slit,.2,np.where(ridge&~slit,np.maximum(fur,.68),fur)); d=.085*np.clip(fur-.30,0,.5)/.5+.0
    rz=np.where(hh<.32,.43,np.maximum(top-.32,.2)); q=np.sqrt((a/wid)**2.6+(np.abs(hh-.32)/rz)**np.where(hh<.32,2.4,np.where(X<-1.0,5.,np.where(X>1.0,3.2,9.))))
    q=q**(1/1.0); r_=1.0-.085/.55+d/.55; stern=-1.86-.16*(H/1.2)+.10*(noise(Y*7,H*2.,0,7)-.5)-.0; bow=1.86-.10*np.abs(Y/.5)**2-.05*(H-.3); jag=.16*(noise(Y*6+X*1.2,X*1.6,0,8)-.45)*(X<-.95)
    body=(q<r_)&(X>stern)&(X<bow)&(H<top+jag)
    # inside
    hol=(X>-1.38+.10*(H>.62)-.25*np.clip(H-.6,0,1))&(X<1.12-.12*np.abs(Y/.4)**4)&(a<.425-.9*np.clip(.20-H,0,1))&(H>.055); rim=(X>-1.5-.25*np.clip(H-.6,0,1))&(X<1.2)&(a<.475)
    B=v.V; c=pick(BARK,np.clip((fur-.22)*1.75,0,.999)); hi=fur>.66; c=np.where(hi,pick(HIGH,noise(X*2.2,th*6,0,9)),c); B[body]=c[body]
    # pale wood where the bark is cut away: along the side, at the edge of the hollow, at the bow
    n=noise(X*3,H*5,Y*0,12); wave=.07*(noise(X*4,H*0,np.sign(Y),13)-.5); e=1/S
    def oval(x,h,rx,rh): return ((X-x)/rx)**2+((H-h)/rh)**2+.9*(n-.5)
    side=a>.36; g=side&((oval(-.86,.44,.26,.13)<.8)|(oval(.62,.40,.36,.15)<.8)|(oval(1.42,.17,.62,.13)<.8)|(oval(-.1,.13,.32,.10)<.8)); edge=(H>top-.075+wave)&(X>-1.0)&(X<1.05); g|=edge; g|=(X>1.30)&(H>.56+.10*(n-.5))&(H<.80)&side; g|=(X>1.58+.16*(n-.5)*2)&(H>.12); g|=(X>1.16)&(H>top-.10)&(a<.22+.2*(n-.5))
    g|=(X<-1.0)&rim&(H>.5)&~hol; g&=body; inside=g&(q<.98)
    grain=np.abs(((H*11+X*1.2+2.2*noise(X*1.6,H*3,np.sign(Y)*2,15))%1)-.5)<.10; col=np.where(grain,LINE,np.where(noise(X*3,H*9,0,16)>.62,GOLD2,GOLD)); B[g]=col[g]
    # year rings: a spiral on each side of the bow, circles on the cut face in front
    sp=np.hypot(X-1.62,(H-.50)); an=np.arctan2(H-.50,X-1.62); ring=(sp<.21)&(np.abs((sp/.060-an/(2*np.pi))%1-.5)<.20)&side&(X>1.2); disc=(sp<.23)&side&(X>1.2)&body; B[disc]=GOLD2; B[ring&body]=RING; B[body&side&(X>1.2)&(np.abs(sp-.235)<.02)]=LINE
    face=body&(X>bow-2.2*e)&(a<.46); rr=np.hypot(Y*.95+.03,(H-.46)*1.1); B[face]=np.where(np.abs((rr/.062+.5*noise(Y*4,H*4,0,17))%1-.5)<.19,RING,GOLD)[face]; crack=face&(np.abs(Y-.22*(H-.46))<.012+.0*H)&(H>.46); B[crack]=DEEP
    for kx,ks,kh in((1.28,1,.80),(1.28,-1,.80),(-.2,-1,.33),(.15,1,.30),(-1.45,-1,.55),(-1.5,1,.5)):     # knots
        k=np.sqrt((X-kx)**2+((H-kh)*1.1)**2+((a-(.36 if kh>.7 else .50))*1.0)**2*(np.sign(Y)==ks)+9*(np.sign(Y)!=ks)); m=(k<.105)&(a<(.40 if kh>.7 else .575)); B[m&(H>.05)]=np.where((k*S%3)<1.2,DEEP,KNOB)[m&(H>.05)]
    B[hol]=0
    lin=~hol&(X>-1.46)&(X<1.17)&(a<.462-.9*np.clip(.20-H,0,1))&(H<top-.05)&body; B[lin]=np.where((np.floor(X*S)%int(.22*S)<1),INNER2,INNER)[lin]; fl=(H<=.055)&(X>-1.38)&(X<1.1)&(a<.44); B[fl&body]=GREY
    # three benches for two, and a black rail along the inside
    for x in(-1.02,-.24,.52):
        B[(np.abs(X-x)<.17)&(a<.44)&(H>.05)&(H<.27)&body_or(hol)]=SEAT; B[(np.abs(X-x)<.18)&(a<.41)&(H>=.27)&(H<.315)&hol]=C(320); B[(X>x-.24)&(X<x-.165)&(a<.40)&(H>.05)&(H<.50)&hol]=SEAT; B[(X>x-.255)&(X<x-.18)&(a<.36)&(H>.33)&(H<.47)&hol]=C(320)
    B[(np.abs(a-.41)<.022)&(np.abs(H-.45)<.022)&(X>-1.3)&(X<1.1)]=BLACK
    for x in(-.6,.18,.92): B[(np.abs(a-.415)<.035)&(np.abs(H-.45)<.05)&(np.abs(X-x)<.05)]=C(1)
    # the black bumper below the bow
    bu=(H>=.05)&(H<.20)&(X>1.55)&(X<2.10-.55*(a/.5)**2.6)&(a<.50); B[bu]=BLACK; B[bu&(H>=.17)&(X>1.80)]=GREY; B[(H<.05)&(X>1.5)&(X<1.85)&(a<.40)]=BLACK
    return v
def body_or(h): return h
def egg(v,x,y,h,rx,ry,rh,c,empty=False,keep=None):
    w=v.sub(x-rx-.05,x+rx+.05,y-ry-.05,y+ry+.05,h-rh-.05,h+rh+.05); a,b,k=(w.X-x)/rx,(w.Y-y)/ry,(w.H-h)/rh; m=a*a+b*b+k*k<1
    if keep: m=m&keep(a,b,k)
    m=np.broadcast_to(m,w.V.shape)&((w.V==0) if empty else True); col=c(w,m) if callable(c) else c; w.V[m]=col[m] if np.ndim(col) else col
def man(v,x=-1.0,s=1.):                            # sits on the last bench, leans back, looks ahead
    RED=C(4); RED2=C(320); FUR=C(15); FUR2=C(151); SKIN=C(78); BLACK=C(0); P=lambda u,w:(x+u*s,.30+w*s); fur=lambda w,m:np.where(noise(w.X*24,w.Y*24,w.H*24,3)>.66,FUR2,FUR); curl=lambda w,m:np.where(np.abs(((w.H*13+2*noise(w.X*9,w.Y*14,w.H*5,6))%1)-.5)<.13,FUR2,FUR)
    def tube(p,q,r,c): v.tube([(p[0],p[1],p[2]),(q[0],q[1],q[2])],r,c)
    for q in(-1,1):                                # legs
        a=P(-.02,.10); b=P(.40,.13); tube((a[0],q*.12*s,a[1]),(b[0],q*.13*s,b[1]),.095*s,RED); f=P(.46,-.17); tube((b[0]+.02,q*.13*s,b[1]-.03),(f[0],q*.13*s,f[1]+.05),.085*s,RED); egg(v,f[0]+.04,q*.13*s,f[1]+.005,.13*s,.08*s,.08*s,BLACK)
        g=P(.44,-.03); egg(v,g[0],q*.13*s,g[1],.10*s,.10*s,.045*s,fur)
    v.box(x-.14*s,x+.12*s,-.17*s,.17*s,.315,.40,RED)
    a=P(-.10,.34); egg(v,a[0],0,a[1],.215*s,.245*s,.34*s,lambda w,m:np.where(noise(w.X*9,w.Y*9,w.H*5,4)>.80,RED2,RED)); a=P(-.02,.20); egg(v,a[0],0,a[1],.235*s,.235*s,.18*s,RED); w=v.sub(x-.3,x+.3,-.3,.3,.3+.13*s,.3+.19*s); m=(w.V==RED); w.V[m]=BLACK; b=P(.215,.16); v.box(b[0]-.05,b[0]+.035,-.05,.05,b[1]-.05,b[1]+.05,C(14))
    for q in(-1,1):                                # arms, the gloves on the rim of the boat
        a,b,c=P(-.10,.52),P(.08,.33),P(.27,.27); tube((a[0],q*.24*s,a[1]),(b[0],q*.30*s,b[1]),.080*s,RED); tube((b[0],q*.30*s,b[1]),(c[0],q*.25*s,c[1]),.072*s,RED); egg(v,c[0]+.01,q*.25*s,c[1],.045*s,.085*s,.085*s,fur); egg(v,c[0]+.07*s,q*.25*s,c[1]-.01,.065*s,.060*s,.055*s,BLACK)
    a=P(-.10,.62); egg(v,a[0],0,a[1],.225*s,.275*s,.105*s,fur); a=P(.05,.50); egg(v,a[0],0,a[1],.10*s,.075*s,.17*s,fur)                    # fur collar
    a=P(-.09,.80); egg(v,a[0],0,a[1],.140*s,.135*s,.165*s,SKIN); egg(v,a[0]-.035*s,0,a[1]-.0,.150*s,.158*s,.155*s,curl,keep=lambda a,b,c:(a<.25))
    egg(v,a[0]+.055*s,0,a[1]-.115*s,.120*s,.135*s,.115*s,curl); egg(v,a[0]+.085*s,0,a[1]-.20*s,.095*s,.095*s,.13*s,curl)                 # beard
    for q in(-1,1): egg(v,a[0]+.137*s,q*.045*s,a[1]-.045*s,.035*s,.055*s,.022*s,FUR); egg(v,a[0]+.128*s,q*.050*s,a[1]+.025*s,.020*s,.020*s,.018*s,BLACK); egg(v,a[0]+.128*s,q*.052*s,a[1]+.062*s,.022*s,.036*s,.016*s,FUR); egg(v,a[0]+.105*s,q*.082*s,a[1]-.02*s,.035*s,.030*s,.028*s,C(100))
    egg(v,a[0]+.148*s,0,a[1]-.005*s,.034*s,.028*s,.028*s,C(100)); egg(v,a[0]+.163*s,0,a[1]-.080*s,.018*s,.03*s,.012*s,RED2)
    egg(v,a[0]-.01*s,0,a[1]+.095*s,.172*s,.168*s,.050*s,fur); egg(v,a[0]-.02*s,0,a[1]+.12*s,.150*s,.150*s,.155*s,RED,keep=lambda a,b,c:c>.0)
    tube((a[0]-.09*s,.02,a[1]+.21*s),(a[0]-.19*s,-.09*s,a[1]+.12*s),.068*s,RED); tube((a[0]-.19*s,-.09*s,a[1]+.12*s),(a[0]-.225*s,-.16*s,a[1]-.02*s),.05*s,RED); egg(v,a[0]-.225*s,-.17*s,a[1]-.07*s,.066*s,.062*s,.066*s,fur)
def rests(v,b):                                    # what lies on the boat, which is another volume: these cells get the mark a
    B=v.V; under=np.zeros(B.shape,bool); under[:,:,1:]=(b.V[:,:,:-1]>0)&(B[:,:,:-1]==0); m=(B>0)&under
    for i in np.unique(B[m]): B[m&(B==i)]=C(PAL[i]['color'],a=1)
def tilted(v,deg,S):                               # turned about the axis across the boat, the lowest point on h=0
    if not deg:
        return v
    t=np.radians(deg); c,s=np.cos(t),np.sin(t); nx,ny,nz=v.V.shape; P=np.array(np.nonzero(v.V)); x=(P[0]+.5)/S+L0; h=(P[2]+.5)/v.HS; q=x*s+h*c; h0=q.min()-.5/v.HS; n=int(np.ceil((q.max()-h0)*v.HS))+1; w=Vol(S,L0-.2,L1+.2,v.o[1],v.o[1]+ny/S,0,n/v.HS); X,H=np.meshgrid(w.X.ravel(),w.H.ravel()+h0,indexing='ij'); a=np.floor((X*c+H*s-L0)*S).astype(int); b=np.floor((-X*s+H*c)*v.HS).astype(int); ok=(a>=0)&(a<nx)&(b>=0)&(b<nz); w.V[:]=0; a,b=np.clip(a,0,nx-1),np.clip(b,0,nz-1); w.V[:,:,:]=np.where(ok[:,None,:],v.V[a[:,None,:],np.arange(ny)[None,:,None],b[:,None,:]],0); w.low=h0; return w
ANG=[('0',0),('p15',15),('p30',30),('m10',-10),('m20',-20),('m30',-30),('m39',-39)]
if __name__=='__main__':
    b=shape(SB); save('boot',b); m=Vol(SB,L0,L1,-.65,.65,0,1.7); man(m,s=1.08); hit=(m.V[:,:,:b.V.shape[2]]>0)&(b.V>0); print('cells of the man inside the boat, cut away',int(hit.sum())); m.V[:,:,:b.V.shape[2]][hit]=0; g=Vol(SB,L0,L1,-.65,.65,0,1.7); g.V[:,:,:b.V.shape[2]]=b.V; rests(m,g); save('mann',m)
    v=shape(SL); w=Vol(SL,L0,L1,-.65,.65,0,1.7); k=v.V.shape[2]; w.V[:,:,:k]=v.V
    for x,y,o in((-1.02,-.20,dict(size=1.62,coat=1,pant=0,hat=14,skin=78,arms=1)),(-1.02,.20,dict(size=1.66,coat=320,pant=272,hair=70,skin=371,scarf=15)),(-.24,-.20,dict(size=1.30,coat=14,pant=1,hat=4,skin=78,arms=2)),(-.24,.20,dict(size=1.62,coat=2,pant=0,hat=15,skin=422)),(.52,-.20,dict(size=1.28,coat=25,pant=272,hair=19,skin=78,arms=2)),(.52,.20,dict(size=1.36,coat=3,pant=0,hat=4,skin=78))):
        t=Vol(SL,L0,L1,-.65,.65,0,1.7); figure(t,x-.02,y,.315,turn=90,sit=1,own=1,**o); q=(t.V>0)&(w.V==0); w.V[q]=t.V[q]
    low={}
    for n,a in ANG: t=tilted(w,a,SL); low[n]=[float(a),float(getattr(t,'low',0.))]; save('gast-'+n,t)
    json.dump(low,open('boot-masse.json','w')); names('boot.json')
