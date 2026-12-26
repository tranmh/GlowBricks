# pictures of a volume without the app: python3 look.py <name>, in the work folder: from the front, the left, the right, above, and a cut through the middle seen from the right
import numpy as np,json,os,re,sys; from PIL import Image
n=sys.argv[1]; m=json.load(open(n+'.json')); NX,NY,NZ=m['dim']; T={int(a):[int(b[i:i+2],16) for i in(0,2,4)] for a,b in re.findall(r"\[(\d+), '\w+', 0x([0-9a-f]{6})",open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../../src/engine/ldraw/colors.ts')).read())}
def rgb(p):
    c=np.array(T[p['color']],float); g=p.get('glow',0)
    return c*(1-g)+np.array([int(p['glowColor'][i:i+2],16) for i in(1,3,5)])*g if g and 'glowColor' in p else c
P=np.array([[0,0,0]]+[rgb(p) for p in m['pal'][1:]]); V=np.fromfile(n+'.raw',np.uint8).reshape(NZ,NY,NX).transpose(2,1,0)
def view(A):                                       # A: across, up, depth
    f=A>0; d=f.argmax(2); a=f.any(2); c=np.take_along_axis(A,d[:,:,None],2)[:,:,0]; dd=d.astype(float); g=1-.45*np.clip((np.abs(np.gradient(dd,axis=1))+np.abs(np.gradient(dd,axis=0)))/8,0,1); im=P[c]*g[...,None]*(1-.3*(d/max(1,d.max())))[...,None]; im[~a]=(120,170,210); return im.transpose(1,0,2)[::-1]
k=float(sys.argv[2]) if len(sys.argv)>2 else 3
def save(q,A,flat=True): im=view(A); Image.fromarray(im.clip(0,255).astype(np.uint8)).resize((int(im.shape[1]*k),int(im.shape[0]*k*(.4 if flat else 1))),1).save(n+'-'+q+'.png')
save('front',V.transpose(0,2,1)); save('left',V.transpose(1,2,0)[::-1]); save('right',V.transpose(1,2,0)[:,:,::-1]); save('top',V[:,:,::-1],False); save('cut',V[:NX//2].transpose(1,2,0)[:,:,::-1])
