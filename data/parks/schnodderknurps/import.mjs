// node import.mjs http://127.0.0.1:3841/   (after make.sh). Saves the builds that differ from final/, then puts the workbench back.
// ALL=1 saves every build again, for a server whose data folder is not that of the repository or GLOWBRICKS_DATA_DIR.
import {readFileSync,readdirSync} from 'fs';import {createRequire} from 'module';import {pathToFileURL} from 'url';import {differ} from './check.mjs';
const q=createRequire(import.meta.url),imp=p=>import(pathToFileURL(q.resolve(p)));
const {Client}=await imp('@modelcontextprotocol/sdk/client/index.js'),{StreamableHTTPClientTransport}=await imp('@modelcontextprotocol/sdk/client/streamableHttp.js');
const c=new Client({name:'import',version:'1'});await c.connect(new StreamableHTTPClientTransport(new URL('mcp',process.argv[2]??'http://127.0.0.1:3841/')));
const call=async(name,args={})=>{const r=await c.callTool({name,arguments:args},undefined,{timeout:300000});if(r.isError)throw Error(name+': '+r.content[0].text.slice(0,500));return r.content[0].text},json=t=>JSON.parse(t.replace(/^[^{]*/,'').replace(/[^}]*$/,''));
const open=json(await call('get_build'));let same=false;try{same=JSON.stringify(json(await call('get_build',{id:open.id})))===JSON.stringify(open)}catch{}console.log('open before',open.id,same?'saved':'with changes');
const root=JSON.parse(readFileSync('out.json')).id,files=process.env.ALL?readdirSync('final'):differ();console.log('to save',files.length);
// An older figure on the server would not fit together with the new parts, so it is one brick until all of them are there
const parts=files.some(f=>f!==root+'.json'),old=(await call('list_builds')).split('\n').some(l=>l.startsWith(root+':'));if(parts&&old&&!files.includes(root+'.json'))files.push(root+'.json');
try{if(parts&&old){const b=JSON.parse(readFileSync(`final/${root}.json`));await call('open_build',{build:{...b,pieces:[{id:'p1',brick:'block-1x1',pos:[0,0,0]}]}});await call('save_build',{name:b.name})}
 for(const b of files.map(f=>JSON.parse(readFileSync('final/'+f))).sort((a,b)=>(a.id===root)-(b.id===root))){await call('open_build',{build:b});const r=await call('save_build',{name:b.name});if(!r.includes(b.id))throw Error(b.id+': '+r.slice(0,300));console.log(r.split('\n')[0].slice(0,160))}}
finally{if(open.pieces.length||same)await call('open_build',same?{id:open.id}:{build:open}).catch(e=>console.log('RESTORE',e.message));else await call('open_build')}
console.log((await call('list_builds')).split('\n').filter(l=>l.startsWith(root)).join('\n').slice(0,900));await c.close();
