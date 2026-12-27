// pictures of scenes into shots/: node shots.mjs http://127.0.0.1:3877/ 0:8,2:6 [gpu]   (scene:second; second m: the middle)
import {createRequire} from 'module';import {writeFileSync,existsSync} from 'fs';import {execSync} from 'child_process';
const need=createRequire(import.meta.url);let chromium;const exe=process.env.GLOWBRICKS_CHROMIUM??process.env.HOME+'/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome',own=existsSync(exe);
if(own)({chromium}=need('playwright-core'));else({chromium}=need(execSync('npm root -g').toString().trim()+'/playwright'));
const ID='eiffelturm-1-100',list=process.argv[3].split(',').map(s=>s.split(':')),gpu=process.argv[4]==='gpu',W=+(process.env.W??1280),H=W*9/16;
const b=await chromium.launch({...(own?{executablePath:exe}:{}),args:gpu?['--use-gl=angle','--use-angle=gl-egl','--ignore-gpu-blocklist','--mute-audio']:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--mute-audio']});
const t0=Date.now(),page=await b.newPage({viewport:{width:480,height:300}});page.on('console',m=>m.type()==='error'&&console.log('ERR',m.text().slice(0,300)));page.on('pageerror',e=>console.log('PAGEERR',String(e).slice(0,300)));page.setDefaultTimeout(600000);
await page.goto(process.argv[2]+'?debug&quality=0');for(let i=0;i<300&&!await page.evaluate(id=>!!window.glowbricks?.client.stories.some(s=>s.id===id),ID);i++)await page.waitForTimeout(200);
await page.evaluate(()=>{window.glowbricks.client.forget=()=>{}});
for(const[scene,time]of list){const d=await page.evaluate(async([id,scene,time,W,H])=>{const{client,stage,sceneSeconds}=window.glowbricks;let item;for(let i=0;i<10&&(!item||await client.missingBricks('story',id,scene));i++)item=await client.load('story',id);if(await client.missingBricks('story',id,scene))throw Error('not loaded');const T=sceneSeconds(item.scenes[scene]),t=time==='m'?T/2:+time;
 const p=stage.picture({kind:'story',id,scene,time:t},W,H);const c=Object.assign(document.createElement('canvas'),{width:W,height:H});c.getContext('2d').putImageData(p,0,0);return c.toDataURL('image/jpeg',.9).split(',')[1]},[ID,+scene,time,W,H]);writeFileSync(`shots/s${scene}-${time}.jpg`,Buffer.from(d,'base64'));console.log('scene',scene,time,(Date.now()-t0)/1e3)}
await b.close();
