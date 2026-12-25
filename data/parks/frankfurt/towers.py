# ==== the high-rises of Frankfurt. A layer is 0.6 m: metres * 5/3 = layers. A storey is 6 layers (3.6 m)
from lib import *
m_=lambda h:int(round(h*5/3))
def rect(x,y,w,d): return (abs(x)<w/2)&(abs(y)<d/2)
def plain(w,d,h,st,ch_=0,top=5,cap=None,podium=None,kinks=(),gearn=5): # a prism, with cut corners
    k=max(w,d)+(podium or 0)*2+6; A=arr(k,k,m_(h)+25); x,y=grid(k,k); H=m_(h); M=rect(x,y,w,d)&(abs(x)+abs(y)<(w+d)/2-ch_)
    if podium: P=rect(x,y,w+2*podium,d+2*podium); skin(A,P,0,25,style(st['wall'],st['glass'],4,1,1,6,.45),g=1); crown(A,P,25,1,st['wall'])
    skin(A,M,0,H-top,st); crown(A,M,H-top,top,cap or st['wall']); gear(A,M,H-top,gearn); fill(A,M&~shrink(M)&(abs(x)<3)&(y<0),0,5,LIT2); return A
def commerzbank():
    k=66; H=m_(259); A=arr(k,k,497); x,y=grid(k,k); ang=[math.pi/2+i*2*math.pi/3 for i in range(3)]; d=[-(x*math.cos(a)+y*math.sin(a)) for a in ang]; R=np.hypot(x,y)
    M=(d[0]<15)&(d[1]<15)&(d[2]<15)&(R<27); st=style(WHITE2,GS,3,1,2,6,.24,wall2=WHITE); top=m_(221); skin(A,M,0,top,st)
    cor=[np.hypot(x-24*math.cos(a),y-24*math.sin(a))<8 for a in ang]
    for i,c in enumerate(cor): c=c&(R<29); h=[H,m_(238),m_(229)][i]; skin(A,c,0,h,style(WHITE,GL,4,2,1,6,.15,wall2=WHITE)); crown(A,c,h,4,YEL,WHITE); 
    # nine gardens, four storeys high (24 layers), wind around the tower; one begins six storeys above the other
    for n in range(9):
        i=n%3; z=30+n*36; q=M&(d[i]>=11)&~cor[0]&~cor[1]&~cor[2]; A[q,z:z+24]=0; g=q&~shrink(M); A[q,z]=GRASS[0]; A[M&(d[i]>=10)&(d[i]<11)&~cor[0]&~cor[1]&~cor[2],z:z+24]=GREENL
        I,J=np.nonzero(q&~g&(d[i]>=12)&(d[i]<13.2)); 
        for a,b in list(zip(I,J))[::4]: A[a,b,z+1:z+6]=TRUNK; A[a-1:a+2,b-1:b+2,z+6:z+11]=ch(TREE); A[a,b,z+11:z+14]=TREE[1]
        i_,j_=np.nonzero(g); 
        for a,b in zip(i_,j_):
            if (a+b)%4==0: A[a,b,z:z+24]=WHITE
        A[g,z+23]=WHITE2; A[q,z+24]=WHITE
    crown(A,M&~cor[0]&~cor[1]&~cor[2],top,4,YEL,WHITE); gear(A,M,top,6)
    # the mast ends at 297 m and not at 300: with the ground below it is just 512 layers high, two builds one above the other
    I,J=np.nonzero(cor[0]&(R<29)); a,b=int(I.mean()),int(J.mean()); fill(A,np.hypot(x-(a+.5-k/2),y-(b+.5-k/2))<4,H,H+10,STEEL); mast(A,a,b,H+10,495,WHITE,CLO[0],w=2)
    P=(d[0]<20)&(d[1]<20)&(d[2]<20)&~M&~cor[0]&~cor[1]&~cor[2]&(R<31); skin(A,P,0,20,style(WHITE2,GL,3,1,1,6,.5),g=2); fill(A,P,20,21,GRAVEL); return A
def messeturm():
    k=40; A=arr(k,k,m_(257)+3); x,y=grid(k,k); w=27; S=rect(x,y,w,w); st=style(GRAN,GD,3,1,2,6,.22,wall2=GRAN2); stg=style(GRAN2,GL,2,1,1,6,.3,rnd=True)
    M=rect(x,y,w+4,w+4); skin(A,M,0,30,style(GRAN2,GD,5,2,1,10,.4)); crown(A,M,30,3,GRAN3)
    N=S&(abs(x)+abs(y)<w-3); z1=m_(178); skin(A,N,30,z1,st); fill(A,N&~shrink(N)&(abs(abs(x)-abs(y))<1.2),30,z1,GRAN2); I=N&~shrink(N)&((abs(x)<4)|(abs(y)<4)); fill(A,I,37,z1,GL[0]); A[I,42:z1:6]=GRAN3; a,b=np.nonzero(I); 
    for i,j in zip(a,b): 
        for z in range(43,z1-6,6):
            if rng.random()<.2: A[i,j,z:z+4]=LIT
    crown(A,N,z1,4,GRAN3); Q=np.hypot(x,y)<13.2; z2=m_(218); skin(A,Q,z1,z2,stg); fill(A,np.hypot(x,y)<14.2,z2-2,z2+2,GRAN3)
    for n in range(14): fill(A,rect(x,y,26-2*n,26-2*n)&(np.hypot(x,y)<13.8),z2+2+(n*15+2)//4,z2+2+(n*15+17)//4,FLOOD if n%3==2 else GRAN3) # the pyramid: 14 steps of 3.75 layers
    top=z2+54; fill(A,rect(x,y,2,2),top-4,top+10,GRAN3); fill(A,rect(x,y,2,2),top+10,top+12,REDL); return A
def maintower():
    k=48; H=m_(200); A=arr(k,k,m_(240)+8); x,y=grid(k,k); R=np.hypot(x+6,y); M=R<13; Q=rect(x-9,y+0,18,24)&~M; skin(A,Q,0,m_(170),style(WHITE2,GS,3,1,1,6,.2)); crown(A,Q,m_(170),4,WHITE); gear(A,Q,m_(170),4)
    skin(A,M,0,H-12,style(GB[2],GB,4,1,1,6,.18,rnd=True,wall2=GB[0])); fill(A,M,H-12,H-5,WHITE); e=M&~shrink(M); fill(A,e,H-10,H-6,LIT2); fill(A,M,H-5,H-4,PLAZA); fill(A,e,H-4,H-1,GS[1]); fill(A,R<6,H-4,H+5,WHITE); mast(A,k//2-7,k//2-1,H+5,m_(240),WHITE,CLO[0],w=2)
    for a in range(18): t=a*2*math.pi/18+.1; i,j=int(k/2-6+9.5*math.cos(t)),int(k/2+9.5*math.sin(t)); A[i,j,H-4:H-1]=ch(CLO); A[i,j,H-1]=SKIN
    P=rect(x,y,44,30)&~M&~Q; skin(A,P,0,30,style(SAND,GL,3,1,1,7,.4),g=2); crown(A,P,30,1,SAND2); return A
def westendtower(): # with its crown
    k=48; H=m_(208); A=arr(k,k,H+8); x,y=grid(k,k); M=((np.hypot(x,y-2)<15)&(y<6))|rect(x,y-6,20,16); z=m_(183); skin(A,M,0,z,style(WHITE2,GS,3,1,1,6,.22)); crown(A,M,z,3,WHITE); B=rect(x,y-6,20,16); skin(A,B,z,z+20,style(WHITE,GL,3,1,2,6,.2),g=2); crown(A,B,z+20,3,WHITE)
    a=np.arctan2(y-2,x); R=np.hypot(x,y-2); ring=(y<4); fill(A,ring&(R<15)&(R>=12),z,H-11,0); n=np.round(a/(math.pi/9)); rib=ring&(abs(a-n*math.pi/9)*R<.9)&(R<15)&(R>=12.5); fill(A,rib,z,H-8,WHITE)
    for q in range(6): fill(A,ring&(R<15.5+q*.5)&(R>=12+q*.33),H-9+q,H-8+q,FLOOD if q in(2,3) else WHITE)
    P=rect(x,y,42,38)&~M; skin(A,P,0,27,style(SAND2,GL,3,1,1,6,.35),g=3); crown(A,P,27,1,SAND); return A
def deutschebank():
    k=74; H=m_(155); A=arr(k,46,H+10); x,y=grid(k,46); st=style(GB[1],GB+[GS[0]],2,0,1,6,.13,wall2=GB[2])
    for s in(-1,1):
        u=(x-s*17)*s; v=y*s; M=(abs(u)<12)&(abs(v)<12)&(u+v<15)&(u-v<19)&(-u-v<17); skin(A,M,0,H,st); crown(A,M,H,4,GB[2]); gear(A,M,H,4)
    P=rect(x,y,68,38); q=P&~A[:,:,37].astype(bool); skin(A,q,0,23,style(CONC,GL,3,1,1,7,.45),g=2); fill(A,q,23,24,GRAVEL); return A
def trianon():
    k=54; H=m_(186); A=arr(k,k,H+8); x,y=grid(k,k); an=[-math.pi/2+i*2*math.pi/3 for i in range(3)]; d=[x*math.cos(a)+y*math.sin(a) for a in an]; M=(d[0]<11)&(d[1]<11)&(d[2]<11)&(np.hypot(x,y)<19); z=H-22; skin(A,M,0,z,style(SAND,GD,3,1,2,6,.2,wall2=SAND2)); crown(A,M,z,1,SAND)
    for a in an: q=np.hypot(x+17*math.cos(a),y+17*math.sin(a))<3.4; q&=M; fill(A,q,z,H-4,SAND)
    for n in range(14): u=1+n*.77; fill(A,(d[0]<u)&(d[1]<u)&(d[2]<u)&(np.hypot(x,y)<19),z+4+n,z+5+n,GS[n%2] if n%5 else FLOOD) # the pyramid that stands on its tip
    fill(A,(np.hypot(x,y)<1.6),z,z+5,STEEL); fill(A,M,H-4,H-1,SAND2); fill(A,shrink(M,2),H-1,H,GRAVEL); return A
def silver():
    k=60; H=m_(166); A=arr(k,46,H+10); x,y=grid(k,46); r=lambda a,b,w,d:(abs(x-a)<w/2)&(abs(y-b)<d/2)&(np.maximum(abs(x-a)-w/2+4,0)**2+np.maximum(abs(y-b)-d/2+4,0)**2<18); st=style(STEEL,GD,3,1,2,6,.2,wall2=WHITE); M=r(-8,-3,28,24); N=r(12,5,24,22)&~M; skin(A,N,0,H-17,st); crown(A,N,H-17,3,STEEL); skin(A,M,0,H,st); crown(A,M,H,4,WHITE); gear(A,M,H,4); gear(A,N,H-17,3); return A
def skyper():
    k=46; H=m_(154); A=arr(k,k,H+10); x,y=grid(k,k); u,v=x+15,y+15; M=(u>0)&(v>0)&(np.hypot(u,v)<31); skin(A,M,0,H,style(WHITE2,GS,3,1,1,6,.2)); fill(A,M,H,H+1,GRAVEL); crown(A,M,H,5,WHITE); gear(A,M,H,5); return np.rot90(A,2,(0,1)).copy()
def gallileo():
    k=50; A=arr(k,40,m_(136)+10); x,y=grid(k,40); 
    for s,h in((-1,136),(1,114)): M=rect(x-s*3,y-s*8,34,14); skin(A,M,0,m_(h),style(GS[0],GS+[GN[1]],2,0,1,6,.2,wall2=WHITE2)); crown(A,M,m_(h),4,GS[1]); gear(A,M,m_(h),3)
    fill(A,rect(x,y,20,4),0,m_(110),GN[0]); return A
def eurotower():
    k=52; H=m_(148); A=arr(k,46,H+10); x,y=grid(k,46); M=(rect(x,y,36,20)&(abs(x)+abs(y)<24))|rect(x,y,14,28); skin(A,M,0,H,style(CONC,GD,2,1,2,6,.22,wall2=CONC2)); crown(A,M,H,4,CONC); gear(A,M,H,5); P=rect(x,y,46,38)&~M; skin(A,P,0,12,style(CONC,GL,3,1,1,6,.5)); fill(A,P,12,13,GRAVEL); return A
def japan():
    k=38; H=m_(115); A=arr(k,k,H+5); x,y=grid(k,k); M=rect(x,y,24,24); skin(A,M,0,H-10,style(REDS,GD,3,1,2,6,.22,wall2=GRAN2)); l=[H-10,H-8,H-5,H-3,H]
    for n in range(4): fill(A,rect(x,y,25+2*n,25+2*n),l[n],l[n+1],REDS if n%2 else GRAN2)
    fill(A,rect(x,y,24,24),H-1,H,GRAVEL); return A
def omni(): # eight floors in the middle swing out
    k=44; H=m_(190); A=arr(k,k,H+10); x,y=grid(k,k); st=style(WHITE,GL,3,1,1,6,.24,wall2=WHITE); a0=108
    skin(A,rect(x,y,26,24),0,a0,st)
    for n in range(8): z=a0+n*6; o=2.6*math.sin((n+.5)/8*2*math.pi); p=2.6*(1-math.cos((n+.5)/8*2*math.pi))/2; M=rect(x-o,y-p,26,24); skin(A,M,z,z+6,st); fill(A,M,z+5,z+6,WHITE)
    skin(A,rect(x,y,26,24),a0+48,H,st); M=rect(x,y,26,24); crown(A,M,H,4,WHITE); gear(A,M,H,5); return A
def opernturm(): 
    k=62; A=arr(k,52,m_(170)+10); x,y=grid(k,52); P=rect(x,y,56,46); st=style(SAND,GD,3,1,1,6,.22,wall2=SAND2); skin(A,P,0,40,st,g=4); crown(A,P,40,3,SAND2); fill(A,rect(x-20,y,8,30),40,45,GROOF); fill(A,P&(abs(x)<5)&(y<-20),0,15,LIT2); M=rect(x-3,y+4,30,28)&(abs(x-3)+abs(y+4)<26); H=m_(170); skin(A,M,40,H,st); crown(A,M,H,4,SAND2); gear(A,M,H,5); return A
def four():
    k=96; A=arr(k,80,m_(233)+10); x,y=grid(k,80); P=rect(x,y,86,70); skin(A,P,0,32,style(SAND2,GL,4,1,1,6,.5),g=2); fill(A,P,32,33,GROOF); e=P&~shrink(P); fill(A,e,32,34,SAND2); st=[style(WHITE,GD,2,1,1,6,.24,wall2=WHITE2),style(WHITE2,GL,3,1,1,6,.3,wall2=WHITE),style(WHITE2,GN,3,1,1,6,.22),style(SAND,GD,3,1,1,6,.3)]
    for (a,b,w,d,h,c),s in zip(((-22,14,26,26,233,8),(20,-15,24,24,178,7),(24,17,24,22,120,5),(-22,-17,24,22,100,4)),st):
        u,v=x-a,y-b; H=m_(h)
        for z0,z1,q in((32,int(H*.35),0),(int(H*.35),int(H*.7),c*.5),(int(H*.7),H,c)): M=rect(u,v,w,d)&(u+v<(w+d)/2-q)&(-u-v<(w+d)/2-q); skin(A,M,z0,z1,s); fill(A,rect(u,v,w,d)&~M,z0-1,z0,GRAVEL)
        crown(A,M,H,4,s['wall']); gear(A,M,H,4)
    return A
def tower185():
    k=48; H=m_(186); A=arr(k,46,H+18); x,y=grid(k,46); M=(np.hypot(x,y+6)<14)&(y<2); N=rect(x,y-6,32,18)&~M; skin(A,N,0,H-17,style(SAND2,GL,3,1,2,6,.2)); crown(A,N,H-17,4,SAND); skin(A,M,0,H,style(GB[0],GS,3,1,1,6,.2,rnd=True)); crown(A,M,H,2,WHITE); fill(A,rect(x,y+2,8,8),H-1,H+6,WHITE); mast(A,k//2,21,H+6,H+15); return A
def one():
    A=plain(34,24,191,style(GS[2],GD+[GL[0]],3,1,1,6,.24,wall2=STEEL),0,4,STEEL); k=A.shape[0]; x,y=grid(k,k); H=m_(191); q=rect(x,y,34,24)&(x>5)&(y<-4); A[q,H-15:]=0; fill(A,q,H-16,H-15,WOOD); e=rect(x,y,34,24)&~shrink(rect(x,y,34,24))&q; fill(A,e,H-15,H-12,GS[1]); return A
def grand():
    k=42; H=m_(177); A=arr(k,k,H+12); x,y=grid(k,k); r=lambda w,o:(np.maximum(abs(x)-w/2+8,0)**2+np.maximum(abs(y)-w/2+8,0)**2<o*o)&rect(x,y,w,w); M=r(24,8); O=r(28,9.4); skin(A,M,0,H,style(WHITE2,GL,3,1,1,6,.3))
    for z in range(11,H,6): fill(A,O&~shrink(M),z,z+1,WHITE)
    fill(A,O,H,H+1,WHITE); fill(A,M&~shrink(M),H+1,H+6,GOLD); fill(A,r(18,6),H+1,H+3,GROOF); return A
def ezb(): # two twisted towers with a hall of glass between them
    k=84; H1,H2=m_(185),m_(165); A=arr(k,52,H1+37); x,y=grid(k,52); st=style(GS[1],GS+[GN[1]],2,0,1,6,.2,wall2=WHITE2)
    def f(s,z,H):
        t=z/H; u=x-s*18; v=y; a=s*.55*(t-.5); p,q=u*math.cos(a)+v*math.sin(a),-u*math.sin(a)+v*math.cos(a); w=12.5; return (abs(p)<w-1.5*t)&(abs(q)<w+1)&(p*s+q*.8<w*(1.75-.35*t))&(-p*s-q*.6<w*(1.25+.3*t))
    for s,H in((-1,H1),(1,H2)):
        for z in range(0,H,6): M=f(s,z,H); skin(A,M,z,min(H,z+6),st); 
        M=f(s,H-6,H); 
        for n in range(20 if s<0 else 12): fill(A,M&(y+x*.5*s>-14+n*1.76),H+n,H+n+1,GS[1] if n%5 else FLOOD)
        fill(A,M,H-1,H,GRAVEL)
    at=rect(x,y,16,16); free=lambda z:at&(A[:,:,z]==0)
    for z in range(0,H2-10,6): t=min(z+6,H2-10); q=free(z); skin(A,q,z,t,style(GN[1],GN+[GS[1]],4,1,1,6,.35),core=False); i=shrink(q); fill(A,i,z,t,GN[0] if z%48 else LIT3)
    fill(A,at,H2-10,H2-7,WHITE); mast(A,k//2-22,26,H1+5,H1+32); return A
def grossmarkt(): # the old brick market hall
    A=arr(128,30,55); x,y=grid(128,30); M=rect(x,y,104,24); st=style(BRICK,GD,3,1,1,11,.5,wall2=BRICK2); skin(A,M,0,32,st)
    for n in range(13): q=M&(x>=-52+8*n)&(x<-44+8*n); u=x+48-8*n; [fill(A,q&(abs(u)<4-k_*.64),32+k_,33+k_,CONC if k_ else CONC2) for k_ in range(5)]
    for s in(-1,1): T=rect(x-s*57,y,14,26); skin(A,T,0,48,style(BRICK,GD,3,2,1,8,.35,wall2=BRICK2)); crown(A,T,48,2,CONC)
    return A
def henninger():
    k=40; H=m_(140); A=arr(k,k,H+10); x,y=grid(k,k); M=rect(x,y,20,18); z=m_(110); skin(A,M,0,z,style(CONC,GL,4,2,1,6,.3,wall2=WHITE2))
    for n in range(6): fill(A,np.hypot(x,y)<9+n*.9,z+n,z+n+1,CONC)
    R=np.hypot(x,y); skin(A,R<14,z+6,H-7,style(CONC,GL,3,1,2,7,.45,rnd=True,wall2=WHITE)); [fill(A,R<14-1.65*n,H-7+n,H-6+n,WHITE if n%2 else CONC) for n in range(6)]; mast(A,20,20,H-1,H+5); P=rect(x,y,34,30)&~M; skin(A,P,0,20,style(BRICK,GL,3,1,1,6,.4),g=2); crown(A,P,20,1,CONC); return A
def europaturm():
    k=52; A=arr(k,k,m_(337)+4); x,y=grid(k,k); R=np.hypot(x,y); z0=m_(218)
    for z in range(0,z0,5): fill(A,R<8.5-4*(z/z0)**.6,z,z+5,CONC if (z//5)%8 else CONC2)
    l=[0,2,5,7,10,12,15] # the pulpit widens in six steps of 2.5 layers
    for n,b in enumerate((8,11,15,19,22,23)): fill(A,R<b,z0+l[n],z0+l[n+1],CONC)
    z=z0+15
    for n in range(4): fill(A,R<23-n*.6,z,z+5,CONC2); q=(R<23-n*.6)&(R>=21.8-n*.6); fill(A,q,z+1,z+4,LIT3 if n%2 else GD[0]); fill(A,R<23.4-n*.6,z+4,z+5,WHITE); z+=5
    MAG=C(5,.7,None,'#e0218a')
    for b,h,c in((18,4,CONC),(14,7,WHITE),(14.6,3,MAG),(10,7,CONC),(6,10,WHITE)): fill(A,R<b,z,z+h,c); z+=h
    t=m_(337); fill(A,R<3,z,z+(t-z)//2,WHITE); z2=z+(t-z)//2
    for a in range(z,z2-5,12): fill(A,R<3,a,a+6,CLO[0])
    mast(A,k//2-1,k//2-1,z2,t-2,WHITE,CLO[0],w=2); q=rect(x,y,36,30)&(R>9); skin(A,q,0,15,style(CONC,GL,3,1,1,6,.3),g=3); fill(A,q,15,16,GROOF); return A
