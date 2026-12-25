// v.raw, meta.json -> final/, out.json: bricks, split into builds of at most 2000 bricks and blocks of at most 128x128x256. LOST=n lists the bricks left out in every block that loses more than n
import {readFileSync,writeFileSync,mkdirSync,rmSync} from 'fs';
const e=await import(new URL('../../../dist/engine/index.js',import.meta.url));const {toId}=await import(new URL('../../../dist/server/store.js',import.meta.url));
const {pal,dim:[NX,NY,NZ],o:[OX,OY]}=JSON.parse(readFileSync('meta.json'));const V=readFileSync('v.raw');
// colours that take turns by layer: pal[i].color may be a list; the same look always gets the same number, or the bricks do not merge
const looks=new Map(),canon=(i,z)=>{const p=pal[i],c=Array.isArray(p.color)?p.color[z%p.color.length]:p.color,k=JSON.stringify({...p,color:c});if(!looks.has(k)){looks.set(k,pal.length);pal.push({...p,color:c})}return looks.get(k)},TURN=pal.slice().map((p,i)=>p&&[0,1].map(z=>canon(i,z)));const TARGET=960000;
let seed=11;const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/2**32};
const SZ={plate:[[2,8],[2,6],[2,4],[2,3],[2,2],[1,8],[1,6],[1,4],[1,3],[1,2],[1,1]],tile:[[2,4],[2,2],[1,4],[1,3],[1,2],[1,1]]};
// where a finished block really has studs: the one on top of it may stand only there
const studs=new Uint8Array(NX*NY*NZ);
// lays a block in eight bonds and takes the one that leaves out the fewest bricks
function tileUp(b){let best;for(let opt=0;opt<8;opt++){const no=new Uint8Array((b[1]-b[0])*(b[3]-b[2])*(b[5]-b[4]));for(let i=0;i<4;i++){const r=tile1(b,no,opt);if(!best||r.lost<best.lost)best=r;if(!r.lost)break}if(!best.lost)break}
 const{own,stud,w,d,A}=best;own.forEach((o,q)=>{if(o&&stud[q])studs[q%w+b[0]+NX*(((q/w)|0)%d+b[2]+NY*(((q/A)|0)+b[4]))]=1});return best}
function tile1([x0,x1,y0,y1,z0,z1],no,opt){const w=x1-x0,d=y1-y0,H=z1-z0,A=w*d;const v=new Uint8Array(A*H),own=new Int32Array(A*H),stud=new Uint8Array(A*H);
 for(let z=0;z<H;z++)for(let y=0;y<d;y++)for(let x=0;x<w;x++){const c=V[x+x0+NX*(y+y0+NY*(z+z0))];if(c)v[x+w*(y+d*z)]=TURN[c][(z+z0)&1]}
 const above=(x,y,z)=>z+z0+1<NZ&&V[x+x0+NX*(y+y0+NY*(z+z0+1))];
 const P=[null];const paint=(n,p)=>{for(let j=0;j<p.d;j++)for(let i=0;i<p.w;i++){const q=p.x+i+w*(p.y+j+d*p.z);own[q]=n;stud[q]=p.t?0:1}};
 for(let z=0;z<H;z++){const odd=(z^opt)&1,f=new Int32Array(A);for(let k=0;k<A;k++){const c=v[k+A*z];if(c)f[k]=c*2+(no[k+A*z]||above(k%w,(k/w)|0,z)?1:0)}
  const shift=((z>>1)^(opt>>1))&1,long=opt&4?4:6;for(let a=0;a<(odd?w:d);a++)for(let b=0;b<(odd?d:w);b++){const x=odd?a:b,y=odd?b:a,c=f[x+w*y];if(!c)continue;const t=!(c&1),q0=x+w*(y+d*z),first=b===0||v[odd?q0-w:q0-1]!==v[q0];
   search:for(const[s,l]of SZ[t?'tile':'plate']){if(first&&(shift^((a>>1)&1))&&l>=long)continue;for(const r of odd?[0,1]:[1,0]){const ww=r?l:s,dd=r?s:l;if(x+ww>w||y+dd>d)continue;let ok=true;for(let j=0;j<dd&&ok;j++)for(let i=0;i<ww;i++)if(f[x+i+w*(y+j)]!==c){ok=false;break}if(!ok)continue;
     const p={x,y,z,w:ww,d:dd,t,c:c>>1};P.push(p);paint(P.length-1,p);for(let j=0;j<dd;j++)for(let i=0;i<ww;i++)f[x+i+w*(y+j)]=0;break search}}}}
 let gz=0;while(!own.subarray(gz*A,(gz+1)*A).some(Boolean))gz++;
 const up=Int32Array.from(P,(_,i)=>i),F=i=>{while(up[i]!==i)i=up[i]=up[up[i]];return i};
 for(let z=gz;z<H;z++)for(let k=0;k<A;k++){const q=k+A*z;if(!own[q])continue;if(z===gz){if(!z0||studs[k%w+x0+NX*(((k/w)|0)+y0+NY*(z+z0-1))])up[F(own[q])]=F(0)}else if(own[q-A]&&stud[q-A])up[F(own[q])]=F(own[q-A])}
 const g=F(0),groups={};let lost=0;for(let i=1;i<P.length;i++)if(F(i)!==g){const p=P[i];lost++;(groups[F(i)]??=[]).push(p);for(let j=0;j<p.d;j++)for(let k=0;k<p.w;k++){const q=p.x+k+w*(p.y+j+d*p.z);own[q]=0;stud[q]=0;for(const n of[0,1,-1,w,-w,A,-A])if(q+n>=0&&q+n<A*H)no[q+n]=1}P[i]=null}
 const big=Object.values(groups).sort((a,b)=>b.length-a.length).slice(0,12).map(l=>l.length+'@'+[l[0].x+x0+OX,l[0].y+y0+OY,((l[0].z+z0)/12.5).toFixed(1)]+':'+pal[l[0].c].color).join(' ');
 // held straight from below, all the way down
 const dg=new Uint8Array(P.length);for(let i=1;i<P.length;i++){const p=P[i];if(!p)continue;if(p.z===gz){if(!z0)dg[i]=1;else for(let j=0;j<p.d&&!dg[i];j++)for(let k=0;k<p.w;k++)if(studs[p.x+k+x0+NX*(p.y+j+y0+NY*(z0+gz-1))]){dg[i]=1;break}continue}for(let j=0;j<p.d&&!dg[i];j++)for(let k=0;k<p.w;k++){const q=p.x+k+w*(p.y+j+d*(p.z-1));if(own[q]&&stud[q]&&dg[own[q]]){dg[i]=1;break}}}
 return{P,dg,own,stud,w,d,A,gz,lost,big,at:[x0,y0,z0]}}
const parts=[];const has=b=>{for(let z=b[4];z<b[5];z++)for(let y=b[2];y<b[3];y++)for(let x=b[0];x<b[1];x++)if(V[x+NX*(y+NY*z)])return true;return false};const part=(n,b)=>{if(has(b))parts.push([n,tileUp(b)])};
// cuts between the blocks: under the lamps of the floors at 20 m and 40 m, then in the robe, at the shoulders and in the handle of the torch
const CUT=[248,498,640,850,1075];const G=[0,120,240,360,480];for(let a=0;a<4;a++)for(let c=0;c<4;c++)part(`Fort ${c<2?'front':'back'} ${'ABCD'[a]}${c%2+1}`,[G[a],G[a+1],G[c],G[c+1],0,CUT[0]]);
for(let k=0;k<4;k++)for(const[s,y0,y1]of[['front',176,240],['back',240,304]])part(`${['Pedestal','Gallery','Robe','Head and arm'][k]} ${s}`,[176,304,y0,y1,CUT[k],CUT[k+1]]);part('Torch',[176,304,176,304,CUT[4],NZ]);
console.log('left out',parts.reduce((s,[,t])=>s+t.lost,0));
const count=()=>parts.reduce((s,[,t])=>s+t.P.reduce((n,p)=>n+(p?1:0),0),0);let n=count();console.log('natural',n);if(n>TARGET)throw Error('too many');
// smaller bricks where both halves stand on something: nothing can come loose
const cand=[];parts.forEach(([,t],k)=>t.P.forEach((p,i)=>{if(p&&t.dg[i]&&p.w*p.d>1)cand.push([k,i])}));
const held=(t,p)=>{if(p.z===t.gz){const[x0,y0,z0]=t.at;if(!z0)return true;for(let j=0;j<p.d;j++)for(let k=0;k<p.w;k++)if(studs[p.x+k+x0+NX*(p.y+j+y0+NY*(z0+t.gz-1))])return true;return false}for(let j=0;j<p.d;j++)for(let i=0;i<p.w;i++){const q=p.x+i+t.w*(p.y+j+t.d*(p.z-1));if(t.own[q]&&t.stud[q]&&t.dg[t.own[q]])return true}return false};
while(n<TARGET&&cand.length){const k=(rnd()*cand.length)|0,[a,i]=cand[k];cand[k]=cand.at(-1);cand.pop();const t=parts[a][1],p=t.P[i];const wide=p.w>=p.d,L=wide?p.w:p.d,h=L===3?1:L>>1;const p1=wide?{...p,w:h}:{...p,d:h},p2=wide?{...p,x:p.x+h,w:p.w-h}:{...p,y:p.y+h,d:p.d-h};
 if(!held(t,p1)||!held(t,p2))continue;t.P[i]=p1;const m=t.P.push(p2)-1;if(m>=t.dg.length){const x=new Uint8Array(m*2);x.set(t.dg);t.dg=x}t.dg[m]=1;for(let j=0;j<p2.d;j++)for(let q=0;q<p2.w;q++)t.own[p2.x+q+t.w*(p2.y+j+t.d*p2.z)]=m;n++;for(const[z,q]of[[p1,i],[p2,m]])if(z.w*z.d>1)cand.push([a,q])}
console.log('after',n,'left to split',cand.length);
const all=[],T='Freiheitsstatue: ';const add=(name,pieces)=>{const b={id:toId('build',T+name),name:T+name,pieces};if(pieces.length>2000)throw Error(name+' '+pieces.length);all.push(b);return b.id};
const o1=(name,n,t)=>console.log(name,n,'left out',t.lost,t.lost>+(process.env.LOST??20)?t.big:'');const out={},sizes={};for(const[name,t]of parts){const ps=t.P.filter(Boolean).sort((a,b)=>a.z-b.z||a.y-b.y||a.x-b.x);let lo=[1e9,1e9,1e9],hi=[0,0,0];for(const p of ps){lo=[Math.min(lo[0],p.x),Math.min(lo[1],p.y),Math.min(lo[2],p.z)];hi=[Math.max(hi[0],p.x+p.w),Math.max(hi[1],p.y+p.d),Math.max(hi[2],p.z+1)]}
 const root=[];for(let i=0;i*2000<ps.length;i++){const l=ps.slice(i*2000,i*2000+2000);const o=[Math.min(...l.map(p=>p.x)),Math.min(...l.map(p=>p.y)),l[0].z];
  root.push({id:'t'+(i+1),build:add(`${name} ${i+1}`,l.map((p,j)=>{const s=Math.min(p.w,p.d),L=Math.max(p.w,p.d);sizes[s+'x'+L]=(sizes[s+'x'+L]??0)+1;return{id:'p'+(j+1),brick:`${p.t?'tile':'plate'}-${s}x${L}`,pos:[p.x-o[0],p.y-o[1],p.z-o[2]],...(p.w>p.d?{rot:1}:{}),...pal[p.c]}})),pos:[o[0]-lo[0],o[1]-lo[1],o[2]-lo[2]]})}
 out[name]={id:add(name,root),lo:[lo[0]+t.at[0]+OX,lo[1]+t.at[1]+OY,lo[2]+t.at[2]],size:hi.map((h,a)=>h-lo[a])};o1(name,ps.length,t)}
await (await import('./extras.mjs')).default({add,out,pal});
const by=new Map(all.map(b=>[b.id,b]));if(by.size!==all.length)throw Error('ids');const lib={brick:i=>e.BUILTIN.brick(i),build:i=>by.get(i)};let total=0;
for(const[k,o]of Object.entries(out)){const c=e.checkBuild(by.get(o.id),lib),a=c.analysis;if(o.lo)total+=a.pieces.length;o.n=a.pieces.length;if(c.problems.length||c.warnings.length||a.overlaps.length||a.loose.length||(o.size&&String(o.size)!==String(a.size)))console.log('CHECK',k,c.problems,c.warnings.map(w=>w.slice(0,200)));}
console.log('STATUE',total,'builds',all.length,'MB',(JSON.stringify(all).length/1e6).toFixed(1),sizes);
rmSync('final',{recursive:true,force:true});mkdirSync('final');all.forEach((b,i)=>writeFileSync(`final/${b.id}.json`,JSON.stringify(b)));writeFileSync('out.json',JSON.stringify(out));
