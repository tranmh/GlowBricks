# nearest LDraw solid colours for hex colours: python3 nearest.py '#c9a08c' ...   or   python3 nearest.py --from file ...  (all '#rrggbb' in the files)
import re,sys,math
T=[(int(a),b,int(c,16)) for a,b,c,f in re.findall(r"\[(\d+), '(\w+)', 0x([0-9a-f]{6}), 0x[0-9a-f]+, \d+, '(\w+)'\]",open('/home/tranmh/work/GlowBricks/src/engine/ldraw/colors.ts').read()) if f=='solid']
def lab(h):
    l=[(v/12.92 if v<=.04045 else((v+.055)/1.055)**2.4) for v in((h>>s&255)/255 for s in(16,8,0))]
    x,y,z=[sum(a*b for a,b in zip(m,l)) for m in((.4124,.3576,.1805),(.2126,.7152,.0722),(.0193,.1192,.9505))]
    f=lambda t:t**(1/3) if t>.008856 else 7.787*t+16/116
    X,Y,Z=f(x/.95047),f(y),f(z/1.08883); return 116*Y-16,500*(X-Y),200*(Y-Z)
def d2000(p,q):
    L1,a1,b1=p;L2,a2,b2=q;C=(math.hypot(a1,b1)+math.hypot(a2,b2))/2;G=.5*(1-math.sqrt(C**7/(C**7+25**7)));a1*=1+G;a2*=1+G;C1,C2=math.hypot(a1,b1),math.hypot(a2,b2)
    h=lambda b,a:math.degrees(math.atan2(b,a))%360
    h1,h2=h(b1,a1),h(b2,a2);dL,dC=L2-L1,C2-C1;dh=0 if C1*C2==0 else (h2-h1+180)%360-180;dH=2*math.sqrt(C1*C2)*math.sin(math.radians(dh/2));L=(L1+L2)/2;C=(C1+C2)/2;H=h1+h2 if C1*C2==0 else (h1+dh/2)%360
    t=1-.17*math.cos(math.radians(H-30))+.24*math.cos(math.radians(2*H))+.32*math.cos(math.radians(3*H+6))-.2*math.cos(math.radians(4*H-63))
    SL=1+.015*(L-50)**2/math.sqrt(20+(L-50)**2);SC=1+.045*C;SH=1+.015*C*t;R=-2*math.sqrt(C**7/(C**7+25**7))*math.sin(math.radians(60*math.exp(-((H-275)/25)**2)))
    return math.sqrt((dL/SL)**2+(dC/SC)**2+(dH/SH)**2+R*dC/SC*dH/SH)
if __name__=='__main__':
    a=sys.argv[1:]; l=re.findall(r'#[0-9a-fA-F]{6}',''.join(open(f).read() for f in a[1:])) if a[0]=='--from' else a
    for h in dict.fromkeys(x.lower() for x in l):
        p=lab(int(h[1:],16)); print(h,' '.join(f'{c}:{n}:{r:06x}({d:.0f})' for d,c,n,r in sorted((d2000(p,lab(r)),c,n,r) for c,n,r in T)[:6]))
