# Burj Khalifa, 1.25 cells per metre, one storey = 4.5 cells = 11.25 layers: three storeys of 11 layers and one of 12 take turns ("high").
# Wings are built once, pointing to the front, and turned by 120 degrees. Writes meta.json and *.raw to the current folder.
import sys,os; sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'..'))
import numpy as np
from vlib import *
L=Lib(); C=L.C
SILV=C(15); SIL2=C(20); GL=[C(379),C(73),C(379),C(321)]; LIT=[C(18,.6,light='#ffd98a'),C(18,.55,light='#fff0c4'),C(191,.55,light='#ffc25e')]; DARK=C(0); EAVE=C(20,stud=True); SLAB=C(503); TERR=C(19); WALL=C(15); WOOD=C(422); GREEN=C(10); POOL=C(322,.35,light='#35b8e0'); BED=[C(15),C(4),C(1),C(180)]; CARP=C(218); RED=C(4,1,'blink',light='#ff2020'); STEEL=C(151); GOLD=C(18); LED=C(313,.5,light='#cfeaff')
LEN=[74,68,61,54,47,40,33,26,20]
Lv=lambda f:(45*f+2)//4          # the level of storey f, in layers
SL=3; high=lambda f:Lv(f+1)-Lv(f)==12; nm=lambda n,f:n+(' high' if high(f) else '')   # SL: layers of the floor slab
xs=(np.arange(-16,16)+.5)[:,None]; ys=(np.arange(-78,-7)+.5)[None,:]; A=-ys; X=np.abs(xs)
def plan(l,inner=8):
    c=(X<6)&(A<l-6+np.sqrt(np.clip(36-X**2,0,None))); m=(X<10)&(A<l-7-(np.clip(X-6,0,4)/4)**2*3); o=(X<14)&(A<l-17-(np.clip(X-10,0,4)/4)**2*3)
    return (c|m|o)&(A>inner)
def closed(p): # the side to the core stays open
    q=np.concatenate([p,p[:,-1:],p[:,-1:]],1); return erode(q)[:,:-2]
def floor(i,kind,v,H):   # H: 11 or 12 layers. Slab 0..2, windows from 3, the last layer is the band under the next slab
    p=plan(LEN[i]) if i<9 else np.zeros((32,71),bool); V=np.zeros((32,71,H),np.uint8); base=p
    if kind=='F': base=plan(LEN[i-1])
    inn=closed(p); edge=p&~inn; mull=np.where(X+0*A>5.9,np.floor(A+0*X)%4==0,np.floor(xs+0*A)%3==0); out=dilate(p)&~p&(A>9)&(np.broadcast_to(X,p.shape)<15.5)
    fin=out&np.where(X+0*A>10.5,np.floor(A+0*X)%4==0,(np.floor(xs+0*A)%3==0)&(np.floor(A+0*X)%2>=0))
    bi=closed(closed(base))
    for z in range(SL): V[:,:,z]=np.where(base,np.where(bi&(z==SL-1),SLAB,SILV),0); V[:,:,z][fin]=SILV
    if kind=='F':
        t=base&~p; V[:,:,SL-1][t&bi]=TERR; r=base&~closed(base)&~p; V[:,:,3][r]=SILV; V[:,:,4][r]=GL[3]; V[:,:,5][r]=SILV
        deep=closed(closed(closed(t|p)))&t&~dilate(dilate(p)); g=deep&(X>1.5)&(hsh(np.floor(xs/2),np.floor(A/2),i)<.4); V[:,:,3][g]=GREEN; V[:,:,4][g&(hsh(xs,A,3)<.6)]=GREEN; pl=deep&(X<1.5); V[:,:,3][pl]=POOL
    if not p.any(): return V
    V[:,:,SL:][fin]=SILV
    u=np.where(X+0*A>5.9,np.floor((A+0*X)/2)+np.where(xs+0*A>0,100,0),np.floor((xs+0*A)/1.5)+300)
    if kind=='M':
        for z in range(SL,H): V[:,:,z][edge]=DARK if z%2 else SIL2
    else:
        h=hsh(u,v*17+i,5); g=np.where(h<.20,np.array(LIT)[(h*15).astype(int)%3],np.array(GL)[(hsh(u,v,9)*4).astype(int)])
        for z in range(SL,H-1): V[:,:,z][edge]=np.where(mull,SILV,g)[edge]
        V[:,:,H-1][edge]=SILV
    l=LEN[i]
    cor=inn&(np.abs(X-2.5)<.6)&(A<l-12); par=inn&(X>3)&(np.floor(A+0*X)%9==0)
    for z in range(SL,H):
        V[:,:,z][par]=WALL; door=(np.floor(A+0*X)%9==4)|(np.floor(A+0*X)%9==5); V[:,:,z][cor&~(door&(z<9))]=WALL
    V[:,:,3][inn&(X<2)&(A<l-12)]=CARP
    if kind!='M':
        k=np.floor(A+0*X)%9; r=np.floor((A+0*X)/9)+np.where(xs+0*A>0,40,0); hb=hsh(r,v,i); room=inn&~par&~cor&(X>3.2)
        bed=room&(k>=2)&(k<5)&(X>5)&(X<9); c=np.array(BED)[(hb*4).astype(int)]; V[:,:,3][bed]=WOOD; V[:,:,4][bed]=c[bed]; V[:,:,5][bed&(X>8)]=BED[0]
        tb=room&(k==7)&(X>5)&(X<7.5); V[:,:,3][tb]=WOOD; V[:,:,4][tb]=WOOD; pl=room&(k==1)&(X>8.8)&(X<9.9); V[:,:,3][pl]=WOOD; V[:,:,4][pl]=GREEN; V[:,:,5][pl]=GREEN
        s=inn&(A>l-11)&(A<l-9)&(X<4); V[:,:,3][s]=BED[2 if v%2 else 1]; V[:,:,4][s&(A>l-10)]=BED[2 if v%2 else 1]
    return V
MECH={17,18,40,41,42,73,74,75,109,110,111,136,137,138}
ev={16+round(e*5.2):e for e in range(27)}; used={}
wing=[[] for _ in range(3)]
for k in range(3):
    idx=0
    for f in range(156):
        first=f in ev and ev[f]%3==k
        if first: idx+=1
        if idx>9 or (idx==9 and not first): continue
        kind='F' if first else 'M' if f in MECH else 'ABC'[int(hsh(f,k,1)*3)]
        name=nm(f'Wing {idx+1}{kind}',f)
        if name not in used:
            used[name]=1; V=floor(idx,kind,ord(kind),Lv(f+1)-Lv(f)); L.part(name,V,(-16,-78,0),'main',SL-1,True)
        wing[k].append((f,name))
# ---- core: a triangle between the wings
cx=(np.arange(-17,17)+.5)[:,None]; cy=(np.arange(-9,18)+.5)[None,:]; q=np.sqrt(3)/2
tri=(-cy+0*cx<8)&(q*cx+.5*cy<8)&(-q*cx+.5*cy<8); ti=erode(tri); r=np.hypot(cx,cy-0)
core=[(f,nm('Core M' if f in MECH else 'Core '+'AB'[f%2],f)) for f in range(156)]
for f,name in core:
    if name in L.parts: continue
    kind=name[5]; H=Lv(f+1)-Lv(f); V=np.zeros((34,27,H),np.uint8)
    for z in range(SL): V[:,:,z]=np.where(tri,np.where(erode(ti)&(z==SL-1),SLAB,SILV),0)
    h=hsh(cx+0*cy,cy+0*cx,ord(kind)); e=tri&~ti
    for z in range(SL,H):
        V[:,:,z][e]=np.where((np.floor(cx+0*cy)%3==0)|(z==H-1),SILV,np.where(h<.2,LIT[0],GL[1]))[e] if kind!='M' else (DARK if z%2 else SIL2)
        lift=ti&(np.abs(cx)<5.6)&(np.abs(cy-1)<4.6); w=lift&((np.abs(np.abs(cx)-5)<.6)|(np.abs(np.abs(cy-1)-4)<.6)|(np.abs(cx)<.6)); V[:,:,z][w&~((np.abs(np.abs(cx)-2.5)<1)&(cy<-2)&(z<9))]=WALL
    V[:,:,3][ti&(np.abs(cx)<4.4)&(np.abs(cx)>.6)&(np.abs(cy-1)<3.4)]=GOLD
    for s in range(7): m=ti&(np.floor(cy-7+0*cx)==s)&(np.abs(cx)<2); V[:,:,3:H if s==6 else int(U(3+s))][m]=TERR
    L.part(name,V,(-17,-9,0),'main',SL-1,True)
# ---- the spire, from 702 cells up to 1035. Levels are given in the old half cells and converted with U
N=30; gx=(np.arange(-N,N)+.5)[:,None]; gy=(np.arange(-N,N)+.5)[None,:]; H0=Lv(156); HT=int(U(666)); V=np.zeros((2*N,2*N,HT),np.uint8); an=np.arctan2(gx+0*gy,-(gy-0+0*gx)); rr=np.hypot(gx,gy)
stor=np.searchsorted([Lv(f) for f in range(1,90)],np.arange(HT),'right')   # the storey of every layer
def tube(px,py,r,z0,z1,win,inner=2.0):
    d=np.hypot(gx-px,gy-py); a=np.arctan2(gy-py+0*gx,gx-px+0*gy); z0,z1=int(U(z0)),int(U(z1))
    for z in range(z0,z1):
        f=int(stor[z]); m=z-Lv(f); last=z+1==Lv(f+1)
        w=(d<r)&(d>r-inner); rib=(np.floor(a*max(3,r)/2.2)%2==0); full=d<r
        if m<SL or z>=z1-4: V[:,:,z][full]=SILV
        else:
            V[:,:,z][full]=0; V[:,:,z][w]=np.where(rib|last,STEEL,np.where(hsh(np.floor(a*4),f,2)<.25,LIT[1],GL[1]) if win else SIL2)[w]
        if z==z1-4: V[:,:,z][full]=LED
        elif m==6 and not win: V[:,:,z][w]=LED    # only the wall: a disc inside would hang on nothing
tube(0,1,13.9,0,30,True)
for i,(a,h) in enumerate(((0,120),(2*np.pi/3,170),(-2*np.pi/3,220))): tube(6.2*np.sin(a),1-6.2*np.cos(a),6.2,30,h,True)
for r,z0,z1,w in((9.4,30,250,True),(7.2,250,330,False),(5.6,330,410,False),(4.2,410,490,False),(3.1,490,560,False),(2.1,560,625,False)): tube(0,1,r,z0,z1,w)
d=np.hypot(gx,gy-1); 
for z in range(int(U(625)),HT): V[:,:,z][d<(1.5 if z<U(655) else 1.1)]=STEEL if z<HT-5 else RED
for z in range(0,HT,80): V[:,:,z:z+1][(d<1.6)&(V[:,:,z]>0)]=RED if z>475 else SILV
SEC=22; TOP=7*SEC   # 22 storeys stand in one section (at most 256 layers); the last two storeys of the core stand under the first part of the spire
CUT=[0,Lv(20),Lv(42),Lv(64),HT]   # under a slab, which holds together by itself
for i,(z0,z1) in enumerate(zip(CUT,CUT[1:])): L.part(f'Spire {i+1}',V[:,:,z0:z1],(-N,-N,H0+z0),'main',0,top=z1<HT); L.assembly(f'Spire part {i+1}',[[n,0,0,Lv(f),0] for f,n in core if f>=TOP and i==0]+[[f'Spire {i+1}',0,0,0,0]])
for k in range(3):
    for t in range(7):
        kids=[[n,0,0,Lv(f),0] for f,n in wing[k] if f//SEC==t]
        if kids: L.assembly(f'Wing {"ABC"[k]} section {t+1}',kids)
    assert wing[k][-1][0]<TOP
for t in range(7): L.assembly(f'Core section {t+1}',[[n,0,0,Lv(f),0] for f,n in core if f//SEC==t])
# "Look inside" opens the tower above storey 28: these stand on the first sections there (0: not counted for the tower)
for k in range(3): L.assembly(f'Wing {"ABC"[k]} cut',[[n,0,0,Lv(f),0] for f,n in wing[k] if SEC<=f<28],0)
L.assembly('Core cut',[[n,0,0,Lv(f),0] for f,n in core if SEC<=f<28],0)
# ---- entrance hall, one for each wing
gx=(np.arange(-20,20)+.5)[:,None]; gy=(np.arange(-20,20)+.5)[None,:]; d=np.hypot(gx,gy); a=np.arctan2(gy+0*gx,gx+0*gy); V=np.zeros((40,40,43),np.uint8)
for z in range(43):
    if z<3: V[:,:,z][d<19]=TERR
    elif z<28: w=(d<15)&(d>13); V[:,:,z][w]=np.where((np.floor(a*7)%2==0),SILV,LIT[1] if z not in(8,15,23) else SILV)[w]
    else: q=18.5-(z-28 if z>29 else 0)*.92; V[:,:,z][(d<q)&(d>q-4.5)]=EAVE if z==28 else SILV if z%4 else SIL2
L.part('Entrance',V,(-20,-20,0)); L.assembly('Entrance hall',[['Entrance',0,0,0,0]],3); 
gx=(np.arange(-60,60)+.5)[:,None]; gy=(np.arange(-60,60)+.5)[None,:]; V=np.zeros((120,120,3),np.uint8); d=np.hypot(gx,gy); a=np.arctan2(gy+0*gx,gx+0*gy)
PAV=C(151); PAV2=C(503); LAWN=C(10); WAT=C(321,.25,light='#2f9fd0'); JET=C(15,.7,light='#e6f8ff'); PALM=C(2); TRUNK=C(86)
V[:,:,0]=PAV; V[:,:,1]=np.where((np.floor(d/7)%2==0),PAV,PAV2); pet=np.abs(((a+np.pi/2)%(2*np.pi/3))-np.pi/3)
lawn=(d>30)&(d<57)&(np.abs(pet-.62)<.28); V[:,:,1][lawn]=LAWN; w=(d>47)&(d<58)&(pet<.3); V[:,:,1][w]=WAT; L.part('Plaza',V,(-60,-60,0)); L.assembly('Plaza ground',[['Plaza',0,0,0,0]],1)
V=np.zeros((60,60,50),np.uint8); gx=(np.arange(-30,30)+.5)[:,None]; gy=(np.arange(-30,30)+.5)[None,:]; d=np.hypot(gx,gy); V[:,:,0]=np.where(d<29.5,WAT,0); a=np.arctan2(gy+0*gx,gx+0*gy); V[:,:,1][(d<29.5)&(d>27.5)]=PAV
for i in range(60):
    for j in range(60):
        r=np.hypot(i-29.5,j-29.5); 
        if (abs(r-20)<.7 or abs(r-11)<.6) and (i+j)%2==0: V[i,j,1:int(U(int(14+(hsh(i,j)*6) if r>15 else 26+hsh(i,j)*8)))]=JET
V[28:32,28:32,1:50]=JET; L.part('Fountain',V,(-30,-30,0)); L.assembly('Fountain pool',[['Fountain',0,0,0,0]],2)
V=np.zeros((13,13,35),np.uint8); gx=(np.arange(13)-6)[:,None]; gy=(np.arange(13)-6)[None,:]; V[6:8,6:8,0:30]=TRUNK
for z in range(28,35): r=np.hypot(gx,gy); V[:,:,z][((np.abs(gx)<1.5)|(np.abs(gy)<1.5))&(r<(6.5 if z<33 else 3))&(r>=(z<30)*2)]=PALM
L.part('Palm',V,(-6,-6,0)); L.assembly('Palm tree',[['Palm',0,0,0,0]],24)
L.save()
m={}
for a in L.asm:
    for k in a['kids']: m[k[0]]=m.get(k[0],0)+a['n']
print('parts',len(L.parts),'unique cells',sum(p['cells'] for p in L.parts.values()),'all cells',sum(L.parts[k]['cells']*n for k,n in m.items()),'sections',len(L.asm))
