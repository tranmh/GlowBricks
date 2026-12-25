// GLOWBRICKS_DATA_DIR=<data folder> node write.mjs [dry]   adds what is missing of final/ and story.json of the current folder straight to a data folder (README, "By hand"); never replaces a file
// that is there. For a server that does not run: it shows the files after its next start. Quicker than import.mjs, but nothing checks the builds.
import {isDeepStrictEqual} from 'util';import {readFileSync,writeFileSync,renameSync,readdirSync,existsSync,mkdirSync} from 'fs';
const D=process.env.GLOWBRICKS_DATA_DIR,DRY=process.argv[2]==='dry';if(!D)throw Error('GLOWBRICKS_DATA_DIR is missing');if(!DRY)for(const d of['builds','stories'])mkdirSync(D+'/'+d,{recursive:true});
const {differ}=await import('./check.mjs');const l=new Set(existsSync(D+'/builds')?differ():readdirSync('final'));let same=0,fresh=0;const other=[];
const put=(from,file,differs)=>{if(existsSync(file)){if(differs)other.push(file);else same++;return}fresh++;if(!DRY){writeFileSync(file+'.tmp',JSON.stringify(JSON.parse(readFileSync(from)),null,2)+'\n');renameSync(file+'.tmp',file)}};
for(const f of readdirSync('final'))put('final/'+f,D+'/builds/'+f,l.has(f));
const story=D+'/stories/frankfurt-skyline.json';put('story.json',story,existsSync(story)&&!isDeepStrictEqual(JSON.parse(readFileSync(story)),JSON.parse(readFileSync('story.json'))));
console.log(DRY?'dry:':'written:','as meant',same,'different, left alone',other.length,other.slice(0,3).join(' '),'new',fresh);
