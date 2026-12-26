// voxels -> bricks -> builds: reads meta.json and *.raw of the current folder, writes final/ and out.json there. The car gets exactly CAR bricks: the hidden frame inside is made of as many as are missing.
// A layer is 0.4 of a cell. The frame consists of cubes of 8 x 8 cells and 20 layers (= 8 cells).
import {readFileSync,writeFileSync,mkdirSync,rmSync} from 'fs';
const e=await import(new URL('../../../dist/engine/index.js',import.meta.url));const {toId}=await import(new URL('../../../dist/server/store.js',import.meta.url));
const {pal,meta,core:CORE}=JSON.parse(readFileSync('meta.json'));const CAR=970000,MH=20;let dropped=0;
const SZ={plate:[[2,8],[2,6],[4,4],[2,4],[2,3],[2,2],[1,8],[1,6],[1,4],[1,3],[1,2],[1,1]],tile:[[2,4],[2,2],[1,4],[1,3],[1,2],[1,1]]};
SZ.core=[[4,8],[4,6],...SZ.plate];
// Eight bonds are tried for every part, and the one that leaves the fewest bricks without hold is taken. Every part stands on its own lowest layer, as each is an actor of its own.
function tileUp(name,box){let best;for(let bond=0;bond<8;bond++){const t=lay(name,box,bond);if(!best||t.lost.length<best.lost.length)best=t;if(!t.lost.length)break}
 dropped+=best.lost.length;if(best.lost.length)console.log('DROPPED',name,box??'',best.lost.length,'x,y,layer:',best.lost.map(p=>[p.x,p.y,p.z]+' '+p.w+'x'+p.d+' '+pal[p.look].color).join(' | '));return best}
const fits=(t,a,b)=>SZ[t?'tile':'plate'].some(([s,l])=>s===Math.min(a,b)&&l===Math.max(a,b));
function lay(name,box,bond){ // -> {ps:[{x,y,z,w,d,h,t,look} or {mod:1,...}],lost,size,lo}; t: a tile, nothing lies on it
 const m=meta[name],[W,D,H]=m.size,raw=readFileSync(name+'.raw');const [x0,x1,y0,y1]=box??[0,W,0,D];const w=x1-x0,d=y1-y0,flip=bond&1; // every other bond is laid from the other side
 const v=new Uint8Array(w*d*H);for(let z=0;z<H;z++)for(let y=0;y<d;y++)for(let x=0;x<w;x++)v[(flip?w-1-x:x)+w*(y+d*z)]=raw[x+x0+W*(y+y0+D*z)];
 const I=(x,y,z)=>x+w*(y+d*z);const P=[null];const own=new Int32Array(v.length),stud=new Uint8Array(v.length);
 const paint=(n,p)=>{for(let k=0;k<p.h;k++)for(let j=0;j<p.d;j++)for(let i=0;i<p.w;i++){const q=I(p.x+i,p.y+j,p.z+k);own[q]=n;stud[q]=n&&!p.t&&k===p.h-1?1:0}},put=p=>{P.push(p);paint(P.length-1,p)};
 for(let z=0;z+MH<=H;z++)for(let y=0;y+8<=d;y+=8)for(let x=0;x+8<=w;x+=8){let ok=true;for(let k=0;k<MH&&ok;k++)for(let j=0;j<8&&ok;j++)for(let i=0;i<8;i++){const q=I(x+i,y+j,z+k);if(v[q]!==CORE||own[q]){ok=false;break}}if(ok)put({mod:1,x,y,z,w:8,d:8,h:MH})}
 for(let z=0;z<H;z++){const odd=(z+(bond>>1))&1;
  const fam=q=>{const c=v[q];if(!c||own[q])return 0;return c*4+(z+1<H&&v[q+w*d]?(c===CORE?2:1):0)};
  const f=new Int32Array(w*d);for(let k=0;k<w*d;k++)f[k]=fam(k+w*d*z);
  for(let a=0;a<(odd?w:d);a++)for(let b=0;b<(odd?d:w);b++){const x=odd?a:b,y=odd?b:a;const c=f[x+w*y];if(!c)continue;const kind=(c&3)===0?'tile':(c&3)===2?'core':'plate';
   const shift=((z>>1)+(bond>>2))&1; // start every other pair of layers with a shorter brick, so that joints are staggered
   const q0=I(x,y,z),qb=odd?q0-w:q0-1;const first=b===0||v[qb]!==v[q0];
   search:for(const [s,l] of SZ[kind]){if(first&&shift&&l>=6)continue;for(const r of odd?[0,1]:[1,0]){const ww=r?l:s,dd=r?s:l;if(x+ww>w||y+dd>d)continue;let ok=true;for(let j=0;j<dd&&ok;j++)for(let i=0;i<ww;i++)if(f[x+i+w*(y+j)]!==c){ok=false;break}
    if(!ok)continue;put({x,y,z,w:ww,d:dd,h:1,t:kind==='tile',look:v[q0]});for(let j=0;j<dd;j++)for(let i=0;i<ww;i++)f[x+i+w*(y+j)]=0;break search}}
   if(f[x+w*y])throw Error('gap')}}
 // What does not hold gets bridges: a brick one cell wide from the loose one into a neighbour that is held. First only to neighbours of the same colour, then to any (that cell takes the colour of the loose brick).
 let gz=0;while(!own.subarray(gz*w*d,(gz+1)*w*d).some(Boolean))gz++;const at=(x,y,z)=>x<0||y<0||z<0||x>=w||y>=d||z>=H?-1:I(x,y,z);
 const rest=(p,c)=>{for(let[x,y,ww,dd]of[[p.x,p.y,p.w,c.y-p.y],[p.x,c.y+c.d,p.w,p.y+p.d-c.y-c.d],[p.x,c.y,c.x-p.x,c.d],[c.x+c.w,c.y,p.x+p.w-c.x-c.w,c.d]])while(ww>0&&dd>0){const wide=ww>=dd,s=Math.min(ww,dd,2),n=wide?ww:dd;for(let k=0;k<n;){const l=[8,6,4,3,2,1].find(l=>l<=n-k&&fits(p.t,s,l));put({...p,...(wide?{x:x+k,y,w:l,d:s}:{x,y:y+k,w:s,d:l})});k+=l}if(wide){y+=s;dd-=s}else{x+=s;ww-=s}}};
 let groups,F,ground,any=false,least=1e9,stale=0;
 for(;;){const up=Int32Array.from(P,(_,i)=>i);F=i=>{while(up[i]!==i)i=up[i]=up[up[i]];return i};
  for(let i=1;i<P.length;i++){const p=P[i];if(!p)continue;if(p.z===gz){up[F(i)]=F(0);continue}for(let j=0;j<p.d;j++)for(let k=0;k<p.w;k++){const u=I(p.x+k,p.y+j,p.z-1);if(own[u]&&stud[u])up[F(i)]=F(own[u])}}
  ground=F(0);const old=P.length,held=q=>q>=0&&own[q]>0&&own[q]<old&&P[own[q]]&&F(own[q])===ground;groups=new Map();let n=0;for(let i=1;i<old;i++)if(P[i]&&F(i)!==ground){const r=F(i);n++;if(!groups.has(r))groups.set(r,[]);groups.get(r).push(i)}
  if(n<least){least=n;stale=0}else if(++stale>30)break;if(!n)break;let made=0;
  for(const l of groups.values()){search:for(const i of l){const p=P[i];if(!p||p.mod)continue;for(const[dx,dy]of[[1,0],[-1,0],[0,1],[0,-1]])for(let s=0;s<(dx?p.d:p.w);s++){const ax=dx?(dx>0?p.x+p.w-1:p.x):p.x+s,ay=dy?(dy>0?p.y+p.d-1:p.y):p.y+s,bx=ax+dx,by=ay+dy,b=at(bx,by,p.z);if(b<0||!held(b))continue;
    const q=P[own[b]],hi=at(bx,by,p.z+1),lo=at(bx,by,p.z-1);if(q.mod||!any&&q.look!==p.look||!held(hi)&&!(held(lo)&&stud[lo]))continue;
    const len=[8,6,4,3,2].find(n=>n-1<=(dx?p.w:p.d)&&(n<=4||hi>=0&&own[hi]));const c={x:dx>0?bx-len+1:dx<0?bx:ax,y:dy>0?by-len+1:dy<0?by:ay,w:dx?len:1,d:dy?len:1};
    let t=true,ok=p.w*p.d===len-1;for(let u=0;u<len;u++){const x=c.x+(dx?u:0),y=c.y+(dy?u:0),h=at(x,y,p.z+1),k=at(x,y,p.z-1);if(h>=0&&own[h])t=false;if((x!==bx||y!==by)&&(h>=0&&own[h]||k>=0&&own[k]&&stud[k]))ok=true}
    if(!ok||t&&len>4)continue;const inner=dx?{x:dx>0?c.x:c.x+1,y:c.y,w:len-1,d:1}:{x:c.x,y:dy>0?c.y:c.y+1,w:1,d:len-1};P[i]=null;P[own[b]]=null;paint(0,p);paint(0,q);rest(p,inner);rest(q,{x:bx,y:by,w:1,d:1});put({...p,...c,t});made++;break search}}}
  if(!made){if(any)break;any=true}else any=false}
 const lost=[];for(let i=1;i<P.length;i++){const p=P[i];if(!p)continue;if(flip)p.x=w-p.x-p.w;if(F(i)!==ground){lost.push({...p,x:p.x+m.lo[0]+x0,y:p.y+m.lo[1]+y0,z:p.z+m.lo[2]});P[i]=null}}
 const ps=P.filter(Boolean),lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9];for(const p of ps)[[p.x,p.w],[p.y,p.d],[p.z,p.h]].forEach(([c,s],a)=>{lo[a]=Math.min(lo[a],c);hi[a]=Math.max(hi[a],c+s)});
 for(const p of ps){p.x-=lo[0];p.y-=lo[1];p.z-=lo[2]}
 return{ps,lost,size:hi.map((h,a)=>h-lo[a]),lo:[lo[0]+m.lo[0]+x0,lo[1]+m.lo[1]+y0,lo[2]+m.lo[2]]}}
// ---- parts
const B=meta.body,[bw,bd]=B.size,mx=-B.lo[0],ys=[0,108,216,bd];const N=['Front','Cabin','Rear'];
const parts=[];for(let j=0;j<3;j++)for(const s of[0,1])parts.push([`Body ${N[j]} ${s?'left':'right'}`,tileUp('body',[s?mx:0,s?bw:mx,ys[j],ys[j+1]])]);
for(const[k,n]of[['roof','Roof'],['wing','Wing'],['head','Headlights'],['tail','Brake lights'],['wheel','Wheel'],['brake','Brake right'],['brakel','Brake left'],['fire','Exhaust fire']])parts.push([n,tileUp(k)]);
const times=n=>/Wheel/.test(n)?4:/Brake (r|le)/.test(n)?2:/fire/.test(n)?0:1;
let fixed=0,mods=0;for(const[n,t]of parts){const q=t.ps.filter(p=>p.mod).length;fixed+=(t.ps.length-q)*times(n);mods+=q;console.log(n,t.ps.length,'mods',q,t.size,t.lo)}
const need=CAR-fixed,lo=Math.floor(need/mods),more=need-lo*mods;console.log({fixed,mods,perModule:need/mods});if(lo<80||lo>1150)throw Error('module');
const all=[];const T='MCT Supercar: ';const add=(name,pieces,description)=>{const b={id:toId('build',T+name),name:T+name,...(description?{description}:{}),pieces};if(pieces.length>2000)throw Error(name+pieces.length);all.push(b);return b.id};
const TONE=[72,71,8]; // Dark_Bluish_Grey, Light_Bluish_Grey, Dark_Grey: nobody sees the frame
// a cube of n pieces: a course of plates below and above that hold it together, six courses of bricks between them. The bricks are halved until there are n; when all are 1x1, some become three plates.
function module(n){const q=[];let z=0;for(const[c,h]of[1,3,3,3,3,3,3,1].entries()){for(let i=0;i<4;i++)for(let j=0;j<2;j++)q.push(c&1?[j*4,i*2,z,4,2,h]:[i*2,j*4,z,2,4,h]);z+=h}
 const plates=n>400?(n-399)>>1:0,wide=n-2*plates; // each brick that becomes plates adds two
 while(q.length<wide){let k=-1;q.forEach((p,i)=>{if(p[5]===3&&p[3]*p[4]>1&&(k<0||p[3]*p[4]>q[k][3]*q[k][4]))k=i});const[x,y,z,w,d,h]=q[k];q.splice(k,1,...w>d?[[x,y,z,w/2,d,h],[x+w/2,y,z,w/2,d,h]]:[[x,y,z,w,d/2,h],[x,y+d/2,z,w,d/2,h]])}
 for(let i=0;i<plates;i++){const k=q.findIndex(p=>p[3]*p[4]*p[5]===3);const[x,y,z]=q[k];q.splice(k,1,...[0,1,2].map(a=>[x,y,z+a,1,1,1]))}
 if(q.length!==n)throw Error('module '+q.length);
 q.sort((a,b)=>a[2]-b[2]);return q.map(([x,y,z,w,d,h],i)=>({id:'p'+(i+1),brick:`${h===3?'brick':'plate'}-${Math.min(w,d)}x${Math.max(w,d)}`,pos:[x,y,z],...(w>d?{rot:1}:{}),color:TONE[(x+y+z)%3]}))}
const MA=add('Frame A',module(lo)),MB=add('Frame B',module(lo+1));
const out={};let used=0;
for(const[n,t]of parts){t.ps.sort((a,b)=>a.z-b.z||a.y-b.y||a.x-b.x);const root=[];const bricks=t.ps.filter(p=>!p.mod);
 const conv=(l,o)=>l.map((p,i)=>({id:'p'+(i+1),brick:`${p.t?'tile':'plate'}-${Math.min(p.w,p.d)}x${Math.max(p.w,p.d)}`,pos:[p.x-o[0],p.y-o[1],p.z-o[2]],...(p.w>p.d?{rot:1}:{}),...pal[p.look]}));
 const k=Math.ceil(bricks.length/2000);if(k===1)root.push(...conv(bricks,[0,0,0]));else for(let i=0;i<k;i++){const l=bricks.slice(i*2000,i*2000+2000);const o=[0,1,2].map(a=>Math.min(...l.map(p=>p['xyz'[a]])));root.push({id:'t'+(i+1),build:add(`${n} ${i+1}`,conv(l,o)),pos:o})}
 let i=0;for(const p of t.ps)if(p.mod)root.push({id:'f'+(++i),build:used++<more?MB:MA,pos:[p.x,p.y,p.z]});
 root.sort((a,b)=>a.pos[2]-b.pos[2]);
 out[n]={id:add(n,root),lo:t.lo,size:t.size}}
const P=(brick,pos,color,x={})=>({brick,pos,color,...x});const idd=l=>l.map((p,i)=>({id:'p'+(i+1),...p}));
// road: 0 Black, 15 White; marks 15; gates 322 Medium_Azure and 353 Coral; streaks 15 and 232 Sky_Blue. The light keeps its own free colour.
const LIGHT={322:'#00d8ff',353:'#ff2a5a'};
{const l=[];for(let x=0;x<64;x+=2)for(let y=0;y<64;y+=4)l.push(P('tile-2x4',[x,y,0],x<2||x>=62?15:0));out.road={id:add('Road',idd(l))}}
{const l=[];for(const x of[0,96])for(let y=0;y<16;y+=4)l.push(P('tile-2x4',[x,y,0],15,{glow:.5,glowColor:'#ffffff'}));out.dash={id:add('Lane marks',idd(l))}}
// posts of 100 layers (40 cells): every 20 layers one brick of the other colour, five bricks and two plates; two layers of plates across
for(const[k,c,c2]of[['A',322,353],['B',353,322]]){const l=[],lit=c=>({glow:.8,glowColor:LIGHT[c]});for(const x of[0,124])for(let z=0;z<100;z+=20)for(let i=0;i<8;i++)l.push(i<6?P('brick-2x2',[x,0,z+i*3],i?c:c2,lit(i?c:c2)):P('plate-2x2',[x,0,z+12+i],c,lit(c)));
 for(let q=0;q<2;q++){for(let x=q*2;x<126-q*2;x+=0){const n=Math.min(8,126-q*2-x),cc=q?c2:c;l.push(P('plate-2x'+n,[x,0,100+q],cc,{...lit(cc),...(n>2?{rot:1}:{})}));x+=n}}out['gate'+k]={id:add('Light gate '+k,idd(l))}}
{const l=[];for(let y=0;y<64;y+=8)l.push(P('plate-1x8',[0,y,0],15,{glow:1,glowColor:'#ffffff'}));for(let y=0;y<64;y+=4)l.push(P('tile-1x4',[0,y,1],232,{glow:1,glowColor:'#8fe8ff'}));out.streak={id:add('Light streak',idd(l))}}
const by=new Map(all.map(b=>[b.id,b]));if(by.size!==all.length)throw Error('ids');const lib={brick:i=>e.BUILTIN.brick(i),build:i=>by.get(i)};
let total=0;for(const[n]of parts){const c=e.checkBuild(by.get(out[n].id),lib);const s=c.analysis.size;total+=c.analysis.pieces.length*times(n);console.log(n,c.analysis.pieces.length,'problems',c.problems,'warnings',c.warnings.map(w=>w.slice(0,120)),'overlaps',c.analysis.overlaps.length,String(s)===String(out[n].size)?'':'SIZE')}
for(const k of['road','dash','gateA','gateB','streak']){const c=e.checkBuild(by.get(out[k].id),lib);console.log(k,c.analysis.pieces.length,c.analysis.size,c.problems,c.warnings)}
if(total!==CAR)throw Error('car '+total);console.log('CAR',total,'dropped',dropped,'builds',all.length,'MB',(JSON.stringify(all).length/1e6).toFixed(1));
rmSync('final',{recursive:true,force:true});mkdirSync('final');all.forEach(b=>writeFileSync(`final/${b.id}.json`,JSON.stringify(b)));writeFileSync('out.json',JSON.stringify({...out,total}));
