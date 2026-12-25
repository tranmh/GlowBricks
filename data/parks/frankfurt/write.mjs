// flock ../.import.lock node write.mjs   adds what is missing of final/ and story.json as the server would write it (README, "By hand"); never replaces a file that differs. A running server shows it after its next start. For so many builds import.mjs needs more memory than the server has.
import {readFileSync,writeFileSync,renameSync,readdirSync,existsSync} from 'fs';import {connect} from 'net';
const D='/home/tranmh/work/GlowBricks/data/',DRY=process.argv[2]==='dry';let same=0,other=[],fresh=0;
const put=(file,text)=>{if(existsSync(file)){if(readFileSync(file,'utf8')===text){same++;return}other.push(file);return}else fresh++;if(!DRY){writeFileSync(file+'.tmp',text);renameSync(file+'.tmp',file)}};
for(const f of readdirSync('final'))put(D+'builds/'+f,JSON.stringify(JSON.parse(readFileSync('final/'+f)),null,2)+'\n');
put(D+'stories/frankfurt-skyline.json',JSON.stringify(JSON.parse(readFileSync('story.json')),null,2)+'\n');
console.log(DRY?'dry:':'written:','identical',same,'different',other.length,other.slice(0,3).join(' '),'new',fresh);
