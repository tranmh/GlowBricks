// checks the finished files with the engine: every build by checkBuild, and the whole figure for its number of bricks, overlaps and hold
import {readFileSync,readdirSync} from 'fs';
const e=await import('../../../dist/engine/index.js'),o=JSON.parse(readFileSync('out.json')),by=new Map(readdirSync('final').map(f=>JSON.parse(readFileSync('final/'+f))).map(b=>[b.id,b])),lib={brick:i=>e.BUILTIN.brick(i),build:i=>by.get(i)};
let bad=0;for(const id of[...o.parts,o.id]){const c=e.checkBuild(by.get(id),lib),a=c.analysis,whole=id===o.id;
 const wrong=c.problems.length||a.overlaps.length||a.limits.length||a.broken.length||a.loose.length||c.warnings.length||whole&&(a.count!==o.n||a.count!==+(process.env.TOTAL??10000)||String(a.size)!==String(o.size));if(wrong){bad++;console.log('BAD',JSON.stringify([c.problems,c.warnings]).slice(0,600))}
 console.log(whole?'WHOLE':'part',id,'bricks',a.count,'size',a.size.join('x'),'overlaps',a.overlaps.length,'loose',a.loose.length)}
console.log('builds',by.size,'bad',bad);process.exit(bad?1:0);
