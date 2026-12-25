import numpy as np
from PIL import Image, ImageDraw
import re,os
RGB={int(a):[int(b[i:i+2],16) for i in(0,2,4)] for a,b in re.findall(r"\[(\d+), '\w+', 0x([0-9a-f]{6}),",open(os.path.dirname(os.path.abspath(__file__))+'/../../../src/engine/ldraw/colors.ts').read())}
def rgbs(PAL): # what shines is shown as its light
    l=lambda p:[int(p['glowColor'][i:i+2],16) for i in(1,3,5)] if p.get('glow',0)>=.5 else RGB[p['color']]
    return np.array([[24,28,40]]+[l(p) for p in PAL[1:]],float)
def topview(V,PAL,name,scale=1,x0=0,x1=None,y0=0,y1=None):
    A=V[x0:x1,y0:y1]; t=A.shape[2]-1-(A[:,:,::-1]>0).argmax(2); im=rgbs(PAL)[np.take_along_axis(A,t[:,:,None],2)[:,:,0]]; g=np.gradient(t.astype(float),axis=0)+np.gradient(t.astype(float),axis=1); im=im*np.clip(1-.05*g,.5,1.3)[...,None]
    im=Image.fromarray(np.clip(im.transpose(1,0,2)[::-1],0,255).astype(np.uint8)); im.resize((int(im.width*scale),int(im.height*scale)),Image.LANCZOS if scale<1 else Image.NEAREST).save(name)
def oblique(V,PAL,name,x0,x1,y0,y1,s=3,rot=0): # from the south (rot=1: from the east ...), from above
    A=np.rot90(V[x0:x1,y0:y1],-rot,(0,1)); n,m,h=A.shape; R=rgbs(PAL); H=m+h; im=np.zeros((n,H,3))
    for j in range(m-1,-1,-1): # y goes up by 1, z by 1 (0.4 cells, seen steeply)
        col=A[:,j]; op=col>0; f=np.zeros((n,h+1,3)); mk=np.zeros((n,h+1),bool); f[:,:h][op]=(R[col]*.8)[op]; mk[:,:h]=op
        up=np.zeros((n,h+1),bool); up[:,1:]=op&~np.pad(op,((0,0),(0,1)))[:,1:]; tp=np.zeros((n,h+1,3)); tp[:,1:]=R[col]*1.08; f[up]=tp[up]; mk|=up
        im[:,j:j+h+1][:, :H-j][mk[:, :H-j]]=f[:, :H-j][mk[:, :H-j]]
    Image.fromarray(np.clip(im.transpose(1,0,2)[::-1],0,255).astype(np.uint8)).resize((n*s,H*s),Image.NEAREST).save(name)
