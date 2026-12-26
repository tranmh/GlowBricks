// out.json, final/ -> story.json, checked by the engine. z in layers of 0.4 of a cell
import {readFileSync,writeFileSync,readdirSync} from 'fs';
const e=await import(new URL('../../../dist/engine/index.js',import.meta.url));const o=JSON.parse(readFileSync('out.json'));const CY=108,Z=4;
const church=(f=()=>true)=>Object.entries(o).filter(([k,v])=>v.lo&&f(k)).map(([k,v])=>({id:k.toLowerCase().replaceAll(' ','-'),build:v.id,at:[v.lo[0]+v.size[0]/2,v.lo[1]+v.size[1]/2-CY,v.lo[2]+Z]}));
const T=[[-125,-62],[-143,-48],[-118,-40],[-124,98],[-141,112],[-126,132],[-145,146],[-143,-76],[104,-66],[132,-60],[150,-44],[106,-46],[104,98],[128,104],[150,118],[104,122],[126,142],[148,146],[-108,150]];
const place=()=>[{id:'square',build:o.square.id,at:[0,100-CY,0],scale:4},...T.map(([x,y],i)=>({id:'tree-'+(i+1),build:o[i%3?'Tree A':'Tree B'].id,at:[x,y,Z],scale:[1.5,1.9,1.7,2.1][i%4],turn:i*47%360}))];
// the cameras are written in half cells; the square stays 4 layers thick, so only what is above it is turned into layers
const up=([x,y,z])=>[x,y,Math.round((Z+(z-Z)*1.25)*100)/100],cam=(target,yaw,pitch,distance,to)=>({target:up(target),yaw,pitch,distance,...(to?{to:{...to,...(to.target?{target:up(to.target)}:{})}}:{})});const all=()=>[...church(),...place()];const S=(title,backdrop,lights,caption,duration,camera,actors=all())=>({title,backdrop,lights,caption,duration,camera,actors,actions:[]});
const scenes=[
 S('Sagrada Família','day',1,'This is the Sagrada Família in Barcelona, made of 980,000 bricks. It has 18 towers.',13,cam([0,0,285],36,10,900,{yaw:64,distance:860})),
 S('The Nativity side','sunset',1,'On this side the stone seems to grow like a plant. A green tree with white doves stands between the towers.',13,cam([40,20,215],58,8,520,{target:[55,24,135],yaw:94,pitch:7,distance:390})),
 S('The Passion side','day',.95,'The other side is plain and sharp. Its leaning columns look like bones.',12,cam([-40,20,215],-56,8,520,{target:[-55,24,75],yaw:-98,pitch:7,distance:270})),
 S('Up to the top','sunset',.9,'The tallest tower carries a shining cross. The real one is 172 and a half metres high!',13,cam([0,15,420],-30,10,420,{target:[0,20,560],yaw:35,pitch:8,distance:330})),
 S('Cut open','day',.9,'Now one half is gone, and we can look inside. The columns stand there like the trees of a forest.',14,cam([-8,0,110],62,14,430,{target:[-12,0,62],yaw:92,pitch:8,distance:285}),[...church(k=>!k.endsWith('east')),...place().slice(0,9)]),
 S('A forest of stone','night',.75,'The sun paints the hall: blue and green in the morning, red and orange in the evening.',14,cam([0,58,92],0,-15,124,{target:[0,62,110],pitch:-19,distance:112})),
 S('Lights out','night',.08,'At night the windows, the cross and the big star shine over the city.',14,cam([0,0,285],-38,9,880,{yaw:40})),
 S('Bon dia, Barcelona!','sunset',.95,'People have been building it since 1882. And you can fly around it whenever you like!',13,cam([0,0,280],25,20,920,{yaw:-25,pitch:11,distance:880})),
];
const story={id:'sagrada-familia',name:'Sagrada Família',description:'The basilica in Barcelona with all 18 towers, made of 980,000 bricks, inside and outside.',scenes};
const by=new Map(readdirSync('final').map(f=>JSON.parse(readFileSync('final/'+f))).map(b=>[b.id,b]));const lib={brick:i=>e.BUILTIN.brick(i),build:i=>by.get(i)};const bad=e.validateStory(story,lib);console.log('problems',JSON.stringify(bad));if(bad.length)process.exitCode=1;
const n=new Map(Object.values(o).map(v=>[v.id,v.n]));for(const s of scenes)console.log(s.title,s.actors.length,s.actors.reduce((t,a)=>t+n.get(a.build),0),e.sceneSeconds(s));writeFileSync('story.json',JSON.stringify(story));
