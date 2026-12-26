# Olympiastadion Muenchen, 2.5 cells and 6.25 layers per metre (true proportions: a layer is 0.4 of a cell). Writes *.raw, meta.json and seats.raw to the current folder.
# U(h): layer of a height that is given in half cells, the unit in which the model was drawn first. Levels are converted, never thicknesses.
# x = north, y = west (roofed stand at the back), z = up from the pitch.
import numpy as np, sys
from vlib import *
L=Lib(); C=L.C
NX,NY,NZ=768,640,254; X0,Y0=-153.6,-112.; S_=2.5; T0=128; PO=30   # PO: ground outside in half cells, 6 m above the pitch
def U(h): return np.floor(np.asarray(h)*1.25+.5).astype(int)
PL=int(U(PO))
def smooth(t): t=np.clip(t,0,1); return t*t*(3-2*t)
x=((np.arange(NX)+.5)/S_+X0)[:,None]; y=((np.arange(NY)+.5)/S_+Y0)[None,:]
ix=np.arange(NX)[:,None]+np.zeros((1,NY),int); iy=np.arange(NY)[None,:]+np.zeros((NX,1),int)
HL=42.2; cx=np.clip(x,-HL,HL); dx=x-cx; q=np.hypot(dx,y); x2=x+0*y; y2=y+0*x; ny=y2/np.maximum(q,1e-6)
# ---- colours
# LDraw codes; the light of lamps and of the roof is free. LDraw has no two greens as near to each other as the old ones: the light stripes of the pitch
# are the same green with a faint light in it (more of it would shine at night), and the patches of the lawn are studs next to smooth tiles
SEAT=[C(2),C(10),C(288),C(74)]
for c_ in SEAT: L.pal[c_]['_one']=1   # every seat is a brick of its own; before any other colour, so that nothing else gets these entries
GRA=[C(10,stud=True),C(10,.11,stud=True,light='#6fdc58')]; LINE=C(15); TRK=C(508); TRL=C(12); INF=C(4,.07,light='#d08060'); SOIL=C(86); SOI2=C(370); CONC=C(503); CON2=C(71); PATH=C(503); GANG=C(15); STEP=C(15); UNDER=C(71)
LAWN=[C(10,stud=True),C(10),C(10,stud=True)]; LAWU=C(10)
SKIN=[C(78),C(371),C(422),C(125)]; CLO=[C(c) for c in(4,1,14,15,462,219,321,29,0,27)]; FLASH=C(15,1,'blink')
HAIR=C(70); GLASS=C(0); LIT=C(18,.65,light='#ffd98a'); LEAF=[C(2),C(10),C(2),C(10)]; BARK=C(70); MAST=C(15); MAS2=C(151); CAB=MAST; LAMP=C(15,1,light='#fff6d8')
NET=C(72); PAN=[C(151,.3,light='#a8d4f0')]*3+[C(151,.2,light='#9cc8e4')]*3+[C(15,.1,light='#b8dcf0'),C(151,.12,light='#8fbbd8')]; EDGE=C(15,.1,light='#f4f7f9')
V=np.zeros((NX,NY,NZ),np.uint8)
# ---- heights of stands, banks and the land outside
Q0=51.; row=.8
R=np.rint(40+22*smooth((ny-.1)/.8)+5*smooth((-ny-.2)/.7)).astype(int)
def rise(r): return np.rint(7+1.6*r+.009*r*r).astype(int)
r=np.floor((q-Q0)/row).astype(int); k=np.floor((q-Q0)/row*2).astype(int)%2
stand=(q>=Q0)&(r<R); rim=(q>=Q0)&(r>=R)&(r<R+3); H=np.zeros((NX,NY),int); H[stand]=rise(r)[stand]; TR=rise(R); H[rim]=TR[rim]
Ho=H; p=(q-(Q0+(R+3)*row))*S_
bank=p>=0; west=smooth((ny-.35)/.25)
isl=((np.abs(x2)/152.)**5+(np.abs((y2-16)/127.)**5))<1
fall=np.maximum(PO,TR-np.rint(p*1.6).astype(int)); Ho[bank]=np.where(ny>.55,PO,fall)[bank]
Ho[~isl]=0; infield=q<Q0; Ho[infield]=2
# ---- surface colour
S=np.zeros((NX,NY),np.uint8); h1=hsh(ix//2,iy//2,1); h2=hsh(ix,iy,2)
S[:]=np.array(LAWN)[(hsh(ix//5,iy//5,7)*3).astype(int)]
S[infield]=np.array(GRA)[(np.floor((x2+52.5)/7.5).astype(int)%2)][infield]
trk=(q>=36.5)&(q<46.5); lane=np.floor((q-36.5)*S_).astype(int); S[trk]=np.where(lane%3==0,TRL,TRK)[trk]; S[(q>=46.5)&infield]=np.where(q<49.5,INF,CONC)[(q>=46.5)&infield]
S[trk&(np.abs(x2-HL)<.25)&(y2>0)]=LINE
S[(np.abs(x2)>54.5)&(q<36.3)]=INF
cxp=np.abs(x2); cyp=np.abs(y2); w=.21
fld=(cxp<52.5+w)&(cyp<34+w); ln=fld&((np.abs(cxp-52.5)<w)|(np.abs(cyp-34)<w)|(ix==NX//2)|(np.abs(np.hypot(x2,y2)-9.15)<w)|(np.hypot(x2,y2)<.5))
for a,b in((16.5,20.16),(5.5,9.16)): ln|=(cxp<=52.5)&((np.abs(cxp-(52.5-a))<w)&(cyp<b+w)|(np.abs(cyp-b)<w)&(cxp>52.5-a))
ln|=(np.abs(np.hypot(cxp-41.5,y2)-9.15)<w)&(cxp<36)|(np.hypot(cxp-41.5,y2)<.3); S[ln]=LINE
# stands: rows, gangway, aisles
th=np.arctan2(np.abs(y2),np.abs(dx+0*y)); f=np.where(np.abs(x2)<=HL,(x2+HL)/(2*HL)*8,th/np.pi*22); sp=np.where(np.abs(x2)<=HL,2*HL/8,np.pi*q/22); ais=np.abs(f-np.rint(f))*sp<.62
gang=stand&((r==26)|(r==27)); S[stand]=np.where(ais,STEP,np.where(k==0,CONC,CON2))[stand]; S[gang]=GANG; S[rim]=PATH
par=(q>=Q0)&(r==R+2)&isl; Ho[par]+=5; S[par]=CONC
way=bank&isl&((ny>.55)&(p<34)|(ny<=.55)&(Ho==PO)&(p<(TR-PO)/1.6+13)); S[way]=PATH
S[bank&(ny<=.55)&(p<2)]=PATH
seat=stand&~gang&~ais&(k==1)&(r>0)
# ---- a shell of plates: from just below the lowest neighbour up to the surface
H=U(Ho); Hp=np.pad(H,1); low=np.minimum.reduce([Hp[2:,1:-1],Hp[:-2,1:-1],Hp[1:-1,2:],Hp[1:-1,:-2],H]); bot=np.maximum(0,low-3-(H-low>=4)); bot[H==0]=0
Z=np.arange(NZ)
cliff=H-low>15; S2=np.where(np.isin(S,LAWN),LAWU,UNDER)   # second layer: the steps of the bank show it
fac=np.where(np.abs(x2)<=HL,x2,(q)*np.sign(x2)*(np.pi/2-th))   # metres along the outer wall
for z in range(int(H.max())+1):
    m=(z<H)&(z>=bot); topm=z==H-1; v=np.where(topm,S,np.where(z==H-2,S2,UNDER))
    ed=cliff&~topm
    v=np.where(ed&~(rim|stand)&((z>=PL)|(bot==0)),np.where((z//4+ix//7+iy//7)%3==0,SOI2,SOIL),v)
    wall=ed&rim&(z>=PL); zo=int((z-PL+.5)*.8); e=zo%18; rib=np.floor(fac*S_).astype(int)%10<2; win=~rib&(e>=5)&(e<15)&(z>PL)
    v=np.where(wall,np.where(win,np.where(hsh(np.floor(fac*S_/10),zo//18,4)<.45,LIT,GLASS),np.where(rib,MAS2,CONC)),v)
    if z>=H.min(): V[:,:,z]=np.where(m,v,0)
    col=((ix%16<2)&(iy%16<2)|(ix%16>7)&(ix%16<10)&(iy%16>7)&(iy%16<10))&(z<bot)&(H>0); V[:,:,z][col]=UNDER
# hoarding in front of the first row, seats and people
def put(m,dz,col):
    a=np.argwhere(m); zz=H[m]+dz; V[a[:,0],a[:,1],zz]=np.broadcast_to(col,m.shape)[m]
put(seat,0,np.array(SEAT)[(h2*4).astype(int)])
occ=float(sys.argv[1]) if len(sys.argv)>1 else .7
crowd=seat&(hsh(ix,iy,11)<occ*(.75+.5*hsh(ix//14,iy//14,12))); hc=hsh(ix,iy,13)
for k_ in(1,2): put(crowd,k_,np.array(CLO)[(hc*10).astype(int)])
hd=hsh(ix,iy,14); put(crowd,3,np.where(hd<.012,FLASH,np.array(SKIN+[HAIR])[(hd*5).astype(int)]))
np.c_[np.argwhere(seat),H[seat]].astype(np.int32).tofile('seats.raw')   # x, y, layer: for verify.mjs
print('seats',int(seat.sum()),'people',int(crowd.sum()),'rim west/end m',H[rim&(ny>.99)].max()/6.25,H[rim&(np.abs(ny)<.02)].max()/6.25)
# ---- trees outside
rng=np.random.default_rng(1972); trees=[]
ok=bank&isl&~way&(Ho==PO)
for i in range(9000):
    a,b=rng.integers(8,NX-8),rng.integers(8,NY-8); rad=int(rng.integers(5,9)) 
    if a%T0<rad or a%T0>T0-rad-1 or b%T0<rad or b%T0>T0-rad-1: continue
    if not ok[a-4:a+5,b-4:b+5].all() or not isl[max(a-rad,0):a+rad,max(b-rad,0):b+rad].all() or any((a-c)**2+(b-d)**2<(rad+e-1)**2 for c,d,e in trees): continue
    if b>NY-150 and abs(a-NX/2)<330 and q[a,b]<122: continue
    trees.append((a,b,rad))
    t=int(rng.integers(8,14)); t=int(U(t)); V[a:a+2,b:b+2,PL:PL+t+int(U(rad))]=BARK; col=LEAF[int(rng.integers(4))]
    for z in range(int(U(3*rad))):
        zz=(z+.5)/int(U(3*rad))*2-1; rr=rad*np.sqrt(1-zz*zz); g=np.hypot(np.arange(-rad,rad)[:,None],np.arange(-rad,rad)[None,:])<rr
        W=V[a-rad+1:a+rad+1,b-rad+1:b+rad+1,PL+t+z]; W[g&(W==0)]=col
print('trees',len(trees),'random state',rng.bit_generator.state['state']['state']%10**8)
# ---- roof: nine nets on eight masts
RR=90.; ang=np.arctan2(dx+0*y,y2); s=cx+0*y+RR*ang; SW=42.2; HALF=4.5*SW
def pos(sv,qv):
    c=np.clip(sv,-HL,HL); a=(sv-c)/RR; return c+qv*np.sin(a),qv*np.cos(a)
net=np.floor(s/SW+4.5).astype(int); u=(s/SW+4.5)-net-.5   # u: -0.5..0.5 across one net
end=smooth((np.abs(s)-105)/(HALF-105)); QF=57+51*end**1.5; QB=106+4.5*(1-(2*np.abs(u))**2)*0+3.5*(2*np.abs(u))**3
t=(q-QF)/np.maximum(QB-QF,.01); inr=(np.abs(s)<HALF)&(t>=0)&(t<1)&(q<110.2)
def whole(m):   # without the shreds at both ends that touch the roof nowhere
    g=np.zeros_like(m); g[NX//2,np.argmax(m[NX//2])]=True
    while True:
        n=dilate(g)&m
        if (n==g).all(): return g
        g=n
inr=whole(inr)
base=39-9*np.clip(t,0,1)**1.6; base=base*(1-end)+15*end
cq=QF+.60*(QB-QF); du=u*SW*np.maximum(q,60)/RR; du=np.where(np.abs(x2)<=HL,u*SW,du); rho=np.clip(np.hypot(du,(q-cq)*.9)/27.,0,1)
amp=21*(1-.45*end); hr=base+amp*(1-rho)**1.9-3.2*(2*np.abs(u))**4*np.sin(np.pi*np.clip(t,0,1))+1.6*(1-(2*u)**2)*(1-np.clip(t,0,1))
HR=np.rint(hr*6.25).astype(int); HR[~inr]=0
clr=(HR-H)[inr&(stand|rim)]; print('roof area m2',inr.sum()/6.25,'top m',hr[inr].max(),'smallest clearance over the stand, layers',clr.min(), 'under 17:',(clr<17).sum())
big=np.where(inr,HR,99999); Bp=np.pad(big,1,constant_values=99999); lo=np.minimum.reduce([Bp[2:,1:-1],Bp[:-2,1:-1],Bp[1:-1,2:],Bp[1:-1,:-2],big])-3   # four layers = the 1.5 cells of before
UROOF=C(151,.1,light='#a4c4d8'); inn=erode(erode(inr)); edge=inr&~inn; ds=np.floor((u+.5)*14*7.7).astype(int)%7==0; dq=np.floor((q-57)*S_).astype(int)%8==0
seam=(np.abs(u)>.488)
RC=np.where(edge|seam,EDGE,np.where(ds|dq,NET,np.array(PAN)[(hsh(np.floor((u+.5)*15.4)+net*20,np.floor((q-57)*S_/8),21)*8).astype(int)]))
fl=np.where(inr&(q-QF<1.2),5,0)   # the thick front cable
lamp=inr&(q-QF>=1.6)&(q-QF<4.4)&(np.floor(s/1.6).astype(int)%6<2)&(np.abs(s)<150)
z0=int(lo[inr].min())-10; zt=int(HR.max())+1; W=np.zeros((NX,NY,zt-z0),np.uint8)
for z in range(z0,zt):
    m=inr&(z<=HR)&(z>=lo-fl); W[:,:,z-z0]=np.where(m,np.where(z==HR,RC,UROOF),0); g=lamp&(z<lo)&(z>=lo-6); W[:,:,z-z0][g]=np.where(z<lo-2,LAMP,NET)[g]
# ---- masts and cables
OC=np.zeros((NX+60,NY+60,500),bool); OC[:NX,:NY,z0:zt]=W>0   # what is taken in the whole model
def cable(A,P,Q,col,skip=0):
    P,Q=np.array(P,float),np.array(Q,float); n=int(4*max(abs(Q[0]-P[0]),abs(Q[1]-P[1]),1)); last=None
    for i in range(n+1):
        c=P+(Q-P)*i/n; a,b,z=int(c[0]),int(c[1]),c[2]
        if last is None: last=(a,b,z); continue
        if (a,b)==last[:2]: continue
        for (e,f_) in ([(a,b)] if a==last[0] or b==last[1] else [(a,last[1]),(last[0],b),(a,b)]):
            z1,z2=sorted((last[2],z)); lz=int(np.floor(z1))-4; hz=int(np.ceil(z2))+1; A.append((e,f_,max(lz,0),hz,col))
        last=(a,b,z)
for i in range(8):
    CUT=165 if i in(0,7) else 250   # the upper part may be 256 layers high
    sb=(i-3.5)*SW; fx,fy=pos(sb,113.5); hx,hy=pos(sb,117.5); top=(78-2.2*abs(i-3.5)**1.3)*6.25; cells={}
    def disc(z):
        g=(z-PL)/(top-PL); rad=1.5+3.2*np.sin(np.pi*np.clip(g,0,1))**.8; X_=(fx+(hx-fx)*g-X0)*S_; Y_=(fy+(hy-fy)*g-Y0)*S_
        a=np.arange(int(X_)-6,int(X_)+8); b=np.arange(int(Y_)-6,int(Y_)+8); return a,b,np.hypot(a[:,None]+.5-X_,b[None,:]+.5-Y_)<rad
    for z in range(PL,CUT):
        a,b,g=disc(z); a_=np.clip(a,0,NX-1); b_=np.clip(b,0,NY-1); W2=V[np.ix_(a_,b_,[z])][:,:,0]; V[np.ix_(a_,b_,[z])]=np.where(g,MAST,W2)[:,:,None]
    fa,fb=int((fx-X0)*S_),int((fy-Y0)*S_); F=V[max(fa-9,0):fa+10,fb-9:fb+10,PL:PL+5]; F[F==0]=CONC
    M=np.zeros((NX+60,NY+60,int(top)+3-CUT),np.uint8); lines=[]; tp=((hx-X0)*S_,(hy-Y0)*S_,top-10)
    for sg in(-1,1):
        px,py=pos(sb+sg*SW/2,106*0+0); n=int(np.floor((sb+sg*SW/2)/SW+4.5)); sc=sb+sg*SW/2; ee=float(smooth((abs(sc)-105)/(HALF-105))); qf=57+51*ee**1.5; qc=qf+.6*(106-qf); px,py=pos(sc,qc)
        ca,cb=int((px-X0)*S_),int((py-Y0)*S_); cable(lines,tp,(ca+.5,cb+.5,HR[ca,cb]+1),CAB)
    for a,b,lz,hz,c in lines: M[a,b,max(lz-CUT,0):max(hz-CUT,0)]=c
    for z in range(CUT,int(top)+1):
        a,b,g=disc(z); M[np.ix_(a,b,[z-CUT])]=np.where(g,MAST,M[np.ix_(a,b,[z-CUT])][:,:,0])[:,:,None]
    n=f'Mast {i+1}'; L.assembly(n+' oben',[[n,0,0,0,0]])
    # two back stays down to the ground, in the ground tiles
    st=[]; 
    for sg in(-1,1):
        for sd,bk in [(d_,b_) for b_ in(132,128,124,121) for d_ in((9,11,5,13,7,3) if i in(5,6) else (7,9,5,11,13,3))]:   # the part in the ground tiles must not cross a tile border
            gx_,gy_=pos(sb+sg*sd,bk); gx_=np.clip(gx_,-146,146); gy_=min(gy_,134); G=np.array([(gx_-X0)*S_,(gy_-Y0)*S_,PL]); c=[]; cable(c,G,np.array(tp),CAB)
            if len({(a//T0,b//T0) for a,b,lz,hz,_ in c if lz<CUT})==1 and all(0<=a<NX and 0<=b<NY for a,b,*_ in c) and isl[int(G[0]),int(G[1])]: break
        else: print('  back stay crosses a tile border',i,sg)
        st+=c
    for a,b,lz,hz,c in st:
        if 0<=a<NX and 0<=b<NY:
            Q_=V[a,b,PL:min(hz,CUT)]; w_=np.arange(PL,min(hz,CUT))>=lz; Q_[w_&(Q_==0)]=c
            if hz>CUT: M[a,b,max(lz-CUT,0):hz-CUT]=np.where(M[a,b,max(lz-CUT,0):hz-CUT]==0,c,M[a,b,max(lz-CUT,0):hz-CUT])
    O_=OC[:NX+60,:NY+60,CUT:CUT+M.shape[2]]; M[O_]=0; O_|=M>0; L.part(n,M,(0,0,CUT))   # the roof and the mast before come first where cables meet
# ---- cut into tiles
for i in range(6):
    for j in range(5):
        t_=V[i*T0:(i+1)*T0,j*T0:(j+1)*T0]
        if t_.any(): n=f'Feld {"ABCDEF"[i]}{j+1}'; L.part(n,t_,(i*T0,j*T0,0)); L.assembly(n+' ganz',[[n,0,0,0,0]])
OC[:NX,:NY,:NZ]|=V>0
# roof: six columns of two pieces. The two upper layers end two cells before the lower ones, so each piece lies on the edge of the one before it and the roof holds together.
XC=NX//2+126*np.arange(-2,3); cu,cl=np.searchsorted(XC,ix,'right'),np.searchsorted(XC,ix-2,'right'); yr=[np.argwhere(inr&((cu==c)|(cl==c)))[:,1] for c in range(6)]; YC=np.array([(l.min()+l.max()+1)//2 for l in yr])
up_=cu*2+(iy>=YC[cu]); dn_=cl*2+(iy-2>=YC[cl]); lev=np.arange(z0,zt)[None,None,:]; upper=lev>=(HR-1)[:,:,None]
for i in range(12): L.part(f'Dach {i+1}',np.where(np.where(upper,(up_==i)[:,:,None],(dn_==i)[:,:,None]),W,0),(0,0,z0)); L.assembly(f'Dach {i+1} ganz',[[f'Dach {i+1}',0,0,0,0]])
# ---- score board: faces +x, used at both ends
F={'M':'10001 11011 10101 10001 10001 10001 10001','U':'10001 00000 10001 10001 10001 10001 01110','N':'10001 11001 10101 10101 10011 10001 10001','C':'01110 10001 10000 10000 10000 10001 01110','H':'10001 10001 10001 11111 10001 10001 10001','E':'11111 10000 10000 11110 10000 10000 11111','1':'00100 01100 00100 00100 00100 00100 01110','9':'01110 10001 10001 01111 00001 00001 01110','7':'11111 00001 00010 00100 00100 01000 01000','2':'01110 10001 00001 00110 01000 10000 11111',' ':' '.join(['00000']*7)}
def stand(name,B,x_,y_,z_):   # puts B at its place in the whole model; what is taken there stays
    O_=OC[x_:x_+B.shape[0],y_:y_+B.shape[1],z_:z_+B.shape[2]]; B[O_]=0; O_|=B>0; L.part(name,B,(x_,y_,z_)); L.assembly(name+' ganz',[[name,0,0,0,0]])
def board(name,face,x_,y_):   # B begins at the pitch; the posts go down to the bank
    B=np.zeros((6,60,U(160)),np.uint8); BD=C(0); FR=C(151); TX=C(191,1,light='#ffb93a'); f_=4 if face>0 else 0
    for a in range(1,4):
        for b in(*range(8,12),*range(48,52)): B[a,b,H[x_+a,y_+b]:U(110)]=FR
    B[0:5,:,U(110):U(160)]=FR; B[f_,2:58,U(113):U(157)]=BD; ro=(0,2,5,7,10,12,15,17)   # seven rows of two cells = 17.5 layers
    for t_,z in(('MUNCHEN',172),('1972',145)):
        wd=len(t_)*6-1; o=(60-wd)//2
        for n,ch in enumerate(t_):
            for a,rw in enumerate(F[ch].split()):
                for b,bit in enumerate(rw):
                    if bit=='1': c=o+n*6+b; c=c if face>0 else 59-c; B[f_,c,z+ro[6-a]:z+ro[7-a]]=TX
    stand(name,B,x_,y_,0)
board('Anzeigetafel Sued',1,57,250); board('Anzeigetafel Nord',-1,706,250)
# ---- olympic flame
g=np.hypot(np.arange(-12,12)[:,None]+.5,np.arange(-12,12)[None,:]+.5); FX,FY,FZ=287,38,int(U(84)); B=np.zeros((24,24,FZ+int(U(74))),np.uint8); FI=[C(462,1,'flicker',light='#ff7a1a'),C(191,1,'flicker',light='#ffc22e'),C(123,1,'flicker',light='#ff4a1a')]
for z in range(FZ+int(U(40))): B[:,:,z][(g<(5 if z<FZ+4 else 2.2))&(z>=H[FX:FX+24,FY:FY+24])]=MAS2
for z in range(int(U(38)),int(U(48))): B[:,:,FZ+z][(g<2.2+((z+.5)*.8-37.5)*.85)]=MAST if z%5 else MAS2
gi=np.arange(24)[:,None]; gj=np.arange(24)[None,:]
for z in range(int(U(47)),int(U(74))):
    zo=(z+.5)*.8-.5; f_=max(0,(zo-47)/27); m=g<9.4*(1-f_)**1.05*(1+.18*np.sin(3*np.arctan2(gj-11.5+0*gi,gi-11.5+0*gj)+zo*.35)); hh=hsh(gi//2,gj//2,int(zo)//3)+f_*.9-g/30; B[:,:,FZ+z][m]=np.where(hh<.45,FI[1],np.where(hh<1.0,FI[0],FI[2]))[m]
for z in range(FZ+5,B.shape[2]): B[:,:,z][~dilate(B[:,:,z-1]>0)]=0   # nothing further out than one cell beyond the layer below
O_=OC[FX:FX+24,FY:FY+24,:B.shape[2]]; B[O_]=0; O_|=B>0; L.part('Feuer',B,(FX,FY,0)); L.assembly('Olympisches Feuer',[['Feuer',0,0,0,0]])
# ---- people on the grass: 14 layers tall, on the 3 layers of the pitch
def man(B,a,b,shirt,shorts,sk,run=1):
    B[a,b,0:4]=sk; B[a+1,b+(1 if run else 0),0:4]=sk; B[a:a+2,b:b+2,4:6]=shorts; B[a:a+2,b:b+2,6:10]=shirt; B[a:a+2,b:b+2,10:13]=sk; B[a:a+2,b:b+2,13]=HAIR
SH=C(0); ORA=C(462); WHI=C(15); PITCH=int(U(2))
def middle(B,mx,my): a=np.argwhere(B.any(2)); c=(a.min(0)+a.max(0)+1)/2; return int(np.floor(NX/2+mx*S_-c[0]+.5)),int(np.floor(-Y0*S_+my*S_-c[1]+.5))   # corner of B, so that its middle stands there (metres)
def team(name,mx,ps,shirt,shorts,more=()):
    B=np.zeros((128,180,14),np.uint8)
    for i,(a,b) in enumerate(ps): man(B,a,b,shirt if i else (C(2) if shirt==WHI else C(14)),shorts,SKIN[i%4],i%2)
    for a,b in more: B[a:a+2,b:b+2,0:3]=C(15,.3,light='#fdfdfd')
    a,b=np.argwhere(B.any(2)).min(0); x_,y_=middle(B,mx,0); stand(name,B[a:],x_+int(a),y_,PITCH)
team('Deutschland',-24,[(3,64),(30,30),(28,56),(30,82),(34,110),(62,40),(58,70),(64,98),(96,28),(100,66),(92,100)],WHI,SH,[(104,69)])
team('Niederlande',24,[(122,64),(96,34),(98,58),(95,80),(92,112),(66,34),(70,60),(66,106),(32,38),(24,70),(36,94)],ORA,WHI)
B=np.zeros((14,32,14),np.uint8)
for i in range(8): man(B,[4,6,3,8,5,7,2,4][i],1+i*3,CLO[i],[SH,WHI][i%2],SKIN[(i*3)%4])
L.part('Laeufer',B,(*middle(B,-46,41.6),PITCH),free=True); L.assembly('Laeufer ganz',[['Laeufer',0,0,0,0]])
L.save(); print('parts',len(L.parts),'cells',sum(p['cells'] for p in L.parts.values()),'actors',len(L.asm))
