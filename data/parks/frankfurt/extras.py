# What moves in the story. All look to the front (south). Writes *.raw and extras.json to the current folder.
import json
from lib import *
from towers import skin,style
out={}; RED=C(4); BLUE=C(1); LIME=C(10)
def ship(): # a white excursion boat
    A=arr(13,48,25); c=6
    for y in range(48):
        w=int(min(5,1+y*.7,3+(47-y)*.9)); A[c-w:c+w+1,y,0:4]=WHITE; A[c-w:c+w+1,y,0]=BLUE; A[c-w:c+w+1,y,3]=RED if y%48 else WHITE; A[c-w:c+w+1,y,4]=WHITE2
    M=np.zeros((13,48),bool); M[2:11,10:43]=True; skin(A,M,5,11,style(WHITE,GL,3,1,1,6,.5)); A[1:12,9:44,11]=WHITE2; N=np.zeros_like(M); N[4:9,12:18]=True; skin(A,N,12,17,style(WHITE,GD,2,1,1,5,.3)); A[3:10,11:19,17]=WHITE
    for y in range(9,44,4): A[1,y,12:14]=WHITE; A[11,y,12:14]=WHITE
    for y in range(21,42,3):
        for x in(3,5,7,9):
            if rng.random()<.6: A[x,y,12:15]=ch(CLO); A[x,y,15]=SKIN; A[x,y,16]=ch(HAIR)
    A[6,45,5:15]=WHITE; A[6,45:48,12:15]=RED; A[6,15,18:23]=WHITE; return A
def cargo():
    A=arr(13,70,22)
    for y in range(70): w=int(min(5,2+y*.8)); A[6-w:7+w,y,0:4]=DARK; A[6-w:7+w,y,4]=RED
    for k in range(4):
        for x in(2,7):
            for z in range(2 if k%2 else 3): A[x:x+4,8+k*12:18+k*12,5+z*5:10+z*5]=ch([RED,BLUE,CLO[2],CLO[3],CLO[6]])
    A[2:11,58:67,5:11]=WHITE; A[3:10,58:65,11:16]=GD[0]; A[3,58:65,11:16]=WHITE; A[9,58:65,11:16]=WHITE; A[2:11,57:66,16]=WHITE; A[6,60,17:21]=WHITE; return A
def tram(): # the old coloured tram in which cider is served
    A=arr(3,40,15)
    for a,b in((0,19),(21,40)):
        A[:,a+1:b-1,0]=BLACK; A[:,a:b,1:5]=RED; A[:,a:b,5:10]=LIT; A[:,a:b:3,5:10]=CLO[2]; A[:,a:b,10]=CLO[2]; A[1,a+2:b-2,11]=WHITE; A[0,a+3:b-3:4,3]=LIME; A[2,a+3:b-3:4,3]=LIME
    A[1,18:22,1]=BLACK; A[1,9:11,12]=DARK; A[1,0,3]=LIT2; return A
def ice():
    A=arr(5,84,14); A[:,:,0]=BLACK; A[:,:,1:10]=WHITE; A[:,:,5:7]=GD[2]; A[:,:,3]=RED; A[1:4,:,10]=CONC2
    for y in(26,54): A[:,y,1:11]=DARK
    for k in range(7): A[:,k,(6,6,8,8,9,9,10)[k]:]=0; A[:,k,4:6][A[:,k,4:6]>0]=GD[2] if k>1 else WHITE
    A[0,0,1]=LIT2; A[4,0,1]=LIT2; A[1:4,40:42,11]=DARK; return A
def plane():
    A=arr(63,64,30); c=31
    for y in range(64):
        r=min(3.4,1+y*.6,.8+(63-y)*.16); lift=max(0,(y-46)*.15)
        for x in range(-4,5):
            for z in range(-9,10):
                if x*x+(z/2.5)**2<r*r: A[c+x,y,int(round(11+z+lift))]=WHITE if z>-4 else CONC
    A[c-3:c+4,5:50:2,14][A[c-3:c+4,5:50:2,14]>0]=GB[2]; A[c-2:c+3,2:4,15]=GD[0]
    for x in range(3,31): y0=22+int(x*.55); w=max(3,12-int(x*.32)); z=7+x//8; A[c-x,y0:y0+w,z:z+2]=CONC; A[c+x,y0:y0+w,z:z+2]=CONC
    for s in(-1,1):
        x=c+s*12; A[x-1:x+2,24:32,5:8]=BLUE; A[x-1:x+2,24,5:8]=DARK; A[c+s*30,38:41,11:16]=BLUE
        for k in range(0,12): A[c+s*k,54+k//2:60+k//3,16:18]=CONC
    for k in range(12): A[c,52+int(k*.8):63,16+k]=BLUE
    A[c,7:9,0:6]=DARK; A[c-3,30:33,0:10]=DARK; A[c+3,30:33,0:10]=DARK
    A[c-1:c+2,52:63,15:19]=np.where(A[c-1:c+2,52:63,15:19]>0,A[c-1:c+2,52:63,15:19],WHITE); return A
def balloon(): # looks like a Bembel, the grey and blue cider jug
    A=arr(37,37,90); x,y=grid(37,37); R=np.hypot(x,y); a=np.arctan2(y,x); B=C(1); g=C(151); g2=C(20)
    A[16:21,16:21,0:6]=WOOD; A[17:20,17:20,1:6]=0; A[17,18,1:5]=CLO[0]; A[17,18,5]=SKIN; A[19,18,1:5]=CLO[2]; A[19,18,5]=SKIN
    for i in(16,20):
        for j in(16,20): A[i,j,6:17]=DARK
    A[17:20,17:20,15:17]=C(462,1,'flicker','#ff8a30')
    for z in range(17,90):
        t=(z-17)/72; r=3+13.5*math.sin(min(1,t/.55)*math.pi/2) if t<.55 else 8+8.5*math.cos((t-.55)/.3*math.pi/2) if t<.85 else 8+(t-.85)*9
        M=R<r; A[M,z]=np.where((abs(t-.13)<.03)|(abs(t-.84)<.025)|(abs((z-50)/2.5-6*np.sin(a*5))<1.3)|((int(z/2.5)-20)**2+((a*5%(2*math.pi))-4.7)**2*4<7),B,np.where(z%2,g,g2))[M]
    return A
def rowing(): 
    A=arr(17,34,7); A[8,0:34,0]=CLO[2]; A[7:10,3:31,0]=CLO[2]
    for k in range(8): y=5+k*3; A[8,y,1:4]=WHITE; A[8,y,4]=SKIN; A[8,y,5]=ch(HAIR); s=1 if k%2 else -1; A[(slice(9,17) if s>0 else slice(0,8)),y,1]=WHITE
    A[8,29,1:4]=RED; A[8,29,4]=SKIN; return A
def burst(c,c2,n):
    A=arr(61,61,152)
    for k in range(150):
        a=k*2.39996; h=1-2*(k+.5)/150; q=math.sqrt(1-h*h)
        for r in(8,14,19,23,26,28,29.5): A[int(30.5+r*q*math.cos(a)),int(30.5+r*q*math.sin(a)),int(79+r*h*2.5-(r/30)**2*5)]=c if r<24 else c2
    return A
names=dict(schiff='Ausflugsschiff',frachter='Frachtschiff',tram='Ebbelwei-Express',ice='Schneller Zug',flugzeug='Flugzeug',ballon='Bembel-Ballon',achter='Ruderboot',feuer1='Feuerwerk Gold',feuer2='Feuerwerk Rot',feuer3='Feuerwerk Blau')
F=dict(schiff=ship,frachter=cargo,tram=tram,ice=ice,flugzeug=plane,ballon=balloon,achter=rowing,feuer1=lambda:burst(C(14,1,None,'#ffd21f'),C(15,1,'flicker','#fff1cf'),1),feuer2=lambda:burst(C(353,1,None,'#ff4a5a'),C(29,1,'flicker','#ff9ad0'),2),feuer3=lambda:burst(C(73,1,None,'#4aa8ff'),C(118,1,'flicker','#9affea'),3))
for n,f in F.items(): A=f(); A.transpose(2,1,0).tofile(n+'.raw'); out[n]=list(A.shape); print(n,A.shape,int((A>0).sum()),'top',int(np.nonzero(A.any((0,1)))[0].max())+1)
json.dump(dict(pal=PAL,items=out,names=names,loose=['feuer1','feuer2','feuer3'],count={k:1 for k in('schiff','frachter','tram','ice','flugzeug','ballon','achter')}),open('extras.json','w'))
