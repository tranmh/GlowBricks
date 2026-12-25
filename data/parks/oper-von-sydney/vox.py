# Sydney Opera House: 3.25 cells and 6.5 layers per metre. x: east, y: north (back), z: up from the broadwalk. The steps are in the south, in front.
import numpy as np, json
S=3.25; HS=6.5; X0,Y0=-56,0; NX,NY,NZ=364,605,429; PT=96/HS; P0=96; V=np.zeros((NX,NY,NZ),np.uint8); PAL=[None]; F=np.float32
def C(c,glow=0,fx=None):
    k=dict(color=c)
    if glow:k['glow']=glow
    if fx:k['effect']=fx
    if k not in PAL:PAL.append(k)
    return PAL.index(k)
WHITE=[C('#fbf9f2'),C('#f5f2e8'),C('#fffdf8')]; CREAM=C('#ddd3bd'); RIB=[C('#c9c1b2'),C('#b5ac9c')]; EDGE=C('#e9e1cf')
PINK=[C('#c9a08c'),C('#bf9582'),C('#d2ab97')]; PAVE=[C('#d3b3a1'),C('#cbaa98'),C('#dbbdac')]; STEP=[C('#d9bcab'),C('#c7a593')]; JOINT=C('#a37c6b'); CONC=[C('#bdb5a8'),C('#b2aa9d')]
SLAB=C('#a9a196'); FLOOR=[C('#e4dccb'),C('#cfc4ae')]; WALL=C('#efe8da'); LAMP=C('#ffe2a0',.95); WARM=C('#ffd684',.8)
GLASS=[C('#b98a4a'),C('#a97a3e'),C('#8f9a8c')]; LIT=[C('#ffc766',.6),C('#ffb54a',.55),C('#ffdb94',.6)]; BRONZE=C('#5d4632'); DARK=C('#33302e'); BLUEG=C('#4c6675')
WOOD=[C('#c08a52'),C('#b27d47'),C('#cc9860')]; WOOD2=C('#8a5a36'); MAG=C('#c2357f'); MAG2=C('#9e2a68'); RED=C('#c0272d'); RED2=C('#8f1d24'); PURP=C('#6d4a9c'); CARP=C('#a62c3c'); BLACK=C('#26262b'); PIPE=[C('#dfe4ea'),C('#c3ccd6')]; GOLD=C('#e0b04a'); GOLDG=C('#ffce4a',.7)
PETAL=C('#e0508f',.25); NAVY=C('#1d2458'); STAR=C('#fff6c8',1,'pulse'); MOON=C('#ffefaa',.9); LEAF=C('#3f9a48'); LEAF2=C('#74bf4a'); TRUNK=C('#6b4a2c'); STONE=C('#8f8a86'); SPOT=C('#fff2c4',.9)
def hsh(a,b,c=0):
    a,b,c=[np.asarray(q).astype(np.int64) for q in(a,b,c)]; h=(a*73856093^b*19349663^c*83492791)&0xffffffff; h=(h^(h>>15))*0x5bd1e995&0xffffffff; h=(h^(h>>13))*0x27d4eb2d&0xffffffff
    return ((h^(h>>15))&0xffff)/65536.
pick=lambda p,k:np.asarray(p,np.uint8)[np.minimum((np.asarray(k)*len(p)).astype(int),len(p)-1)]
ci=lambda x:int(round((x-X0)*S)); cj=lambda y:int(round((y-Y0)*S)); ck=lambda h:int(round(h*HS))
def box(x0,x1,y0,y1,h0,h1):
    a=[max(0,ci(x0)),min(NX,ci(x1)),max(0,cj(y0)),min(NY,cj(y1)),max(0,ck(h0)),min(NZ,ck(h1))]
    return (slice(a[0],a[1]),slice(a[2],a[3]),slice(a[4],a[5])),((np.arange(a[0],a[1])+.5)/S+X0).astype(F)[:,None,None],((np.arange(a[2],a[3])+.5)/S+Y0).astype(F)[None,:,None],((np.arange(a[4],a[5])+.5)/HS).astype(F)[None,None,:]
def put(s,m,c,empty=False):
    v=V[s]; m=np.broadcast_to(m,v.shape)
    if empty:m=m&(v==0)
    v[m]=np.broadcast_to(c,v.shape)[m]
def bx(x0,x1,y0,y1,h0,h1,c,empty=False): put(box(x0,x1,y0,y1,h0,h1)[0],True,c,empty)
rng=np.random.default_rng(1973); R=lambda a:a[int(rng.integers(len(a)))]
def erode(m,n=1):
    for _ in range(n): p=np.pad(m,1); m=m&p[2:,1:-1]&p[:-2,1:-1]&p[1:-1,2:]&p[1:-1,:-2]
    return m
# ================================================================ halls: axis x, start y, scale
HALL=dict(concert=(X0+101/S,48.,1.),opera=(X0+256/S,54.,.86),bistro=(-37.,30.,.42))
xs=((np.arange(NX)+.5)/S+X0)[:,None]; ys=((np.arange(NY)+.5)/S+Y0)[None,:]
bw=(ys<186-22*(np.abs(xs)/56)**5)&(np.abs(xs+.5)<55.5)
pod=(xs>-50)&(xs<45)&(ys>=28)&(ys<112)
for n in('concert','opera'):
    ax,y0,sc=HALL[n]; u=(xs-ax)/sc; s_=(ys-y0)/sc; w=np.interp(s_,[0,72,96,118,123,126],[25,25,22,17.5,14,0]); pod|=(np.abs(u)<w)&(s_<126)&(s_>20)
pod&=bw
# ================================================================ broadwalk and podium
ix,iy=np.arange(NX)[:,None],np.arange(NY)[None,:]
V[:,:,0:2][bw]=SLAB; V[:,:,2][bw]=pick(PAVE,hsh(ix//8+0*iy,iy//8+0*ix,1))[bw]
in1=erode(pod); in3=erode(pod,3); wall=pod&~in3; edge=pod&~in1
along=np.where((np.roll(pod,3,0)&np.roll(pod,-3,0)),ix,iy)      # position along the wall, for the vertical joints
for k in range(3,96):
    h=k/8; c=pick(PINK,hsh(along//10,k//24,7)); c=np.where(along%10==0,JOINT,c); L=V[:,:,k]
    if 34<=k<54: c=np.where(along%10==0,BRONZE,np.where(hsh(along//10,1,3)<.45,pick(LIT,hsh(along//10,2,5)),BLUEG)); c=np.where(iy<112,c,c)
    if k in(54,55): c=np.full_like(c,EDGE)
    L[wall]=c[wall]
    if k in(54,55): L[(np.abs(erode(bw)*1)>0)&~pod&(np.roll(pod,2,0)|np.roll(pod,-2,0)|np.roll(pod,2,1)|np.roll(pod,-2,1))&(ys>29)]=EDGE
FL=[(31,33),(63,65)]                                             # floors inside the podium
for a,b in FL: V[:,:,a:b-1][in1]=SLAB; V[:,:,b-1][in3]=np.where((((ix+3)//8)+((iy+3)//8))%2==0,FLOOR[0],FLOOR[1])[in3]
V[:,:,93:95][pod]=SLAB; V[:,:,95][pod]=pick(PAVE,hsh(ix//8+0*iy,iy//8+0*ix,2))[pod]; V[:,:,95][edge]=EDGE
for lv,(a,b) in enumerate([(3,31),(33,63),(65,93)]):              # rooms
    gx=(ix-24)%60<2; gy=(iy-8)%60<2; mx=(ix-24)%60; my=(iy-8)%60; door=np.where(gx,(my>17)&(my<24),(mx>17)&(mx<24)); off=hsh((ix-24)//60+0*iy,(iy-8)//60+0*ix,lv+20)
    w=in3&(gx|gy); V[:,:,a:b][w&~door]=WALL; V[:,:,a+18:b][w&door]=WALL
    rm=in3&~gx&~gy; l=rm&(mx%14<2)&(my%14<2)&(mx>4)&(my>4); V[:,:,b-1:b][l]=LAMP
    tb=rm&(mx>8)&(mx<17)&(my>9)&(my<13); cc=np.where(off<.3,WOOD2,np.where(off<.6,WOOD[0],np.where(off<.8,BLUEG,RED))); V[:,:,a:a+5][tb]=cc[tb][:,None]; ch=rm&(my==15)&(mx>8)&(mx<17)&(mx%4<2); V[:,:,a:a+3][ch]=BLACK
    pn=rm&(mx>28)&(mx<35)&(my>27)&(my<33)&(off>.5); V[:,:,a:a+7][pn]=BLACK; sh=rm&(mx<5)&(my>25)&(my<36)&(off<.5); V[:,:,a:a+14][sh]=WOOD2; V[:,:,a+3:a+12:4][sh]=R([GOLD,LEAF,MAG])
# the great steps, 48 of them, with the driveway below
s,X,Y,H=box(-46,42,4,28.75,0,PT); st=np.floor((Y-4)*S/2)+1; top=3+np.minimum(np.round(st*93/39),93); K=np.floor(H*HS)
put(s,(Y<28)&(K<top)&(K>=np.maximum(top-5,3)),np.where(st%2==0,STEP[0],STEP[1])); put(s,(K<top-4)&(K>2)&(Y<28)&((((X+46)%8)<.75)|(X>41.25)),pick(CONC,hsh(np.floor(X/2),np.floor(Y/2),np.floor(H))))
put(s,(Y<28)&(K<top+5)&(K>2)&((X<-45.25)|(X>41.25)),pick(PINK,hsh(np.floor(Y),np.floor(H/2),4)))
for x in(-24,-2,20): put(s,(np.abs(X-x)<.25)&(Y<28)&(K>=top)&(K<top+8)&((np.floor(Y*S)%8<1)|(K>=top+6)),BRONZE)
# ================================================================ the shells: all are pieces of a sphere with a radius of 75 m
RS=75.
def sphere(A,B,D):
    A,B,D=[np.array(q,float) for q in(A,B,D)]; a,b=B-A,D-A; n=np.cross(a,b); O=A+np.cross(np.dot(a,a)*b-np.dot(b,b)*a,n)/(2*np.dot(n,n)); rho=np.linalg.norm(O-A); n/=np.linalg.norm(n); q=n*np.sqrt(RS**2-rho**2)
    assert abs(np.linalg.norm(O-B)-rho)<1e-6 and abs(np.linalg.norm(O-D)-rho)<1e-6
    return min((O+q,O-q),key=lambda c:c[0]+c[2])
SH={1:dict(F=(20,22,0),T=(0,0,40),B=(0,33,19)),2:dict(F=(23,44,0),T=(0,68,51),B=(0,33,19)),3:dict(F=(20,73,0),T=(0,95,36.5),B=(0,60,23)),4:dict(F=(16,97,0),T=(0,119,23.5),B=(0,87,13.5))}
FOY={}
def hall(name,n,carpet):
    ax,y0,sc=HALL[name]; sB,X,Y,H=box(ax-27*sc,ax+27*sc,y0-9*sc,y0+(127 if n==4 else 72)*sc,PT,PT+51.3*sc); U=(X-ax)/sc; A=np.abs(U); Q=(Y-y0)/sc; h=(H-PT)/sc; v=V[sB]; e=1/sc
    rad=lambda c:np.sqrt((A-F(c[0]))**2+(Q-F(c[1]))**2+(h-F(c[2]))**2)
    def fan(c,Fo,T,B,th,kind,ext=None):
        r=rad(c); I=np.nonzero((r<RS)&(r>RS-th)); rr=r[I]; P=np.stack([A[I[0],0,0]-c[0],Q[0,I[1],0]-c[1],h[0,0,I[2]]-c[2]],1); c,Fo,T,B=[np.array(q,float) for q in(c,Fo,T,B)]
        a=(Fo-c)/RS; e1=T-c; e1-=a*(e1@a); e1/=np.linalg.norm(e1); e2=np.cross(a,e1); bb=B-c
        if bb@e2<0:e2=-e2
        tb=np.arctan2(bb@e2,bb@e1); t=np.arctan2(P@e2,P@e1); ok=(t>=0)&(t<=tb+.004)
        if ext is not None: ok|=(t<0)&(t>-.9)&ext[I]
        if kind>5: n3=np.cross(T-c,bb); n3*=np.sign(n3@(Fo-c)); ok&=P@n3>=-.3*RS**2*np.linalg.norm(n3)/RS**2/1.0
        I=tuple(i[ok] for i in I); t,P,rr=t[ok],P[ok],rr[ok]
        phi=np.arccos(np.clip(P@a/rr,-1,1))*RS; w=RS*np.sin(phi/RS)                              # metres from the foot, and width per radian
        nr=max(2,round(tb/.0955)); f=t/tb*nr; ri=np.floor(f); d=np.minimum(f-ri,1-(f-ri))*tb/nr*w   # ribs, and metres from their joints
        lid=np.abs((phi/5-np.abs(f-ri-.5)*1.1)%1-.5)*5                                      # chevron joints between the tile lids
        lidn=np.floor(phi/5-np.abs(f-ri-.5)*1.1+.5); col=pick(WHITE,hsh(ri+kind*50,lidn//2,kind)); col=np.where(((d<.14*e)|(lid<.13*e))&(w>24),CREAM,col); col=np.where((t*w<.55)&(kind<5),EDGE,col)
        con=RIB[0]; v[I]=np.where(rr>RS-.55*e,col,con); return I
    hit=np.zeros(v.shape,bool)
    for i in range(1,n+1): q=SH[i]; q['c']=sphere(q['F'],q['T'],q['B']); hit[fan(q['c'],q['F'],q['T'],q['B'],1.0*max(1,.8*e),i)]=True
    def gwall(i):
        q=SH[i]; c=q['c']; Fo,T,B=[np.array(q[k],float)-c for k in 'FTB']; nn=np.cross(Fo,T); nn/=np.linalg.norm(nn)
        if nn@B<0:nn=-nn
        sp=lambda hh:c[1]+(2.6-nn[0]*(A-c[0])-nn[2]*(hh-c[2]))/nn[1]
        return sp(h),sp,c
    def arc(i,c,B):
        a,b=[np.array(q,float)-c for q in(SH[i]['F'],B)]; w=np.arccos(a@b/RS**2); t=np.linspace(0,1,200)[:,None]; p=(np.sin((1-t)*w)*a+np.sin(t*w)*b)/np.sin(w)*(RS-.1)/RS+c; p=p[::-1]
        return np.interp(A,p[:,0],p[:,1]).astype(F),np.interp(A,p[:,0],p[:,2]).astype(F)
    side=[(1,2,SH[1]['B'])]+[(i,i+1,SH[i+1]['B']) for i in range(2,n)]; SC={}
    for i,j,B in side:
        ext=None
        
        c=sphere(SH[i]['F'],SH[j]['F'],B); SC[i]=c; hit[fan(c,SH[i]['F'],B,SH[j]['F'],.9*max(1,.8*e),5+i)]=True
        if i>1:   # a ledge from the upper edge of the side shell back to the glass wall
            g,_,_=gwall(i); Qe,he=arc(i,c,B); m=np.broadcast_to((h>he-1.1*e)&(h<=he)&(Q<Qe+.6)&(Q>g-.4*e),v.shape)&(rad(SH[i]['c'])<RS-.3)&(v==0); v[m]=WHITE[0]; hit[m]=True
    for i in range(1,n+1): f=SH[i]['F']; m=(np.abs(A-f[0]+.3)<1.5)&(np.abs(Q-f[1])<1.7)&(h<1.6-.3*np.abs(Q-f[1])); put(sB,m,CONC[0],True)
    # glass walls, set back from the mouths; the outer ones spread at the foot
    for i in range(1,n+1):
        q=SH[i]; c=q['c']; Fo,T,B=[np.array(q[k],float)-c for k in 'FTB']; nn=np.cross(Fo,T); nn/=np.linalg.norm(nn)
        if nn@B<0:nn=-nn
        last=i in(1,n); d_=1 if i>1 else -1; sp=lambda hh:c[1]+(2.6-nn[0]*(A-c[0])-nn[2]*(hh-c[2]))/nn[1]
        r=rad(c); m=r<RS-.9
        if last:
            hs=9.; g=np.where(h>=hs,sp(h),sp(F(hs))+d_*(hs-h)*.75*np.clip(1-(A/(q['F'][0]-1))**2,0,1)); m=m&(A<q['F'][0]+1)
        else:
            nx=SH[i+1]; cn=sphere(nx['F'],nx['T'],nx['B']); g=sp(h); Qe,he=arc(i,SC[i],nx['B']); m=m&(h>he-.3)&((Q<Qe)|(rad(cn)>RS-.6)&(rad(SC[i])>RS-.5))&(h>1)
        m=m&(np.abs(Q-g)<.30*e); mu=np.floor(U*sc*S+.01)%6==0; tr=np.floor(h*sc*HS+.01)%24<1; p1,p2=np.floor(np.floor(U*sc*S+.01)/6),np.floor(np.floor(h*sc*HS+.01)/24); k=hsh(p1,p2,i+9)
        put(sB,m,np.where(mu|tr,BRONZE,np.where(k<.5,pick(LIT,k*2),pick(GLASS,(k-.5)*2))),True)
    zin=np.where(hit[:,:,8:].any(2),hit[:,:,8:].argmax(2)+8,0)                                  # layers below the lowest shell above
    FOY[name]=(sB,zin); g=zin>14; L=V[sB[0],sB[1],95]; q_=((ix[sB[0]]//3+iy[:,sB[1]]//3)%4==0); L[g]=np.where(q_,GOLD,carpet)[g]
    return sB,U[:,:,0],Q[:,:,0],zin
def person(i,j,k,sit=False,c=None,hat=None):
    n=9 if sit else 14
    if not(2<i<NX-3 and 2<j<NY-3) or V[i:i+2,j,k:k+n].any() or (V[i:i+2,j,k-1]==0).any(): return 0
    b=c or R(COAT); q=k
    if not sit: V[i:i+2,j,k:k+5]=c or R(PANT); q=k+5
    V[i:i+2,j,q:q+6]=b; V[i:i+2,j,q+6:q+8]=R(SKIN); V[i:i+2,j,q+8]=hat or R(HAIR); return 1
COAT=[C(c) for c in('#2b2f3a','#7a1f2f','#24507a','#3a6b4a','#c98a2a','#e8dcc0','#b04a6a','#d8583a','#3aa0b0')]; PANT=[C('#222428'),C('#3a3a42'),C('#40588a')]; SKIN=[C('#f0c8a0'),C('#c99468'),C('#8a5a3c')]; HAIR=[C('#2a1d16'),C('#6b4426'),C('#d8b56a')]
seated=0
def auditorium(name,zin,sB,seatA,seatB,opera):
    global seated
    ax,y0,sc=HALL[name]; i0,j0=sB[0].start,sB[1].start; U=((np.arange(sB[0].start,sB[0].stop)+.5)/S+X0-ax)[:,None]; Q=((np.arange(sB[1].start,sB[1].stop)+.5)/S-y0)[None,:]/sc; A=np.abs(U)*np.ones_like(Q); Qm=Q*sc
    W=15.*sc; cl=np.minimum(((25-.04*(A/sc)**2)*sc*HS).astype(int)//2*2,zin-10); reg=(A<W)&(Q>31)&(Q<78); big=np.where(reg,cl,9999); lo=big.copy()
    for d_ in range(-14,15): lo=np.minimum(lo,np.roll(big,d_,1))
    cl=np.where(reg,lo,cl); inside=reg&(cl>10); core=(A<W-.75)&(Q>32)&(Q<77)&(cl>10)
    v=V[sB]; K=np.arange(v.shape[2]); c3=cl[:,:,None]; ringw=(inside&~core)[:,:,None]; vert=np.floor((np.where(np.abs(Q-54.5)>22.5,U,Qm))/1.5)%3
    cw=(WOOD2 if opera else WOOD[0]); wl=np.where(vert==0,BLACK if opera else WOOD[1],np.where(vert==1,RED2 if opera else WOOD[0],RED2 if opera else WOOD[2]))
    m=ringw&(K<c3+4); dr=(np.abs(Q-66)<1.3)[:,:,None]&(K<18)&(A>5)[:,:,None]; v[m&~dr]=np.broadcast_to(wl[:,:,None],v.shape)[m&~dr]
    band=np.floor(Qm*S+.01)//12%2; cc=np.where(band==0,WOOD[0],WOOD[2]) if not opera else np.where(band==0,BLACK,WOOD2)
    ci_=np.where(inside,cl,0); mxx=ci_.copy()
    for a_ in(-1,0,1):
        for b_ in(-1,0,1): mxx=np.maximum(mxx,np.roll(ci_,(a_,b_),(0,1)))
    m=inside[:,:,None]&(K>=c3)&(K<np.minimum(mxx+4,np.maximum(zin,cl+4))[:,:,None]); v[m]=np.broadcast_to(cc[:,:,None],v.shape)[m]; m=core[:,:,None]&(K>=4)&(K<c3); v[m]=0
    lp=core&(np.floor(U*S+.01)%16<2)&(np.floor(Qm*S+.01)%16<2); m=lp[:,:,None]&(K==c3); v[m]=SPOT
    # raked seats, looking to the south
    q0=(54.5 if opera else 52)*sc; jq=cj(y0+q0); Qc=(np.arange(sB[1].start,sB[1].stop)-jq)[None,:]; row=Qc//4; sub=Qc%4; nrow=int((77*sc-q0)*S/4); tr=core&(row>=0)&(row<nrow); lev=(row*3).astype(int); ail=(np.abs(np.abs(U)-W*.42)<.6)
    lev3=lev[:,:,None]*np.ones((U.shape[0],1,1),int); t3=tr[:,:,None]; lim=K<c3-20
    m=t3&(K>=np.maximum(lev3-3,0))&(K<lev3+3)&(K<c3-8); v[m]=(WOOD2 if opera else WOOD[1]); ui=np.floor(U*S+.01).astype(int); v[t3&(K<lev3-3)&(np.abs(ui+.5)[:,:,None]%22//2==5)&(K>=0)&(v==0)]=WOOD2; seat=tr&~ail&(ui%3<2)&(A<W-1.4)
    m=(seat&(sub==1))[:,:,None]&(K>=lev3+3)&(K<lev3+5)&lim; v[m]=seatA; m=(seat&(sub==2))[:,:,None]&(K>=lev3+3)&(K<lev3+9)&lim; v[m]=seatB
    for r_ in range(nrow):
        j=jq+r_*4+1
        for i in range(i0,i0+U.shape[0]):
            a=i-i0
            if ui[a,0]%3==0 and seat[a,min(j-j0,seat.shape[1]-1)] and seat[a+1,j-j0] and rng.random()<.62 and V[i,j,P0+r_*3+4]==seatA and not V[i,j,P0+r_*3+5]: seated+=person(i,j,P0+r_*3+5,True)
    return U,Q,Qm,A,core,cl,W,K,v
# ---------------------------------------------------------------- concert hall
sB,U_,Q_,zin=hall('concert',4,PURP); U,Q,Qm,A,core,cl,W,K,v=auditorium('concert',zin,sB,MAG,MAG2,False); c3=cl[:,:,None]
stg=core&(Q<51); v[:,:,0:8][stg]=WOOD[2]; v[:,:,7][stg&(np.floor(U*S+.01)%4==0)]=WOOD[0]
for n in range(4): m=core&(Q<39.5-n*1.6)&(A<11); v[:,:,8:8+(n+1)*8][m]=WOOD[1]                       # terraces for the choir
org=core&(Q<33.6)&(A<10.5); hp=(70+50*np.abs(np.cos(U*.62))+20*(1-A/11)).astype(int); pi=np.floor(U*S+.01)%3
m=org[:,:,None]&(K>=8)&(K<50); v[m]=WOOD2; m=org[:,:,None]&(K>=50)&(K<np.minimum(hp[:,:,None]*np.ones((1,Q.shape[1],1),int),c3-6)); v[m]=np.broadcast_to(np.where(pi==2,WOOD2,np.where(pi==0,PIPE[0],PIPE[1]))[:,:,None],v.shape)[m]
ax,y0,_=HALL['concert']
for n in range(4):
    for x in np.arange(-10,10,.75): person(ci(ax+x),cj(y0+38.6-n*1.6),P0+8+(n+1)*8,False,BLACK if n%2 else C('#f2efe6'))
for r_,z in((3.2,0),(4.8,0),(6.4,0),(8.0,0)):                                                          # the orchestra around the conductor
    for a in np.linspace(.12,np.pi-.12,int(r_*2.6)):
        i,j=ci(ax+r_*np.cos(a)*1.25),cj(y0+49.2-r_*np.sin(a)); V[i:i+2,j,P0+8:P0+11]=np.where(V[i:i+2,j,P0+8:P0+11]==0,DARK,V[i:i+2,j,P0+8:P0+11])
        if person(i,j,P0+11,True,BLACK) and not V[i:i+2,j+1,P0+8:P0+15].any(): V[i:i+2,j+1,P0+8:P0+11]=DARK; V[i,j+1,P0+11:P0+15]=R([GOLD,WOOD2,WOOD[0],GOLD])
bx(ax-.5,ax+.5,y0+49.5,y0+50.5,PT+1,PT+1.5,RED); print('conductor',person(ci(ax+.1),cj(y0+50),P0+10,False,BLACK))
for x,y in((-8,41.5),(-4,41.5),(-2.2,45),(4,41.5),(8,41.5),(-6,45.2),(6,45.2),(2.2,45),(-9.5,45),(9.5,45)):   # acoustic petals hang from the ceiling
    s,X,Y,H=box(ax+x-1.8,ax+x+1.8,y0+y-1.8,y0+y+1.8,(P0+86)/HS,(P0+90)/HS); rr=np.hypot(X-ax-x,Y-y0-y); put(s,(rr<1.7)&(rr>.5)|(rr<1.7)&(H<(P0+88)/HS),PETAL,True)
    i,j=ci(ax+x),cj(y0+y); t=P0+90
    while t<NZ and V[i,j,t]==0:t+=1
    V[i,j,P0+88:t]=PIPE[1]
# ---------------------------------------------------------------- opera: the Joan Sutherland Theatre with the Magic Flute
sB,U_,Q_,zin=hall('opera',4,CARP); U,Q,Qm,A,core,cl,W,K,v=auditorium('opera',zin,sB,RED,RED2,True); c3=cl[:,:,None]; ax,y0,sc=HALL['opera']
stg=core&(Q<50.6); v[:,:,0:8][stg]=WOOD2; v[:,:,7][stg&((np.floor(U*S/2+.01)+np.floor(Qm*S/2+.01))%2==0)]=NAVY
pro=core&(np.abs(Q-49.6)<.7); op=(A<8.2)[:,:,None]&(K>=8)&(K<76-(A[:,:,None]/8.2)**4*14); m=pro[:,:,None]&(K<c3)&~op; v[m]=BLACK; m=(core&(Q>50.15)&(Q<50.9))[:,:,None]&(K>=8)&(K<c3)&~op&((A<8.9)[:,:,None])&(K<84); v[m]=GOLD
cur=core&(np.abs(Q-48.2)<.45); fold=np.floor(U*S+.01)%4<2; m=cur[:,:,None]&(((A>6.6-0*A)[:,:,None])|(K>66))&(K>=8)&(K<c3); v[m]=np.broadcast_to(np.where(fold,RED,RED2)[:,:,None],v.shape)[m]
bk=core&(Q>33)&(Q<33.6); st=hsh(np.floor(U*S+.01)*np.ones_like(Q),0*U+0*Q,3); sky=np.where(hsh(np.floor(U*S+.01)[:,:,None],0,K[None,None,:])<.022,STAR,NAVY); mo=(np.hypot(U+3.6,0)[:,:,None]**2+((K/HS-8.6)**2)<2.1**2)&~((U+2.7)[:,:,None]**2+(K/HS-9.1)**2<1.8**2); sky=np.where(mo,MOON,sky); m=bk[:,:,None]&(K>=8)&(K<np.minimum(c3,92)); v[m]=np.broadcast_to(sky,v.shape)[m]
def at(x,q): return ci(ax+x),cj(y0+q*sc)
for x,q in((-6.6,38),(-6.2,43),(5.6,37),(6.0,42)):                                                    # trees and a temple on the stage
    i,j=at(x,q); V[i:i+2,j:j+2,P0+8:P0+26]=TRUNK
    for z in range(18): r_=5.2*np.sqrt(max(0,1-((z-8)/10)**2)); a,b=np.ogrid[-6:7,-6:7]; b_=V[i-6:i+7,j-6:j+7,P0+22+z]; b_[(np.hypot(a,b)<r_)&(b_==0)]=LEAF if z%3 else LEAF2
i,j=at(1.2,35)
for a in(0,5,10): V[i+a:i+a+2,j:j+2,P0+8:P0+30]=FLOOR[0]
V[i-1:i+13,j-1:j+3,P0+30:P0+33]=FLOOR[1]; V[i+1:i+11,j-1:j+3,P0+33:P0+36]=FLOOR[0]
i,j=at(-2.4,42); 
for z in range(12): r_=max(1,int(4-z*.28)); V[i-r_:i+r_,j-r_:j+r_,P0+8+z]=NAVY if z%4 else STAR
V[i-1:i+1,j,P0+20:P0+26]=NAVY; V[i-1:i+1,j,P0+26:P0+28]=SKIN[0]; V[i-3:i+3,j,P0+28]=GOLDG; V[i-3:i+3:2,j,P0+29:P0+32]=GOLDG
i,j=at(-4.6,45); person(i,j,P0+8,False,LEAF,RED); i,j=at(3.4,45); person(i,j,P0+8,False,C('#f2efe6'),GOLD); i,j=at(4.6,44); person(i,j,P0+8,False,C('#7a1f2f'))
for r_ in(1.0,2.0,3.0):
    for x in np.arange(-7,7,1.):                                                                       # the pit
        i,j=ci(ax+x),cj(y0+51.0*sc+r_-.2); V[i:i+2,j,P0:P0+3]=np.where(V[i:i+2,j,P0:P0+3]==0,DARK,V[i:i+2,j,P0:P0+3]); person(i,j,P0+3,True,BLACK)
# ---------------------------------------------------------------- restaurant
sB,U_,Q_,zin=hall('bistro',2,WOOD[0]); ax,y0,sc=HALL['bistro']
for x in np.arange(-6,6.5,2.5):
    for y in np.arange(33,56,2.5):
        i,j=ci(ax+x),cj(y)
        if zin[i-sB[0].start,j-sB[1].start]>30 and not V[i-2:i+4,j-3:j+4,P0:P0+20].any():
            V[i:i+2,j:j+2,P0:P0+4]=WOOD2; V[i-1:i+3,j-1:j+3,P0+4]=C('#f2efe6'); V[i,j,P0+5:P0+7]=LAMP
            for d in(-2,3): V[i:i+2,j+d,P0:P0+3]=RED2; person(i,j+d,P0+3,True)
print('seated',seated)
# ================================================================ life around: people, bars, lamps
cnt=0
for n in('concert','opera'):
    ax,y0,sc=HALL[n]
    for x in(-6,0,6): 
        s,X,Y,H=box(ax+x*sc-2,ax+x*sc+2,y0+94*sc,y0+94*sc+.75,PT,PT+1.25); 
        if not V[s].any(): V[s]=WOOD2; V[s][:,:,-1]=FLOOR[0]
    for _ in range(340): cnt+=person(ci(ax+rng.uniform(-19,19)*sc),cj(y0+rng.uniform(4,112)*sc),P0)
for _ in range(400): cnt+=person(ci(rng.uniform(-49,44)),cj(rng.uniform(29,150)),P0)
for _ in range(340): cnt+=person(ci(rng.uniform(-55,54)),cj(rng.uniform(.5,184)),3)
for _ in range(260):
    j=cj(rng.uniform(4.2,27.8)); i=ci(rng.uniform(-45,41)); k=3+int(min(round(((j-cj(4))//2+1)*93/39),93))
    if V[i,j,k]==0 and V[i,j,k-1]>0: cnt+=person(i,j,k)
for a in range(3,(P0-20),31):
    for _ in range(400): cnt+=person(int(rng.integers(30,NX-50)),int(rng.integers(100,NY-45)),{3:3,34:33,65:65}[a])
for x,y in [(x,y) for y in range(8,172,12) for x in(-53,52)]:                                          # lanterns along the water
    i,j=ci(x),cj(y)
    if bw[i-2:i+3,j-2:j+3].all() and not pod[i-3:i+4,j-3:j+4].any() and not V[i-1:i+3,j-1:j+3,3:40].any(): V[i:i+2,j:j+2,3:25]=BRONZE; V[i-1:i+3,j-1:j+3,25:29]=LAMP
rail=(erode(bw)&~erode(bw,2))&(ys>1); post=(ix+iy)%6==0; V[:,:,3:9][rail&post]=BRONZE; V[:,:,9][rail]=BRONZE
r2=pod&~erode(pod,2)&erode(pod)&(ys>29); fr=(V[:,:,96:104]==0).all(2); V[:,:,96:103][r2&fr&post]=BRONZE; V[:,:,103][r2&fr]=BRONZE
print('people',cnt,'colours',len(PAL)-1)
V.transpose(2,1,0).tofile('v.raw'); json.dump(dict(pal=PAL,dim=[NX,NY,NZ],o=[-NX//2,-NY//2]),open('meta.json','w')); print('cells',int((V>0).sum()),[np.argwhere(V.any(a))[[0,-1],0].tolist() for a in((1,2),(0,2),(0,1))])
