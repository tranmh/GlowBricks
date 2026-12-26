# The room, 20 cells a metre and drawn ten times as large, or 50 and four times: boden (wooden floor), wand (wall behind with the hole for the window), seite, vorn (plain walls), fenster (frame, sill), vorhang (two curtains, rail), schirm (the black screen), bank (a long white cupboard below it)
from plan import *
WHITE=C(15); GREY=C(151); X0,X1,Y0,Y1,HR=-3.2,3.2,-2.9,1.6,2.62; WIN=(-2.04,-.86,.90,2.24)        # window: x, h
r=np.random.default_rng(3)
f=Vol(20,X0,X1,Y0,Y1,0,.08); n=f.V.shape; WOOD=[C(84),C(84),C(371),C(84),C(92)]
f.V[:,:,:2]=C(423)
for j in range(0,n[1],3):                          # planks run from left to right
    i=-int(r.integers(4,30))
    while i<n[0]: l=int(r.integers(26,52)); f.V[max(0,i):max(0,i+l),j:j+3,2:4]=WOOD[int(r.integers(5))]; i+=l
f.o=(X0,Y0,-.08); save('boden',f)
def wall(name,x0,x1,y0,y1,hole=None):
    w=Vol(20,x0,x1,y0,y1,0,HR); w.V[:]=WHITE
    if hole: w.box(hole[0],hole[1],y0,y1,hole[2],hole[3],0)
    save(name,w)
wall('wand',X0,X1,Y1,Y1+.15,(WIN[0]-.06,WIN[1]+.06,WIN[2]-.06,WIN[3]+.08)); wall('seite',X1,X1+.15,Y0,Y1); wall('vorn',X0,X1,Y0-.15,Y0)
s=Vol(50,-3.2,-1.42,Y1-.04,Y1,0,.08); s.V[:]=GREY; save('leiste',s)      # skirting board; twice as long up to the cupboard
a,b,c,d=WIN; w=Vol(50,a-.06,b+.06,Y1-.10,Y1+.12,c-.10,d+.08)
def fr(x0,x1,h0,h1,y0=Y1-.02,y1=Y1+.10,col=WHITE): w.box(x0,x1,y0,y1,h0,h1,col)
fr(a-.06,b+.06,c-.06,c+.06); fr(a-.06,b+.06,d-.05,d+.08); m=(a+b)/2
for x in(a-.06,m-.05,b-.06): fr(x,x+(.12 if x!=m-.05 else .10),c-.06,d+.08)
for x in(a+.27,m+.28): fr(x,x+.04,c,d,Y1+.02,Y1+.06)
fr(a,b,(c+d)/2+.18,(c+d)/2+.22,Y1+.02,Y1+.06); w.box(a-.06,b+.06,Y1-.10,Y1,c-.10,c-.06,GREY); w.box(m-.02,m+.02,Y1-.06,Y1-.02,1.42,1.54,C(71)); save('fenster',w)
w=Vol(50,-2.52,-.40,Y1-.20,Y1-.02,.02,2.52); X,Y,H=np.broadcast_arrays(w.X,w.Y,w.H)
for lo,hi in((-2.48,-2.12),(-.78,-.44)):           # curtains: cloth in deep folds
    u=X+.008*np.sin(H*3); q=np.sin((u-lo)*2*np.pi/.092); mid=Y1-.100+.024*q; t=(np.abs(Y-mid)<.026)&(X>lo)&(X<hi)&(H<2.46); w.V[t]=np.where(q<-.35,C(72),np.where(q>.45,C(0),C(8)))[t]
w.box(-2.52,-.40,Y1-.12,Y1-.08,2.45,2.49,C(71)); 
for x in(-2.52,-1.46,-.44): w.box(x,x+.04,Y1-.12,Y1-.02,2.43,2.51,C(71))
w.box(-2.46,-2.14,Y1-.14,Y1-.06,.02,.05,C(8)); w.box(-.76,-.46,Y1-.14,Y1-.06,.02,.05,C(8)); save('vorhang',w)
w=Vol(50,.42,1.90,Y1-.10,Y1-.02,.92,1.74); w.V[:]=C(0); w.V[1:-1,0,3:-3]=C(0,s=0); w.box(.42,1.90,Y1-.10,Y1-.02,.92,.944,C(8)); w.box(.42,1.90,Y1-.10,Y1-.02,1.724,1.74,C(8)); save('schirm',w)
w=Vol(50,.36,2.86,Y1-.44,Y1-.02,0,.52); w.box(.40,2.82,Y1-.40,Y1-.02,0,.08,C(8)); w.box(.36,2.86,Y1-.44,Y1-.02,.08,.52,WHITE)
for x in(.98,1.60,2.22): w.box(x,x+.02,Y1-.44,Y1-.42,.10,.49,GREY)
save('bank',w); names('zimmer')
