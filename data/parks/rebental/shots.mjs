// Pictures of the park: node shots.mjs http://127.0.0.1:3841/ <folder> [0,3,...] [width]   views count from 0. The park has no story, so the pictures are of the build freizeitpark-rebental
// from the fixed cameras below. The scene for them is made in the page only; nothing is sent to the server. LAYER: layers per cell of what is shown (2 for the park in its old format).
import {writeFileSync,mkdirSync} from 'fs';
const {launch,openPage}=await import(new URL('../../../scripts/browser.mjs',import.meta.url));const [,,url,dir,list,W=1280]=process.argv,w=+W,h=Math.round(w*9/16),K=+(process.env.LAYER??2.5);mkdirSync(dir,{recursive:true});
// name, what the camera looks at (x, y from the front left corner and height above the underside, all in cells), yaw, pitch, distance, backdrop
const VIEWS=[['front left',[64,64,40],-35,24,250],['front right',[64,64,40],40,24,250],['back right',[64,64,40],140,28,250],['back left',[64,64,40],-140,28,250],['from above',[64,64,30],0,75,240],
 ['cut faces',[80,20,16],38,6,120],['wine cellar',[64,4,11],0,8,48],['crystal cave',[124,62,11],90,8,48],['gate',[64,9,37],-18,12,46],['village and carousel',[64,38,33],-25,32,60],['houses',[56,54,34],-15,16,44],
 ['clock tower',[65,56,42],-20,10,52],['lake and flume',[25,34,32],-30,30,62],['vineyard',[34,95,44],165,22,85],['windmill',[34,85,76],-15,8,80],['giant wheel',[62,70,50],-8,8,66],['wooden coaster',[100,95,40],30,26,84],
 ['steel coaster',[106,30,42],35,16,80],['swing tower',[21,18,36],-40,14,46],['drop tower',[75,85,66],150,8,100],['balloon',[16,50,48],-60,8,62],['railway',[90,4,31],20,18,40],['visitors',[64,27,30],0,50,30],['wood and flowers',[58,104,31],160,28,44],['night',[64,64,40],-35,24,250,'night']];
const GPU=['--use-gl=angle','--use-angle=gl-egl','--ignore-gpu-blocklist','--mute-audio'];const b=await launch(process.env.SOFTWARE?{}:{args:GPU});
const {page,errors}=await openPage(b,new URL('?debug&quality=0',url).href,{width:480,height:300,bypassCSP:true});page.setDefaultTimeout(300000);await page.waitForFunction("window.glowbricks?.client.status==='online'&&window.glowbricks.client.builds.length>0");
const story={id:'rebental-views',name:'views',scenes:VIEWS.map(([title,[x,y,z],yaw,pitch,distance,backdrop='day'])=>({title,backdrop,lights:backdrop==='night'?.3:1,caption:'',duration:5,camera:{target:[x-64,y-64,z*K],yaw,pitch,distance},actors:[{id:'park',build:'freizeitpark-rebental',at:[0,0,0]}],actions:[]}))};
await page.evaluate(async story=>{const{client}=window.glowbricks;client.forget=()=>{};await client.load('build','freizeitpark-rebental');client.fetched.story.set(story.id,{def:story})},story);
for(const s of list?list.split(',').map(Number):VIEWS.keys()){const t=Date.now();
 const d=await page.evaluate(async([scene,w,h,id])=>{const{client,stage}=window.glowbricks;for(let i=0;i<20&&await client.missingBricks('story',id,scene);i++)await client.load('build','freizeitpark-rebental');if(await client.missingBricks('story',id,scene))throw Error('not everything could be loaded');
  const p=stage.picture({kind:'story',id,scene,time:1},w*2,h*2),c=(w,h)=>Object.assign(document.createElement('canvas'),{width:w,height:h}),a=c(w*2,h*2),o=c(w,h);a.getContext('2d').putImageData(p,0,0);const g=o.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(a,0,0,w,h);return o.toDataURL('image/jpeg',.88).split(',')[1]},[s,w,h,story.id]);
 const f=`${dir}/${String(s+1).padStart(2,'0')}.jpg`;writeFileSync(f,Buffer.from(d,'base64'));console.log(f,VIEWS[s][0],(Date.now()-t)/1e3)}
if(errors.length)console.log('ERRORS',errors.join('\n'));await b.close();
