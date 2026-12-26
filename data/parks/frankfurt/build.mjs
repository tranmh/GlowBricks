// voxels -> bricks -> builds. `node --max-old-space-size=14000 build.mjs dry` only counts. TOTAL=n in the environment: smaller bricks until the first scene has exactly n.
// Fields are 128 cells wide and at most 256 layers high, the most that a build may be, so no brick crosses their borders. Reads and writes the current folder.
import {readFileSync,writeFileSync,mkdirSync,rmSync} from 'fs';
import {river} from './river.mjs';
const {toId}=await import(new URL('../../../dist/server/store.js',import.meta.url));
const DRY=process.argv[2]==='dry',TOTAL=+(process.env.TOTAL??0),B=128,T0=Date.now();
const SZ={plate:[[4,8],[4,4],[2,8],[2,6],[2,4],[2,3],[2,2],[1,8],[1,6],[1,4],[1,3],[1,2],[1,1]],tile:[[2,4],[2,2],[1,4],[1,3],[1,2],[1,1]]};
let seed=11;const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/2**32};
function model(V,[NX,NY,NZ],pal,partOf){
 const own=new Int32Array(NX*NY*NZ),stud=new Uint8Array(own.length),P=[null];
 const cross=(x,y,w,d)=>(x/B|0)!==((x+w-1)/B|0)||(y/B|0)!==((y+d-1)/B|0);
 const paint=(n,p)=>{for(let j=0;j<p.d;j++)for(let i=0;i<p.w;i++){const q=p.x+i+NX*(p.y+j+NY*p.z);own[q]=n;stud[q]=n&&!p.t?1:0}};
 {const w=NX,d=NY,f=new Int32Array(w*d);for(let z=0;z<NZ;z++){const odd=z&1,shift=(z>>1)&1,raw=(x,y)=>V[x+NX*(y+NY*z)];let any=0;const hi=k=>z+1<NZ&&V[k+w*d*(z+1)],out=k=>z&&V[k+w*d*z]&&!V[k+w*d*(z-1)]&&!hi(k);/* what sticks out joins the bricks behind it */
  for(let k=0;k<w*d;k++){const c=V[k+w*d*z];any|=c;if(!c){f[k]=0;continue}const x=k%w,n=q=>V[q+w*d*z]===c&&out(q);f[k]=c*2+(hi(k)||out(k)||z&&(x&&n(k-1)||x+1<w&&n(k+1)||k>=w&&n(k-w)||k+w<w*d&&n(k+w))?1:0)}if(!any)continue;
  for(let a=0;a<(odd?w:d);a++)for(let b=0;b<(odd?d:w);b++){const x=odd?a:b,y=odd?b:a,c=f[x+w*y];if(!c)continue;const t=!(c&1),first=b===0||(odd?raw(x,y-1):raw(x-1,y))!==c>>1;const g=(i,j)=>x+i<w&&y+j<d&&f[x+i+w*(y+j)]===c,thin=!(g(1,0)&&g(0,1));
   search:for(const[s,l]of SZ[t?'tile':'plate']){if(first&&(shift&&l>=6||thin&&odd&&l>2))continue;for(const r of odd?[0,1]:[1,0]){const ww=r?l:s,dd=r?s:l;if(x+ww>w||y+dd>d||cross(x,y,ww,dd))continue;let ok=true;for(let j=0;j<dd&&ok;j++)for(let i=0;i<ww;i++)if(f[x+i+w*(y+j)]!==c){ok=false;break}if(!ok)continue;
     const p={x,y,z,w:ww,d:dd,t,c:c>>1,part:partOf(x,y,z)};P.push(p);paint(P.length-1,p);for(let j=0;j<dd;j++)for(let i=0;i<ww;i++)f[x+i+w*(y+j)]=0;break search}}}}}
 // whatever does not hold on gets bridges to its neighbours, as in the falls of Niagara
 const LEN=[8,6,4,3,2],DIR=[[1,0],[-1,0],[0,1],[0,-1]],at=(x,y,z)=>x<0||y<0||z<0||x>=NX||y>=NY||z>=NZ?-1:x+NX*(y+NY*z);let bridges=0,lost=[],same=0,best=1e9,stale=0;
 function rest(p,c){const x1=p.x+p.w,y1=p.y+p.d,r=[],add=(x,y,w,d)=>{if(w>0&&d>0)r.push([x,y,w,d])};add(p.x,p.y,p.w,c.y-p.y);add(p.x,c.y+c.d,p.w,y1-c.y-c.d);add(p.x,c.y,c.x-p.x,c.d);add(c.x+c.w,c.y,x1-c.x-c.w,c.d);const fit=(s,n)=>[8,6,4,3,2,1].find(l=>l<=n&&SZ[p.t?'tile':'plate'].some(([a,b])=>a===Math.min(s,l)&&b===Math.max(s,l)));
  for(let[x,y,w,d]of r)while(w>0&&d>0){const s=Math.min(w,d,2);if(w>=d){for(let k=0;k<w;){const m=fit(s,w-k);P.push({...p,x:x+k,y,w:m,d:s});paint(P.length-1,P.at(-1));k+=m}y+=s;d-=s}else{for(let k=0;k<d;){const m=fit(s,d-k);P.push({...p,x,y:y+k,w:s,d:m});paint(P.length-1,P.at(-1));k+=m}x+=s;w-=s}}}
 for(;;){const up=Int32Array.from(P,(_,i)=>i),F=i=>{while(up[i]!==i)i=up[i]=up[up[i]];return i};
  for(let i=1;i<P.length;i++){const p=P[i];if(!p)continue;if(p.z===0){up[F(i)]=F(0);continue}let was=0;for(let j=0;j<p.d;j++)for(let k=0;k<p.w;k++){const q=p.x+k+NX*(p.y+j+NY*(p.z-1)),o=own[q];if(o!==was&&stud[q]){up[F(i)]=F(o);was=o}}}
  const g=F(0),old=P.length,held=o=>o>0&&o<old&&P[o]&&F(o)===g,map=new Map();for(let i=1;i<old;i++)if(P[i]&&F(i)!==g){const r=F(i);if(!map.has(r))map.set(r,[]);map.get(r).push(i)}
  let made=0;if(same<3)for(const l of map.values()){let k=0;const most=Math.min(4,1+(l.length>>8));
   search:for(const i of l){const p=P[i];if(!p)continue;for(const[dx,dy]of DIR)for(let s=0;s<(dx?p.d:p.w);s++){const ax=dx?(dx>0?p.x+p.w-1:p.x):p.x+s,ay=dy?(dy>0?p.y+p.d-1:p.y):p.y+s,b=at(ax+dx,ay+dy,p.z);if(b<0||!held(own[b]))continue;
    const bx=ax+dx,by=ay+dy,lo=at(bx,by,p.z-1),hi=at(bx,by,p.z+1),oB=own[b];if(!(hi>=0&&held(own[hi]))&&!(lo>=0&&held(own[lo])&&stud[lo]))continue;
    const reach=dx?p.w:p.d,len=LEN.find(l=>l-1<=reach&&!(l>4&&!V[at(ax,ay,Math.min(NZ-1,p.z+1))]));if(!len)continue;const c={x:dx>0?bx-len+1:dx<0?bx:ax,y:dy>0?by-len+1:dy<0?by:ay,w:dx?len:1,d:dy?len:1};if(cross(c.x,c.y,c.w,c.d))continue;
    let t=true;for(let u=0;u<len&&t;u++){const q=at(c.x+(dx?u:0),c.y+(dy?u:0),p.z+1);if(q>=0&&own[q])t=false}
    let ok=p.w*p.d===len-1;for(let u=0;u<len&&!ok;u++){const x=c.x+(dx?u:0),y=c.y+(dy?u:0);if(x===bx&&y===by)continue;const m=at(x,y,p.z-1),h=at(x,y,p.z+1);if(m>=0&&own[m]&&stud[m]||h>=0&&own[h])ok=true}if(!ok)continue;
    const q=P[oB];P[i]=null;P[oB]=null;paint(0,p);paint(0,q);const inner=dx?{x:dx>0?c.x:c.x+1,y:c.y,w:len-1,d:1}:{x:c.x,y:dy>0?c.y:c.y+1,w:1,d:len-1};rest(p,inner);rest(q,{x:bx,y:by,w:1,d:1});P.push({...p,...c,t});paint(P.length-1,P.at(-1));made++;if(++k>=most)break search;continue search}}}
  bridges+=made;if(map.size<best*.995){best=map.size;stale=0}else stale++;if(stale>8)same=9;if(!made){for(const l of map.values()){lost.push(l.map(i=>P[i]).filter(Boolean));for(const i of l)if(P[i]){paint(0,P[i]);P[i]=null}}break}}
 lost=lost.filter(l=>l.length).sort((a,b)=>b.length-a.length);let n=P.reduce((s,p)=>s+(p?1:0),0);
 {const h={};for(const l of lost){const k=pal[l[0].c].color;h[k]=(h[k]??0)+1}console.log('loose by colour',JSON.stringify(Object.entries(h).sort((a,b)=>b[1]-a[1]).slice(0,16)))}console.log('natural',n,'of cells',P.reduce((s,p)=>s+(p?p.w*p.d:0),0),'bridges',bridges,'loose groups',lost.length,'bricks',lost.flat().length,'|',lost.slice(0,14).map(l=>`${l.length} ${pal[l[0].c].color} @${[l[0].x,l[0].y,l[0].z]}`).join(' | '));
 // smaller bricks where both halves stand on something that is held straight from below: nothing can come loose
 const split=target=>{if(n>target)throw Error('too many '+n);const dg=new Uint8Array(24e6),below=p=>{if(p.z===0)return true;for(let j=0;j<p.d;j++)for(let i=0;i<p.w;i++){const q=p.x+i+NX*(p.y+j+NY*(p.z-1));if(own[q]&&stud[q]&&dg[own[q]])return true}return false};
  const o=[];for(let i=1;i<P.length;i++)if(P[i])o.push(i);o.sort((a,b)=>P[a].z-P[b].z);for(const i of o)if(below(P[i]))dg[i]=1;const cand=[];const seen=p=>{for(let j=-1;j<=p.d;j++)for(let i=-1;i<=p.w;i++){const x=p.x+i,y=p.y+j;if(x<0||y<0||x>=NX||y>=NY)return true;const edge=i<0||j<0||i===p.w||j===p.d;if(!own[x+NX*(y+NY*(edge?p.z:Math.min(NZ-1,p.z+1)))])return true}return false};
  const later=[];P.forEach((p,i)=>{if(p&&dg[i]&&p.w*p.d>1)(seen(p)?later:cand).push(i)});console.log('enclosed, can be split',cand.length,'visible',later.length);
  while(n<target){if(!cand.length){if(!later.length)break;console.log('enclosed ones done at',n);for(const i of later)cand.push(i);later.length=0}const k=(rnd()*cand.length)|0,i=cand[k];cand[k]=cand.at(-1);cand.pop();const p=P[i],wide=p.w>=p.d,l=wide?p.w:p.d,h=l===3?1:l>>1;const p1=wide?{...p,w:h}:{...p,d:h},p2=wide?{...p,x:p.x+h,w:p.w-h}:{...p,y:p.y+h,d:p.d-h};
   if(!below(p1)||!below(p2)||![p1,p2].every(q=>SZ[p.t?'tile':'plate'].some(([a,b])=>a===Math.min(q.w,q.d)&&b===Math.max(q.w,q.d))))continue;P[i]=p1;const m=P.push(p2)-1;dg[m]=1;paint(m,p2);n++;if(p1.w*p1.d>1)cand.push(i);if(p2.w*p2.d>1)cand.push(m)}
  console.log('after splitting',n,'left',cand.length)};
 return{split,list:()=>P.filter(Boolean),n:()=>n}}
let bytes=0;if(!DRY){rmSync('final',{recursive:true,force:true});mkdirSync('final')}
const all=[],T='Frankfurt: ',sizes={};const add=(name,pieces)=>{if(DRY)return toId('build',T+name);const b={id:toId('build',T+name),name:T+name,pieces};if(pieces.length>2000||!pieces.length)throw Error(name+' '+pieces.length);all.push(b.id);const j=JSON.stringify(b);bytes+=j.length;writeFileSync(`final/${b.id}.json`,j);return b.id};
function put(name,ps){ps.sort((a,b)=>a.z-b.z||a.y-b.y||a.x-b.x);let lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9];for(const p of ps){lo=[Math.min(lo[0],p.x),Math.min(lo[1],p.y),Math.min(lo[2],p.z)];hi=[Math.max(hi[0],p.x+p.w),Math.max(hi[1],p.y+p.d),Math.max(hi[2],p.z+1)]}
 const conv=(l,o)=>l.map((p,j)=>{const s=Math.min(p.w,p.d),L=Math.max(p.w,p.d),b=`${p.t?'tile':'plate'}-${s}x${L}`;sizes[b]=(sizes[b]??0)+1;return{id:'p'+(j+1),brick:b,pos:[p.x-o[0],p.y-o[1],p.z-o[2]],...(p.w>p.d?{rot:1}:{}),...(p.look??LOOK[p.c])}});let id;
 if(ps.length<=2000)id=add(name,conv(ps,lo));else{const root=[];for(let i=0;i*2000<ps.length;i++){const l=ps.slice(i*2000,i*2000+2000),o=[Math.min(...l.map(p=>p.x)),Math.min(...l.map(p=>p.y)),l[0].z];root.push({id:'t'+(i+1),build:add(`${name} ${i+1}`,conv(l,o)),pos:o.map((q,a)=>q-lo[a])})}id=add(name,root)}
 const size=hi.map((h,a)=>h-lo[a]);if(size[0]>B||size[1]>B||size[2]>256)throw Error(name+' is too large: '+size);return{id,lo,size,n:ps.length}}
const meta=JSON.parse(readFileSync('meta.json')),ex=JSON.parse(readFileSync('extras.json')),out={...meta,pal:0,parts:{},extra:{},groups:{}};
const dots=(V,[a,b])=>{const l=[];V.forEach((c,k)=>{if(c)l.push({x:k%a,y:(k/a|0)%b,z:k/a/b|0,w:1,d:1,c})});return l};const COUNT=ex.count; // how many of each are in the first scene
for(const[k,name]of Object.entries(ex.names)){const l=ex.loose.includes(k)?dots(readFileSync(k+'.raw'),ex.items[k]):model(readFileSync(k+'.raw'),ex.items[k],ex.pal,()=>0).list();out.extra[k]=put(name,l.map(p=>({...p,look:ex.pal[p.c]})))}
let LOOK=meta.pal;const parts=[],index=new Map(),roofs=Object.entries(meta.roofs); // name: [x0,x1,y0,y1,z0,z1]
const partOf=(x,y,z)=>{const r=roofs.find(([,h])=>x>=h[0]&&x<h[1]&&y>=h[2]&&y<h[3]&&z>=h[4]&&z<h[5]);const n=r?r[0]:`Feld ${1+(x/B|0)}-${1+(y/B|0)}`;if(!index.has(n)){index.set(n,parts.length);parts.push(n)}return index.get(n)};
const town=model(readFileSync('v.raw'),meta.dim,meta.pal,partOf),extras=Object.entries(COUNT).reduce((t,[k,n])=>t+n*out.extra[k].n,0);console.log('extras',extras,'s',(Date.now()-T0)/1e3);
if(DRY){console.log("extras",Object.entries(out.extra).map(([k,v])=>k+":"+v.n+" "+v.size).join(" | "));const cb={};for(const p of town.list()){const c=meta.pal[p.c].color;(cb[c]??=[0,0])[0]++;cb[c][1]+=p.w*p.d}console.log(Object.entries(cb).sort((a,b)=>b[1][0]-a[1][0]).slice(0,45).map(([c,[k,v]])=>`${c} ${k} (${(v/k).toFixed(1)})`).join('  '));process.exit()}
if(TOTAL){town.split(TOTAL-extras);if(town.n()!==TOTAL-extras)throw Error('not reached')}
{const by=parts.map(()=>[]),raw=readFileSync('river.raw'),R=new Int16Array(raw.buffer,raw.byteOffset,raw.length/2),wet=new Set(meta.river);for(const p of town.list())by[p.part].push(p);parts.forEach((name,i)=>{if(by[i].length)out.parts[name]=put(name,river(by[i],meta.w-1,p=>wet.has(p.c),(x,y)=>R[x+meta.dim[0]*y]));by[i]=null})}
// Common parents: a scene has room for 64 actors, and the town alone has more than 60. Parts of the town, or what stands still in it, become one actor.
const group=(name,l)=>{const lo=[0,1,2].map(a=>Math.min(...l.map(([p,at])=>at[a]))),hi=[0,1,2].map(a=>Math.max(...l.map(([p,at,r])=>at[a]+p.size[r&&a<2?1-a:a])));if(hi.some((h,a)=>h-lo[a]>[B,B,256][a]))throw Error(name+' is too large');
 out.groups[name]={id:add(name,l.map(([p,at,rot],i)=>({id:'t'+(i+1),build:p.id,pos:at.map((q,a)=>q-lo[a]),...(rot?{rot}:{})}))),lo,size:hi.map((h,a)=>h-lo[a]),n:l.reduce((t,[p])=>t+p.n,0)}};
{const P=out.parts,X=out.extra,p=k=>[P[k],P[k].lo],S='Dach des Hauptbahnhofs Süd',N='Dach des Hauptbahnhofs Nord',{g,w}=meta;
 group('Feld 1-3 mit Dach',[p('Feld 1-3'),p(S)]);group('Feld 1-4 mit Dach',[p('Feld 1-4'),p(N)]);
 group('Feld 1-3 mit Dach und Zug',[p('Feld 1-3'),p(S),[X.ice,[42,355,g+2],1]]);group('Feld 2-3 mit Straßenbahn',[p('Feld 2-3'),[X.tram,[209,310,g],2]]);
 group('Schiffe auf dem Main',[[X.frachter,[467,164,w],1],[X.schiff,[496,147,w],1],[X.achter,[560,147,w],1]])} // they sail together: at most 128 cells from end to end
if(new Set(all).size!==all.length)throw Error('ids');
out.total=Object.values(out.parts).reduce((s,p)=>s+p.n,0)+extras;console.log('MODEL',Object.values(out.parts).reduce((s,p)=>s+p.n,0),'+',extras,'builds',all.length,'MB',(bytes/1e6).toFixed(1),sizes,Object.entries(out.extra).map(([k,v])=>k+':'+v.n+' '+v.size).join(' | '));
writeFileSync('out.json',JSON.stringify(out));console.log('s',(Date.now()-T0)/1e3);
