# The machine: kreuz.raw (a cross, 17 cells a metre), arm.raw (one of the four arms, 17), mitte.raw (the turning column in the middle, 17), sockel.raw (what stands still under it),
# arme-0 ... arme-<LIFT-1>.raw (all four arms in one build, 8.5 cells a metre, lifted a little more in each: the pictures of a film), ballon.raw (balloon with basket and its bent mast, 8.5)
from plan import *
SKY=C(9); SKY2=C(323); SKY3=C(151); CLOUD=C(15); STEEL=C(71); DARK=C(8); BLACK=C(0); GREY=C(72); LAMP=C(18,.9,BULB); YEL=C(226); RUST=C(484)
LIFT=9; PV=(1.05,.95); HUBZ=CR1                     # the axis about which an arm is lifted (metres from the middle, height); height of its outer end
L0=np.hypot(R0-PV[0],HUBZ-PV[1]); A0=np.arctan2(HUBZ-PV[1],R0-PV[0]); RMIN=6.15; A1=np.arccos((RMIN-PV[0])/L0)
def lifted(k):                                      # k from 0 (down) to 1 (up): angle, distance of the cross from the middle, how much higher it is
    a=A0+(A1-A0)*k; return a-A0,PV[0]+L0*np.cos(a),PV[1]+L0*np.sin(a)-HUBZ
def sky(a,b,c):                                     # the paint: light blue with white clouds
    n=.6*noise(a*1.5,b*1.5,c*2.4,1)+.3*noise(a*3.3,b*3.3,c*5,2)+.1*noise(a*8,b*8,c*9,3); return np.where(n>.585,CLOUD,np.where(n>.535,SKY2,SKY))
def arm_part(v,X,Y,H,al,fine):                      # one arm along +x; X, Y, H: metres; al: angle by which it is lifted
    c,s=np.cos(al),np.sin(al); u=(X-PV[0])*c+(H-PV[1])*s+PV[0]; w=-(X-PV[0])*s+(H-PV[1])*c+PV[1]; ay=np.abs(Y); col=sky(u,Y+7,w); dr,dh=lifted(al/(A1-A0) if A1>A0 else 0)[1:]; q=np.hypot(X-dr,Y); h=H-dh; t=.045 if fine else .13
    # the beam from the hub inwards, higher towards the middle, with the ear for the cylinder. Its underside climbs too: a cross stays level, so a lifted beam must not come down on its inner end
    top=np.interp(u.ravel() if u.ndim==1 else u,[2.6,2.9,3.15,3.5,3.75,5.2,R0],[3.75,4.45,4.62,4.60,4.36,4.12,4.02]); bot=np.interp(u,[2.6,3.1,3.5,R0-.45,R0],[3.95,4.07,4.05,3.46,3.44]); beam=(u>2.62)&(u<R0)&(w<top)&(w>bot)&(ay<.24); v.put(beam,col)
    ear=(u>2.45)&(u<3.35)&(w>4.0)&(np.hypot(u-2.95,w-4.28)<.40)&(ay<.30); v.put(ear&(np.hypot(u-2.85,w-4.30)>.09),SKY); v.put((np.hypot(u-2.85,w-4.30)<.09)&(ay<.34),DARK)
    # two struts down to the axis near the ground; they meet the beam further in than the cross and its planes come (3.49 m from the middle)
    for a,b in(((2.95,3.98),(PV[0],PV[1])),((2.62,4.15),(PV[0],PV[1]+.05))):
        d=np.hypot(a[0]-b[0],a[1]-b[1]); ex,ez=(b[0]-a[0])/d,(b[1]-a[1])/d; p=(u-a[0])*ex+(w-a[1])*ez; r=np.abs(-(u-a[0])*ez+(w-a[1])*ex); wd=.27-.05*np.clip(p/d,0,1); v.put((p>-.15)&(p<d)&(r<wd*(1 if fine else 1.1))&(ay>.26)&(ay<.52),col,True) if b[1]==PV[1] else v.put((p>-.1)&(p<d)&(r<.17)&(ay<.27),col,True)
    v.put((np.hypot(u-2.98,w-4.02)<.27)&(ay<.53),col,True); v.put((np.hypot(u-PV[0],w-PV[1])<.24)&(ay<.60),SKY); v.put((np.hypot(u-PV[0],w-PV[1])<.12)&(ay<.68),DARK)
    # the drum over the cross, the grey motor on it
    v.put((q<.52)&(h>HUBZ+.02)&(h<4.05),np.where((h>4.0)|(h<HUBZ+.10),SKY,col)); v.put((q<.60)&(h>HUBZ+.02)&(h<HUBZ+.10),SKY); v.put((q<.57)&(h>3.98)&(h<4.05),SKY); v.put((q<.26)&(h>=HUBZ)&(h<HUBZ+.06),STEEL)
    an=np.arctan2(Y,X-dr); rib=np.floor(an*(18 if fine else 8)/np.pi)%2<1; v.put((q<.23)&(h>4.05)&(h<4.50)&((q<.19)|rib),np.where((q>.19),GREY,DARK)); v.put((q<.24)&(h>4.50)&(h<4.60),GREY); v.put((q<.23)&(h>4.60)&(h<4.80),DARK); v.put((q<.20)&(h>4.80)&(h<4.84),GREY); v.put((q<.21)&(h>4.63)&(h<4.66),GREY)
    if fine: v.put((np.hypot(X-dr-.02,Y+.30)<.05)&(h>4.05)&(h<4.42),STEEL); v.put((np.hypot(X-dr-.02,Y+.30)<.065)&(h>4.40)&(h<4.62),YEL)
    # the cylinder that pulls the ear towards the middle
    e=(PV[0]+(2.85-PV[0])*c-(4.30-PV[1])*s,PV[1]+(2.85-PV[0])*s+(4.30-PV[1])*c); m=(.48,3.86); return e,m
def cylinder(v,e,m,R=lambda x,y:(x,y),r=.07):
    P=lambda k:(*R(m[0]+(e[0]-m[0])*k,0),m[1]+(e[1]-m[1])*k); v.tube([P(.0),P(.62)],r*1.35,SKY); v.tube([P(.55),P(1.)],r,STEEL)
def arm():
    v=Vol(U,8/17,124/17,-12/17,12/17,.70,4.85); e,m=arm_part(v,v.X,v.Y,v.H,0.,True); cylinder(v,e,m); return v
def arme(k):
    S=8.5; n=62/8.5; v=Vol(S,-n,n,-n,n,.70,6.95); al=lifted(k/(LIFT-1))[0]
    for q in range(4):                              # each quarter is turned back into the arm along +x
        c,s=[(1,0),(0,1),(-1,0),(0,-1)][q]; X,Y=v.X*c+v.Y*s,-v.X*s+v.Y*c; X,Y,H=np.broadcast_arrays(X,Y,v.H); w=Vol(S,-n,n,-n,n,.70,6.95); m=(X>.3)&(np.abs(Y)<.9); f=Flat(X[m],Y[m],H[m]); e,p=arm_part(f,f.X,f.Y,f.H,al,False); w.V[m]=f.V; cylinder(w,e,p,lambda x,y:(x*c,x*s),.09); v.V[(w.V>0)&(v.V==0)]=w.V[(w.V>0)&(v.V==0)]
    return v
class Flat:                                         # the same for a list of cells
    def __init__(s,X,Y,H): s.X,s.Y,s.H=X,Y,H; s.V=np.zeros(X.shape,np.uint8)
    def put(s,m,c,empty=False):
        m=np.broadcast_to(m,s.V.shape)
        if empty: m=m&(s.V==0)
        s.V[m]=c if np.ndim(c)==0 else np.broadcast_to(c,s.V.shape)[m]
def kreuz():                                        # four beams that get narrower, a round bearing at each end; white and light blue, small lamps underneath
    n=(45+8)/17; v=Vol(U,-n,n,-n,n,CR0-.16,CR1); X,Y,H=v.X,v.Y,v.H; ax,ay=np.abs(X),np.abs(Y); a=np.maximum(ax,ay); b=np.minimum(ax,ay); q=np.hypot(X,Y)
    w=np.interp(a,[0,.5,RC],[.27,.25,.19]); beam=(b<w)&(a<RC)&(H>CR0+.10)&(H<CR1-.09); v.put(beam,SKY); v.put((b<w+.03)&(a<RC)&(H>CR0+.10)&(H<CR0+.15),SKY)
    v.put((a+b<.95)&(a<.62)&(H>CR0+.02)&(H<CR1-.03),SKY); v.put((a<.36)&(H>CR0-.16)&(H<CR0+.05),SKY3); v.put((q<.44)&(H>CR1-.08),SKY); v.put((q<.26)&(H>CR1-.06),STEEL)
    for x,y in((RC,0),(-RC,0),(0,RC),(0,-RC)):
        r=np.hypot(X-x,Y-y); v.put((r<.40)&(H>CR0)&(H<CR1-.09),SKY); v.put((r<.455)&(H>CR0+.0)&(H<CR0+.07),SKY); v.put((r<.455)&(H>CR0+.13)&(H<CR0+.19),SKY); v.put((r<.34)&(H>CR1-.12)&(H<CR1-.045),SKY)
        k=np.arctan2(Y-y,X-x); v.put((r>.36)&(r<.40)&(np.floor(k*10/np.pi)%2<1)&(H>CR0+.20)&(H<CR0+.24),SKY3)
        ux,uy=np.sign(x),np.sign(y); p,o=X*ux+Y*uy,X*uy+Y*ux; v.put((np.abs(o)<.035)&(np.abs(p-RC-.16)<.09)&(H>CR1-.10)&(H<CR1),SKY)                              # an ear to lift it by
        for d in(1.05,1.62): v.put((np.abs(p-d)<.06)&(np.abs(o)<.06)&(H>CR0+.055)&(H<CR0+.10),LAMP)
        v.put((np.abs(p-.78)<.07)&(np.abs(o)<.33)&(H>CR1-.17)&(H<CR1-.05),SKY); v.put((np.abs(p-.78)<.10)&(np.abs(np.abs(o)-.29)<.05)&(H>CR1-.13)&(H<CR1-.08),STEEL)
    return v
def mitte():                                        # turns with the arms: column, four pairs of cheeks that hold the arms, the ring on top that the cylinders push against
    n=1.0; v=Vol(U,-n,n,-n,n,.45,4.2); X,Y,H=v.X,v.Y,v.H; q=np.hypot(X,Y); v.put((q<.98)&(H<.60),SKY); k=np.arctan2(Y,X); v.put((q>.86)&(q<.93)&(np.floor(k*14/np.pi)%2<1)&(H>.59)&(H<.64),STEEL)
    v.put((q<np.interp(H,[.6,1.3,3.4],[.56,.46,.42]))&(q>.26)&(H<3.7),sky(X+20,Y+20,H)); v.put((q<.40)&(H>.6)&(H<3.7)&(np.floor((H-.6)*8.5)%8<1),SKY); v.put((q<.52)&(H>3.62)&(H<3.72),SKY); v.put((q<.50)&(H>4.02)&(H<4.12),SKY); v.put((q<.34)&(H>3.7)&(H<4.05),SKY3); v.put((q<.20)&(H>4.1),STEEL)
    for x,y in((1,0),(-1,0),(0,1),(0,-1)):
        p,o=X*x+Y*y,np.abs(X*y+Y*x); v.put((p>.3)&(p<.44)&(o<.2)&(H>3.70)&(H<4.02),SKY)
    return v
def sockel():                                       # a grey base of concrete, the round bearing
    n=1.5; v=Vol(U,-n,n,-n,n,0,.45); q=np.hypot(v.X,v.Y); v.put((q<1.5)&(v.H<.20),C(71)); v.put((q<1.34)&(v.H<.36),C(503)); v.put((q<1.02)&(v.H>.33),GREY); return v
def ballon():                                       # stands behind the ride: a green mast that bends over the middle; the balloon and its basket hang there
    S=8.5; W=20/8.5; v=Vol(S,-W,108/8.5,-W,W,0,15.0); X,Y,H=v.X,v.Y,v.H; q=np.hypot(X,Y); GR=C(288); BA=[C(371),C(84)]; B0=6.05
    P=[(12.25,0,0),(12.2,0,3.2),(11.6,0,6.3),(10.3,0,8.9),(8.0,0,10.8),(5.2,0,11.7),(1.2,0,11.7)]
    from_=[np.array(p,float) for p in P]; pts=[]
    for i in range(len(P)-1):
        a,b,c,d=from_[max(0,i-1)],from_[i],from_[i+1],from_[min(len(P)-1,i+2)]
        for t in np.linspace(0,1,7)[:-1]: pts.append(tuple(.5*((2*b)+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3)))
    v.tube(pts+[P[-1]],.20,GR); v.put((np.hypot(X-12.25,Y)<.36)&(H<.12),C(72))
    k=np.arctan2(Y,X); g=np.floor((k+np.pi)/(2*np.pi)*12).astype(int); r=np.interp(H,[8.0,8.15,8.6,9.4,10.4,11.6,12.7,13.6,14.2,14.55,14.7],[.55,.60,1.05,1.65,2.12,2.32,2.24,1.80,1.2,.7,.2]); m=(H>8.0)&(H<14.7)&(q<r); inner=(q<r-.30)&(H<14.2)&~(np.abs(H-11.7)<.13); stripe=np.where(g%2==0,C(4),C(15)); stripe=np.where((H>11.1)&(H<12.3),np.where((H>11.25)&(H<12.15),C(1),C(14)),stripe); st=(np.abs(((k+np.pi)/(2*np.pi)*12)%1-.5)*(2*np.pi*r/12)/.24+np.abs(H-11.7)/.24)<1; v.put(m&~inner,np.where(st&(H>11.25)&(H<12.15),C(15),stripe))
    v.put((q<.52)&(H>8.0)&(H<8.10),C(8))
    for x in(-.42,.42):
        for y in(-.42,.42): v.box(x-.05,x+.05,y-.05,y+.05,B0+.95,8.02,C(70))
    a=np.maximum(np.abs(X),np.abs(Y)); bq=(np.abs(X)**3+np.abs(Y)**3)**(1/3); weave=np.where((np.floor(X*S)+np.floor(Y*S)+np.floor(H*S*2.5/2))%2<1,BA[0],BA[1]); v.put((bq<.80)&(bq>.58)&(H>B0)&(H<B0+1.0),weave); v.put((bq<.80)&(H>B0)&(H<B0+.13),weave); v.put((bq<.88)&(bq>.55)&(H>B0+.95)&(H<B0+1.09),C(70)); v.put((bq<.86)&(H>B0)&(H<B0+.05),C(70))
    v.put((np.abs(X)<.18)&(np.abs(Y)<.18)&(H>B0+1.75)&(H<B0+1.97),STEEL); v.box(-.52,.52,-.06,.06,B0+1.72,B0+1.80,C(70)); v.put((np.abs(X)<.42)&(np.abs(np.abs(Y)-.42)<.06)&(np.abs(H-B0-1.74)<.05),C(70)); v.put((np.abs(Y)<.42)&(np.abs(np.abs(X)-.42)<.06)&(np.abs(H-B0-1.79)<.05),C(70)); return v
if __name__=='__main__':
    save('kreuz',kreuz()); save('arm',arm()); save('mitte',mitte()); save('sockel',sockel())
    for k in range(LIFT): save('arme-%d'%k,arme(k))
    save('ballon',ballon()); names('maschine.json')
    print('lift: degrees',round(np.degrees(A0),1),'to',round(np.degrees(A1),1),[tuple(round(float(q),2) for q in lifted(k/(LIFT-1))) for k in range(LIFT)])
    json.dump(dict(R0=R0,RC=RC,PV=PV,L0=L0,A0=A0,A1=A1,HUBZ=HUBZ,LIFT=LIFT),open('masse.json','w'))
