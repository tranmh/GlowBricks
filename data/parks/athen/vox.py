# Ancient Athens, about one cell to the metre, pushed together: sea and harbour in the south, city, Acropolis, Agora. x right (east), y back (north), z up in half cells.
import numpy as np, json, math
from PIL import Image
from canvas import *
NX,NY,NZ=720,840,150; W=Canvas(NX,NY,NZ); V=W.V; rng=np.random.default_rng(432)
Y,X=np.meshgrid(np.arange(NY)+.5,np.arange(NX)+.5); u8=lambda p:np.asarray(p,np.uint8)
def noise(s,seed):
    r=np.random.default_rng(seed).random((int(NX/s)+3,int(NY/s)+3)); a,b=X/s,Y/s; i,j=a.astype(int),b.astype(int); f,g=a-i,b-j; f=f*f*(3-2*f); g=g*g*(3-2*g)
    return (r[i,j]*(1-f)+r[i+1,j]*f)*(1-g)+(r[i,j+1]*(1-f)+r[i+1,j+1]*f)*g
cell=lambda s,seed:np.random.default_rng(seed).random((NX//s+3,NY//s+3))[X.astype(int)//s,Y.astype(int)//s]
pick=lambda n,p:u8(p)[np.clip((n*len(p)).astype(int),0,len(p)-1)]
def grow(m,n=1):
    for _ in range(n): p=np.pad(m,1); m=m|p[2:,1:-1]|p[:-2,1:-1]|p[1:-1,2:]|p[1:-1,:-2]
    return m
ch=lambda l:l[int(rng.integers(len(l)))]
def inside(P): # signed distance to a polygon, positive within
    d=np.full((NX,NY),1e9); s=np.zeros((NX,NY),bool)
    for (x0,y0),(x1,y1) in zip(P,P[1:]+P[:1]):
        ex,ey=x1-x0,y1-y0; t=np.clip(((X-x0)*ex+(Y-y0)*ey)/(ex*ex+ey*ey),0,1); d=np.minimum(d,np.hypot(X-x0-t*ex,Y-y0-t*ey))
        if y0!=y1: s^=((Y>y0)!=(Y>y1))&(X<ex*(Y-y0)/ey+x0)
    return np.where(s,d,-d)
def path(P): # distance to a line of points
    d=np.full((NX,NY),1e9)
    for (x0,y0),(x1,y1) in zip(P,P[1:]): ex,ey=x1-x0,y1-y0; t=np.clip(((X-x0)*ex+(Y-y0)*ey)/(ex*ex+ey*ey),0,1); d=np.minimum(d,np.hypot(X-x0-t*ex,Y-y0-t*ey))
    return d
box=lambda x0,x1,y0,y1:(X>x0)&(X<x1)&(Y>y0)&(Y<y1)
n4,n12,n30=noise(4,3),noise(12,1),noise(30,2)
# ---- colours
SEA=[C('#1d6f9f'),C('#2580b0'),C('#2f91bd')]; SHAL=C('#4fb3c4'); FOAM=C('#9fd3e2'); RIVER=[C('#3f97a8'),C('#52a9b5')]; SAND=[C('#d3bc85'),C('#c7ae75')]
DRY=[C('#a39d55'),C('#94984e'),C('#b0a262')]; GRASS=[C('#7d9649'),C('#6c8b41')]; EARTH=C('#a5855c'); FIELD=[C('#e3bf55'),C('#d8b049')]; VINE=C('#5e8a3c'); SOIL=C('#94683f')
LANE=[C('#c2aa7c'),C('#b49b6c')]; PAVE=[C('#bfb297'),C('#b1a386')]; ROCK=[C('#b3a58d'),C('#a39580'),C('#c1b49b'),C('#94876f')]; SHRUB=C('#77854a')
MAR=C('#e3dac6'); MAR2=C('#d0c5ad'); MAR3=C('#b9ac91'); PORO=[C('#cbb583'),C('#bba472')]; BLUE=C('#2a5caa'); RED=C('#b83a2a'); GOLD=C('#e5ad2c',.12); GOLD2=C('#b9811d'); GREEN=C('#3f8a63')
TILE=[C('#c4623a'),C('#b55633'),C('#d07247')]; TRIDGE=C('#9c4a2c'); WALL=[C('#e2d5b8'),C('#d8c39a'),C('#cfb582'),C('#e6dfcd'),C('#c99f6b')]; BASE=[C('#a99a80'),C('#b85b3a')]
WOOD=C('#7a5230'); WOOD2=C('#99693d'); DARK=C('#3a2c22'); LAMP=C('#ffcf78',.85); FIRE=C('#ff8f2e',1,'flicker'); BRONZE=C('#a8783a'); BRONZ2=C('#8a5f2c'); IVORY=C('#f3e2c6'); BLACK=C('#2a2724')
SKIN=C('#dba67a'); HAIR=C('#3a2519'); CLOTH=[C(c) for c in('#f7f4ea','#efe3c4','#c94f3b','#3f6fae','#6d9a56','#e0a53a','#8c5a99','#d8d2c4')]; AWN=[C(c) for c in('#d2493a','#3f7fb8','#e6b13c','#5e9c58','#f3ecdc')]
OLIVE=[C('#8b9c6a'),C('#7b8f5f'),C('#99a878')]; CYP=[C('#2f5a3a'),C('#386845')]; PINE=[C('#4c7d3f'),C('#5a8c49')]; TRUNK=C('#6b4e36'); FLOWER=C('#d9569a'); FRUIT=C('#f08a2a')
G=3; SL=2; TP=G+56 # ground, sea, top of the Acropolis
occ=np.zeros((NX,NY),bool); L=np.full((NX,NY),G); K=np.zeros((NX,NY),np.uint8)
# ==== land and water
ptch=cell(4,5)*.55+n12*.45; K[:]=pick(np.clip(ptch*1.5-.25,0,.999),DRY+GRASS)
coast=84+13*np.sin(X/70+.6)+7*np.sin(X/23)+8*(n30-.5)+34*np.exp(-((X-622)/46)**2)*-1
cape=((X-618)/54)**2+((Y-84)/38)**2; land=(Y>coast)|(cape<1)
HB=(200,112); basin=((X-HB[0])/46)**2+((Y-HB[1])/40)**2<1; basin|=box(150,250,112,150); mouth=np.abs(X-200)<11
quay=(((X-HB[0])/56)**2+((Y-HB[1])/50)**2<1)|box(142,258,112,158); land|=quay; land&=~basin; land&=~(mouth&(Y<100))
K[land&grow(~land,5)]=SAND[0]; K[land&grow(~land,2)]=SAND[1]; K[quay]=pick(cell(4,6),PAVE)[quay]
L[~land]=SL; K[~land]=pick(np.clip(n12*.6+cell(4,7)*.4,0,.99),SEA)[~land]; K[~land&grow(land,4)]=SHAL
rv=path([(740,306),(690,258),(640,246),(560,247),(470,244),(425,222),(400,170),(392,112),(384,60)])+3*(n12-.5); riv=(rv<5)&land; L[riv]=SL; K[riv]=pick(n4,RIVER)[riv]; K[(rv<8)&~riv&land]=GRASS[1]
water=L==SL; occ|=grow(water,2)|quay
# ==== hills
def hill(cx,cy,rx,ry,h,flat=0,rough=.35):
    d=np.hypot((X-cx)/rx,(Y-cy)/ry)+rough*(n12-.5)*.6+rough*(n30-.5)*.5; z=np.clip((1-d)/(1-flat),0,1); z=z*z*(3-2*z)*h; m=z>.5; L[m]=np.maximum(L[m],G+np.round(z).astype(int)[m]); return m
KO=(150,655); PN=(104,452); PH=(108,345); AR=(214,548)
for m in(hill(*KO,38,28,14,.35,.12),hill(*PN,54,58,26,.2),hill(*PH,48,42,38,0),hill(*AR,24,20,24,.2)): K[m]=pick(np.clip(n4*.5+cell(3,9)*.5,0,.99),[DRY[0],SHRUB,DRY[2],ROCK[0],DRY[1]])[m]; occ|=grow(m,1)
m=box(KO[0]-27,KO[0]+27,KO[1]-17,KO[1]+17); L[m]=G+14; K[m]=DRY[0]
# Pnyx: the half circle where the assembly sits, rising away from the speaker's platform
r=np.hypot(X-PN[0],Y-PN[1]-22); m=(r<44)&(Y<PN[1]+22)&(r>5); L[m]=G+12+np.round(r[m]*.32).astype(int); K[m]=pick(cell(2,10),[ROCK[2],DRY[2],ROCK[0]])[m]; m=box(PN[0]-46,PN[0]+46,PN[1]+20,PN[1]+30); L[m]=G+12; K[m]=ROCK[2]
# the Acropolis: a rock with steep sides
AP=[(243,455),(268,432),(328,420),(472,418),(502,440),(507,490),(482,528),(420,547),(340,544),(290,526),(262,508),(243,502)]; D=inside(AP); dd=-D+7*(n12-.5)+3*(n4-.5)
u=np.clip(1-dd/25,0,1); z=np.where(D>=0,TP-G,(TP-G)*(.72*u**1.25+.18*(dd<9)*np.clip(1-dd/14,0,1))); z=np.round(z/2)*2; m=(z>=2)&(D>-32); L[m]=np.maximum(L[m],G+z.astype(int)[m]); s=m&(D<0)
K[s]=pick(np.clip(cell(3,12)*.5+n4*.5,0,.99),[ROCK[3],ROCK[1],SHRUB,ROCK[0],ROCK[2]])[s]; t=D>=0; K[t]=pick(cell(4,13),[ROCK[2],PAVE[1],PAVE[0]])[t]; occ|=grow(D>-30,1)
RY=481 # the way up in the west
m=box(186,250,RY-9,RY+9); f=np.clip((X-190)/54,0,1); L[m]=G+np.round((f*(TP-G))[m]).astype(int); K[m]=np.where(X.astype(int)%2==0,MAR,MAR2)[m]; occ|=box(180,250,RY-11,RY+11)
m=box(212,250,RY+9,RY+14)|box(212,250,RY-14,RY-9); L[m]=np.minimum(TP,G+np.round(f*(TP-G)).astype(int)+4)[m]; K[m]=PORO[0]
# ---- theatres cut into the southern slope
def cavea(cx,cy,r0,r1,step,rows,stairs,cols,orch,arc=.10,wall=0):
    r=np.hypot(X-cx,Y-cy); a=np.arctan2(Y-cy,X-cx); m=(r<r1)&(r>=r0)&(a>-arc)&(a<math.pi+arc) if arc>0 else (r<r1)&(r>=r0)&(Y>cy)
    L[m]=G+2+np.floor((r[m]-r0)*step).astype(int); q=(a+arc)/(math.pi+2*arc)*stairs; st=np.abs(q-np.round(q))*(math.pi+2*arc)/stairs*r<.75; K[m]=np.where(st,cols[2],np.where(np.floor(r).astype(int)%2==0,cols[0],cols[1]))[m]
    g=m&(np.abs(r-(r0+r1)/2)<1.1); K[g]=cols[2]
    o=r<r0; L[o]=G; K[o]=np.where(r<r0-1.2,np.where((np.floor(X/2)+np.floor(Y/2))%2==0,orch[0],orch[1]),orch[2])[o]; occ[r<r1+4]=True; k=(r>=r1)&(r<r1+2)&(Y>cy-2); L[k]=np.maximum(L[k],G+4+int((r1-r0)*step)+wall); K[k]=PORO[0]; return r
DI=(440,362); cavea(*DI,11,47,1,0,12,(MAR,MAR2,PORO[1]),(MAR,PAVE[1],RED)); HE=(292,374); cavea(*HE,9,35,1,0,8,(MAR,MAR3,MAR2),(MAR,BLUE,MAR3),-1,2)
occ|=box(DI[0]-50,DI[0]+50,DI[1]-26,DI[1]+4)|box(HE[0]-40,HE[0]+40,HE[1]-14,HE[1]+4)
# ==== streets and squares
def road(P,w,cols=PAVE,s=4,flat=True): m=(path(P)<w)&(L==G); K[m]=pick(cell(s,21),cols)[m]; occ[path(P)<w+1]=True
GP=(200,266); GD=(150,803); GS=(500,265); GE=(683,545)
road([GP,(200,170)],6,LANE); road([GP,(200,335),(172,400),(176,481),(190,481)],5); road([GD,(152,770),(236,705),(300,600),(262,560),(196,515),(184,490)],6); road([GE,(540,552),(505,585),(420,585),(340,585),(300,600)],5)
road([GS,(500,318),(528,390),(534,470),(530,550)],5); road([(420,803),(418,690),(376,650),(372,585)],4); road([(200,335),(290,342),(440,330),(500,318)],4); road([GS,(500,200),(430,140)],4,LANE); road([(640,140),(560,140),(430,140),(330,150),(262,160)],4,LANE); road([GE,(719,548)],5,LANE); road([GD,(150,839)],6,LANE); road([(420,803),(420,839)],4,LANE); road([(590,552),(588,650)],4)
AG=(212,330,594,716); m=box(*AG)&(L==G); K[m]=pick(cell(4,22),[LANE[0],LANE[1],PAVE[1]])[m]; occ|=box(AG[0]-2,AG[1]+22,AG[2]-3,AG[3]+2); m=(path([(236,705),(300,600)])<5)&box(*AG); K[m]=PAVE[0]
OZ=(592,372); m=box(OZ[0]-64,OZ[0]+64,OZ[1]-34,OZ[1]+34); K[m]=pick(cell(4,23),[PAVE[0],DRY[2],PAVE[1]])[m]; occ|=grow(m,2)
ST=(566,190); PA=(592,694); RA=(414,622)
# ---- the stadium: seats like steps around a long track
q=np.maximum(np.abs(Y-ST[1]),0); xx=np.clip(X,0,ST[0]+80); r=np.hypot(np.maximum(X-(ST[0]+80),0),Y-ST[1]); m=(X>ST[0]-112)&(X<ST[0]+125)&(r<36); tr=m&(r<16); L[tr]=G; K[tr]=np.where(r<3,GRASS[0],np.where(np.abs(r-15)<1.1,MAR,SAND[0]))[tr]
se=m&(r>=16); L[se]=G+3+np.floor(r[se]-16).astype(int); K[se]=np.where((X.astype(int)%16<1),PORO[0],np.where(np.floor(r).astype(int)%2==0,MAR,MAR2))[se]; occ|=grow(m,2); K[box(ST[0]-108,ST[0]-106,ST[1]-14,ST[1]+14)]=RED; K[box(ST[0]+76,ST[0]+78,ST[1]-14,ST[1]+14)]=RED
# the cape in the east with the temple of the sea god
h=np.clip((1.02-cape+.25*(n12-.5))*3.2,0,1); m=(cape<1)&(h>0); L[m]=np.maximum(L[m],G+np.round(h*36/2).astype(int)[m]*2); K[m]=np.where(L>=G+34,DRY[2],pick(cell(3,25),ROCK))[m]; occ|=grow(cape<1.05,2)
# ==== solid ground, hollow inside the rock
def ground():
    er=L.copy()
    for _ in range(4): p=np.pad(er,1,mode='edge'); er=np.minimum(er,np.minimum(np.minimum(p[2:,1:-1],p[:-2,1:-1]),np.minimum(p[1:-1,2:],p[1:-1,:-2])))
    pil=(X.astype(int)%24<8)&(Y.astype(int)%24<8)
    for z in range(int(L.max())):
        m=(z<L)&~((z>=G)&(z<er-4)&~pil); c=np.full((NX,NY),EARTH,np.uint8); c[L==SL]=SEA[0]; hi=L>G+1; c[hi]=ROCK[0]; e=hi&(z>=L-3)&(z>=G-1); c[e]=K[e]; c=np.where(z==L-1,K,c); V[:,:,z][m]=c[m]
    # the cliffs show layers of rock
    p=np.pad(L,1,mode='edge'); lo=np.minimum(np.minimum(p[2:,1:-1],p[:-2,1:-1]),np.minimum(p[1:-1,2:],p[1:-1,:-2])); cl=(L-lo>3)&(D<0)&(D>-34)&~box(186,250,RY-14,RY+14)
    for z in range(G,TP): m=cl&(z>=lo-1)&(z<L-1); V[:,:,z][m]=pick(np.clip(np.roll(cell(4,30),z//3*7,0)*.7+n4*.3,0,.99),ROCK)[m]
ground()
# ==== building parts
def person(A,x,y,z,c=None,hair=None): A.fix('round-1x1',x,y,z,c or ch(CLOTH)); A.fix('round-plate-1x1',x,y,z+2,SKIN); A.fix('round-plate-1x1',x,y,z+3,hair or HAIR)
def statue(A,x,y,z,c,h=8,s=2): # on a base, h layers high
    A.box(x-1,x+2,y-1,y+2,z,z+1,MAR3); A.box(x-1,x+2,y-1,y+2,z+1,z+3,MAR); n=max(2,(h-3)//2)
    A.col(x,y,z+3,2*n-1,c,1); t=z+3+2*n-1; A.box(x-1,x+2,y,y+1,t,t+1,c); A.fix('round-1x1',x,y,t+1,c); A.fix('dome-2x2',x,y,t+3,c) if False else None
def gableroof(A,x0,x1,y0,y1,z,cols,wall,ends=True): # over walls x0..x1, y0..y1 (y1-y0 = 4n) with real slopes; the ridge runs along x
    n=(y1-y0)//4; a=y0-1; b=y1+1
    for k in range(n):
        x=x0
        while x<x1:
            w=2 if x+2<=x1 else 1; b1=f'slope-{w}x3'; A.fix(b1,x,a+2*k,z+2*k,cols[int(rng.integers(len(cols)))]); A.fix(b1,x,b-2*k-3,z+2*k,cols[int(rng.integers(len(cols)))],2); x+=w
    A.box(x0,x1,(y0+y1)//2-1,(y0+y1)//2+1,z+2*n,z+2*n+1,TRIDGE)
    if ends:
        for x in(x0,x1-1):
            for k in range(n):
                for y in range(a+2*k+3,b-2*k-3): A.box(x,x+1,y,y+1,z+2*k,z+2*k+2,wall)
    return z+2*n+1
def wing(l,d,h,wall,base,cols=TILE,door=None,win=3,lit=.6): # a house wing along x; d = 4, 8 or 12
    A=Canvas(l,d+2,h+d//2+2); A.box(0,l,1,d+1,0,h,wall); A.box(1,l-1,2,d,0,h,0); A.box(0,l,1,d+1,0,1,base)
    for y in(1,d):
        for x in range(2,l-2,win):
            if rng.random()<.6: c=LAMP if rng.random()<lit else DARK; A.box(x,x+1,y,y+1,h-4,h-2,c)
    if door is not None: A.box(door,door+2,1,2,0,5,WOOD); A.box(door,door+2,1,2,5,6,WOOD2)
    gableroof(A,0,l,1,d+1,h,cols,wall); return A
def temple(nw,nl,h,sp=4,cella=None,steps=3,cols=None,roof=(MAR2,MAR3),paint=True,inner=False,colm=MAR,ridge=RED,lv=4,front=True,back=True,naos=True,door=6,corinth=False,flank=True):
    # along y, front to the south. Columns nw x nl, h layers high
    w=(nw-1)*sp+2; l=(nl-1)*sp+2; m=steps+1; pw,pl=w+2*m,l+2*m; rise=pw//3+4; A=Canvas(pw,pl,steps+h+8+rise+6); V=A.V
    for k in range(steps): A.box(k,pw-k,k,pl-k,k,k+1,MAR if k%2==0 else MAR2)
    z=steps; x0,y0=m,m
    for i in range(nw):
        for j in range(nl):
            if (i in(0,nw-1) and flank) or (j==0 and front) or (j==nl-1 and back): A.col(x0+i*sp,y0+j*sp,z,h-1,colm); A.box(x0+i*sp,x0+i*sp+2,y0+j*sp,y0+j*sp+2,z+h-1,z+h,GOLD if corinth else MAR2)
    if naos: # the walls within
        a=sp if flank else 0; b=sp+(2 if nl>8 else 1); cx0,cx1,cy0,cy1=x0+a,x0+w-a,y0+b,y0+l-b; A.box(cx0,cx1,cy0,cy1,z,z+h,cella or MAR2); A.box(cx0+1,cx1-1,cy0+1,cy1-1,z,z+h,0); c=pw//2; A.box(c-2,c+2,cy0,cy0+1,z,z+min(h-4,14),0); A.box(cx0,cx1,cy0,cy1,z,z+2,MAR3); A.box(cx0+1,cx1-1,cy0+1,cy1-1,z,z+2,0); A.box(c-2,c+2,cy0,cy0+1,z,z+min(h-4,14),0); A.box(cx0,cx1,cy0,cy1,z+h-2,z+h-1,RED if paint else MAR3); A.box(cx0+1,cx1-1,cy0+1,cy1-1,z+h-2,z+h-1,0)
    z+=h
    def ring(o,z0,z1,c,t=2): A.box(o,pw-o,o,o+t,z0,z1,c); A.box(o,pw-o,pl-o-t,pl-o,z0,z1,c); A.box(o,o+t,o,pl-o,z0,z1,c); A.box(pw-o-t,pw-o,o,pl-o,z0,z1,c)
    o=m; ring(o,z,z+2,MAR); ring(o,z+2,z+4,MAR)
    if paint:
        for i in range(o,pw-o): 
            c=BLUE if (i-o)%2==0 else (RED if (i-o)%4==1 else MAR)
            for y in(o,pl-o-1): V[i,y,z+2:z+4]=c
        for j in range(o,pl-o):
            c=BLUE if (j-o)%2==0 else (RED if (j-o)%4==1 else MAR)
            for x in(o,pw-o-1): V[x,j,z+2:z+4]=c
    if naos: A.box(cx0,cx1,cy0,cy1,z,z+4,MAR2); A.box(cx0+1,cx1-1,cy0+1,cy1-1,z,z+4,0)
    z+=4; A.ceil=z; e=o-2; A.box(e,pw-e,e,pl-e,z,z+1,MAR); z+=1; hw=(pw-2*e)/2
    for i in range(e,pw-e): # low roof: one layer to two cells
        t=int(min(i-e,pw-e-1-i)*2//3)+1; stripe=roof[0] if (0)%2==0 else roof[1]
        for j in range(e,pl-e): V[i,j,z:z+t]=roof[((j-e)//2)%2]
        rim=i in(e,pw-e-1)
        for y,s in((e,1),(pl-e-1,-1)): # the gables: a blue ground with figures under a white edge
            if t>2: V[i,y,z:z+t-2]=BLUE if paint else MAR2; V[i,y,z+t-2:z+t]=MAR
            if t>4 and paint: # gods and heroes
                k=(i-e)%4; q=min(t-4,6); g=((i-e)//4)%4
                if k in(1,2): V[i,y,z:z+q]=(IVORY,GOLD,RED,IVORY)[g]; V[i,y,z+q-1]=IVORY
    top=z+int((pw-2*e)//4)+(0); c=pw//2; r=np.nonzero(V[c,pl//2])[0].max()+1; A.box(c-1,c+1,e,pl-e,r,r+1,ridge)
    for y in(e,pl-e-1):
        A.box(c-1,c+1,y,y+1,r+1,r+3,GOLD)
        for x in(e,pw-e-1): A.box(x,x+1,y,y+1,z+1,z+3,GOLD)
    A.top=steps; return A
def stoa(l,d=8,h=10,floors=1,sp=4,cols=TILE,back=WALL[2],mid=True): # an open hall along x, front to the south; d = 8 or 12
    A=Canvas(l,d+2,floors*(h+2)+d//2+3); z=0
    for f in range(floors):
        A.box(0,l,1,d+1,z,z+1,MAR2); A.box(0,l,d,d+1,z,z+h+1,back); A.box(0,1,1+3,d+1,z+1,z+h+1,back); A.box(l-1,l,1+3,d+1,z+1,z+h+1,back)
        for x in list(range(0,l-2,sp))+[l-2]: A.col(x,1,z+1,h-1,MAR)
        for x in range(5,l-4,6): A.box(x,x+2,d,d+1,z+1,z+6,WOOD); 
        A.box(0,l,1,3,z+h,z+h+1,MAR); A.box(0,l,1,d+1,z+h+1,z+h+2,MAR2); z+=h+2
        for x in range(1,l,4): A.box(x,x+1,1,2,z-1,z,BLUE if cols is not TILE or floors>1 else RED)
        if f<floors-1: A.box(0,l,1,2,z,z+2,MAR); 
    gableroof(A,0,l,1,d+1,z,cols,back); return A
def peristyle(w,d,h=9,cols=TILE,wall=WALL[1],court=None): # four halls around a court
    A=Canvas(w,d,h+9); a=stoa(w-20,8,h,1,4,cols,wall); b=stoa(d,8,h,1,4,cols,wall); A.put(b,0,0,0,1,False); A.put(b,w-10,0,0,3,False); A.put(a,10,d-10,0,0,False); s=stoa(w-20,8,h,1,4,cols,wall); A.put(s,10,0,0,2,False)
    c=w//2; A.V[c-2:c+2,0:10,1:7]=0; return A
def tree(A,x,y,z,k=None,big=None):
    k=k or ch('oooooocccp'); c=int(rng.integers(3))
    if k=='o': # olive
        if big is False or rng.random()<.35: A.col(x,y,z,2,TRUNK,1); A.fix('round-2x2',x,y,z+2,OLIVE[c]); A.fix('dome-2x2',x,y,z+4,OLIVE[c-1])
        else: A.col(x+1,y+1,z,ch([2,3,4]) if big is None else 4,TRUNK,1); h=A.V[x+1,y+1,z:z+5]; n=int((h>0).sum()); A.fix('round-4x4',x,y,z+n,OLIVE[c]); A.fix('dome-4x4',x,y,z+n+2,OLIVE[c-1])
    elif k=='c': # cypress
        n=ch([3,4,5]); A.col(x,y,z,1,TRUNK); A.col(x,y,z+1,2*n,CYP[c%2]); A.fix('cone-2x2',x,y,z+1+2*n,CYP[c%2])
    else: # pine
        n=ch([7,8,10]); A.col(x+1,y+1,z,n,TRUNK,1); A.fix('round-4x4',x,y,z+n,PINE[c%2]); A.fix('round-4x4',x,y,z+n+2,PINE[1-c%2]); A.fix('dome-4x4',x,y,z+n+4,PINE[c%2])
def flat(x,y,w,d): x,y=int(x),int(y); return x>=0 and y>=0 and x+w<=NX and y+d<=NY and L[x:x+w,y:y+d].min()==L[x:x+w,y:y+d].max()
free=lambda x,y,w,d,z:not V[max(0,x):x+w,max(0,y):y+d,z:z+12].any()
def torch(x,y,z): W.box(x,x+1,y,y+1,z,z+4,BRONZ2); W.fix('flame',x,y,z+4,FIRE)
# ==== the Acropolis
e=(D>=0)&(D<2.2)&~box(236,262,RY-9,RY+9); I,J=np.nonzero(e)
V[I,J,TP-8:TP+4]=0; V[I,J,TP-10:TP+4]=pick(cell(4,31),PORO)[I,J][:,None]; e2=e&(D<1.1)&((X+Y).astype(int)%4<2); V[e2,TP+4]=PORO[0]; e3=(D>=0)&(D<1.6)&(~e); 
PAR=(396,456); par=temple(8,17,20,4,steps=3,naos=False); q=par.V; pw,pl=par.shape[:2]; m=4 # the Parthenon: eight by seventeen columns
par.box(m+4,pw-m-4,m+6,pl-m-6,3,27,MAR2); par.box(m+5,pw-m-5,m+7,pl-m-7,3,27,0); c=pw//2; par.box(c-3,c+3,m+6,m+7,3,19,0); par.box(m+4,pw-m-4,pl-m-19,pl-m-18,3,27,MAR2); par.box(c-2,c+2,pl-m-7,pl-m-6,3,17,WOOD2)
for i in range(m+4,pw-m-4): # the frieze with the procession of riders
    for y in(m+6,pl-m-7): par.box(i,i+1,y,y+1,23,25,GOLD if i%4==0 else BLUE if i%2 else IVORY)
for j in range(m+6,pl-m-6):
    for x in(m+4,pw-m-5): par.box(x,x+1,j,j+1,23,25,GOLD if j%4==0 else BLUE if j%2 else IVORY)
for i in range(6): 
    for y in(m+7+1,): pass
    for y in(m+3,pl-m-5): par.col(m+4+int(i*(pw-2*m-10)/5),y,3,20,MAR)
for j in range(9): # within: columns in two storeys and the goddess of gold and ivory
    for x in(m+8,pw-m-10): par.col(x,m+11+j*4,3,24,MAR)
for i in range(3): par.col(m+11+i*3+(i>0),m+11+33,3,24,MAR)
par.box(m+5,pw-m-5,m+7,pl-m-19,2,3,MAR3); par.box(c-3,c+3,m+12,m+28,2,3,BLUE); y=m+33; par.box(c-5,c+5,y-4,y+4,3,6,MAR2); par.box(c-5,c+5,y-4,y-3,4,5,GOLD)
for i in range(-3,3): # the pleats of her dress
    par.box(c+i,c+i+1,y-1,y+2,6,16,GOLD if i%2 else GOLD2)
par.box(c-2,c+2,y-2,y-1,6,14,GOLD); par.box(c-1,c+1,y-2,y-1,6,13,GOLD2); par.box(c-3,c+3,y-1,y+1,13,14,RED); par.box(c-3,c+3,y-1,y+1,14,18,GOLD); par.box(c-1,c+1,y-2,y-1,14,17,IVORY); par.box(c,c+1,y-2,y-1,15,16,GREEN)
par.box(c-1,c+1,y-1,y+1,18,22,IVORY); par.box(c-2,c+2,y,y+2,18,22,GOLD2); par.box(c-2,c+2,y-1,y+2,22,24,GOLD); par.box(c-1,c,y-1,y+2,24,26,RED)
par.box(c-4,c-3,y-3,y+1,14,16,IVORY); par.box(c-5,c-3,y-3,y-1,6,14,MAR); par.box(c-5,c-4,y-3,y-2,14,15,MAR); par.box(c-4,c-3,y-3,y-2,16,19,GOLD); par.box(c-5,c-2,y-3,y-2,18,19,GOLD)
par.box(c+3,c+4,y-1,y+1,12,17,IVORY); par.box(c+3,c+5,y-2,y-1,6,14,GOLD); par.box(c+2,c+6,y-2,y-1,8,12,GOLD); par.box(c+3,c+5,y-3,y-2,9,11,RED); par.box(c+4,c+5,y,y+1,6,26,WOOD); par.box(c+4,c+5,y,y+1,26,28,GOLD)
for s in(-6,5): par.box(c+s,c+s+1,m+20,m+21,3,7,BRONZ2); par.fix('flame',c+s,m+20,7,FIRE)
for i,j in((c-2,m+14),(c+1,m+16),(c-1,m+19)): person(par,i,j,3)
x,y,n,k=W.put(par,*PAR,TP,3); ROOF=[x,x+n,y,y+k,TP+par.ceil]; print('Parthenon',x,y,n,k,'roof from',ROOF[4])
# Erechtheion: a hall, a porch in the north and the maidens in the south
def slab(x0,x1,y0,y1,z,c): W.box(x0,x1,y0,y1,z,z+1,c)
er=temple(6,8,14,3,steps=2,front=True,back=False,flank=False,cella=MAR,ridge=BLUE); W.put(er,384,520,TP,1); x0,y0=386,503
slab(x0-2,x0+12,y0-1,y0+7,TP,MAR2); slab(x0-1,x0+11,y0,y0+7,TP+1,MAR); W.box(x0-1,x0+11,y0,y0+7,TP+2,TP+4,MAR); 
for i in(0,3,6,9): x=x0+i; W.fix('round-1x1',x,y0,TP+4,CLOTH[1]); W.fix('round-1x1',x,y0,TP+6,CLOTH[2] if i%6==0 else CLOTH[3]); W.fix('round-plate-1x1',x,y0,TP+8,SKIN); W.box(x,x+1,y0,y0+1,TP+9,TP+10,HAIR)
for i in(0,9): W.col(x0+i,y0+4,TP+4,5,IVORY,1); W.box(x0+i,x0+i+1,y0+4,y0+5,TP+9,TP+10,MAR2)
W.box(x0+2,x0+9,y0+1,y0+7,TP+4,TP+10,0); slab(x0-1,x0+11,y0-1,y0+8,TP+10,MAR); slab(x0-1,x0+11,y0-1,y0+8,TP+11,MAR2)
W.col(364,505,TP,4,TRUNK,1); W.fix('round-4x4',363,504,TP+4,OLIVE[0]); W.fix('dome-4x4',363,504,TP+6,OLIVE[2]) # the olive tree of Athena
# Athena Promachos of bronze
x,y=316,486; W.box(x-5,x+7,y-5,y+7,TP,TP+2,MAR2); W.box(x-3,x+5,y-3,y+5,TP+2,TP+6,MAR); W.box(x,x+2,y-1,y+2,TP+6,TP+16,BRONZE); W.box(x-1,x+3,y-1,y+2,TP+6,TP+11,BRONZE); W.box(x-1,x+3,y,y+2,TP+15,TP+20,BRONZE); W.box(x-2,x-1,y,y+1,TP+14,TP+19,BRONZE); W.box(x+3,x+4,y,y+1,TP+13,TP+18,BRONZE); W.box(x,x+2,y,y+2,TP+20,TP+23,BRONZE); W.box(x,x+2,y,y+2,TP+23,TP+24,GOLD); W.box(x,x+1,y-1,y+2,TP+24,TP+26,GOLD)
W.box(x-2,x-1,y-1,y,TP+6,TP+29,BRONZ2); W.box(x-2,x-1,y-1,y,TP+29,TP+31,GOLD); W.box(x+4,x+5,y-1,y+2,TP+10,TP+16,BRONZ2); W.box(x+4,x+5,y,y+1,TP+12,TP+14,GOLD)
# Propylaea, the gate, with its two wings, and little Nike on her bastion
pr=temple(6,5,16,4,steps=2,naos=False); a=pr; pc=pr.shape[0]//2; pr.box(5,pr.shape[0]-5,12,13,2,18,MAR2)
for i,hh in((-9,7),(-5,9),(0,13),(5,9),(9,7)): pr.box(pc+i-(2 if i==0 else 1),pc+i+(2 if i==0 else 1),12,13,2,2+hh,0)
W.put(pr,259,RY,TP,3); wg=stoa(14,8,9,1,4,TILE,MAR2); W.put(wg,257,RY+23,TP,0); W.put(wg,262,RY-22,TP,2)
nk=temple(4,4,10,3,steps=2,back=True,flank=False,ridge=BLUE); x,y=253,446; m=((X-x)/14)**4+((Y-y)/11)**4<1; bz=m&(L<TP); 
for z in range(G,TP): t=bz&(z>=L-1); V[:,:,z][t]=PORO[(z//4)%2]
V[m,TP-1]=PAVE[0]; W.put(nk,x,y,TP,1)
# more on the rock: the hall of the treasures, the sanctuary of Artemis, altars, the round temple, statues, people
W.put(stoa(38,8,8),334,432,TP,0); W.put(stoa(26,8,8),290,440,TP,0); W.put(stoa(18,4,7),300,520,TP,2); W.put(stoa(26,8,8),482,470,TP,1)
def tholos(A,cx,cy,z,r,h,cols,wall=None,n=12,cone=TILE,rise=None):
    XX,YY=np.meshgrid(np.arange(A.shape[0])+.5-cx,np.arange(A.shape[1])+.5-cy,indexing='ij'); R=np.hypot(XX,YY); A.V[R<r+2,z]=MAR2; A.V[R<r+1,z+1]=MAR
    if wall: m=(R<r-(0 if cols is None else 2.5))&(R>=r-1.5-(0 if cols is None else 2.5)); A.V[m,z+2:z+2+h]=wall; A.V[int(cx)-1:int(cx)+1,int(cy-r-1):int(cy),z+2:z+7]=0
    if cols:
        for k in range(n): t=2*math.pi*(k+.5)/n; A.col(int(round(cx+(r-.8)*math.cos(t)-1)),int(round(cy+(r-.8)*math.sin(t)-1)),z+2,h,cols)
    zz=z+2+h; A.V[R<r+1.2,zz]=MAR; A.V[R<r+1.2,zz+1]=MAR; rise=rise or int(r); a=np.arctan2(YY,XX)
    for k in range(rise): m=R<(r+1.3)*(1-k/rise); A.V[m,zz+2+k]=np.where(np.floor((a+math.pi)/(2*math.pi)*24).astype(int)%2==0,cone[0],cone[1])[m]
    A.fix('cone-2x2',cx-1,cy-1,zz+2+rise,GOLD)
tholos(W,456,458,TP,5,10,MAR,None,8,(MAR2,MAR3))
W.box(424,434,496,506,TP,TP+2,MAR2); W.box(426,432,498,504,TP+2,TP+5,MAR); W.fix('flame',428,500,TP+5,FIRE); W.fix('flame',429,501,TP+5,FIRE)
for i in range(26):
    x,y=int(rng.integers(275,495)),int(rng.integers(430,535))
    if D[x,y]>6 and free(x-3,y-3,8,8,TP): statue(W,x,y,TP,ch([BRONZE,MAR,MAR,GOLD,BRONZ2]),ch([7,8,9]))
k=0
while k<130:
    x,y=int(rng.integers(262,500)),int(rng.integers(424,542))
    if D[x,y]>4 and free(x-1,y-1,3,3,TP): person(W,x,y,TP)
    k+=1
for x in range(196,246,8): 
    for y in(RY-13,RY+11): 
        if x>214: z=int(L[x,y]); statue(W,x,y+(0 if y<RY else 0),z,ch([BRONZE,MAR]),7) if free(x-1,y-1,4,4,z) else None
for x in range(190,246,3): y=int(rng.integers(RY-7,RY+7)); z=int(L[x,y]); person(W,x,y,z) if V[x,y,z]==0 else None
# ==== below the rock: stage buildings and the hall of Eumenes
def arcade(w,floors,h=12,sp=6,wall=PORO): # a high wall with arches, one cell deep walls, front to the south
    A=Canvas(w,4,floors*h+4)
    for f in range(floors):
        z=f*h; A.box(0,w,0,4,z,z+h,wall[f%2]); A.box(0,w,0,4,z+h-1,z+h,MAR2)
        for x in range(3,w-5,sp): A.box(x,x+3,0,4,z+(1 if f else 0),z+h-4,0); A.box(x+1,x+2,0,4,z+h-4,z+h-3,0); A.box(x-1,x+4,0,1,z+h-3,z+h-2,MAR3)
    for x in range(0,w,4): A.box(x,x+2,0,1,floors*h,floors*h+2,wall[0])
    return A
W.put(arcade(75,3,13),HE[0],HE[1]-9,G); W.put(arcade(55,1,9,6,(MAR,MAR2)),HE[0],HE[1]-3,G)
for s in(-1,1): W.put(arcade(11,2,13),HE[0]+s*39,HE[1]-5,G,1)
sk=stoa(48,8,10,2,4,TILE,WALL[1]); W.put(sk,DI[0],DI[1]-17,G,2); W.box(DI[0]-20,DI[0]+20,DI[1]-12,DI[1]-9,G,G+3,MAR2)
for s in(-1,1): W.put(wing(10,8,16,WALL[1],BASE[0]),DI[0]+s*30,DI[1]-16,G,1)
W.put(temple(4,5,10,3,steps=2,flank=False,back=False),DI[0]-32,DI[1]-36+4,G,2) if False else None
assert not V[336:388,367:377,G:G+20].any(); W.put(stoa(52,8,10,2,4,TILE,PORO[0]),362,372,G,0); occ|=box(334,390,360,379)
for cx,cy,r0,r1,n in((*DI,11,47,420),(*HE,9,35,130)): # the audience
    for _ in range(n):
        t=rng.random()*math.pi; r=r0+1+rng.random()*(r1-r0-2); x,y=int(cx+r*math.cos(t)),int(cy+r*math.sin(t)); z=int(L[x,y])
        if V[x,y,z]==0 and V[x,y,z-1]!=0: person(W,x,y,z)
for i,c in enumerate((2,3,5)): person(W,DI[0]-5+i*5,DI[1]-2+i%2*3,G,CLOTH[c],MAR)
for i in range(9): t=math.pi*(i+.5)/9; person(W,int(DI[0]+8*math.cos(t)),int(DI[1]+7*math.sin(t)),G,CLOTH[0],GOLD)
# ==== the Agora
hp=temple(6,13,14,3,steps=3,roof=(TILE[0],TILE[1]),ridge=TRIDGE); W.put(hp,*KO,G+14,1)
for i in range(-24,26,6):
    for y in(KO[1]-15,KO[1]+13): W.fix('round-2x2',KO[0]+i,y,G+14,CYP[1]); W.fix('dome-2x2',KO[0]+i,y,G+16,CYP[0])
at=stoa(108,12,10,2,4,TILE,WALL[1]); W.put(at,342,656,G,3); occ|=box(330,352,598,714)
W.put(stoa(76,12,10,1,4,TILE,WALL[1]),252,582,G,0) if not occ[214:290,575:589].all() else None
occ|=box(210,294,572,592); W.put(stoa(60,8,10),286,722,G,2); occ|=box(254,318,714,732)
tholos(W,212,622,G,8,9,None,WALL[1]); W.put(temple(6,6,12,3,steps=2,roof=(TILE[0],TILE[2]),flank=False,back=False),208,648,G,1); W.put(temple(4,6,11,3,steps=2,roof=(TILE[1],TILE[2]),back=False,flank=False),208,676,G,1); W.put(stoa(30,8,9),206,704,G,1); occ|=box(190,226,600,724)
ar=temple(6,9,12,3,steps=2); W.put(ar,300,668,G); W.box(270,280,640,650,G,G+1,MAR2); W.box(272,278,642,648,G+1,G+4,MAR); W.fix('flame',274,644,G+4,FIRE); W.fix('flame',275,645,G+4,FIRE)
for i in range(10): x=234+i*2; W.box(x,x+1,628,630,G,G+4,MAR2); 
W.box(232,256,627,631,G,G+2,MAR)
for i in range(10): W.fix('round-1x1',234+i*2,629,G+4,BRONZE); W.fix('round-plate-1x1',234+i*2,629,G+6,BRONZE)
def stall(k):
    A=Canvas(6,5,9); c=AWN[k%5]; [A.box(x,x+1,y,y+1,0,6,WOOD) for x in(0,5) for y in(0,4)]; A.box(0,6,0,5,6,7,WOOD2)
    for x in range(6): A.box(x,x+1,0,5,7,8,c if x//2%2==0 else AWN[4])
    A.box(1,5,1,2,0,2,WOOD2)
    for x in range(1,5): A.fix('round-plate-1x1',x,1,2,ch([FRUIT,RED,VINE,GOLD,TILE[0],FLOWER]))
    person(A,2+k%2,3,0); return A
def filled(n,x0,x1,y0,y1,w,d,z,f,tries=40):
    for k in range(n*tries):
        if n<=0: return
        x,y=int(rng.integers(x0,x1-w)),int(rng.integers(y0,y1-d))
        if flat(x-1,y-1,w+2,d+2) and L[x,y]==z and free(x-1,y-1,w+2,d+2,z): f(x,y); n-=1
pan=path([(236,705),(300,600),(262,560)])
def st1(x,y):
    if pan[x+3,y+3]>9: W.put(stall(int(rng.integers(50))),x,y,G,int(rng.integers(4)),False)
filled(38,216,328,594,714,6,6,G,st1); filled(16,216,328,594,714,6,6,G,lambda x,y:statue(W,x+2,y+2,G,ch([BRONZE,MAR,GOLD]),8) if pan[x,y]>8 else None); filled(14,216,328,594,714,5,5,G,lambda x,y:tree(W,x,y,G,'p') if pan[x,y]>8 else None); filled(230,214,330,594,714,1,1,G,lambda x,y:person(W,x,y,G),8)
# ==== the Roman market and the Tower of the Winds
W.put(peristyle(58,46),RA[0]+8,RA[1],G); occ|=box(RA[0]-24,RA[0]+40,RA[1]-26,RA[1]+26); filled(8,RA[0]-10,RA[0]+26,RA[1]-12,RA[1]+12,6,6,G,lambda x,y:W.put(stall(int(rng.integers(50))),x,y,G,0,False)); filled(40,RA[0]-10,RA[0]+26,RA[1]-12,RA[1]+12,1,1,G,lambda x,y:person(W,x,y,G))
tx,ty=470,622; occ|=box(tx-14,tx+14,ty-14,ty+14); xx,yy=np.abs(X-tx),np.abs(Y-ty); oc=np.maximum(np.maximum(xx,yy),(xx+yy)/1.414)
for r,z0,z1,c in((9,G,G+1,MAR2),(8,G+1,G+2,MAR),(6.2,G+2,G+26,MAR),(7.2,G+26,G+27,MAR2)): V[oc<r,z0:z1]=c
m=(oc<6.2)&(oc>=5.1); V[(oc<6.2)&(oc<4.5),G+3:G+24]=0; V[m&((X+Y).astype(int)%3>0),G+21:G+25]=IVORY; V[m&((X+Y).astype(int)%3==0),G+21:G+25]=BLUE; V[tx-1:tx+1,ty-7:ty-4,G+2:G+8]=0
for k in range(7): V[oc<7.3-k,G+27+k]=TILE[k%2]
W.box(tx,tx+1,ty,ty+1,G+34,G+39,BRONZE); W.box(tx-1,tx+3,ty,ty+1,G+37,G+38,BRONZE)
# ==== Olympieion: the temple of Zeus, a hundred columns
z=G; oz=temple(8,20,34,5,steps=3,corinth=True,roof=(MAR2,MAR3),naos=True); 
W.put(oz,*OZ,G,1); x,y=OZ
for i in range(20): # a second row on the long sides
    for s in(0,1):
        xx=x-oz.shape[1]//2+4+i*5; yy=y-oz.shape[0]//2+4+(5 if s==0 else 5*6)
        if free(xx,yy,2,2,G+3): W.col(xx,yy,G+3,34,MAR)
a,b,c,d=OZ[0]-62,OZ[0]+62,OZ[1]-32,OZ[1]+32
for x0,x1,y0,y1 in((a,b,c,c+2),(a,b,d-2,d),(b-2,b,c,d),(a,a+2,c,OZ[1]-5),(a,a+2,OZ[1]+5,d)): W.box(x0,x1,y0,y1,G,G+8,PORO[0]); W.box(x0,x1,y0,y1,G+8,G+9,TILE[0])
# the arch of Hadrian
A=Canvas(22,5,40); A.box(0,22,0,5,0,20,MAR); A.box(7,15,0,5,0,12,0); A.box(8,14,0,5,12,14,0); A.box(9,13,0,5,14,15,0); A.box(0,22,0,5,20,21,MAR2)
for x in(1,4,16,19): A.box(x,x+1,0,1,2,18,MAR2); A.box(x,x+1,0,1,18,19,GOLD)
A.box(1,21,1,4,21,33,0); 
for x in(1,7,13,19): A.box(x,x+2,1,4,21,32,MAR)
A.box(0,22,0,5,32,34,MAR2); [A.box(6+k,16-k,1,4,34+k,35+k,MAR) for k in range(4)]; W.put(A,527,356,G,1); occ|=box(518,536,340,372)
# ==== gymnasium in the north-east with athletes
x,y=PA; occ|=box(x-44,x+44,y-38,y+38); W.put(peristyle(80,68),x,y,G); m=box(x-28,x+28,y-22,y+22); V[m,G-1]=pick(cell(4,41),[SAND[0],SAND[1]])[m]; m=box(x-20,x+20,y-16,y-6); V[m,G-1]=RIVER[1]; [W.box(x-21,x+21,j,j+1,G,G+1,MAR) for j in(y-17,y-6)]; [W.box(i,i+1,y-17,y-5,G,G+1,MAR) for i in(x-21,x+20)]
filled(26,x-28,x+28,y-4,y+22,2,2,G,lambda a,b:person(W,a,b,G,SKIN)); filled(8,x-28,x+28,y-4,y+22,5,5,G,lambda a,b:tree(W,a,b,G,'o'))
# a second big peristyle temple court and little shrines are strewn in with the houses
# ==== the stadium
for x in range(ST[0]-104,ST[0]+78,26): person(W,x,ST[1]+6,G,SKIN); person(W,x+6,ST[1]-7,G,SKIN)
for _ in range(330):
    x,y=int(rng.integers(ST[0]-108,ST[0]+120)),int(rng.integers(ST[1]-35,ST[1]+35)); z=int(L[x,y])
    if se[x,y] and V[x,y,z]==0: person(W,x,y,z)
for s in(-1,1): 
    for x in range(ST[0]-110,ST[0]-96,6): torch(x,ST[1]+s*39,G)
W.put(temple(4,3,11,4,steps=1,naos=False),ST[0]-122,ST[1],G,1); 
# ==== the long walls to the harbour, the city wall, gates
def wallpath(m,h,outer=None,c=PORO,deep=5):
    I,J=np.nonzero(m); col=pick(cell(4,51),[c[0],c[1],ROCK[2]]); z0=int(L[m].min())
    top=np.maximum(L,G)+h
    for z in range(G,int(top[m].max())): t=m&(z<top)&(z>=L-1); V[:,:,z][t]=np.where(z%4<2,col,np.roll(col,3,0))[t]
    e=m&grow(~m,1); 
    e=(e&outer) if outer is not None else e
    for k in range(2):
        t=e&((X+Y).astype(int)%4<2) if k else e; q=np.nonzero(t); V[q[0],q[1],top[q]+k]=c[0]
def tower(cx,cy,r,h,roof=False):
    x0,x1,y0,y1=cx-r,cx+r,cy-r,cy+r; s=np.s_[max(0,x0):x1,max(0,y0):y1]; V[s][:,:,G:]=0; b=G; W.box(x0,x1,y0,y1,b,b+h,PORO[0]); W.box(x0+2,x1-2,y0+2,y1-2,b+2,b+h-2,0)
    for z in range(b,b+h,6): W.box(x0,x1,y0,y1,z,z+1,PORO[1]) if z==b else [W.box(*q,z,z+1,PORO[1]) for q in((x0,x1,y0,y0+1),(x0,x1,y1-1,y1),(x0,x0+1,y0,y1),(x1-1,x1,y0,y1))]
    for q in((cx,cx+1,y0,y0+1),(cx,cx+1,y1-1,y1),(x0,x0+1,cy,cy+1),(x1-1,x1,cy,cy+1)): W.box(*q,b+h-6,b+h-3,DARK)
    if roof: gableroof(W,x0,x1,cy-r//4*4,cy+r//4*4,b+h,TILE,PORO[0])
    else:
        for i in range(x0,x1):
            for j in range(y0,y1):
                if i in(x0,x1-1) or j in(y0,y1-1): V[i,j,b+h]=PORO[0]; V[i,j,b+h+1]=PORO[0] if (i-x0+j-y0)%4<2 else 0
    occ[max(0,x0-2):x1+2,max(0,y0-2):y1+2]=True
CX,CY,RX,RY2=360,535,322,269; se4=(np.abs((X-CX)/RX)**4+np.abs((Y-CY)/RY2)**4)**.25; rad=np.hypot((X-CX),(Y-CY)); th=(se4-1)*rad*np.minimum(1,1)
ring=(np.abs(th)<2.9)&~water; wallpath(ring,15,se4>1); occ|=np.abs(th)<7; city=se4<1
n=52
for k in range(n):
    t=2*math.pi*k/n; r=1/((abs(math.cos(t)/RX)**4+abs(math.sin(t)/RY2)**4)**.25); x,y=int(CX+r*math.cos(t)),int(CY+r*math.sin(t))
    if min(math.hypot(x-a,y-b) for a,b in(GP,GD,GS,GE,(420,803)))>22 and not water[max(0,x-7):x+7,max(0,y-7):y+7].any(): tower(x,y,6,int(L[x-6:x+6,y-6:y+6].max())-G+22)
for (gx,gy),r,big in((GP,0,1),(GD,0,1),(GS,0,1),(GE,1,1),((420,803),0,0)):
    w=6 if big else 4; s=(gx-w-10,gx+w+10,gy-7,gy+7) if r==0 else (gx-7,gx+7,gy-w-10,gy+w+10); V[s[0]:s[1],s[2]:s[3],G:]=0
    A=Canvas(2*w+20,14,40); A.box(0,2*w+20,2,12,0,20,PORO[0]); A.box(10,10+2*w,2,12,0,11,0); A.box(11,9+2*w,2,12,11,13,0); A.box(9,11+2*w,2,3,13,14,MAR); A.box(0,2*w+20,2,12,18,19,PORO[1])
    for x in range(0,2*w+20,4): A.box(x,x+2,2,3,20,22,PORO[0]); A.box(x,x+2,11,12,20,22,PORO[0])
    for x in(0,10+2*w): A.box(x,x+10,1,13,0,26,PORO[0]); A.box(x+2,x+8,3,11,2,24,0); A.box(x+4,x+5,1,2,18,21,DARK); gableroof(A,x,x+10,3,11,26,TILE,PORO[0]); A.box(x,x+10,1,2,26,27,PORO[0]); A.box(x,x+10,12,13,26,27,PORO[0])
    for x in(9,10+2*w): A.box(x,x+1,0,1,6,8,BRONZ2); A.box(x,x+1,0,2,6,7,BRONZ2); A.fix('flame',x,0,8,FIRE)
    W.put(A,gx,gy,G,r); occ[s[0]-3:s[1]+3,s[2]-3:s[3]+3]=True
for x in(150,250):
    m=box(x-2,x+2,160,272)&(se4>1.01); wallpath(m,13); occ|=box(x-5,x+5,158,272)
    for y in(166,196,226): tower(x,y,5,18)
# ==== harbour: ship sheds, quays, lighthouse, stores, goods
for i in range(9): 
    A=wing(26,8,9,WALL[1],BASE[0]); A.V[0:1,2:9,0:8]=0; x=156+i*10; W.put(A,x+4,160,G,1) if not(i==4) else None
occ|=box(140,262,140,176)
for s in(-1,1): # moles with a tower at the end
    m=(np.abs(X-200-s*17)<5)&(Y>48)&(Y<84); V[m,0:G+1]=PORO[1]; V[m,G]=PAVE[0]; W.box(200+s*17-5,200+s*17+5,48,49,G+1,G+2,PORO[0])
def light(x,y):
    W.box(x-5,x+5,y-5,y+5,G,G+4,MAR2); W.box(x-4,x+4,y-4,y+4,G+4,G+24,MAR); W.box(x-2,x+2,y-2,y+2,G+6,G+22,0); W.box(x-5,x+5,y-5,y+5,G+24,G+25,MAR2); [W.fix('round-4x4',x-2,y-2,G+25+k*2,MAR) for k in range(6)]; W.box(x-3,x+3,y-3,y+3,G+37,G+38,MAR2); W.box(x-2,x+2,y-2,y+2,G+38,G+39,MAR2); W.box(x-3,x+3,y-3,y+3,G+38,G+39,MAR2); [W.fix('flame',x+i,y+j,G+39,FIRE) for i in(-1,0) for j in(-1,0)]; [W.box(x+i,x+i+1,y+j,y+j+1,G+39,G+43,MAR) for i in(-3,2) for j in(-3,2)]; W.box(x-3,x+3,y-3,y+3,G+43,G+44,GOLD); W.fix('cone-4x4',x-2,y-2,G+44,TILE[0])
light(183,56); W.box(212,222,50,60,G,G+3,MAR2); W.box(214,220,52,58,G+3,G+14,MAR); statue(W,216,54,G+14,BRONZE,10)
def goods(x,y): 
    k=int(rng.integers(3))
    if k==0: W.fix('round-1x1',x,y,G,TILE[0]); W.fix('cone-1x1',x,y,G+2,TILE[1]); W.fix('round-1x1',x+1,y+1,G,TILE[2]); W.fix('cone-1x1',x+1,y+1,G+2,TILE[1])
    elif k==1: W.box(x,x+2,y,y+2,G,G+2,WOOD2); W.box(x,x+1,y,y+2,G+2,G+4,WOOD)
    else: W.fix('round-2x2',x,y,G,DRY[2]); W.fix('dome-2x2',x,y,G+2,FIELD[0])
filled(60,144,260,74,150,2,2,G,goods); filled(60,144,262,74,176,1,1,G,lambda x,y:person(W,x,y,G))
# ==== the temple of Poseidon on the cape
z=int(np.median(L[600:636,70:100])); m=box(590,646,62,106)&(cape<.8); 
for k in range(G,z): V[m&(L<=k),k]=ROCK[0]
W.put(temple(6,13,16,3,steps=3),618,85,z,1); [tree(W,x,y,z,'c') for x,y in((590,72),(588,96)) if V[x,y,z]==0 and V[x,y,z-1]]
CAPEZ=z; print('cape',z)
# bridges over the river
for bx,by in((500,246),(395,141)):
    if by==246: W.box(bx-5,bx+5,by-10,by+11,G-1,G+3,0); W.box(bx-5,bx+5,by-10,by+11,G,G+2,MAR2); [W.box(bx-5,bx+5,by+j,by+j+3,SL-1,G+1,PORO[0]) for j in(-10,-1,8)]; [W.box(bx+i,bx+i+1,by-10,by+11,G+2,G+3,MAR) for i in(-5,4)]
    else: W.box(bx-11,bx+12,by-4,by+4,G-1,G+3,0); W.box(bx-11,bx+12,by-4,by+4,G,G+2,MAR2); [W.box(bx+j,bx+j+3,by-4,by+4,SL-1,G+1,PORO[0]) for j in(-11,-1,9)]; [W.box(bx-11,bx+12,by+i,by+i+1,G+2,G+3,MAR) for i in(-4,3)]
# ==== Pnyx, the monument on the hill of the muses, tombs at the Dipylon
x,y=PN[0],PN[1]+22; W.box(x-5,x+5,y,y+5,G+12,G+14,ROCK[2]); W.box(x-3,x+3,y,y+5,G+14,G+17,MAR2); person(W,x,y+1,G+17,CLOTH[2])
for _ in range(330):
    t=math.pi+rng.random()*math.pi; r=8+rng.random()*34; i,j=int(x+r*math.cos(t)),int(y+r*math.sin(t)); z=int(L[i,j])
    if V[i,j,z]==0 and V[i,j,z-1]: person(W,i,j,z)
x,y=PH; z=int(L[x-5:x+5,y-3:y+3].min()); W.box(x-6,x+6,y-3,y+3,z,z+10,MAR2); W.box(x-6,x+6,y+1,y+3,z+10,z+22,MAR); [W.box(x+i,x+i+2,y,y+1,z+12,z+18,BRONZE) for i in(-4,-1,2)]; W.box(x-6,x+6,y,y+3,z+20,z+22,MAR2)
for x in list(range(110,140,5))+list(range(162,196,5)):
    for y in(815,823,831): W.box(x,x+2,y,y+1,G,G+ch([4,5,6]),ch([MAR,MAR2,MAR3])); W.box(x,x+2,y,y+1,G-1,G,MAR3)
occ|=box(104,200,808,840)
# ==== houses
nh=0
def house(w,d):
    wall=ch(WALL); base=ch(BASE); A=Canvas(w,d,26); cols=[TILE,[TILE[0],TILE[2]],[TILE[1],TILE[0]]][int(rng.integers(3))]; two=rng.random()<.38; h=8
    b=wing(w,8,14 if two else 9,wall,base,cols); A.put(b,0,d-10,0,0,False)  # the main wing at the back
    s=wing(d-9,4,h,wall,base,cols); A.put(s,0,0,0,1 if rng.random()<.0 else 3,False); left=d-10
    if rng.random()<.6 and w>=16: A.put(wing(d-9,4,7,wall,base,cols),w-6,0,0,1,False)
    m=A.V; x1=w
    for x in range(1,w-1):
        for y in(1,): 
            if not m[x,y,0:5].any(): m[x,y,0:5]=wall; m[x,y,5]=TILE[1]
    for y in range(1,d-9):
        if not m[w-2,y,0:4].any() : m[w-2,y,0:5]=wall; m[w-2,y,5]=TILE[1]
    g=w//2; m[g-1:g+1,1,0:5]=WOOD; m[g-2,1,5:7]=wall; m[g-2:g+2,1,5]=WOOD2
    y=d-13 # posts of the porch in the court
    if w>=14 and d>=20:
        for x in range(7,w-7,3): A.box(x,x+1,y,y+1,0,6,WOOD)
        for x in range(7,w-7): A.box(x,x+1,y,y+4,6,7,TILE[2]) if not m[x,y:y+4,6].any() else None
    k=rng.random(); cx,cy=w//2-1,(d-10)//2
    if k<.45 and not m[cx:cx+4,cy:cy+4].any(): tree(A,cx,cy,0,ch('ooop'))
    elif k<.65: A.box(cx,cx+2,cy,cy+2,0,2,MAR2)
    elif k<.8: A.fix('round-1x1',cx,cy,0,TILE[0]); A.fix('round-1x1',cx+1,cy+1,0,TILE[2])
    for _ in range(2):
        i,j=int(rng.integers(6,max(7,w-6))),int(rng.integers(2,max(3,d-12)))
        if not m[i,j,:4].any(): person(A,i,j,0)
    return A
y=272
while y<800:
    for d in(ch([20,21,22]),):
        x=36
        while x<684:
            done=False
            for w in rng.permutation([14,16,18,20,22]).tolist():
                if x+w<NX and city[x:x+w,y:y+d].all() and not occ[x:x+w,y:y+d].any() and (L[x:x+w,y:y+d]==G).all():
                    r=2 if rng.random()<.35 else 0
                    W.put(house(w,d),x,y,G,r,False); occ[x:x+w,y:y+d]=True; nh+=1; x+=w+(0 if rng.random()<.35 else ch([1,2,3])); done=True; break
            if not done: x+=1
    y+=d+ch([2,3,3,4])
print('houses',nh)
# smaller ones where the big ones do not fit
small=0
for y in range(270,800,2):
    for x in range(38,680,2):
        if city[x:x+12,y:y+12].all() and not occ[x:x+12,y:y+12].any() and (L[x:x+12,y:y+12]==G).all(): r=int(rng.integers(2)); W.put(wing(10,8,ch([8,9,14]),ch(WALL),ch(BASE),TILE,4),x+1+r*0,y+1,G,r,False); occ[x:x+13,y:y+13]=True; small+=1
print('small',small)
# lanes between the houses
m=city&(L==G)&(V[:,:,G]==0)&np.isin(V[:,:,G-1],DRY+GRASS); V[m,G-1]=pick(cell(4,61),[LANE[0],LANE[1],LANE[0],DRY[2]])[m]
filled(1300,40,680,272,800,1,1,G,lambda x,y:person(W,x,y,G) if city[x,y] else None,6); filled(420,40,680,272,800,2,2,G,lambda x,y:tree(W,x,y,G,ch('occ'),False) if city[x,y] else None,12); filled(200,40,680,272,800,2,2,G,goods)
# ==== the country: farms, corn, vines and olives
def farm(x,y):
    W.put(house(ch([18,20,22]),21),x,y,G,0,False); occ[x:x+24,y:y+24]=True
def spot(n,w,d,f):
    k=0
    for _ in range(n*60):
        if k>=n: break
        x,y=int(rng.integers(2,NX-w-2)),int(rng.integers(92,NY-d-2))
        if not city[x:x+w,y:y+d].any() and not occ[x:x+w,y:y+d].any() and (L[x:x+w,y:y+d]==G).all() and not np.isin(V[x:x+w,y:y+d,G-1],SAND).any(): f(x,y); occ[x:x+w,y:y+d]=True; k+=1
    return k
def corn(x,y): m=np.s_[x:x+26,y:y+20]; V[m][:,:,G-1]=FIELD[0]; V[x+1:x+25,y+1:y+19,G]=pick(cell(4,71),FIELD)[x+1:x+25,y+1:y+19]; [person(W,x+int(rng.integers(3,22)),y,G) for _ in range(2)]
def vines(x,y):
    V[x:x+24,y:y+18,G-1]=SOIL
    for j in range(1,18,3): W.box(x+1,x+23,y+j,y+j+1,G,G+2,VINE); [W.fix('round-plate-1x1',x+int(i),y+j,G+2,C('#6d3f7f')) for i in rng.permutation(22)[:5]+1]
def grove(x,y):
    for i in range(0,24,6):
        for j in range(0,18,6): tree(W,x+i+int(rng.integers(2)),y+j+int(rng.integers(2)),G,'o')
def sheep(x,y):
    V[x:x+14,y:y+12,G-1]=GRASS[0]
    for _ in range(7):
        i,j=x+int(rng.integers(12)),y+int(rng.integers(11))
        if not V[i:i+2,j,G:G+3].any(): W.box(i,i+2,j,j+1,G,G+2,IVORY); W.fix('round-plate-1x1',i,j,G+2,ch([BLACK,IVORY]))
    person(W,x+13,y+11,G)
print('farms',spot(9,26,26,farm),'corn',spot(24,28,22,corn),'vines',spot(24,26,20,vines),'groves',spot(60,28,22,grove),'sheep',spot(10,16,14,sheep),'trees',spot(420,5,5,lambda x,y:tree(W,x,y,G)))
# flowers in the meadows, torches in the streets, foam on the waves
FL=[C(c) for c in('#e8574a','#f4d63e','#f6f0e2','#b66bc4')]; n=0
for _ in range(16000):
    x,y=int(rng.integers(1,NX-1)),int(rng.integers(90,NY-1))
    if not city[x,y] and not occ[x,y] and L[x,y]==G and V[x,y,G]==0 and V[x,y,G-1] in DRY+GRASS and n12[x,y]>.45: W.fix('round-plate-1x1',x,y,G,FL[int(n30[x,y]*4)%4 if rng.random()<.8 else int(rng.integers(4))]); n+=1
print('flowers',n)
q=np.zeros((NX,NY),bool); streets=np.isin(V[:,:,G-1],PAVE)&(L==G)&city; edge=streets&grow(~streets,1); n=0
for x,y in rng.permutation(np.argwhere(edge)):
    if not q[x,y] and not V[x-1:x+2,y-1:y+2,G].any(): torch(x,y,G); q[max(0,x-12):x+13,max(0,y-12):y+13]=True; n+=1
print('torches',n)
for _ in range(500):
    x,y=int(rng.integers(2,NX-8)),int(rng.integers(2,95)); l=int(rng.integers(3,7))
    if (V[x:x+l,y,SL-1]!=0).all() and np.isin(V[x:x+l,y,SL-1],SEA).all() and not V[x:x+l,y,SL].any(): V[x:x+l,y,SL-1]=FOAM
# trees on the hills
k=0
for _ in range(6000):
    x,y=int(rng.integers(40,680)),int(rng.integers(275,795)); z=int(L[x,y])
    if k<330 and z>G and D[x,y]<-3 and flat(x,y,2,2) and not V[x:x+2,y:y+2,z:z+14].any() and V[x,y,z-1] in(SHRUB,*DRY,*ROCK) and not (np.hypot(x-PN[0],y-PN[1]-22)<46): tree(W,x,y,z,ch('occ'),False); k+=1
print('on hills',k)
F=W.finish(); V.transpose(2,1,0).tofile('v.raw'); json.dump(dict(pal=PAL,dim=[NX,NY,NZ],g=G,tp=TP,roof=ROOF,cape=CAPEZ,fix=F),open('meta.json','w'))
# a map
t=np.zeros((NX,NY,3),np.uint8); H=np.zeros((NX,NY),int); col=u8([[0,0,0]]+[[int(p['color'][i:i+2],16) for i in(1,3,5)] for p in PAL[1:]]+[[0,0,0]]*(256-len(PAL)))
T=V.copy()
for b,x,y,z,r,c in F:
    w,d,h=dims(b); w,d=(d,w) if r%2 else (w,d); T[x:x+w,y:y+d,z:z+h]=c
top=NZ-1-np.argmax(T[:,:,::-1]>0,axis=2); c=col[np.take_along_axis(T,top[:,:,None],2)[:,:,0]].astype(float); sh=np.clip(1+(top-np.roll(np.roll(top,1,0),-1,1))*.05,.6,1.3); Image.fromarray(np.clip(c*sh[:,:,None],0,255).astype(np.uint8).transpose(1,0,2)[::-1]).resize((NX*2,NY*2),0).save('top.png')
print('colours',len(PAL),'highest',np.nonzero(V.any((0,1)))[0].max(),'cells',int((V>0).sum()))
