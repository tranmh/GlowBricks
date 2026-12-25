# ==== the old and the special buildings
from towers import *
def gablefront(A,x0,w,y0,d,h,c,steps=True,tone=SLATE[0],lights=True): # a house with a stepped gable to the south: a cell inwards for 2.5 layers up
    M=np.zeros(A.shape[:2],bool); M[x0:x0+w,y0:y0+d]=True; skin(A,M,0,h,style(c,GD,3,1,2,7,.35)); n=int((w+1)//2*2.5)
    for k in range(n):
        a=k*2//5; q=slice(x0+a,x0+w-a)
        if x0+a>=x0+w-a: break
        A[q,y0:y0+d,h+k]=tone; A[q,y0,h+k]=c; A[q,y0+d-1,h+k]=c
        if steps: s=(k//5)*2; A[x0+s:x0+w-s,y0,h+k]=c
    if lights:
        for k in range(3,n-6,6): A[x0+w//2-1:x0+w//2+1,y0,h+k:h+k+4]=LIT
    return h+n
def roemer():
    A=arr(68,34,100); tops=[]
    for i,(x,w,h,c) in enumerate(((2,11,30,STUC[1]),(13,13,35,REDS),(26,15,38,STUC[2]),(41,13,35,STUC[1]),(54,11,30,REDS))): tops.append(gablefront(A,x,w,3,28,h,c))
    for i,(x,w) in enumerate(((13,13),(26,15),(41,13))): c=x+w//2; A[c-2:c+2,3,0:9]=WARM; A[c-2,3,9]=0; A[x+2:x+w-2,2,11:12]=REDS2
    A[27:40,1:3,12]=REDS2; A[27:40,1,13]=SAND; [A.__setitem__((x,1,slice(14,22)),c) for x,c in((28,CLO[0]),(31,WHITE),(35,EUB),(38,CLO[0]))]; A[27:40:4,2,0:12]=REDS2 # balcony with flags
    for x in(28,31,35,38): A[x,3,17:25]=GOLD
    A[32:35,3,41:46]=WHITE; A[33,3,42:45]=BLACK; A[33,4,tops[2]-2:tops[2]+6]=COPPER; return A
def ostzeile(): # half-timbered houses
    A=arr(74,20,75); x=2
    for i,w in enumerate((10,11,9,12,10,12)): 
        c=ch([STUC[0],STUC[5],STUC[1],STUC[3]]); h=int(rng.integers(20,25)*1.25+.5); gablefront(A,x,w,3,14,h,c,False,SLATE[i%3]); F=A[x:x+w,3]; F[:,0:7]=SAND2; F[2:w-2,1:6]=LIT if i%2 else WOOD
        F[:,7::7][:, :3]=TIMB; F[0,7:h]=TIMB; F[w-1,7:h]=TIMB; F[w//2,7:h+10]=TIMB
        for a in range(2,w-2,3):
            for z in range(9,h-4,7): F[a:a+2,z:z+4]=LIT if rng.random()<.35 else GD[0]
        x+=w
    return A
def dom(): # St Bartholomew: tower in the west, red sandstone
    A=arr(100,60,188); x,y=grid(100,60); st=style(REDS,GD,4,2,4,20,.5,wall2=REDS2); N=rect(x-14,y,66,20)|rect(x-14,y,20,52)|((np.hypot(x-46,y)<10)&(x>46)); skin(A,N,0,55,st)
    fill(A,N&~shrink(N),54,56,SAND2)
    hip(A,rect(x-14,y,66,20),55,SLATE[0],0,gable='x',steep=2); hip(A,rect(x-14,y,20,52),55,SLATE[0],0,gable='y',steep=2); hip(A,(np.hypot(x-46,y)<10)&(x>46),55,SLATE[0],steep=2)
    for a in range(-14,46,8):
        for s in(-1,1): q=rect(x-a,y-s*11.5,2,3)&(A[:,:,3]==0); fill(A,q,0,42,REDS2); fill(A,q,42,48,SAND2)
    T=rect(x+30,y,26,26); skin(A,T,0,82,style(REDS,GD,4,2,4,16,.4,wall2=REDS2))
    for a in(-1,1):
        for b in(-1,1): q=rect(x+30-a*12,y-b*12,5,5); fill(A,q,0,90,REDS2); [fill(A,rect(x+30-a*12,y-b*12,5-2*k,5-2*k),90+k*5,95+k*5,SAND2) for k in range(3)]
    e=T&~shrink(T); fill(A,e,82,86,SAND2); O=(abs(x+30)<10)&(abs(y)<10)&(abs(x+30)+abs(y)<14); skin(A,O,82,120,style(REDS,GD,4,2,3,35,.75,wall2=SAND2)); fill(A,grow8(O)&~O,117,121,SAND2)
    R=np.hypot(x+30,y)
    for k in range(22): fill(A,R<10*math.cos(k/23.5*math.pi/2)**.8,120+k,121+k,REDS2 if k%5 else SAND2)
    fill(A,(R<3.2)&(R>1.6),141,153,SAND2); fill(A,R<1.7,141,153,WARM); fill(A,R<3,153,155,REDS2); fill(A,R<1.6,155,165,SAND2); fill(A,R<.9,165,173,GOLD); fill(A,rect(x+30,y+13,6,2),0,18,WOOD); return A
def paulskirche():
    A=arr(50,46,100); x,y=grid(50,46); R=np.hypot(x/1.25,y-3); M=R<15; skin(A,M,0,40,style(REDS,GD,4,2,4,18,.45,rnd=True,wall2=REDS2)); fill(A,(R<16),39,41,SAND2)
    for k in range(11): fill(A,R<15-k*1.28,41+k,42+k,SLATE[1])
    T=rect(x,y+14,12,12); skin(A,T,0,70,style(REDS,GD,4,2,4,18,.4,wall2=REDS2)); q=(np.hypot(x,y+14)<5); fill(A,T,70,71,SAND2); fill(A,q,71,85,REDS); fill(A,q&~shrink(q)&(abs(x)>1),74,81,WARM); [fill(A,np.hypot(x,y+14)<5-k*.8,85+k,86+k,COPPER) for k in range(6)]; mast(A,25,8,91,96,GOLD,lamp=False); return A
def church(c,tone,h=88,l=44): # nave to the north, tower in front
    A=arr(30,l+16,h+62); x,y=grid(30,l+16); N=rect(x,y-5,20,l); skin(A,N,0,35,style(c,GD,4,2,4,28,.6)); hip(A,N,35,tone,1,gable='y',steep=2); T=rect(x,y+l/2-1,12,12); skin(A,T,0,h,style(c,GD,4,2,4,17,.35)); fill(A,grow8(T),h,h+1,SAND2)
    for k in range(42): fill(A,rect(x,y+l/2-1,12-k*.29,12-k*.29),h+1+k,h+2+k,tone)
    fill(A,rect(x,y+l/2-1,2,2),h+38,h+45,GOLD); A[13:17,3:8,0:11][A[13:17,3:8,0:11]==c]=WOOD; return A
def alteoper():
    A=arr(66,80,105); x,y=grid(66,80); st=style(SAND,GD,5,2,4,19,.65,wall2=SAND2,lits=[WARM,LIT]); M=rect(x,y,54,64); skin(A,M,0,40,st); fill(A,grow8(M),39,41,SAND3); hip(A,M,41,COPPER,cap=6)
    F=rect(x,y+30,34,14); skin(A,F,0,55,st); fill(A,grow8(F)&(y>-39),54,56,SAND3); 
    for k in range(15): fill(A,rect(x,y+30,34-2.4*k,13),56+k,57+k,SAND if k%4 else SAND3)
    fill(A,rect(x,y+34,3,3),67,80,COPPER); fill(A,rect(x-2,y+34,5,1.9),75,79,COPPER) # Pegasus
    H=rect(x,y-6,34,42); skin(A,H,41,70,style(SAND,GD,4,2,3,15,.4)); hip(A,H,70,COPPER,1,gable='y')
    for a in range(-15,17,5): i=int(33+a); A[i:i+3,1:6,0:15]=0; A[i+3:i+5,1,0:17]=SAND; 
    A[17:50,1:4,17:20]=SAND3; A[17:50,1,20:22]=SAND; [A.__setitem__((slice(i,i+1),1,slice(22,24)),FLOOD) for i in range(18,50,4)]; return A
HALL=12 # layers over the ground from which the roof of the station is a build of its own
def hbf(): # front to the south: head building 60 deep, halls 124 deep behind it
    A=arr(92,192,90); x,y=grid(92,192); st=style(SAND,GD,4,2,4,15,.4,wall2=SAND3); D=y+96; M=rect(x,y,88,999)&(D>4)&(D<62); skin(A,M,0,42,st); hip(A,M,42,SLATE[0],cap=6)
    for s in(-1,1): T=rect(x-s*36,0,14,9)&(D>2)&(D<18); skin(A,T,0,57,st); hip(A,T,57,SLATE[0],1,steep=2)
    P=(abs(x)<19)&(D>1)&(D<62); skin(A,P,0,50,st); cy=lambda z:np.sqrt(max(0,18.5**2-(z/2.375)**2))
    for k in range(44): fill(A,(abs(x)<cy(k))&(D>1)&(D<62),42+k,43+k,SLATE[1]); q=(abs(x)<cy(k)-2)&(D>1)&(D<2.9); fill(A,(abs(x)<cy(k))&(D>1)&(D<3),42+k,43+k,SAND2); fill(A,q,42+k,43+k,LIT if k<30 else SAND3)
    fill(A,(abs(x)<15)&(D>1)&(D<2),12,42,GD[0]); [fill(A,(abs(x-a)<1)&(D>1)&(D<2),0,72 if abs(a)<12 else 50,SAND2) for a in(-15,-9,-3,3,9,15)]; A[42:50,1,55:65]=WHITE; A[45:47,1,60:64]=BLACK; A[46:49,1,59:61]=BLACK; fill(A,(abs(x)<10)&(D>1)&(D<2),0,10,LIT2)
    fill(A,rect(x,0,4,9)&(D>4)&(D<8),85,86,COPPER); A[45:47,4:7,83:89]=COPPER2; A[44:48,4:8,86:90]=COPPER2 # Atlas and the globe
    B=D>62; A[:,62:,0][x[:,62:]**2<44**2]=GRAVEL
    for c,r,h in((-34,9.5,30),(-13,11.5,41),(11,11.5,41),(33,9.5,30)): # the halls
        rise=lambda z:r*math.sqrt(max(0,1-max(0,(z-7.5)/(h-7.5))**2))
        for z in range(0,h): 
            q=B&(abs(x-c)<rise(z)); w=q&(abs(x-c)>=rise(z+3.75)-1.2); rib=(D.astype(int)%8==0); fill(A,w,z,z+1,GS[1]); fill(A,w&rib,z,z+1,STEEL2)
            if z<11: fill(A,w,z,z+1,SAND2)
            if h-4<z: fill(A,q&(abs(x-c)<2),z,z+1,GS[0])
        for t in(-5.5,5.5): A[int(46+c+t-1),62:,1]=RAIL; A[int(46+c+t+1),62:,1]=RAIL; A[int(46+c+t),62::3,1]=TRUNK
        a,b=int(46+c-2),int(46+c+2); A[a:b,66:,1:3]=PLAZA3; A[a,66:,2]=MARK; A[b-1,66:,2]=MARK
        for k in range(26): j=int(rng.integers(68,190)); A[int(rng.integers(a+1,b-1)),j,3:8]=[ch(CLO)]*3+[SKIN,HAIR[0]]
        for j in range(70,190,14): A[a+1:a+3,j,3:11]=STEEL2; A[a+1:a+3,j,11:12]=LIT2
    return A
def train(l,c,c2,nose=True): # parked trains run along y
    A=arr(5,l,14); A[0:5,:,0]=BLACK; A[0:5,:,1:9]=c; A[0:5,:,4:6]=GD[1]; A[0:5,:,3]=c2; A[1:4,:,9]=CONC2
    for j in range(20,l,20): A[:,j,1:10]=DARK
    if nose: A[:,0,5:10]=0; A[:,0:3,8:10]=0; A[0,0,2]=LIT2; A[4,0,2]=LIT2
    return A
def festhalle():
    A=arr(76,76,88); x,y=grid(76,76); M=rect(x,y,60,60)&(abs(x)+abs(y)<50); st=style(SAND,GD,4,2,4,15,.45,wall2=SAND2); skin(A,M,0,30,st); fill(A,grow8(M),29,31,SAND3)
    for s in(-1,1):
        for t in(-1,1): q=np.hypot(x-s*25,y-t*25)<6; skin(A,q,0,42,style(SAND,GD,3,1,4,15,.4,rnd=True)); [fill(A,np.hypot(x-s*25,y-t*25)<6*math.cos(k/11.25*1.5),42+k,43+k,COPPER) for k in range(11)]
    R=np.hypot(x,y); a=np.round(np.arctan2(y,x)/(math.pi/12))*math.pi/12; rib=abs(np.arctan2(y,x)-a)*R<.8
    for k in range(40): r=27*math.sqrt(1-(k/40)**2); fill(A,R<r,31+k,32+k,GN[k%2]); fill(A,(R<r)&(rib|(k%10==0)),31+k,32+k,COPPER) # two tones by course make the green glass
    fill(A,R<4,71,79,GN[1]); fill(A,R<4.6,79,80,COPPER); fill(A,R<2,80,84,COPPER2); return A
def hammering(): # the Hammering Man
    A=arr(16,7,39); A[5:7,3,0:17]=BLACK; A[9:11,3,0:17]=BLACK; A[5:11,3,16:29]=BLACK; A[6:10,3,29:35]=BLACK; A[2:5,3,25:28]=BLACK; A[2,3,22:33]=BLACK; A[0:4,3,31:35]=BLACK; A[11:14,3,25:28]=BLACK; A[13,3,17:26]=BLACK; return A
def euro(): # the blue sign with twelve yellow stars, which sit on a dark ring that carries them
    A=arr(35,6,56); E=C(1,.7,None,'#1f5fe0'); N=C(272); A[11:24,1:5,0:8]=CONC
    for i in range(35):
        for z in range(45):
            a,b=i-17,(z-22)/2.5; r=math.hypot(a,b*1.85)
            if 13.2<r<16.8: A[i,3:5,z+7]=N
            if 7.4<r<11.4 and not(a>5.5 and abs(b)<4): A[i,2,z+7]=E
            if r<14: A[i,3,z+7]=N if r>=11.4 or (z%7==0) else A[i,3,z+7]
    A[3:20,2,26:29]=E; A[3:19,2,31:34]=E; A[15:20,2,7:12]=E
    for k in range(12):
        t=k*math.pi/6; i,z=int(round(17+15*math.cos(t))),int(round(28+15*2.5/1.85*math.sin(t))); A[i-1:i+2,2:4,z:z+3]=YEL; A[i,2:4,z-1:z+4]=YEL
    return A
def boerse():
    A=arr(74,50,78); x,y=grid(74,50); st=style(SAND,GD,5,2,4,19,.5,wall2=SAND2); M=rect(x,y-4,64,34); skin(A,M,0,40,st); fill(A,grow8(M),39,41,SAND3); fill(A,M,41,42,GRAVEL); P=rect(x,y+12,34,10); skin(A,P,0,45,st); fill(A,P,44,46,SAND3)
    for s in(-1,1): T=rect(x-s*28,y-4,10,36); skin(A,T,0,50,st); hip(A,T,50,COPPER,1,cap=6)
    D=np.hypot(x,y-4); fill(A,D<13,41,50,SAND2); [fill(A,D<13*math.cos(k/17.5*1.45),50+k,51+k,COPPER) for k in range(18)]; fill(A,D<1.6,67,74,GOLD)
    for i in range(22,52,5): A[i:i+2,6,0:42]=SAND3
    A[21:53,5:8,41:45]=SAND3; A[21:53,4:7,0:2]=SAND2; return A
def bull(bear=False):
    c=C(70) if not bear else C(423); A=arr(6,12,15)
    for a in(1,4):
        for b in(3,9): A[a,b,0:5]=c
    A[1:5,2:11,4:10]=c; A[1:5,2:5,10]=c
    if bear: A[1:5,0:3,8:13]=c; A[1,2,13]=c; A[4,2,13]=c; A[2:4,0,8]=BLACK
    else: A[1:5,0:3,5:10]=c; A[0,1,9:13]=SAND; A[5,1,9:13]=SAND; A[0:6,1,9]=SAND; A[2:4,11,5:11]=c
    return A
def myzeil():
    A=arr(74,56,70); x,y=grid(74,56); M=rect(x,y,66,48); st=style(WHITE2,GS+[GN[1]],4,1,1,8,.45,wall2=WHITE); skin(A,M,0,47,st); fill(A,M,47,48,GS[1]); tt=lambda z:max(2,11-abs(z-25)*.44)
    for z in range(5,46): q=(np.hypot(x,0)<tt(z)); dpt=tt(z); H_=M&(abs(x)<dpt)&(y<-24+dpt*1.4); A[H_,z]=0; r=grow8(H_)&M&~H_; A[r,z]=GN[1] if (z%5) else WHITE
    for k in range(7): q=M&(np.hypot(x-10,y-4)<26-k*2.5); fill(A,q,48+k,49+k,GS[k%3] if k%2 else WHITE)
    return A
def markthalle(): A=arr(60,32,50); x,y=grid(60,32); M=rect(x,y,54,26); skin(A,M,0,30,style(STUC[5],GS,3,1,1,10,.6)); hip(A,M,30,GS[0],1,gable='x'); return A
def eschenheimer():
    A=arr(26,26,100); x,y=grid(26,26); R=np.hypot(x,y); q=R<7.5; skin(A,q,0,52,style(SAND3,GD,5,4,6,12,.5,rnd=True,wall2=SAND2)); fill(A,R<9,52,56,SAND2); e=(R<9)&(R>=7.8); i,j=np.indices(R.shape); fill(A,e,56,57,SAND2); fill(A,e&((i+j)%4<2),57,60,SAND2)
    for k in range(25): fill(A,R<7-k*.28,56+k,57+k,SLATE[1])
    for a in range(4): t=a*math.pi/2+math.pi/4; r=np.hypot(x-8*math.cos(t),y-8*math.sin(t)); fill(A,r<2.4,45,62,SAND2); fill(A,r<2.4,42,45,SAND3); [fill(A,r<2.6-k*.3,62+k,63+k,SLATE[0]) for k in range(8)]
    fill(A,(abs(x)<2),0,11,0); fill(A,R<1,79,87,GOLD); B=rect(x,y,24,8)&(R>=7.5); fill(A,B,0,18,SAND3); hip(A,B,18,SLATE[0],cap=4); return A
def hauptwache():
    A=arr(34,24,43); x,y=grid(34,24); M=rect(x,y,28,17); skin(A,M,0,15,style(STUC[5],GD,3,1,2,11,.6,wall2=REDS)); hip(A,M,15,SLATE[0],1); fill(A,rect(x,y+8,12,3),15,21,STUC[5]); [fill(A,rect(x,y+8,12-1.6*k,3),21+k,22+k,REDS) for k in range(6)]; A[16:18,3,16:19]=WHITE; return A
def goethe(): A=arr(24,22,63); x,y=grid(24,22); M=rect(x,y,18,16); skin(A,M,0,31,style(STUC[1],GD,3,1,2,7,.4,wall2=SAND2),g=3); hip(A,M,31,SLATE[1],1,steep=2,cap=10); return A
def staedel():
    A=arr(80,40,75); x,y=grid(80,40); st=style(SAND,GD,4,2,4,16,.4,wall2=SAND2); M=rect(x,y,70,24); skin(A,M,0,32,st); hip(A,M,32,SLATE[1],1,cap=5); T=rect(x,y+2,22,30); skin(A,T,0,40,st); hip(A,T,40,SLATE[1],1); fill(A,rect(x,y+2,22,31)&(y<-15),37,41,SAND3); D=np.hypot(x,y); [fill(A,D<8*math.cos(k/11.25*1.45),50+k,51+k,COPPER) for k in range(11)]; return A
def whitecubes():
    A=arr(56,40,43); x,y=grid(56,40)
    for a,b in((-17,-9),(-17,9),(17,-9),(17,9)): M=rect(x-a,y-b,15,14); skin(A,M,0,25,style(WHITE,GS,4,1,2,8,.3),g=1); crown(A,M,25,1,WHITE)
    M=rect(x,y,36,6)|rect(x,y,6,30); q=M&(A[:,:,3]==0); skin(A,q,0,17,style(WHITE,GS,3,1,1,8,.4),g=1); fill(A,q,17,18,GROOF); return A
def poelzig(): # the curved IG Farben house
    A=arr(128,44,63); x,y=grid(128,44); f=y-(x/64)**2*-14-6; M=(abs(f)<6)&(abs(x)<60); 
    for i in range(6): a=-52+i*20.8; M|=(abs(x-a)<6)&(abs(y+(a/64)**2*14-6)<14)
    skin(A,M,0,52,style(SAND,GD,3,1,2,7,.3,wall2=SAND2),g=3); crown(A,M,52,3,SAND2); return A
def palmenhaus():
    A=arr(60,40,58); x,y=grid(60,40)
    arch=lambda z:17*math.sqrt(max(0,1-(max(0,z-10)/30)**2))
    for z in range(40): # every course reaches under the next one: the roof is closed and holds
        q=(abs(y)<arch(z))&(abs(x)<26); e=q&(~shrink(q)|(abs(y)>arch(z+1)-2.1))
        fill(A,e,z,z+1,GS[1] if z%7 else WHITE); f=e&((x.astype(int)%6==0)|(abs(x)>25)&(y.astype(int)%6==0)); fill(A,f,z,z+1,WHITE); 
    top=(abs(x)<26)&(abs(y)<5); fill(A,top,39,41,WHITE); 
    for i in range(8,54,9):
        for j in(13,26): A[i,j,0:17]=TRUNK; A[i-3:i+4,j,17:20]=TREE[1]; A[i,j-3:j+4,17:20]=TREE[1]; A[i-1:i+2,j-1:j+2,17:20]=TREE[1]; A[i-2:i+3,j-2:j+3,20]=TREE[0]
    q=(abs(x)<25)&(abs(y)<16); A[q&(A[:,:,0]==0),0]=GRASS[0]; F=rect(x,y+17,24,6); skin(A,F,0,20,style(STUC[5],GS,3,1,2,9,.5),g=1); hip(A,F,20,COPPER,1); return A
def justitia(): # two cells wide: a cut between two fields goes through the middle, and each half has to hold
    A=arr(9,9,30); x,y=grid(9,9); R=np.hypot(x,y); fill(A,R<4.4,0,4,REDS); fill(A,R<3.4,3,4,POOL); fill(A,R<1.6,3,11,REDS2); A[3:5,4,11:20]=COPPER2; A[2:7,4,16]=COPPER2; A[4:7,4,17]=COPPER2; A[2,4,12:16]=GOLD; A[6,4,18:22]=GOLD; A[4,4,20]=GOLD; return A
def fountain(r=6): n=2*r+3; A=arr(n,n,18); x,y=grid(n,n); R=np.hypot(x,y); fill(A,R<r+1,0,4,PLAZA2); fill(A,R<r,1,4,POOL); fill(A,R<1.2,3,11,PLAZA3); fill(A,(R<2.6),8,9,PLAZA3); fill(A,R<.9,11,15,POOL); return A
