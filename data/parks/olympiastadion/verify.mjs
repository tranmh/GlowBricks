// independent of bricks.mjs: checks every section with the engine, counts all bricks and seats. node verify.mjs k n
import {readFileSync,readdirSync} from 'fs';
const e=await import('/home/tranmh/work/GlowBricks/dist/engine/index.js');const by=new Map(readdirSync('final').map(f=>JSON.parse(readFileSync('final/'+f))).map(b=>[b.id,b]));const lib={brick:i=>e.BUILTIN.brick(i),build:i=>by.get(i)};
const [k,n]=process.argv.slice(2).map(Number),s=JSON.parse(readFileSync('story.json'));let sum=0,seats=0,big=0,bad=0;const G=new Set(['#2f8f4e','#46a862','#1f7440','#63bd78']);
s.scenes[0].actors.forEach((a,i)=>{if(i%n!==k)return;const c=e.checkBuild(by.get(a.build),lib),x=c.analysis;sum+=x.pieces.length;if(c.problems.length||x.overlaps.length||x.loose.length){bad++;console.log('BAD',a.id,c.problems.slice(0,2),x.overlaps.length,x.loose.length)}
 const w=id=>{for(const p of by.get(id).pieces)if(p.build)w(p.build);else if(G.has(p.color)){seats++;if(p.brick!=='tile-1x1'&&p.brick!=='plate-1x1')big++}};w(a.build)});
console.log('part',k,'bricks',sum,'seats',seats,'seats of more than one cell',big,'bad sections',bad);
