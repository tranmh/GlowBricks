# kugel.raw: the silver sphere, 5.6 cells and 14 layers a metre. A geodesic ball, every edge of the icosahedron cut in 9; each of its triangles is pushed out into a low pyramid.
# Its eastern half above CUTH (g=1) can be lifted away. Inside: a spiral lift around the Eiffel Tower and the track of the roller coaster.
from plan import *
S=5.6; HS=14; N=256; NZ=int(TOP*HS)+12; O=N/2/S; V=np.zeros((N,N,NZ),np.uint8); CUTH=5.5; CUTX=.3; FL=3*HS
lv=lambda h:int(np.floor(h*HS+.5+1e-6)); rng=np.random.default_rng(1989)
gx=((np.arange(N)+.5)/S-O)[:,None]*np.ones((1,N)); gy=gx.T; rr=np.hypot(gx,gy); ix=np.arange(N)[:,None]+np.zeros((1,N),int); iy=ix.T; ph=np.arctan2(gy,gx)
# ---- colours. The four greys of the facets, from bright to dark
SIL=[15,151,71,72]; tone=np.array([[C(c),C(c,g=1)] for c in SIL]); SEAM=[C(71),C(71,g=1)]; NODE=[C(8),C(8,g=1)]
DARK=[C(272),C(272,g=1)]; STAR=[[C(15,1,'#fff4d8'),C(15,1,'#fff4d8',1)],[C(18,1,'#ffd58a'),C(18,1,'#ffd58a',1)],[C(212,1,'#9fc4ff'),C(212,1,'#9fc4ff',1)]]
STONE=C(503); STONE2=C(151); INNER=C(71); FLOOR=C(0); STEEL=C(72); TIE=C(8); RAIL=C(151,.15,'#cfe0ff'); IRON=C(84); EDGE=C(424,.35,'#ffb347'); LAMP=C(18,1,BULB); CURT=[C(4),C(320)]; GOLD=C(14,.5,'#ffc23a'); HOUSES=[C(219,.25,'#6a4be0'),C(1,.3,'#2f6cff'),C(26,.3,'#e03bc0'),C(3,.3,'#14c8c0')]; WIN=C(18,.9,'#ffd77a'); GREEN=C(10,.4,'#6fe05a')
# ---- the ball
F=9; HP=.80                                        # divisions, height of the pyramids in metres
t=(1+5**.5)/2; ico=np.array([[-1,t,0],[1,t,0],[-1,-t,0],[1,-t,0],[0,-1,t],[0,1,t],[0,-1,-t],[0,1,-t],[t,0,-1],[t,0,1],[-t,0,-1],[-t,0,1]],float); ico/=np.linalg.norm(ico[0])
a=np.arctan2(ico[5,1],ico[5,2]); ico=ico@np.array([[1,0,0],[0,np.cos(a),np.sin(a)],[0,-np.sin(a),np.cos(a)]]); b=np.radians(11); ico=ico@np.array([[np.cos(b),np.sin(b),0],[-np.sin(b),np.cos(b),0],[0,0,1]])     # a node on top
FC=[(i,j,k) for i in range(12) for j in range(i+1,12) for k in range(j+1,12) if all(np.linalg.norm(ico[p]-ico[q])<1.06 for p,q in((i,j),(j,k),(i,k)))]; assert len(FC)==20
FC=np.array(FC); cen=ico[FC].mean(1); inv=np.linalg.inv(ico[FC].transpose(0,2,1))         # direction -> shares of the three corners
nrm=np.zeros((20,F,F,2,3,3)); dst=np.zeros((20,F,F,2,3)); cor=np.zeros((20,F,F,2,3,3)); unit=lambda v:v/np.linalg.norm(v)
for f in range(20):
    A,B,Q=ico[FC[f]]; pt=lambda i,j:unit(A*(F-i-j)+B*i+Q*j)*RK
    for i in range(F):
        for j in range(F-i):
            for u in(0,1):
                if u and i+j>F-2: continue
                T=[pt(i,j),pt(i+1,j),pt(i,j+1)] if not u else [pt(i+1,j+1),pt(i,j+1),pt(i+1,j)]
                m=sum(T)/3; ap=m+unit(m)*HP; cor[f,i,j,u]=T
                for k in range(3):
                    p,q=T[k],T[(k+1)%3]; n=unit(np.cross(q-p,ap-p)); n=n if n@m>0 else -n; nrm[f,i,j,u,k]=n; dst[f,i,j,u,k]=n@p
def ball(x,y,z):                                   # -> how far outside of the skin in metres, facet, its normal, distance to the next node, height above the base of the pyramid
    p=np.stack([x,y,z],-1); f=(p@cen.T).argmax(1); w=np.einsum('nij,nj->ni',inv[f],p); w=w/w.sum(1)[:,None]*F; i=np.clip(np.floor(w[:,1]).astype(int),0,F-1); j=np.clip(np.floor(w[:,2]).astype(int),0,F-1)
    over=i+j>F-1; i=np.where(over&(i>=j),i-1,i); j=np.where(i+j>F-1,j-1,j); u=((w[:,1]-i+w[:,2]-j)>1).astype(int); u=np.where(i+j>F-2,0,u)
    d=np.einsum('nki,ni->nk',nrm[f,i,j,u],p)-dst[f,i,j,u]; k=d.argmax(1); n=nrm[f,i,j,u,k]; T=cor[f,i,j,u]; q=p/np.linalg.norm(p,axis=1)[:,None]*RK; nd=np.linalg.norm(T-q[:,None],axis=2).min(1)
    a,b=T[np.arange(len(k)),k],T[np.arange(len(k)),(k+1)%3]; e=b-a; s=np.clip(((q-a)*e).sum(1)/(e*e).sum(1),0,1); ed=np.linalg.norm(q-a-e*s[:,None],axis=1); return d.max(1),n,nd,ed
SUN=unit(np.array([-.55,-.6,.85])); shell=0
for z in range(FL-4,NZ):
    h=(z+.5)/HS-ZC; q=np.sqrt(np.maximum(0,rr**2+h*h)); m=(q>RK-.9)&(q<RK+HP+.1)
    if not m.any(): continue
    x,y=gx[m],gy[m]; d,n,nd,ed=ball(x,y,np.full(x.shape,h)); r=q[m]; ins=(d<=0)&(r>RK-.74); g=((x>CUTX)&(z>=CUTH*HS)).astype(int)
    out=np.stack([x,y,np.full(x.shape,h)],1)/r[:,None]; l=.55*(n@SUN)+1.9*((n-out)@SUN)+.12*out[:,2]                         # brightness: where the facet looks, and even more how it differs from its neighbours
    lev=np.digitize(-l,[-.62,-.12,.34]); c=tone[lev,g]; sm=(ed<.16)&(d>-.5); c=np.where(sm,np.asarray(SEAM)[g],c); c=np.where((nd<.30)&(d>-.6),np.asarray(NODE)[g],c)
    dk=r<RK-.44; k=hsh((x+O)*S//1,(y+O)*S//1,z//2*2); s=(k<.012)&(h>-13); c=np.where(dk,np.asarray(DARK)[g],c)
    for w in range(3): c=np.where(dk&s&(k>=.004*w)&(k<.004*(w+1)),np.asarray(STAR[w])[g],c)
    L=V[:,:,z]; v=np.zeros(len(x),np.uint8); v[ins]=c[ins]; L[m]=v; shell+=ins.sum()
print('cells of the skin',shell,'triangles',20*F*F,'share above the ground',round(TOP/2/RK,3),'edge m',round(np.linalg.norm(cor[0,4,2,0,0]-cor[0,4,2,0,1]),2))
def fill(m,z0,z1,c,empty=False):
    a=np.argwhere(m)
    if not len(a) or z1<=z0: return
    (i0,j0),(i1,j1)=a.min(0),a.max(0)+1; s=(slice(i0,i1),slice(j0,j1),slice(max(0,z0),min(NZ,z1))); v=V[s]; q=np.broadcast_to(m[i0:i1,j0:j1,None],v.shape)
    if empty: q=q&(v==0)
    col=np.broadcast_to(np.asarray(c)[i0:i1,j0:j1,None] if np.ndim(c)==2 else c,v.shape); v[q]=col[q]
# ---- the round base, and the passage from the station
drum=rr<16.5; link=(gx>-14)&(gx<5)&(gy<-10)&(gy>-22.3); base=drum|link; e=base&~(np.pad(base,1)[2:,1:-1]&np.pad(base,1)[:-2,1:-1]&np.pad(base,1)[1:-1,2:]&np.pad(base,1)[1:-1,:-2]); 
e2=e|np.roll(e,1,0)&base|np.roll(e,-1,0)&base|np.roll(e,1,1)&base|np.roll(e,-1,1)&base
fill(e2,0,FL-4,np.where((np.floor(ph*16.5*S)%22<3),STONE2,STONE)); fill((np.abs(rr-14.4)<.6)|((ix%20<2)&(iy%20<2)&base),0,FL-4,INNER,True); fill(base&((rr<16.5)|link),FL-4,FL,STONE2,True); fill(e2,FL-4,FL,STONE2)
for z in range(6,FL-10): m=e2&(np.floor(ph*16.5*S)%22>8)&(np.floor(ph*16.5*S)%22<16)&(gy>-12); V[:,:,z][m&(V[:,:,z]>0)]=C(272)
hall=rr<np.sqrt(max(0,(RK-1.)**2-(ZC-3)**2)); fill(hall,FL-1,FL,FLOOR)
# ---- the way of the track: angle -> radius, height
def way(step=.02):
    A=[(0,R1,H1)]; o=2*np.pi
    def go(n,r,h):                                 # n turns to a new radius and height; smooth
        a0,r0,h0=A[-1]
        for s in np.linspace(0,1,int(n*o/step))[1:]: k=s*s*(3-2*s); A.append((a0+n*o*s,r0+(r-r0)*k,h0+(h-h0)*k))
    def line(n,h):
        a0,r0,h0=A[-1]
        for s in np.linspace(0,1,int(n*o/step))[1:]: A.append((a0+n*o*s,r0,h0+(h-h0)*s))
    line(N1,H1+P1*N1); go(.75,R2,H2); line(N2,H2+P2*N2); go(.65,17.6,16.8)
    a0=A[-1][0]
    for s in np.linspace(0,1,int(1.25*o/step))[1:]: A.append((a0+s*1.25*o,17.6,16.8+2.*np.sin(s*1.25*o*3)*np.sin(np.pi*s)))
    go(.5,14.6,11.6); a0=A[-1][0]
    for s in np.linspace(0,1,int(1.*o/step))[1:]: A.append((a0+s*o,14.6,11.6-1.6*s+1.5*np.sin(s*o*3)*np.sin(np.pi*s)))
    go(.75,10.7,4.3); line(.35,4.2); go(.4,R1,H1); return np.array(A)
W=way(); XY=np.stack([W[:,1]*np.cos(W[:,0]),W[:,1]*np.sin(W[:,0]),W[:,2]],1); D=np.r_[0,np.cumsum(np.linalg.norm(np.diff(XY,axis=0),axis=1))]; print('track in the model m',round(D[-1]),'turns',round(W[-1,0]/2/np.pi,2),'steepest',round(np.abs(np.diff(XY[:,2])/np.linalg.norm(np.diff(XY[:,:2],axis=0),axis=1)).max(),2))
s=np.arange(0,D[-1],.05); PX=np.stack([np.interp(s,D,XY[:,k]) for k in range(3)],1); TN=np.gradient(PX,axis=0); TN[:,2]=0; TN/=np.linalg.norm(TN,axis=1)[:,None]; SD=np.stack([TN[:,1],-TN[:,0]],1)
free=np.zeros((N,N,NZ),bool)                       # room that the train needs
for n in range(len(s)):
    x,y,h=PX[n]; z=int(np.floor(h*HS)); 
    for o in np.arange(-.75,.76,.15): i,j=int((x+o*SD[n,0]+O)*S),int((y+o*SD[n,1]+O)*S); free[i,j,z:z+26]=True
def cell(n,o): return int(np.floor((PX[n,0]+o*SD[n,0]+O)*S)),int(np.floor((PX[n,1]+o*SD[n,1]+O)*S))
for n in range(len(s)):
    z=int(np.floor(PX[n,2]*HS))                    # the top of the rails is z
    for o in(-.18,0,.18): i,j=cell(n,o); V[i,j,z-6:z-3]=STEEL
for n in range(0,len(s),16):
    z=int(np.floor(PX[n,2]*HS))
    for m in range(n,min(len(s),n+5)):
        for o in np.arange(-.62,.63,.12): i,j=cell(m,o); V[i,j,z-4:z-2]=TIE
for n in range(len(s)):
    z=int(np.floor(PX[n,2]*HS))
    for o in(-.5,.5): i,j=cell(n,o); V[i,j,z-3:z]=RAIL
# posts beside the track, down to the first thing that carries them, and an arm at every pass
posts=0
for rad,off,num in((R1,1.15,7),(R2,1.2,9),(17.6,-1.2,14),(14.6,-1.15,12)):
    for q in range(num):
        a=2*np.pi*(q+.5)/num; x,y=(rad+off)*np.cos(a),(rad+off)*np.sin(a); i,j=int((x+O)*S),int((y+O)*S); near=np.abs(((W[:,0]-a+np.pi)%(2*np.pi))-np.pi)<.02
        hs=sorted({int(h*HS) for r,h in W[near][:,1:] if abs(r-rad)<.12}); hs=[h for k,h in enumerate(hs) if k==0 or h-hs[k-1]>12]
        if not hs or free[i-1:i+3,j-1:j+3,FL:hs[0]-8].any(): continue
        hi=hs[-1]-4 if not free[i-1:i+3,j-1:j+3,FL:hs[-1]-3].any() else hs[0]-4; z0=hi
        while z0>FL and not (V[i:i+2,j:j+2,z0-1]>0).any(): z0-=1
        if not (V[i:i+2,j:j+2,z0-1]>0).all(): V[i:i+2,j:j+2,z0-4:z0]=STEEL
        V[i:i+2,j:j+2,z0:hi]=STEEL; posts+=1
        for z in hs:
            if z-4>hi: continue
            for o in np.arange(0,abs(off)+.05,.08): I,J=int(((rad+o*np.sign(off))*np.cos(a)+O)*S),int(((rad+o*np.sign(off))*np.sin(a)+O)*S); w=V[I:I+2,J:J+2,z-6:z-4]; w[w==0]=STEEL
            if q%2==0 and not free[i,j,z-4:z+4].any() and z-4<hi-8: V[i:i+2,j:j+2,z-1:z+1]=LAMP
print('posts',posts)
# ---- the Eiffel Tower in the middle of the lift
TH=20.; X=np.abs(gx); Y=np.abs(gy)
for z in range(FL,FL+int(TH*HS)):
    k=(z-FL)/(TH*HS); w=3.3*(1-k)**1.9+.32*(1-k)+.12; w2=.62*(1-k)**1.2+.2; L=V[:,:,z]; q=z-FL; leg=(np.maximum(X,Y)<w)&(np.minimum(X,Y)>w-w2) if k<.42 else np.maximum(X,Y)<w*.75
    if k<.42: leg|=(np.maximum(X,Y)<w)&(np.maximum(X,Y)>w-.36)&((np.abs(((np.minimum(X,Y)/max(.4,w-w2))+q/26)%1-.5)<.1)|(np.abs(((np.minimum(X,Y)/max(.4,w-w2))-q/26)%1-.5)<.1))&(k>.2)
    if .17<k<.2 or .40<k<.425 or .86<k<.88: leg=np.maximum(X,Y)<w+.35
    L[leg]=IRON
    m=(np.minimum(X,Y)>w*(1 if k<.42 else .75)-.2)&leg; L[m]=LAMP if q%8<2 else EDGE
    if (.185<k<.192 or .415<k<.421) : L[(np.maximum(X,Y)>w+.1)&(np.maximum(X,Y)<w+.35)&((ix+iy)%3==0)]=LAMP
fill((X<.2)&(Y<.2),FL+int(TH*HS),FL+int(TH*HS)+6,STAR[0][0])
# ---- painted houses of Paris along the wall, a stage with a red curtain, foot lights
for q,a in enumerate(np.linspace(.3,2*np.pi-.05,19)):
    c,s_=np.cos(a),np.sin(a); u=gx*c+gy*s_; v=-gx*s_+gy*c; stage=abs(a-np.pi)<.3; w=1.5 if not stage else 2.; face=(np.abs(u-12.9)<.27)&(np.abs(v)<w); hh=int(rng.integers(34,56)) if not stage else 54
    if free[:,:,FL:FL+hh+14][face].any(): hh=16
    for z in range(FL,FL+hh+14):
        k=z-FL; p=np.floor((v+w)*S).astype(int)
        if stage: V[:,:,z][face]=np.where((p%4<2),CURT[0],CURT[1])[face] if k<hh-6 else GOLD; continue
        if k<hh: V[:,:,z][face]=np.where((p%5>=2)&(p%5<4)&(k%14>5)&(k%14<11),WIN,HOUSES[q%4])[face]
        else: m=face&(np.abs(v)<w*(1-(k-hh)/17)); V[:,:,z][m]=HOUSES[q%4]
print('train room touched by',int((V[free]>0).sum()),'cells that are not track')
save('kugel',V,S,(-O,-O,0),1.5)
json.dump(dict(F2=F2),open('kugelmeta.json','w'))
