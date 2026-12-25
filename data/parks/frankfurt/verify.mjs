// independent check of the finished files with the engine. node verify.mjs <engine folder> <i>/<n>: a share of the sections by checkBuild; whole: the model for overlaps, hold and number
import {readFileSync} from 'fs';
const e=await import((process.argv[2]??'/home/tranmh/work/GlowBricks')+'/dist/engine/index.js'),mode=process.argv[3]??'whole';const o=JSON.parse(readFileSync('out.json'));
const by={get:i=>JSON.parse(readFileSync('final/'+i+'.json'))};
if(mode!=='whole'){const[a,n]=mode.split('/').map(Number);let bad=0,sum=0;const list=[...Object.entries(o.parts),...Object.entries(o.extra)].filter((_,i)=>i%n===a);
 for(const[name,p]of list){const m=new Map(),lib={brick:i=>e.BUILTIN.brick(i),build:i=>{if(!m.has(i))m.set(i,by.get(i));return m.get(i)}};const c=e.checkBuild(lib.build(p.id),lib),x=c.analysis;sum+=x.count;if(c.problems.length||x.overlaps.length||x.limits.length||x.broken.length||x.count!==p.n||String(x.size)!==String(p.size)){bad++;console.log('BAD',name,x.count,p.n,String(x.size),String(p.size),JSON.stringify(c.problems).slice(0,300))}if(o.extra[name])console.log(name,x.count,'warnings',c.warnings.length)}
 console.log('sections',list.length,'bad',bad,'bricks',sum);process.exit()}
const[NX,NY,NZ]=o.dim,own=new Int32Array(NX*NY*NZ),smooth=[0],up=[0];let n=0,over=0;const F=i=>{while(up[i]!==i)i=up[i]=up[up[i]];return i};
for(const p of Object.values(o.parts)){const r=by.get(p.id),kids=r.pieces.some(q=>q.build)?r.pieces.map(q=>[by.get(q.build),q.pos]):[[r,[0,0,0]]];for(const[b,at]of kids)for(const q of b.pieces){let[w,d]=e.BUILTIN.brick(q.brick).size;if(q.rot)[w,d]=[d,w];n++;up.push(n);smooth.push(q.brick.startsWith('tile')?1:0);const x=q.pos[0]+at[0]+p.lo[0],y=q.pos[1]+at[1]+p.lo[1],z=q.pos[2]+at[2]+p.lo[2];if(x<0||y<0||z<0||x+w>NX||y+d>NY||z>=NZ)throw Error('outside '+q.id);for(let j=0;j<d;j++)for(let i=0;i<w;i++){const k=x+i+NX*(y+j+NY*z);if(own[k])over++;own[k]=n}}}
for(let k=0;k<own.length;k++){const a=own[k];if(!a)continue;if(k<NX*NY)up[F(a)]=F(0);else{const b=own[k-NX*NY];if(b&&!smooth[b])up[F(a)]=F(b)}}
let loose=0;for(let i=1;i<=n;i++)if(F(i)!==F(0))loose++;console.log('WHOLE MODEL bricks',n,'overlaps',over,'loose',loose);
