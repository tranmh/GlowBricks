// v.raw, meta.json of the current folder -> final/ and out.json: builds of at most 2000 bricks, 42 blocks of at most 126 x 57 x 218
import {readFileSync,writeFileSync,mkdirSync,rmSync} from 'fs';
const R=new URL('../../../',import.meta.url).href;const e=await import(R+'dist/engine/index.js');const {toId}=await import(R+'dist/server/store.js');
const {pal,dim:[NX,NY,NZ],o:[OX,OY]}=JSON.parse(readFileSync('meta.json'));const V=readFileSync('v.raw');const TARGET=1250000;
// studs of the finished sections: a section stands only where one below it really has some
const STUD=new Uint8Array(NX*NY*NZ);
let seed=11;const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/2**32};
const SZ={plate:[[8,8],[4,8],[4,4],[2,8],[2,6],[2,4],[2,3],[2,2],[1,8],[1,6],[1,4],[1,3],[1,2],[1,1]],tile:[[2,4],[2,2],[1,4],[1,3],[1,2],[1,1]]};
function tileUp(b){const n=(b[1]-b[0])*(b[3]-b[2])*(b[5]-b[4]),no=new Uint8Array(n),mess=new Uint8Array(n);let r;for(let i=1;i<=20;i++){const x=tile1(b,no,mess,i);if(!r||x.gone<=r.gone)r=x;if(!x.lost)break}
 for(let i=1;i<r.P.length;i++){const p=r.P[i];if(p&&!p.t)for(let j=0;j<p.d;j++)for(let k=0;k<p.w;k++)STUD[p.x+k+b[0]+NX*(r.yy(p.y+j)+NY*(p.z+b[4]))]=1}return r}
// mess: around loose bricks the sizes are mixed, another way in each round, so that the joints do not line up
const dice=(x,y,z,s,i)=>{let h=Math.imul(x+1,73856093)^Math.imul(y+1,19349663)^Math.imul(z+1,83492791)^Math.imul(s*16+i,40503);h=Math.imul(h^(h>>>15),0x5bd1e995);h^=h>>>13;return(h>>>0)%100}
function tile1([x0,x1,y0,y1,z0,z1],no,mess,round){// the port side is laid from the ship's side inwards, as a mirror image of starboard: y counts from there
 const w=x1-x0,d=y1-y0,H=z1-z0,A=w*d,port=y0>0,yy=y=>port?y1-1-y:y0+y;const v=new Uint8Array(A*H),own=new Int32Array(A*H),stud=new Uint8Array(A*H);
 for(let z=0;z<H;z++)for(let y=0;y<d;y++)for(let x=0;x<w;x++)v[x+w*(y+d*z)]=V[x+x0+NX*(yy(y)+NY*(z+z0))];
 const above=(x,y,z)=>z+z0+1<NZ&&V[x+x0+NX*(yy(y)+NY*(z+z0+1))];
 const P=[null];const paint=(n,p)=>{for(let j=0;j<p.d;j++)for(let i=0;i<p.w;i++){const q=p.x+i+w*(p.y+j+d*p.z);own[q]=n;stud[q]=p.t?0:1}};
 for(let z=0;z<H;z++){const odd=z&1,f=new Int32Array(A);for(let k=0;k<A;k++){const c=v[k+A*z];if(c)f[k]=c*2+(no[k+A*z]||above(k%w,(k/w)|0,z)?1:0)}
  const shift=(z>>1)&1;for(let a=0;a<(odd?w:d);a++)for(let b=0;b<(odd?d:w);b++){const x=odd?a:b,y=odd?b:a,c=f[x+w*y];if(!c)continue;const t=!(c&1),q0=x+w*(y+d*z),first=b===0||v[odd?q0-w:q0-1]!==v[q0];
   search:for(const[s,l]of SZ[t?'tile':'plate']){if(mess[q0]&&s*l>1&&dice(x,y,z,s*10+l,mess[q0])<55)continue;if(first&&(shift^((a>>1)&1))&&l>=6)continue;for(const r of odd?[0,1]:[1,0]){const ww=r?l:s,dd=r?s:l;if(x+ww>w||y+dd>d)continue;let ok=true;for(let j=0;j<dd&&ok;j++)for(let i=0;i<ww;i++)if(f[x+i+w*(y+j)]!==c){ok=false;break}if(!ok)continue;
     const p={x,y,z,w:ww,d:dd,t,c:c>>1};P.push(p);paint(P.length-1,p);for(let j=0;j<dd;j++)for(let i=0;i<ww;i++)f[x+i+w*(y+j)]=0;break search}}}}
 let gz=0;while(!own.subarray(gz*A,(gz+1)*A).some(Boolean))gz++;
 const up=Int32Array.from(P,(_,i)=>i),F=i=>{while(up[i]!==i)i=up[i]=up[up[i]];return i};
 for(let z=gz;z<H;z++)for(let k=0;k<A;k++){const q=k+A*z;if(!own[q])continue;if(z===gz){if(!z0||STUD[k%w+x0+NX*(yy((k/w)|0)+NY*(z0+gz-1))])up[F(own[q])]=F(0)}else if(own[q-A]&&stud[q-A])up[F(own[q])]=F(own[q-A])}
 const g=F(0),groups={};let lost=0,gone=0;for(let i=1;i<P.length;i++)if(F(i)!==g){const p=P[i];lost++;gone+=p.w*p.d;for(let j=-4;j<p.d+4;j++)for(let k=-4;k<p.w+4;k++)for(let l=-2;l<3;l++){const X=p.x+k,Y=p.y+j,Z=p.z+l;if(X>=0&&X<w&&Y>=0&&Y<d&&Z>=0&&Z<H)mess[X+w*(Y+d*Z)]=round}(groups[F(i)]??=[]).push(p);for(let j=0;j<p.d;j++)for(let k=0;k<p.w;k++){const q=p.x+k+w*(p.y+j+d*p.z);own[q]=0;stud[q]=0;for(const n of[0,1,-1,w,-w,A,-A])if(q+n>=0&&q+n<A*H)no[q+n]=1}P[i]=null}
 const big=Object.values(groups).sort((a,b)=>b.length-a.length).slice(0,5).map(l=>l.length+'@'+[l[0].x+x0+OX,yy(l[0].y)+OY,l[0].z+z0]+' colour '+pal[l[0].c].color).join(' ');
 // held straight from below, all the way down
 const on=(x,y)=>!z0||STUD[x+x0+NX*(yy(y)+NY*(z0+gz-1))]===1;const dg=new Uint8Array(P.length);for(let i=1;i<P.length;i++){const p=P[i];if(!p)continue;if(p.z===gz){dg[i]=z0?0:1;for(let j=0;j<p.d&&!dg[i];j++)for(let k=0;k<p.w;k++)if(on(p.x+k,p.y+j)){dg[i]=1;break}continue}for(let j=0;j<p.d&&!dg[i];j++)for(let k=0;k<p.w;k++){const q=p.x+k+w*(p.y+j+d*(p.z-1));if(own[q]&&stud[q]&&dg[own[q]]){dg[i]=1;break}}}
 return{P,dg,on,yy,port,own,stud,w,d,A,gz,lost,gone,big,at:[x0,y0,z0]}}
const parts=[];const has=b=>{for(let z=b[4];z<b[5];z++)for(let y=b[2];y<b[3];y++)for(let x=b[0];x<b[1];x++)if(V[x+NX*(y+NY*z)])return true;return false};const part=(n,b)=>{if(has(b))parts.push([n,tileUp(b)])};
// on top the cuts lie 6 cells further aft, at the wall of the slide house: no slide crosses them
const cut=(k,a)=>XS[a]-(k==='Top'&&a>2&&a<7?6:0),XS=[0,126,252,378,504,630,756,NX],zs=[['Keel',0,55],['Decks',55,273],['Top',273,NZ]];for(const[k,z0,z1]of zs)for(let a=0;a<7;a++)for(const[s,y0,y1]of[['starboard',0,NY/2],['port',NY/2,NY]])part(`${k} ${a+1} ${s}`,[cut(k,a),cut(k,a+1),y0,y1,z0,z1]);
const count=()=>parts.reduce((s,[,t])=>s+t.P.reduce((n,p)=>n+(p?1:0),0),0);let n=count();console.log('natural',n);if(process.argv[2])for(const k of['Keel','Decks','Top']){const z={};for(const[a,t]of parts)if(a.startsWith(k))for(const p of t.P)if(p){const q=p.z+t.at[2];z[q]=(z[q]??0)+1}console.log(k,Object.values(z).reduce((a,b)=>a+b,0),JSON.stringify(z))}if(n>TARGET)throw Error('too many');
// smaller bricks where both halves stand on something: nothing can come loose
const cand=[];parts.forEach(([,t],k)=>t.P.forEach((p,i)=>{if(p&&t.dg[i]&&p.w*p.d>1)cand.push([k,i])}));
const held=(t,p)=>{if(p.z===t.gz){for(let j=0;j<p.d;j++)for(let i=0;i<p.w;i++)if(t.on(p.x+i,p.y+j))return true;return false}for(let j=0;j<p.d;j++)for(let i=0;i<p.w;i++){const q=p.x+i+t.w*(p.y+j+t.d*(p.z-1));if(t.own[q]&&t.stud[q]&&t.dg[t.own[q]])return true}return false};
while(n<TARGET&&cand.length){const k=(rnd()*cand.length)|0,[a,i]=cand[k];cand[k]=cand.at(-1);cand.pop();const t=parts[a][1],p=t.P[i];const wide=p.w>=p.d,L=wide?p.w:p.d,h=L===3?1:L>>1;const p1=wide?{...p,w:h}:{...p,d:h},p2=wide?{...p,x:p.x+h,w:p.w-h}:{...p,y:p.y+h,d:p.d-h};
 if(!held(t,p1)||!held(t,p2))continue;t.P[i]=p1;const m=t.P.push(p2)-1;if(m>=t.dg.length){const x=new Uint8Array(m*2);x.set(t.dg);t.dg=x}t.dg[m]=1;for(let j=0;j<p2.d;j++)for(let q=0;q<p2.w;q++)t.own[p2.x+q+t.w*(p2.y+j+t.d*p2.z)]=m;n++;for(const[z,q]of[[p1,i],[p2,m]])if(z.w*z.d>1)cand.push([a,q])}
console.log('after',n,'left to split',cand.length);
const all=[],T='AIDA: ';const add=(name,pieces)=>{const b={id:toId('build',T+name),name:T+name,pieces};if(pieces.length>2000)throw Error(name+' '+pieces.length);all.push(b);return b.id};
const out={},sizes={};for(const[name,t]of parts){const ps=t.P.filter(Boolean).map(p=>t.port?{...p,y:t.d-p.y-p.d}:p).sort((a,b)=>a.z-b.z||a.y-b.y||a.x-b.x);let lo=[1e9,1e9,1e9],hi=[0,0,0];for(const p of ps){lo=[Math.min(lo[0],p.x),Math.min(lo[1],p.y),Math.min(lo[2],p.z)];hi=[Math.max(hi[0],p.x+p.w),Math.max(hi[1],p.y+p.d),Math.max(hi[2],p.z+1)]}
 const root=[];for(let i=0;i*2000<ps.length;i++){const l=ps.slice(i*2000,i*2000+2000);const o=[Math.min(...l.map(p=>p.x)),Math.min(...l.map(p=>p.y)),l[0].z];
  root.push({id:'t'+(i+1),build:add(`${name} ${i+1}`,l.map((p,j)=>{const s=Math.min(p.w,p.d),L=Math.max(p.w,p.d);sizes[s+'x'+L]=(sizes[s+'x'+L]??0)+1;return{id:'p'+(j+1),brick:`${p.t?'tile':'plate'}-${s}x${L}`,pos:[p.x-o[0],p.y-o[1],p.z-o[2]],...(p.w>p.d?{rot:1}:{}),...pal[p.c]}})),pos:[o[0]-lo[0],o[1]-lo[1],o[2]-lo[2]]})}
 out[name]={id:add(name,root),lo:[lo[0]+t.at[0]+OX,lo[1]+t.at[1]+OY,lo[2]+t.at[2]],size:hi.map((h,a)=>h-lo[a])};console.log(name,ps.length,'removed as loose',t.lost,t.big)}

await (await import('./extras.mjs')).default({add,out});
const by=new Map(all.map(b=>[b.id,b]));if(by.size!==all.length)throw Error('ids');const lib={brick:i=>e.BUILTIN.brick(i),build:i=>by.get(i)};let total=0;
for(const[k,o]of Object.entries(out)){const c=e.checkBuild(by.get(o.id),lib),a=c.analysis;if(o.lo)total+=a.pieces.length;o.n=a.pieces.length;if(c.problems.length||c.warnings.length||a.overlaps.length||a.loose.length||(o.size&&String(o.size)!==String(a.size)))console.log('CHECK',k,c.problems,c.warnings.map(w=>w.slice(0,200)));}
console.log('SHIP',total,'builds',all.length,'MB',(JSON.stringify(all).length/1e6).toFixed(1),sizes);
rmSync('final',{recursive:true,force:true});mkdirSync('final');all.forEach((b,i)=>writeFileSync(`final/${b.id}.json`,JSON.stringify(b)));writeFileSync('out.json',JSON.stringify(out));
