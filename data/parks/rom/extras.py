# What moves in the story. All look to the front (south).
import numpy as np, json, math
PAL=[None]; out={}
def C(c,glow=0,fx=None):
    k=dict(color=c)
    if glow:k['glow']=glow
    if fx:k['effect']=fx
    if k not in PAL:PAL.append(k)
    return PAL.index(k)
SKIN=C('#d9a67c'); HAIR=C('#2b1d14'); GOLD=C('#f2c23e',.25); GILT=C('#d9a531'); WOOD=C('#7a5230'); WOOD2=C('#5d3d24'); WHITE=C('#f4f0e6'); RED=C('#b3262a'); BLUE=C('#2f6fa8'); GREEN=C('#3f8f4a'); PURP=C('#6d2a7a'); IRON=C('#a9b0b5'); BLACK=C('#26262a'); AMPH=C('#c77a48'); FIRE=C('#ff8a30',1,'flicker'); LAMP=C('#ffcf70',.9); GREY=C('#8b8c92'); GREY2=C('#74757c'); IVORY=C('#fbf6e6'); ORANGE=C('#f08a24'); TUN=[C('#c9a878'),C('#4f7fa8'),C('#6d9a55')]; BAY=C('#7b4a2c'); BAY2=C('#5e3820'); DUST=C('#d6ba7c')
def man(V,x,y,z,c,hat=HAIR): V[x,y,z:z+3]=c; V[x,y,z+3]=SKIN; V[x,y,z+4]=hat
def quadriga(c): # four horses side by side and a light chariot
    def f():
        V=np.zeros((11,15,14),np.uint8)
        for k in range(4):
            x=1+k*3-(k>1)*1; x=[1,4,6,9][k]; h=[BAY,WHITE,WHITE,BAY][k] if c is not WHITE else BAY; g=(k%2)
            V[x,3+g,0:3]=h; V[x,7,0:3]=h; V[x,3:8,3:6]=h; V[x,2:4,5:8]=h; V[x,1:3,7:9]=h; V[x,3,8]=BAY2; V[x,8,4:6]=BAY2; V[x,5,5]=c
        V[1:10,5,6]=WOOD2; V[5,5:11,5]=WOOD2; V[5,5:7,6]=WOOD2
        V[3:8,10:13,3]=GILT; V[3:8,10,4:7]=c; V[3,10:13,4:6]=c; V[7,10:13,4:6]=c
        for x in(2,8): V[x,10:13,1:3]=GILT; V[x,11,0:4]=GILT; V[x,10:13,3]=GILT; V[x,11,1:3]=WOOD2
        V[5,11,4:8]=c; V[5,11,8]=SKIN; V[5,11,9]=c; V[5,10,7]=c; V[4,11,4:7]=c; V[6,11,4:7]=c
        return V
    return f
def ship():
    V=np.zeros((13,35,34),np.uint8); c=6
    for y in range(35):
        w=int(min(5,1+y*.75,1+(34-y)*.8)); lift=int(max(0,(4-y)*.8,(y-29)*.7)); V[c-w+1:c+w,y,lift:lift+3]=WOOD2; V[c-w:c+w+1,y,lift+2:lift+5]=WOOD; V[c-w+1:c+w,y,lift+4]=0; V[c-w+1:c+w,y,lift+3]=WOOD if y%2 else WOOD2
        V[c-w,y,lift+4]=RED; V[c+w,y,lift+4]=RED
    V[3:10,8:13,4:7]=AMPH; V[3:10,20:24,4:6]=TUN[0]; V[4:9,20:24,6]=TUN[0]
    V[3:10,26:32,4:9]=WHITE; V[3:10,26:32,9]=AMPH; V[c,24,4:7]=WOOD2; V[4:9,25:26,6:8]=WHITE
    V[c,33,5:12]=GILT; V[c,31:34,11:13]=GILT # the goose at the stern
    V[c:c+1,16,3:31]=WOOD2; V[0:13,16,28:30]=WOOD2
    for z in range(10,28): V[0:13,15,z]=0; V[0:13,16,z]=np.where(z%5==0,RED,WHITE); 
    V[c,16,31:33]=RED; V[c,17,3:31]=WOOD2
    man(V,4,15,4,TUN[1]); man(V,8,18,4,TUN[2]); man(V,c,27,10,TUN[0]); man(V,3,5,4,TUN[2]); return V
def elephant():
    V=np.zeros((9,19,30),np.uint8); c=4
    for y in(6,14):
        for x in(1,6): V[x:x+2,y:y+2,0:8]=GREY2; V[x:x+2,y,0]=IVORY
    V[1:8,5:17,7:16]=GREY; V[2:7,5:17,16:18]=GREY; V[1:8,8:14,14:18]=RED; V[1:8,8:14,13]=GOLD
    V[2:7,1:6,10:18]=GREY; V[3:6,2:6,18]=GREY2; V[c,0:2,2:14]=GREY2; V[0:2,4,9:17]=GREY2; V[7:9,4,9:17]=GREY2; V[2,1,15]=BLACK; V[6,1,15]=BLACK
    for x in(2,6): V[x,0:2,9:11]=IVORY; V[x,0,11]=IVORY
    V[c,17,8:15]=GREY2; V[2:7,8:14,18]=GOLD; V[2:7,8:14,19:22]=WOOD; V[3:6,9:13,19:22]=0; V[2,8,22:27]=GILT; V[6,8,22:27]=GILT; V[2,13,22:27]=GILT; V[6,13,22:27]=GILT; V[1:8,7:15,27]=RED; V[1:8,7:15,28]=RED; V[3:6,9:13,29]=GOLD; man(V,c,10,19,WHITE); man(V,c,4,19,TUN[1]); V[c,3:5,18]=GREY2; return V
def cohort():
    V=np.zeros((9,17,18),np.uint8)
    for j in range(4):
        for i in range(3):
            x,y=1+i*3,4+j*4-1
            if y>16: continue
            man(V,x,y,0,RED,IRON); V[x,y,1:3]=IRON; V[x,y,5]=RED; V[x-1:x+1,y-1,0:4]=RED; V[x-1:x+1,y-1,2]=GOLD
            if x+1<9: V[x+1,y,0:10]=WOOD2; V[x+1,y,10]=IRON
    man(V,4,1,0,PURP,IRON); V[5,1,0:13]=WOOD2; V[4:7,1,13]=GOLD; V[5,1,14:16]=GOLD; V[4,1,14]=GOLD; V[6,1,14]=GOLD; man(V,7,1,0,RED,GOLD); return V
def litter():
    V=np.zeros((7,17,15),np.uint8)
    for x in(1,5):
        V[x,0:17,3]=WOOD2
        for y in(1,14): V[x,y,0:3]=TUN[0]; V[x,y+1,0:4]=TUN[0]; V[x,y+1,4]=SKIN; V[x,y+1,5]=HAIR
    V[1:6,5:12,4]=GILT; V[1:6,6,3]=WOOD2; V[1:6,10,3]=WOOD2
    for x in(1,5):
        for y in(5,11): V[x,y,5:11]=GILT
    V[1:6,11,5:11]=PURP; V[5,8:11,5:11]=PURP; V[1:6,5:12,11]=PURP; V[2:5,6:11,12]=PURP; V[3,7:10,13]=GOLD; V[2:5,8:11,5]=WHITE; V[3,8:10,6:8]=WHITE; V[3,8,8]=SKIN; V[3,8,9]=HAIR; return V
def cart():
    V=np.zeros((9,18,14),np.uint8)
    for x in(2,5): V[x:x+2,3,0:3]=BAY2; V[x:x+2,6,0:3]=BAY2; V[x:x+2,2:8,3:6]=BAY; V[x:x+2,0:3,4:7]=BAY; V[x,1,7]=IVORY; V[x+1,1,7]=IVORY
    V[1:8,3,6]=WOOD2; V[4,3:11,5]=WOOD2; V[2:7,9:17,4]=WOOD; V[2,9:17,5:7]=WOOD; V[6,9:17,5:7]=WOOD; V[2:7,16,5:7]=WOOD
    for x in(1,7):
        for y in(10,14): V[x,y:y+3,1:4]=WOOD2; V[x,y+1,0:5]=WOOD2; V[2:7,y+1,2:4]=WOOD2 if x==1 else V[2:7,y+1,2:4]
    V[3:6,10:16,5:8]=AMPH; V[3,11:16:2,8:10]=AMPH; V[5,11:16:2,8:10]=AMPH; V[4,9,5:8]=TUN[1]; V[4,9,8]=SKIN; V[4,9,9]=HAIR; V[2,9,7:11]=WOOD2; V[2,8:10,11]=WOOD2; V[2,8,8:11]=LAMP; return V
WING=C('#dcd6c8')
def geese():
    V=np.zeros((14,14,8),np.uint8)
    for x,y in((2,2),(7,1),(11,4),(4,7),(9,9)):
        V[x,y+1,0]=ORANGE; V[x,y:y+4,1]=WHITE; V[x-1:x+2,y+1:y+3,2]=WING; V[x,y+3,2:4]=WHITE; V[x,y,2:6]=WHITE; V[x,y-1:y+1,5]=ORANGE; V[x,y,6]=WHITE; V[x,y+1,6]=0
        V[x,y,4]=WHITE
    return V
names=dict(rot='Rennwagen Rot',weiss='Rennwagen Weiß',blau='Rennwagen Blau',gruen='Rennwagen Grün',schiff='Kornschiff',elefant='Elefant',legion='Legionäre',saenfte='Sänfte',karren='Ochsenkarren',gaense='Gänse vom Kapitol')
F=dict(rot=quadriga(RED),weiss=quadriga(WHITE),blau=quadriga(BLUE),gruen=quadriga(GREEN),schiff=ship,elefant=elephant,legion=cohort,saenfte=litter,karren=cart,gaense=geese)
for n,f in F.items(): V=f(); V.transpose(2,1,0).tofile(n+'.raw'); out[n]=list(V.shape); np.save('shots/x-'+n,V)
json.dump(dict(pal=PAL,items=out,names=names,count=dict(rot=1,weiss=1,blau=1,gruen=1,schiff=2)),open('extras.json','w')); json.dump(PAL,open('expal.json','w')); print(out)
