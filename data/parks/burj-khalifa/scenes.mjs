// shared by both stories: puts sections at half scale and checks the story
import {readFileSync,writeFileSync,readdirSync} from 'fs';
const e=await import('/home/tranmh/work/GlowBricks/dist/engine/index.js');
export const o=JSON.parse(readFileSync('out.json'));export const K=.5;
export const slug=k=>k.toLowerCase().replaceAll(' ','-');
export const put=(k,deg,Z,id=slug(k))=>{const v=o[k],r=deg*Math.PI/180,cx=v.lo[0]+v.size[0]/2,cy=v.lo[1]+v.size[1]/2,c=Math.cos(r),s=Math.sin(r),f=q=>Math.round(q*1e4)/1e4;return{id,build:v.id,at:[f(K*(cx*c-cy*s)),f(K*(cx*s+cy*c)),f(K*v.lo[2]+Z)],scale:K,...(deg?{turn:deg}:{})}};
export const cam=(target,yaw,pitch,distance,to)=>({target,yaw,pitch,distance,...(to?{to}:{})});
export const S=(title,backdrop,lights,caption,duration,camera,actors,actions=[])=>({title,backdrop,lights,caption,duration,camera,actors,actions});
export function finish(id,name,description,scenes,F=1){const g=q=>Math.round(q*F*1e4)/1e4,v=l=>l.map(g),c=k=>{k.target=v(k.target);k.distance=g(k.distance);if(k.to){if(k.to.target)k.to.target=v(k.to.target);if(k.to.distance)k.to.distance=g(k.to.distance)}};
 for(const s of scenes){c(s.camera);for(const a of s.actors){a.at=v(a.at);a.scale=g(a.scale)}for(const a of s.actions)if(a.do==='move')a.to=v(a.to)}
 const story={id,name,description,scenes};const by=new Map(readdirSync('final').map(f=>JSON.parse(readFileSync('final/'+f))).map(b=>[b.id,b]));const lib={brick:i=>e.BUILTIN.brick(i),build:i=>by.get(i)};
 console.log(name,'problems',e.validateStory(story,lib));const n=new Map(Object.values(o).map(v=>[v.id,v.bricks]));for(const s of scenes)console.log(' ',s.title,s.actors.length,s.actors.reduce((t,a)=>t+n.get(a.build),0),e.sceneSeconds(s));writeFileSync('story.json',JSON.stringify(story))}
