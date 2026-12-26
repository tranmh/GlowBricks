// Ids as the server derives them from the names; checks everything with the engine; writes final/<id>.json. In the current folder, after park.mjs.
import {readFileSync,writeFileSync,mkdirSync,rmSync} from 'fs';
const e=await import(new URL('../../../dist/engine/index.js',import.meta.url)),{toId}=await import(new URL('../../../dist/server/store.js',import.meta.url));
const ids=JSON.parse(readFileSync('out/order.json'));const all=ids.map(i=>JSON.parse(readFileSync(`out/builds/${i}.json`)));let wrong=0;
const map=new Map();for(const b of all){if(b.id.endsWith('-platz'))b.name+=' (Platz)';const n=toId('build',b.name);if([...map.values()].includes(n))throw Error('twice '+n);map.set(b.id,n)}
for(const b of all){b.id=map.get(b.id);for(const p of b.pieces)if(p.build)p.build=map.get(p.build)}
const by=new Map(all.map(b=>[b.id,b]));const lib={brick:i=>e.BUILTIN.brick(i),build:i=>by.get(i)};
for(const b of all.slice(0,-1)){const c=e.checkBuild(b,lib);if(c.problems.length){wrong++;console.log(b.id,c.problems)}}
const root=all.at(-1),c=e.checkBuild(root,lib);wrong+=c.problems.length+c.analysis.overlaps.length;
console.log('bricks',c.analysis.pieces.length,'size',c.analysis.size,'depth',c.analysis.depth,'problems',c.problems,'warnings',c.warnings,'overlaps',c.analysis.overlaps.length);
rmSync('final',{recursive:true,force:true});mkdirSync('final');for(const b of all)writeFileSync(`final/${b.id}.json`,JSON.stringify(b));
console.log('files',all.length,'largest',Math.max(...all.map(b=>JSON.stringify(b).length)),'steps held only later',e.earlyPieces(root,lib,c.analysis.grid).map(x=>x.step+':'+x.pieces.length).join(' '));
process.exit(wrong?1:0);
