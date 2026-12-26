# bahnhof: the station: corner pavilion, taller hall, wing, what is inside, and three roofs that can be lifted (g=1 pavilion, 2 hall, 3 wing); 24 cells and 60 layers a metre
# schild: the sign with its bracket (72 cells a metre), fahne: pole and flag of Spain (32 a metre). All three are counted.
from plan import *
NX,NY,NZ=256,492,512; I0,J0=17,202; V=np.zeros((NX,NY,NZ),np.uint8); Z=lambda h:int(np.floor(h*60+.5+1e-6))
GRN=C(288); GRN2=C(378); IRON=C(0); IRON2=C(0,s=1); OCH=C(424); YEL=C(191); CREAM=C(19); LIGHT=C(15); MINT=C(378); BLUE=C(272); BLUE2=C(1); WHITE=C(15); PLASTER=C(503); INN=C(19); WOOD=C(70); WOOD2=C(308); STONE=C(503); STONE2=C(71)
TERRA=C(128); FLOOR=C(19); FLOOR2=C(128); LEAF=[C(2),C(288),C(2),C(10)]; RED=C(4,.25,'#ff2020'); GOLD=C(14,.35,'#ffd24a'); WARM=C(18,.9,'#ffb765'); GLOWW=C(25,.55,'#ff9550'); PAPER=C(19); INK=C(308); LED=C(18,1,'#ffd890')
TILES=[128,335,92,371,128,92,100]; 
# ================================================================ parts of a wall. F: the wall seen from outside: along, depth (0 is the outermost row), layers
def pattern(w,n):                                  # one relief tile field w cells wide, n layers high: colour and how far it stands out (0 to 2)
    k=max(1,int(round(n/(w*2.5)))); a=(np.arange(w)+.5)/w*2-1; b=((np.arange(n)+.5)/n*k)%1*2-1; X,Y=np.meshgrid(a,b,indexing='ij'); r=np.hypot(X,Y); t=np.arctan2(Y,X); rc=np.hypot(np.abs(X)-1,np.abs(Y)-1)
    c=np.where(np.abs(X)<.98,MINT,YEL); l=np.zeros(X.shape,int)
    def put(m,col,lev): c[m]=col; l[m]=lev
    put(np.abs(rc-.60)<.08,CREAM,1); put(rc<.28,YEL,2); put((np.abs(r-.72)<.075)&(np.abs(Y)<.45),CREAM,1); put(r<.50+.07*np.cos(8*t),LIGHT,2); put((r<.52)&(r>.26)&(np.cos(8*t)<-.62),OCH,1); put(r<.19,OCH,2); put(np.abs(X)>1-1.6/w,CREAM,1)
    return c,l
def relief(F,a,w,z0,z1):
    c,l=pattern(w,z1-z0); B=F[a:a+w,:,z0:z1]; B[:,3]=c; B[:,4]=GRN; B[:,2]=np.where(l>=1,c,0); B[:,1]=np.where(l>=2,c,0)
def azul(n,m,seed=0):                              # painted tiles inside: 4 cells by 10 layers
    a=np.arange(n)[:,None]; b=np.arange(m)[None,:]; q=np.where((a//4+b//10)%2==0,BLUE,BLUE2); q=np.where(((a%8<1)|(a%8>6))&(b%20<3),WHITE,q); return q
def lining(F,a,w,z1,d=5):                          # the inner row of a wall: blue tiles to 1.5 m with a white frieze, plaster above
    F[a:a+w,d,3:z1]=INN; z=min(z1,Z(1.5)); F[a:a+w,d,3:z]=azul(w,z-3); f=min(z1,Z(1.5)+12); x=np.arange(w)[:,None]; y=np.arange(max(0,f-z))[None,:]
    if f>z: F[a:a+w,d,z:f]=np.where(np.abs(x%6-2.5)*3+2<y,BLUE2,WHITE)
def fan(F,a,w,z0,z1,d=2):                          # a grille: rays in a half circle, arcs at their ends, straight bars beside it
    X=(np.arange(w)+.5-w/2)[:,None]; Y=((np.arange(z1-z0)+.5)*.4)[None,:]; H=(z1-z0)*.4; R=min(w/2-3.2,H-3.6); yc=max(0.,H-R-3.6); y=Y-yc; r=np.hypot(X,y); t=np.degrees(np.arctan2(y,X)); n=12; s=180/n; m=np.zeros((w,z1-z0),bool); up=y>=0; q=np.round(t/s)*s; dq=r*np.abs(np.sin(np.radians(t-q))); r0=R*.30; r1=R*.86; k=R*np.pi/n/2*.93
    m|=up&(dq<.56)&(r>r0)&(r<r1); m|=up&((np.abs(r-r0)<.6)|(np.abs(r-R*.58)<.5)|(np.abs(r-r1)<.55)); m|=~up&((np.abs(np.abs(X)-r0)<.6)|(np.abs(np.abs(X)-r1)<.6)|(np.abs(np.abs(X)-R*.58)<.5)|(np.abs(y+yc/2)<.5)&(np.abs(X)>r0))
    for i in range(n): f=np.radians((i+.5)*s); e=np.hypot(X-r1*np.cos(f),y-r1*np.sin(f)); m|=up&(r>r1-.2)&(np.abs(e-k)<.55)
    for i in range(1,n): f=np.radians(i*s); e=np.hypot(X-(r1+.0)*np.cos(f),y-(r1+.0)*np.sin(f)); m|=up&(e<1.15)
    m|=((np.abs(X)%5)<1)&((r>R+1.6)|(~up)&(np.abs(X)>R)); B=F[a:a+w,d,z0:z1]; B[m]=IRON; m2=np.zeros_like(m); m2[[0,-1]]=1; m2[:,:2]=1; m2[:,-2:]=1; B[m2]=IRON
def frieze(F,a,w,z0,z1,d=2):                       # rings between two bars
    X=(np.arange(w)+.5)[:,None]; Y=((np.arange(z1-z0)+.5)*.4)[None,:]; H=(z1-z0)*.4; n=round(w/(H*.95)); p=w/n; e=np.hypot(X%p-p/2,(Y-H/2)*p/H); m=(np.abs(e-p/2+.75)<.62)|(np.hypot(X%p-p/2,Y-H/2)<1.2); m|=(np.abs(X%p-p/2)<.62); B=F[a:a+w,d,z0:z1]; B[m]=IRON; B[:,:2]=IRON; B[:,-2:]=IRON
def rail(F,a,w,garland=True,d=2,seed=0):           # a railing with a garland, gold bows and baubles
    b=F[a:a+w]; z1=Z(.92); b[:,d,3:5]=IRON; b[::4,d,3:z1]=IRON; b[:,d,z1:z1+2]=IRON; b[:,d,Z(.62):Z(.62)+2]=IRON
    X=(np.arange(w)+.5)[:,None]; Y=np.arange(Z(.62)-Z(.4)); e=np.hypot(X%8-4,(Y*.4-2.6)); m=np.abs(e-2.4)<.6; q=b[:,d,Z(.4):Z(.62)]; q[m]=IRON
    if not garland: return
    x=np.arange(w); sag=np.round(4*np.abs(np.cos(np.pi*x/32))).astype(int)-4
    for i in range(w):
        for r_ in range(5):                        # rows from front to back
            t=[5,8,10,8,5][r_]; dd=d-2+r_
            if not 0<=dd<b.shape[1]: continue
            lo=z1+2+(sag[i] if r_<2 else 0); hi=z1+3+t+(hsh(i,r_,seed)>.5)*2+(sag[i]//2); col=pick(LEAF,hsh(i//2,r_//2,seed+5)); v=b[i,dd,lo:hi]; v[v==0]=col
            if hsh(i,r_,seed+9)<.09: b[i,dd,hi:hi+2]=LED
    for q in range(4,w-6,8):
        k=(q//8+seed)%4
        if k==1:                                   # a bow
            for u in range(-5,6): h=2+int(abs(u)*1.4); z=z1+6; b[max(0,min(w-1,q+u)),0,z-h//2:z+h//2+2]=GOLD
            b[q-1:q+2,0,z1-14:z1+6]=GOLD; b[q-1,0,z1-18:z1-8]=GOLD; b[q+2,0,z1-20:z1-6]=GOLD
        elif k in(2,3) : b[q-1:q+2,0:2,z1-6:z1+3]=RED if k==2 else GOLD; b[q:q+1,0:2,z1-8:z1-6]=RED if k==2 else GOLD
def beam(F,a,b,z0,z1,d0=1,d1=6,c=GRN): F[a:b,d0:d1,z0:z1]=c
L=dict(lo=Z(.10),r0=Z(.76),r1=Z(.86),b0=Z(2.70),b1=Z(2.90),u1=Z(4.02),o0=Z(4.14),o1=Z(4.58),top=Z(4.8))
def pavilion(F,cells,lowers):                      # cells: post, strip, post, opening, ... as widths; the front has 98 cells, the side 191
    n=F.shape[0]; T=L['top']; beam(F,0,n,0,L['lo']); beam(F,0,n,L['b0'],L['b1']); beam(F,0,n,L['u1'],L['o0']); F[:,2:4,L['o0']:L['o1']]=OCH; F[:,4:6,L['o0']:L['o1']]=INN; beam(F,0,n,L['o1'],T); a=0; k=0
    for q,w in enumerate(cells):
        if w in(3,5): F[a:a+w,(0 if w==5 else 1):6,0:T]=GRN
        elif w==14:
            for z0,z1 in((L['lo'],L['r0']),(L['r1'],L['b0']),(L['b1'],L['u1'])): relief(F,a,w,z0,z1)
            beam(F,a,a+w,L['r0'],L['r1']); lining(F,a,w,L['b0']); F[a:a+w,5,L['b1']:L['u1']]=INN
        else:
            fan(F,a,w,L['b1'],L['u1']); frieze(F,a,w,Z(2.32),L['b0'])
            F[a:a+w,1:6,3:L['lo']]=0
            if lowers[k]=='rail': rail(F,a,w,seed=k+1)
            k+=1
        a+=w
    assert a==n
PF=V[I0:I0+98,J0:J0+6]; PW=V[I0:I0+6,J0:J0+191].transpose(1,0,2); PN=V[I0:I0+98,J0+185:J0+191][:,::-1]; HF=V[I0+98:I0+224,J0:J0+6]; HW=V[I0+98:I0+104,J0:J0+264].transpose(1,0,2); HE=V[I0+218:I0+224,J0:J0+264][::-1].transpose(1,0,2); HN=V[I0+98:I0+224,J0+258:J0+264][:,::-1]
# ================================================================ floors: terracotta and cream; the track (y 8.75 to 10.25) belongs to the ground
def floor(i0,i1,j0,j1):
    i,j=np.ogrid[i0:i1,j0:j1]; V[i0:i1,j0:j1,0:2]=STONE2; q=np.where((i//6+j//6)%2==0,FLOOR,FLOOR2); q=np.where(((i%12)//3==0)&((j%12)//3==0),BLUE,q); V[i0:i1,j0:j1,2]=q
TR0,TR1=J0+int(8.75*24),J0+int(10.25*24); floor(I0,I0+98,J0,J0+191); floor(I0+98,I0+224,J0,TR0); floor(I0+98,I0+224,TR1,J0+264); floor(I0+112,I0+225,12,J0); V[I0+98:I0+224,TR0-4:TR0,2]=WHITE; V[I0+98:I0+224,TR0-9:TR0-6,2]=C(14)
# ================================================================ the pavilion
pavilion(PF,[5,14,3,54,3,14,5],['rail']); pavilion(PW,[5,14,3,54,3,14,5,14,3,54,3,14,5],['rail','open']); pavilion(PN,[5,14,3,54,3,14,5],['open'])
V[I0:I0+5,J0:J0+5,0:L['top']]=GRN
e=np.s_[I0+92:I0+98,J0+6:J0+185]; V[e[0],e[1],L['o1']:L['top']]=GRN                                       # the beam at the hall, on three posts
for j in(8,88,176): V[I0+92:I0+98,J0+j:J0+j+6,3:L['o1']]=GRN
for j in(48,96,144): V[I0+6:I0+92,J0+j-2:J0+j+2,L['o1']-1:L['top']-3]=WOOD                              # tie beams, two with lamps
def lantern(i,j,z1,n,g=0):                          # hangs from z1, n layers of chain
    V[i-1:i+1,j-1:j+1,z1-n:z1]=IRON; z=z1-n; V[i-4:i+4,j-4:j+4,z-2:z]=IRON; V[i-3:i+3,j-3:j+3,z-14:z-2]=WARM; 
    for a in(-4,3):
        for b in(-4,3): V[i+a,j+b,z-14:z-2]=IRON
    V[i-4:i+4,j-4:j+4,z-16:z-14]=IRON
lantern(I0+49,J0+48,L['o1']-1,40); lantern(I0+49,J0+144,L['o1']-1,40)
# ================================================================ the hall
T2=Z(6.6); GA,GB=Z(4.56),Z(6.3)
def hall(F,cells,a0=GA):                           # the upper part
    n=F.shape[0]; beam(F,0,n,a0-9,a0); beam(F,0,n,GB,T2); a=0
    for w in cells:
        if w in(3,4,5): F[a:a+w,0:6,a0-9:T2]=GRN
        elif w<40: F[a:a+w,2:4,a0:GB]=OCH; F[a:a+w,4:6,a0:GB]=INN
        else: fan(F,a,w,a0,GB)
        a+=w
    assert a==n,(a,n)
def lower(F,a,b,z1,out=OCH): F[a:b,1:3,0:z1]=out; F[a:b,3:5,0:z1]=PLASTER; lining(F,a,b-a,z1)
GW=Z(5.2)
for F in(HF,HW,HE,HN): lower(F,0,F.shape[0],(GW if F is HW else GA)-9)
hall(HF,[5,56,4,56,5]); hall(HN,[5,56,4,56,5]); hall(HW,[5,12,3,56,4,56,4,56,3]+[60,5],GW); hall(HE,[5,12,3,56,4,56,4,56,3]+[60,5])
for F in(HF,HN,HW,HE):
    n=F.shape[0]
    for a in(0,n-5): F[a:a+5,0:6,0:T2]=GRN
def hole(F,a,b,z1,z0=0,frame=3):
    F[a-frame:b+frame,0:6,max(z0,0):z1+7]=GRN; F[a:b,:,z0 if z0 else 3:z1]=0
hole(HW,24,80,Z(2.62)); hole(HW,112,168,Z(2.62)); hole(HF,40,96,Z(2.62)); frieze(HF,40,56,Z(2.3),Z(2.62)); frieze(HW,24,56,Z(2.3),Z(2.62)); frieze(HW,112,56,Z(2.3),Z(2.62))
for F in(HW,HE): hole(F,208,249,Z(2.75)); F[208:249,:,0:3]=0
for j in(80,140,200):                                                                                   # tie beams with lamps
    V[I0+104:I0+218,J0+j-2:J0+j+2,GB+4:GB+12]=WOOD
    lantern(I0+161,J0+j,GB+4,100)
for i in(I0+98+80,):                                                                            # an iron column at the edge of the platform
    V[i-3:i+3,J0+194:J0+200,3:9]=GRN; V[i-2:i+2,J0+195:J0+199,9:GB+4]=GRN; V[i-3:i+3,J0+194:J0+200,GB-6:GB+4]=GRN
V[I0+104:I0+218,J0+195:J0+199,GB+4:GB+12]=WOOD
# the wall behind the train, seen from inside: signs. W: along x, row 5 is the innermost
W_=V[I0+98:I0+224,J0+258-1]
def panel(a,b,z0,z1,c,fr): V[I0+98+a:I0+98+b,J0+256:J0+258,z0:z1]=fr; V[I0+98+a+1:I0+98+b-1,J0+256,z0+3:z1-3]=c
def text(t,a,z0,c,k=1,kz=(3,2)):
    b=words(t); y=np.r_[0,np.cumsum([kz[q%len(kz)]*k for q in range(7)])]
    for i in range(b.shape[0]):
        for q in range(7):
            if b[i,q]: V[I0+98+a+i*k:I0+98+a+i*k+k,J0+256,z0+y[q]:z0+y[q+1]]=c
panel(6,78,Z(3.38),Z(4.16),BLUE,WHITE); text('SPANIEN',9,Z(3.38)+6,WHITE,2)
panel(6,66,Z(2.2),Z(3.3),GRN,OCH)
for q,t in enumerate(('RUSSLAND','SPANIEN','ENGLAND','DEUTSCHLAND')): text(t,12 if q!=1 else 12,Z(2.2)+4+16*q,YEL if q==1 else WHITE,1,(2,)); V[I0+98+8:I0+98+10,J0+256,Z(2.2)+4+16*q+4:Z(2.2)+4+16*q+9]=C(4) if q==1 else WHITE
x=(np.arange(126)+.5)[:,None]; y=((np.arange(NZ)+.5)*.4)[None,:]; cx,cy=101,Z(3.3)*.4; r=np.hypot(x-cx,y-cy)
for d in(0,1): B=V[I0+98:I0+224,J0+256+d]; B[r<13]=IRON; B[r<11.4]=WHITE if d==0 else IRON
B=V[I0+98:I0+224,J0+256]; t=np.degrees(np.arctan2(x-cx,y-cy)); B[(r>9)&(r<11)&(np.abs((t+15)%30-15)*r<40)]=IRON; B[lines(x,y,[[(cx,cy),(cx-5,cy+3.2)],[(cx,cy),(cx+1.5,cy+8.5)]])<.75]=IRON
for F,l in((HW,range(200,256,14)),(HE,range(200,256,14)),(HN,range(14,112,14))):                              # a row of relief tiles above the track
    for a in l: F[a:a+14,1:3,Z(3.05):Z(3.95)]=0; relief(F,a,14,Z(3.05),Z(3.95))
    for z in(Z(3.05)-5,Z(3.95)): F[l[0]:l[-1]+14,0:4,z:z+5]=GRN
# ================================================================ inside: benches, counter, luggage, posters, plants
def bench(i,j,n,turn=0):                           # turn 0: the back is at the back (one looks to the front), 1: looks to the back
    B=V[i:i+n,j:j+13] if turn==0 else V[i:i+n,j:j+13][:,::-1]
    for a in(1,n-3): B[a:a+2,1:3,3:Z(.42)]=IRON; B[a:a+2,10:12,3:Z(.42)]=IRON; B[a:a+2,1:12,Z(.42)-2:Z(.42)]=IRON; B[a:a+2,11:12,Z(.42):Z(.9)]=IRON
    B[:,0:11,Z(.42):Z(.42)+3]=WOOD
    for q in range(3): B[:,10:12,Z(.56)+q*8:Z(.56)+q*8+5]=WOOD
bench(I0+110,J0+150,40,1); bench(I0+168,J0+150,40,1); bench(I0+168,J0+134,40,0)
def suitcase(i,j,z,w,d,h,c): V[i:i+w,j:j+d,z:z+h]=c; V[i:i+w,j:j+d,z+h//2:z+h//2+1]=OCH; V[i+w//2-2:i+w//2+2,j+d//2:j+d//2+1,z+h:z+h+2]=IRON
i,j=I0+190,J0+20                                                                                        # a counter of wood, a cart with luggage
V[i:i+26,j:j+10,3:Z(1.05)]=WOOD; V[i-1:i+27,j-1:j+11,Z(1.05):Z(1.05)+3]=WOOD2; V[i+2:i+8,j-1:j,12:50]=OCH; V[i+18:i+24,j-1:j,12:50]=OCH; V[i+10:i+16,j-1:j,12:50]=OCH; V[i+4:i+9,j+3:j+8,Z(1.05)+3:Z(1.05)+15]=GRN2
i,j=I0+112,J0+14; V[i:i+40,j:j+18,14:18]=WOOD; V[i:i+40,j+2:j+4,10:14]=IRON; V[i:i+40,j+14:j+16,10:14]=IRON
for a in(4,30):
    for b in(1,15): V[i+a:i+a+6,j+b:j+b+2,3:14]=C(4)
V[i:i+2,j+1:j+3,18:64]=IRON; V[i:i+2,j+15:j+17,18:64]=IRON; V[i:i+2,j+1:j+17,62:64]=IRON
suitcase(i+4,j+2,18,16,14,24,C(70)); suitcase(i+22,j+2,18,15,14,18,C(1)); suitcase(i+6,j+3,44,12,12,14,C(320)); suitcase(i+23,j+3,38,12,12,20,C(180))
def poster(F,a,z0,w,h,kind,d=5,out=1):             # on the inner row of a wall; F as in the walls, d the row that is painted
    B=F[a:a+w,d,z0:z0+h]; x=(np.arange(w)+.5-w/2)[:,None]; y=(np.arange(h)*.4)[None,:]; B[:]=PAPER; H=h*.4
    if kind==0: B[np.broadcast_to(lines(x,y,[[(0,H*.2),(0,H*.62)]])<w*.13,B.shape)]=INK; B[np.broadcast_to((np.abs(x)<(H*.42-y)*.55)&(y>H*.12),B.shape)]=C(4); B[np.hypot(x,y-H*.68)<w*.10]=INK; B[np.broadcast_to((np.abs(y-H*.74)<.9)&(np.abs(x)<w*.24),B.shape)]=INK; B[np.broadcast_to((np.abs(y-H*.9)<1.2)&(np.abs(x)<w*.38)&((x*1.3)%3<2),B.shape)]=C(4)
    else: B[np.broadcast_to(y<H*.35,B.shape)]=C(1); B[np.hypot(x-w*.2,y-H*.68)<w*.15]=C(25); B[np.broadcast_to((y>=H*.35)&(y<H*.35+(w*.3-np.abs(x+w*.15))),B.shape)]=C(2); B[np.broadcast_to((np.abs(y-H*.9)<1.2)&(np.abs(x)<w*.38)&((x*1.3)%3<2),B.shape)]=C(1)
    B[[0,-1]]=WOOD2; B[:,:3]=WOOD2; B[:,-3:]=WOOD2
for a,k in((86,0),(174,1)): poster(HW,a,Z(1.72),20,66,k,5)
for a,k in((60,0),(120,1),(170,0)): poster(HE,a,Z(1.72),26,80,k)
# the warm light that shines out of the pavilion in the photo: a screen with a glowing wall and a dark red poster
S_=V[I0+30:I0+84,J0+104:J0+108]; S_[:,:,3:Z(2.5)]=WOOD2; S_[2:-2,0,Z(.15):Z(2.35)]=GLOWW; S_[17:37,0,Z(.55):Z(2.1)]=C(320); x=(np.arange(20)+.5-10)[:,None]; y=((np.arange(Z(2.1)-Z(.55))+.5)*.4)[None,:]; B=S_[17:37,0,Z(.55):Z(2.1)]; m=(np.abs(x)<(20-y)*.42)&(y>5)|(np.abs(x)<2.3)&(y>=18)&(y<27)|(np.hypot(x,y-29)<2.4); B[np.broadcast_to(m,B.shape)]=OCH; B[[0,-1]]=WOOD; B[:,:2]=WOOD; B[:,-2:]=WOOD
def pot(i,j,h=60):
    V[i-5:i+5,j-5:j+5,3:24]=TERRA; V[i-6:i+6,j-6:j+6,20:26]=TERRA; a,b=np.ogrid[i-12:i+12,j-12:j+12]; r=np.hypot(a-i+.5,b-j+.5)
    for z in range(26,26+h): t=(z-26)/h; q=(10.5*np.sqrt(max(.05,1-(2*t-.9)**2))*(1-.1*hsh(a,b,z//4))); m=r<q; w=V[i-12:i+12,j-12:j+12,z]; m=m&((w==0)|(r<6)); w[m]=pick(LEAF,hsh(a//2,b//2,z//5))[m]
pot(I0+78,J0+170); pot(I0+209,J0+104); pot(I0+20,J0+72)
# ================================================================ the wing: posts and railing towards the square, a wall with posters behind, a small office in the other half
T3=Z(3.05); X0=I0+114; WW=V[X0:X0+6,12:J0].transpose(1,0,2); n=WW.shape[0]; WS=V[X0:I0+225,12:18]
PO=[0,61,123,185]; beam(WW,0,n,Z(2.86),T3)
for a in PO: WW[a:a+5,0:6,0:T3]=GRN
for a,b in zip(PO[:-1],PO[1:]): frieze(WW,a+5,b-a-5,Z(2.5),Z(2.86)); rail(WW,a+5,b-a-5,seed=a)
sb=I0+175-X0; beam(WS,0,WS.shape[0],Z(2.86),T3); frieze(WS,5,sb-5,Z(2.5),Z(2.86)); rail(WS,5,sb-5,seed=7); WS[sb:,1:3,0:Z(2.86)]=OCH; WS[sb:,3:5,0:Z(2.86)]=PLASTER; lining(WS,sb,WS.shape[0]-sb,Z(2.86)); WS[sb:sb+5,0:6,0:T3]=GRN; WS[-5:,0:6,0:T3]=GRN
BW=V[I0+175:I0+181,18:J0].transpose(1,0,2); BW[:,0,0:T3]=INN; lining(BW,0,BW.shape[0],T3,0); BW[:,1:5,0:T3]=PLASTER; lining(BW,0,BW.shape[0],T3); EW=V[I0+219:I0+225,18:J0][::-1].transpose(1,0,2); EW[:,1:3,0:T3]=OCH; EW[:,3:5,0:T3]=PLASTER; lining(EW,0,EW.shape[0],T3)
for a in(0,46,92,138,179): BW[a:a+5,0:1,0:T3]=GRN
for a,k in((12,0),(58,1),(104,0),(150,1)): B=BW[a:a+24]; B[:,0,Z(.9):Z(2.3)]=WHITE; poster(BW,a+2,Z(1.0),20,Z(1.2),k,0)
for j in(52,128):                                                                                       # tables with benches under the wing
    i=I0+150; V[i-7:i+7,j-5:j+5,Z(.88):Z(.88)+3]=WOOD; V[i-7:i-5,j-2:j+2,3:Z(.88)]=IRON; V[i+5:i+7,j-2:j+2,3:Z(.88)]=IRON
    bench(i-10,j+10,20,0); bench(i-10,j-23,20,1)
V[I0+196:I0+220,40:64,3:Z(.72)]=WOOD; V[I0+195:I0+221,39:65,Z(.72):Z(.72)+3]=WOOD2; V[I0+206:I0+216,48:52,Z(.72)+3:Z(.72)+24]=IRON; V[I0+186:I0+192,46:56,3:Z(.45)]=GRN; V[I0+182:I0+190,110:170,3:Z(1.9)]=WOOD
for q in range(5): V[I0+190,112:168,8+q*21:8+q*21+17]=WOOD2; V[I0+190,138:142,14+q*21:18+q*21]=OCH
pot(I0+206,96)
# ================================================================ roofs: low hips of barrel tiles; soffit, gutter and lamps belong to them
def roof(x0,x1,y0,y1,e,s,sides,g,over,lamps):
    c=lambda *a,**k:C(*a,g=g,**k); TC=[c(q) for q in TILES]; VALLEY=c(128); CAP=c(128); DECK=c(70); GUT=c(308); KN=c(503); RL=c(4,1,'#ff2a18'); YL=c(14,1,'#ffb52a'); BOARD=c(288)
    i,j=np.meshgrid(np.arange(x0,x1),np.arange(y0,y1),indexing='ij'); D=np.stack([(q if o else np.full(i.shape,1e6)) for q,o in((i-x0,'W' in sides),(x1-1-i,'E' in sides),(j-y0,'S' in sides),(y1-1-j,'N' in sides))]).astype(float); o=np.sort(D,0); d=o[0]; side=D.argmin(0); t=np.where(side<2,j,i); ht=(e+7+d*s*2.5).astype(int); cap=(o[1]-o[0]<2.6)&(d>3); course=(d//8).astype(int); prof=np.array([1,2,2,1,0])[t%5]+(d%8<2)
    top=ht+prof; top[cap]=ht[cap]+4; col=pick(TC,hsh(t//5,course,side*7+g)); col[prof==0]=VALLEY; col[cap]=CAP; low=np.where(d<over+4,e,np.maximum(e,ht-6)); gut=d<2
    sub=V[x0:x1,y0:y1]; k=np.arange(NZ)[None,None,:]; free=sub==0
    m=(k>=low[...,None])&(k<ht[...,None]-1)&(k>=ht[...,None]-7)&~gut[...,None]; sub[m&free]=DECK
    m=(k>=(ht[...,None]-1))&(k<top[...,None])&~gut[...,None]; sub[m&free]=np.broadcast_to(col[...,None],sub.shape)[m&free]
    m=(k>=e)&(k<e+2)&((d<over+4)[...,None]); sub[m]=BOARD; m=gut[...,None]&(k>=e)&(k<e+9); sub[m]=GUT
    m=((d>=2)&(d<over)&(t%12<3))[...,None]&(k>=e+2)&(k<ht[...,None]-1); sub[m&(sub==0)]=DECK           # rafters between the soffit and the tiles
    if lamps:
        for z in range(e-5,e):
            m=(d>=2)&(d<5)&((t%5)<3)&np.isin(side,lamps)&(D[2]>=2)&(D[0]>=2); 
            if z in(e-5,): m&=(d==3)|(t%5==1)
            sub[:,:,z][m]=np.where((t//5)%2==0,RL,YL)[m]
    def knob(a,b,z,r=4.):
        q=((i-a+.5)**2+(j-b+.5)**2)[...,None]+((k-z)*.4)**2<r*r; q&=k>=(ht-1)[...,None]; sub[q]=KN
    if 'W' in sides and 'S' in sides: knob(x0+7,y0+7,e+20)
    if 'W' in sides and 'N' in sides: knob(x0+7,y1-7,e+22)
    if 'E' in sides and 'S' in sides: knob(x1-7,y0+7,e+22)
    if 'E' in sides and 'N' in sides: knob(x1-7,y1-7,e+22)
    w=(x1-x0)/2; zt=e+7+int(w*s*2.5)
    if 'S' in sides: knob(x0+w,y0+w,zt+7)
    if 'N' in sides: knob(x0+w,y1-w,zt+7)
    print('roof',g,'top',(top.max()+0)/60)
roof(1,I0+98,J0-16,J0+207,L['top'],.45,'WESN',1,16,(0,2)); roof(I0+83,I0+238,J0-15,J0+279,T2,.45,'WESN',2,15,()); roof(I0+105,I0+232,5,J0,T3,.5,'WES',3,9,(0,2))
# ================================================================ rain pipes: from the gutter over a bend to the wall and down
def pipe(P,c):
    p=[np.array(q,float) for q in P]
    for a,b in zip(p[:-1],p[1:]):
        n=int(np.abs((b-a)*[1,1,.4]).max()*3)+1
        for t in np.linspace(0,1,n): i,j,z=np.floor(a+(b-a)*t+.5).astype(int); w=V[i-1:i+2,j-1:j+2,z:z+3]; w[w==0]=c
PC=C(308); i=I0+95; pipe([(i,J0-12,L['top']-3),(i,J0-12,L['top']-16),(i,J0-3,L['top']-46),(i,J0-3,0)],PC); i=I0+101; pipe([(i,J0-11,T2-3),(i,J0-11,T2-14),(i,J0-3,T2-40),(i,J0-3,T3+8)],PC)
for i,l in((I0+95,(40,90,140,190,230)),(I0+101,(200,226,248,280,330))):          # clamps that reach into the wall
    for z in l: V[i-1:i+2,J0-4:J0-1,z:z+3]=0; V[i,J0-2:J0+1,z]=PC; V[i,J0-2:J0+2,z+1]=PC; V[i,J0-2:J0+3,z+2]=PC
class R: pass
def raw(name,B,S,o,scale=None): w=R(); w.V=B; w.S=S; w.o=o; save(name,w,scale=scale)
print('height',np.where(V.any((0,1)))[0][-1]); raw('bahnhof',V,U,(-I0/U,-J0/U,0))
# ================================================================ the sign: pale letters on turquoise, on both sides; it hangs from an iron arm that is fixed to the post
S=72; n=104; H=140; B=np.zeros((n,8,H),np.uint8); x=(np.arange(n)+.5)[:,None]; y=((np.arange(H)+.5)*.4)[None,:]; TQ=C(3); FR=C(288); PALE=C(15); HOLD=C(0,a=1)
cx,cy=47,22.; a=np.abs(x-cx); b=np.abs(y-cy); shape=lambda k:(b<16-k)&(a<44-k-np.maximum(0,b-9)*.9); fr=shape(0); inn=shape(2.2); B[:,2:6][np.repeat(fr[:,None],4,1)]=FR; B[:,3:5][np.repeat(inn[:,None],2,1)]=TQ
for d in(2,5): B[:,d][inn]=0
GL={'E':[[(6,14),(0,14),(0,0),(6,0)],[(0,7.4),(5,7.4)]],'S':[[(6.4,12.6),(4.6,14),(1.8,14),(0,12),(.4,9),(5.8,5.6),(6.4,2.4),(4.6,0),(1.6,0),(0,1.6)]],'T':[[(0,14),(7,14)],[(3.5,14),(3.5,0)]],'A':[[(0,0),(3.5,14),(7,0)],[(1.4,4.6),(5.6,4.6)]],'C':[[(6.4,12),(4.6,14),(1.8,14),(0,11.4),(0,2.6),(1.8,0),(4.6,0),(6.4,2)]],'I':[[(1,0),(1,14)]],'O':[[(1.8,0),(0,2.6),(0,11.4),(1.8,14),(5,14),(6.8,11.4),(6.8,2.6),(5,0),(1.8,0)]],'N':[[(0,0),(0,14),(6.4,0),(6.4,14)]]}
tx='ESTACION'; wd=[2.2 if q=='I' else 7 for q in tx]; at=cx-(sum(wd)+2.9*7)/2; P=[]
for q,w in zip(tx,wd): P+=[[(at+u,cy-7.6+v) for u,v in l] for l in GL[q]]; ac=[[(at+2.6,cy+9.0),(at+4.8,cy+11.4)]] if q=='O' else None; P+=ac or []; at+=w+2.9
m=lines(x,y,P)<.98; print('letters inside of the board',bool((m&~inn).sum()==0)); B[:,2][m]=PALE; B[:,5][np.roll(m[::-1],int(round(2*cx-n)),0)]=PALE
arm=[[(8,46.5),(99,46.5)],[(26,36),(26,46)],[(68,36),(68,46)],[(99,28),(99,53)]]; q=[(84+9*np.cos(t)*(1-.0*t),38+6.5*np.sin(t)) for t in np.linspace(np.pi/2,np.pi*2.2,16)]; m=(lines(x,y,arm)<1.5)|(lines(x,y,[q])<.95)|(lines(x,y,[[(99,30),(90,44)]])<1.); B[:,3:5][np.repeat(m[:,None],2,1)&(B[:,3:5]==0)]=IRON; B[100:104,2:6,int(28*2.5):int(53*2.5)]=IRON; B[100:104,2:6,int(28*2.5)]=HOLD
raw('schild',B[:,:,:int(54*2.5)],S,(-104/72-1/24,95.5/24-4/72,3.86),1/3)
# ================================================================ pole and flag, built along x; the story turns it to the corner. The flag hangs down from the pole; the arms are kept simple: a shield of four fields with a crown between two pillars
S=32; n=80; H=250; B=np.zeros((n,8,H),np.uint8); x=(np.arange(n)+.5)[:,None]; y=((np.arange(H)+.5)*.4)[None,:]; STEEL=C(71); SR=C(4); SY=C(14); K=.72; P0=(2.,38.); at=lambda u:P0[1]+(u-P0[0])*K
for d in(3,4): B[:,d][(np.abs(y-at(x))<1.9)&(x<76)]=STEEL
for d in(2,5): B[:,d][(np.abs(y-at(x))<1.1)&(x<76)]=STEEL
B[74:79,2:6][np.repeat((np.abs(y-at(x))<2.8)[74:79,None],4,1)]=C(0); B[0:7,1:7,int(32*2.5):int(43*2.5)]=C(288); B[0:7,1:7,int(32*2.5)]=C(288,a=1)
x0,x1=38,70
for i in range(x0,x1):
    f=(i-x0)/(x1-x0); w=int(np.floor(1.5+1.3*np.sin(i*.30))); top=at(i+.5)-1.; bot=top-38+4*np.sin(i*.2)
    for z in range(int(bot*2.5),int(top*2.5)+2): B[i,3+min(1,w//2):5+min(1,w//2),z]=SY if .25<=f<.75 else SR
def cell(i,h0,h1,c): B[i,2:6,int(h0*2.5):int(h1*2.5)][B[i,2:6,int(h0*2.5):int(h1*2.5)]>0]=c
q0=54; base=at(q0)-19.
for i,h0,h1,c in[(q0-3,0,4,SR),(q0-2,-1,4,SR),(q0-1,-1.5,4,SR),(q0,-1.5,4,SY),(q0+1,-1,4,SY),(q0+2,0,4,SY)]: cell(i,base+h0,base+h1,C(4) if c==SR else C(424)); cell(i,base+4,base+8,C(424) if c==SR else C(15)); 
for i in range(q0-3,q0+3): cell(i,base+8.4,base+10.4+(i%2),C(4))
for i in(q0-6,q0+5): cell(i,base-1,base+8,C(15)); cell(i,base+8,base+9.2,C(424))
raw('fahne',B,S,(0,-4/32,2.15),.75)
json.dump(NAMES,open('station.json','w'))
