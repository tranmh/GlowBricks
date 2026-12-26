# The swings: 16 on the outer circle, every other one for two, and 8 on the inner circle: 24 swings with 32 seats. swings() draws them into a volume, hanging straight or flying out; riders() draws who sits in them.
# Run as a script: film-00 to film-12 (17 cells a metre, from hanging to fully out, with riders). The hanging ones at full scale are drawn by pilz.py.
# A swing is described in its own directions: u the way it flies, v outwards, w up along the chains, from the point where it hangs. It leans outwards about u, so v and w turn with it.
from plan import *
RED=C(4); RED2=C(320); SILVER=C(151); STEEL=C(71); CH=(C(71),C(72)); BLACK=C(0); IRON=C(8)
SEATS=[(2*np.pi*k/16,RP,k%2==0) for k in range(16)]+[(2*np.pi*(k+.25)/8,RI,False) for k in range(8)]      # angle, circle, for two?
W1,W2=.25,.47                                      # half the width of a seat, of a seat for two
def leans(k):                                      # k: 0 hanging, 1 fully out -> lean of the outer and of the inner circle: both turn equally fast, so tan(lean) grows with the distance from the axis
    a=np.radians(LEAN)*k; q=np.tan(a)/(RP+LS*np.sin(a)); b=a
    for _ in range(80): b=np.arctan(q*(RI+LS*np.sin(b)))
    return a,b
def line(v,p,q,c,w=1,t=2,empty=False):             # cells along a line in metres, one axis a step, t layers thick, so that the bricks overlap. c: a colour or two that take turns
    k=np.array([v.S,v.S,v.HS]); o=np.array(v.o); p=(np.array(p)-o)*k; q=(np.array(q)-o)*k; n=int(np.abs(q-p).max()*2)+2; T=np.floor(p+(q-p)*np.linspace(0,1,n)[:,None]).astype(int); cur=T[0].copy(); B=v.V; lo=(w-1)//2
    def dot():
        i,j,z=cur
        for y in range(z,z+t):
            if 0<=y<B.shape[2]:
                b=B[i-lo:i-lo+w,j-lo:j-lo+w,y]; col=c if np.ndim(c)==0 else c[(y//4)%2]
                if empty: b[b==0]=col
                else: b[:]=col
    dot()
    for g in T:
        for a in(2,0,1):
            while cur[a]!=g[a]: cur[a]+=np.sign(g[a]-cur[a]); dot()
class Local:                                       # the part of a volume around a swing, in the directions of the swing
    def __init__(s,v,ang,rp,lean,hp=HP):
        s.v,s.ang,s.rp,s.lean,s.hp=v,ang,rp,lean,hp; s.ca,s.sa,s.cl,s.sl=np.cos(ang),np.sin(ang),np.cos(lean),np.sin(lean)
    def out(s,u,v,w): r=s.rp+v*s.cl-w*s.sl; h=s.hp+v*s.sl+w*s.cl; return np.array([r*s.ca-u*s.sa,r*s.sa+u*s.ca,h])
    def near(s,lo,hi):                             # the cells whose u, v, w may lie in the box
        P=np.array([s.out(a,b,c) for a in(lo[0],hi[0]) for b in(lo[1],hi[1]) for c in(lo[2],hi[2])]); a,b=P.min(0)-.06,P.max(0)+.06; w=s.v.sub(a[0],b[0],a[1],b[1],a[2],b[2]); r=w.X*s.ca+w.Y*s.sa-s.rp; h=w.H-s.hp; u=-w.X*s.sa+w.Y*s.ca; return w.V,u+0*h,r*s.cl+h*s.sl,-r*s.sl+h*s.cl
    def fill(s,V,m,c,empty):
        if empty: m=m&(V==0)
        V[m]=c
    def box(s,u0,u1,v0,v1,w0,w1,c,empty=False):    # at least one cell thick
        e=.52/s.v.S; g=lambda a,b:(a,b) if b-a>2*e else ((a+b)/2-e,(a+b)/2+e); (u0,u1),(v0,v1),(w0,w1)=g(u0,u1),g(v0,v1),g(w0,w1); V,u,v,w=s.near((u0,v0,w0),(u1,v1,w1)); s.fill(V,(u>u0)&(u<u1)&(v>v0)&(v<v1)&(w>w0)&(w<w1),c,empty)
    def egg(s,p,r,c,empty=False,keep=None):        # keep: a test of the place in the egg, -1 to 1
        r=[max(q,.62/s.v.S) for q in r]; V,u,v,w=s.near([a-b for a,b in zip(p,r)],[a+b for a,b in zip(p,r)]); a,b,k=(u-p[0])/r[0],(v-p[1])/r[1],(w-p[2])/r[2]; m=a*a+b*b+k*k<1
        if keep: m=m&keep(a,b,k)
        s.fill(V,m,c,empty)
    def limb(s,p,q,r,c,empty=False):
        r=max(r,.62/s.v.S); p,q=np.array(p,float),np.array(q,float); V,u,v,w=s.near(np.minimum(p,q)-r,np.maximum(p,q)+r); d=q-p; t=np.clip(((u-p[0])*d[0]+(v-p[1])*d[1]+(w-p[2])*d[2])/max(d@d,1e-9),0,1); s.fill(V,(u-p[0]-t*d[0])**2+(v-p[1]-t*d[1])**2+(w-p[2]-t*d[2])**2<r*r,c,empty)
def swings(v,k=0.,only=None):
    lo_,li=leans(k); fine=v.S>=25
    for i,(ang,rp,two) in enumerate(SEATS):
        if only is not None and i!=only: continue
        s=Local(v,ang,rp,li if rp==RI else lo_); hw=W2 if two else W1; b=-LS; top=.30 if two else .13; X=lambda *a:s.out(*a)
        s.box(-.25,.23,-hw,hw,b-.055,b,RED); s.box(-.29,-.235,-hw,hw,b-.03,b+.44,RED)                          # pan and back
        for q in(-1,1): s.box(-.27,.16,*sorted((q*(hw-.03),q*(hw+.012))),b-.03,b+.17,RED)                      # the sides
        if fine:
            for w in(.10,.22,.34): s.box(-.315,-.285,-hw+.03,hw-.03,b+w,b+w+.03,SILVER)                        # bands on the back, as in the photo
            s.box(-.27,.23,-hw+.02,hw-.02,b-.085,b-.05,IRON)
        for q in(-1,1):                            # the frame of tubes: arm rests, posts, skids below the seat
            y=q*(hw+.03)
            for P in([(-.27,y,b+.30),(.27,y,b+.30)],[(-.27,y,b-.06),(-.27,y,b+.46)],[(.20,y,b-.06),(.20,y,b+.30)],[(-.27,y,b-.06),(.27,y,b-.06)]): line(v,X(*P[0]),X(*P[1]),SILVER,2 if fine else 1,3 if fine else 2)
        for a,w in((-.27,.45),(.27,.30),(-.27,-.06),(.24,-.06)): line(v,X(a,-hw-.03,b+w),X(a,hw+.03,b+w),SILVER,2 if fine else 1,3 if fine else 2)   # back, lap bar, under the seat
        if two: s.box(-.24,.10,-.02,.02,b,b+.15,RED2)
        m=1.12                                     # the chains: two from each end of the short bar on which the swing hangs, held apart by a frame over the heads
        for q in(-1,1):
            for f in(-1,1): e=max(.03,1.01/v.S); P=X(f*e,q*top,-.03); M=X(f*.17,q*(hw*.86),b+m); Q=X(-.27 if f<0 else .20,q*(hw+.03),b+(.46 if f<0 else .31)); line(v,Q,M,CH); line(v,M,P,CH)
            line(v,X(-.17,q*hw*.86,b+m),X(.17,q*hw*.86,b+m),STEEL,1,3)
        for f in(-1,1): line(v,X(f*.17,-hw*.86,b+m),X(f*.17,hw*.86,b+m),STEEL,1,3)
        for f in(-1,1): line(v,X(f*.03,-top,-.04),X(f*.03,top,-.04),IRON,2,3)
        line(v,X(0,-top,-.02),X(0,top,-.02),IRON,2,4)
COAT=[1,272,4,0,2,25,14,3,15,320,28,379]; PANT=[272,0,272,8,379,1]; SKIN=[78,78,371,422,78]; HAIR=[308,70,19,0]; HATS=[4,15,14,1,5,3]
GUESTS=[]; r_=np.random.default_rng(2006)          # swing, place across, size, coat, trousers, skin, hair, hat, arms (0 at the bar, 1 one up, 2 both up), scarf
for i,(ang,rp,two) in enumerate(SEATS):
    for v0 in((-.225,.225) if two else (0,)):
        g=[i,v0,float(r_.uniform(.70,.80) if two and v0<0 and i%4==0 else r_.uniform(.94,1.04)),*(int(r_.choice(l)) for l in(COAT,PANT,SKIN,HAIR)),int(r_.choice(HATS)) if r_.random()<.55 else None,int(r_.choice([0,0,0,1,2])),int(r_.choice([4,14,15])) if r_.random()<.4 else None]
        if i not in(3,9,14,18,21): GUESTS.append(g)
def riders(v,k=0.,empty=True,only=None):
    lo_,li=leans(k)
    for i,v0,z,coat,pant,skin,hair,hat,arms,scarf in GUESTS:
        if only is not None and i!=only: continue
        ang,rp,two=SEATS[i]; s=Local(v,ang,rp,li if rp==RI else lo_); b=-LS; coat,pant,skin,hair=[C(q) for q in(coat,pant,skin,hair)]; e=dict(empty=empty); P=lambda u,y,w:(u*z-.02,v0+y*z,b+w*z); fine=v.S>=25
        for q in(-1,1):
            s.limb(P(-.10,q*.09,.10),P(.36,q*.10,.11),.082*z,pant,**e); s.limb(P(.37,q*.10,.10),P(.42,q*.10,-.30),.066*z,pant,**e); s.box(.34*z-.02,.60*z-.02,*sorted((v0+q*.04*z,v0+q*.155*z)),b-.45*z,b-.27*z,BLACK,**e)
        s.box(-.19*z-.02,.05*z-.02,v0-.17*z,v0+.17*z,b+.005,b+.12*z,pant,**e); s.egg(P(-.07,0,.32),(.155*z,.215*z,.33*z),coat,**e); s.box(-.17*z-.02,.03*z-.02,v0-.19*z,v0+.19*z,b+.12*z,b+.50*z,coat,**e)
        for q in(-1,1):
            A=P(-.07,q*.20,.50); up=arms==2 or arms==1 and q>0; E,H=(P(-.02,q*.30,.72),P(.02,q*.33,.96)) if up else (P(.08,q*.23,.30),P(.27,q*.18,.33)); s.limb(A,E,.058*z,coat,**e); s.limb(E,H,.050*z,coat,**e); s.egg(H,(.05*z,.05*z,.055*z),skin,**e)
        s.limb(P(-.05,0,.55),P(-.05,0,.66),.055*z,skin,**e); s.egg(P(-.04,0,.74),(.112*z,.105*z,.135*z),skin,**e)
        o={}; s.egg(P(-.05,0,.755),(.128*z,.122*z,.145*z),hair,keep=lambda a,c,d:(a<.12)&(d>-.75)|(d>.52)&(a<.9),**o)
        if fine:
            for q in(-1,1): s.box(.055*z-.02,.082*z-.02,*sorted((v0+q*.028*z,v0+q*.058*z)),b+.745*z,b+.785*z,BLACK)
            s.box(.055*z-.02,.075*z-.02,v0-.03*z,v0+.03*z,b+.665*z,b+.69*z,RED2)
        if hat is not None: s.egg(P(-.045,0,.80),(.138*z,.130*z,.125*z),C(hat),keep=lambda a,c,d:d>-.05); s.egg(P(-.045,0,.94),(.045*z,.045*z,.045*z),C(15))
        if scarf is not None: s.egg(P(-.05,0,.61),(.115*z,.115*z,.055*z),C(scarf)); s.box(.03*z,.07*z,v0+.02*z,v0+.09*z,b+.36*z,b+.60*z,C(scarf))
def crop(v,a=0):                                   # without empty layers and columns
    B=v.V; q=[np.where(B.any(tuple(x for x in range(3) if x!=k)))[0] for k in range(3)]; v.V=B[q[0][0]:q[0][-1]+1,q[1][0]:q[1][-1]+1,q[2][0]:q[2][-1]+1]; v.o=tuple(o+c[0]/s for o,c,s in zip(v.o,q,(v.S,v.S,v.HS))); return v
def hung(v,h):                                     # the short bars rest on the cap, which is another volume: their top layer gets the mark a
    m=np.broadcast_to(v.H>h,v.V.shape)&(v.V>0)
    for i in np.unique(v.V[m]): p=PAL[i]; v.V[m&(v.V==i)]=C(p['color'],a=1)
if __name__=='__main__':
    a=leans(1.)[0]; print('lean at full speed, outer and inner circle',np.degrees(leans(1.)).round(1),'outer seats',round(RP+LS*np.sin(a),2),'m from the axis')
    for name,S,k in[('film-%02d'%i,SK,i/(STEPS-1)) for i in range(STEPS)]:
        n=2*int(np.ceil(7.3*S))/2/S; many=0
        for i in range(len(SEATS)): t=Vol(S,-n,n,-n,n,.1,6.1); swings(t,k,i); riders(t,k,True,i); many=many+(t.V>0).astype(np.uint8)      # does any swing with its riders touch another one?
        rr=np.hypot(t.X,t.Y)[:,:,0]; m=many[:,:,:int((HP-.4-.1)*t.HS)].any(2); print(name,'cells that two swings share',int((many>1).sum()),'| nearest to and farthest from the axis',round(float(rr[m].min()),2),round(float(rr[m].max()),2),'m | lowest',round(np.where(many.any((0,1)))[0][0]/t.HS+.1,2),'m'); assert not (many>1).any()
        v=Vol(S,-n,n,-n,n,.1,6.1); swings(v,k); riders(v,k); hung(v,HP-.02); crop(v); save(name,v)
    json.dump(dict(steps=STEPS,lean=[float(np.degrees(leans(i/(STEPS-1))[0])) for i in range(STEPS)],guests=len(GUESTS),swings=len(SEATS),seats=sum(1+s[2] for s in SEATS)),open('schaukel-masse.json','w')); print('riders',len(GUESTS)); names('schaukel.json')
