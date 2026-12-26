// Voxels to bricks: node build.mjs [dry]. v.raw and meta.json of the current folder -> final/, out.json. dry only counts.
// Every field of 128 x 128 cells is laid by itself, in the best of eight bonds, and holds by itself. TOTAL: all bricks of the scene, with trees, cars, people and what moves; what the tiling needs less is made up by splitting.
import {readFileSync,writeFileSync,mkdirSync,rmSync} from 'fs';import {Worker,isMainThread,parentPort,workerData} from 'worker_threads';
const TOTAL=1000000,S=128,T0=Date.now();
const SZ={plate:[[4,8],[4,4],[2,8],[2,6],[2,4],[2,3],[2,2],[1,8],[1,6],[1,4],[1,3],[1,2],[1,1]],tile:[[2,4],[2,2],[1,4],[1,3],[1,2],[1,1]]};
// What touches the model only side by side, or only at an edge, can be held by no bond: such parts get single cells above or below, in the colour of what they are to hold on to
function mend(V,[X,Y,Z],taken){const A=X*Y,G=V.length,D=[1,-1,X,-X];let added=0;for(let round=0;round<6;round++){const U=new Int32Array(G+1);for(let i=0;i<=G;i++)U[i]=i;const F=i=>{while(U[i]!==i)i=U[i]=U[U[i]];return i};
 for(let i=0;i<G;i++)if(V[i]){const x=i%X,y=(i/X|0)%Y;if(i<A)U[F(i)]=F(G);else if(V[i-A])U[F(i)]=F(i-A);if(x&&V[i-1]===V[i])U[F(i)]=F(i-1);if(y&&V[i-X]===V[i])U[F(i)]=F(i-X)}
 let n=0;for(let i=A;i<G-A;i++){if(!V[i]||F(i)===F(G))continue;const x=i%X,y=(i/X|0)%Y;if(!x||!y||x===X-1||y===Y-1)continue;
  search:for(const up of[-A,A]){const q=i+up;if(V[q]||taken[q])continue;for(const d of D)if(V[q+d]&&F(q+d)===F(G)){V[q]=V[q+d];U[q]=q;U[F(q)]=F(q+d);U[F(i)]=F(G);n++;break search}
   for(const d of D)if(V[i+d]&&F(i+d)===F(G)&&!V[q+d]&&!taken[q+d]){V[q]=V[q+d]=V[i];U[F(q)]=F(i);U[F(q+d)]=F(q);U[F(i)]=F(G);n+=2;break search}}}
 added+=n;if(!n)break}return added}
const BR=[[2,8],[2,6],[2,4],[2,3],[2,2],[1,8],[1,6],[1,4],[1,3],[1,2]];
if(!isMainThread){
 const {sab,pal,items,dim:[GX,GY,NZ]}=workerData,big=new Uint8Array(sab),store=new Map();
 function natural(sx,sy){let best;for(let b=0;b<8;b++){const r=lay(sx,sy,b);if(!best||r.lost.length<best.lost.length||r.lost.length===best.lost.length&&r.n<best.n)best=r}store.set(sx+','+sy,best.keep);const{keep,...told}=best;return told}
 function lay(sx,sy,bond){
  const NX=S,NY=S,A=NX*NY,SIZE=A*NZ,V=new Uint8Array(SIZE);for(let z=0;z<NZ;z++)for(let y=0;y<S;y++)V.set(big.subarray(sx*S+GX*(sy*S+y+GY*z),sx*S+GX*(sy*S+y+GY*z)+S),NX*(y+NY*z));const taken=new Uint8Array(SIZE); // where trees, cars and people stand
  for(const[k,i,j,z,r]of items)if(i>>7===sx&&j>>7===sy){const[w,d,h]=k.startsWith('baum')?[4,4,12]:k.startsWith('auto')?r?[2,1,2]:[1,2,2]:k.startsWith('mensch')?[1,1,2]:k==='tanne1'?[2,2,8]:[2,2,7];for(let c=z;c<Math.min(NZ,z+h);c++)for(let b=0;b<d;b++)taken.fill(1,(i&127)+NX*((j&127)+b+NY*c),(i&127)+w+NX*((j&127)+b+NY*c))}
  const mended=mend(V,[NX,NY,NZ],taken);
  const own=new Int32Array(SIZE),stud=new Uint8Array(SIZE),P=[null];
  const paint=(n,p)=>{for(let h=0;h<(p.h??1);h++)for(let j=0;j<p.d;j++)for(let i=0;i<p.w;i++){const q=p.x+i+NX*(p.y+j+NY*(p.z+h));own[q]=n;stud[q]=n&&!p.t?1:0}};
  // Where one colour stands three layers high it is laid with real bricks first: windows, walls, pillars in the ground. on[]: a course begins here, counted from where the colour begins
  const on=new Uint8Array(SIZE);for(let q=0;q<A;q++)for(let z=0;z<NZ;){const c=V[q+A*z];let n=1;while(z+n<NZ&&V[q+A*(z+n)]===c)n++;if(c&&!pal[c].stud)for(let k=0;k+3<=n&&(k+3<n||z+n<NZ&&V[q+A*(z+n)]);k+=3)on[q+A*(z+k)]=1;z+=n}
  for(let z=0;z<NZ;z++){const odd=(z/3^bond)&1,free=(x,y,c)=>x<S&&y<S&&on[x+S*y+A*z]&&V[x+S*y+A*z]===c&&!own[x+S*y+A*z];for(let a=0;a<S;a++)for(let b=0;b<S;b++){const x=odd?a:b,y=odd?b:a,c=V[x+S*y+A*z];if(!c||!free(x,y,c))continue;
   search:for(const[s,l]of BR)for(const r of odd?[0,1]:[1,0]){const w=r?l:s,d=r?s:l;let ok=true;for(let j=0;j<d&&ok;j++)for(let i=0;i<w;i++)if(!free(x+i,y+j,c)){ok=false;break}if(!ok)continue;const p={x,y,z,w,d,h:3,t:false,c};P.push(p);paint(P.length-1,p);break search}}}
  const f=new Int32Array(A);
  for(let z=0;z<NZ;z++){const odd=(z^bond)&1,shift=(z>>1^bond>>1)&1,raw=(x,y)=>V[x+NX*(y+NY*z)];let any=0;for(let q=0;q<A;q++){const c=own[q+A*z]?0:V[q+A*z];any|=c;f[q]=c?c*2+(pal[c].stud||z+1<NZ&&V[q+A*(z+1)]?1:0):0}if(!any)continue;
   for(let a=0;a<S;a++)for(let b=0;b<S;b++){const x=odd?a:b,y=odd?b:a,c=f[x+S*y];if(!c)continue;const t=!(c&1),first=b===0||(odd?raw(x,y-1):raw(x-1,y))!==c>>1,g=(i,j)=>x+i<S&&y+j<S&&f[x+i+S*(y+j)]===c,thin=!(g(1,0)&&g(0,1));
    search:for(const[s,l]of SZ[t?'tile':'plate']){if(first&&(shift&&l>=6||thin&&odd&&l>(bond&4?3:2)))continue;for(const r of odd?[0,1]:[1,0]){const ww=r?l:s,dd=r?s:l;if(x+ww>S||y+dd>S)continue;let ok=true;for(let j=0;j<dd&&ok;j++)for(let i=0;i<ww;i++)if(f[x+i+S*(y+j)]!==c){ok=false;break}if(!ok)continue;
      const p={x,y,z,w:ww,d:dd,t,c:c>>1};P.push(p);paint(P.length-1,p);for(let j=0;j<dd;j++)for(let i=0;i<ww;i++)f[x+i+S*(y+j)]=0;break search}}}}
  const LEN=[8,6,4,3,2],DIR=[[1,0],[-1,0],[0,1],[0,-1]],at=(x,y,z)=>x<0||y<0||z<0||x>=NX||y>=NY||z>=NZ?-1:x+NX*(y+NY*z);let bridges=0,lost=[],same=0,prev=-1,passes=0,tries=0;
  const cut1=(p,x,y,w,d)=>{while(w>0&&d>0){const wide=w>=d,s=Math.min(w,d,2),fit=n=>[8,6,4,3,2,1].find(l=>l<=n&&SZ[p.t?'tile':'plate'].some(([a,b])=>a===Math.min(s,l)&&b===Math.max(s,l)));for(let k=0;k<(wide?w:d);){const m=fit((wide?w:d)-k);P.push(wide?{...p,x:x+k,y,w:m,d:s}:{...p,x,y:y+k,w:s,d:m});paint(P.length-1,P.at(-1));k+=m}if(wide){y+=s;d-=s}else{x+=s;w-=s}}};
  function rest(p,c){const x1=p.x+p.w,y1=p.y+p.d;cut1(p,p.x,p.y,p.w,c.y-p.y);cut1(p,p.x,c.y+c.d,p.w,y1-c.y-c.d);cut1(p,p.x,c.y,c.x-p.x,c.d);cut1(p,c.x+c.w,c.y,x1-c.x-c.w,c.d)}
  for(;;){const up=Int32Array.from(P,(_,i)=>i),F=i=>{while(up[i]!==i)i=up[i]=up[up[i]];return i};
   for(let i=1;i<P.length;i++){const p=P[i];if(!p)continue;if(p.z===0){up[F(i)]=F(0);continue}for(let j=0;j<p.d;j++)for(let k=0;k<p.w;k++){const q=p.x+k+NX*(p.y+j+NY*(p.z-1));if(stud[q])up[F(i)]=F(own[q])}}
   const g=F(0),old=P.length,held=o=>o>0&&o<old&&P[o]&&F(o)===g,map=new Map();for(let i=1;i<old;i++)if(P[i]&&F(i)!==g){const r=F(i);if(!map.has(r))map.set(r,[]);map.get(r).push(i)}
   let made=0;if(same<3&&++passes<40*(tries+1))for(const l of map.values()){let k=0;const most=Math.min(4,1+(l.length>>8));
    search:for(const i of l){const p=P[i];if(!p||p.h)continue;for(const[dx,dy]of DIR)for(let s=0;s<(dx?p.d:p.w);s++){const ax=dx?(dx>0?p.x+p.w-1:p.x):p.x+s,ay=dy?(dy>0?p.y+p.d-1:p.y):p.y+s,bx=ax+dx,by=ay+dy,b=at(bx,by,p.z);if(b<0||!held(own[b])||P[own[b]].h)continue;
      const lo=at(bx,by,p.z-1),hi=at(bx,by,p.z+1),oB=own[b],q=P[oB];if(!(hi>=0&&held(own[hi])&&!q.t||lo>=0&&held(own[lo])&&stud[lo]))continue;
      const reach=dx?p.w:p.d,len=LEN.find(l=>l-1<=reach&&!(l>4&&!(at(ax,ay,p.z+1)>=0&&V[at(ax,ay,p.z+1)]))),c={x:dx>0?bx-len+1:bx,y:dy>0?by-len+1:by,w:dx?len:1,d:dy?len:1};if(!dx)c.x=ax;if(!dy)c.y=ay;let bare=!pal[p.c].stud;for(let u=0;u<len&&bare;u++){const q=at(c.x+(dx?u:0),c.y+(dy?u:0),p.z),h=q+A;if(h<SIZE&&own[h]||V[q]&&pal[V[q]].stud)bare=false}
      let ok=p.w*p.d===len-1;for(let u=0;u<len&&!ok;u++){const x=c.x+(dx?u:0),y=c.y+(dy?u:0);if(x===bx&&y===by)continue;const m=at(x,y,p.z-1),h=at(x,y,p.z+1);if(m>=0&&stud[m]||!p.t&&h>=0&&own[h])ok=true}if(!ok)continue;
      P[i]=null;P[oB]=null;paint(0,p);paint(0,q);rest(p,dx?{x:dx>0?c.x:c.x+1,y:c.y,w:len-1,d:1}:{x:c.x,y:dy>0?c.y:c.y+1,w:1,d:len-1});rest(q,{x:bx,y:by,w:1,d:1});P.push({...p,...c,t:bare});paint(P.length-1,P.at(-1));made++;if(++k>=most)break search;continue search}}}
   bridges+=made;same=made===prev?same+1:0;prev=made;if(!made&&map.size&&tries++<4){ // real bricks in and around what is left become plates again, then once more
    same=0;const go=new Set;for(const l of map.values())for(const i of l){const p=P[i];if(p.h)go.add(i);for(let k=0;k<(p.h??1);k++)for(let j=-1;j<=p.d;j++)for(let u=-1;u<=p.w;u++){const m=at(p.x+u,p.y+j,p.z+k),o=m<0?0:own[m];if(o&&P[o].h)go.add(o)}}
    for(const i of go){const{h,...p}=P[i];P[i]=null;for(let k=0;k<h;k++){P.push({...p,z:p.z+k});paint(P.length-1,P.at(-1))}}continue}
   if(!made){for(const l of map.values())for(const i of l)if(P[i]){lost.push([pal[P[i].c].color,P[i].x+sx*S,P[i].y+sy*S,P[i].z]);paint(0,P[i]);P[i]=null}break}}
  // three equal plates on each other become one real brick
  const upon=(p,h)=>{const j=p.z+h<NZ?own[p.x+NX*(p.y+NY*(p.z+h))]:0,q=P[j];return q&&!q.t&&!q.h&&q.c===p.c&&q.x===p.x&&q.y===p.y&&q.w===p.w&&q.d===p.d&&q.z===p.z+h?j:0};
  let merged=0;for(const i of P.map((_,i)=>i).filter(i=>P[i]).sort((a,b)=>P[a].z-P[b].z)){const p=P[i];if(!p||p.t||p.h||Math.min(p.w,p.d)>2)continue;const a=upon(p,1),b=a&&upon(p,2);if(!b)continue;P[a]=P[b]=null;p.h=3;paint(i,p);merged++}
  let n=0;for(const p of P)if(p)n++;return{n,bridges,lost,merged,mended,keep:{P,own,stud,paint,NX,NY}}}
 function split(sx,sy,target){const{P,own,stud,paint,NX,NY}=store.get(sx+','+sy);let seed=11+sx*97+sy*1009;const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/2**32};let n=0;for(const p of P)if(p)n++;
  const dg=[],below=p=>{if(p.z===0)return true;for(let j=0;j<p.d;j++)for(let i=0;i<p.w;i++){const q=p.x+i+NX*(p.y+j+NY*(p.z-1));if(stud[q]&&dg[own[q]])return true}return false};
  const o=[];P.forEach((p,i)=>p&&o.push(i));o.sort((a,b)=>P[a].z-P[b].z);for(const i of o)if(below(P[i]))dg[i]=1;const cand=o.filter(i=>dg[i]&&P[i].w*P[i].d>1);
  while(n<target&&cand.length){const k=(rnd()*cand.length)|0,i=cand[k];cand[k]=cand.at(-1);cand.pop();const p=P[i],wide=p.w>=p.d,l=wide?p.w:p.d,h=l===3?1:l>>1,p1=wide?{...p,w:h}:{...p,d:h},p2=wide?{...p,x:p.x+h,w:p.w-h}:{...p,y:p.y+h,d:p.d-h};if(!below(p1)||!below(p2))continue;P[i]=p1;const m=P.push(p2)-1;dg[m]=1;paint(m,p2);n++;if(p1.w*p1.d>1)cand.push(i);if(p2.w*p2.d>1)cand.push(m)}
  return{n,bricks:P.filter(Boolean)}}
 parentPort.on('message',({k,sx,sy,target})=>parentPort.postMessage({k,sx,sy,...(k==='n'?natural(sx,sy):split(sx,sy,target))}));
}else{
 const {toId}=await import(new URL('../../../dist/server/store.js',import.meta.url));
 const meta=JSON.parse(readFileSync('meta.json')),{pal,dim}=meta,raw=readFileSync('v.raw'),sab=new SharedArrayBuffer(raw.length);new Uint8Array(sab).set(raw);const cols=dim[0]/S,rows=dim[1]/S;
 const W=Array.from({length:6},()=>new Worker(new URL(import.meta.url),{workerData:{sab,pal,dim,items:meta.items}})),secs=[];for(let y=0;y<rows;y++)for(let x=0;x<cols;x++)secs.push({sx:x,sy:y,w:W[(x+y*cols)%W.length]});
 const run=(k,extra=()=>({}))=>new Promise((ok,no)=>{let left=secs.length;for(const w of W){w.removeAllListeners();w.on('error',no);w.on('message',m=>{const s=secs.find(s=>s.sx===m.sx&&s.sy===m.sy);Object.assign(s,m);if(!--left)ok()})}for(const s of secs)s.w.postMessage({k,sx:s.sx,sy:s.sy,...extra(s)})});
 await run('n');const nat=secs.reduce((t,s)=>t+s.n,0),lost=secs.flatMap(s=>s.lost);console.log('natural',nat,'bridges',secs.reduce((t,s)=>t+s.bridges,0),'merged',secs.reduce((t,s)=>t+s.merged,0),'lost',lost.length,JSON.stringify(Object.entries(lost.reduce((o,l)=>(o[l[0]]=(o[l[0]]??0)+1,o),{}))),'cells added',secs.reduce((t,s)=>t+s.mended,0),'max',Math.max(...secs.map(s=>s.n)),(Date.now()-T0)/1e3);
 // small builds
 const all=[],N='Washington: ',add=(name,pieces,description)=>{const b={id:toId('build',name),name,...(description?{description}:{}),pieces:pieces.map((p,i)=>({id:'p'+(i+1),...p}))};if(!pieces.length||pieces.length>2000)throw Error(name+pieces.length);all.push(b);return b.id};
 const q=(brick,x,y,z,color,more={})=>({brick,pos:[x,y,z],color,...more}),K={};
 // levels in layers: a big tree is 12 high, a small one 7
 [[2,10],[288,2],[330,10]].forEach(([a,b],i)=>{K['baum'+(i+1)]=add(N+'Ulme '+(i+1),[q('round-brick-2x2',1,1,0,370),q('round-brick-2x2',1,1,3,370),q('round-plate-4x4',0,0,6,a),q('dome-brick-4x4',0,0,7,b)]);K['busch'+(i+1)]=add(N+'Straßenbaum '+(i+1),[q('round-brick-1x1',0,0,0,370),q('round-plate-2x2',0,0,3,a),q('dome-brick-2x2',0,0,4,b)])});
 [[29,77],[13,15]].forEach(([a,b],i)=>K['kirsche'+(i+1)]=add(N+'Kirschbaum '+(i+1),[q('round-brick-1x1',0,0,0,6),q('round-plate-2x2',0,0,3,a),q('dome-brick-2x2',0,0,4,b)]));
 K.tanne1=add(N+'Tanne',[q('round-plate-1x1',0,0,0,370),q('round-plate-1x1',0,0,1,370),q('cone-brick-2x2',0,0,2,2)]);
 [4,15,1,0,191,151].forEach((c,i)=>K['auto'+(i+1)]=add(N+'Auto '+(i+1),[q('plate-1x2',0,0,0,c),q('tile-1x1',0,0,1,i===3?9:0)]));
 [4,1,14,15,2,351].forEach((c,i)=>K['mensch'+(i+1)]=add(N+'Besucher '+(i+1),[q('round-plate-1x1',0,0,0,c),q('round-plate-1x1',0,0,1,[371,422,78][i%3])]));
 const cnt=new Map(all.map(b=>[b.id,b.pieces.length])),X={},LIGHT={glowColor:'#ffe0a0'};
 // things that move
 const heli=[],GR=288;for(let y=0;y<8;y+=4)heli.push(q('plate-2x4',0,y,0,GR),q('plate-2x4',2,y,0,GR));for(const z of[1,2,3,4])for(let y=0;y<8;y+=2)heli.push(q('plate-2x4',0,y,z,(z===2||z===3)&&y<2?9:z===4?15:GR,{rot:1}));for(let y=0;y<8;y+=4)heli.push(q('plate-4x4',0,y,5,15));for(const y of[7,13])heli.push(q('plate-2x8',1,y,y===7?6:7,GR));heli.push(q('brick-2x2',1,18,8,GR),q('brick-1x4',1,18,11,15),q('round-brick-2x2',1,3,6,71),q('plate-2x2',1,3,9,0),q('plate-2x8',1,-4,10,0),q('plate-2x8',1,4,10,0),q('plate-1x8',-6,3,11,0,{rot:1}),q('plate-1x8',2,3,11,0,{rot:1}));
 const norm=l=>{const lo=[0,1,2].map(a=>Math.min(...l.map(p=>p.pos[a])));return l.map(p=>({...p,pos:p.pos.map((v,a)=>v-lo[a])}))};X.heli=add(N+'Hubschrauber',norm(heli),'Ein Hubschrauber auf dem Weg zum Weißen Haus');
 const boat=[];for(let y=0;y<24;y+=8)for(const x of[0,2])for(const z of[0,1])boat.push(q('plate-2x8',x,y,z,z?15:4));for(let y=0;y<24;y+=4)boat.push(q('plate-4x4',0,y,2,19));for(const[z,b]of[[3,'brick'],[6,'brick'],[9,'plate']])for(let y=4;y<20;y+=4)boat.push(q(b+'-2x4',1,y,z,z===6?18:15,z===6?{glow:.5,...LIGHT}:{}));for(let y=4;y<20;y+=4)boat.push(q('plate-4x4',0,y,10,1));boat.push(q('round-brick-2x2',1,14,11,4),q('round-brick-2x2',1,14,14,0));X.boat=add(N+'Ausflugsschiff',boat,'Fährt auf dem Potomac');
 const bus=[q('plate-2x8',0,0,0,0),q('brick-2x8',0,0,1,4),...[0,2,4,6].map(y=>q('plate-2x2',0,y,4,18,{glow:.4,...LIGHT})),q('plate-2x8',0,0,5,4),...[1,3,5].map(y=>q('tile-1x2',0,y,6,15,{rot:1}))];X.bus=add(N+'Stadtrundfahrt',bus,'Der rote Bus fährt an allen Denkmälern vorbei');
 const duck=[q('plate-2x4',0,0,0,14),q('plate-2x2',0,1,1,15),q('round-brick-1x1',0,3,1,14),q('tile-1x1',0,0,1,4),q('tile-1x1',1,0,1,4)];X.pedal=add(N+'Tretboot',duck,'Im Tidal Basin');
 for(const[k,id]of Object.entries(X))cnt.set(id,all.find(b=>b.id===id).pieces.length);
 const its=secs.map(()=>[]);for(const[k,i,j,z,r]of meta.items){const sx=i>>7,sy=j>>7;its[sx+sy*cols].push({build:K[k],pos:[i-sx*S,j-sy*S,z],...(r?{rot:1}:{})})}
 const itemN=its.flat().reduce((t,p)=>t+cnt.get(p.build),0),moveN=cnt.get(X.heli)+cnt.get(X.boat)+cnt.get(X.bus)+cnt.get(X.pedal),goal=TOTAL-itemN-moveN;console.log('items',itemN,'moving',moveN,'goal for the city',goal);
 if(process.argv[2]==='dry')writeFileSync('lost.txt',lost.map(l=>l.join(' ')).join('\n'));if(process.argv[2]==='dry'||nat>goal){const by={};await run('s',s=>({target:0}));for(const s of secs)for(const p of s.bricks){const c=pal[p.c].color,b=by[c]??=[0,0,0];b[0]++;b[1]+=p.w*p.d;b[2]+=p.w*p.d===1}console.log(Object.entries(by).sort((a,b)=>b[1][0]-a[1][0]).slice(0,40).map(([c,[n,a,o]])=>`${c} ${n} (${(a/n).toFixed(1)}, 1x1 ${o})`).join('  '));process.exit(nat>goal?1:0)}
 let acc=0,sum=0;for(const s of secs){acc+=s.n;const t=Math.round((goal)*acc/nat);s.target=t-sum;sum=t}
 await run('s',s=>({target:s.target}));let tot=secs.reduce((t,s)=>t+s.n,0);console.log('after splitting',tot,'of',goal,(Date.now()-T0)/1e3);
 const out={dim,xy:meta.xy,L:meta.L,xt:meta.xt,sec:[],X,cnt:Object.fromEntries(cnt)};
 secs.forEach((s,i)=>{const n='Washington '+'ABCDEF'[s.sy]+(s.sx+1),l=s.bricks.sort((a,b)=>a.z-b.z||a.y-b.y||a.x-b.x),root=[];
  for(let k=0;k*2000<l.length;k++){const c=l.slice(k*2000,k*2000+2000),o=[Math.min(...c.map(p=>p.x)),Math.min(...c.map(p=>p.y)),c[0].z];root.push({build:add(`${n}: Teil ${k+1}`,c.map(p=>{const a=Math.min(p.w,p.d),b=Math.max(p.w,p.d),{stud,...look}=pal[p.c];return{brick:`${p.t?'tile':p.h?'brick':'plate'}-${a}x${b}`,pos:[p.x-o[0],p.y-o[1],p.z-o[2]],...(p.w>p.d?{rot:1}:{}),...look}})),pos:o})}
  root.push(...its[i]);out.sec.push({id:add(n,root,'Ein Feld der Stadt Washington. Kartendaten: © OpenStreetMap-Mitwirkende (ODbL).'),at:[s.sx*S+64-dim[0]/2,s.sy*S+64-dim[1]/2,0],n:l.length+its[i].reduce((t,p)=>t+cnt.get(p.build),0)})});
 console.log('SCENE',out.sec.reduce((t,s)=>t+s.n,0)+moveN,'builds',all.length,'most in one root',Math.max(...all.map(b=>b.pieces.length)));if(new Set(all.map(b=>b.id)).size!==all.length)throw Error('ids');
 rmSync('final',{recursive:true,force:true});mkdirSync('final');let mb=0;for(const b of all){const s=JSON.stringify(b);mb=Math.max(mb,s.length);writeFileSync(`final/${b.id}.json`,s)}writeFileSync('out.json',JSON.stringify(out));console.log('largest file kB',mb/1e3|0,(Date.now()-T0)/1e3);process.exit()
}
