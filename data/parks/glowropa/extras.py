# What moves in the story. All look to the front (south).
import json; from lib import *
out={}
def car(c,c2,lamp_=True): # a coaster car for one row of friends after the other
    A=arr(5,11,18); A[1:4,0:11,1]=BLACK; A[0:5,1:10,2]=c; A[0:5,1:10,3:5]=c; A[0,1:10,5]=c2; A[4,1:10,5]=c2; A[0:5,9,5:9]=c2; A[1:4,0:2,2:5]=c; A[1:4,1,5]=c2; A[1:4,1,3]=LAMP
    for y in(3,5,7):
        for x in(1,3): A[x,y,5:7]=ch(SHIRT); A[x,y,7]=ch(SKIN); A[x,y,8]=ch(HAIR); A[x,y-1,5]=STEEL
    A[1,1,0]=BLACK; A[3,1,0]=BLACK; A[1,9,0]=BLACK; A[3,9,0]=BLACK; return A
def boat():
    A=arr(9,19,20); x,y=grid(9,19); M=(abs(x)<4.2*np.clip((y+10.5)/6,0,1)); fill(A,M,0,3,WHITE); fill(A,M,3,4,BLUE); fill(A,M&~shrink(M),4,5,WHITE); fill(A,(abs(x)<3)&(y>-3)&(y<8),4,5,WOOD)
    for j in range(8,17,3):
        for i in(2,4,6): A[i,j,5:7]=ch(SHIRT); A[i,j,7]=ch(SKIN); A[i,j,8]=ch(HAIR)
    for i in(1,7):
        for j in(7,16): A[i,j,4:15]=STEEL
    fill(A,(abs(x)<4)&(y>-3)&(y<8),13,15,RED); A[1:8,7:17:2,15]=WHITE; return A
def mono():
    A=arr(7,45,22); x,y=grid(7,45); fill(A,(abs(x)<3.4),4,16,YEL); fill(A,(abs(x)<3.4),4,6,BLUE); fill(A,abs(x)<2.4,16,17,WHITE); A[0:2,:,2:4]=BLUE; A[5:7,:,2:4]=BLUE
    A[0,2:43,9:14]=GLASS2; A[6,2:43,9:14]=GLASS2; A[1:6,0,9:14]=GLASS2; A[1:6,44,9:14]=GLASS2; A[1,0,6]=LAMP; A[5,0,6]=LAMP
    for j in(14,15,29,30): A[:,j,6:16]=np.where(A[:,j,6:16]>0,BLACK,0)
    A[2:5,:,4:6]=BLACK; return A
def balloon():
    n=35; A=arr(n,n,138); c=n/2; i,j=np.ogrid[:n,:n]; q=np.hypot(i+.5-c,j+.5-c); a=np.arctan2(j+.5-c,i+.5-c); s=((a/(math.pi/8)).astype(int)+8)%4; col=np.array([RED,YEL,BLUE,WHITE])[s]
    for z in range(25,103):
        t=(z-25)/77.5; r=17*math.sqrt(max(.01,1-((t-.62)/.63)**2)) if t>.62*0 else 4; r=min(r,4+t*34); m=(q<r)&(q>=r-2.6) if 33<z<98 else q<r; A[:,:,z][m]=col[m]
    A[15:20,15:20,0:8]=WOOD; A[16:19,16:19,1:8]=0; A[17,17,1:4]=RED; A[17,17,4]=SKIN[0]; A[17,17,5]=HAIR[2]
    for x in(15,19):
        for y in(15,19): A[x,y,6:34]=TIMB
    return A
def carousel():
    n=41; A=arr(n,n,80); c=n/2; cyl(A,c,c,19,0,3,DRED); cyl(A,c,c,19,3,4,WOOD3); cyl(A,c,c,3.5,4,33,CREAM); 
    for k in range(16):
        a=2*math.pi*k/16; x,y=int(c+17*math.cos(a)),int(c+17*math.sin(a)); A[x,y,4:33]=GOLD
        for r,o in((14,0),(9,.5)):
            if r==9 and k%2: continue
            b=2*math.pi*(k+o)/16; x,y=int(c+r*math.cos(b)),int(c+r*math.sin(b)); dx,dy=-math.sin(b),math.cos(b); h=ch([WHITE,CREAM,BLACK,WOOD,LILAC,PINK]); z=8+(k%3)*5//2; A[x,y,4:33]=GOLD
            for t in range(-2,3): u,v=int(x+.5+dx*t),int(y+.5+dy*t); A[u:u+2,v:v+2,z:z+4]=h
            for t in(-2,2): A[int(x+.5+dx*t),int(y+.5+dy*t),z-3:z]=h
            A[int(x+.5+dx*3),int(y+.5+dy*3),z+3:z+8]=h; A[int(x+.5+dx*2),int(y+.5+dy*2),z+3:z+6]=h; A[int(x+.5),int(y+.5),z+4]=RED
    cyl(A,c,c,20,33,35,CREAM); cyl(A,c,c,20.5,35,38,RED); 
    for k in range(32): a=2*math.pi*k/32; A[int(c+19.4*math.cos(a)),int(c+19.4*math.sin(a)),34:36]=BULB
    z=cone(A,c,c,20,38,25,RED,WHITE); A[20,20,z:z+5]=GOLD; return A
def swing():
    n=51; A=arr(n,n,115); c=n/2; cyl(A,c,c,8,0,3,STONE); cyl(A,c,c,3.2,3,80,TEAL)
    for z in range(8,60,8): cyl(A,c,c,3.4,U(z),U(z+2),GOLD)
    for k in range(6): cyl(A,c,c,6+k*3.4,73+k*5//4,76+k*5//4,CREAM if k%2 else ORANGE)
    cyl(A,c,c,23,80,83,TEAL); cyl(A,c,c,23.5,83,85,ORANGE)
    for k in range(28): a=2*math.pi*k/28; A[int(c+22.4*math.cos(a)),int(c+22.4*math.sin(a)),81:84]=BULB
    z=cone(A,c,c,22,85,15,ORANGE,CREAM); A[25,25,z:z+8]=GOLD
    for r,n_ in((21,24),(15,14)):
        for k in range(n_):
            a=2*math.pi*k/n_; x,y=int(c+r*math.cos(a)),int(c+r*math.sin(a)); A[x,y,27:80]=STEEL2; A[x,y,23:25]=NAVY; A[x,y,25]=ch(SHIRT); A[x,y,26]=ch(SHIRT); A[x,y,27]=ch(SKIN); A[x,y,28]=ch(HAIR)
    return A
def cups():
    n=45; A=arr(n,n,38); c=n/2; cyl(A,c,c,22,0,1,BLUE); cyl(A,c,c,21,1,3,WHITE); cyl(A,c,c,3.5,3,18,WHITE); cyl(A,c,c,3.7,6,10,BLUE); dome(A,c,c,3.5,18,BLUE)
    for r,m in((16,8),(8.2,0)):
        for k in range(m):
            a=2*math.pi*k/m; x,y=c+r*math.cos(a),c+r*math.sin(a); f=[BLUE,ORANGE,TEAL,PINK][k%4]; cyl(A,x,y,2.5,3,5,WHITE); cyl(A,x,y,4.2,5,6,WHITE); cyl(A,x,y,4.2,6,9,f,2.8); cyl(A,x,y,4.2,9,11,WHITE,2.8); cyl(A,x,y,1,6,10,STEEL)
            for q in range(3): b=a+q*2.1; u,v=int(x+2.1*math.cos(b)),int(y+2.1*math.sin(b)); A[u,v,6:10]=ch(SHIRT); A[u,v,10]=ch(SKIN); A[u,v,11]=ch(HAIR)
    return A
def firework(c,c2):
    def f():
        n=63; A=arr(n,n,188); m=30; A[m:m+2,m:m+2,0:115]=c2; A[m-3:m+5,m-3:m+5,108:115]=c2
        for k in range(20):
            a=2*math.pi*k/20; R=[29,20][k%2]; H=[26,46][k%2]; col=[c,c2][k%2]; pz=112
            for t in np.linspace(0,1,120): x,y=m+.5+R*t*math.cos(a),m+.5+R*t*math.sin(a); z=int(110+1.25*(H*(4*t*(1-t))**.8-t*t*36+t*H*.4)); A[int(x):int(x)+2,int(y):int(y)+2,min(z,pz):max(z,pz)+4]=col; pz=z
        return A
    return f
def gondola():
    A=arr(5,17,13); A[1:4,1:16,0]=BLACK; A[0:5,4:13,1]=BLACK; A[1:4,1:16,1]=BLACK; A[0,4:13,2]=GOLD; A[4,4:13,2]=GOLD; A[2,0:2,1:8]=BLACK; A[2,0,7]=STEEL; A[2,15:17,1:5]=BLACK; A[1:4,8,2]=RED; A[2,13,2:6]=WHITE; A[2,13,6]=SKIN[0]; A[2,13,7]=SAND
    for x in(1,3): A[x,8,3:5]=ch(SHIRT); A[x,8,5]=ch(SKIN); A[x,8,6]=ch(HAIR)
    return A
def wheel():
    n=89; A=arr(n,25,235); c=44.5; zc=117.5; i,k=np.ogrid[:n,:235]; u=i+.5-c; w=(k+.5-zc)/2.5; q=np.hypot(u,w); a=np.arctan2(w,u)
    for y in(7,8,16,17):
        m=(q<41)&(q>38); A[:,y][m]=WHITE; m=(q<31)&(q>28.8); A[:,y][m]=STEEL
        for s in range(12): t=2*math.pi*s/12; dd=abs(u*math.sin(t)-w*math.cos(t)); m=(dd<1.1)&(u*math.cos(t)+w*math.sin(t)>0)&(q<40); A[:,y][m]=STEEL
        m=(q<41)&(q>39.4)&((a*36/math.pi).astype(int)%2==0); A[:,y][m]=RAIN
    for s in range(24):
        t=2*math.pi*(s+.5)/24; x,z=int(c+39.8*math.cos(t)),int(zc+99.5*math.sin(t)); A[x-1:x+1,7:18,z:z+4]=STEEL; col=[RED,YEL,BLUE,GREEN,ORANGE,TEAL,MAG,WHITE][s%8]; b=(slice(x-2,x+3),slice(10,15)); A[b[0],b[1],z-10:z-8]=col; A[b[0],b[1],z-8:z-3]=GLASS2; A[b[0],b[1],z-3:z]=col
        for xx in(x-2,x+2):
            for yy in(10,14): A[xx,yy,z-8:z-3]=col
        A[x,12,z-8:z-6]=ch(SHIRT); A[x,12,z-6]=ch(SKIN)
    j=np.hypot(u,w)<4; 
    for y in range(3,22): A[:,y][j]=BLUE
    A[:,2:4][np.repeat((q<5)[:,None],2,1)]=GOLD; A[:,21:23][np.repeat((q<5)[:,None],2,1)]=GOLD
    for y in(3,4,20,21):
        for s in(-1,1):
            for z in range(0,120): x=int(c+s*(3+21*(1-z/120))); A[x-1:x+2,y,z]=BLUE
    A[14:75,1:7,0:3]=STONE; A[14:75,18:24,0:3]=STONE; return A
def bobcar():
    A=arr(3,9,9); A[:,:,0:2]=YEL; A[:,8,2:5]=BLUE
    for y in(2,5): A[1,y,2:4]=ch(SHIRT); A[1,y,4]=ch(SKIN); A[1,y,5]=RED
    return A
THINGS=dict(rad=('Riesenrad',wheel),bob=('Bob',bobcar),car1=('Wagen Polarlicht',lambda:car(TEAL,WHITE)),car2=('Wagen Holzwurm',lambda:car(RED,GOLD)),car3=('Wagen Wasserfloh',lambda:car(BLUE,YEL)),boot=('Ausflugsboot',boat),bahn=('Einschienenbahn',mono),ballon=('Heissluftballon',balloon),karussell=('Pferdekarussell',carousel),kette=('Kettenflieger',swing),tassen=('Tassenkarussell',cups),gondel=('Gondel',gondola),
 feuer1=('Feuerwerk rot',firework(C(353,1,light='#ff3b4a'),C(14,1,light='#ffd24a'))),feuer2=('Feuerwerk blau',firework(C(73,1,light='#3a9cff'),C(15,1,light='#e8f4ff'))),feuer3=('Feuerwerk violett',firework(C(30,1,light='#c45aff'),C(118,1,light='#4affb0'))))
if __name__=='__main__':
    names,items={},{}
    for k,(n,f) in THINGS.items():
        A=f(); u=np.nonzero(A.any((1,2)))[0]; v=np.nonzero(A.any((0,2)))[0]; w=np.nonzero(A.any((0,1)))[0]; A=A[u[0]:u[-1]+1,v[0]:v[-1]+1,w[0]:w[-1]+1]; A.transpose(2,1,0).tofile(k+'.raw'); names[k]=n; items[k]=A.shape
    json.dump(dict(pal=PAL,items=items,names=names,count={k:1 for k in('car1','boot','bahn','ballon','karussell','kette','tassen','rad')}),open('extras.json','w')); print(items)
