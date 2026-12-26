# pictures of house.raw without the app: from above, from four sides, and two cuts. python3 look.py, in the work folder
import numpy as np,json,os,re,sys; from PIL import Image
m=json.load(open('house.json')); NX,NY,NZ=m['dim']; T={int(a):[int(b[i:i+2],16) for i in(0,2,4)] for a,b in re.findall(r"\[(\d+), '\w+', 0x([0-9a-f]{6})",open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../../src/engine/ldraw/colors.ts')).read())}
def rgb(p):
    c=np.array(T[p['color']],float); g=p.get('glow',0)
    return c*(1-g)+np.array([int(p['glowColor'][i:i+2],16) for i in(1,3,5)])*g if g and 'glowColor' in p else c
P=np.array([[0,0,0]]+[rgb(p) for p in m['pal'][1:]]); V=np.fromfile('house.raw',np.uint8).reshape(NZ,NY,NX).transpose(2,1,0)
def view(A):                                       # A: across, up, depth
    f=A>0; d=f.argmax(2); a=f.any(2); c=np.take_along_axis(A,d[:,:,None],2)[:,:,0]; dd=d.astype(float); g=1-.5*np.clip((np.abs(np.gradient(dd,axis=1))+np.abs(np.gradient(dd,axis=0)))/8,0,1); im=P[c]*g[...,None]*(1-.4*(d/max(1,d.max())))[...,None]; im[~a]=(120,170,210); return im.transpose(1,0,2)[::-1]
def save(n,im,sx,sy): Image.fromarray(im.clip(0,255).astype(np.uint8)).resize((int(im.shape[1]*sx),int(im.shape[0]*sy)),1).save(n)
save('top.png',view(V[:,:,::-1]),1.6,1.6); save('west.png',view(V.transpose(1,2,0)[::-1]),2,.8); save('east.png',view(V.transpose(1,2,0)[:,:,::-1]),2,.8); save('south.png',view(V.transpose(0,2,1)),2.4,.96)
j=int((-3-(-149.4))*2.5); save('cut.png',view(V[:,j:].transpose(0,2,1)),3.4,1.36); save('hall.png',view(V[280:,200:530,:m['cut']][:,:,::-1]),4,4)
