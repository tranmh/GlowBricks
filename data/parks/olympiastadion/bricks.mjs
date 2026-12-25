// node ../bricks.mjs "<Title>" <target>: turns meta.json + *.raw into builds in final/, reusing equal parts
import {readFileSync,writeFileSync,mkdirSync,rmSync} from 'fs';
const e=await import('/home/tranmh/work/GlowBricks/dist/engine/index.js');const {toId}=await import('/home/tranmh/work/GlowBricks/dist/server/store.js');
const [title,tgt]=process.argv.slice(2),TARGET=+tgt;const {pal,parts,asm}=JSON.parse(readFileSync('meta.json'));
const one=pal.map(p=>p?._one),force=pal.map(p=>p?._stud),look=pal.map(p=>{if(!p)return p;const{_stud,_one,...x}=p;return x});
let seed=5;const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/2**32};
const SZ={plate:[[2,8],[2,6],[2,4],[2,3],[2,2],[1,8],[1,6],[1,4],[1,3],[1,2],[1,1]],tile:[[2,4],[2,2],[1,4],[1,3],[1,2],[1,1]]};
const mult={};for(const a of asm)for(const[k]of a.kids)mult[k]=(mult[k]??0)+a.n;
function comps(t){const{P,own,stud,A,H,gz,mode}=t,up=Int32Array.from(P,(_,i)=>i),F=i=>{while(up[i]!==i)i=up[i]=up[up[i]];return i};
 for(let q=0;q<A*H;q++){if(!own[q])continue;if(q<A*(gz+1)){if(mode==='ground')up[F(own[q])]=F(0)}else if(own[q-A]&&stud[q-A])up[F(own[q])]=F(own[q-A])}
 let g=F(0);if(mode==='main'){const n=new Map();for(let i=1;i<P.length;i++)if(P[i])n.set(F(i),(n.get(F(i))??0)+1);g=[...n].sort((a,b)=>b[1]-a[1])[0][0]}
 const bad={};for(let i=1;i<P.length;i++)if(P[i]&&F(i)!==g)(bad[F(i)]??=[]).push(i);return Object.values(bad).sort((a,b)=>b.length-a.length)}
// joins loose groups to a neighbour of the same colour in the same layer with a 1x2 plate
function mend(t){const{P,own,stud,w,A}=t;for(let round=0;round<12;round++){const bad=comps(t);if(!bad.length)return;const loose=new Map();bad.forEach((l,k)=>l.forEach(i=>loose.set(i,k)));let done=0;const used=new Set();
 const cut=(i,q)=>{const p=P[i];P[i]=null;for(let j=0;j<p.d;j++)for(let k=0;k<p.w;k++){const c=p.x+k+w*(p.y+j+t.d*p.z);if(c===q){own[c]=0;continue}own[c]=P.push({...p,x:p.x+k,y:p.y+j,w:1,d:1})-1}};
 for(let k=0;k<bad.length;k++){let hit=null;for(const i of bad[k]){const p=P[i];if(!p||p.t||used.has(i))continue;for(let j=0;j<p.d&&!hit;j++)for(let m=0;m<p.w&&!hit;m++){const x=p.x+m,y=p.y+j,q=x+w*(y+t.d*p.z);for(const[a,b]of[[1,0],[-1,0],[0,1],[0,-1]]){const X=x+a,Y=y+b;if(X<0||Y<0||X>=w||Y>=t.d)continue;const q2=X+w*(Y+t.d*p.z),n=own[q2];if(!n||n===i||!P[n]||used.has(n)||loose.get(n)===k||P[n].c!==p.c||P[n].t)continue;hit=[i,q,n,q2,Math.min(x,X),Math.min(y,Y),a?2:1,a?1:2];break}}if(hit)break}
  if(!hit)continue;const[i,q,n,q2,x,y,ww,dd]=hit,p={...P[i]};const m0=P.length;cut(i,q);cut(n,q2);const m=P.push({...p,x,y,w:ww,d:dd})-1;own[q]=own[q2]=m;for(let u=m0;u<=m;u++)used.add(u);done++}
 if(!done)return}}
function tile(name){const m=parts[name],[w,d,H]=m.dim,A=w*d,v=readFileSync(name.replaceAll(' ','_')+'.raw'),own=new Int32Array(A*H),stud=new Uint8Array(A*H),P=[null];
 for(let z=0;z<H;z++){const odd=z&1,f=new Int32Array(A);for(let k=0;k<A;k++){const c=v[k+A*z];if(c)f[k]=c*2+((z+1<H?v[k+A*(z+1)]:m.top)||force[c]?1:0)}
  const shift=(z>>1)&1;for(let a=0;a<(odd?w:d);a++)for(let b=0;b<(odd?d:w);b++){const x=odd?a:b,y=odd?b:a,c=f[x+w*y];if(!c)continue;const t=!(c&1),q0=x+w*(y+d*z),first=b===0||v[odd?q0-w:q0-1]!==v[q0],bond=m.mode==='main'&&z===0,edge=a===0||v[odd?q0-1:q0-w]!==v[q0];
   search:for(const[s,l]of SZ[t?'tile':'plate']){if(one[c>>1]&&s*l>1)continue;if(first&&shift&&l>=6)continue;if(bond&&(first&&l%2===0||edge&&s===2))continue;for(const r of odd?[0,1]:[1,0]){const ww=r?l:s,dd=r?s:l;if(x+ww>w||y+dd>d)continue;if(l===4){const sx=r?1:0,at=n=>{const X=x+n*sx,Y=y+n*(1-sx);return X<w&&Y<d&&f[X+w*Y]===c};if(at(4)&&!at(5))continue}let ok=true;for(let j=0;j<dd&&ok;j++)for(let i=0;i<ww;i++)if(f[x+i+w*(y+j)]!==c){ok=false;break}if(!ok)continue;
     const p={x,y,z,w:ww,d:dd,t,c:c>>1},n=P.push(p)-1;for(let j=0;j<dd;j++)for(let i=0;i<ww;i++){const q=x+i+w*(y+j+d*z);own[q]=n;stud[q]=t?0:1;f[x+i+w*(y+j)]=0}break search}}}}
 const t={P,own,stud,w,d,A,H,gz:0,mode:m.mode,anchor:m.anchor,lo:m.lo,n:mult[name],lost:0};mend(t);const bad=comps(t);t.big=bad.slice(0,3).map(l=>l.length+'@'+[P[l[0]].x+m.lo[0],P[l[0]].y+m.lo[1],(P[l[0]].z+m.lo[2])/2]+look[P[l[0]].c].color).join(' ');
 for(const l of bad)for(const i of l){const p=P[i];t.lost++;for(let j=0;j<p.d;j++)for(let k=0;k<p.w;k++){const q=p.x+k+w*(p.y+j+d*p.z);own[q]=0;stud[q]=0}P[i]=null}
 t.count=P.reduce((s,p)=>s+(p?1:0),0);const dg=t.dg=[0];let base=null;
 if(t.mode==='main'){const up=Int32Array.from(P,(_,i)=>i),F=i=>{while(up[i]!==i)i=up[i]=up[up[i]];return i};for(let q=A;q<A*(t.anchor+1);q++)if(own[q]&&own[q-A]&&stud[q-A])up[F(own[q])]=F(own[q-A]);const c=new Map();for(let i=1;i<P.length;i++)if(P[i]&&P[i].z<=t.anchor)c.set(F(i),(c.get(F(i))??0)+1);const g=[...c].sort((a,b)=>b[1]-a[1])[0]?.[0];if(g===undefined)console.log('  nothing left at the anchor of',name);base=i=>F(i)===g}
 for(let i=1;i<P.length;i++){const p=P[i];dg[i]=0;if(!p)continue;if(t.mode==='ground'?p.z===0:p.z<=t.anchor){dg[i]=base&&!base(i)?0:1;continue}dg[i]=held(t,p)?1:0}return t}
function held(t,p){if(t.mode==='ground'&&p.z===0)return true;for(let j=0;j<p.d;j++)for(let i=0;i<p.w;i++){const q=p.x+i+t.w*(p.y+j+t.d*(p.z-1));if(q>=0&&t.own[q]&&t.stud[q]&&t.dg[t.own[q]])return true}return false}
const T=new Map();for(const n in parts)if(mult[n])T.set(n,tile(n));const total=()=>[...T.values()].reduce((s,t)=>s+t.count*t.n,0);let n=total();
for(const[k,t]of T)if(t.lost>25)console.log('  lost in',k,t.lost,'of',t.count,t.big);console.log('natural',n,'lost',[...T.values()].reduce((s,t)=>s+t.lost,0));if(n>TARGET)throw Error('too many: '+n);
const SCN=new Set(['Plaza','Fountain','Palm','Sea','Cliff','Ship']);for(const k of SCN)if(T.has(k))n-=T.get(k).count*T.get(k).n;console.log('model alone, natural',n);
const cand=[];for(const[tk,t]of T)if(!SCN.has(tk))t.P.forEach((p,i)=>{if(p&&t.dg[i]&&p.w*p.d>1&&!(t.mode==='main'&&p.z<=t.anchor))cand.push([t,i])});
while(n<TARGET&&cand.length){const k=(rnd()*cand.length)|0,[t,i]=cand[k];cand[k]=cand.at(-1);cand.pop();if(t.n>TARGET-n)continue;const p=t.P[i],W=p.w>=p.d,L=W?p.w:p.d,h=L===3?1:L>>1,a=W?{...p,w:h}:{...p,d:h},b=W?{...p,x:p.x+h,w:p.w-h}:{...p,y:p.y+h,d:p.d-h};if(!held(t,a)||!held(t,b))continue;
 t.P[i]=a;const m=t.P.push(b)-1;t.dg[m]=1;for(let j=0;j<b.d;j++)for(let q=0;q<b.w;q++)t.own[b.x+q+t.w*(b.y+j+t.d*b.z)]=m;t.count++;n+=t.n;for(const[z,q]of[[a,i],[b,m]])if(z.w*z.d>1)cand.push([t,q])}
console.log('after splitting',n,'left to split',cand.length);for(const[k,t]of T){const b=comps(t);if(b.length)console.log('LOOSE after splitting',k,b.length)}
const all=[],add=(name,pieces)=>{const b={id:toId('build',title+': '+name),name:title+': '+name,pieces};if(pieces.length>2000||b.name.length>60)throw Error(name+' '+pieces.length);all.push(b);return b.id};
const min3=(l,f)=>[0,1,2].map(a=>Math.min(...l.map(p=>f(p)[a]))),sizes={};
for(const[k,t]of T){const ps=t.P.filter(Boolean).sort((a,b)=>a.z-b.z||a.y-b.y||a.x-b.x);let lo=[1e9,1e9,1e9];for(const p of ps){lo=[Math.min(lo[0],p.x),Math.min(lo[1],p.y),Math.min(lo[2],p.z)];const s=Math.min(p.w,p.d)+'x'+Math.max(p.w,p.d);sizes[s]=(sizes[s]??0)+t.n}
 const conv=(l,o)=>l.map((p,j)=>({id:'p'+(j+1),brick:`${p.t?'tile':'plate'}-${Math.min(p.w,p.d)}x${Math.max(p.w,p.d)}`,pos:[p.x-o[0],p.y-o[1],p.z-o[2]],...(p.w>p.d?{rot:1}:{}),...look[p.c]}));
 if(ps.length<=2000)t.id=add(k,conv(ps,lo));else{const root=[];for(let i=0;i*2000<ps.length;i++){const l=ps.slice(i*2000,i*2000+2000),o=min3(l,p=>[p.x,p.y,p.z]);root.push({id:'t'+(i+1),build:add(`${k} ${i+1}`,conv(l,o)),pos:o.map((v,a)=>v-lo[a])})}t.id=add(k,root)}t.at=lo.map((v,a)=>v+t.lo[a])}
const out={};for(const a of asm){const ps=a.kids.map(([k,dx,dy,dz,r],i)=>{const t=T.get(k);return{id:'s'+(i+1),build:t.id,pos:[t.at[0]+dx,t.at[1]+dy,t.at[2]+dz],...(r?{rot:r}:{})}}),lo=min3(ps,p=>p.pos);const nm=T.has(a.name)?a.name+' whole':a.name;out[a.name]={id:add(nm,ps.map(p=>({...p,pos:p.pos.map((v,i)=>v-lo[i])}))),lo,n:a.n}}
const by=new Map(all.map(b=>[b.id,b]));if(by.size!==all.length)throw Error('ids');const lib={brick:i=>e.BUILTIN.brick(i),build:i=>by.get(i)};let sum=0;
for(const[k,o]of Object.entries(out)){const c=e.checkBuild(by.get(o.id),lib),a=c.analysis;o.size=a.size;o.bricks=a.pieces.length;sum+=o.bricks*o.n;if(c.problems.length||a.overlaps.length||a.loose.length)console.log('CHECK',k,JSON.stringify(a.loose.slice(0,2)).slice(0,160),c.problems.map(s=>s.slice(0,200)),'overlaps',a.overlaps.length,'loose',a.loose.length)}
console.log(title,'BRICKS',sum,'builds',all.length,'own bricks',[...T.values()].reduce((s,t)=>s+t.count,0),'MB',(JSON.stringify(all).length/1e6).toFixed(1),JSON.stringify(sizes));
rmSync('final',{recursive:true,force:true});mkdirSync('final');for(const b of all)writeFileSync(`final/${b.id}.json`,JSON.stringify(b));writeFileSync('out.json',JSON.stringify(out));
