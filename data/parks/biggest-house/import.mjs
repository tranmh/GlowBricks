// Saves final/ and story.json through the MCP of a running server, which need not be restarted: node import.mjs http://127.0.0.1:3841/
import {readFileSync,readdirSync} from 'fs';import {createRequire} from 'module';import {pathToFileURL} from 'url';
const q=createRequire('/home/tranmh/work/GlowBricks/package.json'),imp=p=>import(pathToFileURL(q.resolve(p)));
const {Client}=await imp('@modelcontextprotocol/sdk/client/index.js'),{StreamableHTTPClientTransport}=await imp('@modelcontextprotocol/sdk/client/streamableHttp.js');
const c=new Client({name:'import',version:'1'});await c.connect(new StreamableHTTPClientTransport(new URL('mcp',process.argv[2])));
const call=async(name,args={})=>{const r=await c.callTool({name,arguments:args});if(r.isError)throw Error(name+': '+r.content[0].text.slice(0,500));return r};
const before={build:JSON.parse((await call('get_build')).content[0].text.replace(/^[^{]*/,'').replace(/[^}]*$/,'')).id,story:JSON.parse((await call('get_story')).content[0].text.replace(/^[^{]*/,'').replace(/[^}]*$/,'')).id};console.log('open before',before);
const all=readdirSync('final').map(f=>JSON.parse(readFileSync('final/'+f))).sort((a,b)=>(a.pieces[0].build?1:0)-(b.pieces[0].build?1:0));
const t=Date.now();let n=0;for(const b of all){await call('open_build',{build:b});const r=await call('save_build',{name:b.name});if(!r.content[0].text.includes(b.id))throw Error(b.id+': '+r.content[0].text.slice(0,300));if(++n%100===0)console.log(n,(Date.now()-t)/1e3)}
if(before.build!=='unsaved')await call('open_build',{id:before.build});
await call('open_story',{story:JSON.parse(readFileSync('story.json'))});console.log((await call('save_story',{name:'The biggest house in the world'})).content[0].text.slice(0,300));console.log('done',n,(Date.now()-t)/1e3);await c.close();
