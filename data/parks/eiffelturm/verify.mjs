// checks the finished build with the engine: problems, overlaps, loose pieces, number of bricks and size
import {readFileSync} from 'fs';
const e=await import('../../../dist/engine/index.js'),o=JSON.parse(readFileSync('out.json')),b=JSON.parse(readFileSync(`final/${o.id}.json`));
const own=new Map(o.bricks.map(i=>[i,JSON.parse(readFileSync(`final/brick-${i}.json`))]));let bad=false;
for(const k of own.values()){const l=e.validateBrick(k);if(l.length)bad=true;console.log('own brick',k.id,k.size.join('x'),'problems',l.length,l.join('; '))}
const c=e.checkBuild(b,{brick:i=>own.get(i)??e.BUILTIN.brick(i),build:()=>undefined}),a=c.analysis;
bad=bad||c.problems.length||c.warnings.length||a.overlaps.length||a.loose.length||a.limits.length||a.broken.length||a.count!==o.n||String(a.size)!=='16,16,82';
console.log(o.id,'bricks',a.count,'size',a.size.join('x'),'problems',c.problems.length,'warnings',c.warnings.length,'overlaps',a.overlaps.length,'loose',a.loose.length,bad?'BAD':'ok');
const say=i=>{const p=b.pieces.find(q=>q.id===i);return p?`${p.brick}@${p.pos}/${p.rot??0}`:JSON.stringify(i)};
if(bad)console.log(c.problems.slice(0,5),c.warnings.slice(0,5),'\noverlaps',a.overlaps.slice(0,9).map(o=>JSON.stringify(o).replace(/p\d+/g,say)).join(' '),'\nloose',a.loose.flat().map(say).join('  '));
process.exit(bad?1:0);
