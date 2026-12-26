# The tall round posts of grey weathered wood that stand in the pond behind the channel, with iron caps, black chains and big grey lamps (pfahl, SP cells a metre). A bear climbs up the right one.
from boot import egg
from plan import *
GREY=[C(72),C(28),C(72),C(28),C(423)]; CRACK=C(308); CAP=C(8); CAP2=C(0); CHAIN=C(0); SHADE=C(72); SHADE2=C(8); INSIDE=C(18,.9,'#ffc27a'); BULB=C(18,1,'#ff9d2e'); ROPE=C(151); BEAR=[C(423),C(308),C(423)]; FUR=C(86)
#      x     y    top   radius
POSTS=[(-6.3,-.70,3.45,.16),(-3.0,.20,3.50,.14),(-.95,-.55,5.45,.24),(.55,.10,3.40,.15),(2.35,-.35,3.15,.14),(6.35,-.45,4.55,.22)]
if __name__=='__main__':
    v=Vol(SP,-7.3,7.2,-1.4,1.0,-.1,5.7); B=v.V
    for i,(x,y,t,r) in enumerate(POSTS):
        w=v.sub(x-r-.1,x+r+.1,y-r-.1,y+r+.1,-.1,t+.1); X,Y,H=np.broadcast_arrays(w.X-x,w.Y-y,w.H); d=np.hypot(X,Y); an=np.arctan2(Y,X); g=noise(an*7+50,H*.7,i,3); f=noise(an*13+90,H*1.2,i,4); split=np.abs(noise(an*2.2+20,H*.35,i,5)-.5)<.018+.008*(H>2)
        m=(d<r-.02*(f>.62))&(H<t); w.V[m]=pick(GREY,np.clip(.5*g+.5*f,0,.999))[m]; w.V[m&split&(d>r-.07)]=CRACK; w.V[m&(H<.18+.12*g)]=CRACK; w.V[(d<r+.035)&(H>=t-.09)&(H<t)]=CAP; w.V[(d<r+.05)&(H>=t-.02)&(H<t+.025)]=CAP2
        for h in(t*.62,t*.62-.35): w.V[(np.abs(X-.4*r)<.03)&(Y<0)&(d>r-.04)&(d<r+.03)&(np.abs(H-h)<.03)&(H<t)]=CAP
    def chain(a,b,ha,hb,sag):                      # links that lie flat and stand upright in turn, hanging in a bow
        (x0,y0,_,r0),(x1,y1,_,r1)=POSTS[a],POSTS[b]; l=np.hypot(x1-x0,y1-y0); u=((x1-x0)/l,(y1-y0)/l); n=60; P=[(x0+u[0]*(r0-.03+(l-r0-r1+.06)*t),y0+u[1]*(r0-.03+(l-r0-r1+.06)*t),ha+(hb-ha)*t-sag*4*t*(1-t)) for t in np.linspace(0,1,n)]; v.tube(P,.026,CHAIN,empty=True); q=0.
        for k in range(1,n):
            q+=np.hypot(P[k][0]-P[k-1][0],P[k][2]-P[k-1][2])
            if int(q/.10)%2: v.tube(P[k-1:k+1],.047,CHAIN,empty=True)
        for (x,y,t,r),h in((POSTS[a],ha),(POSTS[b],hb)): w=v.sub(x-r-.1,x+r+.1,y-r-.1,y+r+.1,h-.1,h+.1); m=np.broadcast_to((np.hypot(w.X-x,w.Y-y)<r+.045)&(np.abs(w.H-h)<.035),w.V.shape); w.V[m&((w.V==0)|(np.broadcast_to(np.hypot(w.X-x,w.Y-y)>r-.03,w.V.shape)))]=CHAIN
    chain(0,1,3.10,3.25,.75); chain(1,2,3.05,3.15,.42); chain(2,3,3.0,3.05,.35); chain(3,4,2.85,2.75,.40); chain(4,5,2.75,2.9,.62)
    def lamp(i,h,side,out,R):                      # a shade like a wide bell on a curved arm
        x,y,t,r=POSTS[i]; xc=x+side*(r+out); v.tube([(x+side*r*.5,y,h),(x+side*(r+out*.45),y,h+.10),(xc-side*.10,y,h+.05),(xc,y,h-.08),(xc,y,h-.2)],.035,CAP2); v.tube([(x+side*r*.8,y,h-.24),(x+side*(r+out*.4),y,h+.06)],.028,CAP2)
        w=v.sub(xc-R-.1,xc+R+.1,y-R-.1,y+R+.1,h-.72,h-.05); X,Y,H=np.broadcast_arrays(w.X-xc,w.Y-y,w.H-(h-.16)); d=np.hypot(X,Y); k=np.clip(-H/.34,0,1); ro=.09+(R-.09)*np.clip(k*1.25-.05,0,1)**.75; sh=(H<=0)&(H>-.34)&(d<ro); hol=(d<ro-.075)&(k>.22); w.V[sh&~hol]=SHADE; w.V[sh&~hol&(H<-.30)]=SHADE2; w.V[sh&~hol&(d<ro-.045)&(H>-.33)&(k>.3)]=INSIDE; w.V[(H>=-.02)&(H<.06)&(d<.10)]=SHADE2
        w.V[(d<.05)&(H<-.05)&(H>-.26)]=CAP2; q=min(.12,R*.36); w.V[X**2+Y**2+((H+.33)*.8)**2<q**2]=BULB
    lamp(2,5.0,-1,.95,.50); lamp(1,3.25,1,.62,.27); lamp(3,2.75,1,.62,.24)
    x,y,t,r=POSTS[2]; v.box(x+.02,x+.06,y-r-.03,y-r+.03,.2,4.7,ROPE); [v.box(x-.02,x+.10,y-r-.035,y-r+.03,h,h+.03,CAP2) for h in np.arange(.6,4.6,.8)]
    x,y,t,r=POSTS[4]; w=v.sub(x-.1,x+.7,y-.4,y+.5,2.1,3.1); X,Y,H=np.broadcast_arrays(w.X-x-.22,w.Y-y,w.H-2.6); d=np.hypot(Y,H); m=(np.abs(X)<.03)&((np.abs(d-.30)<.035)|(d<.30)&((np.abs(Y)<.025)|(np.abs(H)<.025))); w.V[m]=CAP2; v.box(x+.05,x+.26,y-.04,y+.04,2.56,2.64,CAP2)     # an iron wheel on its axle
    x,y,t,r=POSTS[5]; z=2.75; fur=lambda w,m:pick(BEAR,noise(w.X*16,w.Y*16,w.H*20,5)); bx=x-r-.14                      # the bear holds on to the left side of the post
    egg(v,bx,y,z+.36,.19,.21,.35,fur,True); egg(v,bx-.02,y,z+.80,.16,.16,.15,fur,True); egg(v,bx-.17,y,z+.77,.09,.075,.065,FUR,True); egg(v,bx-.24,y,z+.79,.035,.035,.03,CAP2)
    for q in(-1,1): egg(v,bx+.02,y+q*.12,z+.93,.05,.045,.055,fur,True); egg(v,bx-.14,y+q*.065,z+.85,.022,.022,.022,CAP2); v.tube([(bx,y+q*.17,z+.55),(bx+.16,y+q*.27,z+.72),(bx+.34,y+q*.22,z+.76)],.062,BEAR[0],empty=True); v.tube([(bx,y+q*.17,z+.12),(bx+.05,y+q*.28,z+.10),(bx+.27,y+q*.25,z-.06)],.072,BEAR[0],empty=True)
    v.box(x-.13,x+.13,y-r-.18,y-r+.04,1.35,1.95,CAP2); v.box(x-.10,x+.10,y-r-.20,y-r-.15,1.40,1.90,CAP)                  # loudspeaker
    save('pfahl',v)
