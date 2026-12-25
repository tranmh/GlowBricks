// out.json, final/ of the current folder -> story.json. Heights of cameras are layers of 0.4 cells.
import {readFileSync,writeFileSync} from 'fs';
const e=await import(new URL('../../../dist/engine/index.js',import.meta.url));const o=JSON.parse(readFileSync('out.json'));
const house=(f=()=>true)=>Object.entries(o).filter(([k])=>f(k)).map(([k,v])=>({id:k.toLowerCase().replaceAll(' ','-'),build:v.id,at:[v.lo[0]+v.size[0]/2,v.lo[1]+v.size[1]/2,v.lo[2]]}));
const cam=(target,yaw,pitch,distance,to)=>({target,yaw,pitch,distance,...(to?{to}:{})});const S=(title,backdrop,lights,caption,duration,camera,actors=house())=>({title,backdrop,lights,caption,duration,camera,actors,actions:[]});
const open=()=>house(k=>k.includes('back'));
const scenes=[
 S('The biggest house in the world','meadow',1,'Welcome to the biggest house in the world! It is made of exactly one million bricks.',14,cam([0,-20,137.5],-28,11,600,{yaw:22,distance:560})),
 S('The front door','day',1,'Walk past the fountain and up the steps. The number above the door tells you how many bricks there are.',14,cam([0,-90,75],-14,12,260,{target:[0,-90,125],yaw:10,pitch:3,distance:215})),
 S('The garden','day',1,'Outside there are flower beds, trees and visitors who have come to look.',13,cam([-100,-130,25],-30,24,210,{target:[60,-140,25],yaw:20})),
 S('The towers','sunset',.95,'A round tower stands at each corner. A spiral staircase winds up inside it.',13,cam([200,-60,162.5],38,10,300,{yaw:12,distance:260})),
 S('Open the house!','day',1,'Now the front half is gone, and you can look into the rooms like in a doll\'s house.',15,cam([0,0,143.75],0,6,560,{yaw:8,distance:430}),open()),
 S('The great hall','day',1,'The stairs go up through six floors, around a giant chandelier.',14,cam([0,20,75],-12,4,170,{target:[0,20,225],yaw:12,distance:170}),open()),
 S('So many rooms','day',1,'Can you find the swimming pool, the cinema, the kitchens and the garage?',18,cam([-190,20,75],-4,5,150,{target:[-90,20,87.5],yaw:6}),open()),
 S('More rooms','day',1,'Every room is different. Which one would you like to have?',18,cam([190,20,75],4,5,150,{target:[90,20,87.5],yaw:-6}),open()),
 S('The observatory','night',.6,'Under the dome there is a big telescope. From here you can see the stars.',13,cam([0,20,362.5],-14,8,130,{yaw:14,distance:110}),open()),
 S('Good night','night',.12,'At night the windows glow. Good night, biggest house in the world!',15,cam([0,-20,150],24,12,580,{yaw:-20,distance:620})),
];
const story={id:'the-biggest-house-in-the-world',name:'The biggest house in the world',description:'A giant house of 1,000,000 bricks with a garden, towers, a great hall and more than a hundred rooms, from outside and inside.',scenes};
const by=new Map();const get=i=>{if(!by.has(i))by.set(i,JSON.parse(readFileSync('final/'+i+'.json')));return by.get(i)};const lib={brick:i=>e.BUILTIN.brick(i),build:get};console.log('problems',JSON.stringify(e.validateStory(story,lib)));
for(const s of scenes)console.log(s.title,s.actors.length,s.actors.reduce((t,a)=>t+e.countPieces(get(a.build),lib),0));writeFileSync('story.json',JSON.stringify(story));
