// node bricks.mjs "<Title>" <target>: turns meta.json + *.raw into builds in final/. LOST=0 lists every part that loses bricks, by place (x, y, height in cells).
// Every part is laid knowing the whole model: a brick gets studs where a part above stands on it, and it is held by what other parts below or above hold.
import {readFileSync,writeFileSync,mkdirSync,rmSync} from 'fs';
const e=await import(new URL('../../../dist/engine/index.js',import.meta.url));const {toId}=await import(new URL('../../../dist/server/store.js',import.meta.url));
const [title,tgt]=process.argv.slice(2),TARGET=+tgt;const {pal,parts,asm}=JSON.parse(readFileSync('meta.json'));
// a colour may be a list of codes that take turns from layer to layer: on[layer][entry] is the entry that is laid there
const own1=new Map(),entry=p=>{const k=JSON.stringify(p);if(!own1.has(k)){own1.set(k,pal.push(p)-1)}return own1.get(k)};const N0=pal.length;
const on=Array.from({length:12},(_,z)=>pal.slice(0,N0).map(p=>p&&entry(Array.isArray(p.color)?{...p,color:p.color[z%p.color.length]}:p)));
const one=pal.map(p=>p?._one),force=pal.map(p=>p?._stud),look=pal.map(p=>{if(!p)return p;const{_stud,_one,...x}=p;return x});
let seed=5;const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/2**32};
const SZ={plate:[[2,8],[2,6],[2,4],[2,3],[2,2],[1,8],[1,6],[1,4],[1,3],[1,2],[1,1]],tile:[[2,4],[2,2],[1,4],[1,3],[1,2],[1,1]]};
const mult={};for(const a of asm)for(const[k]of a.kids)mult[k]=(mult[k]??0)+a.n;
// the whole model: 0 nothing, 1 something that is not laid yet, 2 held, 3 held and with a stud
const GX=840,GY=720,GZ=520,G=new Uint8Array(GX*GY*GZ),GA=GX*GY;
const outer=(t,x,y,z)=>x+t.lo[0]+GX*(y+t.lo[1])+GA*(z+t.lo[2]);
function comps(t){const{P,own,stud,A,H,w}=t,up=Int32Array.from(P,(_,i)=>i),F=i=>{while(up[i]!==i)i=up[i]=up[up[i]];return i};
 for(let q=0;q<A*H;q++){const n=own[q];if(!n)continue;if(q>=A&&own[q-A]){if(stud[q-A])up[F(n)]=F(own[q-A])}
  if(t.free){if(q<A)up[F(n)]=F(0);continue}const a=q%A,g=outer(t,a%w,a/w|0,q/A|0);if(g<GA||(q<A||!own[q-A])&&(t.trust&&G[g-GA]===1||G[g-GA]===3)||stud[q]&&(q+A>=A*H||!own[q+A])&&(t.trust&&t.roof&&G[g+GA]||G[g+GA]>1))up[F(n)]=F(0)}
 const g=F(0),bad={};for(let i=1;i<P.length;i++)if(P[i]&&F(i)!==g)(bad[F(i)]??=[]).push(i);t.ok=i=>F(i)===g;return Object.values(bad).sort((a,b)=>b.length-a.length)}
const paint=(t,p,n)=>{for(let k=0;k<p.h;k++)for(let j=0;j<p.d;j++)for(let i=0;i<p.w;i++){const q=p.x+i+t.w*(p.y+j+t.d*(p.z+k));t.own[q]=n;t.stud[q]=n&&!p.t?1:0}};
// joins loose groups to a neighbour in the same layer with a 1x2: first to one of the same colour, then to any (the loose cell takes its colour)
function mend(t){const{P,own,stud,w,A}=t;let any=false;for(let round=0;round<40;round++){const bad=comps(t);if(!bad.length)return;const loose=new Map();bad.forEach((l,k)=>l.forEach(i=>loose.set(i,k)));let done=0;const used=new Set();
 const cut=(i,q)=>{const p=P[i];P[i]=null;for(let j=0;j<p.d;j++)for(let k=0;k<p.w;k++){const c=p.x+k+w*(p.y+j+t.d*p.z);if(c===q){own[c]=0;continue}own[c]=P.push({...p,x:p.x+k,y:p.y+j,w:1,d:1})-1}};
 for(let k=0;k<bad.length;k++){let hit=null;for(const i of bad[k]){const p=P[i];if(!p||one[p.c]||used.has(i))continue;for(let j=0;j<p.d&&!hit;j++)for(let m=0;m<p.w&&!hit;m++){const x=p.x+m,y=p.y+j,q=x+w*(y+t.d*p.z);for(const[a,b]of[[1,0],[-1,0],[0,1],[0,-1]]){const X=x+a,Y=y+b;if(X<0||Y<0||X>=w||Y>=t.d)continue;const q2=X+w*(Y+t.d*p.z),n=own[q2];if(!n||n===i||!P[n]||used.has(n)||loose.get(n)===k||((any||round>20)&&loose.has(n)||round>10&&!(q2>=A&&own[q2-A]&&stud[q2-A]||own[q2+A])||(any?one[P[n].c]:P[n].c!==p.c)))continue;hit=[i,q,n,q2,Math.min(x,X),Math.min(y,Y),a?2:1,a?1:2];break}}if(hit)break}
  if(!hit)continue;const[i,q,n,q2,x,y,ww,dd]=hit,p={...P[n],t:P[i].t&&P[n].t};const m0=P.length;cut(i,q);cut(n,q2);const m=P.push({...p,x,y,w:ww,d:dd})-1;own[q]=own[q2]=m;stud[q]=stud[q2]=p.t?0:1;for(let u=m0;u<=m;u++)used.add(u);done++}
 if(!done&&any)return;any=!any}}
const raws={},raw=name=>{if(raws[name])return raws[name];const{dim:[w,d],lo}=parts[name],v=readFileSync(name.replaceAll(' ','_')+'.raw');for(let q=0;q<v.length;q++)if(v[q])v[q]=on[(Math.floor(q/(w*d))+lo[2])%12][v[q]];return raws[name]=v};
// lays a part in eight bonds and takes the one that loses the fewest bricks
const tile=name=>[0,1,2,3,4,5,6,7].map(o=>lay(name,o)).reduce((a,b)=>b.lost<a.lost||b.lost===a.lost&&b.count<a.count?b:a);
function lay(name,opt){const m=parts[name],[w,d,H]=m.dim,A=w*d,v=raw(name),own=new Int32Array(A*H),stud=new Uint8Array(A*H),P=[null],t0={lo:m.lo};
 for(let z=0;z<H;z++){const odd=(z^opt)&1,f=new Int32Array(A);for(let k=0;k<A;k++){const c=v[k+A*z];if(c)f[k]=c*2+((z+1<H&&v[k+A*(z+1)])||force[c]||!m.free&&G[outer(t0,k%w,k/w|0,z)+GA]?1:0)}
  const shift=((z>>1)^(opt>>1))&1,long=opt&4?4:6;for(let a=0;a<(odd?w:d);a++)for(let b=0;b<(odd?d:w);b++){const x=odd?a:b,y=odd?b:a,c=f[x+w*y];if(!c)continue;const t=!(c&1),q0=x+w*(y+d*z),first=b===0||v[odd?q0-w:q0-1]!==v[q0];
   search:for(const[s,l]of SZ[t?'tile':'plate']){if(one[c>>1]&&s*l>1)continue;if(first&&shift&&l>=long&&(!t||(odd?y+l<d&&v[q0+w*l]===v[q0]:x+l<w&&v[q0+l]===v[q0])))continue; for(const r of odd?[0,1]:[1,0]){const ww=r?l:s,dd=r?s:l;if(x+ww>w||y+dd>d)continue;if(l===4){const sx=r?1:0,at=n=>{const X=x+n*sx,Y=y+n*(1-sx);return X<w&&Y<d&&f[X+w*Y]===c};if(at(4)&&!at(5))continue}let ok=true;for(let j=0;j<dd&&ok;j++)for(let i=0;i<ww;i++)if(f[x+i+w*(y+j)]!==c){ok=false;break}if(!ok)continue;
     const p={x,y,z,w:ww,d:dd,h:1,t,c:c>>1},n=P.push(p)-1;for(let j=0;j<dd;j++)for(let i=0;i<ww;i++){const q=x+i+w*(y+j+d*z);own[q]=n;stud[q]=t?0:1;f[x+i+w*(y+j)]=0}break search}}}}
 const t={P,own,stud,w,d,A,H,lo:m.lo,free:m.free,trust:1,roof:/^Dach/.test(name),n:mult[name],lost:0};mend(t);const bad=comps(t);
 for(const l of bad)for(const i of l)t.lost++;return t}
const drop=(t,l)=>{for(const i of l){const p=t.P[i];paint(t,p,0);for(let j=0;j<p.d;j++)for(let k=0;k<p.w;k++)G[outer(t,p.x+k,p.y+j,p.z)]=0;t.P[i]=null}};
// takes three equal plates on top of each other as one brick, counts, and finds what is held straight from below
const TALL=new Set(['1x1','1x2','1x3','1x4','1x6','1x8','2x2','2x3','2x4','2x6','2x8'].filter(s=>e.BUILTIN.brick('brick-'+s)));
function finish(t){const{P}=t,at=(p,z)=>{const i=t.own[p.x+t.w*(p.y+t.d*z)],q=z<t.H&&P[i];return q&&q.x===p.x&&q.y===p.y&&q.w===p.w&&q.d===p.d&&q.c===p.c&&!q.t&&q.h===1?i:0},order=()=>P.map((_,i)=>i).filter(i=>P[i]).sort((a,b)=>P[a].z-P[b].z);
 for(const i of order()){const p=P[i];if(!p||p.t||one[p.c]||!TALL.has(Math.min(p.w,p.d)+'x'+Math.max(p.w,p.d)))continue;const a=at(p,p.z+1),b=a&&at(p,p.z+2);if(b){P[a]=P[b]=null;p.h=3;paint(t,p,i)}}
 t.count=P.reduce((s,p)=>s+(p?1:0),0);t.dg=new Uint8Array(P.length+4e5);for(const i of order())if(held(t,P[i]))t.dg[i]=1}
function held(t,p){for(let j=0;j<p.d;j++)for(let i=0;i<p.w;i++){const q=p.x+i+t.w*(p.y+j+t.d*(p.z-1));if(q>=0&&t.own[q]){if(t.stud[q]&&t.dg[t.own[q]])return true}else{const g=outer(t,p.x+i,p.y+j,p.z);if(g<GA||t.free&&p.z===0||!t.free&&G[g-GA]===3)return true}}return false}
// a part is laid as if its neighbours held; when all are there, what really holds is followed from the ground up, from part to part, and the rest is dropped
for(const[k,m]of Object.entries(parts)){if(m.free)continue;const[w,d]=m.dim,v=raw(k),t={lo:m.lo};for(let q=0;q<v.length;q++)if(v[q]){const a=q%(w*d),g=outer(t,a%w,a/w|0,q/(w*d)|0);if(G[g])throw Error(k+' overlaps at '+[a%w+m.lo[0],(a/w|0)+m.lo[1],(q/(w*d)|0)+m.lo[2]]);G[g]=1}}
const T=new Map();for(const k in parts)if(mult[k])T.set(k,tile(k));
for(let more=true;more;){more=false;for(const t of T.values()){t.trust=0;comps(t);t.P.forEach((p,i)=>{if(!p||t.free||p.held||!t.ok(i))return;p.held=more=true;for(let j=0;j<p.d;j++)for(let k=0;k<p.w;k++)G[outer(t,p.x+k,p.y+j,p.z)]=p.t?2:3})}}
for(const t of T.values()){const bad=comps(t);t.lost=bad.flat().length;t.big=bad.slice(0,+process.env.SHOW||3).map(l=>{const p=t.P[l[0]];return l.length+'@'+[p.x+t.lo[0],p.y+t.lo[1],((p.z+t.lo[2])*.4).toFixed(1)]+' '+look[p.c].color}).join(' ');drop(t,bad.flat())}
for(const t of T.values())finish(t);
let n=[...T.values()].reduce((s,t)=>s+t.count*t.n,0);
for(const[k,t]of T)if(t.lost>(process.env.LOST??25))console.log('  lost in',k,t.lost,'of',t.count,t.big);console.log('natural',n,'lost',[...T.values()].reduce((s,t)=>s+t.lost,0));if(n>TARGET)throw Error('too many: '+n);
const cand=[];for(const t of T.values())t.P.forEach((p,i)=>{if(p&&t.dg[i]&&p.w*p.d>1)cand.push([t,i])});
while(n<TARGET&&cand.length){const k=(rnd()*cand.length)|0,[t,i]=cand[k];cand[k]=cand.at(-1);cand.pop();const p=t.P[i],W=p.w>=p.d,L=W?p.w:p.d,h=L===3?1:L>>1,a=W?{...p,w:h}:{...p,d:h},b=W?{...p,x:p.x+h,w:p.w-h}:{...p,y:p.y+h,d:p.d-h};if(!held(t,a)||!held(t,b))continue;
 t.P[i]=a;const m=t.P.push(b)-1;t.dg[m]=1;paint(t,b,m);t.count++;n+=t.n;for(const[z,q]of[[a,i],[b,m]])if(z.w*z.d>1)cand.push([t,q])}
console.log('after splitting',n,'left to split',cand.length);for(const[k,t]of T){const b=comps(t);if(b.length)console.log('LOOSE after splitting',k,b.length)}
const all=[],add=(name,pieces)=>{const b={id:toId('build',title+': '+name),name:title+': '+name,pieces};if(pieces.length>2000||b.name.length>60)throw Error(name+' '+pieces.length);all.push(b);return b.id};
const min3=(l,f)=>[0,1,2].map(a=>Math.min(...l.map(p=>f(p)[a]))),sizes={};
for(const[k,t]of T){const ps=t.P.filter(Boolean).sort((a,b)=>a.z-b.z||a.y-b.y||a.x-b.x);let lo=[1e9,1e9,1e9];for(const p of ps){lo=[Math.min(lo[0],p.x),Math.min(lo[1],p.y),Math.min(lo[2],p.z)];const s=(p.h===3?'brick ':'')+Math.min(p.w,p.d)+'x'+Math.max(p.w,p.d);sizes[s]=(sizes[s]??0)+t.n}
 const conv=(l,o)=>l.map((p,j)=>({id:'p'+(j+1),brick:`${p.t?'tile':p.h===3?'brick':'plate'}-${Math.min(p.w,p.d)}x${Math.max(p.w,p.d)}`,pos:[p.x-o[0],p.y-o[1],p.z-o[2]],...(p.w>p.d?{rot:1}:{}),...look[p.c]}));
 if(ps.length<=2000)t.id=add(k,conv(ps,lo));else{const root=[];for(let i=0;i*2000<ps.length;i++){const l=ps.slice(i*2000,i*2000+2000),o=min3(l,p=>[p.x,p.y,p.z]);root.push({id:'t'+(i+1),build:add(`${k} ${i+1}`,conv(l,o)),pos:o.map((v,a)=>v-lo[a])})}t.id=add(k,root)}t.at=lo.map((v,a)=>v+t.lo[a])}
const out={};for(const a of asm){const ps=a.kids.map(([k,dx,dy,dz,r],i)=>{const t=T.get(k);return{id:'s'+(i+1),build:t.id,pos:[t.at[0]+dx,t.at[1]+dy,t.at[2]+dz],...(r?{rot:r}:{})}}),lo=min3(ps,p=>p.pos);const nm=T.has(a.name)?a.name+' whole':a.name;out[a.name]={id:add(nm,ps.map(p=>({...p,pos:p.pos.map((v,i)=>v-lo[i])}))),lo,n:a.n}}
const by=new Map(all.map(b=>[b.id,b]));if(by.size!==all.length)throw Error('ids');const lib={brick:i=>e.BUILTIN.brick(i),build:i=>by.get(i)};let sum=0;
for(const[k,o]of Object.entries(out)){const c=e.checkBuild(by.get(o.id),lib),a=c.analysis;o.size=a.size;o.bricks=a.pieces.length;sum+=o.bricks*o.n;if(c.problems.length||a.overlaps.length)console.log('CHECK',k,c.problems.map(s=>s.slice(0,200)),'overlaps',a.overlaps.length,'loose',a.loose.length)}
console.log(title,'BRICKS',sum,'builds',all.length,'own bricks',[...T.values()].reduce((s,t)=>s+t.count,0),'MB',(JSON.stringify(all).length/1e6).toFixed(1),JSON.stringify(sizes));
rmSync('final',{recursive:true,force:true});mkdirSync('final');for(const b of all)writeFileSync(`final/${b.id}.json`,JSON.stringify(b));writeFileSync('out.json',JSON.stringify(out));
