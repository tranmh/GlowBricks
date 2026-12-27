# The Eiffel Tower at 1:100. One cell = 8 mm = 0.8 m, one layer = half a cell = 0.4 m: 825 layers for 330 m. python3 vox.py -> v.raw, meta.json
# x: right (east), y: back (north), z: up in layers. The tower is drawn in metres from its middle, one side only, and then turned three times.
import numpy as np, json, math
N,MID,G,LM=252,126,3,.4; H=round(330/LM); NZ=G+H+1; PAL=[None]; rng=np.random.default_rng(1889)
def C(c,glow=0,fx=None,gc=None,stud=0,ground=0):
    k=dict(color=c)
    if glow: k['glow']=glow
    if fx: k['effect']=fx
    if gc: k['glowColor']=gc
    if k not in PAL: PAL.append(k); STUD.append(stud); GRD.append(ground)
    return PAL.index(k)
STUD=[0]; GRD=[0]
# Iron never becomes a tile (stud=1), so that thin slanting members hold. At night the actors get a glow, and glowColor is what one sees then.
iron=lambda c,g='#f08a1e':C(c,gc=g,stud=1)
IR=[iron('#5f4636','#ff9a2e'),iron('#68503e','#ff9e32'),iron('#725846','#ffa236'),iron('#7c614d','#ffa63a')]; X_=[iron('#6b4f3d','#d06c14'),iron('#745a47','#d47018'),iron('#7e6350','#d8761c'),iron('#886c57','#dc7c20')]
BAND=iron('#8f745c','#ffbc58'); DECK=C('#a08a72',gc='#c0701c'); NAME=C('#d9b872',.35,gc='#ffd070',stud=1); LAMP=C('#f0c878',.9,'flicker','#ffcf70',stud=1); GAL=C('#ffe0a0',.7,gc='#ffc860',stud=1)
WIN=C('#ffd890',.5,gc='#ffc050',stud=1); PAVR=C('#7d3326',gc='#a04a20'); BEACON=C('#fff4d0',1,'pulse','#fff0c0',stud=1); RED=C('#ff5040',1,'blink',stud=1); MAST=iron('#8a7a6c','#e8a050'); LIFT=C('#e8b820',.2,gc='#ffd040',stud=1)
STONE=[C('#d8ccb4',gc='#d89a50'),C('#cbbfa6',gc='#c88c48'),C('#e2d8c4',gc='#e0a860')]
def pchip(x,y): # smooth and without overshoot
    x,y=np.array(x,float),np.array(y,float); h=np.diff(x); d=np.diff(y)/h; m=np.r_[d[0],[2/(1/a+1/b) if a*b>0 else 0 for a,b in zip(d[:-1],d[1:])],d[-1]]
    def f(t):
        i=int(np.clip(np.searchsorted(x,t)-1,0,len(h)-1)); s=min(max((t-x[i])/h[i],0),1); return y[i]*(1+2*s)*(1-s)**2+h[i]*m[i]*s*(1-s)**2+y[i+1]*s*s*(3-2*s)+h[i]*m[i+1]*s*s*(s-1)
    return f
OUT=pchip([0,57.6,115.7,150,190,230,276,284],[61.5,31.6,16.6,12.2,9.0,6.9,5.2,5.2]); INN=pchip([0,57.6,115.7,150,190],[36.8,17.2,6.8,3.3,.6]) # half widths: outer and inner edge of the legs
P1,P2,P3=57.6,115.7,276.
T=np.zeros((N,N,NZ),np.uint8)
lay=lambda h:G+int(round(h/LM)); hei=lambda z:(z-G+.5)*LM; cel=lambda m:MID+m*1.25
shade=lambda h:0 if h<57.6 else 1 if h<115.7 else 2 if h<200 else 3
def box(x0,x1,y0,y1,z0,z1,c,over=True):
    s=T[max(x0,0):x1,max(y0,0):y1,z0:z1]; s[...]=c if over else np.where(s==0,c,s)
def spot(x,y,z,wx,wy,c,over=False): a,b=round(cel(x)-wx/2),round(cel(y)-wy/2); box(a,a+wx,b,b+wy,z,z+1,c,over)
def member(f,h0,h1,wx,wy,col): # f(h) -> x,y; as wide in the direction of its run as is needed to overlap the layer below by a cell
    for z in range(lay(h0),lay(h1)):
        h=hei(z); x,y=f(h); a,b=f(h+LM); spot(x,y,z,max(wx,math.ceil(abs(a-x)*1.25)+1),max(wy,math.ceil(abs(b-y)*1.25)+1),col(h))
c1=lambda h:IR[shade(h)]; c2=lambda h:X_[shade(h)]
def hbar(xa,xb,y,h,wy,t,c): # a level beam along x
    a,b=sorted((round(cel(xa)),round(cel(xb)))); j=round(cel(y)-wy/2); box(a,b,j,j+wy,lay(h),lay(h)+t,c,False)
def cross(A,B,Y,h0,h1,w=2,wy=2): # an X between the edges A(h) and B(h) in the plane y=Y(h)
    for r in(0,1): member(lambda h:((lambda t:(A(h)*(1-t)+B(h)*t,Y(h)))((h-h0)/(h1-h0) if r else 1-(h-h0)/(h1-h0))),h0,h1,w,wy,c2)
o=lambda h:-OUT(h); i_=lambda h:-INN(h); oo=OUT; ii=INN
# ---- chords of the legs (the turns make sixteen of them)
w=lambda h:3 if h<P2 else 2
for a,b in((o,o),(i_,o),(ii,o),(i_,i_)):
    top=190 if a is not o else 284
    for h0,h1 in((0,P2),(P2,284)): member(lambda h:(a(h),b(h)),h0,min(h1,top),w(h0),w(h0),c1) if h0<top else None
# ---- faces of the legs
L1=[3.2,15,26.5,37.5,48]; L2=[60,71,81.5,91,100,108.5]; L3=[122,133,144,155,166.5,178,190]; L4=[190,203.5,216,228,239,249.5,259.5,269]
for L in(L1,L2,L3):
    for h0,h1 in zip(L[:-1],L[1:]):
        for Y in(o,i_) if L is not L3 else(o,): # outer face and the one turned to the middle
            for A,B in((o,i_),(ii,oo)): cross(A,B,Y,h0,h1); hbar(A(h0),B(h0),Y(h0),h0,2,2,c1(h0))
        if L is L3: hbar(i_(h0),ii(h0),o(h0),h0,2,2,c1(h0))
for h0,h1 in zip(L4[:-1],L4[1:]): cross(o,oo,o,h0,h1); hbar(o(h0),oo(h0),o(h0),h0,2,2,c1(h0)); hm=(h0+h1)/2; hbar(o(hm),oo(hm),o(hm),hm,2,2,c2(h0))
hbar(o(269),oo(269),o(269),269,2,3,c1(269))
# ---- the great arches: two rings with rungs, in front of the legs, and the spandrels up to the girder
HC,RI,RO=1.5,37.,41.2; u=(np.arange(N)+.5-MID)/1.25
for z in range(lay(3.2),lay(48)):
    h=hei(z); r=np.hypot(u,h-HC); a=np.degrees(np.arctan2(h-HC,u)); y=round(cel(-OUT(h))-1.5)-1
    ring=(abs(r-RI)<.95)|(abs(r-RO)<.95); rung=(r>RI)&(r<RO)&(abs((a-90+3)%6-3)<1.55)
    for m,c,d in((rung,X_[1],2),(ring,BAND,4)): T[np.nonzero(m)[0],y:y+d,z]=c
    sp=(r>RO)&(abs(u)<INN(h))&(abs((abs(u)+3.2)%6.4-3.2)<.85)
    s=T[np.nonzero(sp)[0],y+1:y+3,z]; T[np.nonzero(sp)[0],y+1:y+3,z]=np.where(s==0,X_[0],s)
# ---- girders and friezes under the platforms, decks, galleries
def girder(h0,h1,n,wy=2):
    Y=o; hbar(o(h0),oo(h0),o(h0),h0,3,3,BAND); hbar(o(h1),oo(h1),o(h1),h1-1.2,3,3,BAND)
    for k in range(n):
        A=lambda h,k=k:OUT(h)*(2*k/n-1); B=lambda h,k=k:OUT(h)*(2*k/n+2/n-1); cross(A,B,Y,h0,h1); member(lambda h:(A(h),Y(h)),h0,h1,2,2,c1)
def ringbox(h,q,z0,z1,c,over=False,wid=2): a,b=MID-h,MID+h; box(a,b,a,a+wid,z0,z1,c,over) # one side, turned later
def hole(a,z0,z1): T[MID-a:MID+a,MID-a:MID+a,z0:z1]=0
def gallery(half,z,hh,step,col=BAND,roof=2,lamps=1): # posts, rail, roof with lamps along the edge of a deck
    a,b=MID-half,MID+half
    for x in[a,b-1,*range(MID+step//2,b-2,step),*range(MID-1-step//2,a+1,-step)]: box(x,x+1,a,a+1,z,z+hh,col)
    box(a,b,a,a+1,z+2,z+3+(roof==0),col)
    if roof:
        box(a,b,a,a+4,z+hh,z+hh+1,col); box(a,b,a,a+3,z+hh+1,z+hh+2,DECK)
        for x in range(a+2,b-2,step*2): box(x,x+1,a+1,a+2,z+hh-1,z+hh,GAL if lamps else col)
girder(48,54.4,11); z1=lay(P1)
for k in range(4): box(MID-38-k,MID+38+k,MID-38-k,MID-34,z1-8+2*k,z1-6+2*k,BAND if k!=1 else NAME)  # frieze with the 72 names
for x in range(MID-38,MID+38,4): box(x,x+1,MID-39,MID-38,z1-6,z1-4,BAND)
D1=np.zeros((N,N),bool); D1[MID-41:MID+41,MID-41:MID+41]=1; D1[MID-15:MID+15,MID-15:MID+15]=0
for z in range(z1,z1+3): m=D1&(T[:,:,z]==0); T[:,:,z][m]=DECK if z>z1 else BAND
gallery(41,z1+3,9,4)
box(MID-15,MID+15,MID-16,MID-15,z1+3,z1+4,BAND); box(MID-15,MID+15,MID-16,MID-15,z1+5,z1+7,BAND) # railing around the opening
for x in range(MID-15,MID+16,3): box(x,x+1,MID-16,MID-15,z1+4,z1+5,BAND)
box(MID-13,MID+13,MID-34,MID-22,z1+3,z1+4,PAVR); box(MID-13,MID+13,MID-34,MID-22,z1+4,z1+11,WIN); box(MID-12,MID+12,MID-33,MID-23,z1+4,z1+11,0) # pavilions
for x in range(MID-13,MID+13,5): box(x,x+1,MID-34,MID-22,z1+4,z1+11,PAVR); 
box(MID-12,MID+12,MID-33,MID-23,z1+4,z1+11,0); box(MID-14,MID+14,MID-35,MID-21,z1+11,z1+13,PAVR); box(MID-11,MID+11,MID-32,MID-24,z1+13,z1+14,BAND)
girder(108.5,113.4,8); z2=lay(P2)
for k in range(3): box(MID-21-k,MID+21+k,MID-21-k,MID-18,z2-6+2*k,z2-4+2*k,BAND if k!=1 else NAME)
D2=np.zeros((N,N),bool); D2[MID-23:MID+23,MID-23:MID+23]=1; D2[MID-5:MID+5,MID-5:MID+5]=0
for z in range(z2,z2+3): m=D2&(T[:,:,z]==0); T[:,:,z][m]=DECK if z>z2 else BAND
gallery(23,z2+3,4,3,roof=0)
z2b=z2+12; D3=np.zeros((N,N),bool); D3[MID-19:MID+19,MID-19:MID+19]=1; D3[MID-5:MID+5,MID-5:MID+5]=0
for x in range(MID-18,MID+18,3): box(x,x+1,MID-18,MID-17,z2+3,z2b,BAND); box(x+1,x+3,MID-17,MID-16,z2+3,z2b-2,WIN)
for z in range(z2b,z2b+2): m=D3&(T[:,:,z]==0); T[:,:,z][m]=BAND if z==z2b else DECK
gallery(19,z2b+2,4,3,roof=0)
# ---- third platform, cupola, mast
z3=lay(P3)
for k,z in enumerate(range(z3-9,z3)): e=7+(k+1)//2 if k<8 else 10; box(MID-min(e,10),MID+min(e,10),MID-min(e,10),MID-4,z,z+1,BAND)
box(MID-10,MID+10,MID-10,MID,z3,z3+2,DECK,False); box(MID-10,MID+10,MID-10,MID-9,z3+2,z3+10,WIN)
for x in range(MID-10,MID+10,3): box(x,x+1,MID-10,MID-9,z3+2,z3+10,BAND)
box(MID+9,MID+10,MID-10,MID-9,z3+2,z3+10,BAND); box(MID-10,MID+10,MID-10,MID-9,z3+5,z3+6,BAND)
box(MID-10,MID+10,MID-10,MID,z3+10,z3+12,BAND,False); gallery(10,z3+12,4,3,roof=0)
zc=lay(296) # the four curved ribs of the cupola carry the lantern
for z in range(z3+12,zc):
    t=(z-z3-12)/(zc-z3-12); r=2.5+4.5*math.sqrt(max(0,1-t**2.2)); a=round(MID-r); box(a,a+3,a,a+3,z,z+1,IR[2])
    if z<z3+22: box(MID-5,MID+5,MID-5,MID-4,z,z+1,WIN if z%5 else BAND)
box(MID-5,MID+5,MID-5,MID,z3+22,z3+24,BAND); box(MID-3,MID+3,MID-3,MID,zc-2,zc,BAND); box(MID-4,MID+4,MID-4,MID,zc,zc+2,BAND); box(MID-3,MID+3,MID-3,MID,zc+2,zc+8,BEACON); box(MID-3,MID-2,MID-3,MID-2,zc+2,zc+8,IR[2]); box(MID-4,MID+4,MID-4,MID,zc+8,zc+9,BAND); box(MID-3,MID+3,MID-3,MID,zc+9,zc+11,BAND)
box(MID-2,MID+2,MID-2,MID,zc+11,lay(315),MAST); box(MID-1,MID+1,MID-1,MID,lay(315),G+H,MAST)
for z in range(zc+16,lay(314),7): box(MID-1,MID+1,MID-4,MID-2,z,z+2,MAST)
for z in range(lay(316),lay(327),6): box(MID-1,MID+1,MID-2,MID-1,z,z+2,BAND)
box(MID-1,MID+1,MID-1,MID,G+H-4,G+H,RED)
# ---- lifts in two of the legs come after the turns; feet: a low plinth and a stone block under every chord
for a,b in((o,o),(i_,o),(ii,o),(i_,i_)):
    for z in range(G,lay(4.4)):
        k=(z-G)//3; e=10-2*min(k,1)-(1 if k>2 else 0); s0=a(1.5),b(1.5); x,y=round(cel(s0[0])-e/2),round(cel(s0[1])-e/2); s=T[x:x+e,y:y+e,z]; s[...]=STONE[0 if k%2 else 1] if z<lay(4.4)-2 else STONE[2]
# ---- turn it: what is already there stays
A=T.copy()
for k in(1,2,3): R=np.rot90(T,k,(0,1)); A=np.where(A==0,R,A)
T=A; del A,R
# ---- lights along the chords: a lamp in the outer corner, always inside what is there
n=0
def lamp(x,y,z):
    global n
    if 0<T[x,y,z]<=len(PAL) and STUD[T[x,y,z]]: T[x,y,z]=LAMP; n+=1
for sx,sy in((1,1),(-1,1),(1,-1),(-1,-1)):
    for z in range(lay(8),lay(268),9):
        h=hei(z); nw=w(h)
        for a,b in((OUT,OUT),(INN,OUT),(OUT,INN)):
            if a is INN and h>150 or b is INN and h>150: continue
            x0=round(cel(-a(h))-nw/2); y0=round(cel(-b(h))-nw/2); x,y=(x0 if a is OUT else x0+nw-1),(y0 if b is OUT else y0+nw-1); lamp(x if sx>0 else N-1-x,y if sy>0 else N-1-y,z)
for z in range(lay(6),lay(44)): # and on the outer ring of the arches
    h=hei(z); y=round(cel(-OUT(h))-1.5)-1
    for x in range(N):
        aa=math.degrees(math.atan2(h-HC,u[x])); r=math.hypot(u[x],h-HC)
        if abs(r-RO)<.33 and abs((aa-90+1.5)%3-1.5)<.55:
            for q in((x,y),(N-1-y,x),(N-1-x,N-1-y),(y,N-1-x)): lamp(*q,z)
print('lamps',n)
for s in(1,-1): # yellow lift cabins between the chords of two legs, on a level beam
    h=[26.5,37.5][s<0]; c=(OUT(h)+INN(h))/2*s; x,y=round(cel(c))-3,round(cel(-abs(c)))-3; z=lay(h); xa,xb=sorted((round(cel(s*INN(h))),round(cel(s*OUT(h))))); [box(xa,xb,q,q+2,z,z+2,X_[0],False) for q in(y+2,round(cel(-OUT(h)))-1)]; box(x+2,x+4,round(cel(-OUT(h)))-1,round(cel(-INN(h)))+1,z,z+2,X_[0],False); box(x,x+6,y,y+6,z+2,z+3,PAVR); box(x,x+6,y,y+6,z+3,z+8,LIFT); box(x,x+6,y,y+6,z+5,z+7,WIN); box(x,x+6,y,y+6,z+8,z+9,PAVR)
# ================= the ground
g=lambda c,**k:C(c,ground=1,**k)
V=T; X,Y=np.meshgrid(np.arange(N)+.5-MID,np.arange(N)+.5-MID,indexing='ij'); cell=lambda s,k:np.random.default_rng(k).random((N//s+2,N//s+2))[np.arange(N)[:,None]//s,np.arange(N)[None]//s]; pick=lambda q,p:np.asarray(p,np.uint8)[np.minimum((q*len(p)).astype(int),len(p)-1)]
GR=[g('#6fae4a'),g('#7dbb55'),g('#63a043')]; PV=[g('#d9cfbd'),g('#cfc4b0'),g('#e1d8c8')]; WAY=[g('#e6d6ae'),g('#dccba2')]; SOIL=g('#7a5a3c'); CURB=g('#f0eadc'); TRUNK=g('#7a5236'); LEAF=[g('#4c8a3a'),g('#5a9a44'),g('#427c34')]; BLOOM=[g('#e86a8a'),g('#f0c040'),g('#ffffff')]
K=pick(cell(4,1),GR); m=(abs(X)<90)&(abs(Y)<90); K[m]=pick(cell(4,2),PV)[m]; m=((abs(X)<16)|(abs(Y)<16)); K[m]=pick(cell(4,3),PV)[m]
ways=(abs(abs(X)-108)<4)|(abs(abs(Y)-108)<4); ways&=~((abs(X)<90)&(abs(Y)<90)); K[ways]=pick(cell(3,4),WAY)[ways]; edge=(np.maximum(abs(X),abs(Y))>90)&(np.maximum(abs(X),abs(Y))<92)&~(abs(X)<16)&~(abs(Y)<16); K[edge]=CURB
V[:,:,0]=SOIL; V[:,:,1]=SOIL; V[:,:,2]=K
def person(x,y,z):
    if T[x,y,z:z+5].any(): return
    T[x,y,z]=g(['#2f3f66','#4a4a52','#6a4a36'][rng.integers(3)]); T[x,y,z+1]=T[x,y,z]; c=g(['#e04848','#3f86d8','#f0b030','#ffffff','#4cae68','#c060b0'][rng.integers(6)]); T[x,y,z+2]=c; T[x,y,z+3]=g('#f0c8a0')
def tree(x,y,hh,r):
    T[x-1:x+1,y-1:y+1,G:G+hh]=TRUNK; cz=G+hh+r*1.3; q=np.arange(-r,r)+.5
    for z in range(int(cz-1.5*r),int(cz+1.9*r)):
        t=(z-cz)/(1.75*r); rr=r*math.sqrt(max(0,1-t*t)); m=np.hypot(q[:,None],q[None])<rr; mi=np.hypot(q[:,None],q[None])<rr-3 # hollow inside
        s=T[x-r:x+r,y-r:y+r,z]; mm=m&(~mi|(abs(t)>.7)); s[mm]=LEAF[(x+y+z//5)%3]
for a in(-119,-99): # rows of trees along the paths
    for b in range(-116,121,20):
        if abs(b)<18: continue
        for x,y in((a,b),(-a,b),(b,a),(b,-a)):
            if max(abs(x),abs(y))>=98 and (abs(abs(x)-108)>8 and abs(abs(y)-108)>8) and not T[MID+x,MID+y,G:G+30].any() and T[MID+x-6:MID+x+6,MID+y-6:MID+y+6,G+14].sum()==0: tree(MID+x,MID+y,int(rng.integers(7,11)),int(rng.integers(5,7)))
for sx in(-1,1): # flower beds
    for x,y in((sx*24,-98),(sx*24,98),(98,sx*24),(-98,sx*24)):
        for i in range(-3,4):
            for j in range(-3,4):
                if (i+j)%2==0 and not T[MID+x+i,MID+y+j,G]: T[MID+x+i,MID+y+j,G]=BLOOM[(x+y+i)%3]
zs=np.array([(x,y) for x in range(4,N-4) for y in range(4,N-4) if not np.isin(K[x,y],GR)]); q=0
for x,y in zs[rng.choice(len(zs),380,replace=False)]:
    if not T[x-1:x+2,y-1:y+2,G:G+8].any(): person(x,y,G); q+=1
xs=[(x,y,z) for z,D,m in((z1+3,D1,38),(z2+3,D2,22)) for x,y in zip(*np.nonzero(D)) if max(abs(x-MID),abs(y-MID))<m]; 
for k in rng.choice(len(xs),260,replace=False):
    x,y,z=xs[k]
    if T[x,y,z-1] and not T[x-1:x+2,y-1:y+2,z:z+6].any(): person(x,y,z); q+=1
print('people',q)
T.transpose(2,1,0).tofile('v.raw'); json.dump(dict(pal=PAL,stud=STUD,ground=GRD,dim=[N,N,NZ],g=G,plat=[z1,z2,z3],top=G+H),open('meta.json','w'))
np.save('v.npy',T); print('voxels',int((T>0).sum()),'colours',len(PAL)-1,'top',int(np.nonzero(T.any((0,1)))[0].max())+1)
