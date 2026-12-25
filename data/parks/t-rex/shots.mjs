// Pictures of scenes: node shots.mjs http://127.0.0.1:3899/ 0:2,1:3 /folder
import {createRequire} from 'module';import {writeFileSync} from 'fs';
const {chromium}=createRequire('/home/tranmh/work/GlowBricks/package.json')('playwright-core');const[,,url,l,dir]=process.argv,list=l.split(',').map(s=>s.split(':').map(Number));
const b=await chromium.launch({executablePath:process.env.HOME+'/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome',args:['--use-gl=angle','--use-angle=gl-egl','--ignore-gpu-blocklist','--mute-audio']});
const t0=Date.now(),page=await b.newPage({viewport:{width:480,height:300}});page.on('console',m=>m.type()==='error'&&console.log('ERR',m.text().slice(0,300)));page.on('pageerror',e=>console.log('PAGEERR',String(e).slice(0,300)));page.setDefaultTimeout(100000);
await page.goto(url+'?debug&quality=0');for(let i=0;i<200&&!await page.evaluate(()=>!!window.glowbricks?.client.stories.some(s=>s.id==='t-rex'));i++)await page.waitForTimeout(100);
for(const[scene,time]of list){const d=await page.evaluate(async([scene,time])=>{const{client,stage}=window.glowbricks;if(client.load)await client.load('story','t-rex');const p=stage.picture({kind:'story',id:'t-rex',scene,time},1280,720);const c=Object.assign(document.createElement('canvas'),{width:1280,height:720});c.getContext('2d').putImageData(p,0,0);return c.toDataURL('image/jpeg',.9).split(',')[1]},[scene,time]);writeFileSync(`${dir}/s${scene}-${time}.jpg`,Buffer.from(d,'base64'));console.log('scene',scene,time,(Date.now()-t0)/1e3)}
await b.close();
