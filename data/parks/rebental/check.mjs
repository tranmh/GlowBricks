// Which saved builds are not as in final/ of the current folder. This park has no story.
// GLOWBRICKS_DATA_DIR: the data folder of the server, if it is not that of this repository. node check.mjs [strict]
import {readFileSync,readdirSync,existsSync} from 'fs';import {fileURLToPath} from 'url';
const {toId}=await import(new URL('../../../dist/server/store.js',import.meta.url));
const D=(process.env.GLOWBRICKS_DATA_DIR??fileURLToPath(new URL('../..',import.meta.url)))+'/builds/';const light=c=>typeof c==='string'?0x2000000+parseInt(c.slice(1),16):c;
const key=b=>JSON.stringify([b.description??'',b.pieces.map(p=>[p.id,p.brick,p.build,p.pos,p.rot??0,p.color,p.accent,light(p.glowColor),p.glow??0,p.effect]),(b.steps??[]).map(s=>[s.title,s.pieces])]);
// Every build that this park makes or made before: its name, and its id as the server derives it. Only a build with one of these ids AND the name that goes with it belongs to the park.
const GROUND=358; // the first version had blocks of ground 1 to 358, this one has fewer
const NAMES=['Freizeitpark Rebental',...`Bahnwagen 1|Bahnwagen 2|Bahnwagen 3|Ballons|Baum 1|Baum 2|Baum 3|Baum 4|Baum 5|Besucher|Blumen 1|Blumen 2|Dampflok|Dorf|Eingang|Fachwerkhaus 1|Fachwerkhaus 2|Fachwerkhaus 3|Fachwerkhaus 4|Fachwerkhaus 5|Fachwerkhaus 6|Fachwerkhaus 7|Fachwerkhaus 8|Fallturm|Fallturm (Platz)|Heißluftballon 1|Heißluftballon 2|Heißluftballon 3|Holzachterbahn 1|Holzachterbahn 2|Holzachterbahn 3|Karussell|Keller|Kettenkarussell|Kettenkarussell (Platz)|Parkbahn|Parktor|See|Stahlachterbahn|Stahlachterbahn 1|Stahlachterbahn 2|Traubenrad|Uhrturm|Wald|Weinberg|Weinfass|Wildwasserbahn|Windmühle 1|Windmühle 2`.split('|').map(n=>'Rebental: '+n),...Array.from({length:GROUND},(_,i)=>'Rebental: Boden '+(i+1))];
export const IDS=new Map(NAMES.map(n=>[toId('build',n),n]));
export const saved=()=>[...IDS].filter(([id])=>existsSync(D+id+'.json')).map(([id])=>JSON.parse(readFileSync(D+id+'.json'))).filter(b=>b.name===IDS.get(b.id));
/** Ids that final/ needs, but that somebody else's build has. */
export const taken=()=>readdirSync('final').filter(f=>existsSync(D+f)&&JSON.parse(readFileSync(D+f)).name!==IDS.get(f.slice(0,-5)));
export const differ=()=>readdirSync('final').filter(f=>{try{const a=JSON.parse(readFileSync(D+f)),b=JSON.parse(readFileSync('final/'+f));return a.name!==b.name||key(a)!==key(b)}catch{return true}});
if(process.argv[1].endsWith('check.mjs')){const l=differ(),have=saved().map(b=>b.id),mine=new Set(readdirSync('final')),old=have.filter(i=>!mine.has(i+'.json'));console.log('saved builds of this park',have.length,'of',IDS.size,'ids it makes or made');console.log('saved, but no longer made',old.length,old.join(' '));console.log('differ or missing',l.length,l.slice(0,5).join(' '));
 for(const f of mine)if(IDS.get(f.slice(0,-5))!==JSON.parse(readFileSync('final/'+f)).name)throw Error('a build that --replace would not find: '+f);if(process.argv[2]==='strict'&&(old.length||l.length))process.exit(1)}
