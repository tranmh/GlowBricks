// Pictures of scenes: node shots.mjs http://127.0.0.1:3841/ <folder> [0,1:9.5,...] [width]   scenes count from 0, the time is the middle of the scene if none is given; STORY: another story, TALL=1: upright, in the shape of the photo
import {writeFileSync,mkdirSync} from 'fs';
const {launch,openPage}=await import(new URL('../../../scripts/browser.mjs',import.meta.url));const [,,url,dir,list,W=1280]=process.argv,w=+W,ID=process.env.STORY??'frohe-weihnachten',h=Math.round(w*(process.env.TALL?1448/1086:9/16));mkdirSync(dir,{recursive:true});
const GPU=['--use-gl=angle','--use-angle=gl-egl','--ignore-gpu-blocklist','--mute-audio'];const b=await launch(process.env.SOFTWARE?{}:{args:GPU});
const {page,errors}=await openPage(b,new URL('?debug&quality=0',url).href,{width:480,height:300,bypassCSP:true});page.setDefaultTimeout(300000);await page.waitForFunction("window.glowbricks?.client.status==='online'&&window.glowbricks.client.builds.length>0");
const n=await page.evaluate(async id=>{const{client}=window.glowbricks;client.forget=()=>{};return(await client.load('story',id)).scenes.length},ID);
for(const s of list?list.split(','):[...Array(n).keys()].map(String)){const[scene,time]=s.split(':').map(Number),t=Date.now();
 const d=await page.evaluate(async([scene,time,w,h,id])=>{const{client,stage,sceneSeconds}=window.glowbricks;let item;for(let i=0;i<20&&(!item||await client.missingBricks('story',id,scene));i++)item=await client.load('story',id);if(await client.missingBricks('story',id,scene))throw Error('not everything could be loaded');
  const p=stage.picture({kind:'story',id,scene,time:time??sceneSeconds(item.scenes[scene])/2},w*2,h*2),c=(w,h)=>Object.assign(document.createElement('canvas'),{width:w,height:h}),a=c(w*2,h*2),o=c(w,h);a.getContext('2d').putImageData(p,0,0);const g=o.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(a,0,0,w,h);return o.toDataURL('image/jpeg',.88).split(',')[1]},[scene,time,w,h,ID]);
 const f=`${dir}/${String(scene+1).padStart(2,'0')}${time===undefined?'':'-'+time}.jpg`;writeFileSync(f,Buffer.from(d,'base64'));console.log(f,(Date.now()-t)/1e3)}
if(errors.length)console.log('ERRORS',errors.join('\n'));await b.close();
