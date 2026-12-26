# turm.raw: the half-timbered tower, 17 cells a metre: six storeys of white panels in black beams, windows of blue glass, a small roof. Hollow, with floors, posts and ladders
from plan import *
TX,TY=17.6,15.6; W=2.1; ST=2.6; NS=6
WHITE=C(15); GREYW=C(151); BEAM=C(0); BEAM2=C(8); GLASS=C(1); GLASS2=C(379); WARM=C(18,.7,'#ffcf8a'); FRAME=C(15); ROOF=C(72); ROOF2=C(8); STONE=C(71); STONE2=C(503); WOOD=C(70); FLOOR=C(84)
def turm():
    n=2.65; v=Vol(U,-46/17,46/17,-46/17,46/17,0,17.7); X,Y,H=v.X,v.Y,v.H; ax,ay=np.abs(X),np.abs(Y); a=np.maximum(ax,ay); T=3/17; top=ST*NS
    wall=(a<W)&(a>W-T)&(H<top); v.put(wall,WHITE); skin=wall
    v.put((a<W+.10)&(a>W-T)&(H<.8),np.where(hsh(np.floor((X+Y+9)*4),np.floor(H*5))<.4,STONE2,STONE))
    for face in range(4):                          # 0 front, 1 back, 2 left, 3 right: u along the wall, o the depth from the outer side
        u,o=[(X,Y+W),(X,W-Y),(Y,X+W),(Y,W-X)][face]; f=(o>=0)&(o<T)&(np.abs(u)<W); au=np.abs(u)
        for s in range(NS):
            h=H-s*ST; b=(h>=0)&(h<ST)&f; lo=.8 if s==0 else 0
            wood=(h<.17)|(h>ST-.12)|(np.abs(h-1.0)<.075)|(np.abs(h-1.95)<.07)|(au>W-.20)|(np.abs(au-.72)<.085)|(au<.07)&((h<1.0)|(h>1.95))
            k=(au-.78)/(W-.2-.78); wood=wood|((au>.75)&(np.abs(h-(.17+.80*k))<.12)&(h<1.))|((au>.75)&(np.abs(h-(.97-.80*k))<.12)&(h<1.))|((au>.75)&(h>1.)&(np.abs(h-(1.02+(ST-1.2)*(k if s%2 else 1-k)))<.15))
            v.put(b&wood&(h>=lo),np.where(hsh(np.floor(X*3),np.floor(Y*3),s)<.15,BEAM2,BEAM))
            win=b&(au<.62)&(h>1.10)&(h<1.86)&((s+face)%2==0 if s else face in(0,3)); v.put(win&(o>=1/17),FRAME); v.put(win&(o<1/17),0); g=win&(o>=1/17)&(o<2/17); lit=(hsh(face,s,5)<.45); v.put(g&(np.abs(au-.31)<.24)&(h>1.15)&(h<1.81)&(np.abs(h-1.5)>.02),WARM if lit else GLASS)
            v.put(b&(au<.62)&(h>1.07)&(h<1.12)&(o<T),FRAME) if (s+face)%2==0 and s else None
            if face==2 and s>=4:                    # openings for birds
                for q,z in((-.35,.45),(.3,.55),(.0,.8)): v.put(b&(np.abs(u-q)<.13)&(np.abs(h-z)<.10)&(o<1/17),0)
    for s in range(1,NS+1):                         # floors with a hole for the ladder
        z=s*ST; fl=(a<W-T+.01)&(H>z-.10)&(H<z)&~((X>.8)&(X<1.24)&(Y>.8)&(Y<1.62)&(s<NS)); v.put(fl,FLOOR)
        for x in(-.7,.7):
            for y in(-.7,.7): v.box(x-.06,x+.06,y-.06,y+.06,z-ST+(.2 if s==1 else 0),z-.10,WOOD)
        if s<NS or 1:
            for q in(.75,1.3): v.box(q-.06,q+.06,1.50,1.62,z-ST,z-.10,WOOD)
            for r in np.arange(z-ST+.25,z-.2,.3): v.box(.75,1.3,1.50,1.62,r,r+.06,WOOD)
    v.put((a<W-T)&(H<.2),STONE)
    door=(np.abs(X)<.5)&(Y<-W+T)&(H>.2)&(H<2.1); v.put((np.abs(X)<.62)&(Y<-W+T)&(Y>-W-.1)&(H<2.22),BEAM); v.put(door,WOOD); v.put(door&(Y<-W),0); v.put(door&(np.abs(X-.35)<.04)&(np.abs(H-1.1)<.04)&(Y<-W+.06),C(14))
    # the roof: eaves, a steep hip roof, a knob
    v.put((a<2.7)&(H>top)&(H<top+.10),BEAM); v.put((a<2.62)&(H>top+.10)&(H<top+.16),ROOF)
    for k in range(int(1.75*v.HS)):
        h=top+.16+k/v.HS; r=2.55*(1-k/(1.75*v.HS))**1.15+.08; z=int(round(h*v.HS)); m=(a[:,:,0]<r)&((a[:,:,0]>r-.42)|(k%16<2)); w=v.V[:,:,z]; w[m]=ROOF if k%5 else ROOF2
    v.box(-.09,.09,-.09,.09,top+1.7,top+1.9,C(14)); return v
if __name__=='__main__':
    v=turm(); v.o=(TX+v.o[0],TY+v.o[1],0); save('turm',v); json.dump(dict(TX=TX,TY=TY),open('turmmasse.json','w'))
