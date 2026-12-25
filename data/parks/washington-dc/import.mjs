// flock ../.import.lock node import.mjs http://127.0.0.1:3841/   Saves final/ and story.json through the MCP of the running server; only what differs.
import {readFileSync,writeFileSync} from 'fs';import {createRequire} from 'module';import {pathToFileURL} from 'url';
const q=createRequire('/home/tranmh/work/GlowBricks/package.json'),imp=p=>import(pathToFileURL(q.resolve(p)));
const {Client}=await imp('@modelcontextprotocol/sdk/client/index.js'),{StreamableHTTPClientTransport}=await imp('@modelcontextprotocol/sdk/client/streamableHttp.js');
const c=new Client({name:'import',version:'1'});await c.connect(new StreamableHTTPClientTransport(new URL('mcp',process.argv[2])));
const call=async(name,args={})=>{const r=await c.callTool({name,arguments:args});if(r.isError)throw Error(name+': '+r.content[0].text.slice(0,500));return r};
const get=async k=>JSON.parse((await call('get_'+k)).content[0].text.replace(/^[^{]*/,'').replace(/[^}]*$/,''));
const before={build:await get('build'),story:await get('story')};writeFileSync('workbench-before.json',JSON.stringify(before));console.log('open before',before.build.name,'|',before.story.name);
const {differ}=await import('./check.mjs');const t=Date.now();let n=0;
try{for(let round=1;round<=4;round++){const all=differ().map(f=>JSON.parse(readFileSync('final/'+f))).sort((a,b)=>(a.pieces[0].build?1:0)-(b.pieces[0].build?1:0));console.log('round',round,'to save',all.length);if(!all.length)break;if(round===4)throw Error('still not as meant: '+all.length);
 for(const b of all){await call('open_build',{build:b});const r=await call('save_build',{name:b.name});if(!r.content[0].text.includes(b.id))throw Error(b.id+': '+r.content[0].text.slice(0,300));if(++n%100===0)console.log(n,(Date.now()-t)/1e3)}}
 await call('open_story',{story:JSON.parse(readFileSync('story.json'))});console.log((await call('save_story',{name:'Washington DC'})).content[0].text.slice(0,300));
}finally{for(const k of['build','story'])await call('open_'+k,{[k]:before[k]}).catch(e=>console.log('not restored',k,e.message))}
console.log('done',n,(Date.now()-t)/1e3);await c.close();
