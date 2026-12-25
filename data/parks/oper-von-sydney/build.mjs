// v.raw -> builds of at most 2000 bricks in blocks of at most 128x128x256; the hold is checked over the whole model
// node build.mjs: only counts; node build.mjs go: splits bricks up to TOTAL with the scenery, and writes final/ and out.json
import {readFileSync,writeFileSync,mkdirSync,rmSync} from 'fs';
const R=new URL('../../../',import.meta.url).href;const e=await import(R+'dist/engine/index.js');const {toId}=await import(R+'dist/server/store.js');
const X=await import('./extras.mjs');const TOTAL=1.25e6,TARGET=process.argv[2]==='go'?TOTAL-X.total:0;console.log('scenery',X.total,'house',TARGET);const {pal,dim:[NX,NY,NZ],o:[OX,OY]}=JSON.parse(readFileSync('meta.json'));const V=readFileSync('v.raw'),A=NX*NY,N=A*NZ;
let seed=11;const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/2**32};
const SZ={plate:[[2,8],[2,6],[2,4],[2,3],[2,2],[1,8],[1,6],[1,4],[1,3],[1,2],[1,1]],tile:[[2,4],[2,2],[1,4],[1,3],[1,2],[1,1]]};
const GX=[0,101,178,256,NX],GY=[0,121,242,363,484,NY],PZ=120,GZ=[0,256,512,NZ],LEVEL=['unten','oben','Spitzen'],cz=z=>z<GZ[1]?0:z<GZ[2]?1:2,cx=new Uint8Array(NX),cy=new Uint8Array(NY);for(let i=0;i<4;i++)cx.fill(i,GX[i],GX[i+1]);for(let i=0;i<5;i++)cy.fill(i,GY[i],GY[i+1]);
const no=new Uint8Array(N);let own,stud,P,F,up;
function lay(){own=new Int32Array(N);stud=new Uint8Array(N);P=[null];const f=new Int32Array(A);
 for(let z=0;z<NZ;z++){const odd=z&1,shift=(z>>1)&1;for(let k=0;k<A;k++){const c=V[k+A*z];f[k]=c?c*2+(no[k+A*z]||(z+1<NZ&&V[k+A*(z+1)])?1:0):0}
  for(let a=0;a<(odd?NX:NY);a++)for(let b=0;b<(odd?NY:NX);b++){const x=odd?a:b,y=odd?b:a,q=x+NX*y,c=f[q];if(!c)continue;const t=!(c&1),first=b===0||V[q+A*z-(odd?NX:1)]!==V[q+A*z];
   search:for(const[s,l]of SZ[t?'tile':'plate']){if(first&&(shift^((a>>1)&1))&&l>=6)continue;for(const r of odd?[0,1]:[1,0]){const w=r?l:s,d=r?s:l;if(x+w>NX||y+d>NY||cx[x+w-1]!==cx[x]&&cx[x]!==1||cy[y+d-1]!==cy[y]&&y+d>GY[cy[y]+1]+4)continue;let ok=true;for(let j=0;j<d&&ok;j++)for(let i=0;i<w;i++)if(f[q+i+NX*j]!==c){ok=false;break}if(!ok)continue;
     const n=P.push({x,y,z,w,d,t,c:c>>1})-1;for(let j=0;j<d;j++)for(let i=0;i<w;i++){const k=q+i+NX*j;f[k]=0;own[k+A*z]=n;stud[k+A*z]=t?0:1}break search}}}}}
function join(){up=Int32Array.from(P,(_,i)=>i);F=i=>{while(up[i]!==i)i=up[i]=up[up[i]];return i};for(let q=0;q<N;q++){const a=own[q];if(!a)continue;if(q<A)up[F(a)]=F(0);else if(own[q-A]&&stud[q-A]){const x=F(a),y=F(own[q-A]);if(x!==y)up[x]=y}}}
for(let it=0;it<3;it++){lay();join();let lost=0;const g=F(0),gr={};for(let i=1;i<P.length;i++)if(F(i)!==g){lost++;const p=P[i];(gr[F(i)]??=[]).push(p);for(let j=0;j<p.d;j++)for(let k=0;k<p.w;k++){const q=p.x+k+NX*(p.y+j+NY*p.z);for(const n of[0,1,-1,NX,-NX,A,-A])if(q+n>=0&&q+n<N)no[q+n]=1;if(it===2){own[q]=0;stud[q]=0}}if(it===2)P[i]=null}
 console.log('pass',it,'bricks',P.length-1,'loose',lost,'groups',Object.keys(gr).length,Object.values(gr).sort((a,b)=>b.length-a.length).slice(0,6).map(l=>`${l.length}@${l[0].x},${l[0].y},${l[0].z}${pal[l[0].c].color}`).join(' '));if(!lost)break}
// pieces that stand on others straight down to the ground can be split without anything coming loose
const dg=[0];const held=p=>{if(!p.z)return true;for(let j=0;j<p.d;j++)for(let i=0;i<p.w;i++){const q=p.x+i+NX*(p.y+j+NY*(p.z-1));if(stud[q]&&dg[own[q]])return true}return false};
let n=0;const cand=[];P.forEach((p,i)=>{if(!p)return;n++;dg[i]=held(p)?1:0;if(dg[i]&&p.w*p.d>1)cand.push(i)});console.log('natural',n);{const m={};for(const p of P)if(p){const k=(p.z<PZ?'podium':p.z<256?'mid':'top')+' '+pal[p.c].color;m[k]=(m[k]??0)+1}const l=Object.entries(m).sort((a,b)=>b[1]-a[1]);const z=k=>l.filter(q=>q[0].startsWith(k)).reduce((s,q)=>s+q[1],0);console.log(z('podium'),z('mid'),z('top'),l.slice(0,40).map(q=>q.join(' ')).join(' | '))}if(!TARGET)process.exit();if(n>TARGET)throw Error('too many');
while(n<TARGET&&cand.length){const k=(rnd()*cand.length)|0,i=cand[k];cand[k]=cand.at(-1);cand.pop();const p=P[i],W=p.w>=p.d,L=W?p.w:p.d,h=L===3?1:L>>1,a=W?{...p,w:h}:{...p,d:h},b=W?{...p,x:p.x+h,w:p.w-h}:{...p,y:p.y+h,d:p.d-h};if(!held(a)||!held(b))continue;
 P[i]=a;const m=P.push(b)-1;dg[m]=1;for(let j=0;j<b.d;j++)for(let q=0;q<b.w;q++)own[b.x+q+NX*(b.y+j+NY*b.z)]=m;n++;for(const[z,q]of[[a,i],[b,m]])if(z.w*z.d>1)cand.push(q)}
join();let loose=0;for(let i=1;i<P.length;i++)if(P[i]&&F(i)!==F(0))loose++;console.log('after splitting',n,'loose',loose);
const T='Oper von Sydney: ',all=[],add=(name,pieces)=>{const b={id:toId('build',T+name),name:T+name,pieces};if(pieces.length>2000||b.name.length>60)throw Error(name);all.push(b);return b.id};
const min3=l=>[Math.min(...l.map(p=>p.x)),Math.min(...l.map(p=>p.y)),Math.min(...l.map(p=>p.z))],sizes={},cell=new Map();
for(const p of P)if(p){const k=cx[p.x]+','+cy[p.y]+','+cz(p.z);if(!cell.has(k))cell.set(k,[]);cell.get(k).push(p)}
const out={};for(const[k,ps]of[...cell].sort()){const[a,b,c]=k.split(',').map(Number),name=`${'ABCD'[a]}${b+1} ${LEVEL[c]}`;ps.sort((p,q)=>p.z-q.z||p.y-q.y||p.x-q.x);let lo=[1e9,1e9,1e9],hi=[0,0,0];for(const p of ps){lo=[Math.min(lo[0],p.x),Math.min(lo[1],p.y),Math.min(lo[2],p.z)];hi=[Math.max(hi[0],p.x+p.w),Math.max(hi[1],p.y+p.d),Math.max(hi[2],p.z+1)]}
 const root=[];for(let i=0;i*2000<ps.length;i++){const l=ps.slice(i*2000,i*2000+2000),o=min3(l);root.push({id:'t'+(i+1),build:add(`${name} ${i+1}`,l.map((p,j)=>{const s=Math.min(p.w,p.d),L=Math.max(p.w,p.d);sizes[s+'x'+L]=(sizes[s+'x'+L]??0)+1;return{id:'p'+(j+1),brick:`${p.t?'tile':'plate'}-${s}x${L}`,pos:[p.x-o[0],p.y-o[1],p.z-o[2]],...(p.w>p.d?{rot:1}:{}),...pal[p.c]}})),pos:o.map((v,i)=>v-lo[i])})}
 out[name]={id:add(name,root),lo:[lo[0]+OX,lo[1]+OY,lo[2]],size:hi.map((h,i)=>h-lo[i]),n:ps.length}}
for(const[k,v]of Object.entries(X.list))out[k]={id:add(k,v.pieces),extra:true,n:v.pieces.length,size:'x'+v.use};
rmSync('final',{recursive:true,force:true});mkdirSync('final');for(const b of all)writeFileSync(`final/${b.id}.json`,JSON.stringify(b));writeFileSync('out.json',JSON.stringify(out));
if(new Set(all.map(b=>b.id)).size!==all.length)throw Error('ids');console.log('builds',all.length,'MB',(JSON.stringify(all).length/1e6).toFixed(1),'blocks',cell.size,JSON.stringify(sizes),Object.entries(out).filter(([,v])=>v.extra).map(([k,v])=>k+' '+v.n+' '+v.size).join('; '));
