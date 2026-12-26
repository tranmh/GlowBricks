# The wooden horse (closed, and open with the Greeks climbing out) and a ship under sail. Drawn twice as fine, used at scale 0.5 (horse); the ship at scale 1.
# Layers are 0.4 cells high. The heights were first drawn in half cells: S turns such levels into layers. In horse() z is the middle of a layer in cells.
import numpy as np, json, math
PAL=[None]; out={}; U=lambda h:int(math.floor(h*1.25+.5)); O=[next(h for h in range(k+2) if U(h+1)>k) for k in range(200)]
def S(a,b): return slice(U(a),U(b))
def C(c,light=None,glow=0,fx=None): # LDraw code, colour of the light, how bright, effect
    k=dict(color=c)
    if glow:k['glow']=glow; k['glowColor']=light
    if fx:k['effect']=fx
    if k not in PAL:PAL.append(k)
    return PAL.index(k)
WD=[C(84),C(484),C(84),C(422)]; SEAM=C(70); DK=C(6); GOLD=C(191,'#f2b632',.3); RED=C(4); BLUE=C(1); WHITE=C(15); EYE=C(14,'#ffcf3a',1); LAMP=C(18,'#ffd684',.95); ROPE=C(19)
SK=C(371); BRZ=C(180,'#d9952f',.1); BLACK=C(0)
def horse(open_):
    NX,NY,NZ=36,60,130; x,y,z=np.meshgrid(np.arange(NX)+.5,np.arange(NY)+.5,(np.arange(NZ)+.5)*.4+1e-4,indexing='ij'); V=np.zeros((NX,NY,NZ),np.uint8); cx=18
    def cap(a,b,r0,r1,sx=1.):
        a,b=np.array(a,float),np.array(b,float); d=b-a; t=np.clip(((x-a[0])*d[0]+(y-a[1])*d[1]+(z-a[2])*d[2])/(d@d),0,1); return np.sqrt(((x-a[0]-t*d[0])/sx)**2+(y-a[1]-t*d[1])**2+(z-a[2]-t*d[2])**2)<r0+(r1-r0)*t
    body=((x-cx)/8.2)**2+((y-34)/16.5)**2+((z-29)/8.8)**2<1; chest=((x-cx)/7.4)**2+((y-23)/8)**2+((z-30)/9)**2<1; neck=cap((cx,22,33),(cx,13,45),6.6,4.0,.85); head=cap((cx,13.5,46),(cx,4.5,39.5),3.9,2.4,.85); legs=np.zeros_like(body)
    for sx in(-1,1):
        for ya,yk in((22,21),(45,47)): legs|=cap((cx+sx*5,ya,26),(cx+sx*5,yk,14),3.6,2.3)|cap((cx+sx*5,yk,14),(cx+sx*5,ya,6),2.3,2.0)|((np.abs(x-cx-sx*5)<2.5)&(np.abs(y-ya)<2.5)&(z<8)&(z>4.5))
    m=body|chest|neck|head|legs; h=(np.floor(y/7+np.floor(z/2)%2*.5).astype(int)*7+np.floor(z/2).astype(int)*3)%4; V[m]=np.asarray(WD,np.uint8)[h][m]; V[m&((np.floor(z*2.5)%5)==0)]=SEAM
    band=lambda q,c:V.__setitem__(m&q,c)
    band((body|chest)&(np.abs(y-34)<1.2)&(z>18),RED); band((body|chest)&(np.abs(y-34)>=1.2)&(np.abs(y-34)<2.2)&(z>18),GOLD); band((np.abs(y-46)<.9)&body&(z>18),GOLD); band(legs&(z<8),DK); band(legs&(z>9)&(z<11),GOLD)
    band(head&(np.abs((y-4.5)*.55+(z-39.5)*.0-2.6)<.5),RED); mane=cap((cx,27,39),(cx,17,50),2.6,2.2)&(np.abs(x-cx)<1)|cap((cx,17,50),(cx,11,50.5),2.2,1.2)&(np.abs(x-cx)<1); V[mane&~head]=np.where(np.floor(y+z)%4<2,RED,GOLD)[mane&~head]
    for sx in(-1,1): e=cap((cx+sx*2.2,13.5,48),(cx+sx*2.8,13,51.3),1.3,.7); V[e]=WD[0]; V[(np.abs(x-cx-sx*3.2)<1.1)&(np.abs(y-9.5)<1.1)&(np.abs(z-44)<.8)&m]=EYE; V[(np.abs(x-cx-sx*1.5)<.6)&(y<4.2)&(np.abs(z-39.5)<.6)&m]=DK
    tail=cap((cx,49,33),(cx,54,27),1.7,2.2)|cap((cx,54,27),(cx,55,15),2.2,1.2); V[tail&~body]=np.where(np.floor(z)%3<1,GOLD,RED)[tail&~body]
    # the cart
    V[(np.abs(x-cx)<9)&(y>12)&(y<54)&(z>=2.5)&(z<4.5)]=SEAM; q=(np.abs(x-cx)<9)&(y>12)&(y<54)&(z>=3.5)&(z<4.5); V[q]=np.asarray(WD,np.uint8)[(np.floor(y/2)%4).astype(int)][q]; V[(np.abs(x-cx)<9)&(np.abs(x-cx)>=8)&(y>12)&(y<54)&(z>=4)&(z<5)]=GOLD
    for yc in(19,47):
        V[(np.abs(x-cx)<12)&(np.hypot(y-yc,z-3.5)<1.2)]=DK; r=np.hypot(y-yc,z-4); w=(np.abs(x-cx)>=9)&(np.abs(x-cx)<11); V[w&(r<4.05)]=DK; V[w&(r<3)]=WD[0]; V[w&(r<1.2)]=GOLD
    if open_:
        cav=((x-cx)/6.4)**2+((y-34)/13)**2+((z-29)/6.8)**2<1; V[cav]=0; fl=cav&(z<24.6); V[fl]=SEAM; V[(((x-cx)/6.4)**2+((y-34)/13)**2+((z-29)/6.8)**2<1)&(z>34.6)]=LAMP
        V[cav&(x<cx-3.5)&(z>=24.6)&(z<33)]=LAMP; hatch=(x>cx+3)&(np.abs(y-34)<4.5)&(z>24.5)&(z<34)&(body|chest); V[hatch]=0; fr=(x>cx+3)&(np.abs(y-34)<5.5)&(z>23.5)&(z<35)&body&~hatch; V[fr&(V>0)]=GOLD
        def man(a,b,k,c=BLUE): # two cells wide, nine half cells high
            V[a:a+2,b:b+2,S(k,k+5)]=c; V[a:a+2,b:b+2,S(k+5,k+7)]=SK; V[a:a+2,b:b+2,S(k+7,k+8)]=BRZ; V[a:a+2,b,S(k+8,k+9)]=RED
        V[(np.abs(x-cx-8.2)<1.2)&(np.abs(y-34)<4.5)&(z>=23.5)&(z<24.5)]=WD[2]
        lx=cx+10  # a rope ladder down to the ground
        V[lx:lx+1,32,S(0,50)]=ROPE; V[lx:lx+1,35,S(0,50)]=ROPE
        for k in range(3,50,4): V[lx:lx+1,32:36,U(k)]=WD[2]
        V[cx+6:lx+1,32:36,S(49,50)]=WD[2]
        for b in(27,30,38,41): man(cx-1,b,49)
        man(cx+5,33,50); 
        for a,b,c in((lx+3,29,BLUE),(lx+3,40,RED),(lx+5,34,BLUE)): man(a,b,0,c)
    return V
def ship():
    NX,NY,NZ=30,56,75; V=np.zeros((NX,NY,NZ),np.uint8); cx,cy,ln=15,28,24
    for j in range(-ln,ln+1):
        t=j/ln; hw=5.6*max(0,1-abs(t)**2.6)**.7; up=int(7+9*abs(t)**5+2*abs(t)**2)
        for i in range(-6,6):
            a=abs(i+.5)
            if a>=max(hw,1): continue
            for q in range(U(up)): # layers; k is the half cell in which one lies
                k=O[q]
                if a>=max(hw,1)*min(1,.55+.15*max(0,(q+.5)*.8-.5)): continue
                rim=a>=max(hw,1)-1.2 or abs(t)>.93
                if k>=4 and not rim: continue
                V[cx+i,cy+j,q]=RED if t<-.78 and k>1 else GOLD if k==up-1 and abs(t)>.8 else WD[j%4] if k==3 and not rim else RED if k==up-2 and up<9 else BLACK
    for sx in(-1,1): V[cx+sx*3-(sx<0):cx+sx*3+(sx>0)+(sx<0),cy-20,S(8,10)]=0
    V[cx-1:cx+1,cy-ln-1,S(8,18)]=RED; V[cx-1:cx+1,cy+ln+1,S(8,22)]=GOLD; V[cx,cy,S(4,46)]=WD[1]; V[cx-12:cx+13,cy,S(42,44)]=WD[3]
    for q in range(U(16),U(46)): # the sail bellies forward, with stripes and a round emblem
        k=(q+.5)*.8-.5; b=round(3.4*np.sin(max(0,k-16)/30*np.pi))
        for i in range(-11,12):
            d=np.hypot(i,(k-31)/2); y0=cy-1-b; V[cx+i,y0-1:y0+1,q]=GOLD if d<4 and d>2.6 or d<1.1 else RED if d<4.6 or (abs(i)//3)%2 else WHITE
    for s in(-1,1): 
        for y0 in range(cy-16,cy+18,4):
            for q in range(5): xx=cx+s*(6+q)-(s<0); V[xx:xx+1,y0,S(max(0,4-q),max(0,4-q)+2)]=WD[2]
            x=cx+s*3-(s<0); V[x,y0,5:8]=BLUE; V[x,y0,8]=SK; V[x,y0,9]=BRZ # layers
    return V
for n,V in(('horse',horse(False)),('horseOpen',horse(True)),('ship',ship())): V.transpose(2,1,0).tofile(n+'.raw'); out[n]=list(V.shape)
json.dump(dict(pal=PAL,items=out),open('extras.json','w')); print(out)
