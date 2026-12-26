# ==== the sights. Front to the south. Heights in half cells (see lib.py), but l is always a layer
from lib import *
def hall(w,d,h=11,tone=None,wall=None,cols=True,floors=1,base=2): # a temple hall with red columns
    A=arr(w+10,d+10,h*floors+w//2+24); x,y=grid(w+10,d+10); M=rect(x,y,w,d); tone=tone or ROOFT[0]; fill(A,grow8(M,2),0,base,STONE); fill(A,rect(x,y+d/2+2,w*.4,4),0,1,STONE2); z=base
    for f in range(floors):
        Q=M if f==0 else shrink(M,3*f); I=Q&(y>Q_min(y,Q)+3) if cols and f==0 else Q; fill(A,I,z,z+h,CORE); e=I&~shrink(I); i,j=np.indices(M.shape); fill(A,e,z,z+h,wall or WOOD); fill(A,e&(i%4<2)&(j%4<2),z+2,z+h-3,LAC); fill(A,e&(i%6==2)&(y<Q_min(y,I)+1),z+2,z+h-4,WARM)
        if cols and f==0: fr=Q&(y<Q_min(y,Q)+1); fill(A,fr&(i%4==1),z,z+h,LAC); fill(A,Q&~I,z+h-2,z+h,LAC2)
        z+=h; k=vroof(A,Q,z,tone,2,99 if f==floors-1 else 3,1,GOLD if f==floors-1 else None); z+=k if f==floors-1 else 2
    return A
def Q_min(y,Q): return y[Q].min()
def turtletower(): # on its islet in the lake
    A=arr(25,21,62); x,y=grid(25,21); fill(A,(x/11.5)**2+(y/9.5)**2<1,0,2,STONE2); fill(A,(x/10.5)**2+(y/8.5)**2<1,2,3,GRASS[0]); z=3
    for w,d,h,n in((15,11,14,3),(13,9,11,3),(9,7,9,1)):
        M=rect(x,y,w,d); fill(A,M,z,z+h,STONE); fill(A,M&~shrink(M),z+h-1,z+h,STONE2)
        for k in range(n):
            a=(k-(n-1)/2)*4; g=(abs(x-a)<1.6)&(abs(y)>d/2-1.2)&M; fill(A,g,z+1,z+h-5,BLACK); fill(A,(abs(x-a)<.6)&(abs(y)>d/2-1.2)&M,z+h-5,z+h-4,BLACK)
        g=(abs(y)<1.6)&(abs(x)>w/2-1.2)&M; fill(A,g,z+1,z+h-5,BLACK); fill(A,M&(rng.random(M.shape)<.18),z+h-3,z+h,MOSS); z+=h
        if n>1: fill(A,grow8(rect(x,y,w-2,d-2)),z,z+1,STONE2)
    vroof(A,rect(x,y,7,5),z,SLATE[0],1,99,1,STONE); A[12,10,Z(z+4,z+8)]=STONE2; A[12,10,Z(z+8)]=REDL
    for i,j in((3,10),(21,9)): A[i,j,Z(3,9)]=TRUNK; A[i-2:i+3,j-2:j+3,Z(9,11)]=TREE[1]; A[i-1:i+2,j-1:j+2,Z(11)]=TREE[2]
    return A
def huc(l): # the red bridge of the rising sun, along x
    A=arr(l,7,20)
    for i in range(l): # in layers: an arch of 5, the deck 3, the rail 3 above it, posts and lanterns
        z,z2=[int(5*math.sin(math.pi*(q+.5)/l)) for q in(i,i+1)]; A[i,1:6,z:z+3]=RED
        for j in(0,6): A[i,j,z:z+3]=RED; A[i,j,z+5]=RED; A[i,j,z+3:z+5]=RED if i%3==0 or z!=z2 else 0
        if i%9==4: A[i,[0,6],z+6:z+9]=LAC; A[i,[0,6],z+9]=LANT[1]
    return A
def cathedral():
    A=arr(48,92,96); x,y=grid(48,92); g,g2,g3=C(72),C(8),C(71); st=style(g,GD,4,2,3,16,.35,rnd=False,wall2=g2,lits=[WARM,LANT[1],LIT3]); N=rect(x,y-8,26,72); skin(A,N,0,34,st); hip(A,N,34,ROOFT[0],1,gable='y')
    for s in(-1,1): I=rect(x-s*17,y-8,8,66); skin(A,I,0,20,st); fill(A,I,20,21,ROOFT[1]); [fill(A,rect(x-s*16,y-a,8,2),0,24,g2) for a in range(-24,42,10)]
    F=rect(x,y+36,18,14); skin(A,F,0,46,st); 
    for l,k in rise(46,9): A[rect(x,y+36,18-2*k,12),l]=g
    for s in(-1,1):
        T=rect(x-s*15,y+35,13,14); skin(A,T,0,68,style(g,GD,4,2,4,17,.3,wall2=g2)); 
        for z in(17,34,51,67): fill(A,grow8(T),z,z+1.6,g3) # two layers, or the edge has no hold
        for a in(-1,1):
            for b in(-1,1): fill(A,rect(x-s*15-a*6,y+35-b*6.5,2,2),0,72,g2)
        fill(A,T&~shrink(T),68,70,g3); fill(A,rect(x-s*15,y+35,1.9,1.9),68,80,g3); fill(A,rect(x-s*15,y+35,5.9,1.9),75,77,g3)
    for i in range(48):
        for l in range(U(24),U(42)): # the round window
            v=(l+.5)*.4-16.5; r=math.hypot(i-23.5,v)
            if r<4.6: A[i,3,l]=g3 if r>3.8 else [LANT[0],LIT3,LANT[1],GREENL][int((math.atan2(v,i-23.5)+math.pi)/math.pi*4)%4]
    A[21:27,3,Z(0,12)]=WOOD; A[22:26,3,Z(12,14)]=WOOD; A[7:11,4,Z(0,9)]=WOOD; A[37:41,4,Z(0,9)]=WOOD; fill(A,rect(x,y+37,1.9,1.9),55,64,g3); fill(A,rect(x,y+37,5.9,1.9),60,62,g3); return A
def opera():
    A=arr(72,96,84); x,y=grid(72,96); st=style(OCH[2],GD,5,2,3,14,.5,wall2=WHITE,lits=[WARM,LIT]); M=rect(x,y-4,52,80); skin(A,M,0,34,st); fill(A,grow8(M),32,34,WHITE); hip(A,M,34,SLATE[1],0,cap=8)
    F=rect(x,y+34,62,18); skin(A,F,2,36,st); fill(A,F,0,2,STONE); fill(A,grow8(F),35,37,WHITE); fill(A,F&~shrink(F),37,39,WHITE); hip(A,shrink(F,1),37,SLATE[0],0,cap=5)
    P=rect(x,y+38,34,16); fill(A,P,0,14,OCH[2]); fill(A,P,14,16,WHITE); fill(A,P,16,34,OCH[2]); fill(A,grow8(P),34,38,WHITE); f=int(np.nonzero(P)[1].min())
    for i in range(19,53): # the loggia: columns in front of tall lit doors
        k=(i-19)%6
        if k in(2,3,4): A[i,f:f+2,Z(0,11)]=0; A[i,f+2,Z(0,11)]=WOOD; A[i,f:f+2,Z(17,31)]=0; A[i,f+2,Z(17,31)]=WARM if k!=3 else SHUT; A[i,f,Z(17,19)]=WHITE
        elif k in(0,1): A[i,f,Z(16,34)]=WHITE
    for s in(-1,1):
        D=np.hypot((x-s*25),(y+34)); fill(A,rect(x-s*25,y+34,15,15),37,42,OCH[1])
        for l,k in rise(42,12): A[D<7.5*math.cos(k/12*1.45),l]=SLATE[2]
        fill(A,D<1.2,54,60,GOLD)
    for l,k in rise(38,11): A[rect(x,y+37,32-2.6*k,12),l]=WHITE if k<1.5 else SLATE[1]
    fill(A,rect(x,y+42,14,3),38,46,WHITE); fill(A,rect(x,y+42,8,3),46,50,OCH[1]); D=np.hypot(x,y-2); fill(A,rect(x,y-6,34,40),40,52,OCH[2]); hip(A,rect(x,y-6,34,40),52,SLATE[0],1,cap=9); fill(A,D<1.2,60,66,GOLD)
    for k in range(4): fill(A,rect(x,y+46.5-.0*k,30-2*k,3+0*k)&(A[:,:,U(k)]==0),k,k+1,STONE)
    return A
def mausoleum(): # grey granite, three parts like a lotus flower
    A=arr(76,76,60); x,y=grid(76,76)
    for k,(w,h) in enumerate(((74,3),(68,3),(62,4))): z=(0,3,6)[k]; M=rect(x,y,w,w); fill(A,M,z,z+h,GRANITE if k%2 else GRANITE2); fill(A,M&~shrink(M),z+h-1,z+h,C(151))
    M=rect(x,y,46,46); I=rect(x,y,34,34); fill(A,I,10,38,LAC2); fill(A,I&~shrink(I),10,38,GRANITE2); i,j=np.indices(M.shape); e=M&~shrink(M,2); a=(((i-15)%10<3)&(abs(y)>20))|(((j-15)%10<3)&(abs(x)>20)); fill(A,e&a,10,38,GRANITE); fill(A,M&(abs(x)>19)&(abs(y)>19),10,38,GRANITE)
    for w,z,h,c in((52,38,3,GRANITE),(48,41,4,GRANITE2),(52,45,2,GRANITE),(42,47,3,GRANITE2),(34,50,2,GRANITE)): fill(A,rect(x,y,w,w),z,z+h,c)
    f=int(np.nonzero(rect(x,y,48,48))[1].min()); 
    for i in range(22,54):
        if i%3: A[i,f,Z(42,44)]=RED if i%7 else GRANITE2
    fill(A,(abs(x)<7)&(y<-16)&(y>-38)&(A[:,:,U(9)]==0),0,1,LAC); s=(abs(x)<7)&(y<-20)
    for l,k in rise(0,10): A[s&(y<-23-(9-k)*1.4),l]=0
    fill(A,(abs(x)<7)&(y<-23)&(y>-37),0,1,GRANITE); 
    for l,k in rise(0,9): A[(abs(x)<7)&(y<-23)&(y>=-36+k*1.4),l]=LAC if l else GRANITE
    fill(A,(abs(x)<4)&(y<-16.5)&(y>-18),10,26,BLACK); return A
def palace(): # the presidential palace, French and yellow
    A=arr(70,52,66); x,y=grid(70,52); st=style(OCH[0],[SHUT,GD[0]],4,2,3,12,.35,wall2=WHITE,lits=[WARM,LIT]); M=rect(x,y,58,28)|rect(x,y+3,22,34); skin(A,M,0,36,st); fill(A,grow8(M),34,37,WHITE); fill(A,M&~shrink(M),37,39,WHITE); hip(A,shrink(M),37,SLATE[1],0,cap=6)
    for s in(-1,1): T=rect(x-s*24,y,12,32); skin(A,T,0,38,st); fill(A,grow8(T),37,39,WHITE); hip(A,T,39,SLATE[0],0)
    P=rect(x,y+17,18,8); fill(A,P,12,14,WHITE); fill(A,P&(y<-19.5)&(np.indices(M.shape)[0]%4<2),0,12,WHITE); fill(A,rect(x,y+20,22,4)&(A[:,:,U(0)]==0),0,1,STONE)
    for l,k in rise(37,8): A[rect(x,y+18,18-2*k,3),l]=OCH[2]
    A[35,8,Z(45,62)]=STEEL2; A[35:42,8,Z(53,61)]=RED; return A
def onepillar():
    A=arr(29,33,44); x,y=grid(29,33); y=y-2; P=rect(x,y,25,25); fill(A,P,0,3,STONE); W_=rect(x,y,21,21); A[W_,Z(0,3)]=0; fill(A,W_,0,1,LAKE[0]); fill(A,np.hypot(x,y)<2.3,0,12,STONE)
    for k,w in enumerate((5,8,11,13)): fill(A,rect(x,y,w,w),12+k,13+k,WOOD if k<3 else LAC2)
    M=rect(x,y,9,9); fill(A,M,16,24,WOOD); fill(A,M&~shrink(M)&(np.indices(M.shape)[0]%3==1),17,22,WARM); e=rect(x,y,13,13); fill(A,e,16,17,LAC2); fill(A,M,16,17,LAC2); fill(A,e&~shrink(e),17,18,LAC)
    for a in(-1,1):
        for b in(-1,1): fill(A,rect(x-a*6,y-b*6,1.9,1.9),16,24,LAC)
    vroof(A,rect(x,y,13,13),24,ROOFT[0],2,99,1,GOLD);
    for l,k in rise(0,17): A[(abs(x)<2)&(y>=-18.5+k*.72)&(y<-6),l]=BRK if l%2 else STONE
    A[(abs(x)<2)&(y>=-7.5)&(y<-6),Z(16,22)]=0
    for i,j in((5,8),(8,25),(23,12),(21,26),(6,18)): A[i:i+2,j:j+2,Z(1)]=LEAF; A[i,j,Z(2)]=LOT
    return A
def flagtower():
    A=arr(66,66,130); x,y=grid(66,66); z=0
    for w,h in((62,11),(42,13),(26,13)):
        M=rect(x,y,w,w); fill(A,M,z,z+h,BRK); fill(A,M&~shrink(M)&(rng.random(M.shape)<.2),z,z+h,BRK2); fill(A,M,z+h-1,z+h,STONE); e=M&~shrink(M); fill(A,e,z+h,z+h+2,BRK2); fill(A,e&(np.indices(M.shape).sum(0)%3==0),z+h+2,z+h+3,STONE); fill(A,(abs(x)<2.2)&(y<-w/2+1.2)&(y>-w/2),z,z+7,BLACK); z+=h
    for l,k in rise(0,11): q=(abs(x)<3)&(y>-31+k*.9)&(y<-21); A[q&(A[:,:,l]==0),l]=STONE
    O=(abs(x)<7)&(abs(y)<7)&(abs(x)+abs(y)<10); fill(A,O,z,z+32,BRK); e=O&~shrink(O)
    for a in range(z+3,z+30,6): fill(A,e&((abs(x)<1)|(abs(y)<1)),a,a+3,BLACK); fill(A,e&~((abs(x)<1)|(abs(y)<1)),a+4,a+5,BRK2)
    z+=32; fill(A,grow8(O),z,z+2,STONE); o=shrink(O); fill(A,o,z+2,z+9,BRK); fill(A,o&~shrink(o)&((abs(x)<1)|(abs(y)<1)),z+3,z+8,WARM); fill(A,O,z+9,z+11,STONE); z+=11; A[33,33,Z(z,z+18)]=STEEL2; flag(A,14,33,z+18,20,32); A[:,:,U(37):]=np.roll(A[:,:,U(37):],-1,0); return A # one cell to the west: the ledge of the tower must not cross the border of a field
def doanmon(): # the south gate of the citadel
    A=arr(84,34,66); x,y=grid(84,34); M=rect(x,y,76,24)|rect(x,y,40,28); fill(A,M,0,20,STONE); e=M&~shrink(M); fill(A,e&(rng.random(M.shape)<.25),0,20,STONE2); fill(A,M,19,20,BRK); fill(A,e,20,22,BRK2); fill(A,e&(np.indices(M.shape).sum(0)%4<2),22,23,BRK2)
    for a,w,h in((0,3.2,14),(-11,2.4,12),(11,2.4,12),(-27,2.4,11),(27,2.4,11)):
        for l,z in rise(0,h): v=w*math.sqrt(max(0,1-max(0,(z-h*.55)/(h*.45))**2)); A[(abs(x-a)<v)&M,l]=0
    for a,w,d,f in((0,30,14,2),(-29,10,12,1),(29,10,12,1)): 
        B=hall(w,d,9,ROOFT[1],OCH[0],True,f,0); i,j=42+a-B.shape[0]//2,17-B.shape[1]//2; v=A[i:i+B.shape[0],j:j+B.shape[1],U(20):U(20)+B.shape[2]]; B=B[:,:,:v.shape[2]]; v[B>0]=B[B>0]
    return A
def khuevan(): # the pavilion of the constellation
    A=arr(21,21,52); x,y=grid(21,21); fill(A,rect(x,y,19,19),0,2,BRK); fill(A,rect(x,y,17,17),2,3,STONE)
    for a in(-1,1):
        for b in(-1,1): fill(A,rect(x-a*5,y-b*5,3,3),3,17,WHITE2)
    M=rect(x,y,14,14); fill(A,M,17,19,LAC); e=M&~shrink(M); fill(A,e,19,21,LAC2); I=rect(x,y,10,10); fill(A,I,19,31,LAC); f=I&~shrink(I)
    for i in range(21):
        for l in range(U(19),U(31)): # the round windows: suns in all four walls
            for j in(6,14):
                u,v=i-10,(l+.5)*.4-12.5; r=math.hypot(u,v)
                if A[i,j,l] and abs(u)<5: A[i,j,l]=STAR if r<1.8 else WARM if r<2.6 else GOLD if (abs(abs(u)-abs(v))<.6 and r<4) else A[i,j,l]
                if A[j,i,l] and abs(u)<5: A[j,i,l]=STAR if r<1.8 else WARM if r<2.6 else A[j,i,l]
    for a in(-1,1):
        for b in(-1,1): fill(A,rect(x-a*6,y-b*6,1.9,1.9),19,31,LAC2)
    vroof(A,rect(x,y,13,13),31,ROOFT[0],1,3,1); fill(A,rect(x,y,8,8),33,37,LAC); vroof(A,rect(x,y,8,8),37,ROOFT[0],2,99,1,GOLD); return A
def vangate(): # the great gate of the temple of literature
    A=arr(46,20,56); x,y=grid(46,20); M=rect(x,y,22,12); fill(A,M,0,18,STONE); fill(A,M&~shrink(M),16,18,BRK); 
    for l,z in rise(0,12): v=3*math.sqrt(max(0,1-max(0,(z-6)/6)**2)); A[(abs(x)<v)&M,l]=0
    fill(A,M&~shrink(M),18,20,STONE2); I=rect(x,y,14,7); fill(A,I,18,28,OCH[2]); fill(A,I&~shrink(I)&(abs(x)<2),19,26,LAC); vroof(A,I,28,ROOFT[0],2,99,1,STONE)
    for s in(-1,1): 
        q=rect(x-s*16,y,8,5); fill(A,q,0,14,STONE); fill(A,rect(x-s*16,y,3.9,9),0,9,0); vroof(A,q,14,ROOFT[1],1,99,1); fill(A,rect(x-s*21,y,3,3),0,22,WHITE2); fill(A,rect(x-s*21,y,1.9,1.9),22,25,LAC)
    return A
def stele(): # a stone turtle carries the slab
    A=arr(5,7,13); A[1:4,1:6,Z(0,2)]=STONE2; A[0,2:5:2,Z(0)]=STONE2; A[4,2:5:2,Z(0)]=STONE2; A[2,0,Z(1,3)]=STONE2; A[2,1,Z(1,3)]=STONE2; A[1:4,3,Z(2,11)]=STONE; A[2,3,Z(11)]=STONE; return A
def stupa(): # Tran Quoc: eleven storeys with white Buddhas
    A=arr(25,25,110); x,y=grid(25,25); hexa=lambda r:(abs(y)<r*.87)&(abs(x)*.87+abs(y)*.5<r*.87); fill(A,hexa(12),0,2,STONE); fill(A,hexa(10.5),2,4,BRK2); z=4; p,p2=C(128),C(216)
    for k in range(11):
        r=8.2-k*.42; M=hexa(r); fill(A,M,z,z+6,p); fill(A,hexa(r+1.3),z+5.4,z+7,p2); e=M&~shrink(M); fill(A,e&((abs(x)<1)|(abs(y)<1)),z+1,z+4,WHITE); fill(A,e&((abs(x)<1)|(abs(y)<1)),z+4,z+5,LANT[1]); z+=7
    for l,k in rise(z,5): A[hexa(3.6-k*.6),l]=p2
    fill(A,np.hypot(x,y)<1.1,z+5,z+14,WHITE); A[12,12,Z(z+14,z+17)]=GOLD; return A
def market(): # Dong Xuan; the roof is a part of its own from z=22 on
    A=arr(82,84,52); x,y=grid(82,84); M=rect(x,y,78,78); e=M&~shrink(M); fill(A,M,0,1,PLAZA); fill(A,e,0,22,OCH[2]); i,j=np.indices(M.shape); fill(A,e&(i%6<3)&(j%6<3),8,16,SHUT)
    for a in range(-24,25,16):
        for b in range(-24,25,16): fill(A,rect(x-a,y-b,1.9,1.9),1,22,STEEL)
    for a in range(5,76,8): # the stalls
        for b in range(8,76,7):
            if (a-1)%16<0 or A[a:a+5,b:b+4,U(1)].any(): continue
            c=ch(SUN+LANT[:1]+SIGN[:4]); A[a:a+5,b:b+3,Z(1,3)]=WOOD; A[a:a+5,b:b+3,U(3)]=np.array([[ch(FLOW+CLO+RICE+PAST[:3]) for _ in range(3)] for _ in range(5)],np.uint8); A[a,b+2,Z(4,9)]=WOOD; A[a+4,b+2,Z(4,9)]=WOOD; A[a:a+5,b+1:b+3,Z(9)]=c
            man(A,a+int(rng.integers(5)),b+4,1,ch(CLO),ch([HAT,HAT]+HAIR))
    for k in range(5): # five gables
        c=9+k*16; q=slice(c-7,c+8); A[q,2:5,Z(0,24)]=OCH[1]; A[c-3:c+4,2:5,Z(0,12)]=0; A[c-2:c+3,2:5,Z(12,14)]=0; A[c-7,2,Z(0,26)]=WHITE; A[c+7,2,Z(0,26)]=WHITE
        for n in range(8): A[c-7+n:c+8-n,2:5,Z(24+n*2,26+n*2)]=OCH[1]; A[c-7+n,2:5,Z(24+n*2,26+n*2)]=WHITE; A[c+7-n,2:5,Z(24+n*2,26+n*2)]=WHITE
        A[c-3:c+4,2,Z(16,22)]=GD[0]; A[c-1:c+2,2,Z(26,31)]=LAC
    for k in range(5): # roof: five long gables behind the front
        c=9+k*16
        for l,n in rise(22,9): n=int(n+.5); A[max(2,c-8+n):min(80,c+8-n),6:81,l]=ROOFT[0] if n!=5 else GS[0]
    return A
def quangate(): # O Quan Chuong, the last gate of the old town wall
    A=arr(34,18,48); x,y=grid(34,18); M=rect(x,y,30,12); fill(A,M,0,20,BRK); e=M&~shrink(M); fill(A,e&(rng.random(M.shape)<.3),0,20,BRK2); fill(A,e,20,22,STONE)
    for a,w,h in((0,3.6,14),(-11,1.8,9),(11,1.8,9)):
        for l,z in rise(0,h): v=w*math.sqrt(max(0,1-max(0,(z-h*.5)/(h*.5))**2)); A[(abs(x-a)<v)&M,l]=0
    A[14:20,2:4,Z(15,18)]=WHITE2; A[14:20,2,Z(16)]=BLACK; I=rect(x,y,12,8); fill(A,I,20,30,OCH[2]); fill(A,I&~shrink(I)&(np.indices(M.shape)[0]%3==0),22,28,LAC); vroof(A,I,30,ROOFT[0],2,99,1,STONE); return A
def puppets(): # stage in the water, the audience in front
    A=arr(50,58,48); x,y=grid(50,58); P=rect(x,y-8,46,38); fill(A,P,0,3,STONE); A[rect(x,y-8,42,34),Z(0,3)]=0; fill(A,rect(x,y-8,42,34),0,1,LAKE[0]); M=rect(x,y-19,34,12); fill(A,M,0,3,STONE); 
    i,j=np.indices(M.shape); fill(A,M&~shrink(M)&(i%8==0),3,17,LAC); fill(A,M&(y>14),3,17,LAC2); f=M&(y<14); fill(A,f&(i%8!=0),4,14,C(424)); fill(A,f&(i%2==0)&(i%8!=0),4,14,C(84)); fill(A,M,15,17,LAC); vroof(A,M,17,ROOFT[0],2,3,1); I=shrink(M,3); fill(A,I,19,25,LAC); fill(A,I&~shrink(I)&(i%3==0),20,24,WARM); vroof(A,I,25,ROOFT[0],2,99,1,GOLD)
    for s in(-1,1): Q=rect(x-s*20,y-19,6,8); fill(A,Q,0,3,STONE); fill(A,Q,3,13,LAC2); fill(A,Q&(y<16),4,10,WARM); vroof(A,Q,13,ROOFT[1],1,99,1); fill(A,rect(x-s*20,y+8,1.9,1.9),0,12,LAC); fill(A,rect(x-s*20,y+8,2.9,2.9),12,15,LANT[0])
    for r in range(4):
        fill(A,(abs(x)<20)&(y>-15-r*3.2)&(y<-13-r*3.2+1),0,1+r,WOOD); jj=int(29-15-r*3.2)
        for i in range(10,40,2):
            if rng.random()<.8: man(A,i,jj,U(1+r),ch(CLO),ch(HAIR+[HAT]))
    return A
def landmark(): # Landmark 72 with its two smaller sisters
    A=arr(88,64,244); x,y=grid(88,64); B=rect(x,y,82,58); skin(A,B,0,18,style(WHITE2,GL,4,1,1,6,.45)); crown(A,B,18,1,WHITE); st=style(GS[2],GL+[GB[1]],3,1,1,5,.22)
    for k,(z0,z1,c) in enumerate(((18,150,0),(150,190,3),(190,214,6))): M=(rect(x,y,36,28)|rect(x,y,28,36)); M=shrink(M,c) if c else M; skin(A,M,z0,z1,st); crown(A,M,z1,2,STEEL)
    M=rect(x,y,20,20); [fill(A,rect(x,y,18-k*3,18-k*3),214+k*3,217+k*3,GS[k%3]) for k in range(5)]; mast(A,43,31,228,238,STEEL,w=2)
    for s in(-1,1): M=rect(x-s*30,y-6,18,28); skin(A,M,18,132,style(WHITE2,GL,3,1,2,5,.3)); crown(A,M,132,4,STEEL); gear(A,M,132)
    return A
def lotte(): # curved like a folded ao dai
    A=arr(48,48,200); x,y=grid(48,48); B=rect(x,y,44,44); skin(A,B,0,20,style(WHITE2,GS,4,1,1,6,.5)); crown(A,B,20,1,WHITE); st=style(STEEL,GB,3,1,1,5,.22)
    for z in range(20,176,6): t=(z-20)/156; k=2.5*math.sin(t*math.pi); M=((abs(x)<13+k)&(abs(y)<9+k))|((abs(x)<8)&(abs(y)<13+k)); skin(A,M,z,z+6,st)
    M=rect(x,y,24,18); crown(A,M,176,8,GS[0]); fill(A,rect(x,y,10,8),176,184,CONC); mast(A,23,23,184,190,STEEL,w=2); A[14:34,int(24-9),U(165):U(172):2]=LIT2; return A
def tower(w,d,h,st,top=GRAVEL): A=arr(w+2,d+2,h+16); x,y=grid(w+2,d+2); M=rect(x,y,w,d); skin(A,M,0,h,st); crown(A,M,h,2,WHITE2); gear(A,M,h); return A
