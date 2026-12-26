# The channel. rinne: the curve in front and the bend at its left end (SC cells a metre), clad in dark timber, with its trough, water, railing and the jagged planks behind it; this is the part that is counted.
# rinne-*: the rest of the course, coarser: runter (the drop), mitte-1, mitte-2 (from the drop to the bend), rechts-1, rechts-2, lift, haus (through the timber house), oben-1, oben-2 (high up, on trestles)
# s: along the course, d: to the left of its middle, h: up. The outer side is the right one, d<0.
from plan import *
WOOD=[[C(308),C(308),C(423)],[C(423),C(423),C(308)],[C(308),C(423),C(308)],[C(423),C(423),C(86)],[C(423),C(308),C(423)]]; DARK=C(0); WET=C(308); PALE=[C(86),C(28),C(86),C(423)]; BEAM=[C(423),C(86),C(423),C(86)]; BOLT=C(72); IRON=C(8)
ROCKY=[[C(423),C(86),C(423)],[C(72),C(72),C(423)],[C(86),C(86),C(28)],[C(423),C(423),C(86)]]
MINT=C((118,17)); MINT2=C(17); RAILC=C(11); FLOOR=C(378); W_=[C(118),C(118),C(323),C(118),C(17),C(118),C(378),C(118)]; FOAM=C(15); CORE=C(308)
rg=np.random.default_rng(1978)
def planks(total,lo,hi,seed):                      # borders of planks of different width
    r=np.random.default_rng(seed); w=r.uniform(lo,hi,int(total/lo)+3); return np.concatenate([[0],np.cumsum(w)])
B1=planks(260,.17,.34,1); B2=planks(260,.30,.72,2)
def stretch(d):                                    # length along a line beside the course, at the distance d to its left
    return np.concatenate([[0],np.cumsum((1-d*CK[:-1])*np.diff(CS))])
T1,T2=stretch(-1.35),stretch(1.35)
def channel(name,S,s0,s1,box,fine=False,rest=None,label=None,jag=lambda s:.25+0*s,trestle=False):   # box: x0,x1,y0,y1,h1. rest: between these x the channel lies on something else
    x0,x1,y0,y1,h1=box; h0=-.1 if not trestle or trestle!='high' else h1-3.; v=Vol(S,x0,x1,y0,y1,h0,h1); X2,Y2=v.X[:,:,0]+0*v.Y[:,:,0],v.Y[:,:,0]+0*v.X[:,:,0]; s,d=near(X2,Y2,s0-(0 if fine else .06),s1+(0 if fine else .06)); on=np.isfinite(s)&(np.abs(d)<2.0); I=np.nonzero(on); s,d=s[I],d[I]; B=v.V; H=v.H[0,0]; e=1/S
    j=np.clip(np.searchsorted(CS,s%LEN),0,len(CS)-1); w=CH[j]; hi=w.max(); a=np.abs(d); out=T1[j]; inn=T2[j]; i1=np.searchsorted(B1,out)-1; i2=np.searchsorted(B2,inn)-1; q1=out-B1[i1]; w1=B1[i1+1]-B1[i1]; q2=inn-B2[i2]; w2=B2[i2+1]-B2[i2]; u2=q2/w2
    off=.055*hsh(i1,3); top1=w+.14+.10*hsh(i1,5); gap1=(q1<max(e,.022)); tone1=np.floor(hsh(i1,7)*5).astype(int); low=w<2.0
    J=jag(s); top2=w+.16+J*(.25+.95*hsh(i2,9))*(1-1.1*np.abs(u2-.3-.4*hsh(i2,11))**1.5)+J*.18*(noise(inn*7,d*4,0,3)-.5); gap2=(q2<max(e,.022))&(J>.1); tone2=np.floor(hsh(i2,13)*4).astype(int); thick=IW+.085
    ga=noise(out*26,0,0,1); wood=np.array([[*w_] for w_ in WOOD]); rock=np.array([[*w_] for w_ in ROCKY]); wet=hsh(np.floor(out*S).astype(int),np.floor(d*S).astype(int)+500,4)
    kb=np.floor(out/2.7).astype(int); ub=out/2.7-kb; kind=np.floor(hsh(kb,17)*4).astype(int); hb=.92+.10*(hsh(kb,19)-.5)
    ripple=noise(X2[I]*5.5,Y2[I]*5.5,0,8); fo=noise(s*2.2,d*9,0,9); swirl=noise(s*5+2*noise(s*2,d*3,0,4),d*7,0,6)
    for k in range(B.shape[2]):
        h=H[k]; c=np.zeros(len(s),np.uint8); put=lambda m,q:np.copyto(c,np.asarray(q,np.uint8),where=m); r=h-w
        rib=(np.floor(s/.02).astype(int)%40<max(2,.05/.02+1.0/S/.02))
        if not trestle: under=np.ones(len(s),bool)
        else: under=low
        put(under&(a<thick)&(r<-.24)&rib,CORE)                                                   # ribs below the trough
        put((a<IW+.17)&(r>=-.24)&(r<-.12),FLOOR); put((a<IW)&(r>=-.12)&(r<0),C(118)); put((a>=IW)&(a<thick)&(r>=-.12)&(r<.30),MINT); put((a>=IW)&(a<IW+.17)&(r>=.245)&(r<.30),MINT); put((a>=IW)&(a<IW+max(e,.03))&(r>=.28)&(r<.30),MINT2)
        top=(a<IW)&(r>=-1.5*e*.4)&(r<0)|(a<IW)&(r>=0)&(r<e*.4+1e-6)&(ripple>.60)&fine                         # surface: moving stripes, foam at the sides
        if top.any(): q=pick(W_,swirl); q=np.where((fo>.70)|(a>IW-.10-.1*fo),FOAM,q); c[top]=q[top]
        # ---- outer side: planks in front of a solid core
        dd=-d-IW-.085; n=noise(out*30,h*2.2,0,2); m=under&(dd>=0)&(dd<.20+off)&(h<top1)&(r<.245); cut=(gap1&(dd>.13))|((n>.74)&(dd>.17+off)&fine)
        col=wood[tone1,np.minimum((noise(out*34,h*3.1,0,5)*3).astype(int),2)]; col=np.where((h>w-.18+.2*ga)&(ga>.35),np.asarray(PALE)[np.minimum((ga*4).astype(int),3)],col); col=np.where((h<.30+.2*ga),np.where(wet<.12,DARK,WET),col); col=np.where(dd<.13,CORE,col); put(m&~cut,col)
        if fine:                                                                                 # beams, braces, short boards and bolts on the planks
            f=(dd>=.18)&(dd<.33)&under; be=(np.abs(h-hb-.05*(ub-.5))<.085)&(ub>.03)&(ub<.97)&(kind!=3); lh=(ub-.12)/.62; dg=(np.abs(h-(1.42-1.15*lh if True else 0))<.12)&(lh>0)&(lh<1)&(kind==0); dg2=(np.abs(h-(.25+1.15*lh))<.12)&(lh>0)&(lh<1)&(kind==2); sh=(np.abs(h-.42)<.10)&(ub>.35)&(ub<.75)&(kind==1)|(np.abs(h-1.25)<.08)&(ub>.1)&(ub<.4)&(kind==3)
            gb=np.asarray(BEAM)[np.minimum((noise(out*5,h*32,0,7)*4).astype(int),3)]; put(f&(dd<.27)&sh,gb); put(f&(dd<.29)&be,gb); put(f&(dg|dg2),gb)
            for um in(.09,.5,.91): put((dd>=.28)&(dd<.32)&(((ub-um)*2.7)**2+(h-hb)**2<.034**2)&(kind!=3),BOLT)
            bo=((q1-w1/2)**2+(h-1.33-.12*hsh(i1,23))**2<.030**2)&(hsh(i1,21)<.45); put(under&bo&(dd>=.15)&(dd<.245+off),IRON)
            kn=((q1-w1/2)**2+((h-.35-.8*hsh(i1,29))*.7)**2); put(under&(hsh(i1,31)<.35)&(kn<.055**2)&(dd>=.17)&(dd<.21+off)&(kn>.03**2),DARK)
        # ---- inner side: rough planks and rocks that end in points
        ee=d-IW-.085; ro=.11*noise(inn*5,h*5,0,11)+.05*noise(inn*15,h*12,0,12); m=under&(ee>=0)&(ee<.24+ro)&(h<np.maximum(top2,w+.16)); m&=~(gap2&(ee>.14)); m&=(r<.245)|(ee>.085)|(ee<0); col=rock[tone2,np.minimum((noise(inn*13,h*1.6,0,14)*3).astype(int),2)]; col=np.where(noise(inn*2.5,h*2.5,0,15)>.72,C(72),col); col=np.where(h<.25+.1*hsh(i2,37),WET,col); put(m&(c==0),col)
        # ---- railing on the outer side: posts and two bars
        rl=-d-IW-.085; po=(np.floor(out/.02).astype(int)%int(.72/.02)<max(2,2*e/.02+.5)); bar=lambda hh:np.abs(r-hh)<max(.021,.21*e*2)
        put((rl>=0)&(rl<max(.05,2*e))&po&(r>=.28)&(r<.60),RAILC); put((rl>=0)&(rl<max(.05,2*e))&(bar(.44)|bar(.585)),RAILC)
        if fine: put((rl>=-.0)&(rl<.11)&po&(r>=.30)&(r<.335),RAILC)
        # ---- high up: dark sides of boards, bents of round timber every 1.6 m
        if trestle:
            hg=~low; put(hg&(a>=thick)&(a<thick+max(.12,1.6*e))&(r>-.34)&(r<.42)&(c==0),np.where(np.floor(h*S/2).astype(int)%3==0,DARK,C(308))); fr=np.floor(s/.02).astype(int)%80<max(.16,1.7*e)/.02; ok=hg&fr
            if rest: ok&=(X2[I]<rest[0])|(X2[I]>rest[1])
            put(ok&(np.abs(a-1.12)<max(.10,.9*e))&(r<-.24),C(423)); t_=(w-.5)/1.0; xb=np.abs(np.abs((h%2.1)/2.1*2.3-1.15)-a)<max(.08,.75*e); put(ok&(xb|(h%2.1<max(.12,.8*e)))&(a<1.2)&(r<-.24)&(c==0),C(308))
            ld=hg&(r<-.24)&(r>-.40)&(np.abs(a-.8)<max(.1,.8*e)); put(ld&(c==0),C(308))
        B[I[0],I[1],k]=c
    if rest:                                       # what lies on the rock: the lowest cells rest on it
        m=(v.X[:,:,0]>rest[0])&(v.X[:,:,0]<rest[1]); m=m&(B>0).any(2); lo=(B>0).argmax(2)
        for i,k in zip(*np.nonzero(np.broadcast_to(m,lo.shape))): z=lo[i,k]; B[i,k,z]=C(PAL[B[i,k,z]]['color'],a=1)
    v.V=B[:,:,:np.where(B.any((0,1)))[0][-1]+1]; lab=None
    if label: ss=np.zeros(X2.shape); ss[I]=s; lab=np.searchsorted(label,ss,side='right')
    save(name,v,label=lab); return v
if __name__=='__main__':
    E=ENDS; s0=E[2]+8.2; s1=E[5]+1.6; front=lambda s:.62*np.clip((s-E[4]-2.4)/2.2,0,1)
    cuts=[E[3]+.9]+list(np.linspace(E[3]+.9,E[4],5)[1:])+list(np.linspace(E[4],s1,7)[1:-1]); n=lambda a:float(np.round(a*SC)/SC)
    channel('rinne',SC,s0,s1,(-14.,7.8,-5.9,4.25,2.45),True,jag=front,label=cuts)
    if True:
        channel('rinne-rechts-1',12,s1,E[6]-1.8,(7.,17.3,-5.,1.5,2.4)); channel('rinne-rechts-2',9,E[6]-1.8,E[8]-1.,(15.5,23.5,-4.,10.4,2.4),jag=lambda s:.12+0*s); channel('rinne-lift',12,E[8]-1.,E[9]+5.3,(12.5,21.6+1.6,9.7,16.2,6.35),trestle=True)
        channel('rinne-haus',14,E[9]+5.3,E[9]+13.2,(4.6,12.9,12.6,16.2,6.35),trestle=True,rest=(4.8,12.8)); channel('rinne-oben-1',11,E[9]+13.2,E[9]+24.4,(-6.6,5.,12.6,16.2,6.2),trestle=True,rest=(4.8,12.8)); channel('rinne-oben-2',11,E[9]+24.4,E[10],(-16.7,-6.2,12.6,16.2,6.2),trestle=True)
        channel('rinne-runter',11,E[10],LEN+.0,(-21.5,-10.4,6.2,16.6,6.35),trestle=True); channel('rinne-mitte-1',12.5,0,E[1]-2.,(-10.6,-.9,6.5,10.3,2.4)); channel('rinne-mitte-2',14,E[1]-2.,s0,(-7.45,5.8,.6,10.4,2.4),jag=lambda s:.3*np.clip((s0-s)/1.8,0,1))
    i=np.arange(0,len(CS),5); json.dump(dict(len=float(LEN),ends=[float(e) for e in ENDS],s=CS[i].round(4).tolist(),x=CP[i,0].round(4).tolist(),y=CP[i,1].round(4).tolist(),a=CA[i].round(5).tolist(),h=CH[i].round(4).tolist()),open('weg.json','w'))    # the course, for the story
    names('rinne.json')
