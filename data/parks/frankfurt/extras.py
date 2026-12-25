# What moves in the story. All look to the front (south).
import json
from lib import *
import lib; from towers import skin,style
out={}; RED=C('#d23b36'); BLUE=C('#2f6fc0')
def ship(): # a white excursion boat
    A=arr(13,48,20); c=6
    for y in range(48):
        w=int(min(5,1+y*.7,3+(47-y)*.9)); A[c-w:c+w+1,y,0:3]=WHITE; A[c-w:c+w+1,y,0]=BLUE; A[c-w:c+w+1,y,2]=RED if y%48 else WHITE; A[c-w:c+w+1,y,3]=WHITE2
    M=np.zeros((13,48),bool); M[2:11,10:43]=True; skin(A,M,4,9,style(WHITE,GL,3,1,1,5,.5)); A[1:12,9:44,9]=WHITE2; N=np.zeros_like(M); N[4:9,12:18]=True; skin(A,N,10,14,style(WHITE,GD,2,1,1,4,.3)); A[3:10,11:19,14]=WHITE
    for y in range(9,44,4): A[1,y,10:12]=WHITE; A[11,y,10:12]=WHITE
    for y in range(21,42,3):
        for x in(3,5,7,9):
            if rng.random()<.6: A[x,y,10:12]=ch(CLO); A[x,y,12]=SKIN; A[x,y,13]=ch(HAIR)
    A[6,45,4:12]=WHITE; A[6,45:48,9:12]=RED; A[6,15,15:19]=WHITE; return A
def cargo():
    A=arr(13,70,18)
    for y in range(70): w=int(min(5,2+y*.8)); A[6-w:7+w,y,0:3]=DARK; A[6-w:7+w,y,3]=RED
    for k in range(4):
        for x in(2,7):
            for z in range(2 if k%2 else 3): A[x:x+4,8+k*12:18+k*12,4+z*4:8+z*4]=ch([RED,BLUE,CLO[2],CLO[3],CLO[6]])
    A[2:11,58:67,4:9]=WHITE; A[3:10,58:65,9:13]=GD[0]; A[3,58:65,9:13]=WHITE; A[9,58:65,9:13]=WHITE; A[2:11,57:66,13]=WHITE; A[6,60,14:17]=WHITE; return A
def tram(): # the old coloured tram in which cider is served
    A=arr(3,40,12)
    for a,b in((0,19),(21,40)):
        A[:,a+1:b-1,0]=BLACK; A[:,a:b,1:4]=RED; A[:,a:b,4:8]=LIT; A[:,a:b:3,4:8]=C('#f2c230'); A[:,a:b,8]=C('#f2c230'); A[1,a+2:b-2,9]=WHITE; A[0,a+3:b-3:4,2]=C('#7dba55'); A[2,a+3:b-3:4,2]=C('#7dba55')
    A[1,18:22,1]=BLACK; A[1,9:11,10]=DARK; A[1,0,2]=LIT2; return A
def ice():
    A=arr(5,84,11); A[:,:,0]=BLACK; A[:,:,1:8]=WHITE; A[:,:,4:6]=GD[2]; A[:,:,2]=RED; A[1:4,:,8]=CONC2
    for y in(26,54): A[:,y,1:9]=DARK
    for k in range(7): A[:,k,3+k//2+2:]=0; A[:,k,3:5][A[:,k,3:5]>0]=GD[2] if k>1 else WHITE
    A[0,0,1]=LIT2; A[4,0,1]=LIT2; A[1:4,40:42,9]=DARK; return A
def plane():
    A=arr(63,64,24); c=31
    for y in range(64):
        r=min(3.4,1+y*.6,.8+(63-y)*.16); lift=max(0,(y-46)*.12)
        for x in range(-4,5):
            for z in range(-7,8):
                if x*x+(z/2)**2<r*r: A[c+x,y,int(round(9+z+lift))]=WHITE if z>-3 else CONC
    A[c-3:c+4,5:50:2,11][A[c-3:c+4,5:50:2,11]>0]=GB[2]; A[c-2:c+3,2:4,12]=GD[0]
    for x in range(3,31): y0=22+int(x*.55); w=max(3,12-int(x*.32)); z=7+x//10; z0=z-1; A[c-x,y0:y0+w,z0:z+1]=CONC; A[c+x,y0:y0+w,z0:z+1]=CONC
    for s in(-1,1):
        x=c+s*12; A[x-1:x+2,24:32,4:7]=BLUE; A[x-1:x+2,24,4:7]=DARK; A[c+s*30,38:41,10:13]=BLUE
        for k in range(0,12): A[c+s*k,54+k//2:60+k//3,13:15]=CONC
    for k in range(10): A[c,52+k//1:63,13+k]=BLUE
    A[c,7:9,0:5]=DARK; A[c-3,30:33,0:8]=DARK; A[c+3,30:33,0:8]=DARK
    A[c-1:c+2,52:63,12:15]=np.where(A[c-1:c+2,52:63,12:15]>0,A[c-1:c+2,52:63,12:15],WHITE); return A
def balloon(): # looks like a Bembel, the grey and blue cider jug
    A=arr(37,37,72); x,y=grid(37,37); R=np.hypot(x,y); a=np.arctan2(y,x); B=C('#2a4f9c'); g=C('#b9bec6'); g2=C('#a9afb8')
    A[16:21,16:21,0:5]=WOOD; A[17:20,17:20,1:5]=0; A[17,18,1:4]=CLO[0]; A[17,18,4]=SKIN; A[19,18,1:4]=CLO[2]; A[19,18,4]=SKIN
    for i in(16,20):
        for j in(16,20): A[i,j,5:14]=DARK
    A[18,18,5:9]=0; A[17:20,17:20,12:14]=FIRE_
    for z in range(14,72):
        t=(z-14)/57; r=3+13.5*math.sin(min(1,t/.55)*math.pi/2) if t<.55 else 8+8.5*math.cos((t-.55)/.3*math.pi/2) if t<.85 else 8+(t-.85)*9
        M=R<r; A[M,z]=np.where((abs(t-.13)<.03)|(abs(t-.84)<.025)|(abs((z-40)/2-6*np.sin(a*5))<1.3)|((z//2-20)**2+((a*5%(2*math.pi))-4.7)**2*4<7),B,np.where(z%2,g,g2))[M]
    for z in range(34,66):
        o=17+4*math.sin((z-34)/31*math.pi); q=(abs(y)<2)&(x>o-3)&(x<o); 
    return A
FIRE_=C('#ff8a30',1,'flicker')
def rowing(): 
    A=arr(17,34,6); A[8,0:34,0]=C('#f2c230'); A[7:10,3:31,0]=C('#f2c230')
    for k in range(8): y=5+k*3; A[8,y,1:3]=WHITE; A[8,y,3]=SKIN; A[8,y,4]=ch(HAIR); s=1 if k%2 else -1; A[(slice(9,17) if s>0 else slice(0,8)),y,1]=WHITE
    A[8,29,1:3]=RED; A[8,29,3]=SKIN; return A
def burst(c,c2,n):
    A=arr(61,61,120); r2=np.random.default_rng(n)
    for k in range(150):
        a=k*2.39996; h=1-2*(k+.5)/150; q=math.sqrt(1-h*h)
        for r in(8,14,19,23,26,28,29.5): A[int(30.5+r*q*math.cos(a)),int(30.5+r*q*math.sin(a)),int(60+r*h*2-(r/30)**2*4+3)-3]=c if r<24 else c2
    return A
names=dict(schiff='Ausflugsschiff',frachter='Frachtschiff',tram='Ebbelwei-Express',ice='Schneller Zug',flugzeug='Flugzeug',ballon='Bembel-Ballon',achter='Ruderboot',feuer1='Feuerwerk Gold',feuer2='Feuerwerk Rot',feuer3='Feuerwerk Blau')
F=dict(schiff=ship,frachter=cargo,tram=tram,ice=ice,flugzeug=plane,ballon=balloon,achter=rowing,feuer1=lambda:burst(C('#ffd21f',1),C('#fff1cf',1,'flicker'),1),feuer2=lambda:burst(C('#ff4a5a',1),C('#ff9ad0',1,'flicker'),2),feuer3=lambda:burst(C('#4aa8ff',1),C('#9affea',1,'flicker'),3))
for n,f in F.items(): A=f(); A.transpose(2,1,0).tofile(n+'.raw'); out[n]=list(A.shape); np.save('shots/x-'+n,A)
json.dump(dict(pal=PAL,items=out,names=names,loose=['feuer1','feuer2','feuer3'],count={k:1 for k in('schiff','frachter','tram','ice','flugzeug','ballon','achter')}),open('extras.json','w'))
