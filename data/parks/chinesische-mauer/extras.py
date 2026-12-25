# A golden Chinese dragon (flies to the left, -x) and a junk with battened sails.
# Layers are 0.4 cells high; U turns a level that was drawn in half cells into layers.
import numpy as np, json, math
U=lambda h:int(math.floor(h*1.25+.5))
PAL=[None]; out={}
def C(c,light=None,glow=0): # LDraw code, colour of the light, how bright
    k=dict(color=c)
    if glow:k['glow']=glow; k['glowColor']=light
    if k not in PAL:PAL.append(k)
    return PAL.index(k)
GOLD=C(191,'#f2b632',.45); GOLD2=C(180,'#e09a24',.35); BELLY=C(18,'#ffe08a',.5); RED=C(123,'#e0382c',.5); GREEN=C(11,'#2fa37a',.35); EYE=C(15,'#ffffff',1); BLACK=C(0); PEARL=C(313,'#bfefff',1); HORN=C(15,'#fff3cf',.4)
WD=[C(86),C(422),C(70)]; SAIL=C(508); SAIL2=C(128); BAT=C(19); RD=C(4); LAMP=C(18,'#ffd684',.95)
def dragon():
    NX,NY,NZ=126,44,90; V=np.zeros((NX,NY,NZ),np.uint8); x,y,z=np.meshgrid(np.arange(NX)+.5,np.arange(NY)+.5,(np.arange(NZ)+.5)*.4,indexing='ij'); cy=22
    t=np.linspace(0,1,260); px=22+98*t; pz=17+7.5*np.sin(t*2*np.pi*1.9+1.9)*(1-.25*t)+3*(1-t); py=cy+5*np.sin(t*2*np.pi*1.4+.4)*np.minimum(1,t*4); pr=np.interp(t,[0,.08,.3,.7,1],[3.1,3.6,4.2,3.1,.9])
    best=np.full(V.shape,1e9); idx=np.zeros(V.shape,int)
    for k in range(260):
        r=np.sqrt((x-px[k])**2+(y-py[k])**2+(z-pz[k])**2)/pr[k]; m=r<best; best[m]=r[m]; idx[m]=k
    body=best<1; dz=(z-pz[idx])/pr[idx]; seg=(idx//5)%2; V[body]=np.where(dz<-.45,BELLY,np.where(seg,GOLD,GOLD2))[body]
    crest=(np.abs(y-py[idx])<1)&(z>pz[idx])&(z<pz[idx]+pr[idx]+1.6)&~body&(best<1.75)&((idx//4)%3<2); V[crest]=RED
    for k in(52,60,150,158): # legs with claws
        for s in(-1,1):
            a,b,c=px[k],py[k]+s*pr[k]*.8,pz[k]
            for q in np.linspace(0,1,16): m=(np.abs(x-a+3*q)<1.1)&(np.abs(y-b-s*3*q)<1.1)&(np.abs(z-c+7*q)<.8); V[m]=GOLD2
            m=(np.abs(x-a+4)<2)&(np.abs(y-b-s*3)<1.6)&(np.abs(z-c+7.3)<.6); V[m]=HORN
    hx,hz=17,pz[0]+1; head=(((x-hx)/6)**2+((y-cy-1)/4.4)**2+((z-hz)/4)**2<1); snout=(np.abs(x-9)<6.5)&(np.abs(y-cy-1)<3)&(z>hz-1.2)&(z<hz+1.6); jaw=(np.abs(x-10)<5)&(np.abs(y-cy-1)<2.6)&(z>hz-4)&(z<hz-2.4); link=(np.abs(x-14.5)<2.2)&(np.abs(y-cy-1)<2.6)&(z>hz-4)&(z<hz); V[jaw|link]=GOLD2; V[head|snout]=GOLD; V[(np.abs(x-9)<4)&(np.abs(y-cy-1)<1.6)&(z>=hz-2.6)&(z<hz-1.2)]=RED
    for s in(-1,1):
        c=cy+1+s*2.6; V[(np.abs(x-14)<1.6)&(np.abs(y-c)<1.4)&(z>hz+2)&(z<hz+4.6)]=EYE; V[(x>12.4)&(x<13.6)&(np.abs(y-c)<.9)&(z>hz+2.6)&(z<hz+4)]=BLACK; V[(np.abs(x-4.5)<1.3)&(np.abs(y-cy-1-s*1.8)<1)&(z>=hz+1)&(z<hz+2.6)]=RED
        for q in np.linspace(0,1,20): V[(np.abs(x-19-7*q)<1)&(np.abs(y-c-s*1.5*q)<.9)&(np.abs(z-hz-3.4-5.5*q)<.8)]=HORN; V[(np.abs(x-6-10*q)<.9)&(np.abs(y-c-s*(1+5*q))<.9)&(np.abs(z-hz+.4+2.2*np.sin(q*4))<.6)]=GREEN
    mane=(((x-22)/4.2)**2+((y-cy-1)/6.4)**2+((z-hz-.3)/5.6)**2<1)&~head&(best>.92); V[mane]=np.where((np.floor(y+z)%3)<1,GREEN,RED)[mane]
    tail=(np.abs(x-119)<4.5)&(np.abs(y-py[-1])<1.2)&(np.abs(z-pz[-1])<1+(x-114)*.45); V[tail&~body]=RED
    for s in(0,): V[((x-3)**2+(y-cy-1)**2+(z-hz+7)**2)<9]=PEARL; V[(np.abs(x-6.5)<1)&(np.abs(y-cy-1)<1)&(z>hz-7)&(z<hz-3)]=GREEN; V[(x>4)&(x<7.5)&(np.abs(y-cy-1)<1)&(np.abs(z-hz+6.7)<.5)]=PEARL
    z0=int(np.nonzero(V.any((0,1)))[0].min()); V=np.concatenate([V[:,:,z0:],np.zeros((NX,NY,z0),np.uint8)],2) # it stands on its lowest claw and hangs together from there
    return V
def ship():
    NX,NY,NZ=60,26,80; V=np.zeros((NX,NY,NZ),np.uint8); cy=13
    for i in range(4,56):
        t=(i-29.5)/26; hw=7*max(.25,1-abs(t)**3.2)**.6; up=U(int(8+7*max(0,t)**2+4*max(0,-t)**3))
        for j in range(NY):
            a=abs(j+.5-cy)
            if a>=hw: continue
            for k in range(up):
                if a>=hw*min(1,.5+.14*.8*k): continue
                rim=a>=hw-1.3 or abs(t)>.92
                if k>=8 and not rim: continue
                V[i,j,k]=RD if k==up-1 else BAT if k==up-3 else WD[(k//3)%3]
    V[42:53,8:18,8:20]=WD[1]; V[43:52,9:17,8:19]=0; V[44:46,8,11:15]=LAMP; V[49:51,8,11:15]=LAMP; V[44:46,17,11:15]=LAMP; V[41:54,7:19,20:22]=RD; V[43:52,9:17,22]=RD # eaves of two layers, or their edge would hang on nothing
    for mx,h,w in((14,40,9),(29,58,13),(46,46,8)):
        z0=22 if mx==46 else 6; V[mx,cy,z0:U(h)]=WD[0]; bars={U(6*n) for n in range(12)}
        for k in range(20 if mx<40 else 28,U(h-2)):
            o=k*.8; q=(o-16)/(h-18); a,b=int(w*(.55-.25*q)),int(w*(1-.35*q*q)); V[mx-a:mx+b,cy-1,k]=BAT if k in bars else SAIL if int(o/6)%2 else SAIL2
        V[mx+1:mx+6,cy,U(h-3):U(h)]=RD
    V[4:5,cy-1:cy+1,14:19]=LAMP
    return V
for n,V in(('dragon',dragon()),('ship',ship())): V.transpose(2,1,0).tofile(n+'.raw'); out[n]=list(V.shape)
json.dump(dict(pal=PAL,items=out),open('extras.json','w')); print(out)
