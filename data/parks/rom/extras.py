# What moves in the story, into the current folder. All look to the front (south). Heights are written in half cells, at() turns them into layers (as in lib.py).
import numpy as np, json, math
PAL=[None]; out={}
def C(c,glow=0,fx=None,light=None): # c: code of an LDraw colour; light: what shines
    k=dict(color=c)
    if light:k['glowColor']=light
    if glow:k['glow']=glow
    if fx:k['effect']=fx
    if k not in PAL:PAL.append(k)
    return PAL.index(k)
U=lambda h:math.floor(h*1.25+.5+1e-6); at=lambda a,b=None:slice(U(a),U(a+1 if b is None else b)); box=lambda w,d,h:np.zeros((w,d,U(h)),np.uint8)
SKIN=C(371); HAIR=C(308); GOLD=C(14,.25,light='#f2c23e'); GILT=C(191); WOOD=C(86); WOOD2=C(6); WHITE=C(15); RED=C(4); BLUE=C(1); GREEN=C(2); PURP=C(22); IRON=C(71); BLACK=C(0); AMPH=C(450); LAMP=C(18,.9,light='#ffcf70'); GREY=C(71); GREY2=C(72); IVORY=C(15); ORANGE=C(462); TUN=[C(19),C(379),C(10)]; BAY=C(422); BAY2=C(6); WING=C(151)
def man(V,x,y,z,c,hat=HAIR): z=U(z); V[x,y,z:z+4]=c; V[x,y,z+4]=SKIN; V[x,y,z+5]=hat # 6 layers, as in the town
def quadriga(c): # four horses side by side and a light chariot
    def f():
        V=box(11,15,14)
        for k in range(4):
            x=1+k*3-(k>1)*1; x=[1,4,6,9][k]; h=[BAY,WHITE,WHITE,BAY][k] if c is not WHITE else BAY; g=(k%2)
            V[x,3+g,at(0,3)]=h; V[x,7,at(0,3)]=h; V[x,3:8,at(3,6)]=h; V[x,2:4,at(5,8)]=h; V[x,1:3,at(7,9)]=h; V[x,3,at(8)]=BAY2; V[x,8,at(4,6)]=BAY2; V[x,5,at(5)]=c
        V[1:10,5,at(6)]=WOOD2; V[5,5:11,at(5)]=WOOD2; V[5,5:7,at(6)]=WOOD2
        V[3:8,10:13,at(3)]=GILT; V[3:8,10,at(4,7)]=c; V[3,10:13,at(4,6)]=c; V[7,10:13,at(4,6)]=c
        for x in(2,8): V[x,10:13,at(1,3)]=GILT; V[x,11,at(0,4)]=GILT; V[x,10:13,at(3)]=GILT; V[x,11,at(1,3)]=WOOD2
        V[5,11,at(4,8)]=c; V[5,11,at(8)]=SKIN; V[5,11,at(9)]=c; V[5,10,at(7)]=c; V[4,11,at(4,7)]=c; V[6,11,at(4,7)]=c
        return V
    return f
def ship():
    V=box(13,35,34); c=6
    for y in range(35):
        w=int(min(5,1+y*.75,1+(34-y)*.8)); lift=int(max(0,(4-y)*.8,(y-29)*.7)); V[c-w+1:c+w,y,at(lift,lift+3)]=WOOD2; V[c-w:c+w+1,y,at(lift+2,lift+5)]=WOOD; V[c-w+1:c+w,y,at(lift+4)]=0; V[c-w+1:c+w,y,at(lift+3)]=WOOD if y%2 else WOOD2
        V[c-w,y,at(lift+4)]=RED; V[c+w,y,at(lift+4)]=RED
    V[3:10,8:13,at(4,7)]=AMPH; V[3:10,20:24,at(4,6)]=TUN[0]; V[4:9,20:24,at(6)]=TUN[0]
    V[3:10,26:32,at(4,9)]=WHITE; V[3:10,26:32,at(9)]=AMPH; V[c,24,at(4,7)]=WOOD2; V[4:9,25:26,at(6,8)]=WHITE
    V[c,33,at(5,12)]=GILT; V[c,31:34,at(11,13)]=GILT # the goose at the stern
    V[c:c+1,16,at(3,31)]=WOOD2; V[0:13,16,at(28,30)]=WOOD2
    for z in range(10,28): V[0:13,15,at(z)]=0; V[0:13,16,at(z)]=np.where(z%5==0,RED,WHITE); 
    V[c,16,at(31,33)]=RED; V[c,17,at(3,31)]=WOOD2
    man(V,4,15,4,TUN[1]); man(V,8,18,4,TUN[2]); man(V,c,27,10,TUN[0]); man(V,3,5,4,TUN[2]); return V
def elephant():
    V=box(9,19,30); c=4
    for y in(6,14):
        for x in(1,6): V[x:x+2,y:y+2,at(0,8)]=GREY2; V[x:x+2,y,0]=IVORY
    V[1:8,5:17,at(7,16)]=GREY; V[2:7,5:17,at(16,18)]=GREY; V[1:8,8:14,at(14,18)]=RED; V[1:8,8:14,at(13)]=GOLD
    V[2:7,1:6,at(10,18)]=GREY; V[3:6,2:6,at(18)]=GREY2; V[c,0:2,at(2,14)]=GREY2; V[0:2,4,at(9,17)]=GREY2; V[7:9,4,at(9,17)]=GREY2; V[2,1,at(15)]=BLACK; V[6,1,at(15)]=BLACK
    for x in(2,6): V[x,0:2,at(9,11)]=IVORY; V[x,0,at(11)]=IVORY
    V[c,17,at(8,15)]=GREY2; V[2:7,8:14,at(18)]=GOLD; V[2:7,8:14,at(19,22)]=WOOD; V[3:6,9:13,at(19,22)]=0; V[2,8,at(22,27)]=GILT; V[6,8,at(22,27)]=GILT; V[2,13,at(22,27)]=GILT; V[6,13,at(22,27)]=GILT; V[1:8,7:15,at(27)]=RED; V[1:8,7:15,at(28)]=RED; V[3:6,9:13,at(29)]=GOLD; man(V,c,10,19,WHITE); man(V,c,4,19,TUN[1]); V[c,3:5,at(18)]=GREY2; return V
def cohort():
    V=box(9,17,18)
    for j in range(4):
        for i in range(3):
            x,y=1+i*3,4+j*4-1
            if y>16: continue
            man(V,x,y,0,RED,IRON); V[x,y,at(1,3)]=IRON; V[x,y,at(5)]=RED; V[x-1:x+1,y-1,at(0,4)]=RED; V[x-1:x+1,y-1,at(2)]=GOLD
            if x+1<9: V[x+1,y,at(0,10)]=WOOD2; V[x+1,y,at(10)]=IRON
    man(V,4,1,0,PURP,IRON); V[5,1,at(0,13)]=WOOD2; V[4:7,1,at(13)]=GOLD; V[5,1,at(14,16)]=GOLD; V[4,1,at(14)]=GOLD; V[6,1,at(14)]=GOLD; man(V,7,1,0,RED,GOLD); return V
def litter():
    V=box(7,17,15)
    for x in(1,5):
        V[x,0:17,at(3)]=WOOD2
        for y in(1,14): V[x,y,at(0,3)]=TUN[0]; V[x,y+1,at(0,4)]=TUN[0]; V[x,y+1,at(4)]=SKIN; V[x,y+1,at(5)]=HAIR
    V[1:6,5:12,at(4)]=GILT; V[1:6,6,at(3)]=WOOD2; V[1:6,10,at(3)]=WOOD2
    for x in(1,5):
        for y in(5,11): V[x,y,at(5,11)]=GILT
    V[1:6,11,at(5,11)]=PURP; V[5,8:11,at(5,11)]=PURP; V[1:6,5:12,at(11)]=PURP; V[2:5,6:11,at(12)]=PURP; V[3,7:10,at(13)]=GOLD; V[2:5,8:11,at(5)]=WHITE; V[3,8:10,at(6,8)]=WHITE; V[3,8,at(8)]=SKIN; V[3,8,at(9)]=HAIR; return V
def cart():
    V=box(9,18,14)
    for x in(2,5): V[x:x+2,3,at(0,3)]=BAY2; V[x:x+2,6,at(0,3)]=BAY2; V[x:x+2,2:8,at(3,6)]=BAY; V[x:x+2,0:3,at(4,7)]=BAY; V[x,1,at(7)]=IVORY; V[x+1,1,at(7)]=IVORY
    V[1:8,3,at(6)]=WOOD2; V[4,3:11,at(5)]=WOOD2; V[2:7,9:17,at(4)]=WOOD; V[2,9:17,at(5,7)]=WOOD; V[6,9:17,at(5,7)]=WOOD; V[2:7,16,at(5,7)]=WOOD
    for x in(1,7):
        for y in(10,14): V[x,y:y+3,at(1,4)]=WOOD2; V[x,y+1,at(0,5)]=WOOD2; V[2:7,y+1,at(2,4)]=WOOD2 if x==1 else V[2:7,y+1,at(2,4)]
    V[3:6,10:16,at(5,8)]=AMPH; V[3,11:16:2,at(8,10)]=AMPH; V[5,11:16:2,at(8,10)]=AMPH; V[4,9,at(5,8)]=TUN[1]; V[4,9,at(8)]=SKIN; V[4,9,at(9)]=HAIR; V[2,9,at(7,11)]=WOOD2; V[2,8:10,at(11)]=WOOD2; V[2,8,at(8,11)]=LAMP; return V
def geese():
    V=box(14,14,8)
    for x,y in((2,2),(7,1),(11,4),(4,7),(9,9)):
        V[x,y+1,0]=ORANGE; V[x,y:y+4,at(1)]=WHITE; V[x-1:x+2,y+1:y+3,at(2)]=WING; V[x,y+3,at(2,4)]=WHITE; V[x,y,at(2,6)]=WHITE; V[x,y-1:y+1,at(5)]=ORANGE; V[x,y,at(6)]=WHITE; V[x,y+1,at(6)]=0
        V[x,y,at(4)]=WHITE
    return V
names=dict(rot='Rennwagen Rot',weiss='Rennwagen Weiß',blau='Rennwagen Blau',gruen='Rennwagen Grün',schiff='Kornschiff',elefant='Elefant',legion='Legionäre',saenfte='Sänfte',karren='Ochsenkarren',gaense='Gänse vom Kapitol')
F=dict(rot=quadriga(RED),weiss=quadriga(WHITE),blau=quadriga(BLUE),gruen=quadriga(GREEN),schiff=ship,elefant=elephant,legion=cohort,saenfte=litter,karren=cart,gaense=geese)
for n,f in F.items(): V=f(); V.transpose(2,1,0).tofile(n+'.raw'); out[n]=list(V.shape);
json.dump(dict(pal=PAL,items=out,names=names,count=dict(rot=1,weiss=1,blau=1,gruen=1,schiff=2)),open('extras.json','w')); print(out)
