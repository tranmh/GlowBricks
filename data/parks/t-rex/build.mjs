// v.raw, meta.json -> final/, out.json: bricks for the whole animal at once, then cut into blocks and into builds of at most 2000 bricks. It has exactly TARGET bricks: the tiling needs fewer, the rest comes from splitting.
// First the bones, which also have to hold together without the flesh (the story shows the skeleton alone), then the flesh around them.
// LOST=1 writes the bricks that nothing holds, which are left out, to lost.txt (x y z w d brick colour)
import {readFileSync,writeFileSync,mkdirSync,rmSync} from 'fs';
const e=await import(new URL('../../../dist/engine/index.js',import.meta.url));const {toId}=await import(new URL('../../../dist/server/store.js',import.meta.url));
const TARGET=1000000,BIG=40; // a group of bones that hangs in the air without the flesh stays if it has so many bricks
const {pal,bone,dim:[NX,NY,NZ],o:[OX,OY]}=JSON.parse(readFileSync('meta.json')),V=readFileSync('v.raw'),A=NX*NY,G=A*NZ,CUT=NY/2,T0=Date.now(),secs=()=>'s '+((Date.now()-T0)/1e3).toFixed(0);
const far=(q,d)=>{const y=(q/NX|0)%NY;return d===NX&&y+1===CUT||d===-NX&&y===CUT}; // no brick crosses y = CUT: there the animal is cut open in the story
let seed=11;const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/2**32};
const SZ={plate:[[2,8],[2,6],[2,4],[2,3],[2,2],[1,8],[1,6],[1,4],[1,3],[1,2],[1,1]],tile:[[2,4],[2,2],[1,4],[1,3],[1,2],[1,1]]},CORE=[[2,8],[2,6],[2,4],[2,3],[2,2]];
// a colour may be a list of codes that take turns from layer to layer: every layer gets the entry of the code that is laid there, and equal entries become one, but never a bone and flesh
const isBone=pal.map((p,i)=>bone.includes(i));let INNER;
{const key=new Map(),N=pal.length,entry=(p,b)=>{const k=b+JSON.stringify(p);if(!key.has(k)){key.set(k,pal.push(p)-1);isBone.push(b)}return key.get(k)};
 for(let z=0;z<NZ;z++){const on=Uint8Array.from({length:N},(_,i)=>{const p=pal[i];return p?entry(Array.isArray(p.color)?{...p,color:p.color[z%p.color.length]}:p,isBone[i]):0});for(let q=z*A;q<z*A+A;q++)if(V[q])V[q]=on[V[q]]}
 INNER=key.get('false'+JSON.stringify({color:4}));if(pal.length>255)throw Error('too many colours')}
// What touches the animal only side by side, or only at an edge, can be held by no bond: such parts get single cells above or below, in the colour of what they are to hold on to
function mend(){const D=[1,-1,NX,-NX];let added=0;for(let round=0;round<6;round++){const U=new Int32Array(G+1);for(let i=0;i<=G;i++)U[i]=i;const F=i=>{while(U[i]!==i)i=U[i]=U[U[i]];return i};
 for(let i=0;i<G;i++)if(V[i]){const x=i%NX,y=(i/NX|0)%NY;if(i<A)U[F(i)]=F(G);else if(V[i-A])U[F(i)]=F(i-A);if(x&&V[i-1]===V[i])U[F(i)]=F(i-1);if(y&&y!==CUT&&V[i-NX]===V[i])U[F(i)]=F(i-NX)}
 let n=0;for(let i=A;i<G-A;i++){if(!V[i]||F(i)===F(G))continue;const x=i%NX,y=(i/NX|0)%NY;if(!x||!y||x===NX-1||y===NY-1)continue;
  search:for(const up of[-A,A]){const q=i+up;if(V[q])continue;for(const d of D)if(!far(q,d)&&V[q+d]&&F(q+d)===F(G)){V[q]=V[q+d];U[q]=q;U[F(q)]=F(q+d);U[F(i)]=F(G);n++;break search}
   for(const d of D)if(!far(i,d)&&V[i+d]&&F(i+d)===F(G)&&!V[q+d]){V[q]=V[q+d]=V[i];U[F(q)]=F(i);U[F(q+d)]=F(q);U[F(i)]=F(G);n+=2;break search}}}
 added+=n;if(!n)break}return added}
console.log('cells added',mend(),secs());
const own=new Int32Array(G),stud=new Uint8Array(G),P=[null];
const paint=(n,p)=>{for(let k=0;k<p.h;k++)for(let j=0;j<p.d;j++)for(let i=0;i<p.w;i++){const q=p.x+i+NX*(p.y+j+NY*(p.z+k));own[q]=n;stud[q]=n&&!p.t?1:0}},put1=p=>paint(P.push(p)-1,p);
const same=(x,y,z,w,d,h,f)=>{for(let k=0;k<h;k++)for(let j=0;j<d;j++)for(let i=0;i<w;i++)if(!f(x+i+NX*(y+j+NY*(z+k))))return false;return true};
// the flesh deep inside: real bricks, three layers high
function core(){let n=0;for(let z=0;z+3<=NZ;z+=3){const odd=z/3&1;for(let y=0;y<NY;y++)for(let x=0;x<NX;x++){const q=x+NX*(y+NY*z);if(V[q]!==INNER||own[q])continue;
  search:for(const[s,l]of CORE)for(const r of odd?[0,1]:[1,0]){const w=r?l:s,d=r?s:l;if(x+w>NX||y+d>NY||y<CUT&&y+d>CUT||!same(x,y,z,w,d,3,q=>V[q]===INNER&&!own[q]))continue;put1({x,y,z,w,d,h:3,t:false,c:INNER});n++;break search}}}return n}
function plates(b){const f=new Int32Array(A);for(let z=0;z<NZ;z++){const odd=z&1,shift=(z>>1)&1,raw=(x,y)=>V[x+NX*(y+NY*z)];let any=0;for(let k=0;k<A;k++){const q=k+A*z,c=own[q]||isBone[V[q]]!==b?0:V[q];any|=c;f[k]=c?c*2+(z+1<NZ&&V[q+A]?1:0):0}if(!any)continue;
  for(let a=0;a<(odd?NX:NY);a++)for(let b=0;b<(odd?NY:NX);b++){const x=odd?a:b,y=odd?b:a,c=f[x+NX*y];if(!c)continue;const t=!(c&1),first=b===0||odd&&y===CUT||(odd?raw(x,y-1):raw(x-1,y))!==c>>1;const g=(i,j)=>x+i<NX&&y+j<NY&&f[x+i+NX*(y+j)]===c,thin=!(g(1,0)&&g(0,1));
   search:for(const[s,l]of SZ[t?'tile':'plate']){if(first&&(shift&&l>=6||thin&&odd&&l>2))continue;for(const r of odd?[0,1]:[1,0]){const w=r?l:s,d=r?s:l;if(x+w>NX||y+d>NY||y<CUT&&y+d>CUT)continue;let ok=true;for(let j=0;j<d&&ok;j++)for(let i=0;i<w;i++)if(f[x+i+NX*(y+j)]!==c){ok=false;break}if(!ok)continue;
     put1({x,y,z,w,d,h:1,t,c:c>>1});for(let j=0;j<d;j++)for(let i=0;i<w;i++)f[x+i+NX*(y+j)]=0;break search}}}}}
// which bricks hold on to each other. what: the bricks that count
function groups(what){const up=Int32Array.from(P,(_,i)=>i),F=i=>{while(up[i]!==i)i=up[i]=up[up[i]];return i};
 for(let i=1;i<P.length;i++){const p=P[i];if(!p||!what(p))continue;if(p.z===0){up[F(i)]=F(0);continue}let was=0;for(let j=0;j<p.d;j++)for(let k=0;k<p.w;k++){const q=p.x+k+NX*(p.y+j+NY*(p.z-1)),o=own[q];if(o!==was&&stud[q]&&what(P[o])){up[F(i)]=F(o);was=o}}}
 const m=new Map();for(let i=1;i<P.length;i++)if(P[i]&&what(P[i])){const r=F(i);if(!m.has(r))m.set(r,[]);m.get(r).push(i)}return{F,m}}
// whatever does not hold on gets bridges to its neighbours, as in the falls of Niagara. Returns what is left out
const LEN=[8,6,4,3,2],DIR=[[1,0],[-1,0],[0,1],[0,-1]],at=(x,y,z)=>x<0||y<0||z<0||x>=NX||y>=NY||z>=NZ?-1:x+NX*(y+NY*z);
function rest(p,c){const x1=p.x+p.w,y1=p.y+p.d,r=[],add=(x,y,w,d)=>{if(w>0&&d>0)r.push([x,y,w,d])};add(p.x,p.y,p.w,c.y-p.y);add(p.x,c.y+c.d,p.w,y1-c.y-c.d);add(p.x,c.y,c.x-p.x,c.d);add(c.x+c.w,c.y,x1-c.x-c.w,c.d);const fit=(s,n)=>[8,6,4,3,2,1].find(l=>l<=n&&SZ[p.t?'tile':'plate'].some(([a,b])=>a===Math.min(s,l)&&b===Math.max(s,l)));
 for(let[x,y,w,d]of r)while(w>0&&d>0){const s=Math.min(w,d,2);if(w>=d){for(let k=0;k<w;){const m=fit(s,w-k);put1({...p,x:x+k,y,w:m,d:s});k+=m}y+=s;d-=s}else{for(let k=0;k<d;){const m=fit(s,d-k);put1({...p,x,y:y+k,w:s,d:m});k+=m}x+=s;w-=s}}}
function hold(name,b,what){let bridges=0,best=1e9,stale=0,stop=false;for(let round=0;;round++){const{F,m}=groups(what),g=F(0),old=P.length,good=new Set([g]);if(b)for(const[r,l]of m)if(l.length>=BIG)good.add(r);for(const r of good)m.delete(r);
  const held=o=>o>0&&o<old&&P[o]&&what(P[o])&&good.has(F(o));let made=0;if(!stop)for(const l of m.values()){let k=0;const most=Math.min(4,1+(l.length>>8));
   search:for(const i of l){const p=P[i];if(!p||p.h>1)continue;for(const[dx,dy]of DIR)for(let s=0;s<(dx?p.d:p.w);s++){const ax=dx?(dx>0?p.x+p.w-1:p.x):p.x+s,ay=dy?(dy>0?p.y+p.d-1:p.y):p.y+s,b=at(ax+dx,ay+dy,p.z);if(b<0||!held(own[b])||P[own[b]].h>1||isBone[P[own[b]].c]!==isBone[p.c]||dy&&Math.max(ay,ay+dy)===CUT)continue;
    const bx=ax+dx,by=ay+dy,lo=at(bx,by,p.z-1),hi=at(bx,by,p.z+1),oB=own[b];if(!(hi>=0&&held(own[hi]))&&!(lo>=0&&held(own[lo])&&stud[lo]))continue;
    const reach=dx?p.w:p.d,len=LEN.find(l=>l-1<=reach&&!(l>4&&!V[at(ax,ay,Math.min(NZ-1,p.z+1))]));if(!len)continue;const c={x:dx>0?bx-len+1:dx<0?bx:ax,y:dy>0?by-len+1:dy<0?by:ay,w:dx?len:1,d:dy?len:1};
    let t=true;for(let u=0;u<len&&t;u++){const q=at(c.x+(dx?u:0),c.y+(dy?u:0),p.z+1);if(q>=0&&V[q])t=false}
    let ok=p.w*p.d===len-1;for(let u=0;u<len&&!ok;u++){const x=c.x+(dx?u:0),y=c.y+(dy?u:0);if(x===bx&&y===by)continue;const m=at(x,y,p.z-1),h=at(x,y,p.z+1);if(m>=0&&own[m]&&stud[m]||h>=0&&own[h])ok=true}if(!ok)continue;
    const q=P[oB];P[i]=null;P[oB]=null;paint(0,p);paint(0,q);const inner=dx?{x:dx>0?c.x:c.x+1,y:c.y,w:len-1,d:1}:{x:c.x,y:dy>0?c.y:c.y+1,w:1,d:len-1};rest(p,inner);rest(q,{x:bx,y:by,w:1,d:1});put1({...p,...c,t});made++;if(++k>=most)break search;continue search}}}
  bridges+=made;if(m.size<best*.995){best=m.size;stale=0}else stale++;if(stale>40)stop=true;
  if(!made){const lost=[...m.values()].map(l=>l.map(i=>P[i]).filter(Boolean)).filter(l=>l.length).sort((a,b)=>b.length-a.length);for(const l of m.values())for(const i of l)if(P[i]){paint(0,P[i]);P[i]=null}
   const h={};for(const l of lost)for(const p of l){const k=pal[p.c].color+' x'+(p.x/56|0)*56+' z'+(p.z/75|0)*75;h[k]=(h[k]??0)+1}console.log(name,'rounds',round,'bridges',bridges,'loose groups',lost.length,'bricks',lost.flat().length,secs(),'|',lost.slice(0,12).map(l=>`${l.length} ${pal[l[0].c].color} @${[l[0].x,l[0].y,l[0].z]}`).join(' | '),'|| by place',Object.entries(h).sort((a,b)=>b[1]-a[1]).slice(0,14).join(' | '));
   if(b)console.log('groups of bones that only the flesh holds',good.size-1);return lost.flat()}}}
plates(true);const small=hold('BONES',true,p=>isBone[p.c]);
// bones that nothing but flesh would hold become the flesh or skin beside them, or they would hang in the air in the skeleton; claws stay, and are laid again with the flesh
{let turned=0;const stay=[];for(const p of small){if([0,308,423].includes(pal[p.c].color)){stay.push([p.x,p.y,p.z]);continue}for(let j=0;j<p.d;j++)for(let i=0;i<p.w;i++){const q=p.x+i+NX*(p.y+j+NY*p.z);let c=0;for(const d of[1,-1,NX,-NX,A,-A,2,-2,2*NX,-2*NX])if(!c&&q+d>=0&&q+d<G&&V[q+d]&&!isBone[V[q+d]])c=V[q+d];if(c){V[q]=c;turned++}else stay.push([p.x+i,p.y+j,p.z])}}console.log('cells of bone turned into flesh',turned,'bricks that stay',stay.length,stay.join(' '))}
console.log('core bricks',core());plates(false);plates(true);const lost=hold('ALL',false,()=>true);if(process.env.LOST)writeFileSync('lost.txt',lost.map(p=>[p.x,p.y,p.z,p.w,p.d,p.t?'tile':'plate',pal[p.c].color].join(' ')).join('\n'));
let n=P.reduce((s,p)=>s+(p?1:0),0);console.log('natural',n,secs());if(n>TARGET)throw Error('too many '+n);
// smaller plates where both halves stand on something that is held straight from below: nothing can come loose
{const dg=new Uint8Array(P.length+2e6),below=p=>{if(p.z===0)return true;for(let j=0;j<p.d;j++)for(let i=0;i<p.w;i++){const q=p.x+i+NX*(p.y+j+NY*(p.z-1));if(own[q]&&stud[q]&&dg[own[q]]&&(!isBone[p.c]||isBone[P[own[q]].c]))return true}return false};
 const o=[];for(let i=1;i<P.length;i++)if(P[i])o.push(i);o.sort((a,b)=>P[a].z-P[b].z);for(const i of o)if(below(P[i]))dg[i]=1;const cand=[];P.forEach((p,i)=>{if(p&&dg[i]&&p.h===1&&p.w*p.d>1)cand.push(i)});
 while(n<TARGET&&cand.length){const k=(rnd()*cand.length)|0,i=cand[k];cand[k]=cand.at(-1);cand.pop();const p=P[i],wide=p.w>=p.d,l=wide?p.w:p.d,h=l===3?1:l>>1;const p1=wide?{...p,w:h}:{...p,d:h},p2=wide?{...p,x:p.x+h,w:p.w-h}:{...p,y:p.y+h,d:p.d-h};
  if(!below(p1)||!below(p2)||![p1,p2].every(q=>SZ[p.t?'tile':'plate'].some(([a,b])=>a===Math.min(q.w,q.d)&&b===Math.max(q.w,q.d))))continue;P[i]=p1;const m=P.push(p2)-1;dg[m]=1;paint(m,p2);n++;if(p1.w*p1.d>1)cand.push(i);if(p2.w*p2.d>1)cand.push(m)}
 console.log('after splitting',n,'left',cand.length,secs());if(n!==TARGET)throw Error('not reached')}
const all=[],T='T-Rex: ',sizes={};const add=(name,pieces)=>{const b={id:toId('build',T+name),name:T+name,pieces};if(pieces.length>2000||!pieces.length)throw Error(name+' '+pieces.length);all.push(b);return b.id};
function put(name,ps){ps.sort((a,b)=>a.z-b.z||a.y-b.y||a.x-b.x);let lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9];for(const p of ps){lo=[Math.min(lo[0],p.x),Math.min(lo[1],p.y),Math.min(lo[2],p.z)];hi=[Math.max(hi[0],p.x+p.w),Math.max(hi[1],p.y+p.d),Math.max(hi[2],p.z+p.h)]}
 const root=[];for(let i=0;i*2000<ps.length;i++){const l=ps.slice(i*2000,i*2000+2000),o=[Math.min(...l.map(p=>p.x)),Math.min(...l.map(p=>p.y)),l[0].z];
  root.push({id:'t'+(i+1),build:add(`${name} ${i+1}`,l.map((p,j)=>{const s=Math.min(p.w,p.d),L=Math.max(p.w,p.d),b=`${p.h===3?'brick':p.t?'tile':'plate'}-${s}x${L}`;sizes[b]=(sizes[b]??0)+1;return{id:'p'+(j+1),brick:b,pos:[p.x-o[0],p.y-o[1],p.z-o[2]],...(p.w>p.d?{rot:1}:{}),...pal[p.c]}})),pos:o.map((q,a)=>q-lo[a])})}
 return{id:add(name,root),lo:[lo[0]+OX,lo[1]+OY,lo[2]],size:hi.map((h,a)=>h-lo[a]),n:ps.length}}
// blocks: flesh and bones, the half with y < 0 (front) and the other one, seven pieces from the head to the tip of the tail; what is higher than 256 layers is cut once more
const XS=[[112,'Kopf'],[224],[330,'Bauch'],[440,'Huefte'],[552,'Schwanz 1'],[664,'Schwanz 2'],[NX,'Schwanz 3']];
const block=p=>{const x=p.x+p.w/2,z=p.z;if(z<312&&x>=224)return z<150?'Fuss':'Bein';const i=XS.findIndex(([e])=>x<e);if(i===1)return z<537?'Brust':'Hals';return XS[i][1]+(i===2||i===3?z<470?' unten':' oben':'')};
const out={},parts=new Map();for(const p of P)if(p){const k=`${isBone[p.c]?'Knochen':'Koerper'} ${p.y<CUT?'vorn':'hinten'} ${block(p)}`;if(!parts.has(k))parts.set(k,[]);parts.get(k).push(p)}
for(const k of[...parts.keys()].sort((a,b)=>(a[1]==='n')-(b[1]==='n')||0)){out[k]=put(k,parts.get(k));console.log(k,out[k].n,out[k].size.join('x'))}
if(new Set(all.map(b=>b.id)).size!==all.length)throw Error('ids');
console.log('T-REX',Object.values(out).reduce((s,o)=>s+o.n,0),'builds',all.length,'MB',(JSON.stringify(all).length/1e6).toFixed(1),sizes,secs());
rmSync('final',{recursive:true,force:true});mkdirSync('final');for(const b of all)writeFileSync(`final/${b.id}.json`,JSON.stringify(b));writeFileSync('out.json',JSON.stringify(out));
