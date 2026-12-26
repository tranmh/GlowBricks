# ==== the landmarks
from land import *
ground(); BR=BRICK[0]; ROOFS={}
def win(cx,cy,r,r2=None): r2=r2 or r; return (slice(int(cx-r),int(cx+r)),slice(int(cy-r2),int(cy+r2)))
def crowd(M,T,p,q): # people on the seats, 5 layers high: tunic, head and hair
    I,J=np.nonzero(M&(rng.random(M.shape)<p))
    for i,j in zip(I,J): z=U(float(T[i,j])); s=V[q][i,j]; s[z:z+3]=ch(TUN+[TOGA,TOGA]); s[z+3]=SKIN; s[z+4]=HAIR[(i+j)%2]
def cavea(q,M,d,s,t,T0,H,bay,storeys,attic,wall=TRAV,gang=27,p=.33,wood=.86,statues=True,z0=G,core=BRICK[2],topc=True):
    """d: cells from the outside, s: along it, t: 0 at the podium to 1 outside, H: height of the seats"""
    v=V[q]; top_=sum(storeys)+attic; seat=np.floor((T0+(H-T0)*np.clip(t/wood,0,1))*1.25)*.8; out=d<2; Z=np.where(d<2,top_,np.where(d<7 if topc else d<0,top_-attic//2,seat)); nb=np.round((s.max())/bay); b=s.max()/nb; u=(s/b)%1*b-b/2; r=b/2-1
    for k,z in rise(0,top_):
        m=M&(z<Z); c=np.where(d<1.2,wall,core); sm=(z>=seat-2)&(d>=2); c=np.where(sm,np.where(t<.3,MARB,np.where(t<wood,TRAV,WOOD)),c); c=np.where(sm&(z>=seat-1)&((s%gang)<1.3),TRAV3,c)
        lo=0
        for h in storeys:
            if lo<=z<lo+h:
                if z>lo+h-1: c=np.where(d<1.2,MARB2,c)
                else:
                    o=opening(u,z-lo,r,h-3); dep=2.6; back=o&(d>=dep)&(d<dep+1.1); c=np.where(back,np.where((lo==0)&(np.floor(s/b)%5==2),LIT,DARK2),c); m=m&~(o&(d<dep))
            lo+=h
        if attic and z>=lo:
            if z>top_-1: c=np.where(d<1.2,MARB2,c)
            elif lo+attic*.35<z<lo+attic*.6: c=np.where((d<1.2)&(np.abs(u)<.7)&(np.floor(s/b)%2==0),DARK,c)
            m=m&~((d>=2)&(d<6)&(z<lo+attic//2-2)&(z>=seat))
        v[m,U(z0)+k]=c.astype(np.uint8)[m]
    if topc:
        for i,j in zip(*np.nonzero(M&(d>=5.6)&(d<6.6)&(np.abs(u)<.6))): v[i,j,at(z0+seat[i,j],z0+top_-attic//2)]=MARB
    lo=0
    for n,h in enumerate(storeys):
        if statues and n:
            for i,j in zip(*np.nonzero(M&(d>=.9)&(d<1.8)&(np.abs(u)<.5))): v[i,j,at(z0+lo,z0+lo+min(5,h-7))]=MARB
        lo+=h
    crowd(M&(d>=7)&(t>.03),np.where(M,z0+seat,0),p,q); return seat,top_,u,b
def ell(x,y,a,b): r=np.hypot(x/a,y/b); g=np.hypot(x/a/a,y/b/b)/np.maximum(r,1e-6); return (1-r)/np.maximum(g,1e-9)
def arclen(x,y,a,b):
    t=np.linspace(-math.pi,math.pi,2001); p=np.r_[0,np.cumsum(np.hypot(np.diff(a*np.cos(t)),np.diff(b*np.sin(t))))]; return np.interp(np.arctan2(y/b,x/a),t,p)
def colosseum(cx=832,cy=448):
    q=win(cx,cy,80,68); x,y=X[q]-cx,Y[q]-cy; d=ell(x,y,75,62); di=-ell(x,y,34,22); M=(d>=0)&(di>=0); t=di/np.maximum(d+di,1e-6); s=arclen(x,y,75,62)
    fill(V[q],(d>-5)&(d<0),G-1,G,TRAV2); seat,H,u,b=cavea(q,M,d,s,t,6,56,5.4,(17,17,17),22); v=V[q]
    for i,j in zip(*np.nonzero(M&(d>=.5)&(d<1.5)&(np.abs(u)<.55))): v[i,j,at(G+H,G+H+4)]=WOOD
    ar=di<0; v[:,:,U(G-1)][ar]=np.where(noise(5,8)[q]<.5,SAND,SAND2)[ar]; v[:,:,at(G,G+6)][(di>=0)&(di<1.2)]=MARB; v[:,:,at(G+5)][(di>=0)&(di<1.2)]=PORPH
    for sx in(-1,1): # the gates of the long axis
        for k in range(32,46): v[80+sx*k-(sx<0),66:70,at(G,G+(9 if k<40 else 0))]=0
        v[80+sx*40-(sx<0),66:70,at(G,G+9)]=DARK
    v[74:86,68-31:68-26,at(G+8,G+13)]=PURP; v[74:86,68-31:68-26,at(G+13)]=GOLD
    for a,b_ in((-14,10),(-12,10),(6,-9),(8,-9),(13,10),(15,10),(-4,14),(-2,14)): person(cx+a,cy+b_,G,ch([POMP,TUN[2],IRON]),IRON); V[cx+a,cy+b_-1,at(G+1,G+4)]=IRON
    for a,b_ in((-20,-10),(-2,-15),(16,-11)): V[cx+a:cx+a+4,cy+b_:cy+b_+2,at(G,G+4)]=ch([C(180,'#c98f3c'),C(71,'#8c8c90')]); V[cx+a-1:cx+a+1,cy+b_:cy+b_+2,at(G+2,G+5)]=C(180,'#c98f3c')
def stadium(cx,cy,Lx,R,Ri,storeys,attic,H,rot=0,z=G,circus=False,bay=5):
    n=2*R+4; NXs=Lx+8; q0=V; x=np.arange(NXs)+.5-4; y=np.arange(n)+.5-n/2; xx,yy=np.meshgrid(x,y,indexing='ij'); xe=Lx-R; k=np.maximum(0,xx-xe); r=np.hypot(k,yy); a=np.arctan2(k,np.abs(yy)); d=R-r; s=np.where(yy>0,xe+R*math.pi/2+(xe-np.minimum(xx,xe))+R*(math.pi/2-(math.pi/2-0)+0)*0+R*0-0*a,0); 
    s=np.where(yy<0,np.minimum(xx,xe)+R*a,2*xe+R*math.pi-np.minimum(xx,xe)-R*a); s=np.clip(s,0,None); W_=12 if circus else 5; M=(d>=0)&(r>=Ri)&(xx>=W_)&(xx<Lx); t=(r-Ri)/(R-Ri); A=np.zeros((NXs,n,U(NZ)),np.uint8)
    global V_; return A,xx,yy,d,s,t,M,r
def with_array(A,fn): # lets the tools for V work on a small array
    global V; import lib; o=V; V=A; lib.V=A
    try: return fn()
    finally: V=o; lib.V=o
def circus():
    Lx,R,Ri=344,37,24; A,xx,yy,d,s,t,M,r=stadium(0,0,Lx,R,Ri,0,0,0,circus=True); q=(slice(None),slice(None)); g=(r<Ri)&(xx>=12)&(xx<Lx); fill(A,((d>=0)|(xx<12)&(np.abs(yy)<R))&(xx>=0)&(xx<Lx),0,G,SAND)
    n=A.shape[1]//2; A[:,:,U(G-1)][g]=np.where((np.floor(yy/3)%2)[g]==0,SAND,SAND2)
    def f():
        cavea(q,M,d,s,t,5,20,5,(11,),9,gang=31,p=.36,wood=.95,statues=False,topc=False)
        A[(r>=Ri)&(r<Ri+1.1)&(xx>=12)&(xx<Lx),at(G,G+5)]=MARB
        w=(xx>=4)&(xx<12)&(np.abs(yy)<Ri+1); fill(A,w,G,G+15,TRAV); m=(xx>=3)&(xx<13)&(np.abs(yy)>=Ri-2)&(np.abs(yy)<R); fill(A,m,G,G+22,TRAV); fill(A,m&(shrink(m,2)),G+4,G+18,BRICK[1]); m2=m&~shrink(m); windows(A,m,G+8,every=3,h=5); windows(A,m,G+15,every=3,h=3); hipmask(A,m,G+22,TILE[0],1)
        for i in range(12): # the twelve gates
            c=int(n-22+i*3.7); A[9:12,c:c+2,at(G,G+9)]=0; A[8,c:c+2,at(G,G+9)]=WOOD2; A[4,c:c+2,at(G,G+8)]=DARK
        A[4:12,n-24:n+24,at(G+14)]=MARB; A[6:9,n-3:n+3,at(G+15,G+18)]=MARB; quadriga(A,7,n,G+18)
        # the middle
        a,b=78,300; fill(A,(xx>a-4)&(xx<b-4)&(np.abs(yy)<3),G,G+4,MARB2); fill(A,(xx>a-3)&(xx<b-5)&(np.abs(yy)<2),G+3,G+4,POOL); 
        for e in(a-8,b+2):
            fill(A,np.hypot(xx-e,yy)<4,G,G+4,TRAV)
            for o in(-2,0,2): A[e+4-1:e+5,n+o-(o==0):n+o+1,at(G+4,G+10)]=GILT; A[e+4,n+o,at(G+10,G+14)]=GOLD
        o=(a+b)//2+2; A[o-2:o+3,n-2:n+3,at(G+4,G+8)]=PORPH; A[o-1:o+2,n-1:n+2,at(G+8,G+36)]=C(450,'#c9785a'); A[o,n,at(G+36,G+39)]=GOLD
        for k in range(7):
            e=a+24+k*3; A[e,n,at(G+4,G+8)]=MARB; A[e,n,at(G+8,G+10)]=GILT; e=b-46+k*3; A[e,n,at(G+4,G+8)]=MARB; A[e:e+2,n,at(G+8)]=C(321,'#4b7f9a')
        for e in(a+22,a+43,b-48,b-26): A[e,n-2:n+3,at(G+4,G+10)]=MARB
        for e in(a+60,b-70,a+76,b-88): A[e,n,at(G+4,G+11)]=MARB; A[e,n,at(G+11,G+15)]=GOLD
        for e in(a+12,b-16): T=rotunda(4,8,8,1); w=T.shape[0]; A[e:e+w,n-w//2:n-w//2+w,slice(U(G+4),U(G+4)+T.shape[2])][T>0]=T[T>0]
        # imperial box (north) and temple of the Sun (south)
        A[150:166,n+Ri-1:n+Ri+12,at(G+4,G+21)]=MARB; A[151:165,n+Ri-1:n+Ri+6,at(G+13,G+19)]=0; A[151:165,n+Ri+5,at(G+13,G+19)]=PURP; 
        for e in range(150,166,5): A[e,n+Ri-1,at(G+13,G+20)]=MARB
        m=np.zeros(A.shape[:2],bool); m[149:167,n+Ri-1:n+Ri+13]=True; A[149:167,n+Ri-2:n+Ri+13,at(G+20)]=MARB; hipmask(A,m,G+21,GILT,0,gable='x')
    with_array(A,f); return A
def theatre(R,Ri,storeys,attic,H,sw,sh,stage=TRAV,bay=5.6):
    n=2*R+6; m=R+sw+6; A=np.zeros((n,m,U(NZ)),np.uint8); xx,yy=np.meshgrid(np.arange(n)+.5-n/2,np.arange(m)+.5-sw-2,indexing='ij'); r=np.hypot(xx,yy); d=R-r; s=R*np.arctan2(yy,xx); M=(d>=0)&(r>=Ri)&(yy>=0); t=(r-Ri)/(R-Ri); q=(slice(None),slice(None)); s=np.clip(s,0,math.pi*R)
    def f():
        cavea(q,M,d,s,t,3,H,bay,storeys,attic,gang=19,p=.25,wood=.9,statues=False,topc=False)
        fill(A,(r<Ri)&(yy>=0),G-1,G,MARB); fill(A,(r<Ri)&(yy>=0)&(r>=Ri-2),G-1,G,PORPH)
        w=n//2; a0,a1=w-R+2,w+R-2; A[a0:a1,2:2+sw,at(G,G+4)]=WOOD; A[a0:a1,2:2+sw//2,at(G,G+sh)]=stage; 
        for k in range(3):
            z=G+4+k*(sh-6)//3; hh=(sh-6)//3
            for e in range(a0+2,a1-2,4): A[e,2+sw//2,at(z,z+hh-1)]=[MARB,PORPH,GIALLO][k]; A[e+1:e+4,2+sw//2-1,at(z+1,z+hh-2)]=POMP if e//4%2 else DARK2
            A[a0:a1,2+sw//2-1:3+sw//2,at(z+hh-1)]=MARB
        c=w; A[c-1:c+2,1+sw//2,at(G+4,G+12)]=GOLD; hipmask(A,(np.abs(xx)<R-2)&(yy<-2-0+0-(sw-sw//2)+2)&(yy>=-sw),G+sh,TILE[1],0,gable='x')
    with_array(A,f); return A
def triumph(w,d,h,ops,col=MARB,top='quad',attic=8): # ops: (offset, width, height)
    A=arr(w+2,d+6,h+14); y0=3; A[1:w+1,y0:y0+d,at(0,h)]=col; c=1+w/2
    for o,ow,oh in ops:
        for i in range(w+2):
            u=i+.5-c-o
            if abs(u)<ow/2: A[i,:,at(0,oh-ow+2*math.sqrt(max(0,ow*ow/4-u*u)))]=0
    z=h-attic; A[0:w+2,y0-1:y0+d+1,at(z-1)]=TRAV; A[0:w+2,y0-1:y0+d+1,at(h-1)]=TRAV; A[4:w-2,y0-0,at(z+2,h-3)]=GILT; A[4:w-2,y0+d-1,at(z+2,h-3)]=GILT
    es=sorted({1,w}|{int(round(c+o+sg*(ow/2+1.5)-.5)) for o,ow,_ in ops for sg in(-1,1)})
    for e in es:
        for y in(y0-1,y0+d): A[e,y,at(0,z)]=GIALLO if len(ops)>1 else TRAV; A[e,y,at(0,2)]=TRAV; A[e,y,at(z-3,z-1)]=MARB2; A[e,y,at(z,z+5)]=PORPH if len(ops)>1 else MARB
    if top=='quad': quadriga(A,int(c),y0+1,h)
    return A
def column(h,band=True,statuec=GOLD): # with a spiral band
    A=arr(9,9,h+12); A[0:9,0:9,at(0,2)]=TRAV2; A[1:8,1:8,at(2,9)]=MARB; x,y=grid(9,9); r=np.hypot(x,y)<2.3; a=np.arctan2(y,x)
    for k,z in rise(9,h): A[r,k]=np.where(((z/5-a/2/math.pi)%1)<.3,TRAV3,MARB)[r]
    A[2:7,2:7,at(h,h+2)]=MARB2; A[3:6,3:6,at(h+2,h+4)]=statuec; A[4,4,at(h+4,h+10)]=statuec; A[3:6,4,at(h+6,h+8)]=statuec; A[6,4,at(h+4,h+11)]=statuec; A[5:7,4,at(h+6)]=statuec; return A
def obelisk(h,c=C(450,'#c9785a'),w=3): A=arr(7,7,h+8); A[1:6,1:6,at(0,4)]=MARB2; A[2:5,2:5,at(4,h)]=c; A[3,3,at(h,h+2)]=c; A[3,3,at(h+2,h+4)]=GOLD; return A
def porticus(A,x0,x1,y0,y1,z,h,dep=5,col=MARB,roof=TILE[0],sides='snwe',floor=None,gap=4,back=True,wall=TRAV): # colonnades around a court, look inwards; inside x0..x1
    n,m=A.shape[:2]; i,j=np.indices((n,m)); B=(i>=x0)&(i<x1)&(j>=y0)&(j<y1); ds=dict(s=j-y0,n=y1-1-j,w=i-x0,e=x1-1-i); D=np.full((n,m),999)
    for s in sides: D=np.minimum(D,ds[s])
    R=B&(D<dep)
    if floor: fill(A,B,z-1,z,floor)
    if back: fill(A,B&(D==0),z,z+h,wall)
    c=B&(D==dep-1); q=c&(((i-x0)%gap==0)&((ds['s']==dep-1)|(ds['n']==dep-1))|((j-y0)%gap==0)&((ds['w']==dep-1)|(ds['e']==dep-1))); fill(A,q,z,z+h,col); fill(A,R,z+h,z+h+1,MARB2)
    T=np.minimum(D+1,dep-D); 
    for k in range((dep+1)//2): fill(A,R&(T>k),eaves(z+h+1,k),eaves(z+h+1,k+1),roof)
    return B&(D>=dep)
def dome(A,x,y,r,z,h,col,steps=0,solid=True):
    q=np.hypot(x,y); T=np.where(q<r,np.maximum(1,h*np.sqrt(np.clip(1-(q/r)**2,0,1))),0)
    for k,t in rise(0,h): A[T>t,U(z)+k]=col
    return T
# ---- Colosseum and around it
colosseum()
put(triumph(22,7,33,[(0,6,18),(-7,4,11),(7,4,11)]),766,372,G)
A=arr(13,13,24); x,y=grid(13,13); fill(A,rev(x,y,0,6),0,2,TRAV); fill(A,rev(x,y,0,5),1,2,POOL2); [fill(A,rev(x,y,0,3.2-k*.55),2+k*3,5+k*3,TRAV3 if k%2 else BR) for k in range(5)]; put(A,768,392,G)
def giant(h=46): # the gilded sun god
    A=arr(13,13,h+10); A[2:11,2:11,at(0,8)]=MARB; x,y=grid(13,13); z=8
    for a in(5,7): A[a-1:a+1,6:8,at(z,z+13)]=GILT
    A[4:9,5:8,at(z+13,z+17)]=GILT; A[4:9,5:8,at(z+17,z+26)]=GILT; A[3:10,5:8,at(z+23,z+26)]=GILT; A[2:4,5:7,at(z+14,z+25)]=GILT; A[9:11,5:7,at(z+17,z+25)]=GILT; A[9:11,3:7,at(z+17,z+19)]=GILT; A[9:11,3:5,at(z+17,z+23)]=GOLD; A[5:8,5:8,at(z+26,z+32)]=GILT; A[6,4,at(z+28)]=GILT
    for a in(-3,-2,-1,0,1,2,3): A[6+a,6,at(z+31,z+36-abs(a))]=GOLD
    return A
put(giant(),757,510,G)
q=win(940,470,23,18); x,y=X[q]-940,Y[q]-470; d=ell(x,y,20,16); di=-ell(x,y,12,8); M=(d>=0)&(di>=0); cavea(q,M,d,arclen(x,y,20,16),di/np.maximum(d+di,1e-6),3,11,5,(12,),2,wall=BR,p=.2,statues=False,topc=False); fill(V[q],di<0,G-1,G,SAND); occ[q]=True
for k in range(4): person(934+k*4,468+k%2*4,G,POMP,IRON)
# ---- Venus and Roma on their terrace, with grey colonnades
A=arr(86,62,90); porticus(A,1,85,1,61,0+1,16,5,GRAN,TILE[2],'sn',None); A[:,:,0][A[:,:,1]>0]=TRAV2; put(A,708,476,P['venus']); t=np.rot90(temple(34,68,30,10,17,pod=5,roof=GILT,porch=3,gild=True,both=True),1); put(t,708,476,P['venus'])
# ---- basilica of Maxentius
def maxentius():
    A=arr(78,56,70); ox,oy=4,4; w,d=70,48; A[ox:ox+w,oy:oy+d,at(0,2)]=TRAV2; x,y=grid(78,56); S=(np.abs(x)<w/2)&(np.abs(y)<d/2); nave=S&(np.abs(y)<10); side=S&~nave; T=np.zeros(x.shape)
    bayc=(x+w/2)%(w/3)-w/6; T[side]=26+2*np.sqrt(np.clip((w/6-.5)**2-bayc[side]**2,0,None))*.62; T1=40+1.5*np.sqrt(np.clip(100-y*y,0,None)); T2=40+(1.5*np.sqrt(np.clip(100-(np.clip(np.abs(bayc)-1.6,0,None))**2,0,None))); T[nave]=np.maximum(T1,T2*(np.abs(bayc)<11.6))[nave]
    e=S&~shrink(S)
    for k,z in rise(2,T.max()): m=S&(T>z); c=np.where(z>=T-1,np.where(nave,GILT,TILE[1]),BR); c=np.where((z<36)&e,BR,c); A[m,k]=c[m]
    for b in range(3):
        c=int(ox+w/6+b*w/3)
        for yy,sg in((oy,1),(oy+d-1,-1)):
            for lo,hi,rr in((4,18,8),(20,33,8)):
                for u in range(-7,8):
                    t=lo+(hi-lo-8)+8*math.sqrt(1-(u/8)**2)
                    if (u+7)%5==0 and u not in(-7,7): continue
                    A[c+u,yy,at(lo,t)]=BATHW if u%5!=0 else TRAV
        for u in range(-6,7): 
            for yy in(oy+d//2-10,oy+d//2+9): A[c+u,yy,at(40,44+6*math.sqrt(1-(u/7)**2))]=BATHW
    for yy in(oy+14,oy+33):
        for b in range(4): A[int(ox+(w-1)*b/3)-(b==3):int(ox+(w-1)*b/3)+2-(b==3),yy-1:yy+1,at(2,38)]=MARB
    r=np.hypot(x+w/2,y); a=(x<-w/2)&(r<9); return A
A=maxentius(); A=np.concatenate([np.zeros((8,)+A.shape[1:],np.uint8),A]); x,y=np.meshgrid(np.arange(A.shape[0])+.5-12,np.arange(56)+.5-28,indexing='ij'); r=np.hypot(x,y); fill(A,(x<0)&(r<10.5),0,34,BR); dq=(x<0)&(r<10.5); T=12*np.sqrt(np.clip(1-(r/10.5)**2,0,1)); [A.__setitem__((dq&(T>z),U(34)+k),TILE[1]) for k,z in rise(0,12)]; put(A[4:],627,490,P['max'])
put(triumph(10,6,24,[(0,5,15)],attic=7).swapaxes(0,1),662,440,G)
# ---- Forum
F=P['forum']
put(temple(20,28,18,6,7,pod=8,col=GRAN,porch=2,peri=False,roof=TILE[0]),482,427,F,2) if 0 else put(np.rot90(temple(16,22,18,6,6,pod=8,col=GRAN,peri=False),1),484,428,F)
put(triumph(18,8,30,[(0,6,17),(-6,3,10),(6,3,10)]).swapaxes(0,1),482,455,F)
A=arr(18,24,46); M=np.zeros((18,24),bool); M[2:16,2:22]=True; block(A,M,0,30,BR,win=False); hipmask(A,M,30,TILE[0],1,gable='y'); A[7:11,2,at(0,9)]=BRONZE; [A.__setitem__((slice(a,a+2),2,at(17,24)),BATHW) for a in(4,8,12)]; A[2:16,1:3,at(26)]=MARB; put(A,500,476,F)
put(basilica(66,20,20,30,TILE[1]),547,474,F); put(basilica(62,22,20,30,TILE[2]),541,422,F)
def rostra():
    A=arr(8,22,16); A[1:6,1:21,at(0,6)]=MARB2; A[1:7,0:22,at(6)]=MARB
    for b in range(2,21,3): A[5:8,b,at(3)]=GOLD; A[5:7,b,at(2,5)]=GILT
    for b in(3,10,18): A[2,b,at(7,12)]=MARB; A[2,b,at(12)]=GOLD
    return A
put(rostra(),503,446,F); put(np.rot90(temple(14,20,16,8,7,pod=8),2),588,424,F-0) if 0 else put(temple(14,19,16,6,7,pod=7),590,419,F); put(np.rot90(temple(12,14,14,6,5,pod=5,peri=False),3),580,448,F)
put(temple(14,16,16,6,5,pod=6,col=PORPH,peri=False,roof=TILE[3]),588,475,F); put(rotunda(5,10,16,3,fire=True),606,434,G,mark=2)
for k,e in enumerate(range(514,566,8)): A=arr(3,3,24); A[:,:,at(0,3)]=BR; A[1,1,at(3,19)]=[GRAN,MARB,PORPH][k%3]; A[1,1,at(19,23)]=GOLD; put(A,e,437,F)
A=arr(9,6,12); A[1:8,1:5,at(0,4)]=MARB; A[2:7,2:4,at(4,7)]=GILT; A[4,2:4,at(7,10)]=GILT; A[2,2:4,at(7,9)]=GILT; put(A,530,452,F)
# the house of the Vestals
def court(w,d,h,wall,tone,pool=True,storey=6,ring=8,col=MARB,colh=8,lit=.3,win=True,first=None,green=True): # a house around a court with columns
    A=arr(w+2,d+2,h+ring+8); M=np.zeros((w+2,d+2),bool); M[1:w+1,1:d+1]=True; Q=np.zeros_like(M); Q[1+ring:w+1-ring,1+ring:d+1-ring]=True; M&=~Q; block(A,M,0,h,wall,storey,lit=lit,win=win,first=first); hipmask(A,M,h,tone,1); x0,x1,y0,y1=1+ring,w+1-ring,1+ring,d+1-ring
    A[x0:x1,y0:y1,at(0,h)]=0; A[Q,0]=GRASS[0] if green else FORUM; ih=min(colh,h-2)
    if x1-x0>9 and y1-y0>9:
        porticus(A,x0,x1,y0,y1,0+1,ih,3,col,tone,back=False,gap=3)
        r=np.zeros_like(M); r[x0:x1,y0:y1]=True; f=r&~shrink(r,3); A[f,0]=FORUM
        if pool: A[x0+5:x1-5,y0+5:y1-5,0]=POOL if x1-x0>11 and y1-y0>11 else GRASS[1]
    elif x1-x0>3 and y1-y0>3: A[x0+1:x1-1,y0+1:y1-1,0]=POOL
    return A
put(court(40,20,13,BR,TILE[0],ring=5,colh=6),635,420,G+1)
# ---- fora of the emperors
Z=P['fora']; A=arr(30,56,40); porticus(A,1,29,1,55,1,12,5,MARB,TILE[0],'nwe'); A[:,:,0][A[:,:,1]>0]=FORUM2; put(A,481,519,Z); put(temple(12,20,15,6,7,pod=5),481,530,Z)
A=arr(44,56,40); porticus(A,1,43,1,55,1,14,6,GIALLO,TILE[2],'we'); A[1:43,54,at(0,34)]=TUFF; A[1:43,53:55,at(34)]=TRAV; put(A,531,519,Z); put(temple(20,26,20,8,8,pod=6,back=False,roof=GILT),531,532,Z); A=arr(9,9,14); A[2:7,1:8,at(0,4)]=MARB; quadriga(A,4,4,4); put(A,531,502,Z)
A=arr(20,50,40); porticus(A,1,19,1,49,1,13,3,PORPH,TILE[1],'we'); put(A,578,515,Z); put(temple(12,16,15,6,5,pod=5,peri=False),578,527,Z)
A=arr(58,58,40); B=porticus(A,1,57,1,57,1,13,6,C(430,'#d98a8a'),TILE[0]); A[:,:,0][B]=GRASS[0]; [A.__setitem__((slice(a,a+3),slice(12,38),0),POOL) for a in(12,21,34,43)]; put(A,628,548,P['pax']); put(temple(18,18,16,6,6,pod=4,peri=False),628,562,P['pax'])
Z=P['traj']; A=arr(100,66,44); porticus(A,1,99,1,65,1,14,7,GIALLO,TILE[2],'swe'); put(A,515,578,Z); put(triumph(16,6,26,[(0,6,16)]),515,545,Z); A=arr(11,11,24); A[2:9,2:9,at(0,6)]=MARB; A[4:7,2:9,at(6,9)]=GOLD; A[4:7,2:8,at(9,13)]=GOLD; A[5,1:3,at(12,16)]=GOLD; A[5,4:6,at(13,18)]=GOLD; put(A,515,576,Z)
put(basilica(94,26,24,38,BRONZE,wall=GIALLO),515,624,Z); put(column(62),515,650,Z)
for dx in(-20,20):
    A=arr(22,20,40); M=np.zeros((22,20),bool); M[2:20,2:18]=True; block(A,M,0,22,TRAV,win=False); windows(A,M,12,BATHW,BATHW,4,5); hipmask(A,M,22,TILE[1],1); put(A,515+dx,650,Z)
put(temple(24,24,24,8,7,pod=7,col=GRAN,back=False,roof=GILT),515,675,Z)
A=arr(72,72,60); x,y=grid(72,72); r=np.hypot(x,y); # the markets, open to the west
for k,(a,b,h) in enumerate(((22,27,11),(27,31,20),(31,36,29))):
    m=(r>=a)&(r<b)&(x>-2); fill(A,m,0,h,BR); fill(A,m,h-1,h,TRAV2); th=np.arctan2(y,x)*a; u=(th%4)-2; o=(np.abs(u)<1.1)&m&(r<a+1.2); lo=[0,11,20][k]
    fill(A,o,lo+1,lo+6,LIT if k==0 else DARK2); fill(A,o,lo+6,lo+7,AWN[0] if k==0 else TRAV)
put(A,570,590,P['mark'])
# ---- Capitol
put(np.rot90(temple(40,38,24,6,6,pod=8,cw=2,roof=GILT,tym=C(1,'#3d5f9a'),gild=True,porch=3,back=False),0),430,424,P['jup']); V[428:433,404:411,at(P['jup'])]=TRAV; 
A=arr(9,9,30); V_=None; put(temple(18,24,15,6,6,pod=5,peri=False,roof=TILE[2]),430,479,P['juno'])
z0=int(L[466,452]); M=arr(12,66,60); M[1:11,1:65,at(0,34)]=TUFF; M[2:10,2:64,at(0,33)]=BRICK[1]; arcade(M,1,11,1,65,12,11,6,4,9,2,DARK2,'e',lit=3); arcade(M,1,11,1,65,23,10,6,4,8,2,DARK2,'e',lit=2); M[0:12,0:66,at(33)]=TRAV; m=np.zeros((12,66),bool); m[1:11,1:65]=True; hipmask(M,m,34,TILE[1],0,gable='y') ; put(M,464,449,min(z0,G+4))
# ---- Palatine
Z=P['pal']
def bigpalace():
    A=arr(66,84,60); M=np.zeros((66,84),bool); M[2:64,2:82]=True; Q=np.zeros_like(M); Q[16:50,26:58]=True; block(A,M&~Q,0,18,GIALLO,9,lit=.35); hipmask(A,M&~Q,18,TILE[0],1,cap=5)
    B=porticus(A,16,50,26,58,1,10,4,MARB,TILE[0],back=False); A[Q,0]=FORUM; A[24:42,34:50,0]=POOL; x,y=np.meshgrid(np.arange(66)-32.5,np.arange(84)-41.5,indexing='ij'); fill(A,np.abs(x)+np.abs(y)<6,0,2,MARB2); fill(A,np.abs(x)+np.abs(y)<3,2,4,POOL2)
    A[18:48,62:80,at(18,30)]=GIALLO; m=np.zeros_like(M); m[18:48,62:80]=True; windows(A,m,21,BATHW,BATHW,4,6); A[17:49,61:81,at(29)]=MARB; hipmask(A,m,30,TILE[2],1,gable='y'); return A
put(bigpalace(),545,344,Z)
def augustana():
    A=arr(64,84,60); M=np.zeros((64,84),bool); M[2:62,2:82]=True; Q=np.zeros_like(M); Q[12:36,10:34]=True; Q[12:46,46:70]=True; Q[42:54,14:32]=True; block(A,M&~Q,0,16,STUC[5],8,lit=.35); hipmask(A,M&~Q,16,TILE[1],1,cap=5); A[Q,0]=FORUM
    porticus(A,12,36,10,34,1,9,3,PORPH,TILE[1],back=False); porticus(A,12,46,46,70,1,9,4,MARB,TILE[1],back=False); A[18:30,16:28,0]=POOL; A[19:29,21:23,0]=GRASS[0]; A[20:38,54:62,0]=GRASS[0]; A[26:32,56:60,0]=POOL2; A[43:53,15:31,0]=GRASS[1]; return A
put(augustana(),612,344,Z)
A=arr(26,86,40); A[:,:,0]=GRASS[1]; B=porticus(A,1,25,1,85,1,9,4,MARB,TILE[0]); [A.__setitem__((slice(12,14),y,0),POOL2) for y in(20,21,22,62,63,64)]; put(A,658,344,Z); A=arr(8,18,1)
for y in range(312,384,8): cypress(654,y,Z+1,10); cypress(661,y,Z+1,9)
put(temple(14,18,14,6,6,pod=3),520,309,Z) if 0 else None
# arches in front of the hill, over the Circus
A=arr(166,14,40); A[1:165,1:13,at(0,28)]=BR; A[2:164,3:12,at(0,28)]=BRICK[1]; arcade(A,1,165,1,13,0,14,7,5,12,3,DARK2,'s',lit=4); arcade(A,1,165,1,13,14,14,7,5,12,3,DARK2,'s',lit=3); A[0:166,0:14,at(27)]=TRAV; A[1:165,1,at(28,30)]=MARB; put(A,590,291,G) 
for z in(28,): V[508:672,284:299,at(G+27)]=FORUM2
A=arr(44,12,44); A[1:43,5:11,at(0,36)]=MARB2
for k in range(3):
    for c in(8,21,34): x=np.arange(44); A[c-3:c+4,5:8,at(k*12+2,k*12+10)]=0; A[c-3:c+4,8,at(k*12+2,k*12+10)]=[PORPH,POMP,C(1,'#3d5f9a')][k]; A[c,6,at(k*12+2,k*12+7)]=GOLD; A[c-1:c+2,3,at(k*12+2)]=POOL2
    for i in range(1,43,3): A[i,3,at(k*12+2,k*12+10)]=GIALLO if k%2 else GRAN
    A[0:44,2:11,at(k*12+10,k*12+12)]=MARB; A[0:44,2:11,at(k*12,k*12+2)]=MARB
put(A,686,283,G)
# ---- Circus Maximus
put(circus(),585,233,0)
# ---- theatres, stadium
put(theatre(40,17,(15,15),11,34,12,34),358,428,0,3)
A=theatre(30,13,(12,12),6,28,10,26); put(A,302,502,0,1); put(temple(9,12,9,4,5,pod=2,peri=False),281,502,G+28,1)
A=arr(80,54,30); B=porticus(A,1,79,1,53,1,9,5,MARB,TILE[2]); A[:,:,0][B]=GRASS[0]; A[10:70,25:29,0]=FORUM; A[34:46,22:32,0]=POOL; put(A,356,502,G)
for a in range(326,392,8):
    for b in(488,494,510,516):
        if abs(a-356)>8: tree(a-2*(a==382),b-(b==510),G+1,PLANE[a//8%2])
for k,yy in enumerate((484,496,507,520)): 
    t=rotunda(4,9,10,3) if k==1 else temple(8,11,10,4,4,pod=4,peri=False,roof=TILE[k]); put(t,404,yy,G,0 if k==1 else 1)
def dom():
    A,xx,yy,d,s,t,M,r=stadium(0,0,152,31,19,0,0,0); fill(A,(d>=0)&(xx>=0),0,G,SAND); w=(xx>=0)&(xx<5)&(np.abs(yy)<31)
    def f():
        cavea((slice(None),slice(None)),M,d,s,t,4,19,5,(11,10),3,p=.12,statues=True,topc=False); fill(A,w,G,G+22,TRAV); fill(A,shrink(w,2),G,G+20,BRICK[1]); n=A.shape[1]//2
        arcade(A,4,9,n-31,n+31,G,11,6,4,9,2,DARK2,'w'); arcade(A,4,9,n-31,n+31,G+11,10,6,4,8,2,DARK2,'w'); A[4:9,n-3:n+3,at(G,G+13)]=0
    with_array(A,f); return A
put(dom(),292,620,0,1)
for k in range(9): person(284+int(rng.integers(16)),570+k*13,G,ch(TUN))
# ---- Pantheon with a roof that comes off
def pantheon():
    n=54; A=arr(n,90,80); cx,cy=n/2,27; xx,yy=np.meshgrid(np.arange(n)+.5-cx,np.arange(90)+.5-cy,indexing='ij'); r=np.hypot(xx,yy); th=np.arctan2(xx,yy); q=r<23.5; fill(A,r<24.5,0,1,TRAV2); fill(A,q,1,34,BR); inn=r<18
    fill(A,inn,1,34,0); A[inn,0]=MARB; fl=((np.floor(xx/3)+np.floor(yy/3))%2==0); A[inn&fl,0]=np.where((np.floor(xx/6)%2==0)[inn&fl],PORPH,GIALLO); A[r<3,0]=GRAN; A[r<2,0]=SPOT
    ring=(r>=18)&(r<19.2); fill(A,ring,1,18,MARB2); fill(A,ring,18,20,PORPH); fill(A,ring,20,32,GIALLO); fill(A,ring,32,34,MARB)
    for k in range(1,8): # seven niches
        a=k*math.pi/4; da=np.abs((th-a+math.pi)%(2*math.pi)-math.pi)*r; ni=(da<3)&(r>=17.5)&(r<21.5); fill(A,ni,1,13,0); A[ni,0]=PORPH; b=(da<3.2)&(r>=21.5)&(r<22.5); fill(A,b,1,13,POMP); u=int(cx+19.8*math.sin(a)),int(cy+19.8*math.cos(a)); A[u[0],u[1],at(1,3)]=MARB2; A[u[0],u[1],at(3,9)]=GOLD if k==4 else MARB
        for s in(-1,1): i,j=int(cx+18.3*math.sin(a+s*.2)),int(cy+18.3*math.cos(a+s*.2)); A[i,j,at(1,14)]=GIALLO
    for z in(12,23,33): fill(A,(r>=22.6)&(r<24.5),z,z+1,TRAV)
    fill(A,(np.abs(xx)<3)&(yy>12)&(yy<26),1,15,0); A[(np.abs(xx)<3)&(yy>12)&(yy<26),0]=MARB
    b=(np.abs(xx)<16)&(yy>=20)&(yy<27)&(r>=21); fill(A,b,0,36,BR); fill(A,b&(np.abs(xx)<3),1,15,0); A[25:29,53,at(1,15)]=0; A[24:30,45,at(15)]=BRONZE
    y0=54; A[11:43,y0:y0+17,0]=TRAV2; A[10:44,y0+17:y0+19,0]=TRAV
    for i in range(8): A[int(12+i*29/7),y0+15,at(1,21)]=GRAN; A[int(12+i*29/7),y0+15,at(20)]=MARB; A[int(12+i*29/7),y0+15,at(1)]=MARB
    for i in(0,2,5,7):
        for j in(5,10): A[int(12+i*29/7),y0+j,at(1,21)]=C(430,'#c98a86')
    A[11:43,y0-1:y0+17,at(21,23)]=MARB
    for k in range(9):
        a0,b0=10+2*k-(k>0),44-2*k+(k>0)
        if k: a0,b0=11+2*k-1,43-2*k+1
        A[a0:b0,y0-1:y0+17,at(23+k)]=TILE[1]; A[a0:b0,y0+16,at(23+k)]=MARB
        if b0-a0>7: A[a0+3:b0-3,y0+16,at(23+k)]=BRONZE
    # the dome: seven rings of steps, then gilded
    T=np.where(q,36+27*np.sqrt(np.clip(1-(r/24)**2,0,1)),0); ring_=np.clip(np.floor((23.5-r)/1.6),0,7); T=np.where(r>12.3,37+27*np.sqrt(np.clip(1-((23.5-ring_*1.6)/24.2)**2,0,1)),T+1); T=np.where(q,T,0); I=np.where(r<18,34+25*np.sqrt(np.clip(1-(r/18)**2,0,1)),34)
    for k,z in rise(34,T.max()): m=q&(z<T)&(z>=I)&(r>=3); A[m,k]=np.where(z>=T-2,np.where(r<12.3,GILT,TRAV2),np.where((z-34)%5<2,TRAV,TRAV2))[m]
    return A
px,py=put(pantheon(),385,636+18,G); ROOFS['Dach des Pantheons']=[px+2,px+52,py+2,py+52,U(G)+U(34)]; PANT=(px+27,py+27)
A=arr(9,9,60); put(obelisk(18,GRAN,1),385,682,G)
def hallbath(w,d,h,tone,wall=BR): # a smaller bath: three vaulted halls and a dome
    A=arr(w+2,d+2,h+30); M=np.zeros((w+2,d+2),bool); M[1:w+1,1:d+1]=True; Q=np.zeros_like(M); a=w//4; Q[4:a,8:d-8]=True; Q[w+2-a:w-2,8:d-8]=True; block(A,M&~Q,0,h-8,wall,win=False); hipmask(A,M&~Q,h-8,tone,0,cap=3); A[Q,0]=GRASS[0]
    for x0,x1 in((4,a),(w+2-a,w-2)): porticus(A,x0,x1,8,d-8,1,7,3,MARB,tone,back=False)
    m=np.zeros_like(M); m[a+2:w-a,d//2-7:d//2+7]=True; fill(A,m,h-8,h,wall); windows(A,m,h-6,BATHW,BATHW,4,5); hipmask(A,m,h,tone,1,gable='x'); x,y=np.meshgrid(np.arange(w+2)-w/2-.5,np.arange(d+2)-9,indexing='ij'); r=np.hypot(x,y); fill(A,r<8.5,0,h,wall); m=r<8.5; windows(A,m,4,BATHW,BATHW,4,h-10); dome(A,x,y,8.5,h,10,GILT); fx=M&~shrink(M); windows(A,M,4,BATHW,BATHW,6,6); return A
put(hallbath(60,42,26,TILE[2]),382,579,G); put(hallbath(62,42,26,TILE[0],TRAV),370,712,G); put(hallbath(54,40,24,TILE[4]),620,655,P['const']); put(hallbath(48,38,22,TILE[1]),505,130,P['dec'])
A=arr(34,102,30); porticus(A,1,33,1,101,1,10,6,TRAV,TILE[3]); put(A,432,640,G)
A=arr(30,42,60); put(temple(20,28,20,8,8,pod=5,back=False),430,713,G); put(column(58),441,744,G)
A=arr(12,12,16); A[1:11,1:11,at(0,2)]=TRAV; A[2:10,2:10,at(2,10)]=MARB; A[3:9,3:9,at(2,10)]=0; A[5:7,2,at(2,7)]=0; A[2:10,2:10,at(9)]=np.where(A[2:10,2:10,at(8)]>0,MARB2,0); A[5:7,5:7,at(2,4)]=MARB; A[5,5,at(4,6)]=FIRE; put(A,443,775,G); put(obelisk(26),434,764,G) 
# ---- the tombs of Augustus and Hadrian
A=arr(62,62,64); x,y=grid(62,62); r=np.hypot(x,y); fill(A,r<28,0,14,MARB2); fill(A,r<26,0,14,EARTH); fill(A,(r<28)&(r>=26),13,14,MARB); T=np.where(r<26,14+np.clip((26-r)*.9,0,10),0)
for k,z in rise(14,24): A[T>z,k]=GRASS[1]
fill(A,r<12,14,38,MARB); fill(A,r<12.8,36,38,TRAV); [A.__setitem__((r<12-z*1.4,U(38)+k),GRASS[1]) for k,z in rise(0,6)]; A[29:33,29:33,at(44,47)]=MARB; A[30:32,30:32,at(47,53)]=GOLD; A[29:33,30:32,at(50,52)]=GOLD; A[28:34,2:5,at(0,9)]=0; A[28:34,5,at(0,9)]=BRONZE; ax,ay=put(A,425,822,G)
for rr,n in((23,22),(16.5,15)):
    for k in range(n):
        t=2*math.pi*k/n; i,j=int(425+rr*math.cos(t)),int(822+rr*math.sin(t)); cypress(i,j,top(i,j),11)
for dx in(-9,9): put(obelisk(22),425+dx,791,G)
A=arr(76,76,90); x,y=grid(76,76); r=np.hypot(x,y); sq=(np.abs(x)<35)&(np.abs(y)<35); fill(A,sq,0,16,TRAV); fill(A,shrink(sq,2),1,15,BRICK[1]); fill(A,(np.abs(x)<36)&(np.abs(y)<36),15,17,MARB); arcade(A,3,73,3,73,0,15,7,3,9,1,DARK2,'snwe'); A[36:40,3:6,at(0,12)]=BRONZE
fill(A,r<27,17,44,TRAV); fill(A,(r>=26)&(r<28),42,44,MARB); u=(np.arctan2(y,x)*27)%6; fill(A,(r>=25.9)&(r<27.6)&(u<1.2),17,42,MARB); fill(A,r<25,44,46,GRASS[1]); fill(A,(np.abs(x)<8)&(np.abs(y)<8),44,64,TRAV); fill(A,(np.abs(x)<9)&(np.abs(y)<9),62,64,MARB); m=(np.abs(x)<8)&(np.abs(y)<8); windows(A,m,50,every=3,h=7)
quadriga(A,38,38,64); A[37:40,37:40,at(64,66)]=GOLD
for i in(4,71):
    for j in(4,71): A[i-1:i+2,j-1:j+2,at(17,20)]=MARB; A[i,j,at(20,26)]=GOLD
for i in range(12,68,8):
    for j in(4,71): A[i,j,at(17,22)]=MARB; A[j,i,at(17,22)]=MARB
put(A,250,812,G)
for k in range(20): t=2*math.pi*k/20; i,j=int(250+21*math.cos(t)),int(812+21*math.sin(t)); i-=2*(i%128==0); cypress(i,j,top(i,j),11)
# ---- the great baths
def thermae(w,d,h1,h2,kind): # y=0 is the south. kind c: Caracalla, a round hot hall, open for a look inside. d: Diocletian. t: Trajan
    pad=16; A=arr(w+4,d+pad+4,h2+34); x,y=np.meshgrid(np.arange(w+4)+.5-w/2-2,np.arange(d+pad+4)+.5-pad-2,indexing='ij'); M=(np.abs(x)<w/2)&(y>0)&(y<d); pal=[(np.abs(x-s*(w/2-19))<15)&(y>d*.24)&(y<d*.84) for s in(-1,1)]; na=(np.abs(x)<26)&(y>d-15)&(y<d-3); fr=(np.abs(x)<24)&(np.abs(y-d*.53)<11); r=np.hypot(x,y-2); ca=r<16; op=kind=='c'
    S=M&~pal[0]&~pal[1]&~na; e=S&~shrink(S); fill(A,S,0,h1,BRICK[1]); fill(A,e,0,h1,BR); fill(A,grow8(M),0,1,TRAV2); H1=S&~fr&~ca
    if kind!='c': hipmask(A,H1,h1,TILE[2 if kind=='d' else 0],0,cap=3)
    else: hipmask(A,H1,h1,TILE[1],0,cap=3)
    windows(A,M,5,BATHW,BATHW,5,h1-12); windows(A,M,h1-5,DARK,DARK,4,2)
    for p,s in zip(pal,(-1,1)):
        I,J=np.nonzero(p); x0,x1,y0,y1=I.min(),I.max()+1,J.min(),J.max()+1; A[p]=0; q=(np.floor(x/2)+np.floor(y/2))%2==0; A[p,0]=MARB; A[p&q,0]=BLACK if kind=='c' else GIALLO; porticus(A,x0,x1,y0,y1,1,12,5,GIALLO,TILE[2],back=False)
        for k in range(24): i,j=int(rng.integers(x0+6,x1-6)),int(rng.integers(y0+6,y1-6)); A[i,j,at(1,4)]=SKIN; A[i,j,at(4)]=ch(HAIR)
    A[na]=0; A[na,at(0,2)]=MARB2; A[shrink(na,1),at(1)]=POOL; A[shrink(na,1),0]=POOL
    for k in range(12): i,j=int(w/2+2+rng.integers(-22,22)),int(d+pad+2-rng.integers(5,13)); A[i,j,at(2)]=SKIN; A[i,j,at(3)]=ch(HAIR)
    for i in range(int(w/2-24),int(w/2+28),6): A[i,int(d+pad-14),at(2,h1-2)]=GRAN
    # the cold hall under three crossed vaults
    w1=fr&~shrink(fr,2); fill(A,fr,0,h2-14,0 if op else BRICK[1]); fill(A,w1,0,h2-14,BR); inn=fr&~w1; bx3=(x+24)%16-8; yf=y-d*.53
    if op:
        A[inn,0]=np.where((np.floor(x/2)+np.floor(y/2))%2==0,MARB,PORPH)[inn]; po=(np.abs(yf)<6)&(np.abs(x)<8); fill(A,po,0,1,POOL); A[(np.abs(yf)<4)&(np.abs(x)<18)&(np.abs(x)>11),0]=POOL2
        for i in(-22,-8,7,21):
            for j in(-9,8): a,b=int(w/2+2+i),int(pad+2+d*.53+j); A[a:a+1,b:b+1,at(1,h2-14)]=GIALLO; 
    r1=9.6; T1=np.sqrt(np.clip(11.2**2-yf**2,0,None)); T2=np.sqrt(np.clip(8.2**2-bx3**2,0,None))*1.3; T=(h2-14+1.35*np.maximum(T1,T2))*fr; In=np.maximum(np.where(np.abs(yf)<9,np.sqrt(np.clip(81-yf**2,0,None)),0),np.where(np.abs(bx3)<6.4,np.sqrt(np.clip(6.4**2-bx3**2,0,None))*1.3,0)); In=np.where(inn,h2-14+1.35*In,h2-14)
    if not op: In=np.full(In.shape,h2-14)
    for k,z in rise(h2-14,T.max()): m=fr&(z<T)&(z>=np.minimum(In,T-3)); A[m,k]=np.where(z>=T-1,TILE[3],np.where((yf<-10)|(yf>10),BR,TRAV))[m]
    f=fr&((np.abs(yf)>10))&(np.abs(bx3)<5); fill(A,f,h1+3,h2-14+4,BATHW)
    # the hot hall
    if kind in'ct':
        hh=h2-8; wl=ca&(r>=13); fill(A,ca,0,hh,0 if op else BRICK[1]); fill(A,wl,0,hh,BR); a=np.arctan2(x,-(y-2))*16; u=(a+50)%7-3.5
        if op:
            A[r<13,0]=np.where((np.floor(r)%4<2),MARB,GIALLO)[r<13]; A[r<6,0]=POOL2; fill(A,(r>=6)&(r<7),0,2,MARB2); fill(A,(r>=6)&(r<7),1,2,MARB)
            for i in(-14,-5,3,13,16): A[int(w/2+2+i),int(pad+2+d*.53+(i%3)-1),at(1)]=SKIN; A[int(w/2+2+i),int(pad+2+d*.53+(i%3)-1),at(2)]=HAIR[i%2]
            for k in range(6): t=k*1.05; A[int(w/2+2+3.5*math.cos(t)),int(pad+4+3.5*math.sin(t)),at(1)]=SKIN
        g=wl&(np.abs(u)<2)&(r>=14.7)&(y<12); fill(A,g,3,h1-3,BATHW); fill(A,g,h1+2,hh-4,BATHW); fill(A,(r>=15)&(r<17)&(y<8),hh-1,hh,TRAV); q=r<16; T=np.where(q,hh+1+17*np.sqrt(np.clip(1-(r/16.2)**2,0,1)),0); I=np.where(r<13,hh+14*np.sqrt(np.clip(1-(r/13)**2,0,1)),hh) if op else np.full(T.shape,hh)
        for k,z in rise(hh,T.max()): m=q&(z<T)&(z>=np.minimum(I,T-2))&((r>=2) if op else q); A[m,k]=np.where(z>=T-1,TILE[4],BR)[m]
    else:
        q=(np.abs(x)<16)&(y>-10)&(y<22); hh=h1+12; fill(A,q,0,hh,BR); m=q; windows(A,q,4,BATHW,BATHW,5,h1-6); windows(A,q,h1+2,BATHW,BATHW,5,7); hipmask(A,q,hh,TILE[1],1,gable='x')
    return A,(x,y)
CX=757; A,_=thermae(130,70,26,48,'c'); Z=P['carac']; tx,ty=put(A,CX,112,Z); ROOFS['Dach der Caracalla-Thermen']=[CX-25,CX+25,ty+2,ty+18+50,U(Z)+U(26)]; CAR=(CX,ty+20,ty+18+37)
def enclosure(x0,x1,y0,y1,z,h,exe=None,tone=TILE[0],gate='n',ew=False):
    w,d=x1-x0,y1-y0; A=arr(w+2,d+2,h+24); porticus(A,1,w+1,1,d+1,0,h,5,TRAV,tone,wall=BR); m=w//2+1
    if gate=='n': A[m-4:m+4,d-5:d+1,at(0,h-2)]=0
    else: A[m-4:m+4,1:6,at(0,h-2)]=0
    put(A,(x0+x1)//2,(y0+y1)//2,z,over=False)
enclosure(672,842,41,180,Z,10)
def exedra(cx,cy,r,h,z,face): # a half round hall. face: where it is open
    A=arr(2*r+4,2*r+4,h+14); x,y=grid(2*r+4,2*r+4); q=np.hypot(x,y); o={'n':y,'s':-y,'e':x,'w':-x}[face]; m=(q<r)&(q>=r-4)&(o<3); fill(A,m,0,h,BR); fill(A,(q<r-4)&(o<3),0,1,MARB2); fill(A,m&(q<r-3),0,h,TRAV); hipmask(A,m,h,TILE[0],0); th=np.arctan2(y,x)*r; fill(A,m&(q>=r-1.2)&((th%5)<2),2,h-3,DARK2); put(A,cx,cy,z)
exedra(676,112,18,14,Z,'e'); exedra(838,112,18,14,Z,'w')
A=arr(70,18,24)
for k in range(8): A[1:69,2+k:16,at(k*1,k+2)]=TRAV if k%2 else TRAV2
A[1:69,12:17,at(0,14)]=BR; arcade(A,1,69,12,17,8,6,6,4,5,1,DARK2,'s'); put(np.rot90(A,2),757,52,Z)
A,_=thermae(150,80,28,50,'d'); Z=P['dio']; put(A,770,772,Z); enclosure(676,864,692,856,Z,10,gate='n'); exedra(770,698,22,16,Z,'n')
for dx in(-88,88): A=arr(24,24,44); x,y=grid(24,24); r=np.hypot(x,y); fill(A,r<10,0,20,BR); m=r<10; windows(A,m,8,BATHW,BATHW,4,6); fill(A,r<11,19,20,TRAV); dome(A,x,y,10.5,20,14,TILE[2]); put(A,770+dx,704,Z)
A,_=thermae(110,62,24,42,'t'); Z=P['ttra']; put(A,830,594,Z); enclosure(760,900,531,650,Z,10,gate='s')
# ---- Castra, Serapis, Claudius, Lateran, Amphitheatrum Castrense
Z=P['castra']
for i,x0 in enumerate(range(890,972,13)):
    for y0 in(736,796):
        A=arr(11,50,24); M=np.zeros((11,50),bool); M[1:10,1:49]=True; block(A,M,0,9,STUC[(i+y0)%3],lit=.05 if i%2 else .3,storey=9); hipmask(A,M,9,TILE[(i*2+y0)%5],1,gable='y'); put(A,x0+5,y0+25-4,Z)
put(temple(12,14,12,4,5,pod=3),932,852,Z) if not occ is None and 0 else None
put(temple(32,30,22,10,8,pod=6,col=GRAN,roof=GILT,back=False),590,716,P['sera'])
A=arr(72,46,10); put(temple(20,28,18,6,8,pod=5),820,346,P['claud']); 
for a in range(790,852,9):
    for b in(328,362):
        if abs(a-820)>14: cypress(a,b,P['claud'],12)
def lateran():
    A=arr(68,34,50); y0=3; M=np.zeros((68,34),bool); M[2:64,3:31]=True; a=M.copy(); block(A,M,0,12,BR,storey=12,lit=0); windows(A,M,4,BATHW,BATHW,4,5); T=inset(M,9); [A[:,:,at(12+k)].__setitem__(T>k*2,TILE[0]) for k in range(5)]; N=np.zeros_like(M); N[6:64,11:23]=True; fill(A,N,12,26,BR); windows(A,N,18,BATHW,BATHW,4,5); hipmask(A,N,26,TILE[2],1,gable='x'); x,y=np.meshgrid(np.arange(68)+.5-7,np.arange(34)+.5-17,indexing='ij'); r=np.hypot(x,y); m=(r<7); fill(A,m,0,22,BR); dome(A,x,y,7,22,7,TILE[1]); A[65,16:18,at(0,2)]=TRAV; A[63,15:19,at(0,9)]=BRONZE; A[60:62,17,at(33,36)]=0; return A
put(lateran(),930,268,P['lat'])
q=win(978,330,22,20); x,y=X[q]-978,Y[q]-330; d=ell(x,y,18,16); di=-ell(x,y,10,8); M=(d>=0)&(di>=0); cavea(q,M,d,arclen(x,y,18,16),di/np.maximum(d+di,1e-6),3,14,5,(11,9),2,wall=BR,p=.05,statues=False,topc=False); fill(V[q],di<0,G-1,G,SAND)
# ---- by the river and in the south
put(rotunda(7,14,18,2,roof=TILE[2]),351,331,G); put(temple(10,14,12,4,6,pod=5,peri=False,roof=TILE[1]),351,353,G)
A=arr(16,16,30); A[2:14,2:14,at(0,22)]=MARB2; A[5:11,:,at(0,11)]=0; A[:,5:11,at(0,11)]=0; A[1:15,1:15,at(21)]=TRAV; m=np.zeros((16,16),bool); m[3:13,3:13]=True; hipmask(A,m,22,TILE[0],0); put(A,425,335,G)
for k in range(4): # the store house at the harbour
    A=arr(82,10,34); M=np.zeros((82,10),bool); M[1:81,1:9]=True; h=10+k*2; block(A,M,0,h,TUFF,lit=.1,storey=h); arcade(A,1,81,1,9,0,h,5,3,h-2,1,DARK2,'s' if k==0 else 'n' if k==3 else ''); hipmask(A,M,h,TILE[1+k%2],0,gable='x'); put(A,305,138+k*8,G)
q=win(305,80,34,26); x,y=X[q]-305,Y[q]-80; T=np.clip((1-(x/31)**2-(y/23)**2)*1.7,0,1); T=(np.floor(T*7)*3).astype(int); c=pick(noise(5,1)[q]*.4+cell(2,9)[q]*.6,SHERD)
for k,z in rise(0,T.max()): V[q][T>z,U(G)+k]=c[T>z]
A=arr(26,26,56); x,y=grid(26,26); m=np.maximum(np.abs(x),np.abs(y))
for k,z in rise(0,44): A[m<12.2*(1-z/44)+.1,k]=MARB if int(z)%9 else MARB2
A[12:14,0:3,at(0,5)]=DARK; put(A,392,44,G)
put(temple(20,30,18,8,9,pod=4),450,140,P['dian'])
# ---- outside: circus of Nero, the building site of Saint Peter
A,xx,yy,d,s,t,M,r=stadium(0,0,142,18,11,0,0,0); fill(A,(d>=0)&(xx>=0)&(xx<142),0,G,SAND); with_array(A,lambda:cavea((slice(None),slice(None)),M,d,s,t,3,9,5,(9,),2,wall=BR,p=.02,statues=False,topc=False)); n=A.shape[1]//2; A[34:120,n-1:n+1,at(G,G+2)]=MARB2; put(A,95,795,0); put(obelisk(30),95,795,G+2)
def site(): # five aisles, half finished
    A=arr(84,46,50); A[1:83,1:45,at(0,2)]=TRAV2
    for k,y in enumerate((3,11,19,27,35,42)): 
        for x in range(2,82): h=int((22 if 1<k<4 else 12)*min(1,1.25-x/82*(1.1 if k%2 else .8)))+int(rng.integers(2)); A[x,y,at(2,2+max(1,h))]=BR if k in(0,5) or x%4 else MARB
    x,y=np.meshgrid(np.arange(84)-6,np.arange(46)-22.5,indexing='ij'); r=np.hypot(x,y); fill(A,(r<8)&(r>=6)&(x<0),2,24,BR)
    for x in range(20,80,8): # scaffolds
        for y in(1,44): A[x,y,at(2,22)]=WOOD; 
    for z in(9,16): A[20:77,1:3,at(z)]=WOOD2; A[20:77,43:45,at(z)]=WOOD2
    A[60:64,20:24,at(2,4)]=WOOD; A[61:63,21:23,at(4,34)]=WOOD2; A[52:66,21:23,at(34,36)]=WOOD; A[52,21:23,at(28,34)]=DARK2; A[51:54,20:24,at(24,28)]=MARB2 # crane
    x,z=np.meshgrid(np.arange(84)-66.5,(np.arange(U(50))+.5)*.4-5,indexing='ij'); w=np.hypot(x,z); A[:,24][(w<3.6)&(w>2.4)&(z>-4)]=WOOD; A[66:68,24,at(2,18)]=WOOD2; A[64:70,24:26,at(9,11)]=WOOD; return A
put(site(),75,854,P['peter'])
lot()
