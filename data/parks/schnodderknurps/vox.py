# Schnodderknurps, the ugliest figure that 10,000 bricks can make. Writes the voxels (v.raw), the special bricks and the colours (meta.json).
# x: right, y: back (the figure looks to y = 0), z: up. A voxel is a cube, one block high. Lengths are in units of 1/Q cells: Q makes the whole figure larger or smaller.
import numpy as np, json, math
Q=.88; NX,NY,NZ=78,57,76; I=lambda v:int(v*Q); V=np.zeros((NX,NY,NZ),np.uint8); PAL=[None]; FIX=[]
def C(c,glow=0,fx=None):
    k=dict(color=c)
    if glow:k['glow']=glow
    if fx:k['effect']=fx
    if k not in PAL:PAL.append(k)
    return PAL.index(k)
X,Y,Z=np.meshgrid(*[(np.arange(n)+.5)/Q for n in(NX,NY,NZ)],indexing='ij')
def noise(s,seed): # smooth, 0 to 1
    r=np.random.default_rng(seed).random([int(n/Q/s)+3 for n in(NX,NY,NZ)]); J=[(a/s).astype(int) for a in(X,Y,Z)]; F=[a/s-i for a,i in zip((X,Y,Z),J)]; F=[f*f*(3-2*f) for f in F]; o=0
    for a in(0,1):
        for b in(0,1):
            for c in(0,1): o=o+r[J[0]+a,J[1]+b,J[2]+c]*(F[0] if a else 1-F[0])*(F[1] if b else 1-F[1])*(F[2] if c else 1-F[2])
    return o
LUMP=noise(5,3)-.5; BLOT=noise(6.5,8); BLOT2=noise(4.5,21)
# ---- colours
SNOT=C('#7fae2e'); SNOT2=C('#97bd3c'); SNOT3=C('#62902a'); MUST=C('#c9a227'); SALM=C('#ee8c78'); SALM2=C('#dd6f62'); PURP=C('#6d4468'); PURP2=C('#8a5a80'); BROWN=C('#6a4528'); DBROWN=C('#3f2817')
MAW=C('#2a0614'); TONGUE=C('#e0558a'); TONGUE2=C('#b83a72'); TOOTH=C('#f7e36c'); TOOTH2=C('#e3b732'); ROT=C('#6b5a2a'); WHITE=C('#f4efdc'); VEIN=C('#e0352f'); BLACK=C('#15131a'); PLAST=C('#efc39a'); PLAST2=C('#c99468')
SLIME=C('#8dff2a',1,'pulse'); PIMP=C('#ff4630',1,'pulse'); PUS=C('#fff27a',1,'pulse'); IRIS=C('#ffb300',.6); IRIS2=C('#22b8e8',.6); IRIS3=C('#ff4fd0',.7,'blink'); NOSE=C('#e0524c'); NOSE2=C('#c43c44'); WAX=C('#ff9a1f',.8,'flicker'); POM=C('#ff5ad0',1,'rainbow')
HAT=C('#19a7a0'); HAT2=C('#f0641e'); PANTS=C('#8c3f7d'); PANTS2=C('#e07b1a'); PATCH=C('#3b7fc4'); PATCH2=C('#d8d23a'); THREAD=C('#f4f0e0'); BOOT=C('#7b4a2c'); SOLE=C('#2c2a30'); SOCK=C('#d83c4a'); SOCK2=C('#e9e4d0'); NAIL=C('#cfc060'); FLY=C('#23222c'); WING=C('#bfe6f2',.5)
def skin(): c=np.full(V.shape,SNOT,np.uint8); c[BLOT>.6]=SNOT2; c[BLOT<.36]=SNOT3; c[BLOT2>.74]=MUST; return c
SKIN=skin()
# ---- shapes. Whatever comes later paints over what was there before.
def put(m,c): V[m]=c[m] if isinstance(c,np.ndarray) else c
def ell(x,y,z,a,b,c,l=0,turn=0): # turn: tilt in the picture plane, in degrees
    u,w=X-x,Z-z; t=math.radians(turn); u,w=u*math.cos(t)+w*math.sin(t),w*math.cos(t)-u*math.sin(t)
    return np.sqrt((u/a)**2+((Y-y)/b)**2+(w/c)**2)<1+l*LUMP
def cap(P,R,l=0): # a tube through points, with a radius at each
    m=np.zeros(V.shape,bool)
    for p,q,r,s in zip(P,P[1:],R,R[1:]):
        p,q=np.array(p,float),np.array(q,float); d=q-p; t=np.clip(((X-p[0])*d[0]+(Y-p[1])*d[1]+(Z-p[2])*d[2])/(d@d),0,1); m|=np.sqrt((X-p[0]-t*d[0])**2+(Y-p[1]-t*d[1])**2+(Z-p[2]-t*d[2])**2)<r+(s-r)*t+l*LUMP
    return m
def front(x,z): # the first voxel seen from the front
    q=np.nonzero(V[I(x),:,I(z)])[0]; return int(q[0])/Q if len(q) else None
def wart(x,z,r=1.6,c=SALM2,tip=PIMP): # on whatever is there, seen from the front
    y=front(x,z)
    if y is None: print('no wart',x,z); return
    put(ell(x,y+.4,z,r,r*.95,r),c); y=front(x,z); w=.8 if r<1.8 else 1.1; put((abs(X-x)<w)&(abs(Z-z)<w*.8)&(Y<y+1)&(Y>y-(.2 if r<1.8 else 1)),tip)
# ---- legs and feet: a long bare one with seven toes, a short one in a burst boot
put(cap([(31,37,14),(29,36,8),(28,36,3)],[6.2,4.4,4]),SKIN); put(cap([(52,37,14),(54,37,3)],[6,4.4]),SOCK)
put((abs(X-54)<9)&(Z<10)&(V==SOCK)&((Z*.5).astype(int)%2==0),SOCK2)
put(ell(26,31,1.5,9.5,10,5.2)&(Z>0),SKIN)
for i,(x,r) in enumerate([(11,2.5),(16.2,1.8),(20.4,1.5),(24.6,1.8),(28.7,1.4),(32.7,1.6),(37.2,2.2)]):
    y=18.5-(3.5-abs(i-2.5))*.9; put(cap([(x*.65+9,28,1.8),(x,y,1.4)],[r,r+.35]),SALM if i%2 else SKIN); put((abs(X-x)<r*.62)&(Y>y-r-.6)&(Y<y+.5)&(Z>1.4+r*.45)&(V>0)&(Z<6),NAIL)
put(ell(55,31,1.8,6.6,11,4.6),BOOT); put(cap([(54.5,37,3),(54.5,37,7.6)],[5.6,5.9]),BOOT); put((abs(X-55)<7.2)&(Y>19.4)&(Y<43)&(Z<1)&ell(55,31,1,7.2,12,9),SOLE)
put(cap([(56,24,2.6),(56.5,18.6,3)],[2.7,2.7]),SALM); put((abs(X-56.5)<1.7)&(Y<18.4)&(Z>3.6)&(V==SALM),NAIL); put(cap([(52,24,2.6),(51.7,19.6,2.4)],[1.8,1.8]),SKIN)
# ---- belly and trousers
put(ell(41,38,24,17.5,14,14,.28)|ell(33,36,21,12,13,9,.2)|ell(52,38,30,11,11,8,.2),SKIN)
pants=(ell(41,38,17,17.6,13.6,10.5)|cap([(31.5,37.5,16),(29.5,36.5,9)],[8.2,6.8])|cap([(52,38,16),(54,37.5,10.5)],[7.8,6.6]))&(Z<20.5+(X-41)*.13+1.2*np.sin(X*.7))&(Z>8.2+1.3*np.sin(X*1.3+Y))
chk=np.full(V.shape,PANTS,np.uint8); chk[((X/4).astype(int)+(Z/3).astype(int)+(Y/4).astype(int))%3==0]=PANTS2; put(pants,chk)
def patch(x0,x1,z0,z1,c,back=False,seam=THREAD):
    x0,x1,z0,z1=map(I,(x0,x1,z0,z1))
    for x in range(x0,x1):
        for k in range(z0,z1):
            q=np.nonzero(V[x,:,k])[0]
            if len(q): j=q[-1 if back else 0]; e=x in(x0,x1-1) or k<z0+1 or k>=z1-1; V[x,j,k]=seam if e and (x+k)%2==0 else c
patch(24,31,11,16,PATCH); patch(48,54,13,18,PATCH2,seam=VEIN); patch(33,43,11,17.5,PATCH2,True,VEIN); patch(48,54,14,18,PATCH,True)
put(ell(38,24.2,22.6,16.5,10.5,9.5,.25)|ell(43,26,26,14,10,7,.2),SKIN) # the belly hangs over them
m=ell(38,17,22,9.5,7,7)&(V>0); V[m&(np.isin(V,[SNOT,SNOT2,SNOT3,MUST]))]=np.where(BLOT2>.55,SALM2,SALM)[m&(np.isin(V,[SNOT,SNOT2,SNOT3,MUST]))]
# the belly button sticks out
y=front(38,20.5); put(ell(38,y+.3,20.5,2.7,2,2.4),SALM2); put(ell(38,y-1.2,20.5,1.4,1.4,1.2),PURP)
# one strap, from the front over the shoulder to the back
p=np.pad(V>0,1); m=(V>0)&~(p[1:-1,2:,1:-1]&p[1:-1,:-2,1:-1]&p[1:-1,1:-1,2:]); m&=(X>52.5+(Z-18)*.05)&(X<56+(Z-18)*.05)&(Z>18); f=(V>0).argmax(1)[:,None,:]/Q; b=(NY-(V[:,::-1]>0).argmax(1)[:,None,:])/Q; V[m&((Y<f+2.6)|(Y>b-2.6))]=PATCH2
y=front(54,21); put((np.hypot(X-54.5,Z-21)<1.7)&(Y>y-1)&(Y<y+2),THREAD); put((np.hypot(X-54.5,Z-21)<.8)&(Y>y-1)&(Y<y),BLACK)
# ---- arms: the right one of the picture is so long that it drags, the left one is short and waves
put(cap([(55,37,33),(68,35,30),(74,33,20),(71,30,9)],[5.4,4,3.4,3.6],1.4),SKIN); put(ell(70.5,28.5,6.5,6,5,4.8),SKIN)
for a,(x,y,z) in enumerate([(64.5,25,1.6),(68.5,22.5,1.3),(73,22.5,1.3),(77.5,26,1.6)]): put(cap([(70.5+(x-70.5)*.6,28,5),(x,y,z)],[2,1.7]),SALM if a%2 else SKIN); put((abs(X-x)<1.3)&(Y<y-.2)&(Y>y-2.2)&(Z<z+.9)&(V>0),NAIL)
put(cap([(27,36,32),(17,33,27),(11,30,30)],[4.8,3.6,3.1],1.2),SKIN); put(ell(10,28,32.5,4.2,3.4,3.6),SKIN)
for a,(x,y,z,r) in enumerate([(1.8,26,35.4,1.5),(6.2,27,41.6,1.5),(12.2,27,41.6,1.5),(17.4,26,37,1.5)]): put(cap([(10,28,33),(x,y,z)],[1.9,r]),SALM if a%2 else SKIN)
put(ell(6.2,27,42,1.9,1.9,1.3),PURP2)
# ---- the head: wide, dented and askew
head=ell(43,35,49,22,15.5,13,.2,-7)|ell(42,32.5,40.5,21,15.5,9.5,.2,4)|ell(29,34,55,11,12,9.5,.2)|ell(58,34,46,10,12,9,.2); put(head,SKIN)
# ears: a big one with wax and hair, a tiny one
e=ell(15.5,37,53,10,2.6,12,.15,18); put(e,SKIN); m=ell(15.5,34.5,53,6.6,2.2,8.6,0,18); put(m,SALM); put(ell(17.5,33.6,51,3,2.2,4),PURP); put(ell(17.5,33,48.5,1.9,2,1.7)|cap([(17,32.4,48),(16.6,32.4,44)],[1.1,.8]),WAX)
put(cap([(8,36.5,61),(4.5,36,65)],[1.3,.6]),DBROWN); put(ell(67.5,36,50,3.4,2.4,3.2),SALM)
# ---- mouth
xc=43; W=19.5
mid=36.9+.017*(X-xc)**2+(X-xc)*.10+.5*np.sin(X*.55); half=4.6*np.sqrt(np.clip(1-((X-xc)/W)**2,0,1))+.2*np.sin(X*.9)
mouth=(abs(X-xc)<W)&(abs(Z-mid)<half)&(Y<36); lip=(abs(X-xc)<W+1.6)&(abs(Z-mid)<half+1.5)&(Y<36)&~mouth
F=np.where((V>0).any(1),(V>0).argmax(1)/Q,999)[:,None,:]*np.ones((1,NY,1)) # how far away the front is
g=np.pad(V>0,1); lipz=lip&(Y<F+1.5)&(Y>F-1.6)&(F<999)
V[mouth&(Y<F+5)]=0; V[mouth&(Y>F+5)&(Y<F+7)&(V>0)]=MAW; V[lipz]=np.where(BLOT2>.5,SALM2,SALM)[lipz]
def tooth(x0,w,h,up,c=TOOTH,out=0): # up: grows from the lower lip
    for x in range(round(x0*Q),round((x0+w)*Q)):
        m=mid[x,0,0]*Q; n=half[x,0,0]*Q; f=round(F[x,0,int(m)]*Q); a=m-n; b=m+n; s=slice(f+1-out,f+3); l=(int(a)-1,round(a+h*Q)) if up else (round(b-h*Q),int(b)+2); V[x,s,l[0]:l[1]]=c
tooth(27,3,3.2,False); tooth(31,4,5,False,TOOTH2,1); tooth(36,2,2,False,ROT); tooth(43,4,4,False); tooth(48,3,2.8,False,TOOTH2); tooth(55,3,3.8,False)
tooth(29,3,3,True,TOOTH2); tooth(35,3,4.2,True,TOOTH,1); tooth(40,2,2,True,ROT); tooth(56,4,4.6,True,TOOTH,1)
f=int(F[I(49),0,I(35)]); put(cap([(48,f+5,35),(49,f-1,33.6),(50,f-3,30),(51,f-2.8,25)],[3,3.3,3.4,3])&~lipz,TONGUE); put(cap([(49,f-3.6,33.8),(50,f-5.8,30),(51,f-5.4,25.5)],[.9,.9,.8]),TONGUE2); put(ell(51.4,f-3.4,22.6,1.3,1.5,2),SLIME)
# ---- eyes: one bulges, one hangs, one sits on a stalk
put(ell(31,22,56.5,8.4,7,7.6),PURP2); eye=ell(31,18.5,56.5,7.2,7.4,7); put(eye,WHITE)
for a,l in((25,.9),(95,.8),(150,.95),(205,.8),(265,.9),(325,.8)): # veins
    t=math.radians(a); s=np.linspace(4.3,7.4,14)
    for r in s: put((abs(X-31-r*math.cos(t+.25*math.sin(r*2)))<.6)&(abs(Z-56.5-r*math.sin(t+.25*math.sin(r*2)))<.45)&eye&(Y<20),VEIN)
def pupil(x,z,r,p,c,y0=0):
    m=(np.hypot(X-x,Z-z)<r)&(V==WHITE); m&=Y<y0+20; m&=np.cumsum(V>0,1)<=1; V[m]=c; m=(np.hypot(X-x,Z-z)<p)&(V==c); V[m]=BLACK
pupil(32.8,55,4,2.2,IRIS)
put(ell(56,22.5,52.5,5.2,4.6,4.6),PURP); put(ell(56,20.4,51.6,4.2,4.2,4),WHITE); pupil(55.4,50,2.9,1.5,IRIS2,5); put(ell(56,20.4,52.3,5,5,4.6)&(Z>52.4-(X-56)*.28),PURP2); put(ell(57,20.5,47.6,4.4,3,1.4,0,-12),PURP)
put(cap([(51,31,60),(55,29,67),(60,27,71)],[2.4,1.7,1.7]),SKIN); put(ell(61,26,73.5,3.9,3.9,3.9),WHITE); pupil(61.6,73.4,2.5,1.3,IRIS3,10); put(ell(61,26.4,74.2,4.3,4.2,4)&(Z>75.6),SKIN)
# the eyebrow: only one, over both eyes
for u in range(I(21),I(63)):
    i=u/Q; z=63.6+.7*math.sin(i*.7) if i<39 else 62.6-(i-39)*.24+.6*math.sin(i*.8); y=14.6 if i<37 else 14.6+(i-37)*.35 if i<46 else 17.7; r=(1.9-.8*abs(i-40)/20)+(1 if u%4==1 else 0)
    put((abs(X*Q-u-.5)<.1)&(((Y-y)/2.3)**2+((Z-z)/r)**2<1),DBROWN if u%3 else BROWN); q=np.nonzero(V[u,I(y)+3:I(y)+13,I(z)])[0]
    if len(q): put((abs(X*Q-u-.5)<.1)&(abs(Z-z)<.8)&(Y>y)&(Y*Q<I(y)+3+q[0])&(V==0),DBROWN)
# ---- the nose: long, bent, with warts, and it runs
put(ell(44,18,50,6,6,5,.2)|cap([(45,20,53),(44.5,12.5,51),(41,7.5,46.8)],[4.6,4.4,5.2],1.4),NOSE); put(ell(45,12,55,2.6,2.6,1.6),NOSE2)
put(ell(36.8,8,45.4,3.4,3.8,3.2)|ell(45,8.4,45.2,3.8,4,3.4),NOSE2); put(ell(36.6,6,43,1.6,2.4,2)|ell(45,6.4,42.8,1.9,2.4,2),DBROWN)
put(cap([(45,6.4,43.4),(45.2,6.2,38),(45.6,6.2,32)],[1.6,1.1,1]),SLIME); put(ell(45.6,6.2,30.4,1.9,1.9,2.4),SLIME); put(cap([(36.6,6,43.4),(36.6,6,40)],[1.1,.9]),SLIME)
for a in(38,47): put((abs(X-a-.5)<.6)&(abs(Y-4.5)<.6)&(Z>40.6)&(Z<43.6),DBROWN)
wart(39,50,2,PURP2,PUS); wart(47,50,1.5,PURP)
# ---- warts and pimples
for x,z,r,c,t in((50,58.6,2.2,SALM2,PIMP),(43,60.5,1.6,MUST,PUS),(63.5,45,2.2,SALM2,PIMP),(24,46,2,SALM2,PUS),(62,53,1.4,PURP,PIMP),(30,33,1.8,SALM2,PIMP),(29,19,1.8,PURP,PIMP),(46,18,1.6,PURP2,PUS),(66,30.4,1.7,SALM2,PIMP),(73.4,17,1.6,PURP,PUS),(29,5.6,1.4,PURP,PIMP)): wart(x,z,r,c,t)
# ---- the back: warts, a plaster, a curly tail
def wartb(x,z,r,c,t):
    y=np.nonzero(V[I(x),:,I(z)])[0].max()/Q; put(ell(x,y+.6,z,r,r,r),c); y=np.nonzero(V[I(x),:,I(z)])[0].max()/Q+1/Q; put((abs(X-x)<1.1)&(abs(Z-z)<.8)&(Y>y)&(Y<y+1.7),t)
for w in((34,52,2.6,SALM2,PIMP),(50,56,2.2,PURP,PUS),(56,46,2.6,SALM2,PIMP),(38,42,2,MUST,PIMP),(46,32,2.4,PURP2,PUS),(34,29,2.2,SALM2,PIMP),(53,26,1.8,MUST,PIMP)): wartb(*w)
for a in(-1,1):
    for s in np.linspace(-5,5,40):
        for w in(-1,0,1):
            x=I(43+s+w*.5); k=I(49+a*s*.8-a*w*.6); q=np.nonzero(V[x,:,k])[0]; V[x,q.max(),k]=PLAST if abs(s)>1.6 else PLAST2
put(cap([(41,51,19),(42,56,19.5),(46,57.5,22),(44,57.5,25),(40.5,57.5,23.6),(41.5,58,21.6)],[1.7,1.4,1.3,1.2,1.1,.8]),SALM)
# ---- a sad paper hat, and three hairs. A fly sits on the longest one.
hat=np.zeros(V.shape,bool); bx,by,bz=39,33,61
for k in range(NZ):
    z=(k+.5)/Q-bz; h=17
    if -2<z<h: t=max(z,0)/h; r=6.6*(1-t)+.8; hat[:,:,k]=np.hypot(X[:,:,0]-(bx-3.4*t-5.5*max(0,t-.55)),Y[:,:,0]-by)<r
s=np.full(V.shape,HAT,np.uint8); s[((Z+X*.45)/3).astype(int)%2==0]=HAT2; put(hat&~((V>0)&(Z<bz-1)),s); put(ell(33.4,33,78.4,2.4,2.4,2.2),POM)
for p,r in(([(22,36,62),(18,37,68),(12,37,71)],[1.1,.9,.8]),([(25,38,63),(23,40,71)],[1,.8]),([(47,39,60),(48,42,69)],[1.1,.8]),([(66,37,52),(72,36,58),(77,34,66),(76,32,72)],[1.5,1.25,1.2,1.2])): put(cap(p,r),DBROWN)
put(ell(76,31,74,3,4.4,2.6),FLY); put(ell(74.1,27,75,1.5,1.5,1.5)|ell(77.9,27,75,1.5,1.5,1.5),VEIN); put(ell(71.8,32,78,4.2,2.2,1.3,0,-32)|ell(80.2,32,78,4.2,2.2,1.3,0,32),WING)
# ---- hollow
S=V>0; S[:,:,0]&=True
def shrink(m,n):
    for _ in range(n): p=np.pad(m,1,constant_values=False); p[:,:,0]=p[:,:,1]; q=p.copy(); [q.__iand__(np.roll(p,d,a)) for a in(0,1,2) for d in((1,-1) if a<2 else (1,-1,))]; m=q[1:-1,1:-1,1:-1]
    return m
inner=shrink(S,1); V[inner]=0; dull=np.array([c==0 or c<len(PAL) and 'glow' not in PAL[c] for c in range(256)])
for _ in range(2): # what is behind the surface has its colour, so that wide bricks fit
    W=V.copy()
    for a in(1,0,2):
        for d in(1,-1): n=np.roll(V,d,a); m=(W==0)&inner&(n>0)&dull[n]; W[m]=n[m]
    V=W
hollow=shrink(S,3); V[inner&(V==0)]=BROWN; V[hollow]=0
print('voxels',int((V>0).sum()),'colours',len(PAL)-1); q=np.nonzero(V); lo=[int(a.min()) for a in q]; hi=[int(a.max())+1 for a in q]; print('box',lo,hi)
V=V[tuple(slice(a,b) for a,b in zip(lo,hi))][::-1].copy(); np.save('v.npy',V) # mirrored: pictures are taken from the right, and there the bulging eye looks best
# ---- bricks of their own shape on top of what is flat there: blunt warts and stubble
FREE=255; rng=np.random.default_rng(5); on=[SNOT,SNOT2,SNOT3,MUST,SALM,SALM2]; ntop=[0,0]
def fits(x,y,z,w,d,h): return x+w<=V.shape[0] and y+d<=V.shape[1] and z+h<=V.shape[2] and not V[x:x+w,y:y+d,z:z+h].any() and np.isin(V[x:x+w,y:y+d,z-1],on).all()
def fix(brick,x,y,z,w,d,h,c): FIX.append(dict(brick=brick,x=x,y=y,z=z,w=w,d=d,h=h,c=c)); V[x:x+w,y:y+d,z:z+h]=FREE
for x,y,z in rng.permutation(np.argwhere((V[:,:,:-1]>0)&(V[:,:,1:]==0))): # argwhere gives the voxel under the brick
    z+=1; far=lambda r:all(abs(f['x']-x)+abs(f['y']-y)+abs(f['z']-z)>r for f in FIX)
    if ntop[0]<26 and fits(x,y,z,2,2,1) and far(6): fix('dome-2x2',int(x),int(y),int(z),2,2,1,[PIMP,SALM2,PURP2,PUS,PURP][ntop[0]%5]); ntop[0]+=1
    elif ntop[1]<60 and z>42*Q and fits(x,y,z,1,1,1) and far(2.5): fix('cone-1x1',int(x),int(y),int(z),1,1,1,DBROWN); ntop[1]+=1
print('special',ntop); V.transpose(2,1,0).tofile('v.raw'); json.dump(dict(dim=V.shape,pal=PAL,fix=FIX),open('meta.json','w'))
