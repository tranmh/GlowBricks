// flock ../.import.lock node import.mjs http://127.0.0.1:3841/ [--replace]   (all imports share one workbench). Saves what differs from final/ and story.json of the current folder, then puts the workbench back.
// GLOWBRICKS_DATA_DIR must be the data folder of that server. ALL=1 saves every build again, for a server that does not know the files yet.
// --replace first deletes the story der-spanische-bahnhof and all builds of this park that are there (check.mjs says which those are): parts of another cut would overlap with
// the new ones, and the server refuses to save them. Without it, only a run with the same cut, or the first one, comes through.
import {readFileSync,readdirSync,existsSync} from 'fs';import {createRequire} from 'module';import {pathToFileURL,fileURLToPath} from 'url';
const q=createRequire(new URL('../../../package.json',import.meta.url)),imp=p=>import(pathToFileURL(q.resolve(p)));
const {Client}=await imp('@modelcontextprotocol/sdk/client/index.js'),{StreamableHTTPClientTransport}=await imp('@modelcontextprotocol/sdk/client/streamableHttp.js');
const c=new Client({name:'import',version:'1'});await c.connect(new StreamableHTTPClientTransport(new URL('mcp',process.argv[2])));
// comparing all files takes longer than the server keeps an unused connection: then the first call afterwards has to be sent again
const send=p=>c.callTool(p,undefined,{timeout:300000}),again=e=>/fetch failed|socket|ECONNRESET/i.test(e.message+e.cause?.code);
const call=async(name,args={})=>{const p={name,arguments:args},r=await send(p).catch(e=>{if(!again(e))throw e;return send(p)});if(r.isError)throw Error(name+': '+r.content[0].text.slice(0,500));return r.content[0].text};
const json=t=>JSON.parse(t.replace(/^[^{]*/,'').replace(/[^}]*$/,''));const before={};for(const k of['build','story']){const w=json(await call('get_'+k));let same=false;try{same=JSON.stringify(json(await call('get_'+k,{id:w.id})))===JSON.stringify(w)}catch{}before[k]=same?{id:w.id}:{[k]:w};console.log('open before',k,w.id,same?'saved':'with changes')}
const {differ,saved}=await import('./check.mjs');const t=Date.now();let n=0;
const inner=b=>b.pieces.filter(p=>p.build).map(p=>p.build);const depth=(b,m)=>1+Math.max(0,...inner(b).map(i=>m.has(i)?depth(m.get(i),m):0)); // parts before what is made of them
// The server makes the id of a new build from its name: to be independent of what it does with ó, it is saved as "Estacion: ...", then gets its name. One that is there already must first give its name back, or the new one would get another id
const plain=n=>n.replace('Estación','Estacion'),rename=async name=>{await call('edit_build',{ops:[{op:'set',name}]});return call('save_build')};
const save=async b=>{const D=process.env.GLOWBRICKS_DATA_DIR??fileURLToPath(new URL('../..',import.meta.url));if(existsSync(D+'/builds/'+b.id+'.json')){await call('open_build',{id:b.id});await rename(plain(b.name))}
 await call('open_build',{build:{...b,name:plain(b.name)}});const r=await call('save_build',{name:plain(b.name)});if(!r.includes(`the id ${b.id}.`))return r;return rename(b.name)};
try{if(process.argv[3]==='--replace'&&(differ().length||saved().some(b=>!existsSync('final/'+b.id+'.json')))){const l=saved(),ids=new Set(l.map(b=>b.id)),D=process.env.GLOWBRICKS_DATA_DIR??fileURLToPath(new URL('../..',import.meta.url));
  // what is used elsewhere cannot be deleted: find that out before anything is gone
  const uses=(dir,own)=>!existsSync(D+'/'+dir)?[]:readdirSync(D+'/'+dir).filter(f=>f.endsWith('.json')&&!own(f.slice(0,-5))).filter(f=>[...readFileSync(D+'/'+dir+'/'+f,'utf8').matchAll(/"build": ?"(estacion-[^"]*)"/g)].some(x=>ids.has(x[1]))).map(f=>dir+'/'+f);
  const by=[...uses('stories',i=>i==='der-spanische-bahnhof'),...uses('builds',i=>ids.has(i))];if(by.length)throw Error('Nothing deleted: builds of this park are used in '+by.join(' '));
  const taken=readdirSync('final').filter(f=>!ids.has(f.slice(0,-5))&&existsSync(D+'/builds/'+f));if(taken.length)throw Error('Nothing deleted: other builds have these ids: '+taken.join(' '));
  await call('open_story');await call('open_build'); // an open story holds its builds, too
  await call('delete_story',{id:'der-spanische-bahnhof'}).catch(e=>console.log(e.message.slice(0,200)));const m=new Map(l.map(b=>[b.id,b]));l.sort((a,b)=>depth(m.get(b.id),m)-depth(m.get(a.id),m));for(const b of l){await call('delete_build',{id:b.id});if(++n%1000===0)console.log('deleted',n,(Date.now()-t)/1e3)}console.log('deleted',l.length,(Date.now()-t)/1e3);n=0}
 for(let round=1;round<=4;round++){const all=(process.env.ALL&&round===1?readdirSync('final'):differ()).map(f=>{const b=JSON.parse(readFileSync('final/'+f));return{f,id:b.id,pieces:b.pieces.filter(p=>p.build)}}),m=new Map(all.map(b=>[b.id,b]));all.sort((a,b)=>depth(a,m)-depth(b,m));console.log('round',round,'to save',all.length);if(!all.length)break;if(round===4)throw Error('still not as meant: '+all.length);
 for(const{f}of all){const b=JSON.parse(readFileSync('final/'+f)),r=await save(b);if(!r.includes(`the id ${b.id}.`))throw Error(b.id+': '+r.slice(0,300));if(++n%500===0)console.log(n,(Date.now()-t)/1e3)}}
 const s=JSON.parse(readFileSync('story.json')); // the server makes the id of a new story from its name
 await call('open_story',{story:s});const r=await call('save_story',{name:s.name});if(!r.includes(s.id))throw Error('another id: '+r.slice(0,300));console.log(r.slice(0,200))}
finally{for(const k of['build','story'])await call('open_'+k,before[k]).catch(e=>console.log('RESTORE',k,e.message))}
console.log('done',n,(Date.now()-t)/1e3);await c.close();
