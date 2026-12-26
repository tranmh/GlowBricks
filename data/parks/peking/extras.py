# What moves in the story: the dancing dragon, a paper kite, a camel, the sedan chair of the emperor and a dragon boat. The dragon is drawn twice as fine.
# Layers are 0.4 cells high. The heights were first drawn in half cells: U turns such a height into layers, zz is the middle of each layer in half cells.
import numpy as np, json, math
U=lambda h:int(math.floor(h*1.25+.5)); PAL=[None]; out={}
def S(a,b): return slice(U(a),U(b))
def C(c,light=None,glow=0,fx=None): # LDraw code, colour of the light, how bright, effect
    k=dict(color=c)
    if glow:k['glow']=glow; k['glowColor']=light
    if fx:k['effect']=fx
    if k not in PAL:PAL.append(k)
    return PAL.index(k)
RED=C(4); RED2=C(320); GOLD=C(14,'#ffc83a',.35); GOLD2=C(180); GREEN=C(2); WHITE=C(15); BLACK=C(0); EYE=C(226,'#fff27a',1); FIRE=C(462,'#ff7a2a',1,'flicker'); PEARL=C(18,'#ffe9a8',1,'pulse')
WOOD=C(70); SKIN=C(371); HAIR=C(308); BLUE=C(1); YEL=C(191); FUR=C(84); FUR2=C(422); CLOTH=C(4); TEAL=C(3)
zz=lambda n:(np.arange(n)+.5)*.8
def man(V,x,y,c,leg=None,hat=HAIR,s=2): V[x:x+s,y:y+s,S(0,2*s)]=c; V[x:x+s,y:y+s,S(0,s)]=leg or c; V[x:x+s,y:y+s,S(2*s,3*s)]=SKIN; V[x:x+s,y:y+s,S(3*s,4*s-1)]=hat # stands on the ground
def dragon(): # looks to the front, runs along y
    NX,NY,NZ=36,126,75; V=np.zeros((NX,NY,NZ),np.uint8); cx=18; x,z=np.meshgrid(np.arange(NX)+.5,zz(NZ),indexing='ij')
    px=lambda y:cx+7*math.sin((y-18)/15); pz=lambda y:27+7*math.sin((y-10)/11)
    for y in range(18,124):
        t=(y-18)/106; r=4.2*(1-.75*max(0,t-.6)/.4); X0,Z0=px(y),pz(y); d=np.hypot(x-X0,(z-Z0)/2); m=d<r; c=np.where((z-Z0)/2<-r*.45,GOLD2,np.where(((y+np.abs(x-X0)*.8)//3)%2<1,RED,GOLD2)); V[:,y,:][m]=c[m]
        k=(np.abs(x-X0)<1)&((z-Z0)/2>=r-.6)&((z-Z0)/2<r+1.2+(y%4<2)); V[:,y,:][k]=GREEN if y%4<2 else GOLD
    for y in range(26,122,12): # the bearers with their poles
        a=int(px(y)); z1=int(pz(y)); r=4.2 if y<80 else 3; V[a,y:y+2,S(0,max(10,z1-4))]=WOOD; man(V,a-1,y+2,RED if (y//12)%2 else YEL,BLACK); V[a-1:a+1,y+1:y+2,S(9,11)]=SKIN
    hx,hz=px(18),pz(18); g=np.arange(NY)+.5; X3,Y3,Z3=np.meshgrid(np.arange(NX)+.5,g,zz(NZ),indexing='ij')
    h=((X3-hx)/5.6)**2+((Y3-15)/6.5)**2+((Z3-hz)/2/5.2)**2<1; V[h]=RED; sn=((X3-hx)/4.2)**2+((Y3-8)/5)**2+((Z3-hz+1)/2/3)**2<1; V[sn]=GOLD2; mouth=(np.abs(X3-hx)<3.4)&(Y3<9)&(np.abs(Z3-hz+2.5)<1.6); V[mouth]=0; V[(np.abs(X3-hx)<1.2)&(Y3>3)&(Y3<11)&(np.abs(Z3-hz+3)<1)]=FIRE; V[(np.abs(X3-hx)<3.4)&(Y3>=4)&(Y3<5)&(np.abs(Z3-hz+1.5)<.8)&((X3.astype(int)%2)==0)]=WHITE
    a=int(round(hx)); b=int(round(hz))
    for s in(-1,1): q=(np.abs(X3-hx-s*3.4)<1.6)&(np.abs(Y3-10.5)<1.6)&(np.abs(Z3-hz-7)<3); V[q]=WHITE; V[q&(Y3<10)&(np.abs(X3-hx-s*3.4)<1.1)]=EYE; [V.__setitem__((slice(a+s*3-1,a+s*3+1),slice(16+k//2,18+k//2),S(b+8+k,b+10+k)),GOLD) for k in range(0,10)]; V[a+s*6-1:a+s*6+1,14:22,S(b-4,b+6)]=GREEN
    V[a-1:a+1,1:3,S(b-14,b-10)]=0; V[a-3:a+3,14:22,S(b-11,b-9)]=GOLD
    man(V,a-7 if a>8 else a+7,3,YEL,BLACK); u=a-7 if a>8 else a+7; V[u,2,S(0,b+2)]=WOOD; P=((X3-u-.5)/3)**2+((Y3-2.8)/2.8)**2+((Z3-b-5)/5.5)**2<1; V[P]=PEARL
    V[a,16:18,S(0,b-4)]=WOOD; man(V,a-1,18,RED,BLACK); return V
def kite(): # a swallow, stands upright
    V=np.zeros((25,5,50),np.uint8); c=12
    for i in range(-11,12):
        a=abs(i); z0=22+int(a*.5); V[c+i,1,S(z0-(4 if a<9 else 2),z0+5-a//4)]=[RED,GOLD,BLUE,WHITE][(a//2)%4]
    for q in range(U(8),U(34)): k=(q+.5)*.8; w=3 if 15<=k<30 else 2; V[c-w:c+w+1,1,q]=BLACK if k<20 else WHITE if k<26 else BLACK
    V[c-2:c-1,0,S(28,30)]=EYE; V[c+2:c+3,0,S(28,30)]=EYE; V[c-1:c+2,0,S(24,27)]=GOLD
    for s in(-1,1):
        for q in range(U(11)): k=int((q+.5)*.8); x=c+s*(2+k//2); V[min(x,x+s):max(x,x+s)+1,1,U(11)-1-q]=RED if k%4<2 else BLACK
        x=c+s*7; V[min(x,x+s):max(x,x+s)+1,1,0]=BLACK
    return V
def camel():
    V=np.zeros((7,15,28),np.uint8); c=3
    for y in(4,10):
        for x in(1,5): V[x,y,S(0,7)]=FUR2; V[x,y,0]=BLACK
    V[1:6,3:12,S(6,11)]=FUR; V[2:5,4:7,S(11,14)]=FUR2; V[2:5,9:12,S(11,14)]=FUR2; V[1:6,7:9,S(8,12)]=CLOTH; V[0:7,7:9,S(7,8)]=GOLD; V[0,6:10,S(5,9)]=TEAL; V[6,6:10,S(5,9)]=TEAL
    V[c,1:4,S(8,11)]=FUR; V[c,1:3,S(10,16)]=FUR; V[2:5,0:3,S(15,18)]=FUR; V[2,1,S(17,18)]=BLACK; V[4,1,S(17,18)]=BLACK; V[2:5,2,U(18)]=FUR2; V[c,0,S(14,15)]=CLOTH; V[c,12,S(6,9)]=FUR2
    V[c-1:c+2,7:9,S(12,15)]=BLUE; V[c,7:9,S(15,17)]=SKIN; V[c,7:9,U(17)]=YEL; return V
def sedan():
    V=np.zeros((17,41,32),np.uint8); c=8
    V[c-3:c+4,16:25,S(5,6)]=GOLD2; V[c-3:c+4,16:25,S(6,15)]=YEL; V[c-2:c+3,17:24,S(6,15)]=0; V[c-1:c+2,16,S(7,13)]=0; V[c-3:c+4,24,S(8,12)]=RED
    for x in(c-3,c+3): V[x,16,S(5,15)]=RED; V[x,24,S(5,15)]=RED; V[x,18:23,S(9,12)]=RED
    for k,r in enumerate((5,5,4,3,2,1)): V[c-r:c+r+1,20-r:21+r,U(15)+k]=YEL if k%2 or not k else GOLD # layers; the eaves are two thick, or their edge would hang on nothing
    t=U(15)+6; V[c,20,t:t+4]=GOLD; V[c-1:c+2,19:23,S(6,8)]=RED; V[c,20:22,S(8,10)]=YEL; V[c,20:22,U(10)]=SKIN; V[c,20:22,U(10)+1]=BLACK
    for x in(c-4,c+4): V[x,8:33,S(4,6)]=WOOD; V[c-4:c+5,17,U(4)]=WOOD; V[c-4:c+5,23,U(4)]=WOOD; V[c-4:c+5,20,U(4)]=WOOD; V[x,16:25,U(6)-1]=GOLD2
    for y in(9,12,28,31):
        for x in(c-4,c+4): V[x,y,0:6]=RED; V[x,y,6:8]=WOOD; V[x,y+1,0:8]=RED; V[x,y+1,8]=SKIN; V[x,y+1,9]=BLACK # layers
    for y in(2,6,34,38):
        for x in(c-6,c+6): V[x,y,0:3]=BLUE; V[x,y,3]=SKIN; V[x,y,4]=RED; V[x,y+1,S(0,16)]=WOOD; V[x-(x>c)*1:x+(x<c)*1+1,y+1,S(11,16)]=[RED,YEL][(y//2)%2]
    for x,y in((c-1,4),(c+1,4)): V[x,y,0:3]=TEAL; V[x,y,3]=SKIN; V[x,y,4]=BLACK
    return V
def boat():
    V=np.zeros((13,41,28),np.uint8); c=6
    for y in range(3,38):
        w=min(2,(y-1)//3,(39-y)//3); V[c-w:c+w+1,y,S(0,2)]=RED2; V[c-w:c+w+1,y,S(2,4)]=RED if y%4<2 else GOLD2
        if w>1 and 5<y<35: V[c-w+1:c+w,y,4]=0
    V[c,1:4,S(2,9)]=RED; V[c-1:c+2,0:4,S(8,12)]=GOLD; V[c-1,1,U(12)-1]=EYE; V[c+1,1,U(12)-1]=EYE; V[c,3:5,S(11,14)]=GREEN; V[c,0,S(8,9)]=FIRE; V[c,37:40,S(3,10)]=GREEN; V[c,39,S(9,14)]=GOLD
    for y in range(8,32,4):
        for s in(-1,1): x=c+s; V[x,y,4:7]=BLUE if y%8 else YEL; V[x,y,7]=SKIN; V[x,y,8]=HAIR; V[x+s,y,5]=WOOD; V[min(x+s,x+4*s):max(x+s,x+4*s)+1,y,6]=WOOD; V[x+4*s,y,1:7]=WOOD # layers; the oar lies on a block on the gunwale
    V[c-1:c+2,20:23,S(3,6)]=RED; V[c,34,S(3,8)]=RED; V[c,34,U(8)]=SKIN; V[c,34,U(8)+1]=BLACK; return V
for n,f in(('dragon',dragon),('kite',kite),('camel',camel),('sedan',sedan),('boat',boat)): V=f(); V.transpose(2,1,0).tofile(n+'.raw'); out[n]=list(V.shape)
json.dump(dict(pal=PAL,items=out),open('extras.json','w')); print(out)
