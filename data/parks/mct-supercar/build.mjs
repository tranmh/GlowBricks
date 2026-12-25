import {readFileSync,writeFileSync,mkdirSync,rmSync} from 'fs';
const e=await import('/home/tranmh/work/GlowBricks/dist/engine/index.js');const {toId}=await import('/home/tranmh/work/GlowBricks/dist/server/store.js');
const {pal,meta,core:CORE}=JSON.parse(readFileSync('meta.json'));const CAR=970000;
const SZ={plate:[[2,8],[2,6],[4,4],[2,4],[2,3],[2,2],[1,8],[1,6],[1,4],[1,3],[1,2],[1,1]],tile:[[2,4],[2,2],[1,4],[1,3],[1,2],[1,1]]};
SZ.core=[[4,8],[4,6],...SZ.plate];
function tileUp(name,box){ // -> {pieces:[{b,x,y,z,r,look}],mods:[[x,y,z]]} in world cells
 const m=meta[name],[W,D,H]=m.size,raw=readFileSync(name+'.raw');const [x0,x1,y0,y1]=box??[0,W,0,D];const w=x1-x0,d=y1-y0;
 const v=new Uint8Array(w*d*H);for(let z=0;z<H;z++)for(let y=0;y<d;y++)for(let x=0;x<w;x++)v[x+w*(y+d*z)]=raw[x+x0+W*(y+y0+D*z)];
 const I=(x,y,z)=>x+w*(y+d*z);const P=[null],mods=[];const own=new Int32Array(v.length),stud=new Uint8Array(v.length);
 const put=(p,ww,dd,hh,st)=>{const n=P.length;P.push(p);for(let k=0;k<hh;k++)for(let j=0;j<dd;j++)for(let i=0;i<ww;i++){const q=I(p.x+i,p.y+j,p.z+k);own[q]=n;stud[q]=st&&k===hh-1?1:0}};
 for(let z=0;z+16<=H;z++)for(let y=0;y+8<=d;y+=8)for(let x=0;x+8<=w;x+=8){let ok=true;for(let k=0;k<16&&ok;k++)for(let j=0;j<8&&ok;j++)for(let i=0;i<8;i++){const q=I(x+i,y+j,z+k);if(v[q]!==CORE||own[q]){ok=false;break}}if(ok)put({mod:1,x,y,z},8,8,16,1)}
 for(let z=0;z<H;z++){const odd=z&1;const line=[];
  const fam=q=>{const c=v[q];if(!c||own[q])return 0;return c*4+(z+1<H&&v[q+w*d]?(c===CORE?2:1):0)};
  const f=new Int32Array(w*d);for(let k=0;k<w*d;k++)f[k]=fam(k+w*d*z);
  for(let a=0;a<(odd?w:d);a++)for(let b=0;b<(odd?d:w);b++){const x=odd?a:b,y=odd?b:a;const c=f[x+w*y];if(!c)continue;const kind=(c&3)===0?'tile':(c&3)===2?'core':'plate';
   const shift=(z>>1)&1; // start every other pair of layers with a shorter brick, so that joints are staggered
   const q0=I(x,y,z),qb=odd?q0-w:q0-1;const first=b===0||v[qb]!==v[q0];
   search:for(const [s,l] of SZ[kind]){if(first&&shift&&l>=6)continue;for(const r of odd?[0,1]:[1,0]){const ww=r?l:s,dd=r?s:l;if(x+ww>w||y+dd>d)continue;let ok=true;for(let j=0;j<dd&&ok;j++)for(let i=0;i<ww;i++)if(f[x+i+w*(y+j)]!==c){ok=false;break}
    if(!ok)continue;const t=kind==='tile';put({b:`${t?'tile':'plate'}-${s}x${l}`,x,y,z,r,look:v[I(x,y,z)]},ww,dd,1,!t);for(let j=0;j<dd;j++)for(let i=0;i<ww;i++)f[x+i+w*(y+j)]=0;break search}}
   if(f[x+w*y])throw Error('gap')}}
 // loose?
 const up=new Int32Array(P.length).map((_,i)=>i);const F=i=>{while(up[i]!==i)i=up[i]=up[up[i]];return i};
 let gz=0;while(!own.subarray(gz*w*d,(gz+1)*w*d).some(Boolean))gz++;for(let z=gz;z<H;z++)for(let k=0;k<w*d;k++){const q=k+w*d*z;if(!own[q])continue;if(z===gz)up[F(own[q])]=F(0);else{const u=q-w*d;if(own[u]&&stud[u]&&own[u]!==own[q])up[F(own[q])]=F(own[u])}}
 const g=F(0);const cells=new Map();let lost=0;const by={};for(let i=1;i<P.length;i++)if(F(i)!==g){const p=P[i];lost++;const r=F(i);(by[r]??=[]).push(p);P[i]=null}
 const big=Object.values(by).sort((a,b)=>b.length-a.length);if(lost)console.log(name,box??'','loose',lost,'groups',big.length,big.slice(0,4).map(l=>l.length+'@'+[l[0].x+m.lo[0]+x0,l[0].y+m.lo[1]+y0,(l[0].z+m.lo[2])/2]+' '+pal[l[0].look]?.color).join(' | '));
 let ps=P.filter(Boolean);const lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9];
 for(const p of ps){const [s,l]=p.mod?[8,8]:p.b.split('-')[1].split('x').map(Number);const q=[p.r?l:s,p.r?s:l,p.mod?16:1];[p.x,p.y,p.z].forEach((c,a)=>{lo[a]=Math.min(lo[a],c);hi[a]=Math.max(hi[a],c+q[a])})}
 for(const p of ps){p.x-=lo[0];p.y-=lo[1];p.z-=lo[2]}
 return{ps,size:hi.map((h,a)=>h-lo[a]),lo:[lo[0]+m.lo[0]+x0,lo[1]+m.lo[1]+y0,lo[2]+m.lo[2]]}}
// ---- parts
const B=meta.body,[bw,bd]=B.size,mx=-B.lo[0],ys=[0,108,216,bd];const N=['Front','Cabin','Rear'];
const parts=[];for(let j=0;j<3;j++)for(const s of[0,1])parts.push([`Body ${N[j]} ${s?'left':'right'}`,tileUp('body',[s?mx:0,s?bw:mx,ys[j],ys[j+1]])]);
for(const[k,n]of[['roof','Roof'],['wing','Wing'],['head','Headlights'],['tail','Brake lights'],['wheel','Wheel'],['brake','Brake right'],['brakel','Brake left'],['fire','Exhaust fire']])parts.push([n,tileUp(k)]);
const times=n=>/Wheel/.test(n)?4:/Brake (r|le)/.test(n)?2:/fire/.test(n)?0:1;
let fixed=0,mods=0;for(const[n,t]of parts){const q=t.ps.filter(p=>p.mod).length;fixed+=(t.ps.length-q)*times(n);mods+=q;console.log(n,t.ps.length,'mods',q,t.size,t.lo)}
const need=CAR-fixed,lo=Math.floor(need/mods),more=need-lo*mods;console.log({fixed,mods,perModule:need/mods});if(lo<64||lo>1023)throw Error('module');
const all=[];const T='MCT Supercar: ';const add=(name,pieces,description)=>{const b={id:toId('build',T+name),name:T+name,...(description?{description}:{}),pieces};if(pieces.length>2000)throw Error(name+pieces.length);all.push(b);return b.id};
const TONE=['#5b616e','#686f7d','#4f5561'];
function module(n){let q=[];for(let z=0;z<16;z+=2)for(let i=0;i<4;i++)for(let j=0;j<2;j++)q.push(z%4?[j*4,i*2,z,4,2,2]:[i*2,j*4,z,2,4,2]);
 while(q.length<n){let k=0;for(let i=1;i<q.length;i++)if(q[i][3]*q[i][4]*q[i][5]>q[k][3]*q[k][4]*q[k][5])k=i;const[x,y,z,w,d,h]=q[k];const o=w>d&&w>1?[[x,y,z,w/2,d,h],[x+w/2,y,z,w/2,d,h]]:d>1?[[x,y,z,w,d/2,h],[x,y+d/2,z,w,d/2,h]]:[[x,y,z,w,d,1],[x,y,z+1,w,d,1]];q.splice(k,1,...o)}
 q.sort((a,b)=>a[2]-b[2]);return q.map(([x,y,z,w,d,h],i)=>({id:'p'+(i+1),brick:`${h===2?'block':'plate'}-${Math.min(w,d)}x${Math.max(w,d)}`,pos:[x,y,z],...(w>d?{rot:1}:{}),color:TONE[(x+y+z)%3]}))}
const MA=add('Frame A',module(lo)),MB=add('Frame B',module(lo+1));
const out={};let used=0;
for(const[n,t]of parts){t.ps.sort((a,b)=>a.z-b.z||a.y-b.y||a.x-b.x);const root=[];const bricks=t.ps.filter(p=>!p.mod);
 const conv=(l,o)=>l.map((p,i)=>({id:'p'+(i+1),brick:p.b,pos:[p.x-o[0],p.y-o[1],p.z-o[2]],...(p.r?{rot:1}:{}),...pal[p.look]}));
 const k=Math.ceil(bricks.length/2000);if(k===1)root.push(...conv(bricks,[0,0,0]));else for(let i=0;i<k;i++){const l=bricks.slice(i*2000,i*2000+2000);const o=[0,1,2].map(a=>Math.min(...l.map(p=>p['xyz'[a]])));root.push({id:'t'+(i+1),build:add(`${n} ${i+1}`,conv(l,o)),pos:o})}
 let i=0;for(const p of t.ps)if(p.mod)root.push({id:'f'+(++i),build:used++<more?MB:MA,pos:[p.x,p.y,p.z]});
 root.sort((a,b)=>a.pos[2]-b.pos[2]);
 out[n]={id:add(n,root),lo:t.lo,size:t.size}}
const P=(brick,pos,color,x={})=>({brick,pos,color,...x});const idd=l=>l.map((p,i)=>({id:'p'+(i+1),...p}));
{const l=[];for(let x=0;x<64;x+=2)for(let y=0;y<64;y+=4)l.push(P('tile-2x4',[x,y,0],x<2||x>=62?'#e8edf5':(x*7+y*3)%5?'#22252e':'#272b35'));out.road={id:add('Road',idd(l))}}
{const l=[];for(const x of[0,96])for(let y=0;y<16;y+=4)l.push(P('tile-2x4',[x,y,0],'#ffffff',{glow:.5}));out.dash={id:add('Lane marks',idd(l))}}
for(const[k,c,c2]of[['A','#00d8ff','#ff2a5a'],['B','#ff2a5a','#00d8ff']]){const l=[];for(const x of[0,124])for(let z=0;z<80;z+=2)l.push(P('block-2x2',[x,0,z],z%16<2?c2:c,{glow:.8}));
 for(let q=0;q<2;q++){for(let x=q*2;x<126-q*2;x+=0){const n=Math.min(8,126-q*2-x);l.push(P('plate-2x'+(n===8?8:n),[x,0,80+q],q?c2:c,{glow:.8,...(n>2?{rot:1}:{})}));x+=n}}out['gate'+k]={id:add('Light gate '+k,idd(l))}}
{const l=[];for(let y=0;y<64;y+=8)l.push(P('plate-1x8',[0,y,0],'#ffffff',{glow:1}));for(let y=0;y<64;y+=4)l.push(P('tile-1x4',[0,y,1],'#8fe8ff',{glow:1}));out.streak={id:add('Light streak',idd(l))}}
const by=new Map(all.map(b=>[b.id,b]));if(by.size!==all.length)throw Error('ids');const lib={brick:i=>e.BUILTIN.brick(i),build:i=>by.get(i)};
let total=0;for(const[n]of parts){const c=e.checkBuild(by.get(out[n].id),lib);const s=c.analysis.size;total+=c.analysis.pieces.length*times(n);console.log(n,c.analysis.pieces.length,'problems',c.problems,'warnings',c.warnings.map(w=>w.slice(0,120)),'overlaps',c.analysis.overlaps.length,String(s)===String(out[n].size)?'':'SIZE')}
for(const k of['road','dash','gateA','gateB','streak']){const c=e.checkBuild(by.get(out[k].id),lib);console.log(k,c.analysis.pieces.length,c.analysis.size,c.problems,c.warnings)}
console.log('CAR',total,'builds',all.length,'MB',(JSON.stringify(all).length/1e6).toFixed(1));
rmSync('final',{recursive:true,force:true});mkdirSync('final');all.forEach((b,i)=>writeFileSync(`final/${String(i).padStart(4,'0')}.json`,JSON.stringify(b)));writeFileSync('out.json',JSON.stringify(out));
