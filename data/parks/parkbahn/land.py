# What lies around the railway; nothing here is counted. wiese-l, wiese-r: the meadow in front, hinten-l, hinten-r: the ground behind the track with a brook, hedges and shrubs (8 cells a metre); gleis: 8 m of straight track, bogen-r, bogen-l: a bend at each end (16);
# ferne: ground and trees farther away (2); balken: 18 m of the high beam of the monorail with a column, kurve: its bend (7 and 10); haus: the dark timber house (10); zaun: fence, board and lantern (16); leute-wiese: visitors (24)
from teile import *
from figur import figure
rg=np.random.default_rng(1975)
GR=[C(10),C(330),C(10),C(2)]; GR2=[C(330),C(28),C(330),C(19)]; EARTH=[C(308),C(423),C(308),C(86)]; STRAW=[C(28),C(19),C(28),C(86)]; STONE=[C(71),C(72),C(503),C(71),C(151)]; WATER=[C(379),C(272),C(379),C(8)]; LEAFS=([C(288),C(2),C(288)],[C(2),C(288),C(330)],[C(288),C(378),C(2)]); DRY=([C(28),C(423),C(86)],[C(330),C(28),C(423)]); BARK=C(423)
S8=8; T=16.
def field(name,x0,y0,back):
    v=Vol(S8,x0,x0+T,y0,y0+T,-.1,3.6); B=v.V; n=128; ix=np.arange(n)[:,None]+np.zeros((1,n),int); iy=ix.T; gx=ix+int(x0*S8)+900; gy=iy+int(y0*S8)+900; x=(ix+.5)/S8+x0; y=(iy+.5)/S8+y0
    B[:,:,0]=C(28); top=pick(GR,hsh(gx//5+gy%3,gy,2)); n1=noise(x*.55,y*.55,0,3); n2=noise(x*2.1,y*2.1,0,4); lift=hsh(gx,gy,9)>.80
    if not back:                                   # the brown worn patch before the camera of the photo, a smaller one beside it
        d=np.minimum(np.hypot((x-4.4)/3.9,(y+6.2)/2.0),np.minimum(np.hypot((x-.4)/.8,(y+3.7)/.42),np.hypot((x-9.2)/1.1,(y+3.9)/.5)))+.55*(n1-.5)+.5*(n2-.5); q=d<1.0; top[q]=pick(GR2,hsh(gx//3,gy,5))[q]; q=d<.82; top[q]=pick(STRAW,hsh(gx//4,gy,6))[q]; q=(d<.74)&(n2>.42); top[q]=pick(EARTH,hsh(gx//2,gy//2,7))[q]; lift&=d>.7
        lift&=np.hypot((x+4.5)/3.1,(y+3.2)/1.2)>1; leaf=hsh(gx,gy,31)>.9965; top[leaf]=C(19)
    else:
        bed=np.abs(y-4.6-.7*np.sin(x*.32))<1.05+.25*(n1-.5); bed&=x<3.4+n1; bank=np.abs(y-4.6-.7*np.sin(x*.32))<1.75+.8*(n2-.5); bank&=x<4.2; mul=(y>6.4+1.2*(n1-.5))|((x>5.5)&(y>1.8+.5*n2)); top[mul]=pick(EARTH,hsh(gx//2,gy,8))[mul]; top[mul&(n2>.62)]=pick(GR,hsh(gx//4,gy,2))[mul&(n2>.62)]; lift&=~mul; top[bank]=pick(STONE,hsh(gx//2,gy//2,3))[bank]; path=(np.abs(y-11.6-.8*np.sin(x*.25))<.9)&(x>3); top[path]=pick([C(503),C(71),C(503)],hsh(gx//2,gy//2,4))[path]; lift&=~path&~bank
    B[:,:,1]=top
    if back: B[:,:,0][bed]=pick(WATER,hsh(gx//6,gy,12))[bed]; B[:,:,1][bed]=0; w=bank&~bed&(hsh(gx//2,gy//2,14)>.45); B[:,:,2][w]=top[w]
    B[:,:,2][lift]=top[lift]
    if back:
        busy=bed|bank|path|(y<1.6)|(y>15.4)
        for px,py,q in((6.2,4.0,1.0),(13.27,6.93,1.1),(-11,14.5,4.),(-7,14.5,4.),(-3.5,14.5,3.),(-14.5,14.5,3.),(-1.2,9.4,.7),(-8.6,8.6,.6),(-13,7.8,.6),(2.2,7.6,.6),(4.6,11.9,.7),(9.2,15.2,.7),(12.6,11.4,.7),(-5.0,8.4,1.7),(-8.6,8.6,1.4),(8.4,2.6,.6),(14.8,2.5,.7)): busy|=np.hypot(x-px,y-py)<q
        busy|=((y>2.6)&(y<5.2)&(x>8.4))|((x<-2.4)&(y>10.9))
        def bush(px,py,rad,h,cols,seed,airy=False):
            i,j=int((px-x0)*S8),int((py-y0)*S8); q=int(rad*S8)+3; e=np.s_[max(0,i-q):i+q,max(0,j-q):j+q]
            if i-q<0 or j-q<0 or i+q>n or j+q>n or (busy[e]&(np.hypot(x[e]-px,y[e]-py)<rad)).any(): return 0
            for z in range(2,2+int(h*20)):
                t=(z-2)/(h*20); rr=rad*(np.sqrt(max(.03,1-((t-.42)/.60)**2)) if t>.42 else .80+.20*t/.42); d=np.hypot(x[e]-px,y[e]-py); m=(d<rr+.45*(noise(x[e]*2.4,y[e]*2.4,z/7,seed)-.5))&(B[e][:,:,z]==0); B[e][:,:,z][m]=pick(cols,hsh(ix[e]//2,iy[e]//2,z//2+seed))[m]
            busy[e]|=np.hypot(x[e]-px,y[e]-py)<rad*.8; return 1
        k=0
        for px in np.arange(x0+1.3,min(x0+15,4),1.55): k+=bush(px,7.4+.35*np.sin(px*2),.98,1.5+.8*hsh(int(px*7),3),LEAFS[k%3],k)
        for px in np.arange(x0+1.2,min(x0+15,3),1.9): k+=bush(px,10.1+.4*np.sin(px),1.15,1.6+1.3*hsh(int(px*5),8),LEAFS[(k+1)%3],k+40)
        for _ in range(150): r_=rg.uniform(.35,.95); k+=bush(rg.uniform(x0+1,x0+15),rg.uniform(2.0,15),r_,r_*rg.uniform(1.0,1.9),(DRY if rg.random()<.6 else LEAFS)[int(rg.integers(2))],int(rg.integers(99)))
        print(name,'shrubs',k)
    v.V=B[:,:,:np.where(B.any((0,1)))[0][-1]+1]; save(name,v)
field('wiese-l',-T,-17.2,False); field('wiese-r',0.,-17.2,False); field('hinten-l',-T,1.2,True); field('hinten-r',0.,1.2,True)
# ================================================================ track: rails on sleepers in grey gravel
W2=39/32; GRAVEL=[C(71),C(72),C(503),C(71),C(72),C(151)]; SLEEP=[C(308),C(423)]; RL=C(86); RT=C(151)
def track(name,x0,x1,y0,y1,where):                 # where(x,y) -> along, across (metres)
    v=Vol(16,x0,x1,y0,y1,-.1,.20); B=v.V; nx,ny=B.shape[:2]; ix=np.arange(nx)[:,None]+np.zeros((1,ny),int); iy=np.arange(ny)[None,:]+np.zeros((nx,1),int); u,w=where((ix+.5)/16+x0,(iy+.5)/16+y0); a=np.abs(w); bed=(a<W2+.001)&(u>=0)&(u<8)
    B[:,:,0:2][bed]=C(72); c=pick(GRAVEL,hsh(ix,iy//2,3)); edge=1.02+.16*noise(u*3,w,0,2); g=bed&(a>edge); c[g]=pick(GR,hsh(ix//3,iy,4))[g]
    for z in range(2,4): B[:,:,z][bed]=c[bed]
    for z,q in((4,.92),(5,.86),(6,.80),(7,.74)): m=bed&(a<q+.12*(noise(u*6,w*6,z,6)-.5)); B[:,:,z][m]=pick(GRAVEL,hsh(ix,iy,z))[m]
    m=bed&(a<.72)&(hsh(ix,iy,77)>.72); B[:,:,8][m]=pick(GRAVEL,hsh(ix,iy,5))[m]
    s=bed&(a<.58)&((u%.5)>.14)&((u%.5)<.36); B[:,:,7:10][s]=pick(SLEEP,hsh(np.floor(u/.5).astype(int),(w*3).astype(int)+9,2))[s][:,None]
    r=bed&(np.abs(a-.3125)<.0313); B[:,:,8:10][r]=RL; B[:,:,10:11][r]=RL; B[:,:,11][r]=RT; f=bed&(np.abs(a-.3125)<.095)&~r&((u%.5)>.19)&((u%.5)<.31); B[:,:,10][f]=C(8)
    save(name,v)
track('gleis',-4.,4.,-W2,W2,lambda x,y:(x+4,y))
R_=20.
track('bogen-r',0.,8.,-1.25,2.75,lambda x,y:(R_*np.arctan2(x,R_-y),np.hypot(x,R_-y)-R_)); track('bogen-l',-8.,0.,-1.25,2.75,lambda x,y:(R_*np.arctan2(-x,R_-y),np.hypot(x,R_-y)-R_))
# ================================================================ ferne
S2=2; N=128; X0,Y0=-32.,-26.; v=Vol(S2,X0,X0+64,Y0,Y0+64,-.2,17); B=v.V; ix=np.arange(N)[:,None]+np.zeros((1,N),int); iy=ix.T; x=(ix+.5)/S2+X0; y=(iy+.5)/S2+Y0
path=(np.abs(y-24-2*np.sin(x*.12))<1.6)|((np.abs(x-20-2*np.sin(y*.15))<1.4)&(y>7)); B[:,:,0]=np.where(path,pick([C(503),C(71)],hsh(ix,iy,3)),pick(GR,hsh(ix//4,iy,2))); hole=(x>-16)&(x<16)&(y>-17)&(y<17); 
xb=np.abs(x)-16; bend=(xb>0)&(xb<8.2)&(np.abs(np.hypot(xb,20-y)-20)<1.5)&(y<4); ext=(np.abs(np.hypot(np.clip(xb,0,99),20-y)-20)<1.3)&(xb>7.0)&(y<20); B[:,:,0][ext]=C(72); B[hole]=0
ok=~hole&~path&~bend&~ext&(y>-12)&~((np.abs(x)<20)&(y<0)); ok&=~((np.abs(y-6.9)<2.4)&(x>12))&~((x>-20)&(x<-1)&(y>10)&(y<23))&~((x+y*1.<-14)&(y<0)); ok&=~((np.abs(y+x*-1.+2.2)<3)&(y<0)); nt=0
FAR=[[C(288)],[C(288),C(288),C(2)],[C(2),C(288),C(288)]]
for _ in range(2200):
    i,j=rg.integers(1,N-13,2); a=int(rg.integers(7,12)); e=np.s_[i:i+a,j:j+a]
    if not ok[e].all() or B[e][:,:,3:].any(): continue
    h=int(rg.integers(38,58)*a/9); d=np.hypot(ix[e]-i-(a-1)/2,iy[e]-j-(a-1)/2); c=FAR[int(rg.integers(3))]; B[e][:,:,1:h][d<=d.min()+.1]=BARK
    for z in range(3,h): t=(z-3)/(h-3); m=d<(a/2+.2)*(1-t)**.9*(1.12-.42*((z%7)/7))+.55; w=B[e][:,:,z]; w[m&((w==0)|(w==BARK))]=pick(c,hsh(ix[e]//2,iy[e]//2,z//2))[m&((w==0)|(w==BARK))]
    nt+=1
print('trees far away',nt); v.V=B[:,:,:np.where(B.any((0,1)))[0][-1]+1]; save('ferne',v)
# ================================================================ the beam of the monorail, 3.75 m above the ground: a box of steel, pale green sides with streaks, dark flanges; the column at its beginning
SIDE=[C(378),C(378),C(378),C(72)]; FL=C(8); BH=3.75; BT=4.75
def beam(v,a,u):                                   # a: distance from the middle, u: along
    H=v.H; a=np.abs(a); st=noise(u*7,0,H*.4,3)
    v.put((a<.36)&(H>BH+.08)&(H<BT-.08)&~((a<.20)&(H>BH+.25)&(H<BT-.25)),pick(SIDE,st)); v.put((a<.44)&(H>BH)&(H<BH+.14),C(288)); v.put((a<.44)&(H>BT-.14)&(H<BT),C(288)); v.put((a<.14)&(H>BT-.02)&(H<BT+.10),FL); v.put((a<.37)&(np.abs(u%1.8-.9)<.06)&(a>.30)&(H>BH+.1)&(H<BT-.1),C(288))
v=Vol(7,0,18.28,-.5,.5,0,4.92); X,Y,H=v.X,v.Y,v.H; beam(v,Y+0*X,X+0*Y)
col=(np.abs(X-.45)<.30)&(np.abs(Y)<.30); v.put(col&(H<BH)&~((np.abs(X-.45)<.16)&(np.abs(Y)<.16)&(H>.5)&(H<BH-.3)),C(288)); v.put((np.abs(X-.45)<.42)&(np.abs(Y)<.44)&(H>BH-.18)&(H<BH+.02),C(288)); v.put((np.abs(X-.45)<.45)&(np.abs(Y)<.45)&(H<.12),C(71)); save('balken',v)
RK=10.; v=Vol(10,0,7.4,-3.3,.6,-.1,4.92); X,Y,H=v.X,v.Y,v.H; rr=np.hypot(X,Y+RK); ang=np.arctan2(X+0*Y,Y+RK); q=np.ones(v.V.shape,bool)&(ang>=0)&(ang<=np.pi/4); beam(v,np.where(ang<=np.pi/4,rr-RK,9)+0*H,RK*ang+0*H); v.V=v.V[:,:,int((BH+.1)*25)-1:]; z=v.V[:,:,:np.where(v.V.any((0,1)))[0][-1]+1]; k0=np.where(z.any((0,1)))[0][0]; v.V=z[:,:,k0:]; w=v.V[:,:,0]; w[w>0]=C(288,a=1); v.o=(0,-3.3,-.1+(int((BH+.1)*25)-1+k0)/25); save('kurve',v)   # begins at 0,0 towards +x and turns to the right by 45 degrees
# ================================================================ the house: brown-black boards, a brick gable at its right end, rows of windows, a brown roof with two small gables
v=Vol(10,0,12.8,0,8.2,0,10.1); X,Y,H=v.X,v.Y,v.H; b=v.box; x0,x1,y0,y1,he=.7,12.1,.8,7.4,5.9; BOARD=[C(308),C(0),C(308)]; ROOF=[C(423),C(86),C(423),C(308)]; WARM=C(18,.8,'#ffbf6a'); PANE=C(272); BRICK=[C(335),C(128),C(423),C(335)]; TIM=C(0)
ym=(y0+y1)/2; rise=1.05; hr=lambda d:he+rise*d
half=(y1-y0)/2; dep=half-np.abs(Y-ym); wall=(X>x0)&(X<x1)&(Y>y0)&(Y<y1)&~((X>x0+.2)&(X<x1-.2)&(Y>y0+.2)&(Y<y1-.2))&(H<np.where((X<x0+.2)|(X>x1-.2),hr(dep)-.1,he)); v.put(wall,np.where(np.floor((H+.1)*25)%5<2,C(0),C(308))); v.put(wall&(X>x1-.2)&(H<5.0),pick(BRICK,hsh(np.floor((Y)*5+.5*(np.floor(H*10)%2)).astype(int),np.floor(H*10).astype(int),4)))
b(x0,x1,y0,y1,-.1,.35,C(72)); b(x0,x1,y0,y1,2.95,3.1,C(70)); b(x0,x1,y0,y1,he-.1,he,C(70))
for h in(3.0,he-.15): b(x0-.05,x1+.1,y0-.1,y0+.1,h,h+.2,TIM); b(x1-.1,x1+.1,y0,y1,h,h+.2,TIM)
for a in np.linspace(x0,x1-.2,7): b(a,a+.2,y0-.1,y0+.1,0,he,TIM); [b(a,a+.2,q,q+.2,.3,he,TIM) for q in(y0+.05,)]
def window(a,h,lit,w=.9,t=1.4): b(a-.1,a+w+.1,y0-.1,y0+.1,h-.1,h+t+.1,TIM); b(a,a+w,y0-.1,y0+.1,h,h+t,WARM if lit else PANE); b(a+w/2-.05,a+w/2+.05,y0-.12,y0+.1,h,h+t,TIM); b(a,a+w,y0-.12,y0+.1,h+t*.6,h+t*.6+.06,TIM)
for i in range(6):
    for q,h in enumerate((1.0,3.8)): window(x0+.65+i*1.87,h,(i*5+q*3)%3!=0)
for yy in(2.2,4.4):
    for h,l in((1.0,1),(3.7,0)): b(x1-.1,x1+.1,yy-.1,yy+1.1,h-.1,h+1.5,TIM); b(x1-.1,x1+.12,yy,yy+1.,h,h+1.4,WARM if l else PANE); b(x1-.1,x1+.14,yy+.45,yy+.55,h,h+1.4,TIM)
b(x1-.1,x1+.1,ym-.5,ym+.5,6.4,7.6,TIM); b(x1-.1,x1+.12,ym-.4,ym+.4,6.5,7.5,WARM)
d=half+.7-np.abs(Y-ym); t=he-.75+rise*d; m=(d>0)&(X>x0-.6)&(X<x1+.6)&(H<t)&(H>t-.42); rowr=np.floor(d*3.4).astype(int); v.put(m,pick(ROOF,hsh(np.floor(X*3.3+.5*(rowr%2)).astype(int),rowr,6)))
for a in np.arange(x0+1.5,x1,1.9): v.put((np.abs(X-a)<.1)&(np.abs(Y-ym)<.12)&(H>he)&(H<hr(half)-.1),TIM,empty=True)
for a in(3.4,8.6):                                 # the small gables in the roof
    dg=1.15-np.abs(X-a); front=(np.abs(X-a)<.95)&(Y>y0+.05)&(Y<y0+.3)&(H>he-.1)&(H<he+.9+1.0*(1.0-np.abs(X-a))); v.put(front,np.where(np.floor((H+.1)*25)%5<2,C(0),C(308))); sidew=(np.abs(np.abs(X-a)-.85)<.1)&(Y>y0+.05)&(Y<ym-.5)&(H>he-.1)&(H<he+1.0); v.put(sidew,C(308),empty=True); b(a-.45,a+.45,y0-.02,y0+.3,he+.15,he+1.05,TIM); b(a-.35,a+.35,y0-.05,y0+.3,he+.22,he+.98,WARM if a<5 else PANE); tt=he+.78+1.0*dg; v.put((dg>0)&(Y>y0-.35)&(Y<ym-.2)&(H<tt)&(H>tt-.4),pick(ROOF,hsh(np.floor(Y*3.3).astype(int),np.floor(dg*3.4).astype(int),7)))
b(5.6,6.3,ym+.3,ym+1.0,he+1.8,9.9,C(335)); b(5.5,6.4,ym+.2,ym+1.1,9.75,9.95,C(72)); save('haus',v)
# ================================================================ fence, board and lantern; 0,0 at the left end of the fence
v=Vol(16,0,8.,-.25,1.75,0,3.2); b=v.box; FG=C(288); SNOW=C(15)
for a in np.arange(.1,7.95,1.55): b(a-.06,a+.06,-.06,.06,-.1,1.12,FG); b(a-.09,a+.09,-.09,.09,1.10,1.17,FG); b(a-.06,a+.06,-.06,.06,1.17,1.22,SNOW)
b(0,8,-.03,.03,.22,.30,FG); b(0,8,-.03,.03,.86,.94,FG)
for a in np.arange(.03,7.98,.1875): b(a,a+.0626,-.03,.03,.06,1.0,FG); b(a,a+.0626,-.03,.03,1.0,1.03,SNOW)
bx0,bx1=2.2,5.8; bm=(bx0+bx1)/2; X,Y,H=v.X,v.Y,v.H; topb=1.75+.42*np.cos(np.clip((X-bm)/1.8,-1,1)*np.pi/2)**2; m=(X>bx0)&(X<bx1)&(Y>1.0)&(Y<1.2)&(H>.45)&(H<topb); v.put(m,C(70)); v.put(m&((H>topb-.10)|(X<bx0+.12)|(X>bx1-.12)|(H<.55)),C(308)); v.put(m&(H<topb)&(H>topb-.04),SNOW)
for a in(bx0+.3,bx1-.4): b(a,a+.14,1.0,1.19,-.1,.6,C(308))
b(bm-1.0,bm-.3,.93,1.1,1.28,1.62,SNOW)             # the small white sign with a number, writing in lines beside it
N12=dict(a='.#. ##. .#. .#. ###',b='##. ..# .#. #.. ###'); 
for k,g in enumerate((N12['a'],N12['b'])):
    for r_,l in enumerate(g.split()):
        for q,c_ in enumerate(l):
            if c_=='#': b(bm-.92+.26*k+q*.0626,bm-.92+.26*k+q*.0626+.0626,.93,1.1,1.54-r_*.05,1.54-r_*.05+.05,C(0))
for h,l in((1.56,.9),(1.46,.7),(1.36,.8)): b(bm-.15,bm-.15+l,.99,1.1,h,h+.03,SNOW)
b(6.9,7.04,.9,1.04,-.1,2.5,C(0)); b(6.82,7.12,.82,1.12,-.1,.2,C(0)); b(6.84,7.10,.84,1.10,2.45,2.52,C(0)); b(6.85,7.09,.85,1.09,2.52,2.88,C(18,1,'#ffd08a')); b(6.80,7.14,.80,1.14,2.88,2.95,C(0)); b(6.88,7.06,.88,1.06,2.95,3.05,C(0)); save('zaun',v)
# ================================================================ visitors on the meadow, looking at the train (to the back)
v=Vol(24,-2.6,2.6,-.8,.8,0,2.3); k=lambda **a:a
for q in((-2.0,.1,k(turn=180,size=1.75,coat=272,pant=0,hat=0,arms=1)),(-1.3,-.1,k(turn=180,size=1.12,coat=4,pant=1,hat=14,scarf=15,arms=2)),(-.7,.1,k(turn=180,size=1.66,coat=28,pant=272,hair=70,scarf=4)),(.5,.0,k(turn=180,size=1.0,coat=3,pant=0,hat=5,arms=2)),(1.15,.15,k(turn=180,size=1.7,coat=2,pant=0,hat=15)),(1.95,-.1,k(turn=180,size=1.3,coat=22,pant=272,hat=4,scarf=14,arms=1))): figure(v,q[0],q[1],0.,**q[2])
save('leute-wiese',v); names('land.json')
