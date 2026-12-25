// Run as: flock ../.import.lock node import.mjs URL (all imports share one workbench). Saves only what differs.
// Saves final/ and story.json through the MCP of a running server, which need not be restarted: node import.mjs http://127.0.0.1:3841/
import {readFileSync,readdirSync,existsSync} from 'fs';import {createRequire} from 'module';import {pathToFileURL} from 'url';
const q=createRequire('/home/tranmh/work/GlowBricks/package.json'),imp=p=>import(pathToFileURL(q.resolve(p)));
const {Client}=await imp('@modelcontextprotocol/sdk/client/index.js'),{StreamableHTTPClientTransport}=await imp('@modelcontextprotocol/sdk/client/streamableHttp.js');
const c=new Client({name:'import',version:'1'});await c.connect(new StreamableHTTPClientTransport(new URL('mcp',process.argv[2])));
const call=async(name,args={})=>{const r=await c.callTool({name,arguments:args});if(r.isError)throw Error(name+': '+r.content[0].text.slice(0,500));return r};
const before={build:JSON.parse((await call('get_build')).content[0].text.replace(/^[^{]*/,'').replace(/[^}]*$/,'')).id,story:JSON.parse((await call('get_story')).content[0].text.replace(/^[^{]*/,'').replace(/[^}]*$/,'')).id};console.log('open before',before);
const {differ}=await import('./check.mjs');const t=Date.now();let n=0;
for(let round=1;round<=4;round++){const all=differ().map(f=>JSON.parse(readFileSync('final/'+f))).sort((a,b)=>(a.pieces[0].build?1:0)-(b.pieces[0].build?1:0));console.log('round',round,'to save',all.length);if(!all.length)break;if(round===4)throw Error('still not as meant: '+all.length);
 // a parent that is there already would refuse its parts one by one: away with it, it is saved again after them
 const parts=new Set(all.map(b=>b.id));for(const p of readdirSync('final').map(f=>JSON.parse(readFileSync('final/'+f))))if(p.pieces[0].build&&p.pieces.some(x=>parts.has(x.build))&&existsSync('../../builds/'+p.id+'.json')){await call('delete_build',{id:p.id});if(!parts.has(p.id))all.push(p)}
 for(const b of all){await call('open_build',{build:b});const r=await call('save_build',{name:b.name});if(!r.content[0].text.includes(b.id))throw Error(b.id+': '+r.content[0].text.slice(0,300));if(++n%100===0)console.log(n,(Date.now()-t)/1e3)}}
await call('open_build',{id:process.argv[3]??before.build});
await call('open_story',{story:JSON.parse(readFileSync('story.json'))});console.log((await call('save_story',{name:'T-Rex'})).content[0].text.slice(0,300));console.log('done',n,(Date.now()-t)/1e3);await c.close();
