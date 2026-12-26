# The wooden fence in front at 44 cells a metre: zaun-a, zaun-b, two pieces of 2.64 m that take turns. Shaped pales, two rails, a post with a small roof, and on it the fir garland with golden bows, red and golden balls. x from the left end, y=0 is the middle of the pales, the visitors stand at y<0
from schaukel import *
WOOD=[C(70),C(70),C(308),C(70)]; GREENS=[C(288),C(2),C(288),C(10)]; GOLD=C(14); GOLD2=C(424); SHINE=C(226); WARM=C(18,1,'#ffcf7a'); ROOF=C(72)
W=116/U
def gar(x): return .985-.045*np.cos((x-.33)/W*2*np.pi)*-1                                                # the height of the garland: highest at the post
def ball(v,x,y,h,r,c,c2): w=v.sub(x-r-.03,x+r+.03,y-r-.03,y+r+.03,h-r-.03,h+r+.09); d=(w.X-x)**2+(w.Y-y)**2+(w.H-h)**2<r*r; w.put(d,c); w.put(d&((w.X-x+r*.35)**2+(w.H-h-r*.35)**2<(r*.24)**2)&(w.Y<y),c2); v.box(x-.022,x+.022,y-.022,y+.022,h+r-.03,h+r+.07,GOLD2)
def bow(v,x,h,y,k=1.):                             # two loops, a knot, two tails
    w=v.sub(x-.3,x+.3,y-.05,y+.05,h-.42,h+.16); X,H=(w.X-x)/k,(w.H-h)/k; a=np.abs(X); lo=(np.abs(H-a*.55)<.018+a*.36)&(a<.155)&(a>.01); hole=(np.abs(H-a*.50)<a*.20-.012)&(a<.125)&(a>.07); t=(np.abs(a-.03+H*.36)<.034)&(H<0)&(H>-.34+.05*(X>0)); kn=np.hypot(X,H)<.042; w.put(lo|t|kn,np.where(noise(X*22,H*18,0,3)>.62,SHINE,GOLD)); w.put(hole&(np.abs(w.Y-y)<.03),GOLD2)
def piece(name,kind):
    v=Vol(U,0,W,-20/U,20/U,0,1.62); X,Y,H=v.X,v.Y,v.H; n=11; pitch=W/12
    for h in(.24,.80): v.put((Y>.02)&(Y<.075)&(np.abs(H-h)<.05),C(308))
    for i in range(12):
        x=(i+.5)*pitch
        if i==1: continue
        w=v.sub(x-.11,x+.11,-.05,.06,.04,1.3); a=np.abs(w.X-x); h=w.H; half=np.where(h<1.04,.074+.016*np.sin((h-.10)*2*np.pi/.43),0); half=np.where((h>=1.04)&(h<1.075),.046,half); t=(h-1.075)/.185; half=np.where((h>=1.075)&(h<1.26),.085*np.sqrt(np.clip(1-((t-.36)/.66)**2,0,1)),half); m=(a<half)&(np.abs(w.Y)<.026); w.put(m,WOOD[(i*7+(kind=='b')*3)%4]); w.put(m&(w.Y<-.004)&(hsh(np.floor((w.X-x)*U+99).astype(int),i,np.floor(h*4).astype(int))<.10),C(308))
        v.box(x-.012,x+.012,-.03,.03,.10,.12,C(308))
        for q in(.24,.80): v.box(x-.02,x+.02,-.02,.05,q-.012,q+.012,C(8))
    x=1.5*pitch; v.put((np.abs(X-x)<.082)&(np.abs(Y-.01)<.082)&(H<1.40),C(70)); v.put((np.abs(X-x)<.10)&(np.abs(Y-.01)<.10)&(H<.05),C(71))
    v.put((np.abs(X-x)<.082)&(np.abs(Y-.01)<.082)&(np.abs(H-1.33)<.012),C(308))
    for k in range(13): q=.118-.0095*k; v.box(x-q,x+q,.01-q,.01+q,1.40+k/110,1.40+(k+1)/110,ROOF)
    g=gar(X); d=np.hypot(Y+.012,(H-g)*.92); m=d<.098*(.66+.72*noise(X*38,Y*38,H*38,5+(kind=='b'))); v.put(m,pick(GREENS,noise(X*30,Y*30,H*40,9)))
    m=(d<.125)&(d>.06)&(hsh(np.floor(X*U).astype(int),np.floor(Y*U+99).astype(int),np.floor(H*37).astype(int))>.93)&(noise(X*20,Y*20,H*20,4)>.4)
    for i,x in enumerate(np.arange(.12,W,.24)): h=float(gar(x))+.03*np.sin(i*2.4); v.box(x-.012,x+.012,-.125,-.03,h-.013,h+.013,WARM)      # warm lamps in the garland
    y=-.115; bow(v,1.5*pitch+.02,float(gar(1.5*pitch))+.03,-.13,1.)
    v.box(1.5*pitch-.02,1.5*pitch+.06,-.12,-.03,1.0,1.06,GOLD2)
    B=((.86,.10,C(4),C(12)),(1.42,.075,GOLD,SHINE),(2.06,.085,C(4),C(12))) if kind=='a' else ((.80,.075,GOLD,SHINE),(1.45,.125,GOLD,SHINE),(2.10,.085,C(4),C(12)))
    for x,r,c,c2 in B: h=float(gar(x))-.105-r-.02; ball(v,x,-.10,h,r,c,c2); v.box(x-.022,x+.022,-.122,-.078,h+r,float(gar(x))-.02,GOLD2)
    save(name,v)
piece('zaun-a','a'); piece('zaun-b','b'); names('zaun.json')
