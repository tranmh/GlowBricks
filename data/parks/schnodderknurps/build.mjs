// voxels -> bricks -> builds. `node build.mjs dry` only counts. TOTAL=n in the environment: smaller bricks until there are exactly n.
// The function model is that of donnerbucht/build.mjs, with room for the bricks of their own shape in meta.json.
import {readFileSync,writeFileSync,mkdirSync,rmSync} from 'fs';
const {toId}=await import('../../../dist/server/store.js');
const DRY=process.argv[2]==='dry',TOTAL=+(process.env.TOTAL??0),B=126,MAX=128;
const SZ={block:[[2,8],[2,6],[2,4],[2,3],[2,2],[1,8],[1,6],[1,4],[1,3],[1,2],[1,1]],slope:[[1,4],[1,2],[1,1]]}; // a voxel is one block high
let seed=11;const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/2**32};
function model(V,[NX,NY,NZ],pal,fix){
 const own=new Int32Array(NX*NY*NZ),stud=new Uint8Array(own.length),P=[null];
 const cross=(x,y,w,d)=>x+w>(x/B|0)*B+MAX||y+d>(y/B|0)*B+MAX;
 const paint=(n,p)=>{for(let j=0;j<p.d;j++)for(let i=0;i<p.w;i++){const q=p.x+i+NX*(p.y+j+NY*p.z);own[q]=n;stud[q]=n&&!p.t?1:0}};
 const FREE=255; // voxels of the bricks of their own shape: nothing holds on them, but they hold like all others
 for(const p of fix){P.push({...p,t:true,fixed:true});for(let k=0;k<p.h;k++)paint(P.length-1,{...p,t:true,z:p.z+k})};
 {const w=NX,d=NY,f=new Int32Array(w*d);for(let z=0;z<NZ;z++){const odd=z&1,shift=(z>>1)&1,raw=(x,y)=>V[x+NX*(y+NY*z)];let any=0;const hi=k=>z+1<NZ&&V[k+w*d*(z+1)],out=k=>z&&V[k+w*d*z]&&!V[k+w*d*(z-1)]&&!hi(k);/* what sticks out joins the bricks behind it */
  for(let k=0;k<w*d;k++){const c=V[k+w*d*z];any|=c;f[k]=0;if(!c||c===FREE)continue;const x=k%w,y=k/w|0,s=(i,j)=>x+i<0||y+j<0||x+i>=w||y+j>=d?0:V[k+i+w*j+w*d*z]; // a step on the surface becomes a slope that falls to the open side
   const r=hi(k)||out(k)?-1:[[0,-1],[1,0],[0,1],[-1,0]].findIndex(([i,j])=>!s(i,j)&&s(-i,-j));f[k]=c*8+(r<0?1:r+2)}if(!any)continue;
  for(let a=0;a<(odd?w:d);a++)for(let b=0;b<(odd?d:w);b++){const x=odd?a:b,y=odd?b:a,c=f[x+w*y];if(!c)continue;const dir=(c&7)-2,t=dir>=0,first=b===0||(odd?raw(x,y-1):raw(x-1,y))!==c>>3;const g=(i,j)=>x+i<w&&y+j<d&&f[x+i+w*(y+j)]===c,thin=!(g(1,0)&&g(0,1));
   search:for(const[s,l]of SZ[t?'slope':'block']){if(!t&&first&&(shift&&l>=6||thin&&odd&&l>2))continue;for(const r of odd?[0,1]:[1,0]){const ww=r?l:s,dd=r?s:l;if(t&&(dir&1?ww:dd)>1)continue;if(x+ww>w||y+dd>d||cross(x,y,ww,dd))continue;let ok=true;for(let j=0;j<dd&&ok;j++)for(let i=0;i<ww;i++)if(f[x+i+w*(y+j)]!==c){ok=false;break}if(!ok)continue;
     const p={x,y,z,w:ww,d:dd,t,dir,c:c>>3};P.push(p);paint(P.length-1,p);for(let j=0;j<dd;j++)for(let i=0;i<ww;i++)f[x+i+w*(y+j)]=0;break search}}}}}
 // whatever does not hold on gets bridges to its neighbours, as in the falls of Niagara
 const LEN=[8,6,4,3,2],DIR=[[1,0],[-1,0],[0,1],[0,-1]],at=(x,y,z)=>x<0||y<0||z<0||x>=NX||y>=NY||z>=NZ?-1:x+NX*(y+NY*z);let bridges=0,lost=[],same=0,best=1e9,stale=0;
 function rest(p,c){const x1=p.x+p.w,y1=p.y+p.d,r=[],add=(x,y,w,d)=>{if(w>0&&d>0)r.push([x,y,w,d])};add(p.x,p.y,p.w,c.y-p.y);add(p.x,c.y+c.d,p.w,y1-c.y-c.d);add(p.x,c.y,c.x-p.x,c.d);add(c.x+c.w,c.y,x1-c.x-c.w,c.d);const fit=(s,n)=>[8,6,4,3,2,1].find(l=>l<=n&&SZ.block.some(([a,b])=>a===Math.min(s,l)&&b===Math.max(s,l)));
  for(let[x,y,w,d]of r)while(w>0&&d>0){const s=Math.min(w,d,2);if(w>=d){for(let k=0;k<w;){const m=fit(s,w-k);P.push({...p,t:false,x:x+k,y,w:m,d:s});paint(P.length-1,P.at(-1));k+=m}y+=s;d-=s}else{for(let k=0;k<d;){const m=fit(s,d-k);P.push({...p,t:false,x,y:y+k,w:s,d:m});paint(P.length-1,P.at(-1));k+=m}x+=s;w-=s}}}
 for(;;){const up=Int32Array.from(P,(_,i)=>i),F=i=>{while(up[i]!==i)i=up[i]=up[up[i]];return i};
  for(let i=1;i<P.length;i++){const p=P[i];if(!p)continue;if(p.z===0){up[F(i)]=F(0);continue}let was=0;for(let j=0;j<p.d;j++)for(let k=0;k<p.w;k++){const q=p.x+k+NX*(p.y+j+NY*(p.z-1)),o=own[q];if(o!==was&&stud[q]){up[F(i)]=F(o);was=o}}}
  const g=F(0),old=P.length,held=o=>o>0&&o<old&&P[o]&&F(o)===g,map=new Map();for(let i=1;i<old;i++)if(P[i]&&F(i)!==g){const r=F(i);if(!map.has(r))map.set(r,[]);map.get(r).push(i)}
  let made=0;if(same<3)for(const l of map.values()){let k=0;const most=Math.min(4,1+(l.length>>8));
   search:for(const i of l){const p=P[i];if(!p||p.fixed)continue;for(const[dx,dy]of DIR)for(let s=0;s<(dx?p.d:p.w);s++){const ax=dx?(dx>0?p.x+p.w-1:p.x):p.x+s,ay=dy?(dy>0?p.y+p.d-1:p.y):p.y+s,b=at(ax+dx,ay+dy,p.z);if(b<0||!held(own[b])||P[own[b]].fixed)continue;
    const bx=ax+dx,by=ay+dy,lo=at(bx,by,p.z-1),hi=at(bx,by,p.z+1),oB=own[b];if(!(hi>=0&&held(own[hi]))&&!(lo>=0&&held(own[lo])&&stud[lo]))continue;
    const reach=dx?p.w:p.d,len=LEN.find(l=>l-1<=reach&&!(l>4&&!V[at(ax,ay,Math.min(NZ-1,p.z+1))]));if(!len)continue;const c={x:dx>0?bx-len+1:dx<0?bx:ax,y:dy>0?by-len+1:dy<0?by:ay,w:dx?len:1,d:dy?len:1};if(cross(c.x,c.y,c.w,c.d))continue;
    let t=true;for(let u=0;u<len&&t;u++){const q=at(c.x+(dx?u:0),c.y+(dy?u:0),p.z+1);if(q>=0&&own[q])t=false}
    let ok=p.w*p.d===len-1;for(let u=0;u<len&&!ok;u++){const x=c.x+(dx?u:0),y=c.y+(dy?u:0);if(x===bx&&y===by)continue;const m=at(x,y,p.z-1),h=at(x,y,p.z+1);if(m>=0&&own[m]&&stud[m]||h>=0&&own[h])ok=true}if(!ok)continue;
    const q=P[oB];P[i]=null;P[oB]=null;paint(0,p);paint(0,q);const inner=dx?{x:dx>0?c.x:c.x+1,y:c.y,w:len-1,d:1}:{x:c.x,y:dy>0?c.y:c.y+1,w:1,d:len-1};rest(p,inner);rest(q,{x:bx,y:by,w:1,d:1});P.push({...p,...c,t:false});paint(P.length-1,P.at(-1));made++;if(++k>=most)break search;continue search}}}
  bridges+=made;if(map.size<best*.995){best=map.size;stale=0}else stale++;if(stale>8)same=9;if(!made){for(const l of map.values()){lost.push(l.map(i=>P[i]).filter(Boolean));for(const i of l)if(P[i]){paint(0,P[i]);P[i]=null}}break}}
 lost=lost.filter(l=>l.length).sort((a,b)=>b.length-a.length);let n=P.reduce((s,p)=>s+(p?1:0),0);
 {const h={};for(const l of lost){const k=pal[l[0].c].color;h[k]=(h[k]??0)+1}console.log('loose by colour',JSON.stringify(Object.entries(h).sort((a,b)=>b[1]-a[1]).slice(0,16)))}console.log('natural',n,'bridges',bridges,'loose groups',lost.length,'bricks',lost.flat().length,'|',lost.slice(0,14).map(l=>`${l.length} ${pal[l[0].c].color} @${[l[0].x,l[0].y,l[0].z]}`).join(' | '));
 // smaller bricks where both halves stand on something that is held straight from below: nothing can come loose
 const split=target=>{if(n>target)throw Error('too many '+n);const dg=new Uint8Array(24e6),below=p=>{if(p.z===0)return true;for(let j=0;j<p.d;j++)for(let i=0;i<p.w;i++){const q=p.x+i+NX*(p.y+j+NY*(p.z-1));if(own[q]&&stud[q]&&dg[own[q]])return true}return false};
  const o=[];for(let i=1;i<P.length;i++)if(P[i])o.push(i);o.sort((a,b)=>P[a].z-P[b].z);for(const i of o)if(below(P[i]))dg[i]=1;const cand=[];const seen=p=>{for(let j=-1;j<=p.d;j++)for(let i=-1;i<=p.w;i++){const x=p.x+i,y=p.y+j;if(x<0||y<0||x>=NX||y>=NY)return true;const edge=i<0||j<0||i===p.w||j===p.d;if(!own[x+NX*(y+NY*(edge?p.z:Math.min(NZ-1,p.z+1)))])return true}return false};
  const later=[];P.forEach((p,i)=>{if(p&&!p.fixed&&dg[i]&&p.w*p.d>1)(seen(p)?cand:later).push(i)});console.log('visible, can be split',cand.length,'enclosed',later.length);
  while(n<target){if(!cand.length){if(!later.length)break;console.log('visible ones done at',n);cand.push(...later.splice(0,later.length))}const k=(rnd()*cand.length)|0,i=cand[k];cand[k]=cand.at(-1);cand.pop();const p=P[i],wide=p.w>=p.d,l=wide?p.w:p.d,h=l===3?1:l>>1;const p1=wide?{...p,w:h}:{...p,d:h},p2=wide?{...p,x:p.x+h,w:p.w-h}:{...p,y:p.y+h,d:p.d-h};
   if(!below(p1)||!below(p2)||![p1,p2].every(q=>SZ[p.t?'slope':'block'].some(([a,b])=>a===Math.min(q.w,q.d)&&b===Math.max(q.w,q.d))))continue;P[i]=p1;const m=P.push(p2)-1;dg[m]=1;paint(m,p2);n++;if(p1.w*p1.d>1)cand.push(i);if(p2.w*p2.d>1)cand.push(m)}
  console.log('after splitting',n,'left',cand.length)};
 return{split,list:()=>P.filter(Boolean),n:()=>n}}
const NAME='Schnodderknurps',TEXT='Die hässlichste Figur aus genau 10.000 Steinen: drei verschiedene Augen, nur eine Augenbraue, sieben Zehen an einem Fuß und eine Fliege, die nicht mehr weg will. Die Nase läuft, und die Pickel leuchten im Dunkeln.';
const meta=JSON.parse(readFileSync('meta.json')),fig=model(readFileSync('v.raw'),meta.dim,meta.pal,meta.fix);
if(DRY){const c={};for(const p of fig.list()){const k=p.fixed?p.brick:meta.pal[p.c].color;(c[k]??=[0,0])[0]++;c[k][1]+=p.w*p.d}console.log(Object.entries(c).sort((a,b)=>b[1][0]-a[1][0]).map(([k,[n,v]])=>`${k} ${n} (${(v/n).toFixed(1)})`).join('  '));process.exit()}
if(TOTAL){fig.split(TOTAL);if(fig.n()!==TOTAL)throw Error('not reached')}
// a build holds at most 2000 pieces, so the figure is cut into layers, from the feet to the hat
const PARTS=[1,2,3,4,5,6,7,8].map(n=>'Teil '+n),all=[],sizes={},ps=fig.list().map(p=>({...p,z:p.z*2})).sort((a,b)=>a.z-b.z||a.y-b.y||a.x-b.x),root=[];
const lo=[0,1,2].map(a=>Math.min(...ps.map(p=>[p.x,p.y,p.z][a]))),size=[Math.max(...ps.map(p=>p.x+p.w)),Math.max(...ps.map(p=>p.y+p.d)),Math.max(...ps.map(p=>p.z+2*(p.h??1)))].map((h,a)=>h-lo[a]);
// Every part shall hold on its own: what hangs from the part above goes there, and what stands beside the rest of its part on the one below goes down.
// The heights of the cuts are tried out until no part is too large.
{const at=new Map(),key=(x,y,z)=>x+NX*(y+NY*z),[NX,NY]=meta.dim;ps.forEach((p,n)=>{p.up=[];p.down=[];for(let j=0;j<p.d;j++)for(let i=0;i<p.w;i++)at.set(key(p.x+i,p.y+j,p.z),n)});
 for(const p of ps){const s=new Set();for(let j=0;j<p.d;j++)for(let i=0;i<p.w;i++){const n=at.get(key(p.x+i,p.y+j,p.z-2));if(n!==undefined&&!ps[n].t)s.add(n)}for(const n of s){p.down.push(ps[n]);ps[n].up.push(p)}}
 const sorted=()=>{for(let moved=1,round=0;moved;round++){if(round>20)return false;moved=0;for(let i=0;i<PARTS.length;i++){const mine=ps.filter(p=>p.part===i),floor=Math.min(...mine.map(p=>p.z)),seen=new Set();for(const p of mine){if(seen.has(p))continue;const l=[p];seen.add(p);for(const q of l)for(const n of[...q.up,...q.down])if(n.part===i&&!seen.has(n)){seen.add(n);l.push(n)}
  if(l.some(q=>q.z===floor))continue;const down=l.flatMap(q=>q.down.map(n=>n.part)).filter(n=>n<i),up=l.flatMap(q=>q.up.map(n=>n.part)).filter(n=>n>i);if(!down.length&&!up.length)continue;const to=down.length?Math.max(...down):Math.min(...up);for(const q of l)q.part=to;moved+=l.length}}}return true};
 const N=PARTS.length,count=()=>PARTS.map((_,i)=>ps.filter(p=>p.part===i).length);let k=0,ok=false;for(;k<3000&&!ok;k++){const cut=PARTS.slice(1).map((_,i)=>ps[Math.min(ps.length-1,Math.round(ps.length*(i+1+(k?(rnd()-.5)*1.6:0))/N))].z).sort((a,b)=>a-b);for(const p of ps)p.part=cut.filter(z=>p.z>=z).length;ok=sorted()&&count().every(n=>n>=100&&n<=2000)}
 if(!ok)throw Error('no parts');console.log('parts',count().join(' '),'at try',k)}
PARTS.forEach((name,i)=>{const l=ps.filter(p=>p.part===i),o=[Math.min(...l.map(p=>p.x)),Math.min(...l.map(p=>p.y)),l[0].z];
 const pieces=l.map((p,j)=>{const s=Math.min(p.w,p.d),L=Math.max(p.w,p.d),b=p.brick??(p.t?`slope-${L}x1`:`block-${s}x${L}`);sizes[b]=(sizes[b]??0)+1;return{id:'p'+(j+1),brick:b,pos:[p.x-o[0],p.y-o[1],p.z-o[2]],...(p.fixed?{}:p.t?p.dir?{rot:p.dir}:{}:p.w>p.d?{rot:1}:{}),...meta.pal[p.c]}});
 if(!l.length||l.length>2000)throw Error(name+' '+l.length);const n=`${NAME}: ${name}`,b={id:toId('build',n),name:n,pieces};all.push(b);root.push({id:'t'+(i+1),build:b.id,pos:o.map((q,a)=>q-lo[a])})});
all.push({id:toId('build',NAME),name:NAME,description:TEXT,pieces:root});if(new Set(all.map(b=>b.id)).size!==all.length)throw Error('ids');
rmSync('final',{recursive:true,force:true});mkdirSync('final');for(const b of all)writeFileSync(`final/${b.id}.json`,JSON.stringify(b));writeFileSync('out.json',JSON.stringify({id:all.at(-1).id,n:ps.length,size,parts:all.slice(0,-1).map(b=>b.id)}));
console.log('MODEL',ps.length,'size',size.join('x'),'builds',all.length,all.map(b=>b.id+':'+b.pieces.length).join(' '));console.log(JSON.stringify(sizes));
