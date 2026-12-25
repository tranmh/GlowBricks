# Golden Gate Bridge, 1.5 cells per metre. y runs along the bridge from the middle of the main span to the north; the south half is the same, turned.
import sys; sys.path.insert(0,'..')
import numpy as np
from vlib import *
L=Lib(); C=L.C
OR=C('#c8402e'); OR2=C('#b23626'); OR3=C('#d9553f'); ORS=C('#c8402e',stud=True); ASPH=C('#4a4d54'); LINE=C('#f4f1e6'); YEL=C('#ffd23c'); WALK=C('#a9a49a'); CONC=C('#c9c2b2'); CON2=C('#b5ae9e'); LAMP=C('#ffc864',.9); RED=C('#ff2020',1,'pulse'); TIRE=C('#1c1d22'); HEAD=C('#fff4c8',.9); TAIL=C('#ff2a20',.8); WIN=C('#26323f'); CARS=[C(c) for c in('#e8e8ec','#2b5fae','#d8b02a','#2e8b57','#30343c','#a8b0ba','#b03a8c','#f07a24')]
T=110; TW=960; ZD=200  # deck surface in layers = 100 cells
def deck(seed,cut=None):
    V=np.zeros((52,T,60),np.uint8); z0=170; x=(np.arange(-26,26)+.5)[:,None,None]; y=(np.arange(T)+.5)[None,:,None]; z=(np.arange(60)+z0)[None,None,:]; ax=np.abs(x); m=y%22
    def p(q,c): V[np.broadcast_to(q,V.shape)]=c
    p((ax<24)&(z>=196)&(z<198),OR2); p((ax<24)&(z>=198)&(z<199),CON2)
    p((ax>20.9)&(ax<24)&(((z>=194)&(z<196))|(z==198)),OR); p((ax>20.9)&(ax<24)&(z>=176)&(z<180),OR)       # chords of the two trusses
    f=np.abs(m-11)/11.; dz=180+f*15; p((ax>21.4)&(ax<23.6)&(z>=180)&(z<194)&(np.abs(z-dz)<2.6),OR); p((ax>20.9)&(ax<24)&(z>=180)&(z<194)&((m<1.6)|(m>20.4)|(np.abs(m-11)<1.1)),OR)
    e=(m<1.6)|(np.abs(m-11)<1.1); p((ax<21)&(z>=176)&(z<179)&e,OR2); p((ax<21)&(z>=192)&(z<196)&e,OR2); g=np.abs((x%14)-7)/7.; p((ax<21)&(z>=179)&(z<192)&e&(np.abs(z-(179+g*13))<2.2),OR2)
    p((ax<21)&(z>=177)&(z<179)&(np.abs(ax-(np.abs(m-11)*1.9))<1.6),OR2)                       # wind bracing below
    for i in(-14,-7,0,7,14): p((np.abs(x-i)<1)&(z>=193)&(z<196),OR2)
    p((ax<15.5)&(z==199),ASPH); p((ax>=15.5)&(ax<24)&(z==199),WALK); p((ax>=15.5)&(ax<20.6)&(z==200),WALK); p((ax<.6)&(z==199),YEL)
    for l in(5,10): p((np.abs(ax-l)<.6)&(z==199)&((y%11)<5),LINE)
    p((ax>14.9)&(ax<16)&(z>=200)&(z<202),OR3); p((ax<1)&(z>=200)&(z<202)&((y%4)<3),CONC)
    p((ax>20.5)&(ax<21.4)&(z>=199)&(z<204)&(((y%3)<1)|(z==203)),OR)                            # railing
    p((np.abs(ax-22.5)<.6)&((np.abs(m-10.5)<.6)|(np.abs(m-12.5)<.6))&(z==199),ORS); p((ax>21.4)&(ax<24)&(z==199)&(V==WALK),OR)
    for q in range(5): # lamps
        s=(np.abs(y-(q*22+.5))<.6); p((np.abs(ax-16.5)<.6)&s&(z>=201)&(z<217),OR); p((ax>13)&(ax<17)&s&(z==217),OR); p((ax>13)&(ax<15)&s&(z==216),LAMP)
    for l,c in enumerate((2.6,7.5,12.5)):
        for sd in(1,-1):
            for n in range(5):
                h=hsh(l*7+n,seed*3+(sd>0),4); yy=n*22+4+h*10
                if h<.22: continue
                big=hsh(n,l,seed)<.16; ln=13 if big else 7; w=1.6; cx=sd*c; col=CARS[int(hsh(n,l+sd*5,seed+9)*8)]; b=(np.abs(x-cx)<w)&(y>yy)&(y<yy+ln); fr=(y<yy+1) if sd<0 else (y>yy+ln-1); bk=(y>yy+ln-1) if sd<0 else (y<yy+1)
                b=b&(y<T-1); p(b&(z==200),TIRE); p(b&(z>=201)&(z<(206 if big else 203)),col); p(b&(z>=203)&(z<205)&(y>yy+2)&(y<yy+ln-2),WIN if not big else col); 
                if not big: p(b&(z==205)&(y>yy+2)&(y<yy+ln-2),col)
                p(b&fr&(z==201),HEAD); p(b&bk&(z==201),TAIL)
    if cut: p((ax>15)&(y>cut[0])&(y<cut[1]),0)
    return V
for n,s,c in(('Deck A',1,None),('Deck B',2,None),('Deck tower',3,(TW-880-14.2,TW-880+14.2))): L.part(n,deck(s,c),(-26,0,170),'main',28)
# ---- the two main cables and the ropes
def cz(y): return np.where(y<=TW,109+(338-109)*(y/TW)**2,338+(104-338)*((y-TW)/515)-26*np.sin(np.pi*np.clip((y-TW)/515,0,1)))
def cables(j,lo,hi):
    V=np.zeros((52,T,hi-lo),np.uint8); x=(np.arange(-26,26)+.5)[:,None,None]; y=(np.arange(T)+.5+j*T)[None,:,None]; z=(np.arange(lo,hi)+.5)[None,None,:]/2; ax=np.abs(x); c=cz(y); sl=np.abs(cz(y+.5)-cz(y-.5)); on=(y<1474)
    m=y%22; rope=(np.abs(ax-22.5)<.6)&((np.abs(m-10.5)<.6)|(np.abs(m-12.5)<.6))&(z>100)&(z<c)&on&~(np.abs(y-TW)<14); V[np.broadcast_to(rope,V.shape)]=OR3
    q=(np.abs(ax-22.5)<1.6)&(np.abs(z-c)<1.55+sl*.5)&(z>100)&on; V[np.broadcast_to(q,V.shape)]=OR; b=q&(m>9.5)&(m<13.5)&(ax>0); V[np.broadcast_to(b,V.shape)]=OR
    b2=(np.abs(ax-22.5)<2.6)&(np.abs(z-c)<2.1+sl*.5)&(np.abs(m-11.5)<1.1)&(z>100)&on&~(np.abs(y-TW)<13)&~q; V[np.broadcast_to(b2,V.shape)]=OR2
    return V
TB=432 # layer between lower and upper sections
for j in range(14):
    V=cables(j,200,TB); 
    if j in(8,): # no cable inside the tower
        yy=np.arange(T)+.5+j*T; V[:,np.abs(yy-TW)<14.2,:]=0
    kids=[['Deck tower' if j==8 else 'Deck '+'AB'[int(hsh(j,3)*2)],0,j*T,0,0]]
    if V.any(): L.part(f'Cable {j+1}',V,(-26,0,200),top=True); kids.append([f'Cable {j+1}',0,j*T,0,0])
    L.assembly(f'Span {j+1}',kids,2)
    U=cables(j,TB,690); yy=np.arange(T)+.5+j*T; U[:,np.abs(yy-TW)<9.5,:]=0
    if U.any(): L.part(f'High cable {j+1}',U,(-26,0,TB)); L.assembly(f'High span {j+1}',[[f'High cable {j+1}',0,j*T,0,0]],2)
# ---- tower: steel cells inside, grooves and steps outside
V=np.zeros((88,56,700),np.uint8); x=(np.arange(-44,44)+.5)[:,None]; y=(np.arange(-28,28)+.5)[None,:]; ax=np.abs(x); ay=np.abs(y)
ST=[(0,190,15.4,30.6,14),(190,330,15.4,30,13),(330,450,16,29.2,12),(450,570,16.6,28.4,11),(570,672,17.2,27.6,10)]
for z in range(700):
    P=V[:,:,z]
    if z<28: P[(ax/42)**4+(ay/26)**4<1]=CONC if z%6 else CON2; continue
    for a,b,x0,x1,d in ST:
        if not a<=z<b: continue
        s=(ax>x0)&(ax<x1)&(ay<d); corner=((ax<x0+2)|(ax>x1-2))&(ay>d-2); s=s&~corner; i1=erode(s); i2=erode(i1); wall=s&~i2; P[wall]=OR
        gr=(s&~i1)&(((np.floor(y+0*x)%5==0)&(ay<d-2))|((np.floor(x+0*y)%5==0)&(ay>d-1.5)))&(z<b-8)&(z>a+3); P[gr]=0; P[i1&dilate(gr)&wall]=OR2
        cell=i2&((np.floor(y+0*x)%5==0)|(np.floor(ax+0*y)%5==0)); P[cell]=OR2; 
        if z%24<2: P[i1]=OR2
        if z>=b-3: P[s|corner&(ax>x0)&(ax<x1)&(ay<d)]=OR3
for z0,z1 in((300,326),(424,446),(544,564),(648,672)): # portal struts with their stepped pattern
    for z in range(z0,z1):
        k=(z-z0)/(z1-z0); m=(ax<17.6)&(ay<8); h=m&~((ay<6)&(ax<16)&(k>.12)&(k<.88)); P=V[:,:,z]; P[h]=OR; P[m&(ay>7)&(np.floor(x+0*y)%4==0)&(k>.15)&(k<.85)]=0; P[m&(ay>6)&(ay<7)]=OR2
        if k>.88 or k<.12: P[m]=OR3
    for z in range(z0-16,z0): P=V[:,:,z]; P[(ax>17.6-(16-(z0-z))*.55)&(ax<17.6)&(ay<6)]=OR
for z0,z1 in((30,104),(104,172)): # crosses below the road
    for z in range(z0,z1): k=(z-z0)/(z1-z0); P=V[:,:,z]; P[(ax<16)&(ay<5)&((np.abs(x-(-16+32*k))<2.6)|(np.abs(x-(16-32*k))<2.6))]=OR
for z in(*range(100,108),*range(168,174)): V[:,:,z][(ax<16.5)&(ay<6)]=OR2
for z in range(672,684): V[:,:,z][(ax>18.4)&(ax<26.4)&(ay<8-(z-672)*.3)]=OR if z<682 else OR3
for z in range(684,692): V[:,:,z][(np.abs(ax-22.5)<1.1)&(ay<1)]=OR if z<688 else RED
for i,(a,b) in enumerate(((0,232),(232,470),(470,700))): L.part(f'Tower {i+1}',V[:,:,a:b],(-44,TW-28,a),top=i<2); L.assembly(f'Tower part {i+1}',[[f'Tower {i+1}',0,0,0,0]],2)
# ---- concrete pylons beside the road
def pylon(y0,d=22):
    V=np.zeros((80,d,256),np.uint8); x=(np.arange(-40,40)+.5)[:,None]; y=(np.arange(d)+.5)[None,:]; ax=np.abs(x); ay=np.abs(y-d/2)
    for z in range(256):
        k=0 if z<168 else 1 if z<220 else 2 if z<244 else 3; s=(ax>24.5)&(ax<37-k*2)&(ay<d/2-k); w=s&~erode(erode(erode(s))); P=V[:,:,z]; P[w]=CONC if z%12 else CON2; P[s&~erode(s)&(np.floor(ax+0*y)%4==0)&(z%60>8)&(z%60<52)]=0
        if z<168: q=(ax<=24.5)&(ay<d/2-3); q=q&((ax+0*y>20)|(z>150)|((ax+0*y)>20-max(0,z-120)*.6)|(z<4)); P[q&~erode(erode(erode(q)))|q&(z>158)]=CONC
        if z%40<2 or z>=253: P[s]=CON2
    return V
L.part('Pylon',pylon(0),(-40,1475,0)); L.assembly('Pylon north',[['Pylon',0,0,0,0]],2)
L.assembly('Pylon at the fort',[['Pylon',0,176,0,0]],1)
# ---- the arch above the old fort, only in the south
V=np.zeros((52,77,172),np.uint8); x=(np.arange(-26,26)+.5)[:,None,None]; y=(np.arange(77)+.5)[None,:,None]; z=(np.arange(172)+.5)[None,None,:]/2; ax=np.abs(x); t=y/77; h=6+70*(1-(1-t)**2); rib=(np.abs(ax-20)<2.1)
def p(q,c): V[np.broadcast_to(q,V.shape)]=c
sl=1.8*(1-t); p(rib&(np.abs(z-h)<2.0+sl*.5),OR); p(rib&(np.abs(z-(h-7*(1.2-t)))<1.5+sl*.5)&(z>0),OR); m=y%11
p(rib&(ax>19)&(ax<21)&(m<2)&(z>h-7*(1.2-t))&(z<h),OR); p(rib&(np.abs(ax-20)<1.1)&(m<2)&(z>h)&(z<86),OR); p(rib&(z>=84)&(z<86),OR)
p((ax<20)&(m<2)&(np.abs(z-h)<1.6),OR2); p((ax<20)&(m<2)&(z>=84)&(z<86),OR2); p((ax<22.5)&(ax>17.5)&(y<5)&(z<h),CONC)
L.part('Arch',V,(-26,1497,0)); L.assembly('Fort arch 1',[['Arch',0,0,0,0]],1); L.assembly('Fort arch 2',[['Arch',0,77,0,2]],1); L.assembly('Fort span',[['Deck B',0,1540,0,0]],1)

SEA=[C('#2a6f97'),C('#317ba6'),C('#2a6f97',.12)]; FOAM=C('#dff2f7')
gx=np.arange(64)[:,None]; gy=np.arange(64)[None,:]; V=np.zeros((64,64,2),np.uint8); w=np.sin(gx*2*np.pi/32+np.sin(gy*2*np.pi/64)*2)+np.sin(gy*2*np.pi/21.333+gx*2*np.pi/64); V[:,:,0]=SEA[0]; V[:,:,1]=np.where((w>1.55)&(hsh(gx,gy,8)<.10),FOAM,np.where(w>.3,SEA[1],SEA[0])); L.part('Sea',V,(-32,-32,0)); L.assembly('Sea tile',[['Sea',0,0,0,0]],4)
ROCK=[C('#8b7355'),C('#9c8262'),C('#75624a')]; GRASS=[C('#7f9a4c'),C('#93a758')]; x=np.arange(40)[:,None]*3+1; y=np.arange(30)[None,:]*3+1
h=np.clip(150*np.clip(y/60.,0,1)**.8*(.72+.28*np.cos((x-60)/38.))+8*np.sin(x/6.+y/9.)+6*np.sin(y/5.-x/11.),0,150)/3
V=np.zeros((40,30,52),np.uint8); nr=hsh(x//3,y//3)
for z in range(52): m=(h>z)&~erode(erode(erode(h>z+5))); V[:,:,z][m]=np.where(h-z<2,np.array(GRASS)[(nr*2).astype(int)],np.array(ROCK)[((nr*2+z//4)%3).astype(int)])[m]
L.part('Cliff',V,(-20,0,0)); L.assembly('Headland',[['Cliff',0,0,0,0]],2)
HULL=C('#23365c'); DECK=C('#8c3b32'); BOX=[C('#d8662a'),C('#2f7dbd'),C('#3f9c5a'),C('#d8d8dc'),C('#c7a52c')]; V=np.zeros((22,120,44),np.uint8); x=np.abs(np.arange(22)+.5-11)[:,None]; y=np.arange(120)[None,:]+.5
bow=np.where(y<20,11*np.sqrt(np.clip(y/20,0,1)),11); hull=(x<bow)
for z in range(12): V[:,:,z][hull]=RED_H if (RED_H:=DECK) and z<3 else HULL
V[:,:,12][hull]=DECK; nr=lambda i,k,j:int(hsh(i,k,j)*5)
for i in range(6):
    for k in range(4):
        for j in range(3+(i%2)): V[1+k*5:5+k*5+1,24+i*12:35+i*12,13+j*5:18+j*5]=BOX[nr(i,k,j)]
V[3:19,100:112,13:40]=LINE; V[3:19,99:100,32:36]=WIN; V[8:14,113:118,13:36]=HULL; V[1:21,102:106,40:42]=LINE
V=V[::2,::2,::2]; L.part('Ship',V,(-5,-30,0)); L.assembly('Container ship',[['Ship',0,0,0,0]],1); L.save(); m={}
for a in L.asm:
    for k in a['kids']: m[k[0]]=m.get(k[0],0)+a['n']
print('parts',len(L.parts),'unique cells',sum(p['cells'] for p in L.parts.values()),'all cells',sum(L.parts[k]['cells']*n for k,n in m.items()),'sections',len(L.asm))
