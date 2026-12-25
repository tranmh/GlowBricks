// flock ../.import.lock node import.mjs http://127.0.0.1:3841/   (all imports share one workbench). Saves what differs, then puts the workbench back.
// GLOWBRICKS_DATA_DIR must be the data folder of that server.
// With --replace after the address, it first deletes the story and all builds of this park that are there: parts of another cut would overlap with the new ones, and
// the server refuses to save them. Without it, only a run with the same cut, or the first one, comes through.
import {readFileSync} from 'fs';import {createRequire} from 'module';import {pathToFileURL} from 'url';
const q=createRequire(new URL('../../../package.json',import.meta.url)),imp=p=>import(pathToFileURL(q.resolve(p)));
const {Client}=await imp('@modelcontextprotocol/sdk/client/index.js'),{StreamableHTTPClientTransport}=await imp('@modelcontextprotocol/sdk/client/streamableHttp.js');
const c=new Client({name:'import',version:'1'});await c.connect(new StreamableHTTPClientTransport(new URL('mcp',process.argv[2])));
const call=async(name,args={})=>{const r=await c.callTool({name,arguments:args},undefined,{timeout:300000});if(r.isError)throw Error(name+': '+r.content[0].text.slice(0,500));return r.content[0].text};
const json=t=>JSON.parse(t.replace(/^[^{]*/,'').replace(/[^}]*$/,''));const before={};for(const k of['build','story']){const w=json(await call('get_'+k));let same=false;try{same=JSON.stringify(json(await call('get_'+k,{id:w.id})))===JSON.stringify(w)}catch{}before[k]=same?{id:w.id}:{[k]:w};console.log('open before',k,w.id,same?'saved':'with changes')}
const {differ,saved}=await import('./check.mjs');const t=Date.now();let n=0;
try{if(process.argv[3]==='--replace'&&differ().length){await call('delete_story',{id:'oper-von-sydney'}).catch(e=>console.log(e.message.slice(0,200)));const l=saved();for(const parts of[false,true])for(const b of l)if(!b.pieces[0].build===parts)await call('delete_build',{id:b.id});console.log('deleted',l.length,(Date.now()-t)/1e3)}
 for(let round=1;round<=4;round++){const all=differ().map(f=>JSON.parse(readFileSync('final/'+f))).sort((a,b)=>(a.pieces[0].build?1:0)-(b.pieces[0].build?1:0));console.log('round',round,'to save',all.length);if(!all.length)break;if(round===4)throw Error('still not as meant: '+all.length);
 for(const b of all){await call('open_build',{build:b});const r=await call('save_build',{name:b.name});if(!r.includes(b.id))throw Error(b.id+': '+r.slice(0,300));if(++n%100===0)console.log(n,(Date.now()-t)/1e3)}}
 const s=JSON.parse(readFileSync('story.json'));await call('open_story',{story:s});console.log((await call('save_story',{name:s.name})).slice(0,200))}
finally{for(const k of['build','story'])await call('open_'+k,before[k]).catch(e=>console.log('RESTORE',k,e.message))}
console.log('done',n,(Date.now()-t)/1e3);await c.close();
