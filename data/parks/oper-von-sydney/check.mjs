// Which saved builds are not as in final/
// GLOWBRICKS_DATA_DIR: the data folder of the server, if it is not that of this repository
import {readFileSync,readdirSync} from 'fs';import {fileURLToPath} from 'url';
const D=(process.env.GLOWBRICKS_DATA_DIR??fileURLToPath(new URL('../..',import.meta.url)))+'/builds/';const light=c=>typeof c==='string'?0x2000000+parseInt(c.slice(1),16):c;const key=b=>JSON.stringify(b.pieces.map(p=>[p.id,p.brick,p.build,p.pos,p.rot??0,p.color,light(p.glowColor),p.glow??0,p.effect]));
export const saved=()=>readdirSync(D).filter(f=>f.startsWith('oper-von-sydney-')).map(f=>JSON.parse(readFileSync(D+f)));
export const differ=()=>readdirSync('final').filter(f=>{try{const a=JSON.parse(readFileSync(D+f)),b=JSON.parse(readFileSync('final/'+f));return a.name!==b.name||key(a)!==key(b)}catch{return true}});
if(process.argv[1].endsWith('check.mjs')){const l=differ(),mine=new Set(readdirSync('final')),old=saved().map(b=>b.id).filter(i=>!mine.has(i+'.json'));console.log('saved, but no longer made',old.length,old.join(' '));console.log('differ or missing',l.length,l.slice(0,5).join(' '))}
