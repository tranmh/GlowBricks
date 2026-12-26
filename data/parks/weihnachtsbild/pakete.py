# The parcels under the tree: pakete, 110 cells a metre. White paper with coloured patterns, ribbons that go round, bows. The boxes stand in BOXES in plan.py.
from plan import *
x0,x1=min(b[0] for b in BOXES)-.02,max(b[1] for b in BOXES)+.02; y0,y1=min(b[2] for b in BOXES)-.02,max(b[3] for b in BOXES)+.02; v=Vol(SP,x0,x1,y0,y1,0,.86); V=v.V; S=SP; rr=np.random.default_rng(9)
WHITE=C(15); PALE=C(151); RED=C(4); RED2=C(320); GOLD=C(19); SILVER=C(71); INNER=C(503); BLUE=C(1); LIGHT=C(73); GREEN=C(2); PINK=C(100); YEL=C(191); NAVY=C(272)
def confetti(u,w,n):                               # small curls and dots in many colours
    g=.040; a,b=np.floor(u/g),np.floor(w/g); x,y=u/g-a-.5,w/g-b-.5; k=hsh(a.astype(int)+40,b.astype(int)+40,n); t=k*6.28; x2,y2=x*np.cos(t)+y*np.sin(t),-x*np.sin(t)+y*np.cos(t); c=pick([RED,LIGHT,YEL,PINK,GREEN,BLUE],hsh(a.astype(int)+40,b.astype(int)+40,n+1)); return np.where((np.abs(y2-.16*np.sin(x2*9))<.11)&(np.abs(x2)<.36),c,np.where(np.hypot(x-.36,y+.34)<.10,LIGHT,WHITE))
def stars(u,w,n,col=RED,ground=WHITE,g=.062):
    a=np.floor(w/g); o=.5*(a%2); b=np.floor(u/g+o); x,y=u/g+o-b-.5,w/g-a-.5; q=np.hypot(x,y); f=np.arctan2(x,y); return np.where(q<.20+.17*np.cos(5*f),col,np.where(np.hypot(np.abs(x)-.5,np.abs(y)-.5)<.07,GOLD if ground==WHITE else WHITE,ground))
def flakes(u,w,n): 
    g=.07; a=np.floor(w/g); o=.5*(a%2); b=np.floor(u/g+o); x,y=u/g+o-b-.5,w/g-a-.5; q=np.hypot(x,y); f=np.arctan2(x,y); k=np.abs(np.sin(3*f)); return np.where((q<.40)&((q*k<.055)|(np.abs(q-.25)<.04)&(k<.5)),WHITE,LIGHT)
def bands(u,w,n): k=np.floor((u+w)/.022)%4; return np.where(k==0,RED,np.where(k==2,GOLD,WHITE))
PAPER=[(lambda u,w,n:stars(u,w,n,GREEN),RED),(confetti,RED),(lambda u,w,n:stars(u,w,n,LIGHT),RED),(lambda u,w,n:stars(u,w,n,WHITE,RED),WHITE),(confetti,LIGHT),(flakes,WHITE),(bands,RED)]
for n,((a,b,c,d,h0,h1),(paper,rib)) in enumerate(zip(BOXES,PAPER)):
    w=v.sub((a,c,h0),(b,d,h1)); s=w.V.shape; X,Y,H=np.broadcast_arrays(w.X,w.Y,w.H); e=1/S; dx=np.minimum(X-a,b-X); dy=np.minimum(Y-c,d-Y); dz=h1-H; mx,my=(a+b)/2,(c+d)/2
    side=np.where(dy<=dx,paper(X-a,H-h0+.01,n),paper(Y-c+.3,H-h0+.01,n)); top=paper(X-a,Y-c+.01,n); face=np.where(dz<np.minimum(dx,dy)*1.0,top,side); col=np.where((np.minimum(np.minimum(dx,dy),dz)<e*.6+e*2*(np.floor(H*S*2.5)%6<3))|(dz<2.4*e*.4*2),face,INNER)
    r1,r2=np.abs(X-mx)<.017,np.abs(Y-my)<.017; near=(np.minimum(dx,dy)<3*e)|(dz<4*e*.4*2); edge=(np.abs(np.abs(X-mx)-.0135)<.0042)&r1|(np.abs(np.abs(Y-my)-.0135)<.0042)&r2; dark=RED2 if rib==RED else SILVER; col=np.where(near&(r1|r2),np.where(edge,dark,rib),col); w.V[...]=col
    if n in(0,1,3): continue                       # something stands on it: no bow
    for s_ in(-1,1):                               # a bow: two loops, two ends, a knot
        L=[(mx+s_*.055*np.sin(t)*(1.15),my-.006+.012*np.sin(t),h1+.030-.030*np.cos(t)+.012*np.sin(t)) for t in np.linspace(0,np.pi*1.0,9)]; L=[(mx,my,h1+.012)]+[(mx+s_*.080*np.sin(t),my+.010*np.cos(t*1.0),h1+.036-.026*np.cos(t)) for t in np.linspace(.35,np.pi-.15,10)]+[(mx,my,h1+.034)]
        for o in(-.012,0,.012): v.rod([(p[0],p[1]+o,p[2]) for p in L],.0070,rib if o else dark)
        v.rod([(mx,my-.004,h1+.012),(mx+s_*.050,my-.045,h1+.008),(mx+s_*.074,my-.075,h1+.007)],[.010,.011,.0095],rib,only=lambda w:w.H>h1); v.rod([(mx,my-.010,h1+.006),(mx,my-.010,h1+.034)],.0145,dark)
B=np.argwhere(V>0); print('reaches',B.min(0),B.max(0),V.shape); save('pakete',v); names('pakete')
