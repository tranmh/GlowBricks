# Eyes, brows, mouth and glasses, the same simple way for both figures. hy: where the middle of the head is; he, hm: height of eyes and mouth
from plan import *
WHITE=C(15); BLACK=C(0); GLINT=WHITE; PUPIL=C(308); e1=1/SF
def face(w,cx,hy,he,hm,ex,wide,iris,brow,brow_h,lip,lip2,smile,cheek,ew=.0135,eh=.0066):    # eyes, brows, mouth: only colours in the skin of the front. he, hm: height of eyes and mouth
    x=w.X-cx; ax=np.abs(x); f=(w.Y<hy-.02)&(w.V>0); H=w.H
    k=((ax-ex)/ew)**2+((H-he)/(eh*(1-.35*np.clip((ax-ex)/ew,-1,1)**2)))**2
    if cheek: w.put(f&(((ax-ex*1.35)/.0095)**2+((H-(he+hm)/2+.006)/.0075)**2<1),cheek)
    w.put(f&(k<1),WHITE); w.put(f&(k<1.05)&(np.hypot(ax-ex,(H-he-.0005))<.0062),iris); w.put(f&(np.hypot(ax-ex,(H-he-.0005))<.0034),PUPIL); w.put(f&(np.abs(x-np.sign(x)*ex+.0025)<.0026)&(np.abs(H-he-.0030)<.0014),GLINT)
    w.put(f&(np.abs(ax-ex)<ew*1.12)&(np.abs(H-he-eh*(1.12-.55*((ax-ex)/ew)**2))<.0019),brow); w.put(f&(np.abs(ax-ex-.002)<.019)&(np.abs(H-brow_h+.10*(ax-ex-.004)**2*60)<.0026),brow)
    l=hm+smile*(x/wide)**2; w.put(f&(ax<wide)&(H<l+.0052*(1-(x/wide)**2)+.001)&(H>l-.0070*(1-(x/wide)**2)-.0005),lip); w.put(f&(ax<wide*1.12)&(np.abs(H-l)<.0014),lip2)
# ---------------------------------------------------------------- glasses
def glasses_at(v,cx,hy,he,ex,lw,lh,front,thick,side,back,col,wrap=3.2,p=3.6):    # ex: middle of a lens, lw, lh: half its size; front: how far before the middle of the head; side: half width of the head at the ears
    w=v.sub((cx-ex-lw-.02,hy-front-.012,he-lh-.012),(cx+ex+lw+.02,hy+back,he+lh+.012)); ax=np.abs(w.X-cx); yf=hy-front+wrap*ax**2; a,b=(ax-ex)/lw,(w.H-he)/lh; q=(np.abs(a)**p+np.abs(b*(1+.10*a))**p)**(1/p); on=(w.Y>=yf-e1*.5)&(w.Y<yf+e1*2.6); tx,th_=thick; q2=(np.abs(a*lw/(lw-tx))**p+np.abs(b*(1+.10*a)*lh/(lh-th_))**p)**(1/p); m=on&(q<1)&(q2>=1); w.put(m,col)
    w.put((ax<ex-lw+.004)&(np.abs(w.H-he-lh*.30)<.0036)&(w.Y>=yf-e1*.5)&(w.Y<hy-front+.024),col)                    # bridge, down to the nose
    x1=ex+lw-.002
    for s in(-1,1): v.rod([(cx+s*x1,hy-front+wrap*x1**2+.003,he+lh*.42),(cx+s*(side+.004),hy-front+wrap*x1**2+.020,he+lh*.42),(cx+s*(side+.004),hy+back,he+lh*.30)],[.0046,.0046,.0046],col,flat=.9)
