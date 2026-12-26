// Writes v.raw (one byte per cell: an entry of the palette) and meta.json to the current folder.
// T-rex, 60 cells and 150 layers per metre: a layer is 0.4 cells high. u: forward (the head is at small x), y: sideways, h: up from the ground.
import {writeFileSync} from 'fs';
const S=60,U1=6.05,NX=784,NY=128,NZ=825,V=new Uint8Array(NX*NY*NZ),pal=[null],bone=[];
// colours: LDraw codes; a list are codes that take turns from layer to layer (build.mjs). What glows keeps a free colour for its light
const C=(color,glow,light,effect,b)=>{pal.push({color,...(glow?{glowColor:light,glow}:{}),...(effect?{effect}:{})});if(b)bone.push(pal.length-1);return pal.length-1};const CB=(c,g,l)=>C(c,g,l,0,1);
const BACK=[[288,288,423],[288,423],288].map(c=>C(c)),FLANK=[[28,10],[10,28],[330,10,330]].map(c=>C(c)),MID=[[330,330,2],[330,2],[2,330,330]].map(c=>C(c)),BELLY=[[19,120],[120,19],[19,19,120]].map(c=>C(c)),STRIPE=[[0,288,308],[288,308,0],[0,308]].map(c=>C(c)),LOW=[[371,74],[74,371],[371,371,74]].map(c=>C(c));
// INNER: the flesh behind the cut, which is never seen
const HIDE=C(28),FAT=C(18),MUS=[C([4,508]),C(4),C([12,508])],INNER=C(4),GUM=C(353),GUM2=C(12),TONGUE=C([351,10017]),NOSE=C(0),EYE=C(191,.9,'#ffb81c'),PUP=C(0),LID=C(288);
const BONE=CB([15,15,18]),BONE2=CB([15,19]),DISC=CB(9),CORD=CB(226,.3,'#ffe27a'),TOOTH=CB(15),CLAW=CB([0,308]),CLAW2=CB(423);
const NASAL=C(9),LUNG=C(13),LUNG2=C([13,351]),HEART=C(123,.8,'#ff2a3c','pulse'),HEART2=C(4,.5,'#c4152c','pulse'),LIVER=C(216),LIVER2=C(320),GUT=C(100),GUT2=C(12),STOM=C(424),ACID=C(27,.22,'#8fd02c'),KID=C(26),BRAIN=C(29,.7,'#ff9fd0','pulse'),TRA=C([9,323]),OES=C(450),EGG=C([15,18],.25,'#fff1c9'),DUCK=C(14,.08,'#ffd91f'),BEAK=C(462);
const clamp=(x,a=0,b=1)=>x<a?a:x>b?b:x,{sqrt,abs,min,max,floor,sin,cos,hypot,round,PI}=Math;
const h3=(a,b,c)=>{let h=Math.imul(a|0,73856093)^Math.imul(b|0,19349663)^Math.imul(c|0,83492791);h=Math.imul(h^(h>>>15),0x5bd1e995);h=Math.imul(h^(h>>>13),0x27d4eb2d);return((h^(h>>>15))>>>0)/2**32};
const noise=(x,y,z)=>{const i=floor(x),j=floor(y),k=floor(z),s=t=>t*t*(3-2*t),a=s(x-i),b=s(y-j),c=s(z-k);let r=0;for(let q=0;q<8;q++)r+=h3(i+(q&1),j+(q>>1&1),k+(q>>2))*(q&1?a:1-a)*(q&2?b:1-b)*(q&4?c:1-c);return r*2-1};
const smin=(a,b,k)=>{const h=max(k-abs(a-b),0)/k;return min(a,b)-h*h*k*.25};
// rows: values at increasing keys, smooth in between
const curve=(rows,N)=>{const out=[],n=rows.length;for(let i=0;i<=N;i++){const s=i/N*(n-1),k=min(floor(s),n-2),f=s-k,g=j=>rows[clamp(j,0,n-1)];out.push(rows[0].map((_,a)=>{const p0=g(k-1)[a],p1=g(k)[a],p2=g(k+1)[a],p3=g(k+2)[a];return .5*(2*p1+(p2-p0)*f+(2*p0-5*p1+4*p2-p3)*f*f+(3*p1-p0-3*p2+p3)*f*f*f)}))}return out};
const prof=rows=>p=>{let i=0;if(p<=rows[0][0])return rows[0][1];while(i<rows.length-1&&rows[i+1][0]<p)i++;if(i===rows.length-1)return rows[i][1];const[a,b]=[rows[i],rows[i+1]],f=(p-a[0])/(b[0]-a[0]),m=j=>{const l=rows[max(j-1,0)],r=rows[min(j+1,rows.length-1)];return(r[1]-l[1])/(r[0]-l[0])},d=b[0]-a[0],f2=f*f,f3=f2*f;return(2*f3-3*f2+1)*a[1]+(f3-2*f2+f)*d*m(i)+(3*f2-2*f3)*b[1]+(f3-f2)*d*m(i+1)};
// a chain lies in the plane u,h: for each point of the plane its nearest place. byR: nearest to the surface instead of to the middle
function chain(rows,N,byR){const P=curve(rows,N),L=[0];for(let i=1;i<=N;i++)L.push(L[i-1]+hypot(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1]));
 return(u,h)=>{let best=1e9,bi=0,bf=0,bd=0,bs=1;for(let i=0;i<N;i++){const a=P[i],b=P[i+1],dx=b[0]-a[0],dy=b[1]-a[1],px=u-a[0],py=h-a[1],l=dx*dx+dy*dy||1e-9,f=clamp((px*dx+py*dy)/l),d=hypot(px-f*dx,py-f*dy),m=byR?d-(a[2]+(b[2]-a[2])*f):d;if(m<best){best=m;bi=i;bf=f;bd=d;bs=dx*py-dy*px<0?-1:1}}
  const a=P[bi],b=P[bi+1],r=a.map((v,k)=>v+(b[k]-v)*bf);r.n=bd*bs;r.t=L[bi]+(L[bi+1]-L[bi])*bf;return r}}
const ell2=(n,y,rn,ry)=>{const e=hypot(n/rn,y/ry);return e<1e-6?-min(rn,ry):(1-1/e)*hypot(n,y)};
const body=chain([[-6.85,3.62,.03,.03,0,.02,0],[-6,3.5,.1,.08,.01,.03,.03],[-5,3.38,.19,.15,.04,.045,.06],[-4,3.28,.3,.24,.08,.06,.1],[-3,3.2,.43,.35,.14,.075,.14],[-2,3.15,.6,.46,.24,.09,.18],[-1,3.15,.8,.58,.38,.1,.22],[0,3.2,.95,.68,.5,.115,.24],[1,3.12,1.02,.8,.54,.12,.24],[1.9,3.12,1,.8,.54,.12,.24],[2.6,3.32,.84,.68,.46,.11,.2],[3.15,3.7,.68,.52,.3,.1,.14],[3.55,4.13,.56,.44,.18,.095,.1],[3.88,4.5,.5,.42,.12,.09,.08],[4.2,4.76,.46,.38,.08,.085,.04]],420);
// legs: u,h,radius in the plane,sideways,y,bone radius. Arms alike
const legF=[[.05,3.35,.55,.3,.42,.1],[.35,2.8,.6,.36,.5,.085],[.8,2.12,.33,.27,.52,.12],[.62,1.75,.31,.25,.5,.1],[.2,1.22,.2,.17,.46,.07],[-.02,.88,.15,.14,.44,.09],[.16,.5,.13,.135,.43,.075],[.3,.17,.15,.17,.43,.09]],legB=[[-.02,3.35,.55,.3,.42,.1],[.15,2.75,.58,.36,.5,.085],[.38,2.02,.33,.27,.52,.12],[.05,1.7,.31,.25,.5,.1],[-.5,1.3,.2,.17,.46,.07],[-.86,1.02,.15,.14,.44,.09],[-.86,.6,.13,.135,.43,.075],[-.76,.17,.15,.17,.43,.09]];
const arm=[[2.72,3.3,.2,.13,.5,.05],[2.62,2.95,.14,.12,.62,.045],[2.55,2.72,.1,.1,.64,.055],[2.75,2.6,.08,.08,.62,.04],[2.95,2.55,.075,.075,.58,.045]];
const limbs=[{f:chain(legF,120,1),s:1,leg:1},{f:chain(legB,120,1),s:-1,leg:1},{f:chain(arm,60,1),s:1},{f:chain(arm,60,1),s:-1}];
// round cones in space: a,b,ra,rb,kind
const caps=[],cap=(a,b,ra,rb,k)=>caps.push({a,b,ra,rb,k,lo:[0,1,2].map(i=>min(a[i]-ra,b[i]-rb)),hi:[0,1,2].map(i=>max(a[i]+ra,b[i]+rb)),d:[0,1,2].map(i=>b[i]-a[i]),l:[0,1,2].reduce((s,i)=>s+(b[i]-a[i])**2,0)});
const capD=(c,u,y,h)=>{const pu=u-c.a[0],py=y-c.a[1],ph=h-c.a[2],f=clamp((pu*c.d[0]+py*c.d[1]+ph*c.d[2])/c.l);return sqrt((pu-f*c.d[0])**2+(py-f*c.d[1])**2+(ph-f*c.d[2])**2)-(c.ra+(c.rb-c.ra)*f)};
for(const[s,fu]of[[1,.3],[-1,-.76]]){const Y=s*.43;for(const[a,l]of[[-.42,.56],[0,.7],[.42,.58]]){const at=(q,h)=>[fu+cos(a)*q,Y+sin(a)*q,h];cap(at(0,.17),at(l*.45,.17),.15,.12,'toe');cap(at(l*.45,.17),at(l,.11),.12,.1,'toe');cap(at(l*.42,.13),at(l*.5,.1),.125,.12,'toe');
  cap(at(0,.19),at(l*.45,.17),.065,.055,'bone');cap(at(l*.45,.17),at(l,.12),.06,.05,'bone');cap(at(l*.95,.13),at(l+.2,.045),.07,.018,'claw')}
 cap([fu-.05,Y-s*.08,.3],[fu-.25,Y-s*.16,.2],.07,.05,'toe');cap([fu-.05,Y-s*.08,.3],[fu-.25,Y-s*.16,.2],.045,.035,'bone');cap([fu-.24,Y-s*.16,.21],[fu-.36,Y-s*.18,.1],.045,.015,'claw');
 for(const dy of[-.075,.085]){cap([2.95,s*.58,2.55],[3.1,s*.57+dy,2.47],.055,.045,'toe');cap([2.93,s*.58,2.55],[3.1,s*.57+dy,2.47],.032,.03,'bone');cap([3.09,s*.57+dy,2.48],[3.2,s*.57+dy,2.36],.042,.012,'claw')}
 // pelvis, shoulder blade
 cap([.1,s*.3,3.2],[.5,s*.07,2.25],.085,.06,'bone');cap([.42,s*.07,2.24],[.72,s*.07,2.3],.07,.07,'bone');cap([-.08,s*.3,3.2],[-.85,s*.05,2.72],.075,.05,'bone');cap([.03,s*.3,3.3],[.03,s*.46,3.33],.09,.1,'bone');
 cap([2.72,s*.5,3.3],[2.72,s*.46,3.38],.06,.06,'bone');cap([2.75,s*.44,3.3],[2.05,s*.42,3.72],.07,.055,'bone');cap([2.4,s*.43,3.5],[2.4,s*.46,3.5],.05,.05,'bone')}
// head: p forwards, q upwards from the joint of the jaw
const HU=4.15,HH=4.74,HA=-.1,K=1.25,JA=-.42,JP=.1,JQ=-.07;
const T=prof([[0,.38],[.14,.47],[.3,.5],[.45,.46],[.7,.43],[.95,.4],[1.2,.35],[1.36,.26],[1.46,.12]]),B=prof([[0,-.1],[.3,-.06],[.55,-.02],[.8,-.055],[1.05,-.05],[1.3,.0],[1.46,.05]]),W=prof([[0,.31],[.2,.36],[.38,.33],[.55,.25],[.8,.215],[1.1,.195],[1.3,.15],[1.46,.05]]);
const JB=prof([[0,-.22],[.3,-.28],[.6,-.23],[.95,-.19],[1.2,-.14],[1.33,-.05]]),JT=prof([[0,.02],[.3,.03],[.7,0],[1.1,.02],[1.33,.03]]),JW=prof([[0,.28],[.25,.3],[.5,.22],[.8,.18],[1.1,.15],[1.25,.11],[1.33,.04]]);
const prism=(p,q,y,T,B,W,L,k)=>{const x=clamp(p,0,L),t=T(x),b=B(x),c=(t+b)/2,hh=(t-b)/2,o=(q-c)/hh,w=W(x)*(1-k*clamp(o,0,1)),e=(abs(o)**2.6+(abs(y)/w)**2.6)**(1/2.6),out=abs(p-x),d=e<1e-6?-min(hh,w):(1-1/e)*hypot(q-c,y);return out?hypot(max(d,0),out):max(d,-(L-p)*1.2-.01)};
const jaw=(p,q)=>[cos(JA)*(p-JP)+sin(JA)*(q-JQ),-sin(JA)*(p-JP)+cos(JA)*(q-JQ)];
const teeth=[];for(let i=0;i<10;i++){const p=.5+i*.1,l=.08+.085*sin(PI*clamp((i+1.5)/10))+(i%2)*.02;for(const s of[-1,1])teeth.push({j:0,p,y:s*(W(p)*.8-.004),q0:B(p)+.09,q1:B(p)-l,r:.036})}
for(let i=0;i<9;i++){const p=.45+i*.098,l=.06+.045*sin(PI*i/8)+(i%2)*.012;for(const s of[-1,1])teeth.push({j:1,p,y:s*JW(p)*.72,q0:JT(p)-.08,q1:JT(p)+l,r:.03})}
const E=(u,y,h,c,r)=>hypot((u-c[0])/r[0],(y-c[1])/r[1],(h-c[2])/r[2]);
const bySkin=(D,t,nz,k,stripe)=>{const v=D+nz*.16;if(stripe>.35&&v>-.05)return STRIPE[k];return(v>.62?BACK:v>.2?MID:v>-.35?FLANK:v>-.6?LOW:BELLY)[k]};
const scale=(X,y,Z,g)=>{const gx=X/g,gy=y/g,gz=Z*.4/g;let b=9,r=0;const i=floor(gx),j=floor(gy),k=floor(gz);for(let a=-1;a<2;a++)for(let c=-1;c<2;c++)for(let e=-1;e<2;e++){const w=h3(i+a,j+c,k+e),d=(i+a+w-gx)**2+(j+c+h3(j+c,k+e,i+a)-gy)**2+(k+e+h3(k+e,i+a,j+c)-gz)**2;if(d<b){b=d;r=w}}return floor(r*2.999)};
let solid=0;
for(let ix=0;ix<NX;ix++)for(let iz=0;iz<NZ;iz++){const u=U1-(ix+.5)/S,h=(iz+.5)*.4/S;const b=body(u,h),rh=b[2],rw=b[3],nb=b.n,near=[];if(abs(nb)<rh+.2)near.push(0);
 const lm=limbs.map(l=>{const r=l.f(u,h);return abs(r.n)<r[2]+.15?r:null});const cs=caps.filter(c=>u>c.lo[0]-.02&&u<c.hi[0]+.02&&h>c.lo[2]-.02&&h<c.hi[2]+.02);
 const du=u-HU,dh=h-HH,p=(cos(HA)*du+sin(HA)*dh)/K,q=(-sin(HA)*du+cos(HA)*dh)/K,[jp,jq]=jaw(p,q),head=p>-.35&&p<1.7&&q>-1&&q<.7;
 if(!near.length&&!lm.some(Boolean)&&!cs.length&&!head)continue;
 for(let iy=0;iy<NY;iy++){const y=(iy-NY/2+.5)/S,ay=abs(y),yh=y/K;
  const wb=rw*(1-.3*clamp(nb/rh));let db=near.length?ell2(nb,y,rh,wb):1,d=db,part=0,ld=1;
  for(let i=0;i<4;i++){const r=lm[i];if(!r)continue;const yy=y-limbs[i].s*r[4];const e=ell2(r.n,yy,r[2],r[3]);if(e<ld){ld=e;part=e<db?i+1:part}d=smin(d,e,i<2?.16:.08)}
  let dc=1;for(const c of cs)if(c.k==='toe')dc=min(dc,capD(c,u,y,h));if(dc<.1){d=smin(d,dc,.07);if(dc<ld&&dc<db)part=5}
  let du_=1,dj=1;if(head){du_=prism(p,q,yh,T,B,W,1.46,.38);const br=(E(p,ay/K,q,[.4,.28,.43],[.15,.07,.055])-1)*.055;du_=smin(du_,br,.05);for(let i=0;i<5;i++)du_=smin(du_,(E(p,yh,q,[.68+i*.13,0,T(.68+i*.13)-.005],[.05,.06,.03])-1)*.03,.03);
   du_*=K;dj=K*prism(jp,jq,yh,JT,JB,JW,1.33,-.05);let web=K*max(ell2(p-.12,q+.12,.32,.26),ay/K-.27);web+=max(0,p-.24)*2.5;if(p>.6)web=1;const back=smin(d,min(web,1),.05);
   const nk=smin(back,du_,p<.35?.12:.01),nj=smin(back,dj,jp<.35?.1:.01);d=min(nk,nj);if(du_<db&&du_<=dj&&du_<ld)part=6;if(dj<db&&dj<du_&&dj<ld)part=7}
  // skin is not quite smooth
  if(d<.03&&d>-.03&&part!==5)d+=.007*noise(u*9,y*9,h*9);
  let c=0;
  if(d<0){solid++;const t=b.t;
   const cut=ay<.05;if(d>-.045&&(cut||d>-.022||part>5||head)){if(d<-.02&&(cut||part<6&&!head))c=cut?HIDE:INNER;else{const nz=noise(u*3.1,y*3.1,h*3.1),k=scale(ix,iy,iz,part>=6?3:4.2);let D,st=0;
     if(part===0){D=nb/rh;st=sin(t*7.5+nz*1.3+ay*2)-.35*(1-D)}
     else if(part===6){D=(q-B(clamp(p,0,1.46)))/.42*1.5-.55;st=p<.35?-1:sin(p*21+nz)-.55}
     else if(part===7){D=-.35+jq*1.6;st=-1}
     else if(part<3){D=clamp((h-1)/2.2,-.1,.75)-(y*limbs[part-1].s<.35?.3:0);st=sin(h*9+nz*1.2)-.45}
     else D=.1;
     c=part===5?(h<.05?LOW:MID)[k]:bySkin(D,t,nz,k,st)}}
   else if(!cut)c=INNER;else if(d>-.068)c=FAT;
   else{const m=part===0?floor((nb+ay*.7+.12*sin(t*2.6)+9)/.075):part<5?floor((lm[part-1]?.n+ay+9)/.07):floor((q+ay+9)/.07);c=MUS[((m%3)+3)%3]}
   const deep=d<-.068;
   if(deep&&db<-.06&&u>-.6&&u<3.6){
    if(u>.12&&E(u,y,h,[.68,0,2.72],[.56,.5,.42])<1){const g=floor((h+.025*sin(u*14)+(y>0?0:.03))/.125),z=(h+.025*sin(u*14))/.125,yq=y/.125+.5*(g&1);c=hypot(z-floor(z)-.5,yq-floor(yq)-.5)<.44||!cut?GUT:GUT2}
    if(E(u,y,h,[2.2,0,3.42],[.62,.46,.3])<1)c=cut&&noise(u*22,y*22,h*22)>.12?LUNG2:LUNG;
    if(E(u,y,h,[2.08,0,2.8],[.27,.45,.34])<1)c=cut&&noise(u*8,y*8,h*8)>0?LIVER2:LIVER;
    if(E(u,ay,h,[.45,.2,3.38],[.2,.1,.1])<1)c=KID;
    {const e=E(u,y,h,[2.62,.02,2.98],[.2,.2,.24]);if(e<1)c=e>.86||abs((h-2.98)+(u-2.62)*.4)<.02||abs(u-2.62-.03)<.018?HEART2:HEART}
    for(const[a,g]of[[-.12,2.66],[-.4,2.86]])if(E(u,y,h,[a,.05,g],[.1,.11,.15])<1)c=EGG;
   }
   if(u>1.5&&deep){ // gullet and windpipe
    if(u>2.75&&part!==6&&part!==7){const o=hypot(nb+.1,y),w=hypot(nb+.23,y);if(o<.05)c=o<.022?0:OES;if(w<.06)c=w<.035?0:TRA;if(w<.06&&w>=.035&&(t*16%1)<.4)c=TRA}
   }
   const st=E(u,y,h,[1.45,0,2.72],[.46,.48,.36]);if(st<1&&deep){c=st>.88?STOM:h<2.56+.012*sin(u*30)?ACID:0;
    if(st<.88){const du2=u-1.45,yy=y-.14;if(hypot(du2/.15,yy/.1,(h-2.61)/.085)<1||hypot(du2-.09,yy,h-2.75)<.072||(du2<-.08&&du2>-.18&&abs(yy)<.05&&h>2.62&&h<2.62-(du2+.06)*.9))c=DUCK;if(du2>.14&&du2<.22&&abs(yy)<.035&&abs(h-2.745)<.018)c=BEAK;if(hypot(du2-.135,abs(yy)-.045,h-2.775)<.017)c=PUP}}
   // ---------- bones of the body
   if(near.length&&part<5||near.length&&deep){const sk=u<-4?-.03:-.012,vo=b[4],vr=b[5],sh=b[6],n=nb-vo,pe=.06+vr*1.1,f=(t/pe)%1;if(hypot(n,y)<vr*(f<.2?.85:1)&&db<sk)c=hypot(n,y)<max(vr*.42,.034)&&u<4?(u>-4?CORD:BONE):f<.2&&u>-5.2?DISC:BONE;
    if(n>0&&n<vr+sh&&ay<.026&&f>.3&&f<.86&&db<sk)c=BONE;if(abs(n)<vr*.45&&ay<vr*1.9&&f>.4&&f<.75&&u<2.8&&db<-.02)c=BONE2;
    if(u<-1&&u>-5.6&&n<0&&n>-(vr+sh*1.1)&&ay<.026&&f>.35&&f<.8&&db<sk)c=BONE2;
    if(u>.75&&u<3.05&&db<-.05){const e=hypot(nb/rh,y/wb);const rib=(t/.2)%1;if(abs(e-.835)*rh<.034&&(rib<.36||ay<.075&&nb>0)&&nb>-.62*rh)c=BONE;if(abs(e-.835)*rh<.034&&u>2&&nb<=-.5*rh&&nb>-.74*rh&&ay<.42&&(rib<.36||ay>.22&&ay<.3))c=BONE}
    if(abs(u)<.62&&db<-.04){const e=hypot((u+.02)/.62,(h-3.6)/.3);if(e<1&&abs(ay-.29)<.035)c=BONE;if(e<.8&&ay<.29&&abs(h-3.66)<.05)c=BONE2}}
   for(let i=0;i<4;i++){const r=lm[i];if(!r)continue;const yy=y-limbs[i].s*r[4];if(hypot(r.n,yy)<r[5]&&(i>1?r[2]-abs(r.n)>.02:1)&&hypot(r.n/r[2],yy/r[3])<.93)c=BONE;if(i<2&&r.t>1.75&&r.t<2.65&&hypot(r.n+(i?.11:.11),yy-limbs[i].s*.05)<.035&&r[2]>.14)c=BONE2}
   // ---------- head
   if(head){const hy=ay/K;if(deep&&du_<-.06&&p<.36&&p>0&&E(p,yh,q,[.17,0,.26],[.16,.1,.085])<1)c=BRAIN;else if(du_<-.05&&p>.0){const hole=(P,Q,a,b)=>hypot((p-P)/a,(q-Q)/b)<1;const fen=hy>.07&&(hole(.4,.27,.065,.1)||hole(.74,.16,.13,.075)||hole(.16,.19,.07,.12)||hole(1.28,.17,.055,.035));
      if(!fen&&du_>-.115)c=du_>-.08?BONE:BONE2;else if(!fen&&abs(q-.03)<.03)c=BONE2;else if(!fen&&p>.55)c=c&&0||(q>.05&&hypot(q-.2,hy)<.085?NASAL:GUM2)}
     if(dj<-.045&&jp>0&&!(hy>.06&&hypot((jp-.32)/.08,(jq+.12)/.04)<1))c=dj>-.07?BONE:BONE2;
     if(p>-.02&&p<.13&&q<.05&&q>-.16&&hy>.13&&hy<.2)c=BONE;
     // gums where the jaws face each other
     if(p>.3&&du_>-.03&&du_<=dj&&q<B(clamp(p,0,1.46))+.035&&hy<W(clamp(p,0,1.46))*.92)c=(floor(p*24)&1)?GUM:GUM2;
     if(jp>.25&&dj>-.03&&dj<du_&&jq>JT(clamp(jp,0,1.33))-.03&&hy<JW(clamp(jp,0,1.33))*.92)c=GUM;
     if(p>.2&&p<.37&&d>-.045&&du_>0&&dj>0&&hy<.24&&q<B(p)&&jq>JT(clamp(jp,0,1.33)))c=GUM2;
     if(hypot((p-1.33)/.045,(q-.185)/.028)<1&&hy>.06&&du_>-.05)c=NOSE;
     const ey=hypot(p-.42,(q-.31)*1.05);if(du_>-.075&&hy>.17&&ey<.082&&hy>W(.42)*.62)c=ey<.056?(abs(p-.42)<.013&&abs(q-.31)<.047?PUP:EYE):LID}
  }
  if(head){const tg=hypot(max(abs(jp-.62)-.32,0)/1,yh/.095*.05,(jq-JT(clamp(jp,0,1.33))-.03-.05*clamp((jp-.7)/.3)**2)/1);if(jp>.2&&tg<.05&&du_>0)c=abs(yh)<.012&&jq>.05?GUM2:TONGUE;
   for(const o of teeth){const P=o.j?jp:p,Q=o.j?jq:q;const f=(Q-o.q0)/(o.q1-o.q0);if(f<0||f>1)continue;const r=o.r*(f<.35?1:sqrt(1-(f-.35)/.65)*.9+.1);if(hypot(P-o.p+(f>.35?(f-.35)*.03:0),(yh-o.y)*1.1)<r)c=TOOTH}}
  for(const o of cs)if(o.k!=='toe'){if(y<o.lo[1]||y>o.hi[1])continue;if(capD(o,u,y,h)<0&&(o.k==='claw'||d<-.008))c=o.k==='claw'?(noise(u*30,y*30,h*8)>.35?CLAW2:CLAW):BONE}
  if(c)V[ix+NX*(iy+NY*iz)]=c}}
let n=0,nb=0;const cnt={};for(const v of V)if(v){n++;if(bone.includes(v))nb++}
let z0=0;const lay=NX*NY;while(!V.subarray(z0*lay,(z0+1)*lay).some(Boolean))z0++;
writeFileSync('v.raw',V);writeFileSync('meta.json',JSON.stringify({pal,bone,dim:[NX,NY,NZ],o:[-NX/2,-NY/2],z0}));console.log('cells',n,'bone',nb,'lowest layer',z0,'colours',pal.length-1);
