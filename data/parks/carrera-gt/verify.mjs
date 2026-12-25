// independent check of the finished files with the engine, one share of the parts: node verify.mjs <i> <n>
import {readFileSync} from 'fs';const e=await import('/home/tranmh/work/GlowBricks/dist/engine/index.js'),o=JSON.parse(readFileSync('out.json')),[a,n]=process.argv.slice(2).map(Number);let bad=0,sum=0;
const list=Object.entries(o.parts).sort((x,y)=>y[1].n-x[1].n).filter((_,i)=>i%n===a);
for(const[name,p]of list){const m=new Map(),lib={brick:i=>e.BUILTIN.brick(i),build:i=>{if(!m.has(i))m.set(i,JSON.parse(readFileSync('final/'+i+'.json')));return m.get(i)}};const c=e.checkBuild(lib.build(p.id),lib),x=c.analysis;sum+=x.count;if(c.problems.length||x.overlaps.length||x.limits.length||x.broken.length||x.count!==p.n||String(x.size)!==String(p.size)){bad++;console.log('BAD',name,x.count,p.n,JSON.stringify(c.problems).slice(0,300))}if(c.warnings.length)console.log(name,JSON.stringify(c.warnings).slice(0,250))}
console.log('parts',list.length,'bad',bad,'bricks',sum);
