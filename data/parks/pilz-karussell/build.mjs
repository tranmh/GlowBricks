// *.json and *.raw of pilz.py, schaukel.py, zaun.py and umland.py -> final/, out.json: every volume is laid in bricks as a whole, then cut into builds of at most 2000 bricks.
// The mushroom with its hanging swings and the fence in front (COUNT: how often each volume stands there) have exactly TARGET bricks: the tiling needs fewer, the rest comes from splitting. Riders, ground, trees, houses and the lighter copies that turn (hut-leicht, gestell, nabe, film-*) are not counted.
// A palette entry may have a: this brick rests on, or hangs from, something outside of its volume (the arms on the mast, the dome on the arms, a rider on the seat), as others rest on the ground. s: it keeps its studs although nothing of its own volume stands on it.
// The blocks are cut afterwards: a brick belongs to the block of its lowest corner and may reach into the next one, so blocks of one volume hold on to each other. The riders of the hanging seats are cut in the same grid and joined with the swings in one build (Werk ... mit Leuten).
// LOST=1 writes the bricks that nothing holds, which are left out, to lost.txt (volume x y z w d brick colour). NATURAL=1 does not split: for a quick look. ONLY=1: the counted volumes alone.
import {readFileSync,writeFileSync,appendFileSync,mkdirSync,rmSync} from 'fs';
const e=await import(new URL('../../../dist/engine/index.js',import.meta.url));const {toId}=await import(new URL('../../../dist/server/store.js',import.meta.url));
const TARGET=1000000,COUNT={hut:1,werk:1,stiel:1,ritzel:1,'zaun-a':3,'zaun-b':3},FINE=n=>/^(ritzel|zaun-[ab])$/.test(n); // FINE: laid in plates and tiles only
let seed=11;const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/2**32};
const SZ={plate:[[2,8],[2,6],[2,4],[2,3],[2,2],[1,8],[1,6],[1,4],[1,3],[1,2],[1,1]],tile:[[2,4],[2,2],[1,4],[1,3],[1,2],[1,1]]};
// What touches the model only side by side, or only at an edge, can be held by no bond: such parts get single cells above or below, in the colour of what they are to hold on to
function mend(V,[X,Y,Z],pal){const A=X*Y,G=V.length,D=[1,-1,X,-X];let added=0;for(let round=0;round<6;round++){const U=new Int32Array(G+1);for(let i=0;i<=G;i++)U[i]=i;const F=i=>{while(U[i]!==i)i=U[i]=U[U[i]];return i};
 for(let i=0;i<G;i++)if(V[i]){const x=i%X,y=(i/X|0)%Y;if(i<A||pal[V[i]].a)U[F(i)]=F(G);else if(V[i-A])U[F(i)]=F(i-A);if(x&&V[i-1]===V[i])U[F(i)]=F(i-1);if(y&&V[i-X]===V[i])U[F(i)]=F(i-X)}
 let n=0;for(let i=A;i<G-A;i++){if(!V[i]||F(i)===F(G))continue;const x=i%X,y=(i/X|0)%Y;if(!x||!y||x===X-1||y===Y-1)continue;
  search:for(const up of[-A,A]){const q=i+up;if(V[q])continue;for(const d of D)if(V[q+d]&&!pal[V[q+d]].a&&F(q+d)===F(G)){V[q]=V[q+d];U[q]=q;U[F(q)]=F(q+d);U[F(i)]=F(G);n++;break search}
   for(const d of D)if(V[i+d]&&F(i+d)===F(G)&&!V[q+d]){V[q]=V[q+d]=V[i];U[F(q)]=F(i);U[F(q+d)]=F(q);U[F(i)]=F(G);n+=2;break search}}}
 added+=n;if(!n)break}return added}
// mid: no brick crosses a multiple of mid, in x and in y: a field ends there
function model(name,V,[NX,NY,NZ],pal,mid){const wide=(x,w)=>mid&&(x/mid|0)!==((x+w-1)/mid|0);const G=i=>pal[P[i].c].g??0;console.log(name,'cells added',mend(V,[NX,NY,NZ],pal));
 const own=new Int32Array(NX*NY*NZ),stud=new Uint8Array(own.length),P=[null];
 const A=NX*NY,noBrick=new Uint8Array(own.length),paint=(n,p)=>{for(let k=0;k<p.h;k++)for(let j=0;j<p.d;j++)for(let i=0;i<p.w;i++){const q=p.x+i+NX*(p.y+j+NY*(p.z+k));own[q]=n;stud[q]=n&&!p.t?1:0}};
 // Three equal layers are laid as one real brick, if something stands on them; the fence (FINE) is laid in plates and tiles only. Where that leaves loose groups, the next pass lays plates
 const lay=()=>{own.fill(0);stud.fill(0);P.length=1;const w=NX,d=NY,f=new Int32Array(A),t3=new Uint8Array(A);for(let z=0;z<NZ;z++){const shift=(z>>1)&1,B=z*A;let any=0;
  for(let k=0;k<A;k++){const c=V[k+B];f[k]=0;t3[k]=0;if(!c||own[k+B])continue;any=1;f[k]=c*2+(z+1<NZ&&V[k+B+A]||pal[c].s?1:0);if(!FINE(name)&&z+3<NZ&&V[k+B+A]===c&&V[k+B+2*A]===c&&V[k+B+3*A]&&!noBrick[k+B])t3[k]=1}if(!any)continue;
  for(const h of[3,1]){const odd=h===3?(z/3|0)&1:z&1;for(let a=0;a<(odd?w:d);a++)for(let b=0;b<(odd?d:w);b++){const x=odd?a:b,y=odd?b:a,c=f[x+w*y];if(!c||h===3&&!t3[x+w*y])continue;const t=!(c&1),first=b===0||(odd?V[x+NX*(y-1)+B]:V[x-1+NX*y+B])!==c>>1;const g=(i,j)=>x+i<w&&y+j<d&&f[x+i+w*(y+j)]===c,thin=!(g(1,0)&&g(0,1));
   search:for(const[s,l]of SZ[t?'tile':'plate']){if(first&&(shift&&l>=6||thin&&odd&&l>2))continue;for(const r of odd?[0,1]:[1,0]){const ww=r?l:s,dd=r?s:l;if(x+ww>w||y+dd>d||wide(x,ww)||wide(y,dd))continue;let ok=true;for(let j=0;j<dd&&ok;j++)for(let i=0;i<ww;i++){const q=x+i+w*(y+j);if(f[q]!==c||h===3&&!t3[q]){ok=false;break}}if(!ok)continue;
     const p={x,y,z,w:ww,d:dd,h,t,c:c>>1};P.push(p);paint(P.length-1,p);for(let j=0;j<dd;j++)for(let i=0;i<ww;i++)f[x+i+w*(y+j)]=0;break search}}}}}};
 // Who holds on: bricks of one part hold each other, a part that is lifted away may stand on the building, but the building may not hang from it
 const hold=()=>{const up=Int32Array.from(P,(_,i)=>i),F=i=>{while(up[i]!==i)i=up[i]=up[up[i]];return i},over=[];for(let i=1;i<P.length;i++){const p=P[i];if(!p)continue;if(!p.z||pal[p.c].a){up[F(i)]=F(0);if(!p.z)continue}let was=0;for(let j=0;j<p.d;j++)for(let k=0;k<p.w;k++){const q=p.x+k+NX*(p.y+j+NY*(p.z-1)),o=own[q];if(!o||o===was||!stud[q])continue;was=o;if(G(i)===G(o))up[F(i)]=F(o);else if(!G(o))over.push(o,i)}}
  // the part that is lifted away must be one piece: only its largest one counts
  const ok=new Uint8Array(P.length);ok[F(0)]=1;const many=new Map();for(let k=1;k<over.length;k+=2)many.set(F(over[k]),0);for(let i=1;i<P.length;i++)if(P[i]&&G(i)&&many.has(F(i)))many.set(F(i),many.get(F(i))+1);let most=0,top=0;for(const[r,n]of many)if(n>top){top=n;most=r}if(top)ok[most]=1;return{F,held:i=>ok[F(i)]===1}};
 for(let pass=0;pass<5;pass++){lay();const{held}=hold();
  let l=0;for(let i=1;i<P.length;i++)if(!held(i)){l++;const p=P[i];for(let k=-3;k<p.h+3;k++)for(let j=-3;j<p.d+3;j++)for(let m=-3;m<p.w+3;m++){const x=p.x+m,y=p.y+j,z=p.z+k;if(x>=0&&y>=0&&z>=0&&x<NX&&y<NY&&z<NZ)noBrick[x+NX*(y+NY*z)]=1}}console.log(' pass',pass,'bricks',P.length-1,'loose',l);if(!l)break}
 // whatever does not hold on gets bridges to its neighbours, as in the falls of Niagara
 const LEN=[8,6,4,3,2],DIR=[[1,0],[-1,0],[0,1],[0,-1]],at=(x,y,z)=>x<0||y<0||z<0||x>=NX||y>=NY||z>=NZ?-1:x+NX*(y+NY*z);let bridges=0,lost=[],same=0,best=1e9,stale=0;
 function rest(p,c){const x1=p.x+p.w,y1=p.y+p.d,r=[],add=(x,y,w,d)=>{if(w>0&&d>0)r.push([x,y,w,d])};add(p.x,p.y,p.w,c.y-p.y);add(p.x,c.y+c.d,p.w,y1-c.y-c.d);add(p.x,c.y,c.x-p.x,c.d);add(c.x+c.w,c.y,x1-c.x-c.w,c.d);const fit=(s,n)=>[8,6,4,3,2,1].find(l=>l<=n&&SZ[p.t?'tile':'plate'].some(([a,b])=>a===Math.min(s,l)&&b===Math.max(s,l)));
  for(let[x,y,w,d]of r)while(w>0&&d>0){const s=Math.min(w,d,2);if(w>=d){for(let k=0;k<w;){const m=fit(s,w-k);P.push({...p,x:x+k,y,w:m,d:s});paint(P.length-1,P.at(-1));k+=m}y+=s;d-=s}else{for(let k=0;k<d;){const m=fit(s,d-k);P.push({...p,x,y:y+k,w:s,d:m});paint(P.length-1,P.at(-1));k+=m}x+=s;w-=s}}}
 for(;;){const{F,held:on}=hold(),old=P.length,held=o=>o>0&&o<old&&P[o]&&on(o),map=new Map();for(let i=1;i<old;i++)if(P[i]&&!on(i)){const r=F(i);if(!map.has(r))map.set(r,[]);map.get(r).push(i)}
  let made=0;if(same<3)for(const l of map.values()){let k=0;const most=Math.min(4,1+(l.length>>8));
   search:for(const i of l){const p=P[i];if(!p||p.h>1)continue;for(const[dx,dy]of DIR)for(let s=0;s<(dx?p.d:p.w);s++){const ax=dx?(dx>0?p.x+p.w-1:p.x):p.x+s,ay=dy?(dy>0?p.y+p.d-1:p.y):p.y+s,b=at(ax+dx,ay+dy,p.z);if(b<0||!held(own[b])||P[own[b]].h>1||G(own[b])!==(pal[p.c].g??0))continue;
    const bx=ax+dx,by=ay+dy,lo=at(bx,by,p.z-1),hi=at(bx,by,p.z+1),oB=own[b];if(!(hi>=0&&held(own[hi])&&G(own[hi])===G(oB))&&!(lo>=0&&held(own[lo])&&stud[lo]))continue;
    const reach=dx?p.w:p.d,len=LEN.find(l=>l-1<=reach&&!(l>4&&!V[at(ax,ay,Math.min(NZ-1,p.z+1))]));if(!len)continue;const c={x:dx>0?bx-len+1:dx<0?bx:ax,y:dy>0?by-len+1:dy<0?by:ay,w:dx?len:1,d:dy?len:1};if(wide(c.x,c.w)||wide(c.y,c.d))continue;
    let t=!pal[p.c].s;for(let u=0;u<len&&t;u++){const q=at(c.x+(dx?u:0),c.y+(dy?u:0),p.z+1);if(q>=0&&own[q])t=false}
    let ok=p.w*p.d===len-1;for(let u=0;u<len&&!ok;u++){const x=c.x+(dx?u:0),y=c.y+(dy?u:0);if(x===bx&&y===by)continue;const m=at(x,y,p.z-1),h=at(x,y,p.z+1);if(m>=0&&own[m]&&stud[m]||h>=0&&own[h])ok=true}if(!ok)continue;
    const q=P[oB];P[i]=null;P[oB]=null;paint(0,p);paint(0,q);const inner=dx?{x:dx>0?c.x:c.x+1,y:c.y,w:len-1,d:1}:{x:c.x,y:dy>0?c.y:c.y+1,w:1,d:len-1};rest(p,inner);rest(q,{x:bx,y:by,w:1,d:1});P.push({...p,...c,t});paint(P.length-1,P.at(-1));made++;if(++k>=most)break search;continue search}}}
  bridges+=made;if(map.size<best*.995){best=map.size;stale=0}else stale++;if(stale>40)same=9;if(!made){for(const l of map.values()){lost.push(l.map(i=>P[i]).filter(Boolean));for(const i of l)if(P[i]){paint(0,P[i]);P[i]=null}}break}}
 lost=lost.filter(l=>l.length).sort((a,b)=>b.length-a.length);let n=P.reduce((s,p)=>s+(p?1:0),0);
 {const h={};for(const l of lost)for(const p of l){const k=pal[p.c].color+' z'+(p.z/20|0)*20;h[k]=(h[k]??0)+1}console.log('loose by colour',Object.entries(h).sort((a,b)=>b[1]-a[1]).slice(0,20).join(' | '))}if(process.env.LOST)appendFileSync('lost.txt',lost.flat().map(p=>[name,p.x,p.y,p.z,p.w,p.d,p.t?'tile':'plate',pal[p.c].color].join(' ')).join('\n')+'\n');console.log('natural',n,'bridges',bridges,'loose groups',lost.length,'bricks',lost.flat().length,'|',lost.slice(0,14).map(l=>`${l.length} ${pal[l[0].c].color} @${[l[0].x,l[0].y,l[0].z]}`).join(' | '));
 // smaller bricks where both halves stand on something that is held straight from below: nothing can come loose
 const split=target=>{if(n>target)throw Error('too many '+n);const dg=new Uint8Array(6e6),below=p=>{if(p.z===0||pal[p.c].a)return true;for(let j=0;j<p.d;j++)for(let i=0;i<p.w;i++){const q=p.x+i+NX*(p.y+j+NY*(p.z-1));if(own[q]&&stud[q]&&dg[own[q]]&&pal[P[own[q]].c].g===pal[p.c].g)return true}return false};
  const o=[];for(let i=1;i<P.length;i++)if(P[i])o.push(i);o.sort((a,b)=>P[a].z-P[b].z);for(const i of o)if(below(P[i]))dg[i]=1;const cand=[];P.forEach((p,i)=>{if(p&&dg[i]&&p.w*p.d>1)cand.push(i)});
  while(n<target&&cand.length){const k=(rnd()*cand.length)|0,i=cand[k];cand[k]=cand.at(-1);cand.pop();const p=P[i],wide=p.w>=p.d,l=wide?p.w:p.d,h=l===3?1:l>>1;const p1=wide?{...p,w:h}:{...p,d:h},p2=wide?{...p,x:p.x+h,w:p.w-h}:{...p,y:p.y+h,d:p.d-h};
   if(!below(p1)||!below(p2)||![p1,p2].every(q=>SZ[p.t?'tile':'plate'].some(([a,b])=>a===Math.min(q.w,q.d)&&b===Math.max(q.w,q.d))))continue;P[i]=p1;const m=P.push(p2)-1;dg[m]=1;paint(m,p2);n++;if(p1.w*p1.d>1)cand.push(i);if(p2.w*p2.d>1)cand.push(m)}
  console.log('after splitting',n,'left',cand.length)};
 return{split,list:()=>P.filter(Boolean),n:()=>n}}
const all=[],T='Pilz-Karussell: ',sizes={};const add=(name,pieces)=>{const b={id:toId('build',T+name),name:T+name,pieces};if(pieces.length>2000||!pieces.length)throw Error(name+' '+pieces.length);all.push(b);return b.id};
function put(name,ps){ps.sort((a,b)=>a.z-b.z||a.y-b.y||a.x-b.x);let lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9];for(const p of ps){lo=[Math.min(lo[0],p.x),Math.min(lo[1],p.y),Math.min(lo[2],p.z)];hi=[Math.max(hi[0],p.x+p.w),Math.max(hi[1],p.y+p.d),Math.max(hi[2],p.z+p.h)]}
 const conv=(l,o)=>l.map((p,j)=>{const s=Math.min(p.w,p.d),L=Math.max(p.w,p.d),b=`${p.h===3?'brick':p.t?'tile':'plate'}-${s}x${L}`;sizes[b]=(sizes[b]??0)+1;return{id:'p'+(j+1),brick:b,pos:[p.x-o[0],p.y-o[1],p.z-o[2]],...(p.w>p.d?{rot:1}:{}),...p.look}});let id;
 if(ps.length<=2000)id=add(name,conv(ps,lo));else{const root=[];for(let i=0;i*2000<ps.length;i++){const l=ps.slice(i*2000,i*2000+2000),o=[Math.min(...l.map(p=>p.x)),Math.min(...l.map(p=>p.y)),l[0].z];root.push({id:'t'+(i+1),build:add(`${name} ${i+1}`,conv(l,o)),pos:o.map((q,a)=>q-lo[a])})}id=add(name,root)}
 return{id,lo,size:hi.map((h,a)=>h-lo[a]),n:ps.length}}
const load=n=>{const m=JSON.parse(readFileSync(n+'.json'));return{...m,V:readFileSync(n+'.raw')}},out={},look=(p,pal)=>{const{g,a,s,...l}=pal[p.c];return l};
if(process.env.LOST)writeFileSync('lost.txt','');
const names=f=>JSON.parse(readFileSync(f+'.json')),cap=n=>n.replace(/^./,c=>c.toUpperCase()).replaceAll('-',' ');
const M={};for(const n of Object.keys(COUNT)){const m=load(n);M[n]={...m,h:model(n,m.V,m.dim,m.pal)}}
if(!process.env.NATURAL){const sum=()=>Object.entries(COUNT).reduce((s,[n,k])=>s+M[n].h.n()*k,0);console.log('natural in all',sum());const r=TARGET/sum();for(const n of['zaun-a','zaun-b','werk','stiel'])M[n].h.split(Math.round(M[n].h.n()*r));M.hut.h.split(TARGET-sum()+M.hut.h.n());if(sum()!==TARGET)throw Error('not reached: '+sum())}
// at: where the middle of the underside of a build is in the scene, in cells and layers, before anything is moved. cell: its lowest corner in the cells of its volume
const place=(name,r,{o,scale},more)=>{if(r.size[0]>128||r.size[1]>128||r.size[2]>256)throw Error('too large: '+name+' '+r.size);out[name]={id:r.id,...more,cell:r.lo,scale,at:[o[0]+(r.lo[0]+r.size[0]/2)*scale,o[1]+(r.lo[1]+r.size[1]/2)*scale,o[2]+r.lo[2]*scale],size:r.size,n:r.n};console.log(name,r.n,r.size.join('x'))};
const pieces=({pal},h)=>h.list().map(p=>({...p,g:pal[p.c].g??0,look:look(p,pal)}));
// every volume is cut into equal blocks that the engine allows; grid: cut like this one, with the same lowest corner
const GRID={};function cutup(n,m,h,count,like){const ps=pieces(m,h),parts=new Map();let lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9];for(const p of ps){lo=[Math.min(lo[0],p.x),Math.min(lo[1],p.y),Math.min(lo[2],p.z)];hi=[Math.max(hi[0],p.x+p.w),Math.max(hi[1],p.y+p.d),Math.max(hi[2],p.z+p.h)]}
 let nr,c;if(like)({nr,c}=GRID[like]);else if(m.grid){const h=hi[2]-lo[2],k=Math.ceil(h/256),t=Math.ceil(h/k);nr=(v,a)=>a<2?v/m.grid|0:Math.min(k-1,(v-lo[2])/t|0);c=[2,2,k]}else{const M_=[128,128,256],S_=[121,121,n==='hut'?256:253],s=[];c=hi.map((v,a)=>v-lo[a]<=M_[a]?1:Math.ceil((v-lo[a]-M_[a]+S_[a])/S_[a]));hi.forEach((v,a)=>s[a]=c[a]===1?1e9:Math.min(S_[a],Math.ceil((v-lo[a])/c[a])));nr=(v,a)=>Math.max(0,Math.min(c[a]-1,Math.floor((v-lo[a])/s[a])))}GRID[n]={nr,c};
 for(const p of ps){const q=c[0]*c[1]*c[2]>1?cap(n)+' '+'ABCDEF'[nr(p.x,0)]+(1+nr(p.y,1))+(c[2]>1?' '+(1+nr(p.z,2)):''):cap(n);if(!parts.has(q))parts.set(q,[]);parts.get(q).push(p)}
 for(const[k,l]of[...parts].sort())place(k,put(k,l),m,{of:n,count})}
for(const n of Object.keys(COUNT))cutup(n,M[n],M[n].h,COUNT[n]);
if(!process.env.ONLY){{const m=load('leute');cutup('leute',m,model('leute',m.V,m.dim,m.pal),0,'werk');
  for(const k of Object.keys(out).filter(k=>k.startsWith('Leute ')&&/ [A-C]\d \d$/.test(k))){const a=out['Werk'+k.slice(5)],b=out[k];if(!a)throw Error('no swings for '+k);const lo=[0,1,2].map(i=>Math.min(a.cell[i],b.cell[i])),hi=[0,1,2].map(i=>Math.max(a.cell[i]+a.size[i],b.cell[i]+b.size[i])),name='Werk'+k.slice(5)+' mit Leuten',id=add(name,[a,b].map((q,i)=>({id:'t'+(i+1),build:q.id,pos:q.cell.map((v,j)=>v-lo[j])})));place(name,{id,lo,size:hi.map((v,i)=>v-lo[i]),n:a.n+b.n},M.werk,{of:'ganz',count:0})}}
 for(const n of['schaukel','umland'].flatMap(names).concat('hut-leicht','gestell','nabe')){const m=load(n);cutup(n,m,model(n,m.V,m.dim,m.pal,m.grid??0),0)}}
const by=new Map(all.map(b=>[b.id,b]));if(by.size!==all.length)throw Error('ids');const lib={brick:i=>e.BUILTIN.brick(i),build:i=>by.get(i)};let total=0;
for(const[k,o]of Object.entries(out)){const c=e.checkBuild(by.get(o.id),lib),a=c.analysis;total+=a.pieces.length*o.count;if(c.problems.length||a.overlaps.length||a.pieces.length!==o.n||String(o.size)!==String(a.size))throw Error('CHECK '+k+' '+a.overlaps.length+JSON.stringify(c.problems).slice(0,300))}
if(!process.env.NATURAL&&total!==TARGET)throw Error('count '+total);console.log('MUSHROOM AND FENCE',total,'builds',all.length,'MB',(JSON.stringify(all).length/1e6).toFixed(1),sizes);
rmSync('final',{recursive:true,force:true});mkdirSync('final');for(const b of all)writeFileSync(`final/${b.id}.json`,JSON.stringify(b));writeFileSync('out.json',JSON.stringify(out));
