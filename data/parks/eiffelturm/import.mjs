// node import.mjs http://127.0.0.1:3841/   (after make.sh). Saves the tower and its own bricks where the server has them not or otherwise,
// then puts the workbench back.
// At the end it reads everything from the server and compares it with final/.
import {readFileSync} from 'fs';import {createRequire} from 'module';import {pathToFileURL} from 'url';
const q=createRequire(import.meta.url),imp=p=>import(pathToFileURL(q.resolve(p)));
const {Client}=await imp('@modelcontextprotocol/sdk/client/index.js'),{StreamableHTTPClientTransport}=await imp('@modelcontextprotocol/sdk/client/streamableHttp.js');
const c=new Client({name:'import',version:'1'});await c.connect(new StreamableHTTPClientTransport(new URL('mcp',process.argv[2]??'http://127.0.0.1:3841/')));
const call=async(name,args={})=>{const r=await c.callTool({name,arguments:args},undefined,{timeout:300000});if(r.isError)throw Error(name+': '+r.content[0].text.slice(0,500));return r.content[0].text},json=t=>JSON.parse(t.replace(/^[^{]*/,'').replace(/[^}]*$/,''));
const o=JSON.parse(readFileSync('out.json')),read=f=>JSON.parse(readFileSync(`final/${f}.json`)),items=[...o.bricks.map(i=>['brick',read('brick-'+i)]),['build',read(o.id)]]; // the bricks first
const look=p=>[p.id,p.brick??p.kind,p.pos,p.size,p.rot??0,p.color?.toLowerCase(),p.accent?.toLowerCase(),p.glow??0,p.glowColor?.toLowerCase(),p.effect,p.studs??true],key=b=>JSON.stringify([b.name,b.description,b.size,b.color,b.accent,(b.pieces??b.parts).map(look)]);
const isSaved=async([kind,b])=>{try{return key(json(await call('get_'+kind,{id:b.id})))===key(b)}catch{return false}};
for(const item of items){const[kind,b]=item;if(await isSaved(item)){console.log(b.id,'is there already');continue}
 const open=json(await call('get_'+kind));let same=false;try{same=JSON.stringify(json(await call('get_'+kind,{id:open.id})))===JSON.stringify(open)}catch{}
 console.log('open before',open.id,same?'saved':'with changes');
 try{await call('open_'+kind,{[kind]:b});const r=await call('save_'+kind,{name:b.name});if(!r.includes(b.id))throw Error(r.slice(0,300));console.log(r.split('\n')[0].slice(0,160))}
 finally{if((open.pieces??open.parts).length||same)await call('open_'+kind,same?{id:open.id}:{[kind]:open}).catch(e=>console.log('RESTORE',e.message));else await call('open_'+kind)}
}
let bad=0;for(const item of items)if(!await isSaved(item)){bad++;console.log('DIFFERS',item[1].id)}
console.log(bad?'NOT as in final/':'everything saved is as in final/');await c.close();process.exit(bad?1:0);
