# Quick picture of the voxels from a camera of the story, long before there are bricks: python3 shot.py name x,y,z yaw pitch distance [w h]
import sys,json,math,numpy as np
from PIL import Image
def shot(V,PAL,name,target,yaw,pitch,dist,w=640,h=360,fov=40,night=False):
    n=V.shape; R=np.array([[0,0,0]]+[[int(p['color'][i:i+2],16) for i in(1,3,5)] for p in PAL[1:]],np.float32); glow=np.array([0]+[p.get('glow',0) for p in PAL[1:]],np.float32)
    ya,pi=math.radians(yaw),math.radians(pitch); t=np.array([target[0],target[1],target[2]/2.]); eye=t+dist*np.array([math.cos(pi)*math.sin(ya),-math.cos(pi)*math.cos(ya),math.sin(pi)]); f=(t-eye)/dist; r=np.array([math.cos(ya),math.sin(ya),0]); u=np.cross(r,f)
    s=math.tan(math.radians(fov/2)); a,b=np.meshgrid((np.arange(w)+.5-w/2)/(h/2)*s,-(np.arange(h)+.5-h/2)/(h/2)*s); D=(f+a[...,None]*r+b[...,None]*u).reshape(-1,3); D/=np.linalg.norm(D,axis=1)[:,None]
    hi=np.array([n[0],n[1],n[2]/2.]); D=np.where(abs(D)<1e-9,1e-9,D); t0,t1=(0-eye)/D,(hi-eye)/D; near=np.maximum(np.minimum(t0,t1).max(1),0); far=np.maximum(t0,t1).min(1); img=np.zeros((len(D),3),np.float32); g=np.clip(b.reshape(-1,1)/s*.5+.5,0,1); img[:]=np.array([200,212,222])*(1-g)+np.array([150,180,210])*g
    if night: img*=.12
    act=np.nonzero(far>near)[0]; T=near[act]+1e-3; d2=D*[1,1,2]; e2=eye*[1,1,2]; W=V.reshape(-1); ny,nz=n[1],n[2]; last=np.zeros(len(D),np.int8)
    while len(act):
        d=d2[act]; p=e2+d*T[:,None]; c=np.floor(p).astype(np.int64); ok=(c>=0).all(1)&(c<n).all(1)&(T<far[act]); act,T,p,c,d=act[ok],T[ok],p[ok],c[ok],d[ok]
        if not len(act): break
        v=W[(c[:,0]*ny+c[:,1])*nz+c[:,2]]; hit=v>0
        if hit.any():
            q=act[hit]; ax=last[q]; sh=np.where(ax==2,1.08,np.where(ax==1,.86,.7)); sh=sh*(.93+.14*((c[hit]*[3,5,7]).sum(1)%4)/3); 
            if night: sh=sh*.2+glow[v[hit]]
            img[q]=R[v[hit]]*sh[:,None]
        k=~hit; act,T,p,c,d=act[k],T[k],p[k],c[k],d[k]; b_=np.where(d>0,c+1-p,c-p)/d; ax=b_.argmin(1); T=T+b_[np.arange(len(b_)),ax]+1e-4; last[act]=ax
    Image.fromarray(np.clip(img,0,255).astype(np.uint8).reshape(h,w,3)).save(name)
if __name__=='__main__':
    V=np.load('v.npy'); V=np.ascontiguousarray(V); PAL=json.load(open('meta.json'))['pal']
    for a in sys.argv[1:]: # name:x,y,z:yaw:pitch:distance[:n]
        n,t,y,p,d,*r=a.split(':'); shot(V,PAL,f'shots/v-{n}.png',list(map(float,t.split(','))),float(y),float(p),float(d),night=bool(r))
