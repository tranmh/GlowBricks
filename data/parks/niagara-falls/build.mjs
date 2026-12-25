import {readFileSync,writeFileSync,mkdirSync,rmSync} from 'fs';
const {toId}=await import('/home/tranmh/work/GlowBricks/dist/server/store.js');
const meta=JSON.parse(readFileSync('meta.json')),{pal,dim:[NX,NY,NZ]}=meta;const V=readFileSync('v.raw');const TARGET=980000;
let seed=11;const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/2**32};
const SZ={plate:[[4,8],[4,4],[2,8],[2,6],[2,4],[2,3],[2,2],[1,8],[1,6],[1,4],[1,3],[1,2],[1,1]],tile:[[2,4],[2,2],[1,4],[1,3],[1,2],[1,1]]};
const A=NX*NY,SIZE=A*NZ,T0=Date.now(),own=new Int32Array(SIZE),stud=new Uint8Array(SIZE);
const P=[null],parts=[];
const paint=(n,p)=>{for(let j=0;j<p.d;j++)for(let i=0;i<p.w;i++){const q=p.x+i+NX*(p.y+j+NY*p.z);own[q]=n;stud[q]=n&&!p.t?1:0}};
const index=new Map(),partOf=(x,y,z)=>{const n=z<250?`Feld ${1+(x/120|0)}-${1+(y/120|0)}`:`Turmspitze ${1+(x/120|0)}-${1+(y/120|0)}`;if(!index.has(n)){index.set(n,parts.length);parts.push(n)}return index.get(n)};
// bricks may reach over from one section into the next one, or the sections would not hold on to each other
function take(name,W,[x0,x1,z0,z1]){const y0=0,w=x1-x0,d=NY,f=new Int32Array(w*d);
 for(let z=z0;z<z1;z++){const odd=z&1,shift=(z>>1)&1,raw=(x,y)=>W[x+x0+NX*(y+y0+NY*z)];let any=0;for(let y=0;y<d;y++)for(let x=0;x<w;x++){const c=raw(x,y);any|=c;f[x+w*y]=c?c*2+(z+1<NZ&&V[x+x0+NX*(y+y0+NY*(z+1))]?1:0):0}if(!any)continue;
  for(let a=0;a<(odd?w:d);a++)for(let b=0;b<(odd?d:w);b++){const x=odd?a:b,y=odd?b:a,c=f[x+w*y];if(!c)continue;const t=!(c&1),first=b===0||(odd?raw(x,y-1):raw(x-1,y))!==c>>1;
   const g=(i,j)=>x+i<w&&y+j<d&&f[x+i+w*(y+j)]===c,thin=!(g(1,0)&&g(0,1)); // lines: joints of neighbouring layers never meet
   search:for(const[s,l]of SZ[t?'tile':'plate']){if(first&&(shift&&l>=6||thin&&odd&&l>2))continue;for(const r of odd?[0,1]:[1,0]){const ww=r?l:s,dd=r?s:l;if(x+ww>w||y+dd>d)continue;let ok=true;for(let j=0;j<dd&&ok;j++)for(let i=0;i<ww;i++)if(f[x+i+w*(y+j)]!==c){ok=false;break}if(!ok)continue;
     const p={x:x+x0,y:y+y0,z,w:ww,d:dd,t,c:c>>1,part:partOf(x,y,z)};P.push(p);paint(P.length-1,p);for(let j=0;j<dd;j++)for(let i=0;i<ww;i++)f[x+i+w*(y+j)]=0;break search}}}}
}
take('',V,[0,NX,0,NZ]);
// does everything hold on to the keel? The ship counts as a whole, across the cuts
const LEN=[8,6,4,3,2],DIR=[[1,0],[-1,0],[0,1],[0,-1]],at=(x,y,z)=>x<0||y<0||z<0||x>=NX||y>=NY||z>=NZ?-1:x+NX*(y+NY*z);let bridges=0,lost=[],same=0,prev=-1;
function rest(p,cut){ // what is left of a brick without a rectangle of its cells, as allowed bricks
 const x1=p.x+p.w,y1=p.y+p.d,c=cut,r=[];const add=(x,y,w,d)=>{if(w>0&&d>0)r.push([x,y,w,d])};add(p.x,p.y,p.w,c.y-p.y);add(p.x,c.y+c.d,p.w,y1-c.y-c.d);add(p.x,c.y,c.x-p.x,c.d);add(c.x+c.w,c.y,x1-c.x-c.w,c.d);
 for(let[x,y,w,d]of r)while(w>0&&d>0){const wide=w>=d,s=Math.min(w,d,2),L=Math.max(w,d),l=[8,6,4,3,2,1].find(l=>l<=L&&(l>=s)&&SZ[p.t?'tile':'plate'].some(([a,b])=>a===Math.min(s,l)&&b===Math.max(s,l)));
  // rows of the width s along the long side
  if(wide){for(let k=0;k<w;){const m=[8,6,4,3,2,1].find(l=>l<=w-k&&SZ[p.t?'tile':'plate'].some(([a,b])=>a===Math.min(s,l)&&b===Math.max(s,l)));P.push({...p,x:x+k,y,w:m,d:s});paint(P.length-1,P.at(-1));k+=m}y+=s;d-=s}
  else{for(let k=0;k<d;){const m=[8,6,4,3,2,1].find(l=>l<=d-k&&SZ[p.t?'tile':'plate'].some(([a,b])=>a===Math.min(s,l)&&b===Math.max(s,l)));P.push({...p,x,y:y+k,w:s,d:m});paint(P.length-1,P.at(-1));k+=m}x+=s;w-=s}}}
for(let pass=0;;pass++){
 const up=Int32Array.from(P,(_,i)=>i),F=i=>{while(up[i]!==i)i=up[i]=up[up[i]];return i};
 for(let i=1;i<P.length;i++){const p=P[i];if(!p)continue;if(p.z===0){up[F(i)]=F(0);continue}let was=0;for(let j=0;j<p.d;j++)for(let k=0;k<p.w;k++){const q=p.x+k+NX*(p.y+j+NY*(p.z-1)),o=own[q];if(o!==was&&stud[q]){up[F(i)]=F(o);was=o}}}
 const g=F(0),old=P.length,held=o=>o>0&&o<old&&P[o]&&F(o)===g,map=new Map();for(let i=1;i<old;i++)if(P[i]&&F(i)!==g){const r=F(i);if(!map.has(r))map.set(r,[]);map.get(r).push(i)}
 let made=0;const left=[];
 if(same<3)for(const l of map.values()){let k=0;const most=Math.min(4,1+(l.length>>8));
  search:for(const i of l){const p=P[i];if(!p)continue;for(const[dx,dy]of DIR)for(let s=0;s<(dx?p.d:p.w);s++){const ax=dx?(dx>0?p.x+p.w-1:p.x):p.x+s,ay=dy?(dy>0?p.y+p.d-1:p.y):p.y+s,b=at(ax+dx,ay+dy,p.z);if(b<0||!held(own[b]))continue;
    const bx=ax+dx,by=ay+dy,lo=at(bx,by,p.z-1),hi=at(bx,by,p.z+1),oB=own[b],above=hi>=0&&held(own[hi]),under=lo>=0&&held(own[lo])&&stud[lo];if(!above&&!under)continue;
    const reach=dx?p.w:p.d,len=LEN.find(l=>l-1<=reach&&!(l>4&&!V[at(ax,ay,Math.min(NZ-1,p.z+1))]));const c={x:dx>0?bx-len+1:dx<0?bx:ax,y:dy>0?by-len+1:dy<0?by:ay,w:dx?len:1,d:dy?len:1};
    let t=true;for(let u=0;u<len&&t;u++){const q=at(c.x+(dx?u:0),c.y+(dy?u:0),p.z+1);if(q>=0&&own[q])t=false}
    // the other end has to touch its own group above or below, unless the whole brick stays in one piece
    let ok=p.w*p.d===len-1;for(let u=0;u<len&&!ok;u++){const x=c.x+(dx?u:0),y=c.y+(dy?u:0);if(x===bx&&y===by)continue;const m=at(x,y,p.z-1),h=at(x,y,p.z+1);if(m>=0&&own[m]&&stud[m]||h>=0&&own[h])ok=true}if(!ok)continue;
    const q=P[oB];P[i]=null;P[oB]=null;paint(0,p);paint(0,q);const inner=dx?{x:dx>0?c.x:c.x+1,y:c.y,w:len-1,d:1}:{x:c.x,y:dy>0?c.y:c.y+1,w:1,d:len-1};rest(p,inner);rest(q,{x:bx,y:by,w:1,d:1});P.push({...p,...c,t});paint(P.length-1,P.at(-1));made++;if(++k>=most)break search;continue search}}
  if(!k)left.push(l)}
 bridges+=made;same=made===prev?same+1:0;prev=made;if(pass%30===0||!made)console.log("pass",pass,'loose groups',map.size,'bridges',made);
 if(!made){for(const l of map.values()){lost.push(l.map(i=>P[i]).filter(Boolean));for(const i of l)if(P[i]){paint(0,P[i]);P[i]=null}}break}}
lost=lost.filter(l=>l.length).sort((a,b)=>b.length-a.length);
let n=P.reduce((s,p)=>s+(p?1:0),0);
console.log('natural',n,'parts',parts.length,'s',(Date.now()-T0)/1e3,'loose',lost.length,'groups',lost.flat().length,'bricks');console.log(lost.slice(0,25).map(l=>`${l.length} ${pal[l[0].c].color} @${[l[0].x,l[0].y,l[0].z]}`).join(' | '));
{const by={};for(const p of lost.flat())by[pal[p.c].color]=(by[pal[p.c].color]??0)+1;console.log('loose by colour',by)}
if(process.argv[2]==='dry'){const cb={},sz={},zz={};for(const p of P)if(p){const c=pal[p.c].color;(cb[c]??=[0,0])[0]++;cb[c][1]+=p.w*p.d;const s=[p.w,p.d].sort()+(p.t?'t':'');sz[s]=(sz[s]??0)+1}console.log(Object.entries(cb).sort((a,b)=>b[1][0]-a[1][0]).slice(0,45).map(([c,[k,v]])=>`${c} ${k} (${(v/k).toFixed(1)})`).join('  '));console.log(sz)}
if(n>TARGET)throw Error('too many');if(process.argv[2]==='dry')process.exit();
// smaller bricks where both halves stand on something that is held straight from below: nothing can come loose
const dg=new Uint8Array(6e6),below=p=>{if(p.z===0)return true;for(let j=0;j<p.d;j++)for(let i=0;i<p.w;i++){const q=p.x+i+NX*(p.y+j+NY*(p.z-1));if(own[q]&&stud[q]&&dg[own[q]])return true}return false};
{const o=[];for(let i=1;i<P.length;i++)if(P[i])o.push(i);o.sort((a,b)=>P[a].z-P[b].z);for(const i of o)if(below(P[i]))dg[i]=1}
const cand=[];P.forEach((p,i)=>{if(p&&dg[i]&&p.w*p.d>1)cand.push(i)});
while(n<TARGET&&cand.length){const k=(rnd()*cand.length)|0,i=cand[k];cand[k]=cand.at(-1);cand.pop();const p=P[i],wide=p.w>=p.d,l=wide?p.w:p.d,h=l===3?1:l>>1;const p1=wide?{...p,w:h}:{...p,d:h},p2=wide?{...p,x:p.x+h,w:p.w-h}:{...p,y:p.y+h,d:p.d-h};
 if(!below(p1)||!below(p2))continue;P[i]=p1;const m=P.push(p2)-1;dg[m]=1;paint(m,p2);n++;if(p1.w*p1.d>1)cand.push(i);if(p2.w*p2.d>1)cand.push(m)}
console.log('after',n,'left to split',cand.length,'s',(Date.now()-T0)/1e3);
const all=[],T='Niagara: ',sizes={};const add=(name,pieces,description)=>{const b={id:toId('build',T+name),name:T+name,...(description?{description}:{}),pieces};if(pieces.length>2000||!pieces.length)throw Error(name+' '+pieces.length);all.push(b);return b.id};
// p: {x,y,z,w,d,t,look} -> one build, or a build of builds
function put(name,ps){ps.sort((a,b)=>a.z-b.z||a.y-b.y||a.x-b.x);let lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9];for(const p of ps){lo=[Math.min(lo[0],p.x),Math.min(lo[1],p.y),Math.min(lo[2],p.z)];hi=[Math.max(hi[0],p.x+p.w),Math.max(hi[1],p.y+p.d),Math.max(hi[2],p.z+1)]}
 const conv=(l,o)=>l.map((p,j)=>{const s=Math.min(p.w,p.d),L=Math.max(p.w,p.d),b=`${p.t?'tile':'plate'}-${s}x${L}`;sizes[b]=(sizes[b]??0)+1;return{id:'p'+(j+1),brick:b,pos:[p.x-o[0],p.y-o[1],p.z-o[2]],...(p.w>p.d?{rot:1}:{}),...p.look}});let id;
 if(ps.length<=2000)id=add(name,conv(ps,lo));else{const root=[];for(let i=0;i*2000<ps.length;i++){const l=ps.slice(i*2000,i*2000+2000),o=[Math.min(...l.map(p=>p.x)),Math.min(...l.map(p=>p.y)),l[0].z];root.push({id:'t'+(i+1),build:add(`${name} ${i+1}`,conv(l,o)),pos:o.map((q,a)=>q-lo[a])})}id=add(name,root)}
 return{id,lo,size:hi.map((h,a)=>h-lo[a]),n:ps.length}}
const out={...meta,pal:0,parts:{},extra:{}};{const by=parts.map(()=>[]);for(const p of P)if(p)by[p.part].push({...p,x:p.x-NX/2,look:pal[p.c]});parts.forEach((name,i)=>{if(by[i].length)out.parts[name]=put(name,by[i])})}
const hs=(a,b,c=0)=>{let h=(Math.imul(a+500,73856093)^Math.imul(b+500,19349663)^Math.imul(c+7,83492791))>>>0;h=Math.imul(h^h>>>15,0x5bd1e995)>>>0;h=Math.imul(h^h>>>13,0x27d4eb2d)>>>0;return((h^h>>>15)>>>0)/2**32};
// a rainbow in two halves, bricks as wide as the band is flat
{const COL=['#ff3b3b','#ff8f2a','#ffe03a','#4fd35a','#33b6ff','#3f63ff','#9a4dff'],R=88,B=2;for(const[side,x0,x1]of[['links',-R,0],['rechts',0,R]]){const l=[];for(let z=0;z<R*2;z++){let run=null;const end=()=>{if(!run)return;let{x,n,c}=run;let first=z&1?3:8;while(n>0){const w=[8,6,4,3,2,1].find(w=>w<=n&&w<=first);l.push({x,y:0,z,w,d:2,look:{color:COL[c],glow:.35}});x+=w;n-=w;first=8}run=null};
  for(let x=x0;x<x1;x++){const r=Math.hypot(x+.5,z/2+.25),c=Math.floor((R-r)/B),ok=r<R&&c<COL.length;if(ok&&run&&run.c===c)run.n++;else{end();if(ok)run={x,n:1,c}}}end()}out.extra['rainbow '+side]=put('Regenbogen '+side,l)}}
// the boats, drawn half as large
for(const[key,name,SH,TR]of[['boatCA','Boot Kanada','#e5262b','#d8242a'],['boatUS','Boot USA','#2f86e8','#2465b8']]){const l=[],a=(x,y,z,w,d,color,k={},t=0)=>l.push({x,y,z,w,d,t,look:{color,...k}});
 for(const x of[0,8])for(let z=0;z<4;z++)for(let y=z<2?2:0;y<32;y+=2)a(x,y,z,2,2,z===3?TR:'#f4f6f7');
 for(let y=0;y<32;y+=2){a(0,y,4,8,2,'#d9dee2');a(8,y,4,2,2,'#d9dee2')}
 for(let z=5;z<11;z++)for(let y=8;y<26;y+=2)for(const x of[1,7])a(x,y,z,2,2,z===7||z===8?'#ffe2a0':'#f4f6f7',z===7||z===8?{glow:.5}:{});for(let z=5;z<11;z++)for(const y of[8,24])a(3,y,z,4,2,z===7||z===8?'#3f5870':'#f4f6f7');
 for(let y=8;y<26;y+=2){a(1,y,11,4,2,'#e8ecee');a(5,y,11,4,2,'#e8ecee')}
 for(let z=12;z<16;z++)a(4,20,z,2,4,z===14?'#3f5870':'#ffffff');a(4,20,16,2,4,TR);for(let z=17;z<22;z++)a(4,22,z,1,1,'#c9ced2');
 const man=(x,y,z)=>{for(let k=0;k<3;k++)a(x,y,z+k,1,1,SH);a(x,y,z+3,1,1,'#e8b48c')};for(let y=0;y<8;y+=2)for(let x=0;x<10;x+=2)if(hs(x,y,5)<.85)man(x+(y%4?1:0),y,5);for(let y=9;y<19;y+=2)for(let x=1;x<9;x+=2)if(hs(x,y,9)<.8)man(x,y,12);for(let x=0;x<10;x+=2){man(x,27,5);man(x+1,30,5)}
 out.extra[key]=put(name,l)}
{const W={color:'#ffffff'},G={color:'#aab4bd'},B={color:'#2b2f36'},Y={color:'#ffb12a'},p=(x,y,z,w,d,look,t=0)=>({x,y,z,w,d,t,look});out.extra.gull=put('Möwe',[p(8,3,0,2,4,W),p(8,1,1,2,8,W),p(2,3,1,6,2,G),p(10,3,1,6,2,G),p(6,3,2,6,2,W,0),p(8,1,2,2,2,W),p(8,0,2,2,1,Y,1),p(0,3,2,4,2,B,1),p(14,3,2,4,2,B,1)])}
if(new Set(all.map(b=>b.id)).size!==all.length)throw Error('ids');
console.log('MODEL',Object.values(out.parts).reduce((s,p)=>s+p.n,0),'builds',all.length,'MB',(JSON.stringify(all).length/1e6).toFixed(1),sizes,Object.entries(out.extra).map(([k,v])=>k+':'+v.n+' '+v.size).join(' | '));
rmSync('final',{recursive:true,force:true});mkdirSync('final');for(const b of all)writeFileSync(`final/${b.id}.json`,JSON.stringify(b));writeFileSync('out.json',JSON.stringify(out));console.log('s',(Date.now()-T0)/1e3);
