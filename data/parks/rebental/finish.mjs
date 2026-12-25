// ids as the server derives them from the names; checks everything with the engine; writes final/*.json
import {readFileSync,writeFileSync,mkdirSync,rmSync,existsSync} from 'fs';
const e=await import('/home/tranmh/work/GlowBricks/dist/engine/index.js');const {toId}=await import('/home/tranmh/work/GlowBricks/dist/server/store.js');
const ids=JSON.parse(readFileSync('out/order.json'));const all=ids.map(i=>JSON.parse(readFileSync(`out/builds/${i}.json`)));
const map=new Map();for(const b of all){if(b.id.endsWith('-platz'))b.name+=' (Platz)';const n=toId('build',b.name);if([...map.values()].includes(n))throw Error('twice '+n);if(existsSync('/home/tranmh/work/GlowBricks/data/builds/'+n+'.json'))console.log('exists already',n);map.set(b.id,n)}
for(const b of all){b.id=map.get(b.id);for(const p of b.pieces)if(p.build)p.build=map.get(p.build)}
const by=new Map(all.map(b=>[b.id,b]));const lib={brick:i=>e.BUILTIN.brick(i),build:i=>by.get(i)};
for(const b of all.slice(0,-1)){const c=e.checkBuild(b,lib);if(c.problems.length)console.log(b.id,c.problems)}
const root=all.at(-1);console.time('check');const c=e.checkBuild(root,lib);console.timeEnd('check');
console.log('bricks',c.analysis.pieces.length,'size',c.analysis.size,'depth',c.analysis.depth,'problems',c.problems,'warnings',c.warnings,'overlaps',c.analysis.overlaps.length);
rmSync('final',{recursive:true,force:true});mkdirSync('final');all.forEach((b,i)=>writeFileSync(`final/${String(i).padStart(3,'0')}.json`,JSON.stringify(b)));
console.log('files',all.length,'largest',Math.max(...all.map(b=>JSON.stringify(b).length)),'early steps',e.earlyPieces?e.earlyPieces(root,lib,c.analysis.grid).map(x=>x.step+':'+x.pieces.length).join(' '):'?');
