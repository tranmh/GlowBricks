# The rock with the waterfall. fels: its face with the opening (SF cells a metre), felsen: its hollow body with a cave (16), huette: the timber house on top through which the channel runs (SH);
# fall-0 to fall-2: three pictures of the falling water; pumpe: what stands in the cave; mauer: the low rock wall that goes on to the left; derrick, windrad: a small tower of timber and two wind wheels
from plan import *
STONE=[C(503),C(71),C(503),C(7),C(503)]; SHADOW=C(72); MOSS=C(378); WETR=C(8); TIMBER=[C(308),C(0),C(308)]; POST=C(423); WARM=C(18,.8,'#ffb95e'); PANE=C(272); ROOF=[C(335),C(70)]
FX0,FX1=4.8,12.8; FY0,FY1=10.4,12.0; OX,OW=8.45,.86; LIP=4.02     # the face of the rock; middle and half width of the opening; the edge over which the water falls
def boulders(x,h,seed,w=1.0,t=1.7):                # a wall of tall round boulders: 0 in the cracks, 1 in the middle of a boulder; and which one it is
    r=np.random.default_rng(seed); best=np.full(np.broadcast(x,h).shape,9.); sec=best.copy(); own=np.zeros(best.shape,int); k=0
    for a in np.arange(-6,18,w):
        for b in np.arange(-1.5,7,t):
            px,ph=a+r.uniform(-.35,.35)*w,b+r.uniform(-.4,.4)*t+(int(a/w)%2)*t*.5; k+=1
            if px<x.min()-1.6 or px>x.max()+1.6 or ph>h.max()+2.6: continue
            d=np.hypot((x-px)/w,(h-ph)/t); m=d<best; sec=np.where(m,best,np.minimum(sec,d)); best=np.where(m,d,best); own=np.where(m,k,own)
    return np.clip((sec-best)/.55,0,1),own
def stone(X,Y,H,b,own,rough=0):                    # each boulder has its own tone, darker towards the cracks; streaks run down
    g=noise(X*1.5,Y*1.5,H*.5,11); base=np.where(hsh(own,3)+.35*(g-.5)<.68,C(503),C(71)); st=noise(X*7,Y*7,H*.6,12); c=np.where((b<.42)&(st>.38)|(st>.74),C(71),base); c=np.where((b<.42)&(base==C(71))&(st>.55),C(7),c); c=np.where((b<.13)|(b<.24)&(st>.7),SHADOW,c); c=np.where((noise(X*1.3,Y*1.3,H*.7,15)>.80)&(b<.6),MOSS,c); return np.where(H<.14+.1*noise(X*4,Y*4,0,5),WETR,c)
def edge(x):                                       # the upper edge of the rock's face
    return 4.75+.55*(noise(x*1.1,0,0,31)-.5)+.45*np.exp(-((x-7.0)/.5)**2)+.35*np.exp(-((x-10.4)/.7)**2)-.7*np.clip((5.8-x)/1.,0,1)-.5*np.clip((x-11.9)/.9,0,1)
def face():
    v=Vol(SF,FX0,FX1,FY0,FY1,-.1,5.6); X,Y,H=np.broadcast_arrays(v.X,v.Y,v.H); x,h=X[:,0,:],H[:,0,:]; xw=x+.45*(noise(x*1.3,0,h*1.1,41)-.5)+.16*(noise(x*4,0,h*3,43)-.5); hw=h+.6*(noise(x*1.2,0,h*1.1,42)-.5); b,own=boulders(xw,hw,5,1.15,1.9); bulge=b**.6*.55+.16*hsh(own,9); front=FY0+.78-bulge+.16*(noise(x*2.2,0,h*1.6,8)-.5)+.07*(noise(x*7,0,h*5,9)-.5)-.10*np.clip(1.4-h,0,2)+.05*h
    a=np.abs(x-OX-.06*np.sin(h*2.2)); wide=OW+.10*(noise(h*2.6,np.sign(x-OX)*3,0,21)-.5)+.12*np.clip(1.0-h,0,1); hole=(a<wide)&(h<LIP+.36+.10*noise(x*3,0,0,22)); m=(Y>front[:,None,:])&(H<edge(X)); c=stone(X,Y,H,b[:,None,:],own[:,None,:]); c=np.where((Y>front[:,None,:]+.20)&(H<edge(X)-.15)&(np.abs(X-OX)>OW+.3)&(np.minimum(X-FX0,FX1-X)>.15),C(71),c); v.V[m]=c[m]
    v.V[np.broadcast_to(hole[:,None,:],v.V.shape)&(H>.0)]=0; v.V[np.broadcast_to(hole[:,None,:],v.V.shape)&(H<=.0)&(Y>FY0+.5)]=WETR
    inner=(Y>FY0+1.25)&(X>FX0+.5)&(X<FX1-.5)&(H<3.7)&(H>.25)&(np.abs(X-OX)>OW+.25); v.V[inner&(np.floor(X/.55*1)%1<2)&~((np.abs(X%1.0-.5)<.10))]=0     # hollow behind, with ribs
    lip=(np.abs(X-OX)<OW+.12)&(Y>FY1-.52)&(H>LIP-.16)&(H<LIP); v.V[lip]=SHADOW; ch=(np.abs(X-OX)<OW-.1)&(Y>FY1-.44)&(H>LIP-.07)&(H<LIP); v.V[ch]=C((118,232))           # the ledge from which the water falls
    step=(np.abs(X-OX)<OW+.12)&(Y>FY0+.95+.10*noise(X*5,0,0,23))&(H<1.95+.12*noise(X*4,Y*3,0,24))&(H>1.55); 
    v.V[step&(v.V==0)]=SHADOW                      # a shelf half way down
    save('fels',v)
def fall(q):                                       # water in front of the shelf and above it; every picture is moved down by a third of the pattern
    v=Vol(20,7.5,9.45,10.4,12.0,-.1,4.6); X,Y,H=np.broadcast_arrays(v.X,v.Y,v.H); B=v.V; W1,W2,W3=C(9),C(118),C(15); LIT=C(323,glow=.45,light='#ffe9b8');          # a lamp behind the water shines through it
    P=.9; sh=lambda s,f:hsh(np.floor(X*20).astype(int),np.floor((H+q*P/3+f*hsh(np.floor(X*20).astype(int),s))/P*5).astype(int)%5,s)
    a=np.abs(X-OX); up=(a<OW-.12)&(np.abs(Y-11.32+.0*H)<.051)&(H>1.98)&(H<LIP); s=sh(3,.4); B[up]=np.where(s<.24,W3,np.where(s<.58,LIT,np.where(s<.80,W1,W2)))[up]
    B[(a<OW-.12)&(Y>11.27)&(Y<11.62)&(H>=LIP)&(H<LIP+.06)]=LIT; B[(a<OW-.10)&(Y>11.20)&(Y<11.52)&(H>1.98)&(H<2.12+.06*noise(X*9,q*3,0,2))]=W3
    fr=11.12-.10*np.sqrt(np.clip(2.1-H,0,3)); s=sh(7,.5); low=(a<OW-.04)&(np.abs(Y-fr)<.07)&(H<=2.12); B[low]=np.where(s<.50,W3,np.where(s<.76,LIT,W1))[low]
    hh=.07+.20*noise(X*4+q*7,Y*4,0,q+30)*np.clip(1-np.hypot((X-OX)/.95,(Y-10.80)/.42),0,1)**.4; fo=(np.hypot((X-OX)/.95,(Y-10.80)/.42)<1)&(H<hh)&(H>-.1); B[fo]=np.where(hsh(np.floor(X*20).astype(int)+q*7,np.floor(Y*20).astype(int),4)<.8,W3,LIT)[fo]
    B[(np.abs(X-OX)<OW-.1)&(Y>10.85)&(Y<11.12)&(H<.02)]=W3; save('fall-%d'%q,v)
def body():
    S=13; v=Vol(S,FX0,FX1,FY1,16.9,-.1,5.35); X,Y,H=np.broadcast_arrays(v.X,v.Y,v.H); u=np.where(np.minimum(X-FX0,FX1-X)<16.9-Y,Y+(X>8.8)*20,X); b,own=boulders(u.reshape(-1,1),H.reshape(-1,1),8,1.1,1.6) if False else (None,None)
    n1=noise(X*1.0,Y*1.0,H*.55,3); n2=noise(X*2.4,Y*2.4,H*1.2,4); n3=noise(X*6,Y*6,H*3,5); w=.55*(n1-.5)+.35*(n2-.5)+.12*(n3-.5); side=np.minimum(np.minimum(X-FX0,FX1-X),16.9-Y)-.10*H*.6; trough=(np.abs(Y-14.4)<1.16)
    m=(side+w>.28)&(H<4.95+.0*w); m|=(side+w>.05)&(H<1.2); back=(side+w>.28)&(H>=4.95)&(H<5.16)&(Y<16.4); m|=back
    crack=np.abs(noise(X*1.3,Y*1.3,H*.45,14)-.5)<.03; c=stone(X,Y,H,np.where(crack,0,.3+.6*n1),(np.floor(n1*4)+4*np.floor(n2*3)).astype(int))
    c=np.where((side+w>.55)&(H<4.75),C(71),c); cave=(X>5.6)&(X<12.0)&(Y<15.6)&(H>.18)&(H<4.45-.25*n2)&(side+w>.75); m&=~cave; t_=(CS>ENDS[9]+3)&(CS<ENDS[9]+14); lv=np.interp(X,CP[t_,0][::-1],CH[t_][::-1]); m&=~((np.abs(Y-14.4)<1.22)&(H>lv-.32))        # the channel climbs through it
    v.V[m]=c[m]; near_=m&cave_shell(cave); v.V[near_]=np.where(noise(X*3,Y*3,H*2,6)>.55,C(72),C(8))[near_]; v.V[(H<=.18)&(H>.10)&(X>5.6)&(X<12)&(Y<15.6)&m]=C(28); 
    for q in(6.5,8.8,11.1): v.V[(np.abs(X-q)<.09)&(np.abs(Y-14.9)<.09)&(H>.1)&(H<4.6)]=POST                                                       # props
    save('felsen',v)
def cave_shell(c):
    q=c.copy()
    for a in range(3): q|=np.roll(c,1,a)|np.roll(c,-1,a)
    return q
def pump():                                        # an invented one: it takes water from the pond and lifts it to the ledge
    v=Vol(20,6.2,11.8,12.1,15.0,.15,4.2); X,Y,H=np.broadcast_arrays(v.X,v.Y,v.H); B=v.V; BLUE=C(1); PIPE=C(151); IR=C(8); A=C(72)
    B[(np.abs(X-9.9)<.85)&(np.abs(Y-13.6)<.45)&(H<.32)]=IR; r=np.hypot(Y-13.6,H-.80); B[(r<.36)&(X>9.75)&(X<10.65)]=BLUE; B[(r<.40)&(np.abs((X-9.8)%.18)<.055)&(X>9.8)&(X<10.6)]=C(73); B[(np.abs(Y-13.6)<.3)&(X>9.8)&(X<10.6)&(H>=.32)&(H<.6)]=BLUE; B[(r<.12)&(X>9.4)&(X<9.8)]=C(151); r2=np.hypot(X-9.15,H-.85); B[(r2<.50)&(np.abs(Y-13.6)<.24)]=C(2); B[(r2<.30)&(np.abs(Y-13.6)<.30)]=C(14); B[(np.abs(X-9.15)<.3)&(np.abs(Y-13.6)<.2)&(H<.6)]=IR
    v.tube([(9.15,13.6,1.25),(9.15,13.6,3.55)],.17,PIPE); v.tube([(9.15,13.6,3.55),(8.45,12.9,3.75),(8.45,12.2,3.78)],.17,PIPE); v.tube([(8.9,13.3,.85),(8.2,12.6,.45),(8.2,12.2,.33)],.15,PIPE)
    for h in(1.6,2.5,3.3): B[(np.hypot(X-9.15,Y-13.6)<.24)&(np.abs(H-h)<.05)]=C(4)
    for q in(6.75,7.15): B[(np.abs(X-q)<.04)&(np.abs(Y-14.6)<.05)&(H<3.6)]=C(84)
    for h in np.arange(.4,3.5,.3): B[(X>6.72)&(X<7.18)&(np.abs(Y-14.6)<.05)&(np.abs(H-h)<.025)]=C(84)
    B[(np.abs(X-11.2)<.3)&(np.abs(Y-14.5)<.3)&(H<.55)]=C(84); B[(np.abs(X-11.2)<.3)&(np.abs(Y-14.5)<.3)&(np.abs(H-.30)<.03)]=C(308); B[(np.abs(X-11.2)<.12)&(np.abs(Y-14.5)<.12)&(H>=.55)&(H<.60)]=IR; B[(np.abs(X-11.2)<.09)&(np.abs(Y-14.5)<.09)&(H>=.60)&(H<.85)]=C(18,1,'#ffb347'); B[(np.abs(X-11.2)<.12)&(np.abs(Y-14.5)<.12)&(H>=.85)&(H<.90)]=IR
    m=(B>0)&(H<.15+1.01/v.HS)
    for i in np.unique(B[m]): B[m&(B==i)]=C(PAL[i]['color'],a=1)
    save('pumpe',v)
def house():
    x0,x1,y0,y1,hf,hw=5.9,11.7,12.45,16.05,5.16,7.35; v=Vol(SH,5.45,12.15,11.75,16.75,5.16,8.75); X,Y,H=np.broadcast_arrays(v.X,v.Y,v.H); B=v.V; ym=(y0+y1)/2; xm=(x0+x1)/2; t=.11
    ins=(X>x0)&(X<x1)&(Y>y0)&(Y<y1); wall=ins&~((X>x0+t)&(X<x1-t)&(Y>y0+t)&(Y<y1-t))&(H<hw); gate=(np.abs(Y-14.4)<1.30)&(H<7.0)&((X<x0+t+.02)|(X>x1-t-.02)); line=np.floor((X+Y)*SH).astype(int)%4==0; B[wall&~gate]=np.where(line,C(0),C(308))[wall&~gate]
    for q in(x0,x1-t): B[(X>q-.02)&(X<q+t+.02)&(np.abs(np.abs(Y-14.4)-1.36)<.09)&(H<7.1)]=POST; B[(X>q-.02)&(X<q+t+.02)&(np.abs(Y-14.4)<1.45)&(np.abs(H-7.05)<.07)]=POST
    for q in(x0,x1-t*1.0): B[(np.abs(X-q-.05)<.10)&((np.abs(Y-y0-.05)<.10)|(np.abs(Y-y1+.05)<.10))&(H<hw)]=POST
    for i in range(5):                             # windows, a few of them lit
        a=x0+.45+i*1.05
        for y,o in((y0,-1),(y1-t,1)): fr=(X>a)&(X<a+.72)&(Y>y-.06)&(Y<y+t+.06)&(H>6.10)&(H<6.90); B[fr]=POST; pa=(X>a+.07)&(X<a+.65)&(Y>y-.12)&(Y<y+t+.12)&(H>6.18)&(H<6.82)&(np.abs(X-a-.36)>.03); B[pa]=np.where(True,WARM if i in(0,1,3) else PANE,0)
    B[ins&(np.abs(Y-y0)<.16)&(np.abs(H-5.95)<.05)]=POST; B[(X>x0-.05)&(X<x1+.05)&(Y>y0-.07)&(Y<y0+.12)&(H<5.30)]=POST
    dx=np.minimum(X-(x0-.42),(x1+.42)-X); dy=np.minimum(Y-(y0-.62),(y1+.62)-Y); d=np.minimum(dy,dx*1.6+.55); eave=hw-.32; top=eave+.62*d; m=(dx>0)&(dy>0)&(H<top)&(H>np.minimum(top-.24,eave+.62*np.minimum(d,2.2)-.24)); hip=(dx*1.6+.55<dy); rib=np.where(hip,np.floor(Y*SH),np.floor(X*SH)).astype(int)%3==0; B[m]=np.where(rib,C(70),C(335))[m]
    ce=ins&(np.abs(H-hw+.03)<.07)&((np.floor(X*SH)%19<3)|(np.abs(Y-y0)<.2)|(np.abs(Y-y1)<.2)); B[ce&(B==0)]=POST; q=ins&(np.abs(Y-ym)<.1)&((np.abs(np.abs(X-xm)-1.6)<.09)|(np.abs(X-xm)<.09))&(H>hw-.1)&(H<top-.2); B[q&(B==0)]=POST; g=ins&(np.minimum(np.abs(X-x0-.06),np.abs(X-x1+.06))<.08)&(H>=hw-.02)&(H<top-.2); B[g&(B==0)]=C(308); g=ins&(np.minimum(np.abs(Y-y0-.06),np.abs(Y-y1+.06))<.08)&(H>=hw-.02)&(H<top-.2); B[g&(B==0)]=C(308)
    for a in(6.6,10.9): B[(np.abs(X-a)<.05)&(np.abs(Y-y0+.28)<.05)&(H>7.1)&(H<7.3)]=C(0); B[(np.abs(X-a)<.11)&(np.abs(Y-y0+.28)<.11)&(H>6.86)&(H<=7.1)]=C(18,1,'#ffb347'); B[(np.abs(X-a)<.05)&(Y>y0-.3)&(Y<y0+.05)&(np.abs(H-7.16)<.05)]=C(0)
    z=np.nonzero(B[:,:,0])
    for i,j in zip(*z): B[i,j,0]=C(PAL[B[i,j,0]]['color'],a=1)
    save('huette',v)
def low_wall():
    v=Vol(16,-3.2,4.8,11.2,12.9,-.1,3.2); X,Y,H=np.broadcast_arrays(v.X,v.Y,v.H); x,h=X[:,0,:],H[:,0,:]; b,own=boulders(x+.4*(noise(x*1.5,0,h*1.5,41)-.5),h+.5*(noise(x*1.4,0,h*1.2,42)-.5),12,1.2,1.5); top=1.9+1.15*np.clip((x+1.)/5.5,0,1)+.7*(hsh(own,2)-.5)*0+.5*(noise(x*1.6,0,0,33)-.5)-1.0*np.clip((-2.3-x)/.9,0,1); f=11.78-.45*b**.6+.1*(noise(x*3,0,h*2,3)-.5); m=(Y>f[:,None,:])&(Y<12.75-.3*noise(X*2,H*2,0,5))&(H<top[:,None,:]); hol=(Y>12.0)&(Y<12.45)&(H<top[:,None,:]-.35)&(np.abs(X%.9-.45)>.08); c=stone(X,Y,H,b[:,None,:],own[:,None,:]); v.V[m&~hol]=c[m&~hol]; save('mauer',v)
def tower():                                       # derrick of round timber with a wheel, 4.9 m high
    v=Vol(16,-1.,1.4,-1.,1.,0,5.3); X,Y,H=np.broadcast_arrays(v.X,v.Y,v.H); B=v.V; r=.78-.115*H; leg=(np.abs(np.abs(X)-r)<.065)&(np.abs(np.abs(Y)-r)<.065)&(H<5.0); B[leg]=POST
    for h in np.arange(.1,5.,.8): ring=(np.abs(H-h-.0)<.05)&(np.maximum(np.abs(X),np.abs(Y))<r+.06)&(np.maximum(np.abs(X),np.abs(Y))>r-.07); B[ring]=C(86)
    for h in np.arange(.1,4.2,.8): t=((H-h)/.8*2-1)*r; ok=(H>h)&(H<h+.8); B[ok&(np.abs(np.abs(Y)-r)<.05)&(np.abs(X-t)<.075)&(B==0)]=C(308); B[ok&(np.abs(np.abs(X)-r)<.05)&(np.abs(Y-t)<.075)&(B==0)]=C(308)
    B[(np.abs(X)<.34)&(np.abs(Y)<.34)&(H>4.9)&(H<5.0)]=C(86); d=.45-np.maximum(np.abs(X),np.abs(Y)); B[(d>0)&(H>=5.0)&(H<5.0+.6*d+.05)]=C(335)
    a=np.hypot(X-.86,H-1.2)*1.; B[(np.abs(Y+.02)<.05)&(((a<.46)&(a>.36))|((a<.4)&((np.abs(X-.86)<.04)|(np.abs(H-1.2)<.04))))]=C(0); B[(X>.5)&(X<.95)&(np.abs(Y+.02)<.06)&(np.abs(H-1.2)<.07)]=C(0); save('derrick',v)
def wind():                                        # a wind wheel with 16 blades and its tail on a mast; it looks to the front
    v=Vol(20,-.9,.9,-.5,1.2,0,4.6); X,Y,H=np.broadcast_arrays(v.X,v.Y,v.H); B=v.V; B[(np.abs(X)<.05)&(np.abs(Y)<.05)&(H<3.75)]=C(72); r=np.hypot(X,H-3.7); an=np.arctan2(H-3.7,X)/(2*np.pi)*14; w=(np.abs(Y+.22)<.05); B[w&(r<.82)&(r>.2)&(np.abs(an-np.round(an))<.30)]=C(86); B[w&(np.abs(r-.5)<.035)]=C(423); B[w&(np.abs(r-.80)<.035)]=C(423); B[w&(r<.21)]=C(423); B[(np.abs(X)<.07)&(np.abs(H-3.7)<.07)&(Y>-.3)&(Y<.75)]=C(423); B[(np.abs(X)<.05)&(Y>.6)&(Y<1.15)&(np.abs(H-3.7)<.08+.30*(Y-.6)/.55)]=C(335); save('windrad',v)
if __name__=='__main__':
    face(); [fall(q) for q in range(3)]; body(); pump(); house(); low_wall(); tower(); wind(); names('fels.json')
