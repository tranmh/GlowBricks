// Which saved builds are not as in final/
// GLOWBRICKS_DATA_DIR: the data folder of the server, if it is not that of this repository
import {readFileSync,readdirSync} from 'fs';import {fileURLToPath} from 'url';
const D=(process.env.GLOWBRICKS_DATA_DIR??fileURLToPath(new URL('../..',import.meta.url)))+'/builds/';const light=c=>typeof c==='string'?0x2000000+parseInt(c.slice(1),16):c;const key=b=>JSON.stringify(b.pieces.map(p=>[p.id,p.brick,p.build,p.pos,p.rot??0,p.color,light(p.glowColor),p.glow??0,p.effect]));
// The builds of this park: 'gorch-fock-' and one of the names that build.mjs gives (now, or before the change of format), and 'Gorch Fock: ' before the name. Nothing else that begins with gorch is touched.
const ID=/^gorch-fock-(((hull|(lower|middle|upper)-sails)-(bow|foremast|waist|mainmast|poop|stern)|(lower|middle|upper|top)-sails-\d)-(starboard|port)(-\d+)?|sea(-\d)?|foam-[1-4]|gull|dock-block)$/;
export const saved=()=>readdirSync(D).filter(f=>f.endsWith('.json')&&ID.test(f.slice(0,-5))).map(f=>JSON.parse(readFileSync(D+f))).filter(b=>b.name.startsWith('Gorch Fock: '));
export const differ=()=>readdirSync('final').filter(f=>{try{const a=JSON.parse(readFileSync(D+f)),b=JSON.parse(readFileSync('final/'+f));return a.name!==b.name||key(a)!==key(b)}catch{return true}});
if(process.argv[1].endsWith('check.mjs')){const l=differ(),mine=new Set(readdirSync('final')),old=saved().map(b=>b.id).filter(i=>!mine.has(i+'.json'));console.log('saved, but no longer made',old.length,old.join(' '));console.log('differ or missing',l.length,l.slice(0,5).join(' '));if(readdirSync('final').some(f=>!ID.test(f.slice(0,-5))))throw Error('a build that --replace would not find');if(process.argv[2]==='strict'&&(old.length||l.length))process.exit(1)}
