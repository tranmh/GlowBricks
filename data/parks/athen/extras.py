# What moves in the story. Everything looks to the front (-y). The boxes are given in half cells, as they were first drawn; Half turns their levels into layers of 0.4 cells.
# Whole bricks (fix, man) are given in layers.
import json
from canvas import *
U=lambda h:int(h*1.25+.5)
class Half(Canvas):
    def __init__(s,x,y,z): super().__init__(x,y,U(z))
    def box(s,x0,x1,y0,y1,z0,z1,c): super().box(x0,x1,y0,y1,U(z0),U(z1),c)
WOOD=C(422,'#8a5a34'); WOOD2=C(70,'#6f4527'); RED=C(4,'#c0392b'); WHITE=C(15,'#f7f2e4'); BLUE=C(1,'#2f62ad'); GOLD=C(14,'#f3c142',.35); BRONZE=C(84,'#b07f3c'); BLACK=C(0,'#2a2724'); SKIN=C(371,'#dba67a'); HAIR=C(308,'#3a2519'); BROWN=C(84,'#a87c50',.22); BROWN2=C(86,'#7d5a3a',.15); CREAM=C(19,'#eadcc0'); DOWN=C(19,'#eadcc0',.3); EYE=C(14,'#ffd23b',.8); YEL=C(191,'#efb93a'); PURP=C(218,'#7d4a93'); GREEN=C(10,'#5e9c58'); HORSE=C(15,'#f1ece2'); HORSE2=C(128,'#a8673a'); DOL=C(379,'#5b86a8'); DOL2=C(15,'#dfe9ee')
def man(A,x,y,z,c,h=HAIR): A.fix('round-brick-1x1',x,y,z,c); A.fix('round-plate-1x1',x,y,z+3,SKIN); A.fix('round-plate-1x1',x,y,z+4,h)
def trireme():
    A=Half(17,47,40); c=8
    for y in range(4,43):
        w=min(3,1+(y-4)//3,1+(42-y)//2); A.box(c-min(w,2),c+min(w,2)+1,y,y+1,0,2,BLACK); A.box(c-w,c+w+1,y,y+1,2,4,WOOD); A.box(c-w,c+w+1,y,y+1,4,5,RED); A.box(c-w,c+w+1,y,y+1,5,6,WOOD)
        if 7<y<39: A.box(c-w,c+w+1,y,y+1,6,7,WOOD2); A.box(c-w+1,c+w,y,y+1,5,7,0)
    A.box(c-1,c+2,8,39,5,6,WOOD2)
    A.box(c-1,c+2,1,5,1,3,BRONZE); A.box(c,c+1,0,2,1,3,BRONZE); A.box(c-1,c+2,4,7,2,8,WOOD); A.box(c,c+1,3,5,3,11,WOOD); A.box(c,c+1,2,4,10,12,GOLD)
    for s in(-1,1): A.box(c+s,c+s+1,4,5,5,7,WHITE); A.box(c+s,c+s+1,4,5,5,6,BLUE)
    for k in range(9): A.box(c-1,c+2,40+min(k//2,3),42+min(k//2,3),4+k,6+k,WOOD if k<6 else GOLD)
    A.box(c,c+1,42,45,12,15,GOLD)
    for y in range(10,38,3): # the oars
        for s in(-1,1):
            a,b=(c+3,c+8) if s>0 else (c-7,c-2); A.box(a,b,y,y+1,4,5,CREAM); x=c+7*s; A.box(x,x+1,y,y+1,1,5,CREAM); A.box(x,x+1,y,y+2,0,2,WHITE); man(A,c+s,y+1,U(6),[RED,WHITE,BLUE][(y//3)%3])
    A.box(c,c+1,22,23,6,34,WOOD2); A.box(c-7,c+8,21,22,28,29,WOOD2); A.box(c,c+1,21,22,28,29,WOOD2)
    for x in range(c-6,c+7): A.box(x,x+1,21,22,14,28,WHITE if (x-c+6)//3%2==0 else RED)
    for x in range(c-2,c+3): A.box(x,x+1,21,22,18,24,BLUE)
    A.box(c-1,c+2,20,21,19,23,GOLD); A.box(c-1,c,20,21,21,22,BLACK); A.box(c+1,c+2,20,21,21,22,BLACK); A.box(c,c+1,22,23,34,36,RED); A.box(c,c+1,22,26,35,37,RED)
    man(A,c,9,U(6),BRONZE,GOLD); man(A,c,37,U(6),PURP); return A
def horse(A,x,y,z,c):
    for i in(0,1):
        for j in(1,5): A.box(x+i,x+i+1,y+j,y+j+1,z,z+3,c)
    A.box(x,x+2,y+1,y+6,z+3,z+6,c); A.box(x,x+2,y,y+2,z+5,z+9,c); A.box(x,x+2,y-1,y+1,z+7,z+9,c); A.box(x,x+2,y+1,y+2,z+6,z+10,BROWN2); A.box(x,x+1,y+6,y+7,z+3,z+6,BROWN2)
def chariot():
    A=Half(9,18,14)
    for x,c in((1,HORSE),(6,HORSE)): horse(A,x,1,0,c)
    A.box(3,6,4,5,4,5,WOOD); A.box(1,8,4,5,6,7,GOLD); A.box(4,5,4,12,4,5,WOOD); A.box(2,7,11,15,3,4,WOOD2); A.box(2,7,11,12,4,7,RED); A.box(2,3,11,14,4,6,RED); A.box(6,7,11,14,4,6,RED); A.box(3,6,11,12,7,8,GOLD)
    for x in(1,7): A.box(x,x+1,11,15,1,5,GOLD); A.box(x,x+1,12,14,0,6,GOLD); A.box(x,x+1,12,14,2,4,WOOD2)
    A.box(2,7,12,14,2,3,WOOD2); man(A,4,13,U(4),BLUE); A.box(4,5,12,13,4,5,WOOD); return A
def owl(): # on spread wings
    A=Half(27,13,16); c=13
    A.box(c-2,c+3,4,9,2,9,BROWN); A.box(c-1,c+2,3,5,3,8,DOWN); A.box(c-1,c+2,5,8,1,2,BROWN)
    for i in range(-1,2):
        for k in(4,6): A.box(c+i,c+i+1,3,4,k,k+1,BROWN if (i+k)%2 else DOWN)
    A.box(c-3,c+4,2,8,9,14,BROWN); A.box(c-3,c+4,1,2,9,14,DOWN)
    for s in(-1,1): x=c+2*s; A.box(x-1,x+2,1,2,10,13,WHITE); A.box(x,x+1,0,1,10,13,EYE); A.box(x,x+1,0,1,11,12,BLACK); A.box(c+s*3,c+s*3+1,2,4,14,16,BROWN2); A.box(c+s,c+s+1,3,5,0,3,YEL)
    A.box(c,c+1,0,1,9,12,YEL)
    for s in(-1,1):
        for i in range(3,14):
            x=c+s*i; z=5+i//5; y1=9+(i%3>0)+(1 if i<9 else 0)-(i>11)*2; A.box(x,x+1,4,y1,z,z+2,BROWN); A.box(x,x+1,6,y1,z+2,z+3,[BROWN,BROWN2,DOWN][i//2%3])
    A.box(c-1,c+2,8,12,3,4,BROWN2); A.box(c-1,c+2,8,10,2,5,BROWN); return A
def dolphin():
    A=Half(7,17,10); c=3
    for y,z,w,h in((0,3,0,1),(1,3,0,2),(2,3,1,3),(3,4,1,3),(4,4,1,4),(5,4,1,4),(6,4,1,4),(7,4,1,4),(8,4,1,4),(9,4,1,3),(10,4,1,3),(11,3,0,3),(12,3,0,2),(13,2,0,2),(14,2,0,1)): A.box(c-w,c+w+1,y,y+1,z-2,z+h-1,DOL); A.box(c-w,c+w+1,y,y+1,z-2,z-1,DOL2)
    A.box(c,c+1,6,9,7,8,DOL); A.box(c,c+1,7,9,8,9,DOL); A.box(c-3,c+4,14,16,1,2,DOL); A.box(c-3,c+4,5,7,3,4,DOL); A.box(c-1,c,2,3,3,4,BLACK); A.box(c+1,c+2,2,3,3,4,BLACK); return A
def parade(): # the ship on wheels with the new dress of the goddess, and people around it
    A=Half(15,60,30); c=7
    for x in(c-2,c+1): horse(A,x,12,0,HORSE2)
    A.box(c-3,c+4,16,17,6,7,GOLD); A.box(c,c+1,16,26,4,5,WOOD); A.box(c-2,c+3,16,17,4,5,WOOD)
    for y in range(24,42): w=min(2,(y-23),(42-y)); A.box(c-w,c+w+1,y,y+1,4,7,WOOD if y%2 else RED); A.box(c-w,c+w+1,y,y+1,7,8,GOLD)
    A.box(c,c+1,23,25,4,12,GOLD); A.box(c,c+1,41,43,5,13,GOLD)
    for y in(27,36):
        A.box(c-3,c+4,y+1,y+2,2,4,WOOD2)
        for x in(c-3,c+3): A.box(x,x+1,y,y+3,0,5,WOOD2); A.box(x,x+1,y+1,y+2,1,4,GOLD)
    A.box(c,c+1,32,33,8,26,WOOD2); A.box(c-5,c+6,31,32,24,25,GOLD)
    for x in range(c-5,c+6): A.box(x,x+1,31,32,12,24,YEL if (x-c)%4 else PURP)
    A.box(c-2,c+3,30,31,15,21,PURP); A.box(c-1,c+2,30,31,16,20,GOLD); A.box(c,c+1,32,33,24,25,GOLD)
    man(A,c,36,U(8),WHITE,GOLD); cs=[WHITE,YEL,BLUE,WHITE,GREEN,RED]; k=0
    for y in range(0,60,4):
        for x in((c-5,c+5) if 9<y<46 else (c-4,c-1,c+2,c+5)):
            man(A,x,y,0,cs[k%6]); k+=1
            if k%3==0: A.fix('round-plate-1x1',x,y,5,BRONZE); A.fix('round-brick-1x1',x,y,6,GOLD)
            elif k%3==1: A.box(x,x+1,y+1,y+2,0,7,WOOD); A.box(x,x+1,y+1,y+2,6,9,GREEN)
    return A
out={}
for n,f in(('trireme',trireme),('chariot',chariot),('owl',owl),('dolphin',dolphin),('parade',parade)): A=f(); F=A.finish(); A.V.transpose(2,1,0).tofile(n+'.raw'); out[n]=dict(dim=list(A.shape),fix=F)
json.dump(dict(pal=PAL,items=out),open('extras.json','w')); print({k:v['dim'] for k,v in out.items()})
