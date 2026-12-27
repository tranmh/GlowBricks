// Which saved builds are not as in final/. The data folder is that of the repository, or GLOWBRICKS_DATA_DIR.
import {readFileSync,readdirSync} from 'fs';
const D=(process.env.GLOWBRICKS_DATA_DIR??new URL('../..',import.meta.url).pathname.replace(/\/$/,''))+'/builds/';const key=b=>JSON.stringify(b.pieces.map(p=>[p.id,p.brick,p.build,p.pos,p.rot??0,p.color?.toLowerCase(),p.glow??0,p.glowColor?.toLowerCase(),p.effect]));
export const differ=()=>readdirSync('final').filter(f=>{try{const a=JSON.parse(readFileSync(D+f)),b=JSON.parse(readFileSync('final/'+f));return a.name!==b.name||key(a)!==key(b)}catch{return true}});
if(process.argv[1].endsWith('check.mjs')){const l=differ();console.log('differ or missing',l.length,l.slice(0,5).join(' '))}
