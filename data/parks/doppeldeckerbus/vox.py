# A red double-decker bus at scale 1:10: one cell is 8 cm of the real bus. Writes the voxels (v.raw), where slopes may be (s.raw) and the colours (meta.json).
# A voxel is a cube, one block high. Here l runs from the radiator to the rear, w across (0 to 30, the mudguards and mirrors stick out), z up.
# At the end l becomes y and w becomes x: the bus looks to the front like all builds, and the usual view from the front right shows its radiator and its left side.
import numpy as np, json
NL,NW,NZ,O=101,34,58,2; V=np.zeros((NL,NW,NZ),np.uint8); S=np.zeros(V.shape,np.uint8); PAL=[None]
def C(c,glow=0,fx=None,light=None):
    k=dict(color=c)
    if glow:k['glow']=glow
    if fx:k['effect']=fx
    if light:k['glowColor']=light
    if k not in PAL:PAL.append(k)
    return PAL.index(k)
L,W,Z=np.meshgrid(np.arange(NL)+.5,np.arange(NW)+.5-O,np.arange(NZ)+.5,indexing='ij'); A=abs(W-15) # A: distance from the middle
RED=C('#ec111c'); RED2=C('#a50d16'); MAROON=C('#4d0f16'); WHITE=C('#f6f3ea'); NAVY=C('#1d2a63'); BLACK=C('#17171c'); TYRE=C('#1f2024'); SILVER=C('#c3c8ce'); STEEL=C('#7d848c'); CREAM=C('#f3dfb0',.35); FLOOR=C('#6b5a48'); SEAT=C('#5b2430'); SEAT2=C('#7c3340'); GREY=C('#3a3d44'); YELLOW=C('#f2c321')
LAMP=C('#fff0b8',1); WARM=C('#ffc861',1); INDI=C('#ff8a12',.9); TAIL=C('#ff2a1e',.9); TEXT=C('#fff6dc',1)
def put(m,c): V[m]=c
def box(l0,l1,w0,w1,z0,z1): return (L>l0)&(L<l1)&(W>w0)&(W<w1)&(Z>z0)&(Z<z1)
def grow(m): # neighbours along the three axes
    p=np.pad(m,1); return (p[2:,1:-1,1:-1]|p[:-2,1:-1,1:-1]|p[1:-1,2:,1:-1]|p[1:-1,:-2,1:-1]|p[1:-1,1:-1,2:]|p[1:-1,1:-1,:-2])
F=lambda z0,z1:(Z>z0)&(Z<z1)
# ---- the body: a rounded rectangle at each height
Q=[22,35,48,61,74,87]; END=99 # where the pillars begin; each is two wide
def face(k): # where the front is at height k
    return 10 if k<20 else 10+(k-20)*.28 if k<31 else 9 if k<44 else 9+(k-43)*.4 if k<52 else [13,14,16,19][min(k-52,3)]
INSET={52:0,53:1,54:2,55:4}
def plan(d=0,r=3.6): # what lies at least d inside the outer wall
    m=np.zeros(V.shape,bool)
    for k in range(5,56):
        i=INSET.get(k,0); a,b=round(face(k))+d,END-(i if k>52 else 0)-d; h=15-i-d; q=max(r-d,.6); l,w=L[:,:,k],A[:,:,k]
        u=np.maximum(np.maximum(a+q-l,l-(b-q)),0); v=np.maximum(w-(h-q),0); m[:,:,k]=np.hypot(u,v)<q
    return m
P0,P1,P2=plan(),plan(1),plan(2); skin=P0&~P1; wall=P0&~P2
put(wall&(Z<54),RED); put(P0&(Z>54),RED); put(P0&(Z>53.9),RED); put(plan(6)&F(54,55),CREAM); put(P0&~plan(4)&F(51,54),RED); S[P0&(Z>52)]=1
# floors: two layers each, reaching into the walls
put(P1&F(8,9),FLOOR); put(P1&F(7,8),GREY); put(box(9,97,6,24,5,7),GREY); put(P1&F(33,34),CREAM); put(P1&F(34,35),FLOOR); put(P1&F(31,33)&(L<14),RED2)
# ---- openings
def cut(m,frame=0): # an opening in the wall, with a frame around it
    m=m&(V>0)
    if frame: put(grow(m)&wall&~m,frame) # two thick, so that it holds on a leaning front
    V[m]=0
side=(A>13)&(A<15); sides=P0&(A>12.9)
for a,b in zip([15.5]+[q+2 for q in Q],Q+[96]): a=16 if a<16 else a; cut(sides&(L>a)&(L<b)&F(20,33 if a>16 else 31),BLACK if a==16 else 0); cut(sides&(L>a)&(L<b)&F(42,51))
nose=np.zeros(V.shape,bool)
for k in range(20,52): nose[:,:,k]=L[:,:,k]<round(face(k))+2.2
cut(nose&(A>1)&(A<11)&F(21,30)&P0,BLACK); cut(nose&(A>1)&(A<11)&F(45,51)&P0,BLACK)
back=wall&(L>96); cut(back&(A<8)&F(22,31),BLACK); cut(back&(A>1)&(A<11)&F(44,51),BLACK)
# ---- the band between the decks
outer=np.zeros(V.shape,bool); outer[skin]=1
put(outer&(F(33,34)|F(41,42)),WHITE)
FONT=dict(G='.###|#...|#.##|#..#|.##.',L='#...|#...|#...|#...|####',O='.##.|#..#|#..#|#..#|.##.',W='#...#|#...#|#.#.#|##.##|#...#',T='#####|..#..|..#..|..#..|..#..',N='#..#|##.#|####|#.##|#..#')
SMALL=dict(G='###|#..|#.#|#.#|###',L='#.|#.|#.|#.|##',O='###|#.#|#.#|#.#|###',W='#...#|#...#|#.#.#|##.##|#...#',**{'1':'.#.|##.|.#.|.#.|###','0':'###|#.#|#.#|#.#|###'})
def word(t,font): r=[font[c].split('|') for c in t]; return ['.'.join(g[k] for g in r) for k in range(5)]
def draw(art,where,l,z,c,mirror=False): # art from top to bottom, on the outermost voxels of one side; l counts to the rear
    n=len(art[0])
    for j,row in enumerate(art):
        for i,ch in enumerate(row):
            if ch in '. ': continue
            where(l+(n-1-i if mirror else i),z+len(art)-1-j,c[ch] if isinstance(c,dict) else c)
def left(l,z,c): V[l,O+29,z]=c
def right(l,z,c): V[l,O,z]=c
def front(w,z,c,l=8): V[l,O+w,z]=c
SCRIPT=['#....#.......#.........','###.##.#.##.##.##.#.##.','#.#.#..#.#..#..#..#.#..']
for fn,m in((left,False),(right,True)):
    draw(word('GLOWTOWN',FONT),fn,42 if not m else 24,35,NAVY,m); draw(SCRIPT,fn,14 if not m else 70,36,WHITE,m); draw(['##.###.#','#.##.###'],fn,88 if not m else 14,36,WHITE,m)
GLASS=C('#a9c4cf',.3,light='#ffcf7a'); put((A>13)&(A<14)&(L>16)&(L<96)&F(42,48)&(V==0),GLASS) # behind the skyline, so that one does not see that of the other side; above it one can look through
# skyline on the lower part of the upper windows: towers, a dome, a bridge, a big wheel. N navy, W white, R red
SKY=['......................N...............W.................................R.................................',
     '..........N...........N..............WW.................................R...........NNN...................',
     '..........N...........N....W.........WR.....N.......N..R...............RRR.........N.N.N........W.........',
     '...N......N.....NNN...N...WWW.......WWR....NNN.....NNN.R.........R.....RWR.....R..NN.N.NN......WW....N....',
     '..NNN...NNN....NNNNN..N..WWWWW..W...WRR...NNWNNW.WNNWNNR.R.......R..R..RRR...RRR..NNNNNNN..W..WWW...NNN...',
     '.NNNNN.NNNNNN..N.N.N.NNN.NWNWN.WWW..WRR.R..NNNN.W.NNNN.RRRR.R.R.RRR.R..RRR.R.RRRR.NN.N.NN.WWW.WWWN.NNNNN.N',
     'NNNNNNNNNNNNNNNN.N.NNNNNNWNWNWNWWWWWWRRRRWWWNNWWWWWNNWWRRRRRRRRRRRRRRRRRRRRRRRRRR.N.N.N.WWWWWWWNNNNNNNNNNN']
SKY=[r[:79] for r in SKY]
for fn,m in((left,False),(right,True)): draw(SKY,fn,17,42,dict(N=NAVY,W=WHITE,R=RED),m)
# destination box and two flags at the front, one voxel in front of the band
put(box(8,9,6,24,31,44),BLACK); draw(word('10',SMALL),front,11,38,TEXT); draw(word('GLOW',SMALL),front,7,32,TEXT)
JACK=['WNWRWNW','NWWRWWN','NNWRWNN','WWWRWWW','RRRRRRR','WWWRWWW','NNWRWNN','NWWRWWN','WNWRWNW']
for w in(-1,24): draw(JACK,front,w,33,dict(N=NAVY,W=WHITE,R=RED))
put(box(9,10,0,30,33,42)&(V==0),RED)
put(box(END-1,END,9,21,33,42),BLACK)
draw(word('10',SMALL),lambda w,z,c:front(w,z,c,END-1),11,35,TEXT,True)
# ---- the side panels: doors with seams and hinges, a waist rail and a skirt
rail=outer&(L>21)
for q in Q:
    for s in(q+1,q+9): put(rail&(L>s)&(L<s+1)&F(8,19)&(A>14)&(L<96),RED2); 
    put(rail&(L>q+1)&(L<q+10)&F(7,8)&(A>14)&(L<96),RED2)
    for h in(10,16): put(rail&(L>q+1)&(L<q+4)&F(h,h+1)&(A>14)&(L<96),SILVER)
put(outer&(L>23)&F(5,6),RED2)
# ---- bonnet and radiator
bon=box(1,12,8,22,7,18)&~((Z>17)&(A>6)); put(bon&~(box(3,14,10,20,8,16)),RED); S[bon&(Z>16)]=1
put(bon&(A>6)&(L>4)&(L<9.5)&F(11,15)&((L-.5)%2<.1),RED2)
rad=box(0,2,8,22,4,20)&~((Z>19)&(A>6)); put(rad,SILVER); put(box(0,1,10,20,6,18),STEEL); put(box(0,1,10,20,6,18)&((W-.5)%2<.1),BLACK); put(box(0,2,14,16,20,21),SILVER); put(box(0,1,10,20,4,6),BLACK); draw(['##.#.###'],lambda w,z,c:front(w,z,c,0),11,5,WHITE)
# the shelf behind the windscreen
put(P1&F(18,20)&(L<15),RED2)
# ---- wheels, their arches, axles
def disc(l,r): return np.hypot(L-l,Z-6.5)<r
FW,RW=15.5,80.5
arc=np.where(L<FW,5+10*np.sqrt(np.clip(1-((FW-L)/14)**2,0,1)),0)
guard=((A>7)&(A<16)&(L>2)&(L<FW)&(Z>5)&(Z<arc)&~disc(FW,6.9))|((A>8)&(A<16)&disc(FW,8.6)&~disc(FW,6.9)&(L>FW-1)&(Z>5))
well=(A>9)&(A<16)&disc(FW,7)
put(well,0); put(box(3,23,8,9,5,14)&(V==0),BLACK); put((A>8)&(A<9)&(L>4)&(L<22)&(Z>5)&(Z<arc)&(V==0),BLACK); put((A>8)&(A<9)&disc(FW,8)&(Z>5),BLACK)
put(guard,MAROON); S[guard&(L<FW)&(A>8)]=1
rear=(A>9)&(A<15)&disc(RW,8.4); put(rear&disc(RW,7),0); put(rear&~disc(RW,7)&(Z>5),BLACK); put((A>9)&(A<10)&disc(RW,8.4)&(Z>5),BLACK)
for c in(FW,RW):
    t=(A>10)&(A<15); put(t&disc(c,6.6),TYRE); put(t&disc(c,4.7)&(A>13),RED); put(t&disc(c,3.6)&(A>13),SILVER); put((A>14)&(A<15)&disc(c,1.6),STEEL)
    put(box(c-1.5,c+1.5,3,27,6,7),GREY)  # the axle reaches into the wheels
    put(box(c-1.5,c+1.5,5,25,5,6),GREY)
# ---- lamps
for w in(4.5,25.5):
    d=np.hypot(W-w,Z-13.5); put((d<2.7)&(L>2)&(L<4),SILVER); put((d<2.7)&(L>1)&(L<2),SILVER); put((d<1.9)&(L>1)&(L<2),LAMP); put((d<1.9)&(L>2)&(L<3),LAMP); put(box(2,4,w-1,w+1,7,11)&(V==0),BLACK)
for w in(1,27): put(box(9,11,w,w+2,16,18),INDI)
for k in(-1,30): put(box(12,14,min(k,29),max(k+1,1),17,18),INDI) # on the side
for w in(1,27): put(box(END-2,END,w,w+2,12,15),TAIL); put(box(END-2,END,w,w+2,15,16),INDI)
put(box(END-1,END,11,19,9,11),YELLOW); put(box(END-1,END,12,18,10,11)&((W-.5)%2<.1),BLACK)
# mirrors: the arm goes through the pillar
for a,b,m in((-2,3,-2),(27,32,30)): put(box(14,15,a,b,27,28),BLACK); put(box(14,15,m,m+2,23,27),SILVER)
# ---- inside: benches, lights, passengers, a driver
def bench(b,z,w0=3,w1=27,top=8):
    put(box(b-7,b,w0,w1,z+3,z+5),SEAT2); put(box(b-7,b-6,w0,w1,z,z+3),SEAT); put(box(b-2,b,w0,w1,z,z+5+top),SEAT)
def person(b,w,z,shirt,hair,trousers,skin,kid=0,cap=0,long=0): # b: where the backrest ends, z: the seat
    t=5 if kid else 7; h=3 if kid else 4; s=2 if kid else 3; l=b-2; n=1.5 if kid else 2
    put(box(l-3,l,w-s,w+s,z,z+t),shirt); put(box(l-7,l-3,w-s+1,w+s-1,z,z+2),trousers); put(box(l-7,l-5,w-s+1,w+s-1,z-5,z),trousers); put(box(l-6,l-3,w-s,w-s+1,z+2,z+4),shirt); put(box(l-6,l-3,w+s-1,w+s,z+2,z+4),shirt); put(box(l-7,l-6,w-s,w+s,z+2,z+3),skin)
    k=z+t; put(box(l-4,l,w-n,w+n,k,k+h),skin); put(box(l-1,l,w-n,w+n,k-(3 if long else 0),k+h),hair); put(box(l-2,l,w-n,w+n,k+1,k+h),hair); put(box(l-4,l,w-n,w+n,k+h-1,k+h+1),hair)
    if cap: put(box(l-5,l,w-n,w+n,k+h-1,k+h),cap); put(box(l-4,l,w-n,w+n,k+h,k+h+1),cap)
    for e in((-1.5,1.5) if not kid else(-1,1)): put((abs(W-(w+e))<.4)&(L>l-4)&(L<l-3)&F(k+1,k+2),BLACK)
B=[q for q in Q[1:]]+[96]
for b in B: bench(b,9)
for b in B: bench(b,35,top=5,w0=3,w1=12); bench(b,35,top=5,w0=18,w1=27)
K=dict(cream=C('#e9dfcd'),teal=C('#1f9a98'),pink=C('#e56a9a'),green=C('#3f9a4a'),blue=C('#2f66c4'),orange=C('#ee7a22'),jean=C('#2f4470'),dark=C('#33333c'),brown=C('#5a3620'),blond=C('#e0b04a'),ginger=C('#b5521d'),s1=C('#f0bf95'),s2=C('#a86b42'),s3=C('#6e4327'),violet=C('#7a4bb0'))
def P(b,w,z,a,h,t,s,**k): person(b,w,z,K[a],K[h],K[t],K[s],**{n:K[v] if n=='cap' else v for n,v in k.items()})
P(35,23,14,'cream','dark','jean','s1',long=1); P(35,15,14,'teal','brown','dark','s2'); P(35,7,14,'orange','ginger','jean','s1')
P(48,23,14,'pink','blond','jean','s1',long=1); P(48,17,14,'green','dark','dark','s3',kid=1,cap='orange'); P(48,8,14,'cream','brown','dark','s2')
P(61,23,14,'blue','dark','dark','s3'); P(61,11,14,'violet','ginger','jean','s1',long=1)
P(74,22,14,'orange','brown','jean','s2',kid=1); P(74,7,14,'teal','blond','dark','s1',long=1)
P(96,21,14,'green','brown','jean','s1',cap='blue')
bench(23,9,6,13); person(23,9,14,NAVY,K['brown'],K['dark'],K['s1'],cap=NAVY)
draw(['.####.','##..##','##..##','.####.'],lambda w,z,c:front(w,z,c,14),6,20,BLACK)
for a,b in zip([15]+Q,[q for q in Q]+[96]):
    m=(a+b)//2+1; put(box(m-2,m+2,12,18,32,33),WARM); put(box(m-1,m+1,12,18,53,54),WARM)
for q in Q: # lamps on the inner side of the pillars, where one sees them from outside
    for z in(26,46): put((A>12)&(A<14)&(L>q)&(L<q+2)&F(z,z+2),WARM)
# ---- done: turn it, so that it looks to the front
n=int((V>0).sum()); V=V.transpose(1,0,2); S=S.transpose(1,0,2); q=np.nonzero(V); s=tuple(slice(int(a.min()),int(a.max())+1) for a in q); V=V[s].copy(); S=S[s].copy()
print('voxels',n,'colours',len(PAL)-1,'size',V.shape); np.save('v.npy',V); V.transpose(2,1,0).tofile('v.raw'); S.transpose(2,1,0).tofile('s.raw'); json.dump(dict(dim=V.shape,pal=PAL,fix=[]),open('meta.json','w'))
