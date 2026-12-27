# What moves in the story: python3 extras.py -> small arrays, extras.json. All look to the front (south).
# A train on a track changes its shape all the time. So there is one build for each piece of the way, a pose, and the story
# shows one after the other while they move on.
import json,sys; from lib import *; from rides import *
def boat():
    A=arr(9,19,16); x,y=grid(9,19); M=(abs(x)<4.2*np.clip((y+10.5)/6,0,1)); fill(A,M,0,2,WHITE); fill(A,M,2,3,BLUE); fill(A,M&~shrink(M),3,4,WHITE); fill(A,(abs(x)<3)&(y>-3)&(y<8),3,4,WOOD)
    for j in range(8,17,3):
        for i in(2,4,6): A[i,j,4]=ch(SHIRT); A[i,j,5]=ch(SKIN); A[i,j,6]=ch(HAIR)
    for i in(1,7):
        for j in(7,16): A[i,j,3:12]=STEEL
    fill(A,(abs(x)<4)&(y>-3)&(y<8),11,12,RED); A[1:8,7:17:2,12]=WHITE; return A
def balloon():
    n=35; A=arr(n,n,110); c=n/2; i,j=np.ogrid[:n,:n]; q=np.hypot(i+.5-c,j+.5-c); a=np.arctan2(j+.5-c,i+.5-c); s=((a/(math.pi/8)).astype(int)+8)%4; col=np.array([RED,YEL,BLUE,WHITE])[s]
    for z in range(20,82):
        t=(z-20)/62; r=17*math.sqrt(max(.01,1-((t-.62)/.63)**2)) if t>.62*0 else 4; r=min(r,4+t*34); m=(q<r)&(q>=r-2.6) if 26<z<78 else q<r; A[:,:,z][m]=col[m]
    A[15:20,15:20,0:6]=WOOD; A[16:19,16:19,1:6]=0; A[17,17,1:3]=RED; A[17,17,3]=SKIN[0]; A[17,17,4]=HAIR[2]
    for x in(15,19):
        for y in(15,19): A[x,y,5:27]=TIMB
    return A
def carousel():
    n=41; A=arr(n,n,64); c=n/2; cyl(A,c,c,19,0,2,DRED); cyl(A,c,c,19,2,3,WOOD3); cyl(A,c,c,3.5,3,26,CREAM); 
    for k in range(16):
        a=2*math.pi*k/16; x,y=int(c+17*math.cos(a)),int(c+17*math.sin(a)); A[x,y,3:26]=GOLD
        for r,o in((14,0),(9,.5)):
            if r==9 and k%2: continue
            b=2*math.pi*(k+o)/16; x,y=int(c+r*math.cos(b)),int(c+r*math.sin(b)); dx,dy=-math.sin(b),math.cos(b); h=ch([WHITE,CREAM,BLACK,WOOD,LILAC,PINK]); z=6+(k%3)*2; A[x,y,3:26]=GOLD
            for t in range(-2,3): u,v=int(x+.5+dx*t),int(y+.5+dy*t); A[u:u+2,v:v+2,z:z+3]=h
            for t in(-2,2): A[int(x+.5+dx*t),int(y+.5+dy*t),z-2:z]=h
            A[int(x+.5+dx*3),int(y+.5+dy*3),z+2:z+6]=h; A[int(x+.5+dx*2),int(y+.5+dy*2),z+2:z+5]=h; A[int(x+.5),int(y+.5),z+3]=RED
    cyl(A,c,c,20,26,28,CREAM); cyl(A,c,c,20.5,28,30,RED); 
    for k in range(32): a=2*math.pi*k/32; A[int(c+19.4*math.cos(a)),int(c+19.4*math.sin(a)),27:29]=BULB
    z=cone(A,c,c,20,30,20,RED,WHITE); A[20,20,z:z+4]=GOLD; return A
def swing():
    n=51; A=arr(n,n,92); c=n/2; cyl(A,c,c,8,0,2,STONE); cyl(A,c,c,3.2,2,64,TEAL)
    for z in range(8,60,8): cyl(A,c,c,3.4,z,z+2,GOLD)
    for k in range(6): cyl(A,c,c,6+k*3.4,58+k,60+k,CREAM if k%2 else ORANGE)
    cyl(A,c,c,23,64,66,TEAL); cyl(A,c,c,23.5,66,68,ORANGE)
    for k in range(28): a=2*math.pi*k/28; A[int(c+22.4*math.cos(a)),int(c+22.4*math.sin(a)),65:67]=BULB
    z=cone(A,c,c,22,68,12,ORANGE,CREAM); A[25,25,z:z+6]=GOLD
    for r,n_ in((21,24),(15,14)):
        for k in range(n_):
            a=2*math.pi*k/n_; x,y=int(c+r*math.cos(a)),int(c+r*math.sin(a)); A[x,y,22:64]=STEEL2; A[x,y,18:20]=NAVY; A[x,y,20]=ch(SHIRT); A[x,y,21]=ch(SHIRT); A[x,y,22]=ch(SKIN); A[x,y,23]=ch(HAIR)
    return A
def cups():
    n=45; A=arr(n,n,30); c=n/2; cyl(A,c,c,22,0,1,BLUE); cyl(A,c,c,21,1,2,WHITE); cyl(A,c,c,3.5,2,14,WHITE); cyl(A,c,c,3.7,5,8,BLUE); dome(A,c,c,3.5,14,BLUE)
    for r,m in((16,8),(8.2,0)):
        for k in range(m):
            a=2*math.pi*k/m; x,y=c+r*math.cos(a),c+r*math.sin(a); f=[BLUE,ORANGE,TEAL,PINK][k%4]; cyl(A,x,y,2.5,2,4,WHITE); cyl(A,x,y,4.2,4,5,WHITE); cyl(A,x,y,4.2,5,7,f,2.8); cyl(A,x,y,4.2,7,9,WHITE,2.8); cyl(A,x,y,1,5,8,STEEL)
            for q in range(3): b=a+q*2.1; u,v=int(x+2.1*math.cos(b)),int(y+2.1*math.sin(b)); A[u,v,5:8]=ch(SHIRT); A[u,v,8]=ch(SKIN); A[u,v,9]=ch(HAIR)
    return A
def firework(c,c2):
    def f():
        n=63; A=arr(n,n,150); m=30; A[m:m+2,m:m+2,0:92]=c2; A[m-3:m+5,m-3:m+5,86:92]=c2
        for k in range(20):
            a=2*math.pi*k/20; R=[29,20][k%2]; H=[26,46][k%2]; col=[c,c2][k%2]; pz=90
            for t in np.linspace(0,1,120): x,y=m+.5+R*t*math.cos(a),m+.5+R*t*math.sin(a); z=int(88+H*(4*t*(1-t))**.8*1-t*t*36+t*H*.4); A[int(x):int(x)+2,int(y):int(y)+2,min(z,pz):max(z,pz)+3]=col; pz=z
        return A
    return f
def wheel():
    n=89; A=arr(n,25,188); c=44.5; zc=94; i,k=np.ogrid[:n,:188]; u=i+.5-c; w=(k+.5-zc)/2; q=np.hypot(u,w); a=np.arctan2(w,u)
    for y in(7,8,16,17):
        m=(q<41)&(q>38); A[:,y][m]=WHITE; m=(q<31)&(q>28.8); A[:,y][m]=STEEL
        for s in range(12): t=2*math.pi*s/12; dd=abs(u*math.sin(t)-w*math.cos(t)); m=(dd<1.1)&(u*math.cos(t)+w*math.sin(t)>0)&(q<40); A[:,y][m]=STEEL
        m=(q<41)&(q>39.4)&((a*36/math.pi).astype(int)%2==0); A[:,y][m]=RAIN
    for s in range(24):
        t=2*math.pi*(s+.5)/24; x,z=int(c+39.8*math.cos(t)),int(zc+79.6*math.sin(t)); A[x-1:x+1,7:18,z:z+3]=STEEL; col=[RED,YEL,BLUE,GREEN,ORANGE,TEAL,MAG,WHITE][s%8]; b=(slice(x-2,x+3),slice(10,15)); A[b[0],b[1],z-8:z-6]=col; A[b[0],b[1],z-6:z-2]=GLASS2; A[b[0],b[1],z-2:z]=col
        for xx in(x-2,x+2):
            for yy in(10,14): A[xx,yy,z-6:z-2]=col
        A[x,12,z-6]=ch(SHIRT); A[x,12,z-5]=ch(SKIN); 
    j=np.hypot(u,w)<4; 
    for y in range(3,22): A[:,y][j]=BLUE
    A[:,2:4][np.repeat((q<5)[:,None],2,1)]=GOLD; A[:,21:23][np.repeat((q<5)[:,None],2,1)]=GOLD
    for y in(3,4,20,21):
        for s in(-1,1):
            for z in range(0,96): x=int(c+s*(3+21*(1-z/96))); A[x-1:x+2,y,z]=BLUE
    A[14:75,1:7,0:2]=STONE; A[14:75,18:24,0:2]=STONE; return A
def bimmel(): # small steam train with three open coaches
    A=arr(7,66,18); 
    A[1:6,1:14,2:4]=BLACK; A[2:5,1:10,4:9]=GREEN; A[1:6,2:9,5:8]=GREEN; A[3,0,5:7]=LAMP; A[1:6,1,3]=RED; A[3,3,9:14]=BLACK; A[2:5,3,13]=BLACK; A[3,3,14:16]=STEAM; A[2:5,3:5,15:17]=STEAM; A[3,6,9:11]=GOLD; A[1:6,10:15,4:13]=GREEN; A[2:5,11:14,8:12]=LIT; A[1,11:14,8:11]=LIT; A[5,11:14,8:11]=LIT; A[0:7,9:16,13]=DRED; A[1:6,10:15,14]=DRED
    for y in(2,5,8,12): A[1,y:y+2,0:3]=RED; A[5,y:y+2,0:3]=RED
    A[3,15:66,2]=BLACK
    for k in range(3):
        y=18+k*16; c=[RED,YEL,BLUE][k]; A[0:7,y:y+14,2:4]=BLACK; A[0:7,y:y+14,4:6]=c; A[1:6,y+1:y+13,5]=0; A[0:7,y,4:7]=c; A[0:7,y+13,4:7]=c
        for i in(0,6):
            for j in(y,y+6,y+13): A[i,j,6:13]=WHITE
        A[0:7,y:y+14,13]=c; A[1:6,y:y+14,14]=WHITE; A[0,y+3:y+13:5,12]=BULB; A[6,y+3:y+13:5,12]=BULB
        for j in(y+2,y+5,y+8,y+11):
            for i in(1,3,5): A[i,j,5]=ch(SHIRT); A[i,j,6]=ch(SHIRT); A[i,j,7]=ch(SKIN); A[i,j,8]=ch(HAIR)
        for q in(y+2,y+10): A[1,q:q+2,0:2]=BLACK; A[5,q:q+2,0:2]=BLACK
    return A
def ring(): # the seats of the drop tower
    A=arr(21,21,12); q=np.hypot(*grid(21,21)); m=(q<8.6); m[7:14,7:14]=False; fill(A,m,1,3,BLUE); fill(A,m&(q<6),0,5,GOLD); e=m&(q>6.4); a=np.arctan2(*grid(21,21)); fill(A,e,3,4,NAVY)
    for k in range(20): t=2*math.pi*k/20; i,j=int(10.5+7.6*math.cos(t)),int(10.5+7.6*math.sin(t)); A[i,j,3]=NAVY; A[i,j,4]=ch(SHIRT); A[i,j,5]=ch(SHIRT); A[i,j,6]=ch(SKIN); A[i,j,7]=ch(HAIR)
    return A
# ---- trains
CARC=C('#e2431e'); CARC2=C('#ffc21f'); CAR3=C('#1f6fd0'); CAR4=C('#f4f4f0'); HEAD=C('#fffbe0',1)
def material(kind,s,r,u,car,seat): # what is at a place in a car: s along it from the back, r to the side, u up
    a=abs(r)
    if kind=='log':
        if s<0 or s>11: return 0
        w=2.0*min(1,(11.6-s)/2.6,(s+1.2)/1.6)
        if a>w or u>2.4: 
            if a<1.1 and u<5.2 and a>.0:
                for k in range(3):
                    if abs(s-(2+3*k))<.6: return seat[k*2][0] if u<3.8 else seat[k*2][1] if u<4.7 else seat[k*2][2]
            return 0
        return WOOD if a>w-.8 or u<1.4 else WOOD2
    n=6.8
    if s<0 or s>n: return BLACK if a<1.3 and .5<u<2.3 else 0 # the coupling
    b,c=(CARC,CARC2) if kind=='dk' else (CAR3,CAR4)
    if car==0 and s>n-2.2: # the nose of the first car
        t=(s-n+2.2)/2.2; 
        if a<2.3-1.1*t and .5<u<3.6-1.6*t: return HEAD if t>.55 and a>.4 and u>1.2 else c if a<.5 else b
        return 0
    if .2<u<2.4 and a<2.3: return BLACK if u<.9 else c if 1.5<u<2 and a>1.7 else b
    if u<3.3 and a>1.7 and a<2.4 and s<5.8: return b
    for k in(0,1):
        q=s-(1.5+2.9*k)
        if .2<a<1.6:
            z=seat[k*2+(r>0)]
            if abs(q)<.6 and 2.3<u<5.5: return z[0] if u<3.9 else z[1] if u<4.8 else z[2]
        if -1.3<q<-.5 and a<1.7 and u<4.6 and u>2: return c if u>4 else BLACK
    return 0
def train(way,s0,kind,cars): # the voxels of a train whose middle is at s0
    n=dict(dk=7.6,mo=7.6,log=11)[kind]; tot=cars*n; r_=np.random.default_rng(5); pick_=lambda l:l[int(r_.integers(len(l)))]; D={}; N=len(way.q); cache={}
    for car in range(cars):
        seat=[(pick_(SHIRT),pick_(SKIN),pick_(HAIR)) for _ in range(6)]; front=s0+tot/2-car*n; mem={}
        for s in np.arange(0,n,.25):
            i=int(round((front-n+s)/way.ds))%N; q,R,U=way.q[i],way.R[i],way.U[i]
            for r in np.arange(-2.45,2.46,.35):
                for u in np.arange(.2,5.6,.3):
                    c=mem.get((s,round(r,2),round(u,2)))
                    if c is None: c=mem[(s,round(r,2),round(u,2))]=material(kind,s,r,u,car,seat)
                    if c: p=q+R*r+U*u; D[int(p[0]//1),int(p[1]//1),int((p[2]*2)//1)]=c
    return D
def stamp(D,V): 
    for (x,y,z),c in D.items():
        if V[x,y,z]==0: V[x,y,z]=c
def ride(name,way,kind,cars,a,b,most,speed,yawfree=False):
    """poses for the way from a to b (cells along it). speed(s) in cells per second."""
    ds=way.ds; ia,ib=int(a/ds),int(b/ds); N=len(way.q); F=np.stack([way.T,way.U,way.R],1); idx=np.arange(ia,ib+1); f=F[idx%N]
    dr=np.r_[0,np.arccos(np.clip((np.einsum('nij,nij->n',f[1:],f[:-1])-1)/2,-1,1))]; cost=np.cumsum(dr)+np.arange(len(idx))*ds*.0035; k=np.linspace(0,cost[-1],most+1); cut=np.searchsorted(cost,k); cut[0]=0; cut[-1]=len(idx)-1
    v=np.array([speed(i*ds,way.q[i%N,2]) for i in idx]); t=np.r_[0,np.cumsum(ds/((v[1:]+v[:-1])/2))]; T=t[-1]; dt=max(.05,T/(330-2.2*most)); out=[]
    for j in range(most):
        i0,i1=cut[j],cut[j+1]; m=(i0+i1)//2; sm=(ia+m)*ds; D=train(way,sm,kind,cars); P=np.array(list(D)); lo=P.min(0); hi=P.max(0)+1; A=np.zeros(hi-lo,np.uint8); A[tuple((P-lo).T)]=list(D.values()); key=f'{name}{j+1:02d}'; mid=np.array([(lo[0]+hi[0])/2,(lo[1]+hi[1])/2,lo[2]])
        pos=lambda u:np.array([np.interp(u,t,way.q[idx%N][:,c]*(2 if c==2 else 1)) for c in range(3)])-way.q[(ia+m)%N]*[1,1,2]+mid
        t0,t1=t[i0],t[i1]; steps=max(1,int(round((t1-t0)/dt))); g=np.linspace(t0,t1,steps+1); THINGS[key]=(f'{TITLE[name]} {j+1:02d}',lambda A=A:A); out.append(dict(key=key,t0=round(t0,3),t1=round(t1,3),at=pos(t0).round(2).tolist(),moves=[[round(g[q],3),round(g[q+1]-g[q],3),*pos(g[q+1]).round(2).tolist()] for q in range(steps)]))
    RIDES[name]=dict(sec=round(T,2),poses=out); print(name,'seconds',round(T,1),'poses',most,'largest turn',round(max(np.degrees(cost[cut[j+1]]-cost[cut[j]]) for j in range(most))),'actions',sum(len(p['moves'])+2 for p in out))
THINGS=dict(rad=('Riesenrad',wheel),boot=('Ausflugsboot',boat),ballon=('Heissluftballon',balloon),karussell=('Karussell',carousel),kette=('Kettenflieger',swing),tassen=('Tassenkarussell',cups),bimmel=('Bimmelbahn',bimmel),ring=('Freier Fall',ring),
 feuer1=('Feuerwerk rot',firework(C('#ff3b4a',1),C('#ffd24a',1))),feuer2=('Feuerwerk blau',firework(C('#3a9cff',1),C('#e8f4ff',1))),feuer3=('Feuerwerk violett',firework(C('#c45aff',1),C('#4affb0',1))))
TITLE=dict(dka='Donnerkeil A',dkb='Donnerkeil B',moa='Moewe',kla='Baumstamm'); RIDES={}
near_=lambda way,p:float(way.s[np.linalg.norm(way.q-np.array(p),axis=1).argmin()])
if __name__=='__main__':
    dk,mo,kl=donnerkeil(),moewe(),klippe(); e=lambda top,v0,k=1.:lambda s,z:k*math.sqrt(v0*v0+2*7*max(0,top-z))
    s0=near_(dk,(480,262,7.5)); s1=near_(dk,(480,368,8.2)); top=near_(dk,(480,398.5,89)); end=near_(dk,(200,334,15)); up=near_(dk,(480,388,56))
    ride('dka',dk,'dk',5,s0+42,end,30,lambda s,z:12+44*min(1,(s-s0-42)/60) if s<s1 else math.sqrt(16**2+2*8*max(0,92-z)))
    a=near_(dk,(382,386,29)); b=near_(dk,(226,332,29)); m=near_(dk,(302,344,80.5)); ride('dkb',dk,'dk',5,a-8,b+8,30,lambda s,z:9+17*min(1,abs(s-m)/80)**1.3)
    a=near_(mo,(484,592,6)); l=near_(mo,(480,520,44)); ride('moa',mo,'mo',4,a,near_(mo,(512,534,10)) if near_(mo,(512,534,10))>a else mo.s[-1],30,lambda s,z:15 if s<l else math.sqrt(12**2+2*7*max(0,45-z)))
    a=near_(kl,(88,570,43)); ride('kla',kl,'log',1,a,near_(kl,(140,468,2.8))+(kl.s[-1] if near_(kl,(140,468,2.8))<a else 0),26,lambda s,z:12+1.7*max(0,44-z)**.8 if z>4 else 17)
    names,items={},{}
    for k,(n,f) in THINGS.items():
        A=f(); u=np.nonzero(A.any((1,2)))[0]; v=np.nonzero(A.any((0,2)))[0]; w=np.nonzero(A.any((0,1)))[0]; A=A[u[0]:u[-1]+1,v[0]:v[-1]+1,w[0]:w[-1]+1]; A.transpose(2,1,0).tofile(k+'.raw'); names[k]=n; items[k]=A.shape
    first=['rad','boot','ballon','karussell','kette','tassen','bimmel','ring']+[p['key'] for p in RIDES['dka']['poses']]
    json.dump(dict(pal=PAL,items=items,names=names,count={k:1 for k in first},rides=RIDES),open('extras.json','w')); print({k:v for k,v in items.items() if k[-1].isalpha() or k[-2:] in('01','15')})
