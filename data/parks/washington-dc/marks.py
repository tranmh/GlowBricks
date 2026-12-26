# ---- the landmarks, drawn one by one
GOLD=C(191,.3,'#f2c23a'); BRONZE=C(484,.12,'#8a5a34'); DARK=C(0); RED=C(4); BLUE=C(1); GREENC=C(118); WARM=C(18,.7,'#ffe6b0'); MARB2=MARB; STEP=C(151); STEEL=STEP; PLAZA=C(503)
def put(m,z0,z1,c):
    putl(m,U(z0),U(z1),c)
def putl(m,k0,k1,c): # layers
    i,j=np.nonzero(m)
    for k in range(k0,k1): A[i,j,k]=c
def box(x0,y0,x1,y1,z0,z1,c): V[x0:x1,y0:y1,z0:z1]=c   # upper corners not included
def disc(cx,cy,r,b=12):
    m=np.zeros((NX,NY),bool); x0,y0=int(cx-r-2),int(cy-r-2); n=int(2*r+5); xx,yy=np.meshgrid(np.arange(x0,x0+n)+.5,np.arange(y0,y0+n)+.5,indexing='ij'); m[x0:x0+n,y0:y0+n]=(xx-cx)**2+(yy-cy)**2<r*r; return m
def dome(cx,cy,r,z0,h,c): # a hollow shell, thick enough to hold
    k0=U(z0); h=U(z0+h)-k0
    for k in range(h): # layers
        s=r*math.sqrt(max(0,1-(k/h)**2)); s2=r*math.sqrt(max(0,1-((k+3)/h)**2)) if k+3<h else 0; m=disc(cx,cy,max(s,.8))
        if s2>2.5: m&=~disc(cx,cy,s2-1.3)
        putl(m,k0+k,k0+k+1,c)
def flag(x,y,z,n=4): box(x,y,x+1,y+1,z,z+n,STEEL); V[x+1:x+3,y,z+n-1]=RED; V[x,y,z+n-1]=BLUE
def cols(x0,y0,x1,y1,z0,z1,c,back=None): # a ring of columns, one cell wide
    for i in range(x0,x1):
        for j in range(y0,y1):
            if i in(x0,x1-1) or j in(y0,y1-1): V[i,j,z0:z1]=c if (i-x0+j-y0)%2==0 else 0
def clear(m,z0): V[m,z0:]=0
# Washington Monument
x,y=XY['monument']; g=G['monument']; clear(inb('monument',13),g); put(disc(x+.5,y+.5,13),g-1,g,PLAZA); n=hl(158.8)
k0=U(g); N=U(g+n)-k0
for k in range(N): # layers
    r=2 if k<N*.72 else 1; A[x-r:x+r+1,y-r:y+r+1,k0+k]=MARB if k>N*.27 else STEP
    if N*.36<k<N*.72: A[[x-2,x-2,x+2,x+2],[y-2,y+2,y-2,y+2],k0+k]=0
box(x-1,y-1,x+2,y+2,g+n,g+n+2,MARB); V[x-1:x+2,y,g+n+2:g+n+4]=MARB; V[x,y-1:y+2,g+n+2:g+n+4]=MARB; V[x,y,g+n+4:g+n+7]=MARB; V[x-1,y,g+n+1]=V[x+1,y,g+n+1]=C(4,.9,'#ff4040',fx='blink'); TOPM=g+n+7
for k in range(36):
    a=k/36*2*math.pi; i,j=int(x+.5+11.6*math.cos(a)),int(y+.5+11.6*math.sin(a)); V[i,j,g:g+4]=STEEL; V[i,j,g+4]=RED if k%2 else BLUE
# Lincoln Memorial, its front looks east
x,y=XY['lincoln']; g=G['lincoln']; clear(inb('lincoln',13),g)
box(x-9,y-12,x+11,y+13,g,g+1,STEP); box(x-7,y-10,x+8,y+11,g+1,g+3,MARB)
for k in range(5): box(x+8,y-4,x+13-k,y+5,g+k-1 if k else g-1,g+k,STEP) if k<3 else None
b=g+3; box(x-3,y-6,x+4,y+7,b,b+8,STEP); box(x-2,y-5,x+4,y+6,b,b+8,0); box(x+3,y-6,x+4,y-1,b,b+8,STEP); box(x+3,y+2,x+4,y+7,b,b+8,STEP)
box(x-2,y-1,x,y+2,b,b+2,MARB2); box(x-2,y,x-1,y+1,b+2,b+5,MARB); V[x-1,y,b+2]=MARB; V[x-2,y-5:y+6,b+6]=WARM; a=V[x-2,y-1:y+2,b+2:b+6]; a[a==0]=WARM
cols(x-5,y-8,x+6,y+9,b,b+8,MARB); box(x-5,y-8,x+6,y+9,b+8,b+10,MARB); box(x-3,y-6,x+4,y+7,b+10,b+13,MARB2); box(x-3,y-6,x+4,y+7,b+12,b+13,MARB)
# Jefferson Memorial, its porch looks north over the Tidal Basin
x,y=XY['jefferson']; g=G['jefferson']; cx,cy=x+.5,y+.5; clear(inb('jefferson',12),g)
put(disc(cx,cy,11.5),g,g+1,STEP); put(disc(cx,cy,10),g+1,g+2,MARB); put(disc(cx,cy,9),g+2,g+3,MARB); box(x-4,y+6,x+5,y+13,g,g+1,STEP); box(x-4,y+6,x+5,y+12,g+1,g+3,MARB); b=g+3
for k in range(26):
    a=k/26*2*math.pi; i,j=int(cx+7.6*math.cos(a)),int(cy+7.6*math.sin(a)); V[i,j,b:b+8]=MARB
q=disc(cx,cy,5.5)&~disc(cx,cy,4.2)&(abs(X-cx)>1.6)&(abs(Y-cy)>1.6); put(q,b,b+8,STEP); box(x,y,x+1,y+1,b,b+2,MARB2); V[x,y,b+2:b+5]=BRONZE
for i in range(x-4,x+5,2): V[i,y+10,b:b+8]=MARB; V[i,y+8,b:b+8]=MARB
put(disc(cx,cy,8.4),b+8,b+10,MARB); box(x-4,y+7,x+5,y+11,b+8,b+10,MARB); box(x-3,y+7,x+4,y+11,b+10,b+11,MARB); box(x-1,y+7,x+2,y+11,b+11,b+12,MARB); put(disc(cx,cy,6.5),b+10,b+12,MARB2); dome(cx,cy,6.3,b+12,8,MARB)
V[x-1:x+2,y-1:y+2,b+7]=WARM
# White House, its round porch looks south
x,y=XY['white']; g=G['white']; clear(inb('white',10,7),g); h=g+10
box(x-7,y-4,x+8,y+4,g,h,MARB); box(x-6,y-3,x+7,y+3,g,h-2,0)
for zz in(1,2,4,5,7):
    for i in range(x-6,x+8,2):
        c=WARM if (i*7+zz)%3 else WIN; V[i,y-4,g+zz]=c; V[i,y+3,g+zz]=c
    for j in range(y-3,y+3,2): V[x-7,j,g+zz]=V[x+7,j,g+zz]=WARM
for i,j in((-2,-5),(-1,-6),(0,-6),(1,-6),(2,-5)):
    V[x+i,y+j,g]=MARB; V[x+i,y+j,g+8:g+10]=MARB; V[x+i,y+j+1,g]=V[x+i,y+j+1,g+9]=MARB; V[x+i,y+j+1,g+8]=MARB
for i,j in((-2,-5),(0,-6),(2,-5)): V[x+i,y+j,g:g+9]=MARB
V[x-2:x+3,y-5,g+4]=MARB2; V[x-1:x+2,y-6,g+4]=MARB2
box(x-2,y+4,x+3,y+7,g+8,g+10,MARB); box(x-1,y+4,x+2,y+7,g+10,g+11,MARB)
for i in(-2,0,2): V[x+i,y+6,g:g+8]=MARB
box(x-7,y-4,x+8,y+4,h,h+1,MARB); box(x-5,y-2,x+6,y+2,h,h+3,STEEL); box(x-4,y-1,x+5,y+1,h+3,h+4,STEEL)
for i in(-4,-3,3,4): V[x+i,y-1:y+1,h+4:h+6]=MARB
flag(x,y,h+4,6)
# Capitol: the map gives the outline, the dome is drawn
x,y=XY['capitol']; g=G['capitol']; o,h_=shape(cap); m=paint(o,h_); q=grow8(~m); wall=m&q; ht=hl(20); clear(m,g)
terr=(X>x-24)&(X<x-8)&(abs(Y-y)<36)&~m; put(terr,g,g+2,STEP); put(terr&(X>x-22)&(abs(Y-y)<33),g+2,g+3,PLAZA)
HT=U(g+ht)-U(g)
for k in range(HT): # layers
    f=wall if k<HT-3 else m; c=np.full((NX,NY),MARB,np.uint8)
    if k in(3,4,8,9): c=np.where((xi+yi)%2==0,np.where((xi//2*5+yi//2*3+k//5)%4<2,WARM,WIN),MARB)
    if k==HT-1: f=wall
    a=A[:,:,U(g)+k]; a[f]=c[f]
for d,w in((0,6),(-25,5),(25,5)): # porches with columns towards the east
    e_=int(np.nonzero(m[:,y+d])[0].max())+1
    box(e_,y+d-w,e_+3,y+d+w+1,g,g+2,STEP); box(e_+3,y+d-w+1,e_+5,y+d+w,g,g+1,STEP)
    for j in range(y+d-w,y+d+w+1,2): V[e_+2,j,g+2:g+9]=MARB
    box(e_-1,y+d-w,e_+3,y+d+w+1,g+9,g+11,MARB); box(e_-1,y+d-w+2,e_+3,y+d+w-1,g+11,g+12,MARB); box(e_-1,y+d-1,e_+3,y+d+2,g+12,g+13,MARB)
cx,cy=x+.5,y+.5; b=g+ht; put(disc(cx,cy,8),b-3,b+3,MARB); put(disc(cx,cy,5),b-3,b+3,MARB); b+=3; put(disc(cx,cy,7),b,b+1,STEP)
put(disc(cx,cy,4.6),b+1,b+8,STEP)
for k in range(20): a=k/20*2*math.pi; i,j=int(cx+6.2*math.cos(a)),int(cy+6.2*math.sin(a)); V[i,j,b+1:b+8]=MARB
put(disc(cx,cy,7),b+8,b+9,MARB); put(disc(cx,cy,5.6),b+9,b+13,MARB)
q=disc(cx,cy,5.6)&~disc(cx,cy,4.7)&((xi+yi)%2==0); put(q,b+10,b+12,WARM); put(disc(cx,cy,6),b+13,b+14,MARB2)
k0=U(b+14)
for k in range(U(b+27)-k0): putl(disc(cx,cy,5.6*math.sqrt(1-(k*.8/14.5)**2)),k0+k,k0+k+1,MARB if k%4 else STEEL) # layers
b+=27; put(disc(cx,cy,2.2),b,b+1,MARB); put(disc(cx,cy,1.5),b+1,b+5,WARM); put(disc(cx,cy,1.6),b+5,b+6,MARB); V[x,y,b+6:b+10]=BRONZE; TOPC=b+10
for d in(-14,14): dome(cx,cy+d,3.4,g+ht-1,4,MARB2); put(disc(cx,cy+d,1),g+ht+2,g+ht+4,MARB)
flag(x-2,y-25,g+ht-2,6); flag(x-2,y+25,g+ht-2,6)
def mid(n): m,a,b,g,z=FOOT[n]; I,J=np.nonzero(m); return a+(I.min()+I.max()+1)/2,b+(J.min()+J.max()+1)/2,g,z,a+I.min(),b+J.min(),a+I.max()+1,b+J.max()+1
def temple(n,side,w,c=MARB,depth=2,deep=0): # porch with columns and a gable in the middle of one side
    if n not in FOOT: print('no',n); return
    cx,cy,g,z,x0,y0,x1,y1=mid(n); cx,cy=int(cx),int(cy); m,a0,b0=FOOT[n][:3]; ew=side in'EW'; o=cy if ew else cx
    line=m[:,cy-b0] if ew else m[cx-a0]; I=np.nonzero(line)[0]; e=(a0 if ew else b0)+(I.max()+1 if side in'EN' else I.min()-1); s=1 if side in'EN' else -1; h=min(z-g,14)
    for d in range(-1,depth):
        for k in range(-w,w+1):
            i,j=(e+s*d,o+k) if ew else (o+k,e+s*d)
            if not(0<=i<NX and 0<=j<NY): continue
            t=g+h+1+max(0,(w-abs(k))//2)
            V[i,j,g+h-2:t]=c
            if d==depth-1: V[i,j,g:g+h-2]=c if k%2==w%2 else 0
            if d>=0: V[i,j,g-1]=c; V[i,j,g]=c
        for k in range(-w,w+1):
            i,j=(e+s*(depth+0),o+k) if ew else (o+k,e+s*depth)
            if 0<=i<NX and 0<=j<NY: V[i,j,L[i,j]-1:g]=STEP
for n,s,w in(('Supreme Court of the United States','W',7),('United States National Archives','S',9),('United States National Archives','N',9),('National Gallery of Art','S',7),('National Gallery of Art','N',7),('National Museum of Natural History','S',7),('United States Department of the Treasury','W',6),('United States Department of the Treasury','S',5),('Library of Congress, Thomas Jefferson Building','W',8),('Jamie L. Whitten Building','N',5)): temple(n,s,w)
def crown(n,r,c,h=None,drum=4,lamp=None,at=None):
    if n not in FOOT: print('no',n); return
    cx,cy,g,z,*_=mid(n)
    if at: cx,cy=at
    cx,cy=round(cx-.5)+.5,round(cy-.5)+.5; h=h or int(r*1.7); put(disc(cx,cy,r+1),z-3,z+1,MARB2); put(disc(cx,cy,r+.3),z+1,z+drum,MARB2); q=disc(cx,cy,r+.3)&~disc(cx,cy,r-.8)&((xi+yi)%2==0); put(q,z+2,z+drum-1,WARM); dome(cx,cy,r,z+drum,h,c)
    if lamp: i,j=int(cx),int(cy); V[i-1:i+2,j-1:j+2,z+drum+h-2:z+drum+h]=c; V[i,j,z+drum+h:z+drum+h+3]=lamp
crown('National Museum of Natural History',6.5,GREENC,lamp=MARB); crown('National Gallery of Art',5.5,C(503),h=6,drum=3); crown('Library of Congress, Thomas Jefferson Building',5.5,GREENC,drum=5,lamp=GOLD)
if 'Conservatory' in FOOT: crown('Conservatory',5,C(323,.35,'#bfe6ee'),h=8,drum=4)
# Smithsonian Castle: towers
cx,cy,g,z,x0,y0,x1,y1=mid('Smithsonian Institution Building'); BR=C([216,335]); BR2=C(216); cx,cy=int(cx),int(cy)
for i,j,r,h in((cx-3,cy+4,1,26),(cx+2,cy+4,1,22),(cx+1,cy-5,2,17),(x0+3,cy,1,18),(x1-4,cy,1,16),(cx-9,cy+3,1,17),(cx+9,cy+3,1,15),(cx+9,cy-3,1,19)):
    box(i-r,j-r,i+r+1,j+r+1,L[i,j]-1,g+h,BR); V[i,j-r,g+h-3]=V[i,j+r,g+h-3]=WARM
    for k in range(r+1): box(i-r+k,j-r+k,i+r+1-k,j+r+1-k,g+h+2*k,g+h+2*k+2,BR2)
# African American museum: three bronze crowns, wider towards the top
x,y=523,395; g=int(np.median(L[x-8:x+9,y-8:y+9])); q=(abs(X-x-.5)<12)&(abs(Y-y-.5)<12); clear(q,g); box(x-6,y-6,x+7,y+7,L[x-6:x+7,y-6:y+7].min()-1,g+3,WARM); box(x-5,y-5,x+6,y+6,g,g+22,DARK); BRZ=C([84,509],.11,'#b0763c')
for t in range(3):
    k0,n=U(g+3+t*6),U(g+9+t*6)-U(g+3+t*6)
    for k in range(n): r=8+3*k//n; A[x-r:x+r+1,y-r:y+r+1,k0+k]=BRZ # layers
box(x-7,y-7,x+8,y+8,g+21,g+22,DARK)
# Old Post Office
cx,cy=[int(v) for v in cell(-77.02748,38.89428)]; g=int(L[cx,cy]); S=STONE; S2=C(7)
box(cx-2,cy-2,cx+3,cy+3,g-1,g+42,S)
for zz in range(6,40,5):
    for d in(-1,1): V[cx+d,cy-2,g+zz]=V[cx+d,cy+2,g+zz]=V[cx-2,cy+d,g+zz]=V[cx+2,cy+d,g+zz]=WARM
V[cx-1:cx+2,cy-2,g+36:g+39]=V[cx-1:cx+2,cy+2,g+36:g+39]=C(18,.8,'#fff3cf')
for k in range(5): r=2-(k+1)//2 if k<4 else 0; box(cx-r,cy-r,cx+r+1,cy+r+1,g+42+3*k,g+45+3*k,S2)
flag(cx,cy,g+57,5)
# Union Station: the great hall
cx,cy,g,z,x0,y0,x1,y1=mid('Washington Union Station'); cx=int(cx)
k0=U(z-2)
for k in range(U(z+5)-k0): w=min(7,int(8*math.sqrt(1-(k*.8/7.5)**2))); A[cx-16:cx+17,y0+11-w:y0+11+w,k0+k]=STEEL # layers
for i in range(cx-6,cx+7,4): box(i,y0-1,i+1,y0+1,L[i,y0-1]-1,z+1,MARB); V[i,y0-1,z+1:z+3]=MARB
# Second World War memorial: pillars around the pool
cx,cy=cell(-77.04049,38.88944)
for k in range(56):
    a=k/56*2*math.pi; i,j=int(cx+13*math.cos(a)),int(cy+17*math.sin(a))
    if abs(math.cos(a))>.93 : continue
    V[i,j,L[i,j]-1:L[i,j]+4]=STONE; busy[i,j]=True
for s in(-1,1): i,j=int(cx),int(cy+s*17); q=L[i,j]; box(i-2,j-2,i+3,j+3,q-1,q+7,STONE); box(i-1,j-2,i+2,j+3,q,q+5,0); box(i-2,j-1,i+3,j+2,q,q+5,0); bmask[i-2:i+3,j-2:j+3]=True
for a in np.linspace(0,2*math.pi,14)[:-1]: i,j=int(cx+4*math.cos(a)),int(cy+7*math.sin(a)); V[i,j,L[i,j]:L[i,j]+3]=C(15,.3,'#dff4ff')
# Vietnam wall, a black V; Martin Luther King
W_=paint([[cell(-77.04865,38.89112),cell(-77.04771,38.89136),cell(-77.04688,38.89098)]],line=1,width=1)
for i,j in zip(*np.nonzero(W_&~water)): V[i,j,L[i,j]-1:L[i,j]+1]=DARK; busy[i,j]=True
i,j=[int(v) for v in cell(-77.04425,38.88625)]; box(i-1,j-1,i+2,j+2,L[i,j]-1,L[i,j]+6,MARB); busy[i-3:i+4,j-3:j+4]=True
# the National Christmas Tree on the Ellipse
i,j=[int(v) for v in cell(-77.03655,38.89515)]; g=int(L[i,j]); XT=(i,j); TG=C(2); LI=[C(4,.9,'#ff5050',fx='pulse'),C(14,.9,'#ffd84a',fx='pulse'),C(321,.9,'#58b8ff',fx='pulse')]
V[i-6:i+7,j-6:j+7,g:]=0
box(i-1,j-1,i+2,j+2,g-1,g+2,C(70))
k0=U(g+2)
for k in range(U(g+18)-k0): # layers
    r=5.3*(1-k*.8/17)+.4*(k%4==0<k); m=disc(i+.5,j+.5,max(r,.8)); putl(m,k0+k,k0+k+1,TG)
    if k%4!=3: q=m&~disc(i+.5,j+.5,max(r-1.1,0))&((xi*3+yi*5+k)%3==0); a=A[:,:,k0+k]; a[q]=np.asarray(LI,np.uint8)[(xi+yi+k)%3][q]
V[i,j,g+18:g+20]=C(226,1,'#fff0a0')
bmask|=disc(i+.5,j+.5,7)
busy|=inb('monument',14)|inb('lincoln',14)|inb('jefferson',13)|inb('white',11,8)|terr
# fountains
for lo_,la_ in((-77.03654,38.89868),(-77.03655,38.89648),(-77.01245,38.8897),(-77.02297,38.88815)):
    i,j=[int(v) for v in cell(lo_,la_)]
    if not V[i,j,L[i,j]:L[i,j]+4].any(): V[i,j,L[i,j]:L[i,j]+4]=C(15,.3,'#dff4ff')
print('marks',round(time.time()-T0,1),'s, tops',TOPM,TOPC)
