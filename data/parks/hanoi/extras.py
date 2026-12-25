# What moves in the story. All look to the front (south).
import json
from lib import *
out={}; BLUE=C('#1f77c9')
def train(): # the red and blue train with an engine
    A=arr(5,86,12)
    for k,(a,b) in enumerate(((0,20),(21,42),(43,64),(65,86))):
        A[0:5,a+1:b-1,0]=BLACK; c,c2=(LAC,STAR) if k==0 else (BLUE,RED); A[0:5,a:b,1:8]=c; A[0:5,a:b,2]=c2; A[1:4,a:b,8]=CONC2; A[0:5,a:b,7]=c2 if k==0 else WHITE
        if k: 
            for j in range(a+2,b-2,3): A[[0,4],j:j+2,4:6]=LIT if (j//3)%3 else GD[0]
        else: A[0:5,3:6,4:7]=GD[0]; A[0:5,0:2,5:9]=0; A[1:4,8:18:3,9]=DARK; A[0,0,3]=LIT2; A[4,0,3]=LIT2; A[1:4,0,3:5]=WHITE
        if k: A[2,a-1:a+1,1]=BLACK; A[2,a-1:a+1,2]=BLACK
    return A
def turtle(): # Kim Quy, the golden turtle, with the sword of the king
    A=arr(25,38,20); x,y=grid(25,38); S,S2=C('#5f7f3a'),C('#7d9b48'); SK=C('#9aa65a')
    for k in range(8): q=((x/10.5)**2+((y-3)/13)**2)<1-(k/8.6)**2; fill(A,q,2+k,3+k,np.where((((x+40).astype(int)//4+(y+40).astype(int)//4)%2)==0,S,S2)[q][:,None])
    fill(A,((x/10.5)**2+((y-3)/13)**2)<1.12,1,3,GOLD)
    for s in(-1,1): fill(A,((x-s*9.5)/3.4)**2+((y+6)/4.4)**2<1,0,2,SK); fill(A,((x-s*8)/2.6)**2+((y-14)/3.6)**2<1,0,2,SK)
    fill(A,(abs(x)<3)&(y<-8)&(y>-17),2,8,SK); fill(A,(abs(x)<3)&(y<-11)&(y>-16),8,9,SK); A[9,4,5:7]=WHITE; A[15,4,5:7]=WHITE; A[9,3,5:7]=BLACK; A[15,3,5:7]=BLACK; A[2:23,1:3,4:6]=C('#e9f6ff',.9); A[17:19,0:4,3:7]=GOLD; A[19:22,1:3,4:6]=STAR; fill(A,(abs(x)<1)&(y>15)&(y<18.5),1,3,SK); return A
def swan():
    A=arr(9,14,17); x,y=grid(9,14); fill(A,(x/4.4)**2+((y-1)/6)**2<1,0,3,WHITE); e=((x/4.4)**2+((y-1)/6)**2<1); fill(A,e&~shrink(e),3,4,WHITE); A[3:6,1:3,3:13]=WHITE; A[3:6,0:3,11:14]=WHITE; A[4,0,11]=CLO[6]; A[3,1,13]=BLACK; A[5,1,13]=BLACK; A[4,0,12]=CLO[6]
    A[4,12,2:7]=WHITE; A[3:6,11:13,3:6]=WHITE
    for i,c in((3,CLO[0]),(5,CLO[2])): A[i,7,3:5]=c; A[i,7,5]=SKIN; A[i,7,6]=HAIR[0]
    return A
def boat(): # a wooden river boat with a round roof
    A=arr(9,34,14)
    for y in range(34): w=int(min(4,1+y*.5,1+(33-y)*.7)); A[4-w:5+w,y,0:2]=TRUNK; A[4-w:5+w,y,2]=WOOD; 
    for y in range(9,26): A[1:8,y,3:7]=HAT; A[2:7,y,7]=HAT; A[2:7,y,3:7]=C('#b99a55'); A[3:6,y,8]=HAT
    A[4,5,3:5]=CLO[0]; A[4,5,5]=SKIN; A[3:6,4:7,6]=HAT; A[4,5,7]=HAT; A[3:6,28:31,3:5]=RICE[0]; A[3:6,28:31,5]=C('#f2c230'); return A
def dragon(): # a dragon of the water puppets, gold and fire
    A=arr(9,46,30); R_,Y_=C('#f0a81e',.25),C('#d8301f')
    for y in range(8,46):
        z=int(6+5*math.sin((y-8)/5.5)); r=3 if y<34 else 2 if y<41 else 1; A[4-r//2-1:5+r//2+1,y,max(0,z-3):z+3]=R_; A[3:6,y,max(0,z-3):max(1,z-1)]=C('#ffe08a'); (y%3!=0) and A[4,y,z+3:z+5].fill(Y_)
    A[2:7,2:10,9:16]=R_; A[2:7,0:4,9:11]=R_; A[2:7,0:3,12:14]=R_; A[3:6,0:3,11]=Y_; A[2,4,14:16]=WHITE; A[6,4,14:16]=WHITE; A[2,3,14:16]=BLACK; A[6,3,14:16]=BLACK; A[2,7:9,16:21]=Y_; A[6,7:9,16:21]=Y_; A[4,5:10,16:18]=Y_; A[3:6,8:10,4:9]=R_; return A
def buffalo(): # the farmer's boy on the water buffalo
    A=arr(8,17,17); c=C('#5b5560'); A[1:7,4:16,3:9]=c; A[1:3,5:7,0:3]=c; A[5:7,5:7,0:3]=c; A[1:3,13:15,0:3]=c; A[5:7,13:15,0:3]=c; A[2:6,0:5,5:10]=c; A[2:6,0:1,5:7]=C('#8a8088'); A[2,1,8]=WHITE; A[5,1,8]=WHITE; A[0:8,3,9:11]=DARK; A[0,3,11:13]=DARK; A[7,3,11:13]=DARK; A[3:5,3,9:11]=c
    A[3:5,9:11,9:12]=RED; A[3:5,9:11,12:14]=SKIN; A[2:6,8:12,14]=HAT; A[3:5,9:11,15]=HAT; return A
def bike(c,load=None): 
    A=arr(5,7,10); A[2,0:7,0]=BLACK; A[2,1:3,1:3]=c; A[2,1:7,1]=c; A[2,1,3]=c; A[1:4,1,3]=DARK; A[2,3,1:4]=c; A[2,3,2:5]=ch(CLO); A[2,3,5]=SKIN; A[2,3,6]=RED; A[2,1,2]=LIT2
    if load=='flowers':
        A[1:4,4:7,2]=WOOD; 
        for i in range(5):
            for j in range(4,7):
                if i in(1,2,3): A[i,j,3:5]=LEAF; A[i,j,5]=ch(FLOW+BLOS+[LOT])
    elif load=='family': A[2,4,2:5]=CLO[2]; A[2,4,5]=SKIN; A[2,4,6]=BLUE; A[2,5,2:4]=CLO[4]; A[2,5,4]=SKIN; A[2,5,5]=GOLD
    elif load=='boxes': A[1:4,4:7,2:4]=CLO[6]; A[1:4,4:7,4:6]=C('#d9b27a'); A[1:4,4:7,6:8]=CLO[1]
    return A
def cyclo():
    A=arr(5,10,11); A[0,1:4,0:2]=BLACK; A[4,1:4,0:2]=BLACK; A[0:5,1:5,2]=RED; A[0:5,4,3:7]=RED; A[0:5,2:6,8]=BLUE; A[0,4,7:8]=RED; A[4,4,7:8]=RED; A[2,2,3:5]=CLO[2]; A[2,2,5]=SKIN; A[2,2,6]=HAIR[2]; A[2,4:10,2]=RED; A[2,7:10,0:2]=BLACK; A[2,7,3:7]=CLO[3]; A[2,7,7]=SKIN; A[1:4,7:9,8]=HAT; A[2,7,9]=HAT; return A
def kite(): # a kite in the shape of a bird
    A=arr(31,3,22); c,c2=RED,STAR
    for x in range(-15,16): h=int(7-abs(x)*.35); m=12+int(abs(x)*.35); A[15+x,1,m-h//2:m+h//2+1]=c if abs(x)%5 else c2
    A[13:18,1,2:20]=c2; A[14:17,1,17:21]=c; A[12:19,1,0:4]=c; A[14,0:2,18]=BLACK; A[16,0:2,18]=BLACK; return A
def burst(c,c2,n):
    A=arr(61,61,120)
    for k in range(150):
        a=k*2.39996; h=1-2*(k+.5)/150; q=math.sqrt(1-h*h)
        for r in(8,14,19,23,26,28,29.5): A[int(30.5+r*q*math.cos(a)),int(30.5+r*q*math.sin(a)),int(60+r*h*2-(r/30)**2*4+3)-3]=c if r<24 else c2
    return A
names=dict(zug='Zug',schildkroete='Goldene Schildkröte',schwan='Schwanenboot',boot='Flussboot',drache='Wasserpuppe Drache',bueffel='Wasserbüffel',blumen='Moped mit Blumen',familie='Moped mit Familie',kisten='Moped mit Kisten',cyclo='Fahrradrikscha',kite='Flugdrachen',feuer1='Feuerwerk Gold',feuer2='Feuerwerk Rot',feuer3='Feuerwerk Jade')
F=dict(zug=train,schildkroete=turtle,schwan=swan,boot=boat,drache=dragon,bueffel=buffalo,blumen=lambda:bike(CLO[1],'flowers'),familie=lambda:bike(CLO[0],'family'),kisten=lambda:bike(CLO[3],'boxes'),cyclo=cyclo,kite=kite,feuer1=lambda:burst(C('#ffd21f',1),C('#fff1cf',1,'flicker'),1),feuer2=lambda:burst(C('#ff4a3a',1),C('#ffd21f',1,'flicker'),2),feuer3=lambda:burst(C('#4affb0',1),C('#c8fff0',1,'flicker'),3))
for n,f in F.items(): A=f(); A.transpose(2,1,0).tofile(n+'.raw'); out[n]=list(A.shape); np.save('shots/x-'+n,A)
json.dump(dict(pal=PAL,items=out,names=names,loose=['feuer1','feuer2','feuer3'],count=dict(zug=1,boot=2,schwan=2,kite=1)),open('extras.json','w'))
from look import oblique; from PIL import Image
S=Image.new('RGB',(1500,700),(24,28,40)); X0=0
for n in list(F)[:11]: A=np.load(f'shots/x-{n}.npy'); oblique(A,PAL,'shots/x.png',0,A.shape[0],0,A.shape[1],s=5); im=Image.open('shots/x.png'); S.paste(im,(X0,0)); X0+=im.width+8
S.save('shots/extras.png')
