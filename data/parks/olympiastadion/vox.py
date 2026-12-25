# Olympiastadion Muenchen, 2.5 cells and 5 layers per metre (true proportions). x = north, y = west (roofed stand at the back), z = up from the pitch.
import numpy as np, sys
from vlib import *
L=Lib(); C=L.C
NX,NY,NZ=768,640,232; X0,Y0=-153.6,-112.; U=2.5; T0=128; PL=30   # PL: ground outside, 6 m above the pitch
def smooth(t): t=np.clip(t,0,1); return t*t*(3-2*t)
x=((np.arange(NX)+.5)/U+X0)[:,None]; y=((np.arange(NY)+.5)/U+Y0)[None,:]
ix=np.arange(NX)[:,None]+np.zeros((1,NY),int); iy=np.arange(NY)[None,:]+np.zeros((NX,1),int)
HL=42.2; cx=np.clip(x,-HL,HL); dx=x-cx; q=np.hypot(dx,y); x2=x+0*y; y2=y+0*x; ny=y2/np.maximum(q,1e-6)
# ---- colours
GRA=[C('#4fae3f',stud=True),C('#5dbd4a',stud=True)]; LINE=C('#ffffff'); TRK=C('#c4472f'); TRL=C('#dd8570'); INF=C('#b03d28'); SOIL=C('#8a6b4a'); SOI2=C('#765a3e'); CONC=C('#b8b5ad'); CON2=C('#a5a29a'); PATH=C('#d5cfc0'); STEP=C('#dedbd2'); UNDER=C('#8f8c86')
LAWN=[C('#5a9c40',stud=True),C('#66a94a',stud=True),C('#50903a',stud=True)]
SEAT=[C('#2f8f4e'),C('#46a862'),C('#1f7440'),C('#63bd78')]
for c_ in SEAT: L.pal[c_]['_one']=1   # every seat is a brick of its own
SKIN=[C('#f2c49b'),C('#d99f73'),C('#8d5a3b'),C('#f7d7b5')]; CLO=[C(c) for c in('#e23b3b','#2f6bd8','#f5d23c','#ffffff','#f08a28','#7a4fc0','#29b0c9','#ee7fb0','#2e3440','#94c83d')]; FLASH=C('#ffffff',1,'blink')
HAIR=C('#5a3a22'); GLASS=C('#3a4a58'); LIT=C('#ffd98a',.65); LEAF=[C('#3f8a38'),C('#4c9c40'),C('#357a33'),C('#6bab3c')]; BARK=C('#6b4a30'); MAST=C('#e9edf0'); MAS2=C('#cfd6db'); CAB=MAST; LAMP=C('#fff6d8',1)
NET=C('#66727c'); PAN=[C('#c3d0d8',.12),C('#b4c3cd',.1),C('#d2dce2',.14),C('#a8b9c4',.08)]; EDGE=C('#f4f7f9',.1)
V=np.zeros((NX,NY,NZ),np.uint8)
# ---- heights of stands, banks and the land outside
Q0=51.; row=.8
R=np.rint(40+22*smooth((ny-.1)/.8)+5*smooth((-ny-.2)/.7)).astype(int)
def rise(r): return np.rint(7+1.6*r+.009*r*r).astype(int)
r=np.floor((q-Q0)/row).astype(int); k=np.floor((q-Q0)/row*2).astype(int)%2
stand=(q>=Q0)&(r<R); rim=(q>=Q0)&(r>=R)&(r<R+3); H=np.zeros((NX,NY),int); H[stand]=rise(r)[stand]; TR=rise(R); H[rim]=TR[rim]
p=(q-(Q0+(R+3)*row))*U
bank=p>=0; west=smooth((ny-.35)/.25)
isl=((np.abs(x2)/152.)**5+(np.abs((y2-16)/127.)**5))<1
fall=np.maximum(PL,TR-np.rint(p*1.6).astype(int)); H[bank]=np.where(ny>.55,PL,fall)[bank]
H[~isl]=0; infield=q<Q0; H[infield]=2
# ---- surface colour
S=np.zeros((NX,NY),np.uint8); h1=hsh(ix//2,iy//2,1); h2=hsh(ix,iy,2)
S[:]=np.array(LAWN)[(hsh(ix//5,iy//5,7)*3).astype(int)]
S[infield]=np.array(GRA)[(np.floor((x2+52.5)/7.5).astype(int)%2)][infield]
trk=(q>=36.5)&(q<46.5); lane=np.floor((q-36.5)*U).astype(int); S[trk]=np.where(lane%3==0,TRL,TRK)[trk]; S[(q>=46.5)&infield]=np.where(q<49.5,INF,CONC)[(q>=46.5)&infield]
S[trk&(np.abs(x2-HL)<.25)&(y2>0)]=LINE
S[(np.abs(x2)>54.5)&(q<36.3)]=INF
cxp=np.abs(x2); cyp=np.abs(y2); w=.21
fld=(cxp<52.5+w)&(cyp<34+w); ln=fld&((np.abs(cxp-52.5)<w)|(np.abs(cyp-34)<w)|(ix==NX//2)|(np.abs(np.hypot(x2,y2)-9.15)<w)|(np.hypot(x2,y2)<.5))
for a,b in((16.5,20.16),(5.5,9.16)): ln|=(cxp<=52.5)&((np.abs(cxp-(52.5-a))<w)&(cyp<b+w)|(np.abs(cyp-b)<w)&(cxp>52.5-a))
ln|=(np.abs(np.hypot(cxp-41.5,y2)-9.15)<w)&(cxp<36)|(np.hypot(cxp-41.5,y2)<.3); S[ln]=LINE
# stands: rows, gangway, aisles
th=np.arctan2(np.abs(y2),np.abs(dx+0*y)); f=np.where(np.abs(x2)<=HL,(x2+HL)/(2*HL)*8,th/np.pi*22); sp=np.where(np.abs(x2)<=HL,2*HL/8,np.pi*q/22); ais=np.abs(f-np.rint(f))*sp<.62
gang=stand&((r==26)|(r==27)); S[stand]=np.where(ais,STEP,np.where(k==0,CONC,CON2))[stand]; S[gang]=PATH; S[rim]=PATH
par=(q>=Q0)&(r==R+2)&isl; H[par]+=5; S[par]=CONC
way=bank&isl&((ny>.55)&(p<34)|(ny<=.55)&(H==PL)&(p<(TR-PL)/1.6+13)); S[way]=PATH
S[bank&(ny<=.55)&(p<2)]=PATH
seat=stand&~gang&~ais&(k==1)&(r>0)
# ---- a shell of plates: from just below the lowest neighbour up to the surface
Hp=np.pad(H,1); low=np.minimum.reduce([Hp[2:,1:-1],Hp[:-2,1:-1],Hp[1:-1,2:],Hp[1:-1,:-2],H]); bot=np.maximum(0,low-3-(H-low>=3)); bot[H==0]=0
Z=np.arange(NZ)
cliff=H-low>12
fac=np.where(np.abs(x2)<=HL,x2,(q)*np.sign(x2)*(np.pi/2-th))   # metres along the outer wall
for z in range(int(H.max())+1):
    m=(z<H)&(z>=bot); topm=z==H-1; v=np.where(topm,S,UNDER)
    ed=cliff&~topm
    v=np.where(ed&~(rim|stand)&((z>=PL)|(bot==0)),np.where((z//3+ix//7+iy//7)%3==0,SOI2,SOIL),v)
    wall=ed&rim&(z>=PL); e=(z-PL)%18; rib=np.floor(fac*U).astype(int)%10<2; win=~rib&(e>=5)&(e<15)&(z>PL)
    v=np.where(wall,np.where(win,np.where(hsh(np.floor(fac*U/10),(z-PL)//18,4)<.45,LIT,GLASS),np.where(rib,MAS2,CONC)),v)
    if z>=H.min(): V[:,:,z]=np.where(m,v,0)
    col=((ix%16<2)&(iy%16<2)|(ix%16>7)&(ix%16<10)&(iy%16>7)&(iy%16<10))&(z<bot)&(H>0); V[:,:,z][col]=UNDER
# hoarding in front of the first row, seats and people
def put(m,dz,col):
    a=np.argwhere(m); zz=H[m]+dz; V[a[:,0],a[:,1],zz]=np.broadcast_to(col,m.shape)[m]
put(seat,0,np.array(SEAT)[(h2*4).astype(int)])
occ=float(sys.argv[1]) if len(sys.argv)>1 else .7
crowd=seat&(hsh(ix,iy,11)<occ*(.75+.5*hsh(ix//14,iy//14,12))); hc=hsh(ix,iy,13)
put(crowd,1,np.array(CLO)[(hc*10).astype(int)]); hd=hsh(ix,iy,14); put(crowd,2,np.where(hd<.012,FLASH,np.array(SKIN+[HAIR])[(hd*5).astype(int)]))
print('seats',int(seat.sum()),'people',int(crowd.sum()),'rim west/end m',H[rim&(ny>.99)].max()/5,H[rim&(np.abs(ny)<.02)].max()/5)
# ---- trees outside
rng=np.random.default_rng(1972); trees=[]
ok=bank&isl&~way&(H==PL)
for i in range(9000):
    a,b=rng.integers(8,NX-8),rng.integers(8,NY-8); rad=int(rng.integers(5,9)) 
    if a%T0<rad or a%T0>T0-rad-1 or b%T0<rad or b%T0>T0-rad-1: continue
    if not ok[a-4:a+5,b-4:b+5].all() or not isl[max(a-rad,0):a+rad,max(b-rad,0):b+rad].all() or any((a-c)**2+(b-d)**2<(rad+e-1)**2 for c,d,e in trees): continue
    if b>NY-150 and abs(a-NX/2)<330 and q[a,b]<122: continue
    trees.append((a,b,rad))
    t=int(rng.integers(8,14)); V[a:a+2,b:b+2,PL:PL+t+rad]=BARK; col=LEAF[int(rng.integers(4))]
    for z in range(2*rad+rad):
        zz=(z+.5)/(3*rad)*2-1; rr=rad*np.sqrt(1-zz*zz); g=np.hypot(np.arange(-rad,rad)[:,None],np.arange(-rad,rad)[None,:])<rr
        W=V[a-rad+1:a+rad+1,b-rad+1:b+rad+1,PL+t+z]; W[g&(W==0)]=col
print('trees',len(trees))
# ---- roof: nine nets on eight masts
RR=90.; ang=np.arctan2(dx+0*y,y2); s=cx+0*y+RR*ang; SW=42.2; HALF=4.5*SW
def pos(sv,qv):
    c=np.clip(sv,-HL,HL); a=(sv-c)/RR; return c+qv*np.sin(a),qv*np.cos(a)
net=np.floor(s/SW+4.5).astype(int); u=(s/SW+4.5)-net-.5   # u: -0.5..0.5 across one net
end=smooth((np.abs(s)-105)/(HALF-105)); QF=57+51*end**1.5; QB=106+4.5*(1-(2*np.abs(u))**2)*0+3.5*(2*np.abs(u))**3
t=(q-QF)/np.maximum(QB-QF,.01); inr=(np.abs(s)<HALF)&(t>=0)&(t<1)&(q<110.2)
base=39-9*np.clip(t,0,1)**1.6; base=base*(1-end)+15*end
cq=QF+.60*(QB-QF); du=u*SW*np.maximum(q,60)/RR; du=np.where(np.abs(x2)<=HL,u*SW,du); rho=np.clip(np.hypot(du,(q-cq)*.9)/27.,0,1)
amp=21*(1-.45*end); hr=base+amp*(1-rho)**1.9-3.2*(2*np.abs(u))**4*np.sin(np.pi*np.clip(t,0,1))+1.6*(1-(2*u)**2)*(1-np.clip(t,0,1))
HR=np.rint(hr*5).astype(int); HR[~inr]=0
clr=(HR-H)[inr&(stand|rim)]; print('roof area m2',inr.sum()/6.25,'top m',hr[inr].max(),'smallest clearance over the stand, layers',clr.min(), 'under 14:',(clr<14).sum())
big=np.where(inr,HR,99999); Bp=np.pad(big,1,constant_values=99999); lo=np.minimum.reduce([Bp[2:,1:-1],Bp[:-2,1:-1],Bp[1:-1,2:],Bp[1:-1,:-2],big])-2
UROOF=C("#b9c7d0",.1); inn=erode(erode(inr)); edge=inr&~inn; ds=np.floor((u+.5)*14*7.7).astype(int)%7==0; dq=np.floor((q-57)*U).astype(int)%8==0
seam=(np.abs(u)>.488)
RC=np.where(edge|seam,EDGE,np.where(ds|dq,NET,np.array(PAN)[(hsh(np.floor((u+.5)*15.4)+net*20,np.floor((q-57)*U/8),21)*4).astype(int)]))
fl=np.where(inr&(q-QF<1.2),4,0)   # the thick front cable
lamp=inr&(q-QF>=1.6)&(q-QF<4.4)&(np.floor(s/1.6).astype(int)%6<2)&(np.abs(s)<150)
z0=int(lo[inr].min())-8; zt=int(HR.max())+1; W=np.zeros((NX,NY,zt-z0),np.uint8)
for z in range(z0,zt):
    m=inr&(z<=HR)&(z>=lo-fl); W[:,:,z-z0]=np.where(m,np.where(z==HR,RC,UROOF),0); g=lamp&(z<lo)&(z>=lo-5); W[:,:,z-z0][g]=np.where(z<lo-2,LAMP,NET)[g]
# ---- masts and cables
masts=[]
def cable(A,P,Q,col,skip=0):
    P,Q=np.array(P,float),np.array(Q,float); n=int(4*max(abs(Q[0]-P[0]),abs(Q[1]-P[1]),1)); last=None
    for i in range(n+1):
        c=P+(Q-P)*i/n; a,b,z=int(c[0]),int(c[1]),c[2]
        if last is None: last=(a,b,z); continue
        if (a,b)==last[:2]: continue
        for (e,f_) in ([(a,b)] if a==last[0] or b==last[1] else [(a,last[1]),(last[0],b),(a,b)]):
            z1,z2=sorted((last[2],z)); lz=int(np.floor(z1))-3; hz=int(np.ceil(z2))+1; A.append((e,f_,max(lz,0),hz,col))
        last=(a,b,z)
for i in range(8):
    CUT=120 if i in(0,7) else 200
    sb=(i-3.5)*SW; fx,fy=pos(sb,113.5); hx,hy=pos(sb,117.5); top=(78-2.2*abs(i-3.5)**1.3)*5; cells={}
    def disc(z):
        g=(z-PL)/(top-PL); rad=1.5+3.2*np.sin(np.pi*np.clip(g,0,1))**.8; X_=(fx+(hx-fx)*g-X0)*U; Y_=(fy+(hy-fy)*g-Y0)*U
        a=np.arange(int(X_)-6,int(X_)+8); b=np.arange(int(Y_)-6,int(Y_)+8); return a,b,np.hypot(a[:,None]+.5-X_,b[None,:]+.5-Y_)<rad
    for z in range(PL,CUT):
        a,b,g=disc(z); a_=np.clip(a,0,NX-1); b_=np.clip(b,0,NY-1); W2=V[np.ix_(a_,b_,[z])][:,:,0]; V[np.ix_(a_,b_,[z])]=np.where(g,MAST,W2)[:,:,None]
    fa,fb=int((fx-X0)*U),int((fy-Y0)*U); F=V[max(fa-9,0):fa+10,fb-9:fb+10,PL:PL+4]; F[F==0]=CONC
    M=np.zeros((NX+60,NY+60,int(top)+3-CUT),np.uint8); lines=[]; tp=((hx-X0)*U,(hy-Y0)*U,top-8)
    for sg in(-1,1):
        px,py=pos(sb+sg*SW/2,106*0+0); n=int(np.floor((sb+sg*SW/2)/SW+4.5)); sc=sb+sg*SW/2; ee=float(smooth((abs(sc)-105)/(HALF-105))); qf=57+51*ee**1.5; qc=qf+.6*(106-qf); px,py=pos(sc,qc)
        ca,cb=int((px-X0)*U),int((py-Y0)*U); cable(lines,tp,(ca+.5,cb+.5,HR[ca,cb]+1),CAB)
    for a,b,lz,hz,c in lines: M[a,b,max(lz-CUT,0):max(hz-CUT,0)]=c
    for z in range(CUT,int(top)+1):
        a,b,g=disc(z); M[np.ix_(a,b,[z-CUT])]=np.where(g,MAST,M[np.ix_(a,b,[z-CUT])][:,:,0])[:,:,None]
    n=f'Mast {i+1}'; L.part(n,M,(0,0,CUT),'main',6,False); L.assembly(n+' oben',[[n,0,0,0,0]])
    # two back stays down to the ground, in the ground tiles
    st=[]; 
    for sg in(-1,1):
        for sd,bk in [(d_,b_) for b_ in(132,128,124,121) for d_ in((9,11,5,13,7,3) if i in(5,6) else (7,9,5,11,13,3))]:   # the part in the ground tiles must not cross a tile border
            gx_,gy_=pos(sb+sg*sd,bk); gx_=np.clip(gx_,-146,146); gy_=min(gy_,134); G=np.array([(gx_-X0)*U,(gy_-Y0)*U,PL]); c=[]; cable(c,G,np.array(tp),CAB)
            if len({(a//T0,b//T0) for a,b,lz,hz,_ in c if lz<CUT})==1 and all(0<=a<NX and 0<=b<NY for a,b,*_ in c) and isl[int(G[0]),int(G[1])]: break
        else: print('  back stay crosses a tile border',i,sg)
        st+=c
    for a,b,lz,hz,c in st:
        if 0<=a<NX and 0<=b<NY:
            Q_=V[a,b,PL:min(hz,CUT)]; w_=np.arange(PL,min(hz,CUT))>=lz; Q_[w_&(Q_==0)]=c
            if hz>CUT: M[a,b,max(lz-CUT,0):hz-CUT]=np.where(M[a,b,max(lz-CUT,0):hz-CUT]==0,c,M[a,b,max(lz-CUT,0):hz-CUT])
    L.part(n,M,(0,0,CUT),'main',6,False)
# ---- cut into tiles
for i in range(6):
    for j in range(5):
        t_=V[i*T0:(i+1)*T0,j*T0:(j+1)*T0]
        if t_.any(): n=f'Feld {"ABCDEF"[i]}{j+1}'; L.part(n,t_,(i*T0,j*T0,0),'ground'); L.assembly(n+' ganz',[[n,0,0,0,0]])
# roof: tiles of the grid; pieces cut off at a corner go to the tile next to them
def label(m):
    lab=np.zeros(m.shape,int); n=0
    for st in np.argwhere(m):
        if lab[tuple(st)]: continue
        n+=1; todo=[tuple(st)]; lab[tuple(st)]=n
        while todo:
            a,b=todo.pop()
            for c,d in((a+1,b),(a-1,b),(a,b+1),(a,b-1)):
                if 0<=c<m.shape[0] and 0<=d<m.shape[1] and m[c,d] and not lab[c,d]: lab[c,d]=n; todo.append((c,d))
    return lab,n
off=0; tid=np.where(inr,(ix)//T0*10+(iy+off)//T0+1,0); c_=[]
for v in np.unique(tid)[1:]:
    lab,n=label(tid==v)
    for l in range(1,n+1): c_.append([int((lab==l).sum()),lab==l])
c_.sort(key=lambda a:-a[0]); print('roof pieces',[a[0] for a in c_])
rest=[m for n,m in c_ if n<700]; main=[m for n,m in c_ if n>=700]
def box(m): a=np.argwhere(m); return a.max(0)-a.min(0)+1
for m in rest:
    for i,g in enumerate(main):
        if (dilate(m)&g).any() and (box(m|g)<=128).all(): main[i]=g|m; break
    else: print('  roof corner without a home',m.sum()); main.append(m) if m.sum()>60 else None
for i,m in enumerate(main): L.part(f'Dach {i+1}',np.where(m[:,:,None],W,0),(0,0,z0),'main',2); L.assembly(f'Dach {i+1} ganz',[[f'Dach {i+1}',0,0,0,0]])
# ---- score board: faces +x, used at both ends
F={'M':'10001 11011 10101 10001 10001 10001 10001','U':'10001 00000 10001 10001 10001 10001 01110','N':'10001 11001 10101 10101 10011 10001 10001','C':'01110 10001 10000 10000 10000 10001 01110','H':'10001 10001 10001 11111 10001 10001 10001','E':'11111 10000 10000 11110 10000 10000 11111','1':'00100 01100 00100 00100 00100 00100 01110','9':'01110 10001 10001 01111 00001 00001 01110','7':'11111 00001 00010 00100 00100 01000 01000','2':'01110 10001 00001 00110 01000 10000 11111',' ':' '.join(['00000']*7)}
def board(face):
    B=np.zeros((6,60,84),np.uint8); BD=C('#22272d'); FR=C('#c9ced3'); TX=C('#ffb93a',1); 
    B[1:4,8:12,0:34]=FR; B[1:4,48:52,0:34]=FR; B[0:5,:,34:84]=FR; f_=4 if face>0 else 0; B[f_,2:58,37:81]=BD
    for t_,z,sc in(('MUNCHEN',62,1),('1972',40,1)):
        wd=len(t_)*6*sc-1; o=(60-wd)//2
        for n,ch in enumerate(t_):
            for a,rw in enumerate(F[ch].split()):
                for b,bit in enumerate(rw):
                    if bit=='1':
                        c=o+n*6+b; c=c if face>0 else 59-c; B[f_,c,z+(6-a)*2:z+(6-a)*2+2]=TX
    return B
for nm,face in(('Anzeigetafel Sued',1),('Anzeigetafel Nord',-1)): L.part(nm,board(face),(0,0,0),'ground'); L.assembly(nm+' ganz',[[nm,0,0,0,0]])
# ---- olympic flame
g=np.hypot(np.arange(-12,12)[:,None]+.5,np.arange(-12,12)[None,:]+.5); B=np.zeros((24,24,74),np.uint8); FI=[C('#ff7a1a',1,'flicker'),C('#ffc22e',1,'flicker'),C('#ff4a1a',1,'flicker')]
for z in range(40): B[:,:,z][g<(5 if z<3 else 2.2)]=MAS2
for z in range(38,48): B[:,:,z][(g<2.2+(z-37)*.85)]=MAST if z%4 else MAS2
gi=np.arange(24)[:,None]; gj=np.arange(24)[None,:]
for z in range(47,74):
    f_=(z-47)/27; m=g<9.4*(1-f_)**1.05*(1+.18*np.sin(3*np.arctan2(gj-11.5+0*gi,gi-11.5+0*gj)+z*.35)); hh=hsh(gi//2,gj//2,z//3)+f_*.9-g/30; B[:,:,z][m]=np.where(hh<.45,FI[1],np.where(hh<1.0,FI[0],FI[2]))[m]
L.part('Feuer',B,(0,0,0),'ground'); L.assembly('Olympisches Feuer',[['Feuer',0,0,0,0]])
# ---- people on the grass: 9 layers tall
def man(B,a,b,shirt,shorts,sk,run=1,o=0):
    B[a,b,0:3]=sk; B[a+1+0*run,b+(1 if run else 0),0:3]=sk; B[a:a+2,b:b+2,3:5]=shorts; B[a:a+2,b:b+2,5:8]=shirt; B[a:a+2,b:b+2,8:10]=sk; B[a:a+2,b:b+2,10]=HAIR
SH=C('#1f2329'); ORA=C('#ff7a1a'); WHI=C('#ffffff')
def team(name,ps,shirt,shorts,more=()):
    B=np.zeros((128,180,14),np.uint8)
    for i,(a,b) in enumerate(ps): man(B,a,b,shirt if i else (C('#3a9a4a') if shirt==WHI else C('#f5d23c')),shorts,SKIN[i%4],i%2)
    for a,b in more: B[a:a+2,b:b+2,0:2]=C('#fdfdfd',.3)
    L.part(name,B,(0,0,0),'ground'); L.assembly(name+' ganz',[[name,0,0,0,0]])
team('Deutschland',[(3,64),(30,30),(28,56),(30,82),(34,110),(62,40),(58,70),(64,98),(96,28),(100,66),(92,100)],WHI,SH,[(104,69)])
team('Niederlande',[(122,64),(96,34),(98,58),(95,80),(92,112),(66,34),(70,60),(66,106),(32,38),(24,70),(36,94)],ORA,WHI)
B=np.zeros((14,32,14),np.uint8)
for i in range(8): man(B,[4,6,3,8,5,7,2,4][i],1+i*3,CLO[i],[SH,WHI][i%2],SKIN[(i*3)%4])
L.part('Laeufer',B,(0,0,0),'ground'); L.assembly('Laeufer ganz',[['Laeufer',0,0,0,0]])
L.save(); print('parts',len(L.parts),'cells',sum(p['cells'] for p in L.parts.values()),'actors',len(L.asm))
import json; rimE=int((Q0+(int(R[NX-60,280]))*row+HL-X0)*U); json.dump(dict(rimEnd=[float(TR[NX//2+300,280])],east=[float(H[int((-70-X0)*U),:][0])]),open('info.json','w'))
