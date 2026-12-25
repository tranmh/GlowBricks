# What moves in the story: the dancing dragon, a paper kite, a camel, the sedan chair of the emperor and a dragon boat. The dragon is drawn twice as fine.
import numpy as np, json, math
PAL=[None]; out={}
def C(c,glow=0,fx=None):
    k=dict(color=c)
    if glow:k['glow']=glow
    if fx:k['effect']=fx
    if k not in PAL:PAL.append(k)
    return PAL.index(k)
RED=C('#d3261c'); RED2=C('#b01c15'); GOLD=C('#ffc83a',.35); GOLD2=C('#e8a020'); GREEN=C('#2c9a5c'); WHITE=C('#f8f4ea'); BLACK=C('#26262a'); EYE=C('#fff27a',1); FIRE=C('#ff7a2a',1,'flicker'); PEARL=C('#ffe9a8',1,'pulse')
WOOD=C('#7a4d2b'); SKIN=C('#e2b184'); HAIR=C('#241c18'); BLUE=C('#2f5f9e'); YEL=C('#f2b52c'); FUR=C('#b98a54'); FUR2=C('#a07543'); CLOTH=C('#c0392b'); TEAL=C('#2a8a90')
def man(V,x,y,z,c,leg=None,hat=HAIR,s=2): V[x:x+s,y:y+s,z:z+2*s]=c; V[x:x+s,y:y+s,z:z+s]=leg or c; V[x:x+s,y:y+s,z+2*s:z+3*s]=SKIN; V[x:x+s,y:y+s,z+3*s:z+4*s-1]=hat
def dragon(): # looks to the front, runs along y
    NX,NY,NZ=36,126,60; V=np.zeros((NX,NY,NZ),np.uint8); cx=18; x,z=np.meshgrid(np.arange(NX)+.5,np.arange(NZ)+.5,indexing='ij')
    px=lambda y:cx+7*math.sin((y-18)/15); pz=lambda y:27+7*math.sin((y-10)/11)
    for y in range(18,124):
        t=(y-18)/106; r=4.2*(1-.75*max(0,t-.6)/.4); X0,Z0=px(y),pz(y); d=np.hypot(x-X0,(z-Z0)/2); m=d<r; c=np.where((z-Z0)/2<-r*.45,GOLD2,np.where(((y+np.abs(x-X0)*.8)//3)%2<1,RED,GOLD2)); V[:,y,:][m]=c[m]
        k=(np.abs(x-X0)<1)&((z-Z0)/2>=r-.6)&((z-Z0)/2<r+1.2+(y%4<2)); V[:,y,:][k]=GREEN if y%4<2 else GOLD
    for y in range(26,122,12): # the bearers with their poles
        a=int(px(y)); z1=int(pz(y)); r=4.2 if y<80 else 3; V[a,y:y+2,0:max(10,z1-4)]=WOOD; man(V,a-1,y+2,0,RED if (y//12)%2 else YEL,BLACK); V[a-1:a+1,y+1:y+2,9:11]=SKIN
    hx,hz=px(18),pz(18); g=np.arange(NY)+.5; X3,Y3,Z3=np.meshgrid(np.arange(NX)+.5,g,np.arange(NZ)+.5,indexing='ij')
    h=((X3-hx)/5.6)**2+((Y3-15)/6.5)**2+((Z3-hz)/2/5.2)**2<1; V[h]=RED; sn=((X3-hx)/4.2)**2+((Y3-8)/5)**2+((Z3-hz+1)/2/3)**2<1; V[sn]=GOLD2; mouth=(np.abs(X3-hx)<3.4)&(Y3<9)&(np.abs(Z3-hz+2.5)<1.6); V[mouth]=0; V[(np.abs(X3-hx)<1.2)&(Y3>3)&(Y3<11)&(np.abs(Z3-hz+3)<1)]=FIRE; V[(np.abs(X3-hx)<3.4)&(Y3>=4)&(Y3<5)&(np.abs(Z3-hz+1.5)<.8)&((X3.astype(int)%2)==0)]=WHITE
    a=int(round(hx)); b=int(round(hz))
    for s in(-1,1): q=(np.abs(X3-hx-s*3.4)<1.6)&(np.abs(Y3-10.5)<1.6)&(np.abs(Z3-hz-7)<3); V[q]=WHITE; V[q&(Y3<10)&(np.abs(X3-hx-s*3.4)<1.1)]=EYE; [V.__setitem__((slice(a+s*3-1,a+s*3+1),slice(16+k//2,18+k//2),slice(b+8+k,b+10+k)),GOLD) for k in range(0,10)]; V[a+s*6-1:a+s*6+1,14:22,b-4:b+6]=GREEN
    V[a-1:a+1,1:3,b-14:b-10]=0; V[a-3:a+3,14:22,b-11:b-9]=GOLD
    man(V,a-7 if a>8 else a+7,3,0,YEL,BLACK); u=a-7 if a>8 else a+7; V[u,2,0:b+2]=WOOD; P=((X3-u-.5)/3)**2+((Y3-2.8)/2.8)**2+((Z3-b-5)/5.5)**2<1; V[P]=PEARL
    V[a,16:18,0:b-4]=WOOD; man(V,a-1,18,0,RED,BLACK); return V
def kite(): # a swallow, stands upright
    V=np.zeros((25,5,40),np.uint8); c=12
    for i in range(-11,12):
        a=abs(i); z0=22+int(a*.5); V[c+i,1,z0-(4 if a<9 else 2):z0+5-a//4]=[RED,GOLD,BLUE,WHITE][(a//2)%4]
    for k in range(8,34): w=3 if 14<k<30 else 2; V[c-w:c+w+1,1,k]=BLACK if k<20 else WHITE if k<26 else BLACK
    V[c-2:c-1,0,28:30]=EYE; V[c+2:c+3,0,28:30]=EYE; V[c-1:c+2,0,24:27]=GOLD
    for s in(-1,1):
        for k in range(12): x=c+s*(2+k//2); V[min(x,x+s):max(x,x+s)+1,1,10-k if 10-k>=0 else 0]=RED if k%4<2 else BLACK
    return V
def camel():
    V=np.zeros((7,15,22),np.uint8); c=3
    for y in(4,10):
        for x in(1,5): V[x,y,0:7]=FUR2; V[x,y,0]=BLACK
    V[1:6,3:12,6:11]=FUR; V[2:5,4:7,11:14]=FUR2; V[2:5,9:12,11:14]=FUR2; V[1:6,7:9,8:12]=CLOTH; V[0:7,7:9,7:8]=GOLD; V[0,6:10,5:9]=TEAL; V[6,6:10,5:9]=TEAL
    V[c,1:4,8:11]=FUR; V[c,1:3,10:16]=FUR; V[2:5,0:3,15:18]=FUR; V[2,1,17]=BLACK; V[4,1,17]=BLACK; V[2:5,2,18]=FUR2; V[c,0,14:15]=CLOTH; V[c,12,6:9]=FUR2
    V[c-1:c+2,7:9,12:15]=BLUE; V[c,7:9,15:17]=SKIN; V[c,7:9,17]=YEL; return V
def sedan():
    V=np.zeros((17,41,26),np.uint8); c=8
    V[c-3:c+4,16:25,5:6]=GOLD2; V[c-3:c+4,16:25,6:15]=YEL; V[c-2:c+3,17:24,6:15]=0; V[c-1:c+2,16,7:13]=0; V[c-3:c+4,24,8:12]=RED
    for x in(c-3,c+3): V[x,16,5:15]=RED; V[x,24,5:15]=RED; V[x,18:23,9:12]=RED
    for k,r in enumerate((5,4,3,2,1)): V[c-r:c+r+1,20-r:21+r,15+k]=GOLD if k%2 else YEL
    V[c,20,20:23]=GOLD; V[c-1:c+2,19:23,6:8]=RED; V[c,20:22,8:10]=YEL; V[c,20:22,10]=SKIN; V[c,20:22,11]=BLACK
    for x in(c-4,c+4): V[x,8:33,4:6]=WOOD; V[c-4:c+5,17,4]=WOOD; V[c-4:c+5,23,4]=WOOD; V[c-4:c+5,20,4]=WOOD; V[x,16:25,5]=GOLD2
    for y in(9,12,28,31):
        for x in(c-4,c+4): V[x,y,0:4]=RED; V[x,y,4]=SKIN; V[x,y,5]=WOOD; V[x,y+1,0:6]=RED; V[x,y+1,6]=SKIN; V[x,y+1,7]=BLACK; V[x,y,4]=RED
    for y in(2,6,34,38):
        for x in(c-6,c+6): V[x,y,0:3]=BLUE; V[x,y,3]=SKIN; V[x,y,4]=RED; V[x,y+1,0:16]=WOOD; V[x-(x>c)*1:x+(x<c)*1+1,y+1,11:16]=[RED,YEL][(y//2)%2]
    for x,y in((c-1,4),(c+1,4)): V[x,y,0:3]=TEAL; V[x,y,3]=SKIN; V[x,y,4]=BLACK
    return V
def boat():
    V=np.zeros((13,41,22),np.uint8); c=6
    for y in range(3,38):
        w=min(2,(y-1)//3,(39-y)//3); V[c-w:c+w+1,y,0:2]=RED2; V[c-w:c+w+1,y,2:4]=RED if y%4<2 else GOLD2
        if w>1 and 5<y<35: V[c-w+1:c+w,y,3]=0
    V[c,1:4,2:9]=RED; V[c-1:c+2,0:4,8:12]=GOLD; V[c-1,1,11]=EYE; V[c+1,1,11]=EYE; V[c,3:5,11:14]=GREEN; V[c,0,8]=FIRE; V[c,37:40,3:10]=GREEN; V[c,39,9:14]=GOLD
    for y in range(8,32,4):
        for s in(-1,1): x=c+s; V[x,y,3:6]=BLUE if y%8 else YEL; V[x,y,6]=SKIN; V[x,y,7]=HAIR; V[min(x+s,x+4*s):max(x+s,x+4*s)+1,y,4]=WOOD; V[x+4*s,y,1:5]=WOOD
    V[c-1:c+2,20:23,3:6]=RED; V[c,34,3:8]=RED; V[c,34,8]=SKIN; V[c,34,9]=BLACK; return V
for n,f in(('dragon',dragon),('kite',kite),('camel',camel),('sedan',sedan),('boat',boat)): V=f(); V.transpose(2,1,0).tofile(n+'.raw'); out[n]=list(V.shape)
json.dump(dict(pal=PAL,items=out),open('extras.json','w')); print(out)
