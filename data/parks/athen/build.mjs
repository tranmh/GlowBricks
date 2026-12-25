// voxels and whole bricks of the current folder -> pieces -> builds. `node build.mjs dry` only counts. Follows peking/build.mjs, which knows only plates and tiles.
import {readFileSync,writeFileSync,mkdirSync,rmSync} from 'fs';
const DIST=new URL('../../../dist/',import.meta.url).href,{toId}=await import(DIST+'server/store.js'),e=await import(DIST+'engine/index.js');
const DRY=process.argv[2]==='dry',T0=Date.now();
const SZ={plate:[[4,8],[4,4],[2,8],[2,6],[2,4],[2,3],[2,2],[1,8],[1,6],[1,4],[1,3],[1,2],[1,1]],tile:[[2,4],[2,2],[1,4],[1,3],[1,2],[1,1]]};
const FULL=255,LOST=+(process.env.LOST??16); // LOST: how many of the groups that were left out are listed
// two names of one colour are the same for the bricks
const one=pal=>{const seen=new Map();return Uint8Array.from({length:256},(_,i)=>{if(!pal[i])return i;const k=JSON.stringify(pal[i]);if(!seen.has(k))seen.set(k,i);return seen.get(k)})};
function model(V,[NX,NY,NZ],pal,fix,alone){const same1=one(pal);for(let i=0;i<V.length;i++)V[i]=same1[V[i]]; // alone: it does not stand on the ground, the biggest group is what counts
 const own=new Int32Array(NX*NY*NZ),stud=new Uint8Array(own.length),P=[null];
 const paint=(n,p)=>{for(let j=0;j<p.d;j++)for(let i=0;i<p.w;i++){const q=p.x+i+NX*(p.y+j+NY*p.z);own[q]=n;stud[q]=n&&!p.t?1:0}};
 for(const[b,x,y,z,r,c]of fix){const k=e.turnBrick(e.compileBrick(e.BUILTIN.brick(b)),r),[w,d,h]=k.size,n=P.push({x,y,z,w,d,h,fix:b,rot:r,c,sock:k.sockets})-1;for(let l=0;l<h;l++)for(let j=0;j<d;j++)for(let i=0;i<w;i++)own[x+i+NX*(y+j+NY*(z+l))]=n;for(const[i,j,l]of k.studs)stud[x+i+NX*(y+j+NY*(z+l))]=1}
 const nf=P.length;
 {const w=NX,d=NY,f=new Int32Array(w*d);for(let z=0;z<NZ;z++){const odd=z&1,shift=(z>>1)&1,raw=(x,y)=>V[x+NX*(y+NY*z)];let any=0;for(let k=0;k<w*d;k++){const c=V[k+w*d*z];const u=c&&c!==FULL;any|=u;f[k]=u?c*2+(z+1<NZ&&V[k+w*d*(z+1)]?1:0):0}if(!any)continue;
  for(let a=0;a<(odd?w:d);a++)for(let b=0;b<(odd?d:w);b++){const x=odd?a:b,y=odd?b:a,c=f[x+w*y];if(!c)continue;const t=!(c&1),first=b===0||(odd?raw(x,y-1):raw(x-1,y))!==c>>1;const g=(i,j)=>x+i<w&&y+j<d&&f[x+i+w*(y+j)]===c,thin=!(g(1,0)&&g(0,1));
   search:for(const[s,l]of SZ[t?'tile':'plate']){if(first&&(shift&&l>=6||thin&&odd&&l>2))continue;for(const r of odd?[0,1]:[1,0]){const ww=r?l:s,dd=r?s:l;if(x+ww>w||y+dd>d)continue;let ok=true;for(let j=0;j<dd&&ok;j++)for(let i=0;i<ww;i++)if(f[x+i+w*(y+j)]!==c){ok=false;break}if(!ok)continue;
     const p={x,y,z,w:ww,d:dd,t,c:c>>1};P.push(p);paint(P.length-1,p);for(let j=0;j<dd;j++)for(let i=0;i<ww;i++)f[x+i+w*(y+j)]=0;break search}}}}}
 // whatever does not hold on gets bridges to its neighbours
 const LEN=[8,6,4,3,2],DIR=[[1,0],[-1,0],[0,1],[0,-1]],at=(x,y,z)=>x<0||y<0||z<0||x>=NX||y>=NY||z>=NZ?-1:x+NX*(y+NY*z);let bridges=0,lost=[],same=0,best=1e9,stale=0;
 function rest(p,c){const x1=p.x+p.w,y1=p.y+p.d,r=[],add=(x,y,w,d)=>{if(w>0&&d>0)r.push([x,y,w,d])};add(p.x,p.y,p.w,c.y-p.y);add(p.x,c.y+c.d,p.w,y1-c.y-c.d);add(p.x,c.y,c.x-p.x,c.d);add(c.x+c.w,c.y,x1-c.x-c.w,c.d);const fit=(s,n)=>[8,6,4,3,2,1].find(l=>l<=n&&SZ[p.t?'tile':'plate'].some(([a,b])=>a===Math.min(s,l)&&b===Math.max(s,l)));
  for(let[x,y,w,d]of r)while(w>0&&d>0){const s=Math.min(w,d,2);if(w>=d){for(let k=0;k<w;){const m=fit(s,w-k);P.push({...p,x:x+k,y,w:m,d:s});paint(P.length-1,P.at(-1));k+=m}y+=s;d-=s}else{for(let k=0;k<d;){const m=fit(s,d-k);P.push({...p,x,y:y+k,w:s,d:m});paint(P.length-1,P.at(-1));k+=m}x+=s;w-=s}}}
 const groups=()=>{const up=Int32Array.from(P,(_,i)=>i),F=i=>{while(up[i]!==i)i=up[i]=up[up[i]];return i};
  for(let i=1;i<P.length;i++){const p=P[i];if(!p)continue;if(p.fix){for(const[a,b,l]of p.sock){const z=p.z+l;if(z===0){if(!alone)up[F(i)]=F(0);continue}const q=p.x+a+NX*(p.y+b+NY*(z-1));if(own[q]&&stud[q])up[F(i)]=F(own[q])}continue}
   if(p.z===0){if(!alone)up[F(i)]=F(0);continue}let was=0;for(let j=0;j<p.d;j++)for(let k=0;k<p.w;k++){const q=p.x+k+NX*(p.y+j+NY*(p.z-1)),o=own[q];if(o!==was&&o&&stud[q]){up[F(i)]=F(o);was=o}}}if(alone){const n=new Map();let m=0,b=0;for(let i=1;i<P.length;i++)if(P[i]){const r=F(i),c=(n.get(r)??0)+1;n.set(r,c);if(c>m){m=c;b=r}}up[F(0)]=F(b)}return F};
 const drop=p=>{if(p.fix){for(let l=0;l<p.h;l++)for(let j=0;j<p.d;j++)for(let i=0;i<p.w;i++){const q=p.x+i+NX*(p.y+j+NY*(p.z+l));own[q]=0;stud[q]=0}}else paint(0,p)};
 for(;;){const F=groups();
  const g=F(0),old=P.length,held=o=>o>0&&o<old&&P[o]&&F(o)===g,map=new Map();for(let i=1;i<old;i++)if(P[i]&&F(i)!==g){const r=F(i);if(!map.has(r))map.set(r,[]);map.get(r).push(i)}
  let made=0;if(same<3)for(const l of map.values()){let k=0;const most=Math.min(4,1+(l.length>>8));
   search:for(const i of l){const p=P[i];if(!p||p.fix)continue;for(const[dx,dy]of DIR)for(let s=0;s<(dx?p.d:p.w);s++){const ax=dx?(dx>0?p.x+p.w-1:p.x):p.x+s,ay=dy?(dy>0?p.y+p.d-1:p.y):p.y+s,b=at(ax+dx,ay+dy,p.z);if(b<0||!held(own[b])||P[own[b]].fix)continue;
    const bx=ax+dx,by=ay+dy,lo=at(bx,by,p.z-1),hi=at(bx,by,p.z+1),oB=own[b];const Bt=P[oB].t;if(!(hi>=0&&held(own[hi])&&!Bt)&&!(lo>=0&&held(own[lo])&&stud[lo]))continue;
    const reach=dx?p.w:p.d,len=LEN.find(l=>l-1<=reach&&!(l>4&&!V[at(ax,ay,Math.min(NZ-1,p.z+1))]));if(!len)continue;const c={x:dx>0?bx-len+1:dx<0?bx:ax,y:dy>0?by-len+1:dy<0?by:ay,w:dx?len:1,d:dy?len:1};
    let t=true;for(let u=0;u<len&&t;u++){const q=at(c.x+(dx?u:0),c.y+(dy?u:0),p.z+1);if(q>=0&&own[q])t=false}
    let ok=p.w*p.d===len-1;for(let u=0;u<len&&!ok;u++){const x=c.x+(dx?u:0),y=c.y+(dy?u:0);if(x===bx&&y===by)continue;const m=at(x,y,p.z-1),h=at(x,y,p.z+1);if(m>=0&&own[m]&&stud[m]||h>=0&&own[h])ok=true}if(!ok)continue;
    const q=P[oB];P[i]=null;P[oB]=null;paint(0,p);paint(0,q);const inner=dx?{x:dx>0?c.x:c.x+1,y:c.y,w:len-1,d:1}:{x:c.x,y:dy>0?c.y:c.y+1,w:1,d:len-1};rest(p,inner);rest(q,{x:bx,y:by,w:1,d:1});P.push({...p,...c,t});paint(P.length-1,P.at(-1));made++;if(++k>=most)break search;continue search}}}
  bridges+=made;if(map.size<best*.995){best=map.size;stale=0}else stale++;if(stale>8)same=9;if(!made){for(const l of map.values()){lost.push(l.map(i=>P[i]).filter(Boolean));for(const i of l)if(P[i]){drop(P[i]);P[i]=null}}break}}
 lost=lost.filter(l=>l.length).sort((a,b)=>b.length-a.length);const list=P.filter(Boolean);
 console.log('bricks',list.length,'whole ones',list.filter(p=>p.fix).length,'of',nf-1,'bridges',bridges,'left out as loose: groups',lost.length,'bricks',lost.flat().length,'|',lost.slice(0,LOST).map(l=>`${l.length} ${pal[l[0].c].color}${l[0].fix?' '+l[0].fix:''} @${[l[0].x,l[0].y,l[0].z]}`).join(' | '));
 return list}
const all=[],T='Athen: ',sizes={};const add=(name,pieces)=>{const b={id:toId('build',T+name),name:T+name,pieces};if(pieces.length>2000||!pieces.length)throw Error(name+' '+pieces.length);all.push(b);return b.id};
const top=p=>p.z+(p.h??1);
function put(name,ps){ps.sort((a,b)=>a.z-b.z||a.y-b.y||a.x-b.x);let lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9];for(const p of ps){lo=[Math.min(lo[0],p.x),Math.min(lo[1],p.y),Math.min(lo[2],p.z)];hi=[Math.max(hi[0],p.x+p.w),Math.max(hi[1],p.y+p.d),Math.max(hi[2],top(p))]}
 const conv=(l,o)=>l.map((p,j)=>{const s=Math.min(p.w,p.d),L=Math.max(p.w,p.d),b=p.fix??`${p.t?'tile':'plate'}-${s}x${L}`,r=p.fix?p.rot:p.w>p.d?1:0;sizes[b]=(sizes[b]??0)+1;return{id:'p'+(j+1),brick:b,pos:[p.x-o[0],p.y-o[1],p.z-o[2]],...(r?{rot:r}:{}),...p.look}});let id;
 if(ps.length<=2000)id=add(name,conv(ps,lo));else{const root=[];for(let i=0;i*2000<ps.length;i++){const l=ps.slice(i*2000,i*2000+2000),o=[Math.min(...l.map(p=>p.x)),Math.min(...l.map(p=>p.y)),l[0].z];root.push({id:'t'+(i+1),build:add(`${name} ${i+1}`,conv(l,o)),pos:o.map((q,a)=>q-lo[a])})}id=add(name,root)}
 const size=hi.map((h,a)=>h-lo[a]);if(size[0]>128||size[1]>128)throw Error(name+' too large '+size);return{id,lo,size,n:ps.length}}
const {fix,...meta}=JSON.parse(readFileSync('meta.json')),ex=JSON.parse(readFileSync('extras.json')),out={...meta,pal:0,parts:{},extra:{}};
for(const[k,name]of[['trireme','Triere'],['chariot','Streitwagen'],['owl','Eule der Athene'],['dolphin','Delfin'],['parade','Festzug der Panathenäen']]){console.log(k);out.extra[k]=put(name,model(readFileSync(k+'.raw'),ex.items[k].dim,ex.pal,ex.items[k].fix,k==='owl'||k==='dolphin').map(p=>({...p,look:ex.pal[p.c]})))}
const h=meta.roof,partOf=p=>p.x>=h[0]&&p.x<h[1]&&p.y>=h[2]&&p.y<h[3]&&p.z>=h[4]?'Dach des Parthenon':`Feld ${1+(p.x/120|0)}-${1+(p.y/120|0)}`;
const town=model(readFileSync('v.raw'),meta.dim,meta.pal,fix);console.log('s',(Date.now()-T0)/1e3);
if(DRY){const cb={};for(const p of town){const c=p.fix?'whole':meta.pal[p.c].color;(cb[c]??=[0,0])[0]++;cb[c][1]+=p.w*p.d}console.log(Object.entries(cb).sort((a,b)=>b[1][0]-a[1][0]).slice(0,45).map(([c,[k,v]])=>`${c} ${k} (${(v/k).toFixed(1)})`).join('  '));process.exit()}
{const by={};for(const p of town)(by[partOf(p)]??=[]).push({...p,look:meta.pal[p.c]});for(const name of Object.keys(by).sort())out.parts[name]=put(name,by[name])}
if(new Set(all.map(b=>b.id)).size!==all.length)throw Error('ids');
console.log('MODEL',Object.values(out.parts).reduce((s,p)=>s+p.n,0),'parts',Object.keys(out.parts).length,'builds',all.length,'MB',(JSON.stringify(all).length/1e6).toFixed(1),sizes,Object.entries(out.extra).map(([k,v])=>k+':'+v.n+' '+v.size).join(' | '));
rmSync('final',{recursive:true,force:true});mkdirSync('final');for(const b of all)writeFileSync(`final/${b.id}.json`,JSON.stringify(b));writeFileSync('out.json',JSON.stringify(out));console.log('s',(Date.now()-T0)/1e3);
