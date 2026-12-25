import {readFileSync,writeFileSync,mkdirSync,rmSync} from 'fs';
const e=await import('/home/tranmh/work/GlowBricks/dist/engine/index.js');const {toId}=await import('/home/tranmh/work/GlowBricks/dist/server/store.js');
const {pal,dim:[NX,NY,NZ],o:[OX,OY]}=JSON.parse(readFileSync('meta.json'));const V=readFileSync('v.raw');const TARGET=980000;
let seed=11;const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/2**32};
const SZ={plate:[[2,8],[2,6],[2,4],[2,3],[2,2],[1,8],[1,6],[1,4],[1,3],[1,2],[1,1]],tile:[[2,4],[2,2],[1,4],[1,3],[1,2],[1,1]]};
function tileUp([x0,x1,y0,y1,z0,z1]){const w=x1-x0,d=y1-y0,H=z1-z0,A=w*d;const v=new Uint8Array(A*H),own=new Int32Array(A*H),stud=new Uint8Array(A*H);
 for(let z=0;z<H;z++)for(let y=0;y<d;y++)for(let x=0;x<w;x++)v[x+w*(y+d*z)]=V[x+x0+NX*(y+y0+NY*(z+z0))];
 const above=(x,y,z)=>z+z0+1<NZ&&V[x+x0+NX*(y+y0+NY*(z+z0+1))];
 const P=[null];const paint=(n,p)=>{for(let j=0;j<p.d;j++)for(let i=0;i<p.w;i++){const q=p.x+i+w*(p.y+j+d*p.z);own[q]=n;stud[q]=p.t?0:1}};
 for(let z=0;z<H;z++){const odd=z&1,f=new Int32Array(A);for(let k=0;k<A;k++){const c=v[k+A*z];if(c)f[k]=c*2+(above(k%w,(k/w)|0,z)?1:0)}
  const shift=(z>>1)&1;for(let a=0;a<(odd?w:d);a++)for(let b=0;b<(odd?d:w);b++){const x=odd?a:b,y=odd?b:a,c=f[x+w*y];if(!c)continue;const t=!(c&1),q0=x+w*(y+d*z),first=b===0||v[odd?q0-w:q0-1]!==v[q0];
   search:for(const[s,l]of SZ[t?'tile':'plate']){if(first&&shift&&l>=6)continue;for(const r of odd?[0,1]:[1,0]){const ww=r?l:s,dd=r?s:l;if(x+ww>w||y+dd>d)continue;let ok=true;for(let j=0;j<dd&&ok;j++)for(let i=0;i<ww;i++)if(f[x+i+w*(y+j)]!==c){ok=false;break}if(!ok)continue;
     const p={x,y,z,w:ww,d:dd,t,c:c>>1};P.push(p);paint(P.length-1,p);for(let j=0;j<dd;j++)for(let i=0;i<ww;i++)f[x+i+w*(y+j)]=0;break search}}}}
 let gz=0;while(!own.subarray(gz*A,(gz+1)*A).some(Boolean))gz++;
 const up=Int32Array.from(P,(_,i)=>i),F=i=>{while(up[i]!==i)i=up[i]=up[up[i]];return i};
 for(let z=gz;z<H;z++)for(let k=0;k<A;k++){const q=k+A*z;if(!own[q])continue;if(z===gz)up[F(own[q])]=F(0);else if(own[q-A]&&stud[q-A])up[F(own[q])]=F(own[q-A])}
 const g=F(0),groups={};let lost=0;for(let i=1;i<P.length;i++)if(F(i)!==g){const p=P[i];lost++;(groups[F(i)]??=[]).push(p);for(let j=0;j<p.d;j++)for(let k=0;k<p.w;k++){const q=p.x+k+w*(p.y+j+d*p.z);own[q]=0;stud[q]=0}P[i]=null}
 const big=Object.values(groups).sort((a,b)=>b.length-a.length).slice(0,5).map(l=>l.length+'@'+[l[0].x+x0+OX,l[0].y+y0+OY,(l[0].z+z0)/2]+pal[l[0].c].color).join(' ');
 // held straight from below, all the way down
 const dg=new Uint8Array(P.length);for(let i=1;i<P.length;i++){const p=P[i];if(!p)continue;if(p.z===gz){dg[i]=1;continue}for(let j=0;j<p.d&&!dg[i];j++)for(let k=0;k<p.w;k++){const q=p.x+k+w*(p.y+j+d*(p.z-1));if(own[q]&&stud[q]&&dg[own[q]]){dg[i]=1;break}}}
 return{P,dg,own,stud,w,d,A,gz,lost,big,at:[x0,y0,z0]}}
const zs=[0,256,512,NZ],parts=[];for(let k=0;k<3;k++)for(const[jn,y0,y1]of[['nave',0,104],['choir',104,NY]])for(const[s,x0,x1]of[['west',0,96],['east',96,NX]]){const b=[x0,x1,y0,y1,zs[k],zs[k+1]];let any=false;for(let z=b[4];z<b[5]&&!any;z++)for(let y=y0;y<y1&&!any;y++)for(let x=x0;x<x1;x++)if(V[x+NX*(y+NY*z)]){any=true;break}if(any)parts.push([`${['Base','Towers','Tops'][k]} ${jn} ${s}`,tileUp(b)])}
const count=()=>parts.reduce((s,[,t])=>s+t.P.reduce((n,p)=>n+(p?1:0),0),0);let n=count();console.log('natural',n);if(n>TARGET)throw Error('too many');
// smaller bricks where both halves stand on something: nothing can come loose
const cand=[];parts.forEach(([,t],k)=>t.P.forEach((p,i)=>{if(p&&t.dg[i]&&p.w*p.d>1)cand.push([k,i])}));
const held=(t,p)=>{if(p.z===t.gz)return true;for(let j=0;j<p.d;j++)for(let i=0;i<p.w;i++){const q=p.x+i+t.w*(p.y+j+t.d*(p.z-1));if(t.own[q]&&t.stud[q]&&t.dg[t.own[q]])return true}return false};
while(n<TARGET&&cand.length){const k=(rnd()*cand.length)|0,[a,i]=cand[k];cand[k]=cand.at(-1);cand.pop();const t=parts[a][1],p=t.P[i];const wide=p.w>=p.d,L=wide?p.w:p.d,h=L===3?1:L>>1;const p1=wide?{...p,w:h}:{...p,d:h},p2=wide?{...p,x:p.x+h,w:p.w-h}:{...p,y:p.y+h,d:p.d-h};
 if(!held(t,p1)||!held(t,p2))continue;t.P[i]=p1;const m=t.P.push(p2)-1;if(m>=t.dg.length){const x=new Uint8Array(m*2);x.set(t.dg);t.dg=x}t.dg[m]=1;for(let j=0;j<p2.d;j++)for(let q=0;q<p2.w;q++)t.own[p2.x+q+t.w*(p2.y+j+t.d*p2.z)]=m;n++;for(const[z,q]of[[p1,i],[p2,m]])if(z.w*z.d>1)cand.push([a,q])}
console.log('after',n,'left to split',cand.length);
const all=[],T='Sagrada Família: ';const add=(name,pieces)=>{const b={id:toId('build',T+name),name:T+name,pieces};if(pieces.length>2000)throw Error(name+' '+pieces.length);all.push(b);return b.id};
const out={},sizes={};for(const[name,t]of parts){const ps=t.P.filter(Boolean).sort((a,b)=>a.z-b.z||a.y-b.y||a.x-b.x);let lo=[1e9,1e9,1e9],hi=[0,0,0];for(const p of ps){lo=[Math.min(lo[0],p.x),Math.min(lo[1],p.y),Math.min(lo[2],p.z)];hi=[Math.max(hi[0],p.x+p.w),Math.max(hi[1],p.y+p.d),Math.max(hi[2],p.z+1)]}
 const root=[];for(let i=0;i*2000<ps.length;i++){const l=ps.slice(i*2000,i*2000+2000);const o=[Math.min(...l.map(p=>p.x)),Math.min(...l.map(p=>p.y)),l[0].z];
  root.push({id:'t'+(i+1),build:add(`${name} ${i+1}`,l.map((p,j)=>{const s=Math.min(p.w,p.d),L=Math.max(p.w,p.d);sizes[s+'x'+L]=(sizes[s+'x'+L]??0)+1;return{id:'p'+(j+1),brick:`${p.t?'tile':'plate'}-${s}x${L}`,pos:[p.x-o[0],p.y-o[1],p.z-o[2]],...(p.w>p.d?{rot:1}:{}),...pal[p.c]}})),pos:[o[0]-lo[0],o[1]-lo[1],o[2]-lo[2]]})}
 out[name]={id:add(name,root),lo:[lo[0]+t.at[0]+OX,lo[1]+t.at[1]+OY,lo[2]+t.at[2]],size:hi.map((h,a)=>h-lo[a])};console.log(name,ps.length,'removed as loose',t.lost,t.big)}
// the square: 8 x 8 cells of the city are one tile, drawn four times as large
{const l=[];const hs=(a,b)=>((Math.imul(a*73+b*179+7,2654435761)>>>0)/2**32);for(let i=0;i<40;i++)for(let j=0;j<44;j++){const x=i*8-160+4,y=j*8-80+4;const pond=((x-126)/24)**2+((y-132)/42)**2;let c=(i+j)%2?'#cfc6b4':'#c4baa6';let k={};
  if(x>90||x<-108){c=['#5a9e4a','#66ab54','#509443'][(hs(i,j)*3)|0];if(Math.abs(y-132)<7||y<-64||y>264)c='#dccda8'}if(x>90&&pond<1){c=pond>.72?'#e6dcc4':'#2c86c8';if(pond<=.72)k={glow:.22}}
  if((x>82&&x<=90)||(x<-100&&x>=-108)||y<-60&&Math.abs(x)<100||y>236&&Math.abs(x)<100)c='#4c5058';l.push({brick:'tile-2x2',pos:[i*2,j*2,0],color:c,...k})}
 out.square={id:add('Square',l.map((p,i)=>({id:'p'+(i+1),...p})))}}
for(const[nm,cs]of[['Tree A',['#3f8f3c','#4f9f48','#357d36']],['Tree B',['#6fa03a','#82b045','#5f9032']]]){const l=[];for(let z=0;z<16;z+=2)l.push({brick:'round-1x1',pos:[6,6,z],color:'#6b4a2c'});
 for(let z=0;z<22;z++){const r=5.6*Math.sqrt(1-((z-10.5)/11.5)**2);for(let y=0;y<12;y+=2)for(let x=0;x<12;x+=2){if(Math.hypot(x+1-6.5,y+1-6.5)<Math.max(r,1.6)&&!(z<0))l.push({brick:'plate-2x2',pos:[x+(z&1&&x<10?1:0),y+(z&1&&y<10?1:0),16+z],color:cs[(Math.abs(Math.imul(x*31+y*17+z*13,2654435761))>>>8)%3]})}}
 const seen=new Set(),ok=l.filter(p=>{if(p.brick[0]==='r')return true;const c=[];for(const a of[0,1])for(const b of[0,1])c.push([p.pos[0]+a,p.pos[1]+b,p.pos[2]].join());if(c.some(q=>seen.has(q)))return false;c.forEach(q=>seen.add(q));return true});out[nm]={id:add(nm,ok.map((p,i)=>({id:'p'+(i+1),...p})))}}
const by=new Map(all.map(b=>[b.id,b]));if(by.size!==all.length)throw Error('ids');const lib={brick:i=>e.BUILTIN.brick(i),build:i=>by.get(i)};let total=0;
for(const[k,o]of Object.entries(out)){const c=e.checkBuild(by.get(o.id),lib),a=c.analysis;if(o.lo)total+=a.pieces.length;o.n=a.pieces.length;if(c.problems.length||c.warnings.length||a.overlaps.length||a.loose.length||(o.size&&String(o.size)!==String(a.size)))console.log('CHECK',k,c.problems,c.warnings.map(w=>w.slice(0,200)));}
console.log('CHURCH',total,'builds',all.length,'MB',(JSON.stringify(all).length/1e6).toFixed(1),sizes);
rmSync('final',{recursive:true,force:true});mkdirSync('final');all.forEach((b,i)=>writeFileSync(`final/${b.id}.json`,JSON.stringify(b)));writeFileSync('out.json',JSON.stringify(out));
