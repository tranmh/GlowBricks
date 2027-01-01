// node import.mjs <work folder> [<data folder>]   saves final/*.json and story.json of build.mjs over the MCP server on stdio, which this
// starts itself (dist/server/index.js --stdio), and draws pictures into <work folder>/shots while that server runs. Builds and a story of
// the same names are replaced. The data folder is that of the repository unless given; GLOWBRICKS_PORT is the port of the page.
// SHOTS=0: no pictures. GLOWBRICKS_CHROMIUM: the browser for them.
import {readFileSync,readdirSync,writeFileSync,mkdirSync} from 'fs';import {createRequire} from 'module';import {pathToFileURL,fileURLToPath} from 'url';
const q=createRequire(new URL('../../../package.json',import.meta.url)),imp=p=>import(pathToFileURL(q.resolve(p)));
const {Client}=await imp('@modelcontextprotocol/sdk/client/index.js'),{StdioClientTransport}=await imp('@modelcontextprotocol/sdk/client/stdio.js');
const W=process.argv[2]??'.',root=fileURLToPath(new URL('../../..',import.meta.url));
const c=new Client({name:'happy-new-year',version:'1'});
await c.connect(new StdioClientTransport({command:'node',args:[root+'dist/server/index.js','--stdio'],env:{...process.env,GLOWBRICKS_DATA_DIR:process.argv[3]??root+'data'},stderr:'inherit'}));
const call=async(name,args={})=>{const r=await c.callTool({name,arguments:args},undefined,{timeout:600000});if(r.isError)throw Error(name+': '+r.content[0].text.slice(0,600));return r.content[0].text};
const t=Date.now();let n=0,last='';
for(const f of readdirSync(W+'/final').sort()){const b=JSON.parse(readFileSync(`${W}/final/${f}`));await call('open_build',{build:b});last=await call('save_build',{name:b.name});
 if(!last.includes(`the id ${b.id}.`))throw Error(b.id+': '+last.slice(0,400));if(/loose|overlap/i.test(last))console.log(b.id,'|',last.replace(/\s+/g,' ').slice(0,300));n++}
console.log('saved',n,'builds',(Date.now()-t)/1e3,'s\n'+last.slice(0,500));
const s=JSON.parse(readFileSync(W+'/story.json'));await call('open_story',{story:s});console.log((await call('save_story',{name:s.name})).slice(0,300));
const id=JSON.parse(readFileSync(`${W}/final/${readdirSync(W+'/final').sort().at(-1)}`)).id,url=(await call('get_viewer_url')).match(/https?:\/\/\S+/)[0];console.log(url);
if(process.env.SHOTS!=='0'){process.env.GLOWBRICKS_CHROMIUM??='/opt/pw-browsers/chromium';const {launch,openPage}=await import(new URL('../../../scripts/browser.mjs',import.meta.url));mkdirSync(W+'/shots',{recursive:true});
 const b=await launch(),{page,errors}=await openPage(b,new URL('?debug&quality=0',url).href,{width:480,height:300,bypassCSP:true});page.setDefaultTimeout(900000);
 await page.waitForFunction("window.glowbricks?.client.status==='online'&&window.glowbricks.client.builds.length>0");
 const shot=async(name,request,w=1600,h=1000)=>{const t=Date.now(),d=await page.evaluate(async([request,w,h])=>{const{client,stage}=window.glowbricks;client.forget=()=>{};
   for(let i=0;i<30;i++){await client.load(request.kind,request.id);if(!(await client.missingBricks(request.kind,request.id,request.scene)))break}
   const p=stage.picture(request,w,h),o=Object.assign(document.createElement('canvas'),{width:w,height:h});o.getContext('2d').putImageData(p,0,0);return o.toDataURL('image/jpeg',.9).split(',')[1]},[request,w,h]);
  writeFileSync(`${W}/shots/${name}.jpg`,Buffer.from(d,'base64'));console.log(name,(Date.now()-t)/1e3,'s')};
 await shot('front-dark',{kind:'build',id,angle:'front',lights:.08});await shot('iso-dark',{kind:'build',id,angle:'iso',lights:.08});await shot('iso-light',{kind:'build',id,angle:'iso',lights:.8});
 await shot('story-1',{kind:'story',id:s.id??id,scene:0,time:8});await shot('story-2',{kind:'story',id:s.id??id,scene:1,time:10});
 if(errors.length)console.log('ERRORS',errors.slice(0,5).join('\n'));await b.close()}
await c.close();
