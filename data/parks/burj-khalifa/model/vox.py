# Burj Khalifa, 1.25 cells per metre, one storey = 9 layers. Wings are built once, pointing to the front, and turned by 120 degrees.
import sys; sys.path.insert(0,'..')
import numpy as np
from vlib import *
L=Lib(); C=L.C
SILV=C('#d3dbe4'); SIL2=C('#aeb9c6'); GL=[C('#5b86a8'),C('#6f9abb'),C('#49728f'),C('#82aac6')]; LIT=[C('#ffd98a',.6),C('#fff0c4',.55),C('#ffc25e',.55)]; DARK=C('#39424e'); SLAB=C('#b9b6ae'); TERR=C('#d8c9a8'); WALL=C('#efe9dc'); WOOD=C('#8a5a36'); GREEN=C('#4f9a4a'); POOL=C('#35b8e0',.35); BED=[C('#ffffff'),C('#b8455a'),C('#3f6fa8'),C('#d8a13c')]; CARP=C('#8c6f8f'); RED=C('#ff2020',1,'blink'); STEEL=C('#c2ccd8'); GOLD=C('#e0b45c'); LED=C('#cfeaff',.5)
LEN=[74,68,61,54,47,40,33,26,20]
xs=(np.arange(-16,16)+.5)[:,None]; ys=(np.arange(-78,-7)+.5)[None,:]; A=-ys; X=np.abs(xs)
def plan(l,inner=8):
    c=(X<6)&(A<l-6+np.sqrt(np.clip(36-X**2,0,None))); m=(X<10)&(A<l-7-(np.clip(X-6,0,4)/4)**2*3); o=(X<14)&(A<l-17-(np.clip(X-10,0,4)/4)**2*3)
    return (c|m|o)&(A>inner)
def closed(p): # the side to the core stays open
    q=np.concatenate([p,p[:,-1:],p[:,-1:]],1); return erode(q)[:,:-2]
def floor(i,kind,v):
    p=plan(LEN[i]) if i<9 else np.zeros((32,71),bool); V=np.zeros((32,71,9),np.uint8); base=p
    if kind=='F': base=plan(LEN[i-1])
    inn=closed(p); edge=p&~inn; mull=np.where(X+0*A>5.9,np.floor(A+0*X)%4==0,np.floor(xs+0*A)%3==0); out=dilate(p)&~p&(A>9)&(np.broadcast_to(X,p.shape)<15.5)
    fin=out&np.where(X+0*A>10.5,np.floor(A+0*X)%4==0,(np.floor(xs+0*A)%3==0)&(np.floor(A+0*X)%2>=0))
    bi=closed(closed(base))
    for z in(0,1): V[:,:,z]=np.where(base,np.where(bi&(z==1),SLAB,SILV),0); V[:,:,z][out if z==0 else fin]=SILV
    if kind=='F':
        t=base&~p; V[:,:,1][t&bi]=TERR; r=base&~closed(base)&~p; V[:,:,2][r]=SILV; V[:,:,3][r]=GL[3]; V[:,:,4][r]=SILV
        deep=closed(closed(closed(t|p)))&t&~dilate(dilate(p)); g=deep&(X>1.5)&(hsh(np.floor(xs/2),np.floor(A/2),i)<.4); V[:,:,2][g]=GREEN; V[:,:,3][g&(hsh(xs,A,3)<.6)]=GREEN; pl=deep&(X<1.5); V[:,:,2][pl]=POOL
    if not p.any(): return V
    V[:,:,2:][fin]=SILV
    u=np.where(X+0*A>5.9,np.floor((A+0*X)/2)+np.where(xs+0*A>0,100,0),np.floor((xs+0*A)/1.5)+300)
    if kind=='M':
        for z in range(2,9): V[:,:,z][edge]=DARK if z%2 else SIL2
    else:
        h=hsh(u,v*17+i,5); g=np.where(h<.20,np.array(LIT)[(h*15).astype(int)%3],np.array(GL)[(hsh(u,v,9)*4).astype(int)])
        for z in range(2,8): V[:,:,z][edge]=np.where(mull,SILV,g)[edge]
        V[:,:,8][edge]=SILV
    l=LEN[i]
    cor=inn&(np.abs(X-2.5)<.6)&(A<l-12); par=inn&(X>3)&(np.floor(A+0*X)%9==0)
    for z in range(2,9):
        V[:,:,z][par]=WALL; door=(np.floor(A+0*X)%9==4)|(np.floor(A+0*X)%9==5); V[:,:,z][cor&~(door&(z<7))]=WALL
    V[:,:,2][inn&(X<2)&(A<l-12)]=CARP
    if kind!='M':
        k=np.floor(A+0*X)%9; r=np.floor((A+0*X)/9)+np.where(xs+0*A>0,40,0); hb=hsh(r,v,i); room=inn&~par&~cor&(X>3.2)
        bed=room&(k>=2)&(k<5)&(X>5)&(X<9); c=np.array(BED)[(hb*4).astype(int)]; V[:,:,2][bed]=WOOD; V[:,:,3][bed]=c[bed]; V[:,:,4][bed&(X>8)]=BED[0]
        tb=room&(k==7)&(X>5)&(X<7.5); V[:,:,2][tb]=WOOD; V[:,:,3][tb]=WOOD; pl=room&(k==1)&(X>8.8)&(X<9.9); V[:,:,2][pl]=WOOD; V[:,:,3][pl]=GREEN; V[:,:,4][pl]=GREEN
        s=inn&(A>l-11)&(A<l-9)&(X<4); V[:,:,2][s]=BED[2 if v%2 else 1]; V[:,:,3][s&(A>l-10)]=BED[2 if v%2 else 1]
    return V
MECH={17,18,40,41,42,73,74,75,109,110,111,136,137,138}
ev={16+round(e*5.2):e for e in range(27)}; used={}
VAR=3; wing=[[] for _ in range(3)]
for k in range(3):
    idx=0
    for f in range(156):
        first=f in ev and ev[f]%3==k
        if first: idx+=1
        if idx>9 or (idx==9 and not first): continue
        kind='F' if first else 'M' if f in MECH else 'ABC'[int(hsh(f,k,1)*3)]
        name=f'Wing {idx+1}{kind}'
        if name not in used:
            used[name]=1; V=floor(idx,kind,ord(kind)); L.part(name,V,(-16,-78,0),'main',1,True)
        wing[k].append((f,name))
# ---- core: a triangle between the wings
cx=(np.arange(-17,17)+.5)[:,None]; cy=(np.arange(-9,18)+.5)[None,:]; q=np.sqrt(3)/2
tri=(-cy+0*cx<8)&(q*cx+.5*cy<8)&(-q*cx+.5*cy<8); ti=erode(tri); r=np.hypot(cx,cy-0)
for kind in 'ABM':
    V=np.zeros((34,27,9),np.uint8)
    for z in(0,1): V[:,:,z]=np.where(tri,np.where(erode(ti)&(z==1),SLAB,SILV),0)
    h=hsh(cx+0*cy,cy+0*cx,ord(kind)); e=tri&~ti
    for z in range(2,9):
        V[:,:,z][e]=np.where((np.floor(cx+0*cy)%3==0)|(z==8),SILV,np.where(h<.2,LIT[0],GL[1]))[e] if kind!='M' else (DARK if z%2 else SIL2)
        lift=ti&(np.abs(cx)<5.6)&(np.abs(cy-1)<4.6); w=lift&((np.abs(np.abs(cx)-5)<.6)|(np.abs(np.abs(cy-1)-4)<.6)|(np.abs(cx)<.6)); V[:,:,z][w&~((np.abs(np.abs(cx)-2.5)<1)&(cy<-2)&(z<7))]=WALL
    V[:,:,2][ti&(np.abs(cx)<4.4)&(np.abs(cx)>.6)&(np.abs(cy-1)<3.4)]=GOLD
    for s in range(7): m=ti&(np.floor(cy-7+0*cx)==s)&(np.abs(cx)<2); V[:,:,2:3+s][m]=TERR
    L.part('Core '+kind,V,(-17,-9,0),'main',1,True)
core=[(f,'Core M' if f in MECH else 'Core '+'AB'[f%2]) for f in range(156)]
# ---- the spire, from 702 cells up to 1035
N=30; gx=(np.arange(-N,N)+.5)[:,None]; gy=(np.arange(-N,N)+.5)[None,:]; H0=156*9; HT=2070-H0; V=np.zeros((2*N,2*N,HT),np.uint8); an=np.arctan2(gx+0*gy,-(gy-0+0*gx)); rr=np.hypot(gx,gy)
def tube(px,py,r,z0,z1,win,inner=2.0):
    d=np.hypot(gx-px,gy-py); a=np.arctan2(gy-py+0*gx,gx-px+0*gy)
    for z in range(z0,z1):
        w=(d<r)&(d>r-inner); rib=(np.floor(a*max(3,r)/2.2)%2==0); m=z%9; full=d<r
        if m<2 or z>=z1-3: V[:,:,z][full]=SILV
        else:
            V[:,:,z][full]=0; V[:,:,z][w]=np.where(rib|(m==8),STEEL,np.where(hsh(np.floor(a*4),z//9,2)<.25,LIT[1],GL[1]) if win else SIL2)[w]
        if z==z1-3 or (m==5 and not win): V[:,:,z][d<r]=LED
tube(0,1,13.9,0,30,True)
for i,(a,h) in enumerate(((0,120),(2*np.pi/3,170),(-2*np.pi/3,220))): tube(6.2*np.sin(a),1-6.2*np.cos(a),6.2,30,h,True)
for r,z0,z1,w in((9.4,30,250,True),(7.2,250,330,False),(5.6,330,410,False),(4.2,410,490,False),(3.1,490,560,False),(2.1,560,625,False)): tube(0,1,r,z0,z1,w)
d=np.hypot(gx,gy-1); 
for z in range(625,HT): V[:,:,z][d<(1.5 if z<655 else 1.1)]=STEEL if z<HT-4 else RED
for z in range(0,HT,64): V[:,:,z:z+1][(d<1.6)&(V[:,:,z]>0)]=RED if z>380 else SILV
for i,(z0,z1) in enumerate(((0,240),(240,480),(480,HT))): L.part(f'Spire {i+1}',V[:,:,z0:z1],(-N,-N,H0+z0),top=i<2); L.assembly(f'Spire part {i+1}',[[f'Spire {i+1}',0,0,0,0]])
# ---- 28 storeys stand in one section
for k in range(3):
    for t in range(6):
        kids=[[n,0,0,f*9,0] for f,n in wing[k] if f//28==t]
        if kids: L.assembly(f'Wing {"ABC"[k]} section {t+1}',kids)
for t in range(6): L.assembly(f'Core section {t+1}',[[n,0,0,f*9,0] for f,n in core if f//28==t])
# ---- entrance hall, one for each wing
gx=(np.arange(-20,20)+.5)[:,None]; gy=(np.arange(-20,20)+.5)[None,:]; d=np.hypot(gx,gy); a=np.arctan2(gy+0*gx,gx+0*gy); V=np.zeros((40,40,34),np.uint8)
for z in range(34):
    if z<2: V[:,:,z][d<19]=TERR
    elif z<22: w=(d<15)&(d>13); V[:,:,z][w]=np.where((np.floor(a*7)%2==0),SILV,LIT[1] if z%6 else SILV)[w]
    else: V[:,:,z][(d<18.5-(z-22)*1.15)&(d>18.5-(z-22)*1.15-4.5)]=SILV if z%3 else SIL2
L.part('Entrance',V,(-20,-20,0)); L.assembly('Entrance hall',[['Entrance',0,0,0,0]],3); 
gx=(np.arange(-60,60)+.5)[:,None]; gy=(np.arange(-60,60)+.5)[None,:]; V=np.zeros((120,120,3),np.uint8); d=np.hypot(gx,gy); a=np.arctan2(gy+0*gx,gx+0*gy)
PAV=C('#d9d2c2'); PAV2=C('#c4bba8'); LAWN=C('#6cb04a'); WAT=C('#2f9fd0',.25); JET=C('#e6f8ff',.7,'shimmer') if False else C('#e6f8ff',.7); PALM=C('#3f8f3f'); TRUNK=C('#8a6a45')
V[:,:,0]=PAV; V[:,:,1]=np.where((np.floor(d/7)%2==0),PAV,PAV2); pet=np.abs(((a+np.pi/2)%(2*np.pi/3))-np.pi/3)
lawn=(d>30)&(d<57)&(np.abs(pet-.62)<.28); V[:,:,1][lawn]=LAWN; w=(d>47)&(d<58)&(pet<.3); V[:,:,1][w]=WAT; L.part('Plaza',V,(-60,-60,0)); L.assembly('Plaza ground',[['Plaza',0,0,0,0]],1)
V=np.zeros((60,60,40),np.uint8); gx=(np.arange(-30,30)+.5)[:,None]; gy=(np.arange(-30,30)+.5)[None,:]; d=np.hypot(gx,gy); V[:,:,0]=np.where(d<29.5,WAT,0); a=np.arctan2(gy+0*gx,gx+0*gy); V[:,:,1][(d<29.5)&(d>27.5)]=PAV
ix=np.floor(gx).astype(int); iy=np.floor(gy).astype(int)
for i in range(60):
    for j in range(60):
        r=np.hypot(i-29.5,j-29.5); 
        if (abs(r-20)<.7 or abs(r-11)<.6) and (i+j)%2==0: V[i,j,1:int(14+(hsh(i,j)*6) if r>15 else 26+hsh(i,j)*8)]=JET
V[28:32,28:32,1:40]=JET; L.part('Fountain',V,(-30,-30,0)); L.assembly('Fountain pool',[['Fountain',0,0,0,0]],2)
V=np.zeros((13,13,30),np.uint8); gx=(np.arange(13)-6)[:,None]; gy=(np.arange(13)-6)[None,:]; V[6:8,6:8,0:24]=TRUNK
for z in range(22,28): r=np.hypot(gx,gy); V[:,:,z][((np.abs(gx)<1.5)|(np.abs(gy)<1.5)|(np.abs(np.abs(gx)-np.abs(gy))<1))&(r<(6.5 if z<26 else 3))&(r>=(z<24)*2)]=PALM
L.part('Palm',V,(-6,-6,0)); L.assembly('Palm tree',[['Palm',0,0,0,0]],24)
L.save()
m={}
for a in L.asm:
    for k in a['kids']: m[k[0]]=m.get(k[0],0)+a['n']
print('parts',len(L.parts),'unique cells',sum(p['cells'] for p in L.parts.values()),'all cells',sum(L.parts[k]['cells']*n for k,n in m.items()),'sections',len(L.asm))
