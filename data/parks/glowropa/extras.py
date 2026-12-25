# What moves in the story. All look to the front (south).
import json; from lib import *
out={}
def car(c,c2,lamp_=True): # a coaster car for one row of friends after the other
    A=arr(5,11,14); A[1:4,0:11,1]=BLACK; A[0:5,1:10,2]=c; A[0:5,1:10,3]=c; A[0,1:10,4]=c2; A[4,1:10,4]=c2; A[0:5,9,4:7]=c2; A[1:4,0:2,2:4]=c; A[1:4,1,4]=c2; A[1:4,1,3]=LAMP
    for y in(3,5,7):
        for x in(1,3): A[x,y,4]=ch(SHIRT); A[x,y,5]=ch(SKIN); A[x,y,6]=ch(HAIR); A[x,y-1,4]=STEEL
    A[1,1,0]=BLACK; A[3,1,0]=BLACK; A[1,9,0]=BLACK; A[3,9,0]=BLACK; return A
def boat():
    A=arr(9,19,16); x,y=grid(9,19); M=(abs(x)<4.2*np.clip((y+10.5)/6,0,1)); fill(A,M,0,2,WHITE); fill(A,M,2,3,BLUE); fill(A,M&~shrink(M),3,4,WHITE); fill(A,(abs(x)<3)&(y>-3)&(y<8),3,4,WOOD)
    for j in range(8,17,3):
        for i in(2,4,6): A[i,j,4]=ch(SHIRT); A[i,j,5]=ch(SKIN); A[i,j,6]=ch(HAIR)
    for i in(1,7):
        for j in(7,16): A[i,j,3:12]=STEEL
    fill(A,(abs(x)<4)&(y>-3)&(y<8),11,12,RED); A[1:8,7:17:2,12]=WHITE; return A
def mono():
    A=arr(7,45,18); x,y=grid(7,45); fill(A,(abs(x)<3.4),3,13,YEL); fill(A,(abs(x)<3.4),3,5,BLUE); fill(A,abs(x)<2.4,13,14,WHITE); A[3,:,0:3]=0; A[0:2,:,1:3]=BLUE; A[5:7,:,1:3]=BLUE
    A[0,2:43,7:11]=GLASS2; A[6,2:43,7:11]=GLASS2; A[1:6,0,7:11]=GLASS2; A[1:6,44,7:11]=GLASS2; A[1,0,5]=LAMP; A[5,0,5]=LAMP
    for j in(14,15,29,30): A[:,j,5:13]=np.where(A[:,j,5:13]>0,BLACK,0)
    A[2:5,:,3:5]=BLACK; return A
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
def gondola():
    A=arr(5,17,10); A[1:4,1:16,0]=BLACK; A[0:5,4:13,1]=BLACK; A[1:4,1:16,1]=BLACK; A[0,4:13,2]=GOLD; A[4,4:13,2]=GOLD; A[2,0:2,1:6]=BLACK; A[2,0,5]=STEEL; A[2,15:17,1:4]=BLACK; A[1:4,8,2]=RED; A[2,13,2:5]=WHITE; A[2,13,5]=SKIN[0]; A[2,13,6]=SAND
    for x in(1,3): A[x,8,3]=ch(SHIRT); A[x,8,4]=ch(SKIN); A[x,8,5]=ch(HAIR)
    return A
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
def bobcar():
    A=arr(3,9,7); A[:,:,0:2]=YEL; A[:,8,2:4]=BLUE
    for y in(2,5): A[1,y,2]=ch(SHIRT); A[1,y,3]=ch(SKIN); A[1,y,4]=RED
    return A
THINGS=dict(rad=('Riesenrad',wheel),bob=('Bob',bobcar),car1=('Wagen Polarlicht',lambda:car(TEAL,WHITE)),car2=('Wagen Holzwurm',lambda:car(RED,GOLD)),car3=('Wagen Wasserfloh',lambda:car(BLUE,YEL)),boot=('Ausflugsboot',boat),bahn=('Einschienenbahn',mono),ballon=('Heissluftballon',balloon),karussell=('Pferdekarussell',carousel),kette=('Kettenflieger',swing),tassen=('Tassenkarussell',cups),gondel=('Gondel',gondola),
 feuer1=('Feuerwerk rot',firework(C('#ff3b4a',1),C('#ffd24a',1))),feuer2=('Feuerwerk blau',firework(C('#3a9cff',1),C('#e8f4ff',1))),feuer3=('Feuerwerk violett',firework(C('#c45aff',1),C('#4affb0',1))))
if __name__=='__main__':
    names,items={},{}
    for k,(n,f) in THINGS.items():
        A=f(); u=np.nonzero(A.any((1,2)))[0]; v=np.nonzero(A.any((0,2)))[0]; w=np.nonzero(A.any((0,1)))[0]; A=A[u[0]:u[-1]+1,v[0]:v[-1]+1,w[0]:w[-1]+1]; A.transpose(2,1,0).tofile(k+'.raw'); names[k]=n; items[k]=A.shape
    json.dump(dict(pal=PAL,items=items,names=names,count={k:1 for k in('car1','boot','bahn','ballon','karussell','kette','tassen','rad')}),open('extras.json','w')); print(items)
