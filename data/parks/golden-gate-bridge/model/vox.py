# Golden Gate Bridge, 1.5 cells per metre. y runs along the bridge from the middle of the main span to the north; the south half is the same, turned.
# Heights: numbers inside U() are levels in the old layers of half a cell; everything else is in layers of 0.4 of a cell (z) or in cells (zc). Writes meta.json and *.raw to the current folder.
import sys,os; sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'..'))
import numpy as np
from vlib import *
from sea import surface,N
L=Lib(); C=L.C; U=lambda h:int(np.floor(h*1.25+.5))
OR=C(508); OR2=C(216); DK=C((508,216)); OR3=C(123); ORS=C(508,stud=True); ASPH=C(8); LINE=C(15); YEL=C(14); WALK=C(503); CONC=C((151,503)); CON2=C(503); LAMP=C(18,.9,light='#ffc864'); RED=C(4,1,'pulse',light='#ff2020'); TIRE=C(0); HEAD=C(18,.9,light='#fff4c8'); TAIL=C(4,.8,light='#ff2a20'); WIN=C(272); CARS=[C(c) for c in(15,1,191,2,0,20,26,462)]
T=110; TW=960; D0=U(170)  # the road lies on layer 250 = 100 cells
def deck(seed,cut=None):
    V=np.zeros((52,T,U(230)-D0),np.uint8); x=(np.arange(-26,26)+.5)[:,None,None]; y=(np.arange(T)+.5)[None,:,None]; z=(np.arange(V.shape[2])+D0)[None,None,:]; oz=(z+.5)*.8-.5; ax=np.abs(x); m=y%22
    R=lambda a,b:(z>=U(a))&(z<U(b)); at=lambda a:z==U(a)      # from level a to level b; the one layer at level a
    def p(q,c): V[np.broadcast_to(q,V.shape)]=c
    p((ax<24)&R(196,198),DK); p((ax<24)&R(198,199),CON2)
    p((ax>20.9)&(ax<24)&(R(194,196)|R(198,199)),OR); p((ax>20.9)&(ax<24)&R(176,180),OR)       # chords of the two trusses
    f=np.abs(m-11)/11.; dz=180+f*15; p((ax>21.4)&(ax<23.6)&R(180,194)&(np.abs(oz-dz)<2.6),OR); p((ax>20.9)&(ax<24)&R(180,194)&((m<1.6)|(m>20.4)|(np.abs(m-11)<1.1)),OR)
    e=(m<1.6)|(np.abs(m-11)<1.1); p((ax<21)&R(176,179)&e,DK); p((ax<21)&R(192,196)&e,DK); g=np.abs((x%14)-7)/7.; p((ax<21)&R(179,192)&e&(np.abs(oz-(179+g*13))<2.2),DK)
    p((ax<21)&R(176,179)&(np.abs(ax-(np.abs(m-11)*1.9))<2.1),DK)                       # wind bracing below; four layers, or its bars come loose
    for i in(-14,-7,0,7,14): p((np.abs(x-i)<1)&R(193,196),DK)
    p((ax<15.5)&at(199),ASPH); p((ax>=15.5)&(ax<24)&at(199),WALK); p((ax>=15.5)&(ax<20.6)&at(200),WALK); p((ax<.6)&at(199),YEL)
    for l in(5,10): p((np.abs(ax-l)<.6)&at(199)&((y%11)<5),LINE)
    p((ax>14.9)&(ax<16)&R(200,202),OR3); p((ax<1)&R(200,202)&((y%4)<3),CONC)
    p((ax>20.5)&(ax<21.4)&R(199,204)&(((y%3)<1)|at(203)),OR)                            # railing
    p((np.abs(ax-22.5)<.6)&((np.abs(m-10.5)<.6)|(np.abs(m-12.5)<.6))&at(199),ORS); p((ax>21.4)&(ax<24)&at(199)&(V==WALK),OR)
    for q in range(5): # lamps; none where the tower stands
        if cut and cut[0]<q*22+.5<cut[1]: continue
        s=(np.abs(y-(q*22+.5))<.6); p((np.abs(ax-16.5)<.6)&s&R(201,217),OR); p((ax>13)&(ax<17)&s&at(217),OR); p((ax>13)&(ax<15)&s&(z==U(217)-1),LAMP)
    for l,c in enumerate((2.6,7.5,12.5)):
        for sd in(1,-1):
            for n in range(5):
                h=hsh(l*7+n,seed*3+(sd>0),4); yy=n*22+4+h*10
                if h<.22: continue
                big=hsh(n,l,seed)<.16; ln=13 if big else 7; w=1.6; cx=sd*c; col=CARS[int(hsh(n,l+sd*5,seed+9)*8)]; b=(np.abs(x-cx)<w)&(y>yy)&(y<yy+ln); fr=(y<yy+1) if sd<0 else (y>yy+ln-1); bk=(y>yy+ln-1) if sd<0 else (y<yy+1)
                b=b&(y<T-1); p(b&at(200),TIRE); p(b&R(201,206 if big else 203),col); p(b&R(203,205)&(y>yy+2)&(y<yy+ln-2),WIN if not big else col)
                if not big: p(b&at(205)&(y>yy+2)&(y<yy+ln-2),col)
                p(b&fr&at(201),HEAD); p(b&bk&at(201),TAIL)
    if cut: p((ax>15)&(y>cut[0])&(y<cut[1]),0)
    return V
for n,s,c in(('Deck A',1,None),('Deck B',2,None),('Deck tower',3,(TW-880-14.2,TW-880+14.2))): L.part(n,deck(s,c),(-26,0,D0),'main',U(198)-D0)
# ---- the two main cables and the ropes, all in cells
def cz(y): return np.where(y<=TW,109+(338-109)*(y/TW)**2,338+(104-338)*((y-TW)/515)-26*np.sin(np.pi*np.clip((y-TW)/515,0,1)))
ncab=0
def cables(y0,y1,lo,hi,free):   # free: cells left out on both sides of the middle of the tower, whose wall is 10 cells from it at the top
    global ncab
    V=np.zeros((52,y1-y0,hi-lo),np.uint8); x=(np.arange(-26,26)+.5)[:,None,None]; y=(np.arange(y0,y1)+.5)[None,:,None]; zc=(np.arange(lo,hi)+.5)[None,None,:]*.4; ax=np.abs(x); c=cz(y); sl=np.abs(cz(y+.5)-cz(y-.5)); on=(y<1474)
    m=y%22; rope=(np.abs(ax-22.5)<.6)&((np.abs(m-10.5)<.6)|(np.abs(m-12.5)<.6))&(zc>100)&(zc<c)&on&~(np.abs(y-TW)<14); V[np.broadcast_to(rope,V.shape)]=OR3
    q=(np.abs(ax-22.5)<1.6)&(np.abs(zc-c)<1.55+sl*.5)&(zc>100)&on; V[np.broadcast_to(q,V.shape)]=OR
    b2=(np.abs(ax-22.5)<2.6)&(np.abs(zc-c)<2.1+sl*.5)&(np.abs(m-11.5)<1.1)&(zc>100)&on&~(np.abs(y-TW)<13)&~q; V[np.broadcast_to(b2,V.shape)]=OR
    V[:,np.abs(np.arange(y0,y1)+.5-TW)<free,:]=0; return V
# A build is at most 256 layers high and 128 cells long. Up to TB the cables stand on their piece of the road (its lowest layer is U(176)); above it boxes of their own, cut between two ropes.
TB=U(176)+256; TB2=TB+256; TOP=U(690); PY=220   # PY: here the pylons beside the road are cut; the upper part of the northern one stands in the last span
for j in range(14):
    V=cables(j*T,j*T+T,250,TB,14.2); ncab+=(V>0).sum()
    kids=[['Deck tower' if j==8 else 'Deck '+'AB'[int(hsh(j,3)*2)],0,j*T,0,0]]
    if V.any(): L.part(f'Cable {j+1}',V,(-26,0,250),top=True); kids.append([f'Cable {j+1}',0,j*T,0,0])
    if j==13: kids.append(['Pylon top',0,1475,0,0])
    L.assembly(f'Span {j+1}',kids,2)
for i,(a,b,lo,hi) in enumerate(((566,682,TB,TB2),(682,810,TB,TB2),(810,938,TB,TB2),(978,1106,TB,TB2),(1106,1234,TB,TB2),(850,960,TB2,TOP),(960,1060,TB2,TOP))):
    V=cables(a,b,lo,hi,10); ncab+=(V>0).sum(); L.part(f'High cable {i+1}',V,(-26,a,lo),top=hi==TB2); L.assembly(f'High span {i+1}',[[f'High cable {i+1}',0,0,0,0]],2)
allc=(cables(0,1540,250,TB,14.2)>0).sum()+(cables(0,1540,TB,TOP,10)>0).sum(); assert ncab==allc,('cells of the cables outside the boxes',ncab,allc)
# ---- tower: steel cells inside, grooves and steps outside
HT=U(700); V=np.zeros((88,56,HT),np.uint8); x=(np.arange(-44,44)+.5)[:,None]; y=(np.arange(-28,28)+.5)[None,:]; ax=np.abs(x); ay=np.abs(y)
ST=[(0,190,15.4,30.6,14),(190,330,15.4,30,13),(330,450,16,29.2,12),(450,570,16.6,28.4,11),(570,672,17.2,27.6,10)]
for z in range(HT):
    P=V[:,:,z]
    if z<U(28): P[(ax/42)**4+(ay/26)**4<1]=CONC if z%8 else CON2; continue
    for a,b,x0,x1,d in ST:
        if not U(a)<=z<U(b): continue
        s=(ax>x0)&(ax<x1)&(ay<d); corner=((ax<x0+2)|(ax>x1-2))&(ay>d-2); s=s&~corner; i1=erode(s); i2=erode(i1); wall=s&~i2; P[wall]=OR
        gr=(s&~i1)&(((np.floor(y+0*x)%5==0)&(ay<d-2))|((np.floor(x+0*y)%5==0)&(ay>d-1.5)))&(z<U(b-8))&(z>=U(a+4)); P[gr]=0; P[i1&dilate(gr)&wall]=OR2
        cell=i2&((np.floor(y+0*x)%5==0)|(np.floor(ax+0*y)%5==0)); P[cell]=OR2
        if z%30<3: P[i1]=OR2
        if z>=U(b-3): P[s|corner&(ax>x0)&(ax<x1)&(ay<d)]=OR3
for z0,z1 in((300,326),(424,446),(544,564),(648,672)): # portal struts with their stepped pattern
    b=U(z0-16); z0,z1=U(z0),U(z1)
    for z in range(z0,z1):
        k=(z-z0)/(z1-z0); m=(ax<17.6)&(ay<8); h=m&~((ay<6)&(ax<16)&(k>.12)&(k<.88)); P=V[:,:,z]; P[h]=OR; P[m&(ay>7)&(np.floor(x+0*y)%4==0)&(k>.15)&(k<.85)]=0; P[m&(ay>6)&(ay<7)]=OR2
        if k>.88 or k<.12: P[m]=OR3
    for z in range(b,z0): P=V[:,:,z]; P[(ax>17.6-(z-b)*.44)&(ax<17.6)&(ay<6)]=OR
for z0,z1 in((U(30),U(104)),(U(104),U(172))): # crosses below the road
    for z in range(z0,z1): k=(z-z0)/(z1-z0); P=V[:,:,z]; P[(ax<16)&(ay<5)&((np.abs(x-(-16+32*k))<2.6)|(np.abs(x-(16-32*k))<2.6))]=OR
for z in(*range(U(100),U(108)),*range(U(168),U(174))): V[:,:,z][(ax<16.5)&(ay<6)]=OR2
for z in range(U(672),U(684)): V[:,:,z][(ax>18.4)&(ax<26.4)&(ay<8-(z-U(672))*.24)]=OR if z<U(682) else OR3
for z in range(U(684),U(692)): V[:,:,z][(np.abs(ax-22.5)<1.1)&(ay<1)]=OR if z<U(688) else RED
# cut on top of a floor: a floor that begins a build would lie on nothing
for i,(a,b) in enumerate(((0,243),(243,483),(483,723),(723,HT))): L.part(f'Tower {i+1}',V[:,:,a:b],(-44,TW-28,a),top=i<3); L.assembly(f'Tower part {i+1}',[[f'Tower {i+1}',0,0,0,0]],2)
# ---- concrete pylons beside the road
def pylon(d=22):
    V=np.zeros((80,d,U(256)),np.uint8); x=(np.arange(-40,40)+.5)[:,None]; y=(np.arange(d)+.5)[None,:]; ax=np.abs(x); ay=np.abs(y-d/2)
    for z in range(U(256)):
        k=sum(z>=U(q) for q in(168,220,244)); s=(ax>24.5)&(ax<37-k*2)&(ay<d/2-k); w=s&~erode(erode(erode(s))); P=V[:,:,z]; P[w]=CONC if z%15 else CON2; P[s&~erode(s)&(np.floor(ax+0*y)%4==0)&(z%75>=11)&(z%75<65)]=0
        if z<U(168): q=(ax<=24.5)&(ay<d/2-3); q=q&((ax+0*y>20)|(z>=U(151))|((ax+0*y)>20-max(0,z-U(120))*.48)|(z<5)); P[q&~erode(erode(erode(q)))|q&(z>=U(159))]=CONC
        if z%50<3 or z>=U(253): P[s]=CON2
    return V
V=pylon(); L.part('Pylon',V[:,:,:PY],(-40,0,0),top=True); L.part('Pylon top',V[:,:,PY:],(-40,0,PY)); L.assembly('Pylon north',[['Pylon',0,1475,0,0]],2)
L.assembly('Pylon at the fort',[['Pylon top',0,1651,0,0]],1)   # its lower part stands in the build of the second arch
# ---- the arch above the old fort, only in the south
V=np.zeros((52,77,U(172)),np.uint8); x=(np.arange(-26,26)+.5)[:,None,None]; y=(np.arange(77)+.5)[None,:,None]; z=(np.arange(U(172))+.5)[None,None,:]*.4; ax=np.abs(x); t=y/77; h=6+70*(1-(1-t)**2); rib=(np.abs(ax-20)<2.1)
def p(q,c): V[np.broadcast_to(q,V.shape)]=c
sl=1.8*(1-t); p(rib&(np.abs(z-h)<2.0+sl*.5),OR); p(rib&(np.abs(z-(h-7*(1.2-t)))<1.5+sl*.5)&(z>0),OR); m=y%11
p(rib&(ax>19)&(ax<21)&(m<2)&(z>h-7*(1.2-t))&(z<h),OR); p(rib&(np.abs(ax-20)<1.1)&(m<2)&(z>h)&(z<86),OR); p(rib&(z>=84)&(z<86),OR)
p((ax<20)&(m<2)&(np.abs(z-h)<1.6),DK); p((ax<20)&(m<2)&(z>=84)&(z<86),DK); p((ax<22.5)&(ax>17.5)&(y<5)&(z<h),CONC)
L.part('Arch',V,(-26,1497,0)); L.assembly('Fort arch 1',[['Arch',0,0,0,0]],1); L.assembly('Fort arch 2',[['Arch',0,77,0,2],['Pylon',0,1651,0,0]],1); L.assembly('Fort span',[['Deck B',0,1540,0,0]],1)

W=surface(); wet={c:C(int(c)) for c in np.unique(W)}; low=C(1)   # the strait, see sea.py: strokes on a hidden layer of plates; the first quarter has the names of the one tile that the sea used to be
for q,k in enumerate(('',' B',' C',' D')):
    V=np.full((N,N,2),low,np.uint8); Q=W[q%2*N:q%2*N+N,q//2*N:q//2*N+N]
    for c,i in wet.items(): V[:,:,1][Q==c]=i
    L.part('Sea'+k,V,(0,0,0)); L.assembly('Sea tile'+k,[['Sea'+k,0,0,0,0]],1)
ROCK=[C((28,86)),C((28,84)),C(86)]; GRASS=[C(10),C(10),C(10),C(330)]; x=np.arange(40)[:,None]*3+1; y=np.arange(30)[None,:]*3+1
h=np.clip(150*np.clip(y/60.,0,1)**.8*(.72+.28*np.cos((x-60)/38.))+8*np.sin(x/6.+y/9.)+6*np.sin(y/5.-x/11.),0,150)/3*1.25
V=np.zeros((40,30,65),np.uint8); i,j=np.arange(40)[:,None],np.arange(30)[None,:]
for z in range(65):   # the patches of one tone move by a cell or two from band to band, so that they hold each other
    m=(h>z)&~erode(erode(erode(erode(h>z+8)))); q=z//5; nr=hsh((i+q*2)//3,(j+q)//3); V[:,:,z][m]=np.where(h-z<2.5,np.array(GRASS)[(hsh((i+j*2+z*2)//4,j,z)*4).astype(int)],np.array(ROCK)[((nr*2+z//5)%3).astype(int)])[m]
L.part('Cliff',V,(-20,0,0)); L.assembly('Headland',[['Cliff',0,0,0,0]],2)
HULL=C(272); DECK=C(216); BOX=[C(366),C(1),C(2),C(151),C(191)]; V=np.zeros((22,120,44),np.uint8); x=np.abs(np.arange(22)+.5-11)[:,None]; y=np.arange(120)[None,:]+.5   # drawn in quarter cells, every second one is taken
bow=np.where(y<20,11*np.sqrt(np.clip(y/20,0,1)),11); hull=(x<bow)
for z in range(12): V[:,:,z][hull]=DECK if z<3 else HULL
V[:,:,12][hull]=DECK; nr=lambda i,k,j:int(hsh(i,k,j)*5)
for i in range(6):
    for k in range(4):
        for j in range(3+(i%2)): V[1+k*5:5+k*5+1,24+i*12:35+i*12,13+j*5:18+j*5]=BOX[nr(i,k,j)]
V[3:19,100:112,13:40]=LINE; V[3:19,99:100,32:36]=WIN; V[8:14,113:118,13:36]=HULL; V[1:21,102:106,40:42]=LINE
V=V[::2,::2,2*np.minimum(np.floor((np.arange(28)+.5)*.8).astype(int),21)]; L.part('Ship',V,(-5,-30,0)); L.assembly('Container ship',[['Ship',0,0,0,0]],1); L.save(); m={}
for a in L.asm:
    for k in a['kids']: m[k[0]]=m.get(k[0],0)+a['n']
print('parts',len(L.parts),'unique cells',sum(p['cells'] for p in L.parts.values()),'all cells',sum(L.parts[k]['cells']*n for k,n in m.items()),'sections',len(L.asm))
