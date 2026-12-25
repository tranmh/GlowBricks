// Saves final/ and story.json through the MCP of a running server, which need not be restarted: node import.mjs http://127.0.0.1:3841/
import {readFileSync,writeFileSync,readdirSync} from 'fs';import {createRequire} from 'module';import {pathToFileURL} from 'url';
const q=createRequire('/home/tranmh/work/GlowBricks/package.json'),imp=p=>import(pathToFileURL(q.resolve(p)));
const {Client}=await imp('@modelcontextprotocol/sdk/client/index.js'),{StreamableHTTPClientTransport}=await imp('@modelcontextprotocol/sdk/client/streamableHttp.js');
const c=new Client({name:'import',version:'1'});await c.connect(new StreamableHTTPClientTransport(new URL('mcp',process.argv[2])));
const call=async(name,args={})=>{const r=await c.callTool({name,arguments:args});if(r.isError)throw Error(name+': '+r.content[0].text.slice(0,500));return r};
const json=r=>{const t=r.content[0].text;return JSON.parse(t.slice(t.indexOf('{'),t.lastIndexOf('}')+1))};
// what is on the workbench comes back afterwards, also if it has not been saved
const open=json(await call('get_build'));let same=false;try{same=JSON.stringify(json(await call('get_build',{id:open.id})))===JSON.stringify(open)}catch{}console.log('open before',open.id,open.name,open.pieces.length,same?'saved':'not saved');
const all=readdirSync('final').map(f=>JSON.parse(readFileSync('final/'+f))).sort((a,b)=>(a.pieces[0].build?1:0)-(b.pieces[0].build?1:0));
// others may use the same workbench: compare every file with what was meant, and save it again if it is another one
const norm=b=>JSON.stringify([b.name,b.pieces.map(p=>[p.id,p.brick??p.build,p.pos,p.rot??0,p.color,p.glow])]);const bad=()=>all.filter(b=>{try{return norm(JSON.parse(readFileSync('../../builds/'+b.id+'.json')))!==norm(b)}catch{return true}});
const t=Date.now();let n=0;for(const b of bad()){await call('open_build',{build:b});const r=await call('save_build',{name:b.name});if(!r.content[0].text.includes(b.id))throw Error(b.id+': '+r.content[0].text.slice(0,300));if(++n%100===0)console.log(n,(Date.now()-t)/1e3)}
for(let i=0;i<4;i++){const l=bad();console.log('not as meant',l.length);if(!l.length)break;for(const b of l){await call('open_build',{build:b});await call('save_build',{name:b.name})}}
if(open.pieces.length)await call('open_build',same?{id:open.id}:{build:open});
await call('open_story',{story:JSON.parse(readFileSync('story.json'))});console.log((await call('save_story',{name:'AIDA'})).content[0].text.slice(0,300));console.log('done',n,(Date.now()-t)/1e3);await c.close();
