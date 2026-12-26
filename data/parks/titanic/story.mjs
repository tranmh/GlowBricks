import {readFileSync,writeFileSync,readdirSync} from 'fs';
// out.json, final/ -> story.json, checked by the engine. z in layers of 0.4 of a cell
const e=await import(new URL('../../../dist/engine/index.js',import.meta.url));const o=JSON.parse(readFileSync('out.json'));
const WL=81.5,SEA=17.5,Z=5; // waterline, and the top of the sea, in layers; without the sea the ship stands a little above the ground
const ship=(dz,f=()=>true)=>Object.entries(o).filter(([k,v])=>v.lo&&f(k)).map(([k,v])=>({id:k.toLowerCase().replaceAll(' ','-'),build:v.id,at:[v.lo[0]+v.size[0]/2,v.lo[1]+v.size[1]/2,v.lo[2]+dz]}));
const aerial=dz=>[0,1,2,3,4].map(i=>({id:'aerial-'+(i+1),build:o.aerial.id,at:[-222+i*112,.5,dz+500]}));
// afloat: the water is the ground. A tile of the sea is 128 cells wide and drawn 9.625 times as large; its layer is then as thick, so it hangs below its top
const sea=()=>[-1,1].flatMap(a=>[-1,1].map(b=>({id:`sea-${a>0?'e':'w'}${b>0?'n':'s'}`,build:o.sea.id,at:[a*616,b*616,SEA-9.625],scale:9.625})));
const foam=()=>['bow foam','stern foam'].map(k=>({id:k.replace(' ','-'),build:o[k].id,at:[o[k].mid[0],o[k].mid[1],SEA+.1]}));
const FX=[50,19.5,-11];const smoke=()=>FX.map((x,i)=>({id:'smoke-'+(i+1),build:o.smoke.id,at:[(x-3.7)*3-19*2.2,0,(255+[2,4,3][i])*1.25],scale:[2.2,2.5,2.3][i]}));
const D=SEA-WL;const sailing=()=>[...ship(D),...aerial(D),...sea(),...foam(),...smoke()];
// the heights of the cameras are written in half cells
const up=([x,y,z])=>[x,y,z*1.25],cam=(target,yaw,pitch,distance,to)=>({target:up(target),yaw,pitch,distance,...(to?{to:{...to,...(to.target?{target:up(to.target)}:{})}}:{})});
const S=(title,backdrop,lights,caption,duration,camera,actors,actions=[])=>({title,backdrop,lights,caption,duration,camera,actors,actions});
const dock=(f)=>[...ship(Z,f),...aerial(Z)];const half=()=>dock(k=>!k.endsWith('starboard'));
export const scenes=[
 S('RMS Titanic','day',1,'This is the Titanic, made of 970,000 bricks. In 1912 she was the largest ship in the world: 269 metres long!',14,cam([40,0,90],38,11,980,{target:[25,0,90],yaw:14,pitch:9,distance:1000}),sailing()),
 S('The bow','day',1,'Up here is her name. A sailor in the crow\'s nest on the mast looks out over the sea.',13,cam([300,0,60],42,8,250,{target:[290,0,75],yaw:66,distance:300}),sailing()),
 S('On the boat deck','day',1,'The passengers go for a walk under the four big funnels. The fourth one was mostly there for fresh air.',14,cam([90,-10,125],-28,24,230,{target:[-60,-10,125],yaw:-20}),sailing()),
 S('Three propellers','day',1,'In the dock we can see what is under water: three propellers, taller than a house, and the rudder.',13,cam([-365,0,60],-62,2,150,{target:[-365,0,95],yaw:-72,pitch:5,distance:230}),dock()),
 S('Cut open','day',1,'Now one half is gone, and we can look inside. There are cabins on every deck, and even a swimming pool.',15,cam([0,0,185],0,6,930,{target:[40,0,150],yaw:10,distance:600}),half()),
 S('Fire below','night',.8,'Deep down, men shovel coal into the boilers day and night. The steam drives engines as high as a house.',15,cam([120,0,45],8,5,150,{target:[-80,0,50],yaw:-6,distance:170}),half()),
 S('The grand staircase','night',.9,'Under a dome of glass, the grand staircase leads down from deck to deck. Next to it are the finest rooms.',15,cam([104,0,140],0,4,105,{target:[20,0,125],yaw:6,distance:125}),half()),
 S('Lights out','night',.12,'At night hundreds of windows shine over the dark sea.',13,cam([-20,0,100],-24,7,930,{target:[0,0,100],yaw:8,distance:1000}),sailing()),
 S('The iceberg','night',.45,'On her first voyage she hit an iceberg and sank, and many people died. Since then every ship must carry lifeboats for everyone.',16,cam([300,-20,80],48,11,800,{target:[340,-30,80],yaw:56,distance:720}),[...sailing(),{id:'iceberg',build:o.iceberg.id,at:[590,-150,SEA-2.5],scale:4.2}]),
 S('We remember her','sunset',.95,'She is still remembered all over the world. Here you can visit her whenever you like.',13,cam([-30,0,110],-30,12,980,{target:[0,0,110],yaw:-8,pitch:8,distance:1000}),sailing()),
];
const story={id:'titanic',name:'Titanic',description:'The famous ship of 1912, made of 970,000 bricks, 807 cells long, inside and outside.',scenes};
const by=new Map(readdirSync('final').map(f=>JSON.parse(readFileSync('final/'+f))).map(b=>[b.id,b]));const lib={brick:i=>e.BUILTIN.brick(i),build:i=>by.get(i)};const bad=e.validateStory(story,lib);console.log('problems',JSON.stringify(bad));if(bad.length)process.exitCode=1;
const n=new Map(Object.values(o).map(v=>[v.id,v.n]));for(const s of scenes)console.log(s.title,s.actors.length,s.actors.reduce((t,a)=>t+n.get(a.build),0),e.sceneSeconds(s));writeFileSync('story.json',JSON.stringify(story));
