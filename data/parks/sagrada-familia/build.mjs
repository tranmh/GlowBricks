// v.raw, meta.json -> final/, out.json: bricks for the whole church at once, then split into blocks and into builds of at most 2000 bricks. The church has exactly TARGET bricks: the tiling needs fewer, the rest comes from splitting.
// LOST=1 writes the bricks that nothing holds, which are left out, to lost.txt (x y z w d brick colour)
import {readFileSync,writeFileSync,mkdirSync,rmSync} from 'fs';
const e=await import(new URL('../../../dist/engine/index.js',import.meta.url));const {toId}=await import(new URL('../../../dist/server/store.js',import.meta.url));
const TARGET=980000,CUT=96,far=(q,d,X)=>d===1&&(q+1)%X===CUT||d===-1&&q%X===CUT; // no brick crosses x = CUT: there the church is cut open in the story
let seed=11;const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/2**32};
const SZ={plate:[[2,8],[2,6],[2,4],[2,3],[2,2],[1,8],[1,6],[1,4],[1,3],[1,2],[1,1]],tile:[[2,4],[2,2],[1,4],[1,3],[1,2],[1,1]]};
// a colour may be a list of codes that take turns from layer to layer: every layer gets the entry of the code that is laid there, and equal entries become one
function plain(V,A,pal){const key=new Map(),entry=p=>{const k=JSON.stringify(p);if(!key.has(k)){let i=pal.findIndex(q=>JSON.stringify(q)===k);if(i<0)i=pal.push(p)-1;key.set(k,i)}return key.get(k)};const N=pal.length;
 for(let z=0;z*A<V.length;z++){const on=Uint8Array.from({length:N},(_,i)=>{const p=pal[i];return p?entry(Array.isArray(p.color)?{...p,color:p.color[z%p.color.length]}:p):0});for(let q=z*A;q<z*A+A;q++)if(V[q])V[q]=on[V[q]]}}
// What touches the model only side by side, or only at an edge, can be held by no bond: such parts get single cells above or below, in the colour of what they are to hold on to
function mend(V,[X,Y,Z]){const A=X*Y,G=V.length,D=[1,-1,X,-X];let added=0;for(let round=0;round<6;round++){const U=new Int32Array(G+1);for(let i=0;i<=G;i++)U[i]=i;const F=i=>{while(U[i]!==i)i=U[i]=U[U[i]];return i};
 for(let i=0;i<G;i++)if(V[i]){const x=i%X,y=(i/X|0)%Y;if(i<A)U[F(i)]=F(G);else if(V[i-A])U[F(i)]=F(i-A);if(x&&x!==CUT&&V[i-1]===V[i])U[F(i)]=F(i-1);if(y&&V[i-X]===V[i])U[F(i)]=F(i-X)}
 let n=0;for(let i=A;i<G-A;i++){if(!V[i]||F(i)===F(G))continue;const x=i%X,y=(i/X|0)%Y;if(!x||!y||x===X-1||y===Y-1)continue;
  search:for(const up of[-A,A]){const q=i+up;if(V[q])continue;for(const d of D)if(!far(q,d,X)&&V[q+d]&&F(q+d)===F(G)){V[q]=V[q+d];U[q]=q;U[F(q)]=F(q+d);U[F(i)]=F(G);n++;break search}
   for(const d of D)if(!far(i,d,X)&&V[i+d]&&F(i+d)===F(G)&&!V[q+d]){V[q]=V[q+d]=V[i];U[F(q)]=F(i);U[F(q+d)]=F(q);U[F(i)]=F(G);n+=2;break search}}}
 added+=n;if(!n)break}return added}
function model(V,[NX,NY,NZ],pal){plain(V,NX*NY,pal);console.log('cells added',mend(V,[NX,NY,NZ]));
 const own=new Int32Array(NX*NY*NZ),stud=new Uint8Array(own.length),P=[null];
 const paint=(n,p)=>{for(let j=0;j<p.d;j++)for(let i=0;i<p.w;i++){const q=p.x+i+NX*(p.y+j+NY*p.z);own[q]=n;stud[q]=n&&!p.t?1:0}};
 {const w=NX,d=NY,f=new Int32Array(w*d);for(let z=0;z<NZ;z++){const odd=z&1,shift=(z>>1)&1,raw=(x,y)=>V[x+NX*(y+NY*z)];let any=0;for(let k=0;k<w*d;k++){const c=V[k+w*d*z];any|=c;f[k]=c?c*2+(z+1<NZ&&V[k+w*d*(z+1)]?1:0):0}if(!any)continue;
  for(let a=0;a<(odd?w:d);a++)for(let b=0;b<(odd?d:w);b++){const x=odd?a:b,y=odd?b:a,c=f[x+w*y];if(!c)continue;const t=!(c&1),first=b===0||!odd&&x===CUT||(odd?raw(x,y-1):raw(x-1,y))!==c>>1;const g=(i,j)=>x+i<w&&y+j<d&&f[x+i+w*(y+j)]===c,thin=!(g(1,0)&&g(0,1));
   search:for(const[s,l]of SZ[t?'tile':'plate']){if(first&&(shift&&l>=6||thin&&odd&&l>2))continue;for(const r of odd?[0,1]:[1,0]){const ww=r?l:s,dd=r?s:l;if(x+ww>w||y+dd>d||x<CUT&&x+ww>CUT)continue;let ok=true;for(let j=0;j<dd&&ok;j++)for(let i=0;i<ww;i++)if(f[x+i+w*(y+j)]!==c){ok=false;break}if(!ok)continue;
     const p={x,y,z,w:ww,d:dd,t,c:c>>1};P.push(p);paint(P.length-1,p);for(let j=0;j<dd;j++)for(let i=0;i<ww;i++)f[x+i+w*(y+j)]=0;break search}}}}}
 // whatever does not hold on gets bridges to its neighbours, as in the falls of Niagara
 const LEN=[8,6,4,3,2],DIR=[[1,0],[-1,0],[0,1],[0,-1]],at=(x,y,z)=>x<0||y<0||z<0||x>=NX||y>=NY||z>=NZ?-1:x+NX*(y+NY*z);let bridges=0,lost=[],same=0,best=1e9,stale=0;
 function rest(p,c){const x1=p.x+p.w,y1=p.y+p.d,r=[],add=(x,y,w,d)=>{if(w>0&&d>0)r.push([x,y,w,d])};add(p.x,p.y,p.w,c.y-p.y);add(p.x,c.y+c.d,p.w,y1-c.y-c.d);add(p.x,c.y,c.x-p.x,c.d);add(c.x+c.w,c.y,x1-c.x-c.w,c.d);const fit=(s,n)=>[8,6,4,3,2,1].find(l=>l<=n&&SZ[p.t?'tile':'plate'].some(([a,b])=>a===Math.min(s,l)&&b===Math.max(s,l)));
  for(let[x,y,w,d]of r)while(w>0&&d>0){const s=Math.min(w,d,2);if(w>=d){for(let k=0;k<w;){const m=fit(s,w-k);P.push({...p,x:x+k,y,w:m,d:s});paint(P.length-1,P.at(-1));k+=m}y+=s;d-=s}else{for(let k=0;k<d;){const m=fit(s,d-k);P.push({...p,x,y:y+k,w:s,d:m});paint(P.length-1,P.at(-1));k+=m}x+=s;w-=s}}}
 for(;;){const up=Int32Array.from(P,(_,i)=>i),F=i=>{while(up[i]!==i)i=up[i]=up[up[i]];return i};
  for(let i=1;i<P.length;i++){const p=P[i];if(!p)continue;if(p.z===0){up[F(i)]=F(0);continue}let was=0;for(let j=0;j<p.d;j++)for(let k=0;k<p.w;k++){const q=p.x+k+NX*(p.y+j+NY*(p.z-1)),o=own[q];if(o!==was&&stud[q]){up[F(i)]=F(o);was=o}}}
  const g=F(0),old=P.length,held=o=>o>0&&o<old&&P[o]&&F(o)===g,map=new Map();for(let i=1;i<old;i++)if(P[i]&&F(i)!==g){const r=F(i);if(!map.has(r))map.set(r,[]);map.get(r).push(i)}
  let made=0;if(same<3)for(const l of map.values()){let k=0;const most=Math.min(4,1+(l.length>>8));
   search:for(const i of l){const p=P[i];if(!p)continue;for(const[dx,dy]of DIR)for(let s=0;s<(dx?p.d:p.w);s++){const ax=dx?(dx>0?p.x+p.w-1:p.x):p.x+s,ay=dy?(dy>0?p.y+p.d-1:p.y):p.y+s,b=at(ax+dx,ay+dy,p.z);if(b<0||!held(own[b])||dx&&Math.max(ax,ax+dx)===CUT)continue;
    const bx=ax+dx,by=ay+dy,lo=at(bx,by,p.z-1),hi=at(bx,by,p.z+1),oB=own[b];if(!(hi>=0&&held(own[hi]))&&!(lo>=0&&held(own[lo])&&stud[lo]))continue;
    const reach=dx?p.w:p.d,len=LEN.find(l=>l-1<=reach&&!(l>4&&!V[at(ax,ay,Math.min(NZ-1,p.z+1))]));if(!len)continue;const c={x:dx>0?bx-len+1:dx<0?bx:ax,y:dy>0?by-len+1:dy<0?by:ay,w:dx?len:1,d:dy?len:1};
    let t=true;for(let u=0;u<len&&t;u++){const q=at(c.x+(dx?u:0),c.y+(dy?u:0),p.z+1);if(q>=0&&own[q])t=false}
    let ok=p.w*p.d===len-1;for(let u=0;u<len&&!ok;u++){const x=c.x+(dx?u:0),y=c.y+(dy?u:0);if(x===bx&&y===by)continue;const m=at(x,y,p.z-1),h=at(x,y,p.z+1);if(m>=0&&own[m]&&stud[m]||h>=0&&own[h])ok=true}if(!ok)continue;
    const q=P[oB];P[i]=null;P[oB]=null;paint(0,p);paint(0,q);const inner=dx?{x:dx>0?c.x:c.x+1,y:c.y,w:len-1,d:1}:{x:c.x,y:dy>0?c.y:c.y+1,w:1,d:len-1};rest(p,inner);rest(q,{x:bx,y:by,w:1,d:1});P.push({...p,...c,t});paint(P.length-1,P.at(-1));made++;if(++k>=most)break search;continue search}}}
  bridges+=made;if(map.size<best*.995){best=map.size;stale=0}else stale++;if(stale>40)same=9;if(!made){for(const l of map.values()){lost.push(l.map(i=>P[i]).filter(Boolean));for(const i of l)if(P[i]){paint(0,P[i]);P[i]=null}}break}}
 lost=lost.filter(l=>l.length).sort((a,b)=>b.length-a.length);let n=P.reduce((s,p)=>s+(p?1:0),0);
 {const h={};for(const l of lost)for(const p of l){const k=pal[p.c].color+' z'+(p.z/20|0)*20;h[k]=(h[k]??0)+1}console.log('loose by colour',Object.entries(h).sort((a,b)=>b[1]-a[1]).slice(0,20).join(' | '))}if(process.env.LOST)writeFileSync('lost.txt',lost.flat().map(p=>[p.x,p.y,p.z,p.w,p.d,p.t?'tile':'plate',pal[p.c].color].join(' ')).join('\n'));console.log('natural',n,'bridges',bridges,'loose groups',lost.length,'bricks',lost.flat().length,'|',lost.slice(0,14).map(l=>`${l.length} ${pal[l[0].c].color} @${[l[0].x,l[0].y,l[0].z]}`).join(' | '));
 // smaller bricks where both halves stand on something that is held straight from below: nothing can come loose
 const split=target=>{if(n>target)throw Error('too many '+n);const dg=new Uint8Array(6e6),below=p=>{if(p.z===0)return true;for(let j=0;j<p.d;j++)for(let i=0;i<p.w;i++){const q=p.x+i+NX*(p.y+j+NY*(p.z-1));if(own[q]&&stud[q]&&dg[own[q]])return true}return false};
  const o=[];for(let i=1;i<P.length;i++)if(P[i])o.push(i);o.sort((a,b)=>P[a].z-P[b].z);for(const i of o)if(below(P[i]))dg[i]=1;const cand=[];P.forEach((p,i)=>{if(p&&dg[i]&&p.w*p.d>1)cand.push(i)});
  while(n<target&&cand.length){const k=(rnd()*cand.length)|0,i=cand[k];cand[k]=cand.at(-1);cand.pop();const p=P[i],wide=p.w>=p.d,l=wide?p.w:p.d,h=l===3?1:l>>1;const p1=wide?{...p,w:h}:{...p,d:h},p2=wide?{...p,x:p.x+h,w:p.w-h}:{...p,y:p.y+h,d:p.d-h};
   if(!below(p1)||!below(p2)||![p1,p2].every(q=>SZ[p.t?'tile':'plate'].some(([a,b])=>a===Math.min(q.w,q.d)&&b===Math.max(q.w,q.d))))continue;P[i]=p1;const m=P.push(p2)-1;dg[m]=1;paint(m,p2);n++;if(p1.w*p1.d>1)cand.push(i);if(p2.w*p2.d>1)cand.push(m)}
  console.log('after splitting',n,'left',cand.length)};
 return{split,list:()=>P.filter(Boolean),n:()=>n}}
const all=[],T='Sagrada Família: ',sizes={};const add=(name,pieces)=>{const b={id:toId('build',T+name),name:T+name,pieces};if(pieces.length>2000||!pieces.length)throw Error(name+' '+pieces.length);all.push(b);return b.id};
function put(name,ps){ps.sort((a,b)=>a.z-b.z||a.y-b.y||a.x-b.x);let lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9];for(const p of ps){lo=[Math.min(lo[0],p.x),Math.min(lo[1],p.y),Math.min(lo[2],p.z)];hi=[Math.max(hi[0],p.x+p.w),Math.max(hi[1],p.y+p.d),Math.max(hi[2],p.z+1)]}
 const conv=(l,o)=>l.map((p,j)=>{const s=Math.min(p.w,p.d),L=Math.max(p.w,p.d),b=`${p.t?'tile':'plate'}-${s}x${L}`;sizes[b]=(sizes[b]??0)+1;return{id:'p'+(j+1),brick:b,pos:[p.x-o[0],p.y-o[1],p.z-o[2]],...(p.w>p.d?{rot:1}:{}),...p.look}});let id;
 if(ps.length<=2000)id=add(name,conv(ps,lo));else{const root=[];for(let i=0;i*2000<ps.length;i++){const l=ps.slice(i*2000,i*2000+2000),o=[Math.min(...l.map(p=>p.x)),Math.min(...l.map(p=>p.y)),l[0].z];root.push({id:'t'+(i+1),build:add(`${name} ${i+1}`,conv(l,o)),pos:o.map((q,a)=>q-lo[a])})}id=add(name,root)}
 return{id,lo,size:hi.map((h,a)=>h-lo[a]),n:ps.length}}
const {pal,dim,o:[OX,OY]}=JSON.parse(readFileSync('meta.json')),church=model(readFileSync('v.raw'),dim,pal);church.split(TARGET);if(church.n()!==TARGET)throw Error('not reached');
// blocks: the two sides of the cut, the nave and the choir, and four in height
const ZS=[0,240,480,720,dim[2]],NAMES=['Base','Towers','Spires','Tops'],out={},parts=new Map();for(let k=0;k<4;k++)for(const y of['nave','choir'])for(const x of['west','east'])parts.set(`${NAMES[k]} ${y} ${x}`,[]);
for(const p of church.list())parts.get(`${NAMES[ZS.findIndex((_,k)=>p.z<ZS[k+1])]} ${p.y<104?'nave':'choir'} ${p.x<CUT?'west':'east'}`).push({...p,look:pal[p.c]});
for(const[name,l]of parts)if(l.length){const r=put(name,l);out[name]={id:r.id,lo:[r.lo[0]+OX,r.lo[1]+OY,r.lo[2]],size:r.size,n:r.n};console.log(name,r.n,r.size.join('x'))}
// the square: 8 x 8 cells of the city are one tile, drawn four times as large
{const l=[];const hs=(a,b)=>((Math.imul(a*73+b*179+7,2654435761)>>>0)/2**32);for(let i=0;i<40;i++)for(let j=0;j<44;j++){const x=i*8-160+4,y=j*8-80+4;const pond=((x-126)/24)**2+((y-132)/42)**2;let c=(i+j)%2?151:503,k={};
  if(x>90||x<-108){c=hs(i>>1,j)<.18?74:10;if(Math.abs(y-132)<7||y<-64||y>264)c=78}if(x>90&&pond<1){c=pond>.72?15:321;if(pond<=.72)k={glowColor:'#2c86c8',glow:.22}}
  if((x>82&&x<=90)||(x<-100&&x>=-108)||y<-60&&Math.abs(x)<100||y>236&&Math.abs(x)<100)c=8;l.push({brick:'tile-2x2',pos:[i*2,j*2,0],color:c,...k})}
 out.square={id:add('Square',l.map((p,i)=>({id:'p'+(i+1),...p})))}}
for(const[nm,cs]of[['Tree A',[2,10,2]],['Tree B',[10,10,10,27,10,74]]]){const l=[];for(let z=0;z<21;z+=3)l.push({brick:'round-brick-1x1',pos:[6,6,z],color:70});
 for(let z=0;z<27;z++){const r=5.6*Math.sqrt(1-((z-13)/14.4)**2);for(let y=0;y<12;y+=2)for(let x=0;x<12;x+=2){if(Math.hypot(x+1-6.5,y+1-6.5)<Math.max(r,1.6))l.push({brick:'plate-2x2',pos:[x+(z&1&&x<10?1:0),y+(z&1&&y<10?1:0),21+z],color:cs[(Math.abs(Math.imul(x*31+y*17+z*13,2654435761))>>>8)%cs.length]})}}
 const seen=new Set(),ok=l.filter(p=>{if(p.brick[0]==='r')return true;const c=[];for(const a of[0,1])for(const b of[0,1])c.push([p.pos[0]+a,p.pos[1]+b,p.pos[2]].join());if(c.some(q=>seen.has(q)))return false;c.forEach(q=>seen.add(q));return true});out[nm]={id:add(nm,ok.map((p,i)=>({id:'p'+(i+1),...p})))}}
const by=new Map(all.map(b=>[b.id,b]));if(by.size!==all.length)throw Error('ids');const lib={brick:i=>e.BUILTIN.brick(i),build:i=>by.get(i)};let total=0;
for(const[k,o]of Object.entries(out)){const c=e.checkBuild(by.get(o.id),lib),a=c.analysis;if(o.lo)total+=a.pieces.length;o.n=a.pieces.length;if(c.problems.length||a.overlaps.length||(!o.lo&&a.loose.length)||(o.size&&String(o.size)!==String(a.size)))throw Error('CHECK '+k+JSON.stringify(c.problems).slice(0,300));}
console.log('CHURCH',total,'builds',all.length,'MB',(JSON.stringify(all).length/1e6).toFixed(1),sizes);
rmSync('final',{recursive:true,force:true});mkdirSync('final');all.forEach((b,i)=>writeFileSync(`final/${b.id}.json`,JSON.stringify(b)));writeFileSync('out.json',JSON.stringify(out));
