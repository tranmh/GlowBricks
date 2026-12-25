// node fps.mjs <url>: load time and frames per second while the story plays
import {createRequire} from 'module';const {chromium}=createRequire('/home/tranmh/work/GlowBricks/package.json')('playwright-core');
const b=await chromium.launch({executablePath:process.env.HOME+'/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome',args:['--use-gl=angle','--use-angle=gl-egl','--ignore-gpu-blocklist','--mute-audio']});
const p=await b.newPage({viewport:{width:1280,height:800}});p.on('pageerror',e=>console.log('PAGEERR',String(e).slice(0,200)));const t=Date.now();await p.goto(process.argv[2]+'?debug');
for(let i=0;i<100&&!await p.evaluate(()=>!!window.glowbricks?.client.stories.some(s=>s.id==='frankfurt-skyline'));i++)await p.waitForTimeout(100);
const {Client}=await import('/home/tranmh/work/GlowBricks/node_modules/@modelcontextprotocol/sdk/dist/esm/client/index.js'),{StreamableHTTPClientTransport}=await import('/home/tranmh/work/GlowBricks/node_modules/@modelcontextprotocol/sdk/dist/esm/client/streamableHttp.js');
const c=new Client({name:'fps',version:'1'});await c.connect(new StreamableHTTPClientTransport(new URL('mcp',process.argv[2])));
for(const scene of[0,2,3,13]){await c.callTool({name:'play',arguments:{kind:'story',id:'frankfurt-skyline',scene}});await p.waitForTimeout(4000);
 console.log('scene',scene+1,await p.evaluate(()=>new Promise(r=>{let n=0,l=performance.now(),s=l,m=0;const f=q=>{n++;m=Math.max(m,q-l);l=q;q-s>5000?r(`${(n/5).toFixed(1)} fps, longest ${m.toFixed(0)} ms, heap ${(performance.memory.usedJSHeapSize/1e6).toFixed(0)} MB`):requestAnimationFrame(f)};requestAnimationFrame(f)})))}
await p.screenshot({path:'shots/page.png'});await c.close();await b.close();
