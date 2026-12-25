// Which saved builds are not as in final/ of the current folder, and which are of this park but no longer made. Only reads.
// GLOWBRICKS_DATA_DIR: the data folder of the server, if it is not that of this repository
import {readFileSync,readdirSync} from 'fs';import {fileURLToPath} from 'url';
const D=(process.env.GLOWBRICKS_DATA_DIR??fileURLToPath(new URL('../..',import.meta.url)))+'/builds/';const light=c=>typeof c==='string'?0x2000000+parseInt(c.slice(1),16):c;const key=b=>JSON.stringify(b.pieces.map(p=>[p.id,p.brick,p.build,p.pos,p.rot??0,light(p.color),light(p.glowColor),p.glow??0,p.effect]));
// The ids that this park has or had, each with or without a number behind it. Not only the beginning "frankfurt-": another build may be called so, too.
const NAMES=['feld-[1-8]-[1-6]','feld-1-[34]-mit-dach','feld-1-3-mit-dach-und-zug','feld-2-3-mit-stra-enbahn','dach-des-hauptbahnhofs(-sud|-nord)?','antenne-europaturm',
 ...['europaturm','four','main-tower','messeturm','grand-tower','opernturm'].map(n=>'spitze-'+n),...['commerzbank-und-omniturm','ezb','tower-185-und-one','westend-und-trianon','one-und-tower-185','messeturm-und-westendgate','silberturm-und-skyper','marienturm-und-deutsche-bank','commerzbank-und-eurotower','main-tower-und-taunusturm','omniturm-und-four'].map(n=>'spitzen-'+n),
 'schiffe-auf-dem-main','ausflugsschiff','frachtschiff','ebbelwei-express','schneller-zug','flugzeug','bembel-ballon','ruderboot','feuerwerk-(gold|rot|blau)'].join('|');
const MINE=new RegExp(`^frankfurt-(${NAMES})(-\\d+)?$`);
export const mine=(id,name)=>MINE.test(id)&&name.startsWith('Frankfurt: ');
export const saved=()=>readdirSync(D).filter(f=>MINE.test(f.slice(0,-5))).map(f=>{const b=JSON.parse(readFileSync(D+f));return{id:b.id,name:b.name,parts:b.pieces.filter(p=>p.build).map(p=>p.build)}}).filter(b=>mine(b.id,b.name));
export const differ=()=>readdirSync('final').filter(f=>{try{const a=JSON.parse(readFileSync(D+f)),b=JSON.parse(readFileSync('final/'+f));return a.name!==b.name||key(a)!==key(b)}catch{return true}});
if(process.argv[1].endsWith('check.mjs')){const l=differ(),made=new Set(readdirSync('final')),old=saved().map(b=>b.id),gone=old.filter(i=>!made.has(i+'.json')),no=[...made].filter(f=>!MINE.test(f.slice(0,-5))),other=readdirSync(D).filter(f=>f.startsWith('frankfurt')&&!old.includes(f.slice(0,-5)));
 console.log('of this park and saved',old.length,'no longer made',gone.length,gone.join(' '));console.log('begin with frankfurt but are not of this park',other.length,other.join(' '));console.log('made, but not known as of this park',no.length,no.slice(0,5).join(' '));console.log('differ or missing',l.length,l.slice(0,5).join(' '));if(process.argv[2]==='strict'&&(l.length||gone.length||no.length))process.exit(1)}
