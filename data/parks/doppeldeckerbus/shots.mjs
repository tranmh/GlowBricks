// pictures of the bus into shots/: node shots.mjs http://127.0.0.1:3841/ [names from VIEW, with commas] ; gallery writes the picture of the user gallery
import {createRequire} from 'module';import {writeFileSync,existsSync,mkdirSync} from 'fs';import {execSync} from 'child_process';
const need=createRequire(import.meta.url),exe=process.env.GLOWBRICKS_CHROMIUM??process.env.HOME+'/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome',own=existsSync(exe);
const {chromium}=own?need('playwright-core'):need(execSync('npm root -g').toString().trim()+'/playwright');
const ID='roter-doppeldeckerbus-1-10',VIEW={quarter:[38,12],side:[90,5],front:[0,5],rear:[180,8],'rear-quarter':[142,18],right:[-38,14],above:[40,62],dark:[38,12,.06],'side-dark':[90,5,.06],gallery:[]};
const list=(process.argv[3]??'quarter,side,front,rear,rear-quarter,right,above,dark,side-dark').split(','),W=+(process.env.W??1280),H=+(process.env.H??800);mkdirSync('shots',{recursive:true});
const b=await chromium.launch({...(own?{executablePath:exe}:{}),args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--mute-audio']}),page=await b.newPage({viewport:{width:480,height:300}});
page.on('console',m=>m.type()==='error'&&console.log('ERR',m.text().slice(0,300)));page.on('pageerror',e=>console.log('PAGEERR',String(e).slice(0,300)));page.setDefaultTimeout(600000);
await page.goto((process.argv[2]??'http://127.0.0.1:3841/')+'?debug&quality=0');for(let i=0;i<300&&!await page.evaluate(id=>!!window.glowbricks?.client.builds.some(s=>s.id===id),ID);i++)await page.waitForTimeout(200);
for(const name of list){const g=name==='gallery',[w,h]=g?[640,480]:[W,H];const d=await page.evaluate(async([id,v,w,h,g])=>{const{client,stage}=window.glowbricks;for(let i=0;i<10&&(!i||await client.missingBricks('build',id,0));i++)await client.load('build',id);if(await client.missingBricks('build',id,0))throw Error('not loaded');
 const canvas=(w,h)=>Object.assign(document.createElement('canvas'),{width:w,height:h}),k=g?2:1,full=canvas(w*k,h*k),out=canvas(w,h);const angle=g?'iso':'front',show=stage.studio.show,fit=show.fit; // the studio knows four angles; here it looks from any
 if(!g)show.fit=(_,m)=>fit.call(show,{yaw:v[0],pitch:v[1]},m*.8);let p;try{p=stage.picture({kind:'build',id,angle,...(v[2]?{lights:v[2]}:{})},w*k,h*k)}finally{delete show.fit}
 full.getContext('2d').putImageData(p,0,0);const c=out.getContext('2d');c.imageSmoothingQuality='high';c.drawImage(full,0,0,w,h);return out.toDataURL('image/jpeg',g?.84:.92).split(',')[1]},[ID,VIEW[name],w,h,g]);
 const file=g?`../../../docs/screenshots/user/builds/${ID}.jpg`:`shots/${name}.jpg`;writeFileSync(file,Buffer.from(d,'base64'));console.log(file)}
await b.close();
