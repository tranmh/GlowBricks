import {readFileSync,writeFileSync,mkdirSync,rmSync} from 'fs';import {Worker,isMainThread,parentPort,workerData} from 'worker_threads';
const {pal,bone,dim:[NX,NY,NZ],o:[OX,OY]}=JSON.parse(readFileSync('meta.json'));const V=readFileSync('v.raw'),BONE=pal.map((_,i)=>bone.includes(i)),TARGET=1000000,BIG=40;
let seed=11;const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/2**32};
const SZ={plate:[[2,8],[2,6],[2,4],[2,3],[2,2],[1,8],[1,6],[1,4],[1,3],[1,2],[1,1]],tile:[[2,4],[2,2],[1,4],[1,3],[1,2],[1,1]]};
function tileUp(b,side){const n=(b[1]-b[0])*(b[3]-b[2])*(b[5]-b[4]),no=new Uint8Array(n),mess=new Uint8Array(n);let r;for(let i=1;i<=9;i++){const x=tile1(b,no,mess,i,side);if(!r||x.gone<=r.gone)r=x;if(!x.lost)break}return r}
// mess: around loose bricks the sizes are mixed, another way in each round, so that the joints do not line up
const dice=(x,y,z,s,i)=>{let h=Math.imul(x+1,73856093)^Math.imul(y+1,19349663)^Math.imul(z+1,83492791)^Math.imul(s*16+i,40503);h=Math.imul(h^(h>>>15),0x5bd1e995);h^=h>>>13;return(h>>>0)%100}
function tile1([x0,x1,y0,y1,z0,z1],no,mess,round,bony){const w=x1-x0,d=y1-y0,H=z1-z0,A=w*d;const v=new Uint8Array(A*H),own=new Int32Array(A*H),stud=new Uint8Array(A*H);
 for(let z=0;z<H;z++)for(let y=0;y<d;y++)for(let x=0;x<w;x++){const c=V[x+x0+NX*(y+y0+NY*(z+z0))];if(c&&BONE[c]===bony)v[x+w*(y+d*z)]=c}
 const above=(x,y,z)=>z+z0+1<NZ&&V[x+x0+NX*(y+y0+NY*(z+z0+1))];
 const P=[null];const paint=(n,p)=>{for(let j=0;j<p.d;j++)for(let i=0;i<p.w;i++){const q=p.x+i+w*(p.y+j+d*p.z);own[q]=n;stud[q]=p.t?0:1}};
 for(let z=0;z<H;z++){const odd=z&1,f=new Int32Array(A);for(let k=0;k<A;k++){const c=v[k+A*z];if(c)f[k]=c*2+(no[k+A*z]||above(k%w,(k/w)|0,z)?1:0)}
  const shift=(z>>1)&1;for(let a=0;a<(odd?w:d);a++)for(let b=0;b<(odd?d:w);b++){const x=odd?a:b,y=odd?b:a,c=f[x+w*y];if(!c)continue;const t=!(c&1),q0=x+w*(y+d*z),first=b===0||v[odd?q0-w:q0-1]!==v[q0];
   search:for(const[s,l]of SZ[t?'tile':'plate']){if(mess[q0]&&s*l>1&&dice(x,y,z,s*10+l,mess[q0])<55)continue;if(first&&(shift^((a>>1)&1))&&l>=6)continue;for(const r of odd?[0,1]:[1,0]){const ww=r?l:s,dd=r?s:l;if(x+ww>w||y+dd>d)continue;let ok=true;for(let j=0;j<dd&&ok;j++)for(let i=0;i<ww;i++)if(f[x+i+w*(y+j)]!==c){ok=false;break}if(!ok)continue;
     const p={x,y,z,w:ww,d:dd,t,c:c>>1};P.push(p);paint(P.length-1,p);for(let j=0;j<dd;j++)for(let i=0;i<ww;i++)f[x+i+w*(y+j)]=0;break search}}}}
 let gz=0;while(!own.subarray(gz*A,(gz+1)*A).some(Boolean))gz++;
 const up=Int32Array.from(P,(_,i)=>i),F=i=>{while(up[i]!==i)i=up[i]=up[up[i]];return i};
 for(let z=gz;z<H;z++)for(let k=0;k<A;k++){const q=k+A*z;if(!own[q])continue;if(z===gz)up[F(own[q])]=F(0);else if(own[q-A]&&stud[q-A])up[F(own[q])]=F(own[q-A])}
 const g=F(0),groups={},big_={};for(let i=1;i<P.length;i++)if(F(i)!==g)(big_[F(i)]??=[]).push(i);const own_=Object.values(big_).filter(l=>l.length>=BIG),keep=new Set(own_.flat());let lost=0,gone=0;for(let i=1;i<P.length;i++)if(F(i)!==g&&!keep.has(i)){const p=P[i];lost++;gone+=p.w*p.d;for(let j=-4;j<p.d+4;j++)for(let k=-4;k<p.w+4;k++)for(let l=-2;l<3;l++){const X=p.x+k,Y=p.y+j,Z=p.z+l;if(X>=0&&X<w&&Y>=0&&Y<d&&Z>=0&&Z<H)mess[X+w*(Y+d*Z)]=round}(groups[F(i)]??=[]).push(p);for(let j=0;j<p.d;j++)for(let k=0;k<p.w;k++){const q=p.x+k+w*(p.y+j+d*p.z);own[q]=0;stud[q]=0;for(const n of[0,1,-1,w,-w,A,-A])if(q+n>=0&&q+n<A*H)no[q+n]=1}P[i]=null}
 const big=Object.values(groups).sort((a,b)=>b.length-a.length).slice(0,5).map(l=>l.length+'@'+[l[0].x+x0+OX,l[0].y+y0+OY,(l[0].z+z0)/2]+pal[l[0].c].color).join(' ');
 const mk=ids=>{const Q=[null],o=new Int32Array(A*H);let z0_=1e9;for(const i of ids){const p=P[i],n=Q.push(p)-1;z0_=Math.min(z0_,p.z);for(let j=0;j<p.d;j++)for(let k=0;k<p.w;k++)o[p.x+k+w*(p.y+j+d*p.z)]=n}return hold(Q,o,z0_)};
 const hold=(P,own,gz)=>{const dg=new Uint8Array(P.length);for(let i=1;i<P.length;i++){const p=P[i];if(!p)continue;if(p.z===gz){dg[i]=1;continue}for(let j=0;j<p.d&&!dg[i];j++)for(let k=0;k<p.w;k++){const q=p.x+k+w*(p.y+j+d*(p.z-1));if(own[q]&&stud[q]&&dg[own[q]]){dg[i]=1;break}}}
 return{P,dg,own,stud,w,d,A,gz,lost,gone,big,at:[x0,y0,z0]}};
 const main=[];for(let i=1;i<P.length;i++)if(P[i]&&!keep.has(i))main.push(i);const r=mk(main);r.more=own_.map(mk);return r}
if(!isMainThread){parentPort.on('message',([k,name,b,bony])=>{const t=tileUp(b,bony);parentPort.postMessage([k,name,t])})}else{
const e=await import('/home/tranmh/work/GlowBricks/dist/engine/index.js');const {toId}=await import('/home/tranmh/work/GlowBricks/dist/server/store.js');
// front: the half with y < 0. The leg of the front half stands further back
const jobs=[],M=NY/2,has=(b,s)=>{for(let z=b[4];z<b[5];z++)for(let y=b[2];y<b[3];y++)for(let x=b[0];x<b[1];x++){const c=V[x+NX*(y+NY*z)];if(c&&BONE[c]===s)return true}return false};
for(const bony of[false,true])for(const[s,y0,y1,l0,l1]of[['vorn',0,M,312,440],['hinten',M,NY,276,404]]){const add=(n,b)=>{const q=[b[0],b[1],y0,y1,b[2],b[3]];if(has(q,bony))jobs.push([`${bony?'Knochen':'Koerper'} ${s} ${n}`,q,bony])};
 add('Kopf',[0,112,404,NZ]);add('Hals',[112,224,430,NZ]);add('Brust',[112,224,250,430]);[224,330,440,552,664,NX].forEach((x,i,a)=>i&&add(['','Bauch','Huefte','Schwanz 1','Schwanz 2','Schwanz 3'][i],[a[i-1],x,250,506]));add('Bein',[l0,l1,0,250])}
const res=[];await new Promise((ok,no)=>{let next=0,left=jobs.length;for(let i=0;i<5;i++){const w=new Worker(new URL(import.meta.url));const go=()=>next<jobs.length?w.postMessage([next,...jobs[next++]]):w.terminate();w.on('error',no);w.on('message',([k,n,t])=>{res[k]=[n,t];left--;go();if(!left)ok()});go()}});
const parts=res.flatMap(([n,t])=>[[n,t],...t.more.map((m,i)=>[`${n} Teil ${i+2}`,m])]);for(const[n,t]of res)console.log(n,t.P.length,'lost',t.lost,'more',t.more.map(m=>{const p=m.P[1];return m.P.length+'@'+[p.x+t.at[0],p.y+t.at[1],p.z+t.at[2]]}).join(' '));console.log('parts',parts.length,'secs',performance.now()/1e3|0);
const count=()=>parts.reduce((s,[,t])=>s+t.P.reduce((n,p)=>n+(p?1:0),0),0);let n=count();console.log('natural',n);if(n>TARGET)throw Error('too many');
// smaller bricks where both halves stand on something: nothing can come loose
const cand=[];parts.forEach(([,t],k)=>t.P.forEach((p,i)=>{if(p&&t.dg[i]&&p.w*p.d>1)cand.push([k,i])}));
const held=(t,p)=>{if(p.z===t.gz)return true;for(let j=0;j<p.d;j++)for(let i=0;i<p.w;i++){const q=p.x+i+t.w*(p.y+j+t.d*(p.z-1));if(t.own[q]&&t.stud[q]&&t.dg[t.own[q]])return true}return false};
while(n<TARGET&&cand.length){const k=(rnd()*cand.length)|0,[a,i]=cand[k];cand[k]=cand.at(-1);cand.pop();const t=parts[a][1],p=t.P[i];const wide=p.w>=p.d,L=wide?p.w:p.d,h=L===3?1:L>>1;const p1=wide?{...p,w:h}:{...p,d:h},p2=wide?{...p,x:p.x+h,w:p.w-h}:{...p,y:p.y+h,d:p.d-h};
 if(!held(t,p1)||!held(t,p2))continue;t.P[i]=p1;const m=t.P.push(p2)-1;if(m>=t.dg.length){const x=new Uint8Array(m*2);x.set(t.dg);t.dg=x}t.dg[m]=1;for(let j=0;j<p2.d;j++)for(let q=0;q<p2.w;q++)t.own[p2.x+q+t.w*(p2.y+j+t.d*p2.z)]=m;n++;for(const[z,q]of[[p1,i],[p2,m]])if(z.w*z.d>1)cand.push([a,q])}
console.log('after',n,'left to split',cand.length);
const all=[],T='T-Rex: ';const add=(name,pieces)=>{const b={id:toId('build',T+name),name:T+name,pieces};if(pieces.length>2000)throw Error(name+' '+pieces.length);all.push(b);return b.id};
const out={},sizes={};for(const[name,t]of parts){const ps=t.P.filter(Boolean).sort((a,b)=>a.z-b.z||a.y-b.y||a.x-b.x);let lo=[1e9,1e9,1e9],hi=[0,0,0];for(const p of ps){lo=[Math.min(lo[0],p.x),Math.min(lo[1],p.y),Math.min(lo[2],p.z)];hi=[Math.max(hi[0],p.x+p.w),Math.max(hi[1],p.y+p.d),Math.max(hi[2],p.z+1)]}
 const root=[];for(let i=0;i*2000<ps.length;i++){const l=ps.slice(i*2000,i*2000+2000);const o=[Math.min(...l.map(p=>p.x)),Math.min(...l.map(p=>p.y)),l[0].z];
  root.push({id:'t'+(i+1),build:add(`${name} ${i+1}`,l.map((p,j)=>{const s=Math.min(p.w,p.d),L=Math.max(p.w,p.d);sizes[s+'x'+L]=(sizes[s+'x'+L]??0)+1;return{id:'p'+(j+1),brick:`${p.t?'tile':'plate'}-${s}x${L}`,pos:[p.x-o[0],p.y-o[1],p.z-o[2]],...(p.w>p.d?{rot:1}:{}),...pal[p.c]}})),pos:[o[0]-lo[0],o[1]-lo[1],o[2]-lo[2]]})}
 out[name]={id:add(name,root),lo:[lo[0]+t.at[0]+OX,lo[1]+t.at[1]+OY,lo[2]+t.at[2]],size:hi.map((h,a)=>h-lo[a])};}

const by=new Map(all.map(b=>[b.id,b]));if(by.size!==all.length)throw Error('ids');const lib={brick:i=>e.BUILTIN.brick(i),build:i=>by.get(i)};let total=0;
for(const[k,o]of Object.entries(out)){const c=e.checkBuild(by.get(o.id),lib),a=c.analysis;if(o.lo)total+=a.pieces.length;o.n=a.pieces.length;if(c.problems.length||c.warnings.length||a.overlaps.length||a.loose.length||(o.size&&String(o.size)!==String(a.size)))console.log('CHECK',k,c.problems,c.warnings.map(w=>w.slice(0,200)));}
console.log('T-REX',total,'builds',all.length,'MB',(JSON.stringify(all).length/1e6).toFixed(1),sizes);
rmSync('final',{recursive:true,force:true});mkdirSync('final');all.forEach((b,i)=>writeFileSync(`final/${b.id}.json`,JSON.stringify(b)));writeFileSync('out.json',JSON.stringify(out));

console.log('secs',performance.now()/1e3|0)}
