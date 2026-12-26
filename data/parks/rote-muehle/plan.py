# The plan in metres (x: to the right, y: to the back, h: up from the ground; 0,0 is the middle of the sphere), the colours and helpers. Used by kugel.py, haus.py and land.py
# The scene is measured in cells of the front buildings: 8.4 a metre, 21 layers a metre. The sphere has 5.6 cells a metre and is drawn 1.5 times as large.
import numpy as np, json
U=8.4; G=12                                       # cells of the scene per metre; the layer of the scene on which the ground ends
MX,MY=-8.,-30.9; HUB=12.3; ROT=-35.05             # the mill, the height of its hub, the plane of its sails
ZC,RK,TOP=18.5,21.5,40.                           # the sphere: height of its middle, radius, height
P1=5.; H1=4.15; R1=6.5; N1=4.25                   # the spiral lift: metres per turn, height at angle 0, radius, turns
P2=-5.2; H2=25.2; R2=10.7; N2=2.5                 # the way down: the same
F2=2*np.pi*(N1+.75)                               # the angle at which the way down begins
PAL=[None]
def C(c,glow=0,light=None,g=0,a=0,s=0):             # c: LDraw code; light: free RGB of what shines out of it; g: the part it belongs to; a: it rests on something outside of its volume; s: it keeps its studs
    k=dict(color=c)
    if glow:k['glow']=glow
    if light:k['glowColor']=light
    if g:k['g']=g
    if a:k['a']=a
    if s:k['s']=s
    if k not in PAL:PAL.append(k)
    return PAL.index(k)
def hsh(a,b,c=0):
    a,b,c=[np.asarray(q).astype(np.int64) for q in(a,b,c)]; h=(a*73856093^b*19349663^c*83492791)&0xffffffff; h=(h^(h>>15))*0x5bd1e995&0xffffffff; h=(h^(h>>13))*0x27d4eb2d&0xffffffff
    return ((h^(h>>15))&0xffff)/65536.
pick=lambda p,k:np.asarray(p,np.uint8)[np.minimum((np.asarray(k)*len(p)).astype(int),len(p)-1)]
def seg(x,y,a,b):                                 # distance to a line
    (p,q),(r,s)=a,b; l=(r-p)**2+(s-q)**2; t=np.clip(((x-p)*(r-p)+(y-q)*(s-q))/l,0,1) if l else 0; return np.hypot(x-p-t*(r-p),y-q-t*(s-q))
def lines(x,y,L):                                 # distance to the nearest of some lines of points
    d=np.full(np.broadcast(x,y).shape,1e9)
    for P in L:
        for a,b in zip(P[:-1],P[1:]): d=np.minimum(d,seg(x,y,a,b))
    return d
BULB='#ffc873'
def save(n,V,S,o,scale=1,grid=None,**more):       # o: metres of the corner of the volume
    assert V.max()<len(PAL)<256; V.transpose(2,1,0).tofile(n+'.raw')
    json.dump(dict(pal=PAL,dim=list(V.shape),o=[o[0]*U,o[1]*U,G+o[2]*U*2.5],scale=scale,grid=grid,**more),open(n+'.json','w')); print(n,V.shape,'cells',int((V>0).sum()),'colours',len(np.unique(V))-1)
FONT={'A':'0110100110011111100110011001','C':'0111100010001000100010000111','E':'1111100010001110100010001111','G':'0111100010001011100110010111','I':'111010010010010010111','L':'1000100010001000100010001111','N':'1001110111011011101110011001','O':'0110100110011001100110010110','P':'1110100110011110100010001000','R':'1110100110011110101010011001','S':'0111100010000110000100011110','V':'1001100110011001100101100110','T':'111010010010010010010','X':'1001100101100110011010011001','0':'0110100110011001100110010110','1':'010110010010010010111','9':'0110100110010111000100010110',' ':'00000000000000'}
def words(t):                                     # picture of a word, across x up, letters 7 cells high
    r=[]
    for c in t: b=np.array([int(q) for q in FONT[c]],bool).reshape(7,-1)[::-1].T; r+=[b,np.zeros((1,7),bool)]
    return np.concatenate(r[:-1])
