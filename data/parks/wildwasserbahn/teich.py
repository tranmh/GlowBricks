# What lies and stands around the ride; nothing here is counted. teich-1 to teich-4: 24 x 24 m each of pond, banks, meadow and coarse trees (5.33 cells a metre); ferne: everything farther away (2); steg: the station with its roof (14); leute-steg, leute-ufer: visitors (24);
# schloss: grey tower and yellow house at the far left (7); rad-0 to rad-5: the big wheel in six positions, 2.5 degrees apart: it has 24 gondolas, so then it looks as before (8, drawn 1.25 times as large), radstuetze: its legs; gischt-0 to gischt-2: water that splashes up at the foot of the drop (20)
# The surface of the pond lies at h=-.1, where channel, rock and posts begin.
from figur import *
from plan import *
rg=np.random.default_rng(1978); BARK=C(423); FIR=([C(288),C(2),C(288)],[C(288),C(288),C(2)],[C(288),C(378),C(2)]); DRY=([C(28),C(423),C(86)],[C(330),C(28),C(423)],[C(28),C(19),C(28)])
GRASS=[C(330),C(28),C(330),C(2)]; MULCH=[C(308),C(423),C(308),C(86)]; RIM=[C(71),C(72),C(503),C(71),C(8)]; PAVE=[C(71),C(28),C(71)]
S5=128/24
def blob(x,y,px,py,rx,ry): return np.hypot((x-px)/rx,(y-py)/ry)
def land(x,y):                                     # above 0: land; in metres from the bank, roughly
    n=1.5*(noise(x*.35,y*.35,0,3)-.5)+.6*(noise(x*1.1,y*1.1,0,4)-.5); west=-14.3-.25*np.clip(y-1,-6,0)-x; front=-8.2+.03*x-y; back=np.where(x<-2.2,y-10.9,y-13.0); east=x-22.6; isle=(1-blob(x,y,12.8,5.2,4.6,3.5))*3.4; quay=np.minimum(x-15.6,20.6-x)*1.; quay=np.minimum(quay,np.minimum(y-1.2,9.6-y))
    return np.maximum.reduce([west+n,front+n*.7,np.where((x>4.4)&(x<13.2)&(y<17.2),-1,back+.7*n),east+n*.4,isle+n*.7,quay+.2*n])
def fields():
    v=Vol(S5,-24,24,-20,28,-.175,9.5); B=v.V; n=256; ix=np.arange(n)[:,None]+np.zeros((1,n),int); iy=ix.T; x=(ix+.5)/S5-24; y=(iy+.5)/S5-20; L=land(x,y); s,d=near(x,y,0,LEN); lev=np.interp(np.nan_to_num(s)%LEN,CS,CH); by=np.isfinite(s)&(np.abs(d)<1.75); hi=by&(lev>2.0); wet=L<0; wall=by&(lev<=2.0)
    dist=np.where(np.isfinite(s),np.abs(np.nan_to_num(d))-1.4,9); dist=np.minimum(dist,np.clip(-L,0,9)); deep=np.clip(dist/3.2,0,1); r=hsh((ix+2*hsh(iy,3)*9).astype(int)//5,iy,6); r2=hsh((ix+iy*3)//3,iy,8)
    w=np.where(r<.80,C(0),np.where(r<.90,C(288),C(272))); far=np.where(r<.50,C(0),np.where(r<.88,C(272),C(8))); far=np.where((r2>.965)&(noise(x*.5,y*.8,0,9)>.5),C(379),far); c=np.where(hsh(ix//4,iy,12)<deep,far,w); foam=blob(x,y,8.45,10.6,1.6,1.15)+.5*noise(x*3,y*3,0,2); c=np.where(foam<1.05,C(15),np.where(foam<1.35,C(118),c)); B[:,:,0]=c
    dry=~wet&~hi; h=np.where(L>1.2,5,np.where(L>.35,4,3)); path=(np.abs(y+14.4-.6*np.sin(x*.2))<1.1)|((x>15.6)&(x<17.)&(y>9)&(y<18.5))|(np.abs(y-18.6)<1.1)&(x>-9); g=pick(GRASS,hsh(ix//4,iy,2)); mul=(L>.0)&(noise(x*.5,y*.5,0,7)>.58)|(y>11)&(y<18); g=np.where(mul,pick(MULCH,hsh(ix//2,iy,5)),g); g=np.where(path,pick(PAVE,hsh(ix//2,iy//2,6)),g)
    stand=((x>15.4)&(x<20.8)&(y>1)&(y<9.9))|path
    for z in range(1,6): m=dry&(z<h)&~wall; B[:,:,z][m]=g[m]; m=dry&wall&(z<1); 
    rim=dry&(L<.40)&~wall&~stand; top=(2+3*hsh(ix//2,iy//2,31)).astype(int)
    for z in range(1,5): m=rim&(z<=top); B[:,:,z][m]=pick(RIM,hsh(ix//2,iy//2,33))[m]
    B[:,:,0][hi&~wet]=pick(MULCH,hsh(ix//2,iy,5))[hi&~wet]; bump=dry&~wall&~rim&~stand&(hsh(ix,iy,41)>.8)
    for z in(2,3,4,5): m=bump&(h==z); B[:,:,z][m]=g[m]
    # shrubs, dry grass and coarse firs, away from the course and from everything that stands here as a build of its own
    busy=wet|(by&(np.abs(np.nan_to_num(d,nan=9))<1.75))|stand|rim|(L<.3)
    for px,py,q in KEEP: busy|=np.hypot(x-px,y-py)<q
    busy|=(x>19)&(y>-9)&(y<13)|(np.abs(x)<9)&(y<-7)|(y<-8)&(y>-16.5)|((x>4)&(x<13.6)&(y<18))|((x>6.5)&(x<23.5)&(y>17.5)&(y<25.5))|((x<-12.5)&(x>-22)&(y>17.3)&(y<24.5)); nt=0
    for _ in range(5200):
        i,j=rg.integers(1,n-13,2); fir=rg.random()<.62 and (y[i,j]>17 or x[i,j]<-19 or y[i,j]<-17); a=int(rg.integers(8,13) if fir else rg.integers(4,8)); e=np.s_[i:i+a,j:j+a]
        if i//128!=(i+a-1)//128 or j//128!=(j+a-1)//128 or busy[e].any(): continue
        dd=np.hypot(ix[e]-i-(a-1)/2,iy[e]-j-(a-1)/2); k0=int(h[i+a//2,j+a//2]); 
        if fir:
            H_=int(rg.integers(62,100)); col=FIR[int(rg.integers(3))]; B[i+a//2-1:i+a//2+1,j+a//2-1:j+a//2+1,1:k0+H_-4]=BARK
            for z in range(k0+3,k0+H_): t=(z-k0-3)/(H_-3); m=dd<(a/2)*(1-t)*(1.15-.42*((z%9)/9))+.7; w=B[e][:,:,z]; w[m&(w==0)]=pick(col,hsh(ix[e]//2,iy[e]//2,z//3))[m&(w==0)]
        else:
            H_=int(rg.integers(8,18)*a/7); col=DRY[int(rg.integers(3))] if rg.random()<.7 else FIR[2]
            for z in range(k0-1,k0+H_): t=(z-k0+1)/(H_+1); m=dd<(a/2)*np.sqrt(max(.05,1-(1.35*t-.35)**2))+.8*(hsh(ix[e],iy[e],z//3)-.5); w=B[e][:,:,z]; w[m&(w==0)]=pick(col,hsh(ix[e]//2,iy[e]//2,z//2))[m&(w==0)]
        busy[e]=True; nt+=1
    print('coarse trees and shrubs',nt); v.V=B[:,:,:np.where(B.any((0,1)))[0][-1]+1]; save('teich',v,grid=128)
KEEP=[(-17,7.5,3),(12.9,5.4,2.6),(-19.5,2.5,2.),(-18.,-2.5,2.)]+[(-9.5,17.2,2.2),(-4.8,17.8,2.2),(1.6,17.6,2.2),(14.6,17.6,2.0),(-15.4,4.6,1.7),(9.9,6.4,1.2),(14.2,3.4,1.3),(-19.,-6,1.8),(-13.2,18.4,1.5),(21.9,17.2,1.5)]+[(x,11.5,1.3) for x in(-13.4,-10.6,-7.9,-5.2)]
def far():
    S=2; n=128; v=Vol(S,-32,32,-28,36,-.3,12); B=v.V; ix=np.arange(n)[:,None]+np.zeros((1,n),int); iy=ix.T; x=(ix+.5)/S-32; y=(iy+.5)/S-28; hole=(np.abs(x)<23.8)&(np.abs(y-4)<23.8); B[:,:,0]=pick(GRASS,hsh(ix//3,iy,2)); B[hole]=0; ok=~hole&((np.abs(x)>24.5)|(np.abs(y-4)>24.5)); ok&=~((x>20)&(y>-10)&(y<14)); nt=0
    for _ in range(3000):
        i,j=rg.integers(1,n-8,2); a=int(rg.integers(5,9)); e=np.s_[i:i+a,j:j+a]
        if not ok[e].all() or B[e][:,:,1:].any() or (y[i,j]<-18 and rg.random()<.5): continue
        dd=np.hypot(ix[e]-i-(a-1)/2,iy[e]-j-(a-1)/2); H_=int(rg.integers(34,52)); col=FIR[int(rg.integers(3))]; B[e][:,:,1:H_-3][dd<=dd.min()+.1]=BARK
        for z in range(3,H_): t=(z-3)/(H_-3); m=dd<(a/2)*(1-t)*(1.12-.4*((z%7)/7))+.6; w=B[e][:,:,z]; w[m]=pick(col,hsh(ix[e],iy[e],z//2))[m]
        nt+=1
    print('trees far away',nt); v.V=B[:,:,:np.where(B.any((0,1)))[0][-1]+1]; save('ferne',v)
def station():
    x0,x1,y0,y1=16.6,19.92,1.9,9.0; v=Vol(14,16.,20.6,1.,9.9,-.1,5.3); X,Y,H=np.broadcast_arrays(v.X,v.Y,v.H); B=v.V; b=v.box; W=[C(86),C(423),C(86)]; P_=C(423); deck=1.72
    ins=(X>x0)&(X<x1)&(Y>y0)&(Y<y1); B[ins&(H>deck-.14)&(H<deck)]=C(308); m=ins&(H>=deck)&(H<deck+.06); B[m]=np.where(np.floor(Y*14).astype(int)%3==0,C(28),C(86))[m]
    for px in(x0+.1,(x0+x1)/2,x1-.12):
        for py in np.linspace(y0+.12,y1-.12,5): b(px-.09,px+.09,py-.09,py+.09,-.1,deck,P_)
    m=ins&(X<x0+.10)&(H<deck)&(H>.1); B[m]=np.where(np.floor(Y*14).astype(int)%4==0,C(0),C(308))[m]; m=ins&(Y<y0+.10)&(H<deck)&(H>.1); B[m]=np.where(np.floor(X*14).astype(int)%4==0,C(0),C(308))[m]
    for py in np.linspace(y0+.12,y1-.12,4):
        for px in(x0+.12,x1-.55): b(px-.08,px+.08,py-.08,py+.08,deck,4.25,P_)
    for px in(x0+.12,x1-.55): b(px-.08,px+.08,y0,y1,4.05,4.25,P_)
    for h in(2.25,2.65):                           # railing at the back and at both ends; a way in at the far end
        b(x0+.05,x0+.15,y0,y1-1.6,h,h+.08,C(86)); b(x0,x1-.4,y0+.03,y0+.13,h,h+.08,C(86))
    for py in np.arange(y0+.1,y1-1.6,.8): b(x0+.05,x0+.15,py-.05,py+.05,deck,2.65,C(86))
    for px in np.arange(x0+.1,x1-.4,.7): b(px-.05,px+.05,y0+.03,y0+.13,deck,2.65,C(86))
    xm=(x0+x1-.4)/2; d=(x1-x0)/2+.35-np.abs(X-xm); t=3.95+.62*d; m=(d>0)&(Y>y0-.4)&(Y<y1+.35)&(H<t)&(H>t-.20); B[m]=np.where(np.floor(Y*14).astype(int)%3==0,C(70),C(335))[m]
    for py in(y0+.1,(y0+y1)/2,y1-.15): m=(np.abs(Y-py)<.07)&(d>.4)&(H>4.05)&(H<t-.1); B[m&(B==0)]=C(308)
    for py in(3.4,5.4,7.4): b(xm-.04,xm+.04,py-.04,py+.04,3.75,5.0,C(0)); b(xm-.12,xm+.12,py-.12,py+.12,3.50,3.75,C(18,1,'#ffb95e')); b(xm-.16,xm+.16,py-.16,py+.16,3.72,3.80,C(8)); b(x0+.1,x1-.5,py-.05,py+.05,4.1,4.22,C(308))
    for k in range(7): b(x0-.05,x0+.9,y1+.0+k*.10,y1+.12+k*.10,-.1,deck-.2*k-.12,C(86)) if y1+.12+k*.1<9.85 else None      # steps
    b(16.8,17.15,3.0,5.0,deck,deck+.42,C(86)); v.V=B[:,:,:np.where(B.any((0,1)))[0][-1]+1]; save('steg',v)
def group(name,l,n=2.4):
    v=Vol(24,-n,n,-1.,1.,0,2.3)
    for px,py,o in l: figure(v,px,py,0.,**o)
    save(name,v)
def castle():
    v=Vol(7,-5.,6.5,-3,3,.1,12.2); X,Y,H=np.broadcast_arrays(v.X,v.Y,v.H); B=v.V; ST=[C(28),C(72),C(28),C(86)]; b=v.box; m=(X>-4.4)&(X<-1.2)&(np.abs(Y)<1.6)&~((X>-4.1)&(X<-1.5)&(np.abs(Y)<1.3))&(H<10.6); B[m]=pick(ST,hsh(np.floor((X+Y)*2.4+np.floor(H*2.9)*.5).astype(int),np.floor(H*2.9).astype(int),3))[m]
    m=(X>-4.7)&(X<-.9)&(np.abs(Y)<1.9)&~((X>-4.1)&(X<-1.5)&(np.abs(Y)<1.3))&(H>10.2)&((H<11.0)|(H<11.7)&(np.floor((X+Y)*1.55).astype(int)%2==0)); B[m]=C(72); b(-4.4,-1.2,-1.6,1.6,10.4,10.6,C(8))
    for h in(3.,5.6,8.2): b(-3.2,-2.5,-1.75,-1.3,h,h+1.2,C(18,.7,'#ffbf6a') if h>5 and h<6 else C(272)); b(-3.35,-2.35,-1.75,-1.3,h-.2,h,C(71))
    ins=(X>-1.2)&(X<6)&(np.abs(Y)<2); m=ins&~((X>-1.)&(X<5.7)&(np.abs(Y)<1.7))&(H<3.6); B[m]=C(226); B[m&((H<.6)|(np.abs(H-3.3)<.16))]=C(15)
    for a in(-.4,1.2,2.9,4.6): b(a-.12,a+.85,-2.2,-1.6,.9,2.5,C(15)); b(a,a+.72,-2.25,-1.6,1.05,2.35,C(18,.7,'#ffcf8a') if a>1 and a<4 else C(272))
    g=(np.abs(X-3.1)<1.5-.75*np.clip(H-3.6,0,9))&(np.abs(Y+1.85)<.15)&(H>=3.3)&(H<5.2); B[g]=C(226); b(2.8,3.4,-2.2,-1.7,3.8,4.4,C(15)); d=2.5-np.abs(Y); t=3.3+.62*d; m=(d>0)&(X>-1.2)&(X<6.3)&(H<t)&(H>t-.36); B[m&(B==0)]=C(335); m=ins&((X<-.95)|(X>5.75)|(np.abs(X-2.3)<.15))&(H>=3.5)&(H<t-.2)&(np.abs(Y)<1.9); B[m&(B==0)]=C(226); save('schloss',v)
# ---- the big wheel, seen from its front, as in the park of the iron dragon, with a star of red and gold at its hub
S8=8; R=5.7; HUBH=7.0; RIMC=C(330); WHITE=C(15); GOND=C(2); GOND2=C(288); PANE=C(272); LEDS=C(27,1,'#c8ff3a'); WLL=C(15,.9,'#fff2d0')
def wheel(q):
    v=Vol(S8,-6.375,6.375,-.875,.875,.65,13.4); X,Y,H=np.broadcast_arrays(v.X,v.Y,v.H); B=v.V; r=np.hypot(X,H-HUBH); t=(np.arctan2(H-HUBH,X)-np.radians(2.5*q))/(2*np.pi)*24; near_=np.abs(t-np.round(t))*2*np.pi/24*r; half=t-.5; nh=np.abs(half-np.round(half))*2*np.pi/24*r; deep=np.abs(np.abs(Y)-.44)<.13
    B[(np.abs(Y)<.32)&(np.abs(r-R)<.07)&(near_<.09)]=WHITE; f=np.clip((r-.5)/(R-.5),0,1)
    for o in(-1,1): s=t-o*1.0*(1-f); k=np.abs(s-np.round(s))*2*np.pi/24*r; B[deep&(k<.075)&(r<R)&(r>.4)&((o>0)==(Y>0))]=WHITE
    B[deep&(np.abs(r-R*.62)<.07)]=WHITE; st=deep&(Y<0)&(r<2.6)&(r>.8)&((near_<.02+.055*r)); B[st]=np.where(np.round(t).astype(int)%2==0,C(4),C(191))[st]; B[deep&(np.abs(r-2.6)<.07)&(Y<0)]=WHITE
    B[deep&(np.abs(r-R)<.14)]=RIMC; B[deep&(r>R+.02)&(r<R+.16)]=C(27); B[deep&(np.abs(r-R)<.10)&(nh<.07)]=LEDS
    B[(np.abs(Y)<.8)&(r<.45)]=WHITE; em=(Y<-.44)&(Y>-.70)&(r<1.0); B[em]=np.where(r>.74,C(2),C(4))[em]; B[(np.abs(Y)>.6)&(r<.30)]=C(15,a=1)
    for k in range(24):
        a=np.radians(2.5*q+15*k); cx,ch=R*np.cos(a),HUBH+R*np.sin(a)-.16; dx,dh=np.abs(X-cx),H-ch; m=(dx<.36)&(np.abs(Y)<.42)&(dh>-.42)&(dh<.42); B[m]=GOND; m2=m&(dh>-.12)&(dh<.24); B[m2]=np.where((dx>.28)&(np.abs(Y)>.3),GOND2,PANE)[m2]; B[m&(dh>.34)]=GOND2; m3=m&(np.abs(dh+.22)<.05)&(np.abs(Y)>.35)&(dx<.2); B[m3]=WLL
    return v
def legs():
    v=Vol(S8,-4.,4.,-1.5,1.5,.15,7.6); X,Y,H=np.broadcast_arrays(v.X,v.Y,v.H); B=v.V
    for s in(-1,1):
        for o in(-1,1): m=(np.abs(np.abs(X)-3.5*(1-H/7.2))<.16)&(np.abs(Y-s*(1.05+.22*(1-H/7.)))<.14)&(H<7.1); B[m]=WHITE
        for h in(2.4,4.6): m=(np.abs(X)<3.5*(1-h/7.2)+.1)&(np.abs(Y-s*(1.05+.22*(1-h/7.)))<.14)&(np.abs(H-h)<.09); B[m]=WHITE
        B[(np.hypot(X,H-HUBH)<.42)&(np.abs(Y-s*1.05)<.18)]=C(71); B[(np.abs(X)<3.9)&(np.abs(Y-s*1.27)<.2)&(H<.32)]=C(71)
    save('radstuetze',v)
def splash(q):                                     # two wings of water beside the bow and a spray in front of it; the boat comes along +x and has its middle at 0,0
    v=Vol(20,-1.6,3.1,-1.7,1.7,0,1.9); X,Y,H=np.broadcast_arrays(v.X,v.Y,v.H); a=np.abs(Y); g=(.55,1.,.62)[q]; u=np.clip((X+1.2)/3.1,0,1); h=g*(1.30*np.sin(np.clip(u*1.15,0,1)*np.pi)**.8)*(.75+.5*noise(X*5,Y*2,q*3,6)); lean=.62+.42*H*(1.2-.3*q)/max(g,.5); m=(np.abs(a-lean)<.075+.05*noise(X*7,H*7,q,3))&(H<h)&(X>-1.2)&(X<2.3); f=(X>1.95)&(X<2.75)&(H<g*1.05*(1-((X-2.3)/.5)**2)*(.5+.8*noise(Y*7,X*7,q,4)))&(a<.85)
    c=np.where(noise(X*9,Y*9,H*7,q+4)<.62,C(15),np.where(noise(X*9,Y*9,H*7,q+4)<.74,C(323),C(9))); hol=(noise(X*13,Y*3,H*11,q+20)>.80)&(H>.25); v.V[(m|f)&~hol]=c[(m|f)&~hol]; inn=(a<.56)&(X<2.13); v.V[inn]=0; save('gischt-%d'%q,v)
if __name__=='__main__':
    k=lambda **a:a
    fields(); far(); station(); castle(); [save('rad-%d'%q,wheel(q)) for q in range(6)]; legs(); [splash(q) for q in range(3)]
    group('leute-steg',[(-1.6,.2,k(turn=90,size=1.74,coat=272,pant=0,hat=0)),(-.9,-.3,k(turn=90,size=1.15,coat=4,pant=1,hat=14,scarf=15,arms=1)),(-.2,.2,k(turn=90,size=1.66,coat=28,pant=272,hair=70,scarf=4)),(.7,.3,k(turn=90,size=1.7,coat=2,pant=0,hat=15)),(1.5,-.1,k(turn=90,size=1.3,coat=25,pant=272,hat=3,arms=1))])
    group('leute-ufer',[(-1.7,.1,k(turn=180,size=1.76,coat=8,pant=272,hat=4,extra='rucksack')),(-1.0,-.1,k(turn=180,size=1.1,coat=14,pant=1,hat=4,arms=2)),(-.3,.1,k(turn=180,size=1.68,coat=320,pant=0,hair=308,scarf=15)),(.9,.0,k(turn=180,size=1.7,coat=3,pant=0,hair=19,scarf=14,arms=1)),(1.7,.1,k(turn=180,size=1.2,coat=22,pant=272,hat=5,arms=2))])
    names('teich.json')
