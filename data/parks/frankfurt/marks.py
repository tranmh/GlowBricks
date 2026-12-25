# ==== the old and the special buildings
from towers import *
def tri(u,h): return h-2*abs(u)
def gablefront(A,x0,w,y0,d,h,c,steps=True,tone=SLATE[0],lights=True): # a house with a stepped gable to the south
    M=np.zeros(A.shape[:2],bool); M[x0:x0+w,y0:y0+d]=True; skin(A,M,0,h,style(c,GD,3,1,2,6,.35)); n=(w+1)//2
    for k in range(n*2):
        a=k//2; q=slice(x0+a,x0+w-a)
        if x0+a>=x0+w-a: break
        A[q,y0:y0+d,h+k]=tone; A[q,y0,h+k]=c; A[q,y0+d-1,h+k]=c
        if steps: s=(k//4)*2; A[x0+s:x0+w-s,y0,h+k]=c
    if lights:
        for k in range(2,n*2-5,5): A[x0+w//2-1:x0+w//2+1,y0,h+k:h+k+3]=LIT
    return h+n*2
def roemer():
    A=arr(68,34,80); tops=[]
    for i,(x,w,h,c) in enumerate(((2,11,24,STUC[1]),(13,13,28,REDS),(26,15,30,STUC[2]),(41,13,28,STUC[1]),(54,11,24,REDS))): tops.append(gablefront(A,x,w,3,28,h,c if i!=2 else C('#e8b48c')))
    for i,(x,w) in enumerate(((13,13),(26,15),(41,13))): c=x+w//2; A[c-2:c+2,3,0:7]=WARM; A[c-2,3,7]=0; A[x+2:x+w-2,2,9:10]=REDS2; A[x+2:x+w-2,1,9:12]=0
    A[27:40,1:3,10]=REDS2; A[27:40,1,11]=SAND; [A.__setitem__((x,1,slice(12,18)),c) for x,c in((28,C('#d23b36')),(31,WHITE),(35,EUB),(38,C('#d23b36')))]; A[27:40:4,2,0:10]=REDS2
    for x in(28,31,35,38): A[x,3,14:20]=GOLD
    A[32:35,3,33:37]=WHITE; A[33,3,34:36]=BLACK; A[33,4,60:66]=COPPER; return A
def ostzeile(): # half-timbered houses
    A=arr(74,20,60); x=2
    for i,w in enumerate((10,11,9,12,10,12)): 
        c=ch([STUC[0],STUC[5],STUC[1],STUC[3]]); h=int(rng.integers(20,25)); gablefront(A,x,w,3,14,h,c,False,SLATE[i%3]); F=A[x:x+w,3]; F[:,0:6]=SAND2; F[2:w-2,1:5]=LIT if i%2 else WOOD
        F[:,6::6][:, :3]=TIMB; F[0,6:h]=TIMB; F[w-1,6:h]=TIMB; F[w//2,6:h+8]=TIMB
        for a in range(2,w-2,3):
            for z in range(8,h-3,6): F[a:a+2,z:z+3]=LIT if rng.random()<.35 else GD[0]
        x+=w
    return A
def dom(): # St Bartholomew: tower in the west, red sandstone
    A=arr(100,60,150); x,y=grid(100,60); st=style(REDS,GD,4,2,3,16,.5,wall2=REDS2); N=rect(x-14,y,66,20)|rect(x-14,y,20,52)|((np.hypot(x-46,y)<10)&(x>46)); skin(A,N,0,44,st)
    for z in(43,): fill(A,N&~shrink(N),z,z+2,SAND2)
    hip(A,rect(x-14,y,66,20),44,SLATE[0],0,gable='x',steep=2); hip(A,rect(x-14,y,20,52),44,SLATE[0],0,gable='y',steep=2); hip(A,(np.hypot(x-46,y)<10)&(x>46),44,SLATE[0],steep=2)
    for a in range(-14,46,8):
        for s in(-1,1): q=rect(x-a,y-s*11.5,2,3)&(A[:,:,3]==0); fill(A,q,0,34,REDS2); fill(A,q,34,38,SAND2)
    T=rect(x+30,y,26,26); skin(A,T,0,66,style(REDS,GD,4,2,3,13,.4,wall2=REDS2))
    for a in(-1,1):
        for b in(-1,1): q=rect(x+30-a*12,y-b*12,5,5); fill(A,q,0,72,REDS2); [fill(A,rect(x+30-a*12,y-b*12,5-2*k,5-2*k),72+k*4,76+k*4,SAND2) for k in range(3)]
    e=T&~shrink(T); fill(A,e,66,69,SAND2); O=(abs(x+30)<10)&(abs(y)<10)&(abs(x+30)+abs(y)<14); skin(A,O,66,96,style(REDS,GD,4,2,2,28,.75,wall2=SAND2)); fill(A,grow8(O)&~O,94,97,SAND2)
    R=np.hypot(x+30,y)
    for k in range(18): fill(A,R<10*math.cos(k/19*math.pi/2)**.8,96+k,97+k,REDS2 if k%4 else SAND2)
    fill(A,(R<3.2)&(R>1.6),113,122,SAND2); fill(A,R<1.7,113,122,WARM); fill(A,R<3,122,124,REDS2); fill(A,R<1.6,124,132,SAND2); fill(A,R<.9,132,138,GOLD); fill(A,rect(x+30,y+13,6,2),0,14,WOOD); return A
def paulskirche():
    A=arr(50,46,80); x,y=grid(50,46); R=np.hypot(x/1.25,y-3); M=R<15; skin(A,M,0,32,style(REDS,GD,4,2,3,14,.45,rnd=True,wall2=REDS2)); fill(A,(R<16),31,33,SAND2)
    for k in range(9): fill(A,R<15-k*1.6,33+k,34+k,SLATE[1])
    T=rect(x,y+14,12,12); skin(A,T,0,56,style(REDS,GD,4,2,3,14,.4,wall2=REDS2)); q=(np.hypot(x,y+14)<5); fill(A,T,56,57,SAND2); fill(A,q,57,68,REDS); fill(A,q&~shrink(q)&(abs(x)>1),59,65,WARM); [fill(A,np.hypot(x,y+14)<5-k,68+k,69+k,COPPER) for k in range(5)]; mast(A,25,8,73,77,GOLD,lamp=False); return A
def church(c,tone,h=70,l=44,dome=False): # nave to the north, tower in front
    A=arr(30,l+16,h+50); x,y=grid(30,l+16); N=rect(x,y-5,20,l); skin(A,N,0,28,style(c,GD,4,2,3,22,.6)); hip(A,N,28,tone,1,gable='y',steep=2); T=rect(x,y+l/2-1,12,12); skin(A,T,0,h,style(c,GD,4,2,3,14,.35)); fill(A,grow8(T),h,h+1,SAND2)
    for k in range(34 if not dome else 14): fill(A,rect(x,y+l/2-1,12-k*.36,12-k*.36) if not dome else np.hypot(x,y+l/2-1)<6*math.cos(k/14*1.4),h+1+k,h+2+k,tone if not dome else COPPER)
    fill(A,rect(x,y+l/2-1,2,2),h+(14 if dome else 33),h+(20 if dome else 38),GOLD); A[13:17,3:8,0:9][A[13:17,3:8,0:9]==c]=WOOD; return A
def alteoper():
    A=arr(66,80,84); x,y=grid(66,80); st=style(SAND,GD,5,2,3,15,.65,wall2=SAND2,lits=[WARM,LIT]); M=rect(x,y,54,64); skin(A,M,0,32,st); fill(A,grow8(M),31,33,SAND3); hip(A,M,33,COPPER,cap=5)
    F=rect(x,y+30,34,14); skin(A,F,0,44,st); fill(A,grow8(F)&(y>-39),43,45,SAND3); 
    for k in range(12): fill(A,rect(x,y+30,34-3*k,13),45+k,46+k,SAND if k%3 else SAND3)
    fill(A,rect(x,y+34,3,3),57,64,COPPER); fill(A,rect(x-2,y+34,5,1.9),60,63,COPPER) # Pegasus
    H=rect(x,y-6,34,42); skin(A,H,33,56,style(SAND2,GD,4,2,2,12,.4)); hip(A,H,56,COPPER,1,gable='y')
    for a in range(-15,17,5): i=int(33+a); A[i:i+3,1:6,0:12]=0; A[i+3:i+5,1,0:14]=SAND; 
    A[17:50,1:4,14:16]=SAND3; A[17:50,1,16:18]=SAND; [A.__setitem__((slice(i,i+1),1,slice(18,20)),FLOOD) for i in range(18,50,4)]; return A
def hbf(): # front to the south: head building 60 deep, halls 124 deep behind it
    A=arr(92,192,72); x,y=grid(92,192); st=style(SAND2,GD,4,2,3,12,.4,wall2=SAND3); D=y+96; M=rect(x,y,88,999)&(D>4)&(D<62); skin(A,M,0,34,st); hip(A,M,34,SLATE[0],cap=5)
    for s in(-1,1): T=rect(x-s*36,0,14,9)&(D>2)&(D<18); skin(A,T,0,46,st); hip(A,T,46,SLATE[0],1,steep=2)
    P=(abs(x)<19)&(D>1)&(D<62); skin(A,P,0,40,st); cy=lambda z:np.sqrt(max(0,18.5**2-(z/1.9)**2))
    for k in range(36): fill(A,(abs(x)<cy(k))&(D>1)&(D<62),34+k,35+k,SLATE[1]); q=(abs(x)<cy(k)-2)&(D>1)&(D<2.9); fill(A,(abs(x)<cy(k))&(D>1)&(D<3),34+k,35+k,SAND2); fill(A,q,34+k,35+k,LIT if k<24 else SAND3)
    fill(A,(abs(x)<15)&(D>1)&(D<2),10,34,GD[0]); [fill(A,(abs(x-a)<1)&(D>1)&(D<2),0,58 if abs(a)<12 else 40,SAND2) for a in(-15,-9,-3,3,9,15)]; q=(np.hypot(x,0)<4)&(D<2.1)&(D>1); A[42:50,1,44:52]=WHITE; A[45:47,1,48:51]=BLACK; A[46:49,1,47:49]=BLACK; fill(A,(abs(x)<10)&(D>1)&(D<2),0,8,LIT2)
    fill(A,rect(x,0,4,9)&(D>4)&(D<8),68,69,COPPER); A[45:47,4:7,66:71]=COPPER2; A[44:48,4:8,69:72]=COPPER2 # Atlas and the globe
    B=D>62; A[:,62:,0][x[:,62:]**2<44**2]=GRAVEL
    for c,r,h in((-34,9.5,24),(-13,11.5,33),(11,11.5,33),(33,9.5,24)): # the halls
        for z in range(0,h): 
            o=r*math.sqrt(max(0,1-max(0,(z-6)/(h-6))**2)); q=B&(abs(x-c)<o); i_=r*math.sqrt(max(0,1-max(0,(z-6+3)/(h-6))**2))-1.2; w=q&(abs(x-c)>=i_); rib=(D.astype(int)%8==0); fill(A,w,z,z+1,GS[1]); fill(A,w&rib,z,z+1,STEEL2)
            if z<9: fill(A,w,z,z+1,SAND2)
            if h-3<z: fill(A,q&(abs(x-c)<2),z,z+1,GS[0])
        for t in(-5.5,5.5): A[int(46+c+t-1),62:,1]=RAIL; A[int(46+c+t+1),62:,1]=RAIL; A[int(46+c+t),62::3,1]=TRUNK
        a,b=int(46+c-2),int(46+c+2); A[a:b,66:,1:3]=PLAZA3; A[a,66:,2]=MARK; A[b-1,66:,2]=MARK
        for k in range(26): j=int(rng.integers(68,190)); A[int(rng.integers(a+1,b-1)),j,3:7]=[ch(CLO),ch(CLO),SKIN,HAIR[0]]
        for j in range(70,190,14): A[a+1:a+3,j,3:9]=STEEL2; A[a+1:a+3,j,9:10]=LIT2
    return A
def train(l,c,c2,nose=True): # parked trains run along y
    A=arr(5,l,11); A[0:5,:,0]=BLACK; A[0:5,:,1:7]=c; A[0:5,:,3:5]=GD[1]; A[0:5,:,2]=c2; A[1:4,:,7]=CONC2
    for j in range(20,l,20): A[:,j,1:8]=DARK
    if nose: A[:,0,4:8]=0; A[:,0:3,6:8]=0; A[0,0,2]=LIT2; A[4,0,2]=LIT2
    return A
def festhalle():
    A=arr(76,76,70); x,y=grid(76,76); M=rect(x,y,60,60)&(abs(x)+abs(y)<50); st=style(SAND,GD,4,2,3,12,.45,wall2=SAND2); skin(A,M,0,24,st); fill(A,grow8(M),23,25,SAND3)
    for s in(-1,1):
        for t in(-1,1): q=np.hypot(x-s*25,y-t*25)<6; skin(A,q,0,34,style(SAND,GD,3,1,3,12,.4,rnd=True)); [fill(A,np.hypot(x-s*25,y-t*25)<6*math.cos(k/9*1.5),34+k,35+k,COPPER) for k in range(9)]
    R=np.hypot(x,y); a=np.round(np.arctan2(y,x)/(math.pi/12))*math.pi/12; rib=abs(np.arctan2(y,x)-a)*R<.8
    for k in range(32): r=27*math.sqrt(1-(k/32)**2); fill(A,R<r,25+k,26+k,GN[1]); fill(A,(R<r)&(rib|(k%8==0)),25+k,26+k,COPPER)
    fill(A,R<4,57,63,GN[1]); fill(A,R<4.6,63,64,COPPER); fill(A,R<2,64,67,COPPER2); return A
def hammering(): # the Hammering Man
    A=arr(16,7,31); A[5:7,3,0:14]=BLACK; A[9:11,3,0:14]=BLACK; A[5:11,3,13:23]=BLACK; A[6:10,3,23:28]=BLACK; A[2:5,3,20:22]=BLACK; A[2,3,18:26]=BLACK; A[0:4,3,25:28]=BLACK; A[11:14,3,20:22]=BLACK; A[13,3,14:21]=BLACK; return A
def euro(): # the blue sign with twelve yellow stars, which sit on a dark ring that carries them
    A=arr(35,6,44); E=C('#1f5fe0',.7); N=C('#1b2f66'); A[11:24,1:5,0:6]=CONC
    for i in range(35):
        for z in range(37):
            a,b=i-17,(z-18)/2; r=math.hypot(a,b*1.85)
            if 13.2<r<16.8: A[i,3:5,z+5]=N
            if 7.4<r<11.4 and not(a>5.5 and abs(b)<4): A[i,2,z+5]=E
            if r<14: A[i,3,z+5]=N if r>=11.4 or (z%6==0) else A[i,3,z+5]
    A[3:20,2,21:23]=E; A[3:19,2,25:27]=E; A[15:20,2,5:9]=E
    for k in range(12):
        t=k*math.pi/6; i,z=int(round(17+15*math.cos(t))),int(round(23+15*2/1.85*math.sin(t))); A[i-1:i+2,2:4,z:z+2]=YEL; A[i,2:4,z-1:z+3]=YEL
    return A
def boerse():
    A=arr(74,50,62); x,y=grid(74,50); st=style(SAND,GD,5,2,3,15,.5,wall2=SAND2); M=rect(x,y-4,64,34); skin(A,M,0,32,st); fill(A,grow8(M),31,33,SAND3); fill(A,M,33,34,GRAVEL); P=rect(x,y+12,34,10); skin(A,P,0,36,st); fill(A,P,35,37,SAND3)
    for s in(-1,1): T=rect(x-s*28,y-4,10,36); skin(A,T,0,40,st); hip(A,T,40,COPPER,1,cap=5)
    D=np.hypot(x,y-4); fill(A,D<13,33,40,SAND2); [fill(A,D<13*math.cos(k/14*1.45),40+k,41+k,COPPER) for k in range(14)]; fill(A,D<1.6,54,59,GOLD)
    for i in range(22,52,5): A[i:i+2,6,0:34]=SAND3
    A[21:53,5:8,33:36]=SAND3; A[21:53,4:7,0:2]=SAND2; return A
def bull(bear=False):
    c=C('#6b4a2e') if not bear else C('#5a4030'); A=arr(6,12,12)
    for a in(1,4):
        for b in(3,9): A[a,b,0:4]=c
    A[1:5,2:11,3:8]=c; A[1:5,2:5,8]=c
    if bear: A[1:5,0:3,6:10]=c; A[1,2,10]=c; A[4,2,10]=c; A[2:4,0,6]=BLACK
    else: A[1:5,0:3,4:8]=c; A[0,1,7:10]=SAND; A[5,1,7:10]=SAND; A[0:6,1,7]=SAND; A[2:4,11,4:9]=c
    return A
def myzeil():
    A=arr(74,56,56); x,y=grid(74,56); M=rect(x,y,66,48); st=style(WHITE2,GS+[GN[1]],4,1,1,6,.45,wall2=WHITE); skin(A,M,0,38,st); fill(A,M,38,39,GS[1]); R=np.hypot(x,(y+24)); tt=lambda z:max(2,11-abs(z-20)*.55)
    for z in range(4,37): q=(np.hypot(x,0)<tt(z)); dpt=tt(z); H_=M&(abs(x)<dpt)&(y<-24+dpt*1.4); A[H_,z]=0; r=grow8(H_)&M&~H_; A[r,z]=GN[1] if (z%4) else WHITE
    for k in range(6): q=M&(np.hypot(x-10,y-4)<26-k*3); fill(A,q,39+k,40+k,GS[k%3] if k%2 else WHITE)
    return A
def markthalle(): A=arr(60,32,40); x,y=grid(60,32); M=rect(x,y,54,26); skin(A,M,0,24,style(STUC[5],GS,3,1,1,8,.6)); hip(A,M,24,GS[0],1,gable='x'); return A
def eschenheimer():
    A=arr(26,26,80); x,y=grid(26,26); R=np.hypot(x,y); q=R<7.5; skin(A,q,0,42,style(SAND3,GD,5,4,5,10,.5,rnd=True,wall2=SAND2)); fill(A,R<9,42,45,SAND2); e=(R<9)&(R>=7.8); i,j=np.indices(R.shape); fill(A,e,45,46,SAND2); fill(A,e&((i+j)%4<2),46,48,SAND2)
    for k in range(20): fill(A,R<7-k*.35,45+k,46+k,SLATE[1])
    for a in range(4): t=a*math.pi/2+math.pi/4; r=np.hypot(x-8*math.cos(t),y-8*math.sin(t)); fill(A,r<2.4,36,50,SAND2); fill(A,r<2.4,34,36,SAND3); [fill(A,r<2.6-k*.4,50+k,51+k,SLATE[0]) for k in range(6)]
    fill(A,(abs(x)<2),0,9,0); fill(A,R<1,64,70,GOLD); B=rect(x,y,24,8)&(R>=7.5); fill(A,B,0,14,SAND3); hip(A,B,14,SLATE[0],cap=3); return A
def hauptwache():
    A=arr(34,24,34); x,y=grid(34,24); M=rect(x,y,28,17); skin(A,M,0,12,style(STUC[5],GD,3,1,2,9,.6,wall2=REDS)); hip(A,M,12,SLATE[0],1); fill(A,rect(x,y+8,12,3),12,17,STUC[5]); [fill(A,rect(x,y+8,12-2*k,3),17+k,18+k,REDS) for k in range(5)]; A[16:18,3,13:15]=WHITE; return A
def goethe(): A=arr(24,22,50); x,y=grid(24,22); M=rect(x,y,18,16); skin(A,M,0,25,style(STUC[1],GD,3,1,2,6,.4,wall2=SAND2)); hip(A,M,25,SLATE[1],1,steep=2,cap=8); return A
def staedel():
    A=arr(80,40,60); x,y=grid(80,40); st=style(SAND,GD,4,2,3,13,.4,wall2=SAND2); M=rect(x,y,70,24); skin(A,M,0,26,st); hip(A,M,26,SLATE[1],1,cap=4); T=rect(x,y+2,22,30); skin(A,T,0,32,st); hip(A,T,32,SLATE[1],1); fill(A,rect(x,y+2,22,31)&(y<-15),30,33,SAND3); D=np.hypot(x,y); [fill(A,D<8*math.cos(k/9*1.45),40+k,41+k,COPPER) for k in range(9)]; return A
def whitecubes():
    A=arr(56,40,34); x,y=grid(56,40)
    for a,b in((-17,-9),(-17,9),(17,-9),(17,9)): M=rect(x-a,y-b,15,14); skin(A,M,0,20,style(WHITE,GS,4,1,2,7,.3)); crown(A,M,20,1,WHITE)
    M=rect(x,y,36,6)|rect(x,y,6,30); q=M&(A[:,:,3]==0); skin(A,q,0,14,style(WHITE,GS,3,1,1,7,.4)); fill(A,q,14,15,GROOF); return A
def poelzig(): # the curved IG Farben house
    A=arr(128,44,50); x,y=grid(128,44); f=y-(x/64)**2*-14-6; M=(abs(f)<6)&(abs(x)<60); 
    for i in range(6): a=-52+i*20.8; M|=(abs(x-a)<6)&(abs(y+(a/64)**2*14-6)<14)
    skin(A,M,0,42,style(SAND,GD,3,1,2,6,.3,wall2=SAND2)); crown(A,M,42,2,SAND2); return A
def palmenhaus():
    A=arr(60,40,46); x,y=grid(60,40)
    for z in range(32): w=17*math.sqrt(max(0,1-(max(0,z-8)/24)**2)); q=(abs(y)<w)&(abs(x)<26); e=q&~shrink(q); fill(A,e,z,z+1,GS[1] if z%6 else WHITE); f=e&((x.astype(int)%6==0)|(abs(x)>25)&(y.astype(int)%6==0)); fill(A,f,z,z+1,WHITE); 
    top=(abs(x)<26)&(abs(y)<5); fill(A,top,31,33,WHITE); 
    for i in range(8,54,9):
        for j in(13,26): A[i,j,0:14]=TRUNK; A[i-3:i+4,j,14:16]=TREE[1]; A[i,j-3:j+4,14:16]=TREE[1]; A[i-2:i+3,j-2:j+3,16]=TREE[0]
    q=(abs(x)<25)&(abs(y)<16); A[q&(A[:,:,0]==0),0]=GRASS[0]; F=rect(x,y+17,24,6); skin(A,F,0,16,style(STUC[5],GS,3,1,2,7,.5)); hip(A,F,16,COPPER,1); return A
def justitia(): A=arr(9,9,24); x,y=grid(9,9); R=np.hypot(x,y); fill(A,R<4.4,0,3,REDS); fill(A,R<3.4,2,3,POOL); fill(A,R<1.6,2,9,REDS2); A[4,4,9:16]=COPPER2; A[2:7,4,13]=COPPER2; A[2,4,10:13]=GOLD; A[6,4,13:18]=GOLD; A[4,4,16]=GOLD; return A
def fountain(r=6): n=2*r+3; A=arr(n,n,14); x,y=grid(n,n); R=np.hypot(x,y); fill(A,R<r+1,0,3,PLAZA2); fill(A,R<r,1,3,POOL); fill(A,R<1.2,2,9,PLAZA3); fill(A,(R<2.6),6,7,PLAZA3); fill(A,R<.9,9,12,POOL); return A
