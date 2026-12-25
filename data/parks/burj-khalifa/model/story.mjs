import {o,put,cam,S,finish} from '../scenes.mjs';
// z in layers of 0.4 of a cell. The plaza is 2 layers thick at scale 2.4 (top at 4.8), as before, so everything still stands at 4; the pools a little higher, or their water lies in the plane of the paving
const Z=4,W=4.2,DEG={A:0,B:120,C:240};
const tower=(f=k=>!/cut$/.test(k))=>Object.keys(o).filter(k=>/^(Wing|Core|Spire)/.test(k)&&f(k)).map(k=>put(k,k.startsWith('Wing')?DEG[k[5]]:0,Z));
const H=o['Entrance hall'].id,halls=()=>[60,180,300].map((d,i)=>{const r=d*Math.PI/180;return{id:'hall-'+(i+1),build:H,at:[19*Math.sin(r),-19*Math.cos(r),Z],scale:.5}});
const around=()=>[{id:'plaza',build:o['Plaza ground'].id,at:[0,0,0],scale:2.4},{id:'fountain-1',build:o['Fountain pool'].id,at:[0,-88,W],scale:1},{id:'fountain-2',build:o['Fountain pool'].id,at:[76,44,W],scale:.8},...Array.from({length:24},(_,i)=>{const r=(i*15+7.5)*Math.PI/180,q=i%2?58:66;return{id:'palm-'+(i+1),build:o['Palm tree'].id,at:[Math.round(q*Math.sin(r)*100)/100,Math.round(-q*Math.cos(r)*100)/100,Z],scale:[.8,.95,.7][i%3],turn:i*40%360}})];
const all=()=>[...tower(),...halls(),...around()];
const level=a=>{const m=/section-(\d)/.exec(a.id)??/^spire-part-(\d)/.exec(a.id);return m?(a.id.startsWith('spire')?7+ +m[1]:+m[1]):0};
const growing=all().map(a=>level(a)>1?{...a,hidden:true}:a);const rise=growing.filter(a=>a.hidden).map(a=>({actor:a.id,at:Math.round((1.5+(level(a)-2)*1.01)*100)/100,do:'show'}));
const scenes=[
 S('Burj Khalifa','day',1,'This is the Burj Khalifa in Dubai. It is 828 metres high, the tallest building in the world!',13,cam([0,0,630.25],28,7,1230,{yaw:-14}),all()),
 S('It grows and grows','sunset',1,'Three wings hold each other up. Step by step they end, and the tower gets thinner and thinner.',14,cam([0,0,374],-30,16,820,{target:[0,0,630.25],yaw:15,pitch:7,distance:1230}),growing,rise),
 S('At the foot of the tower','day',.95,'Down here are the entrance halls, the palm trees and the big fountains.',12,cam([0,-10,74],24,20,330,{yaw:-22,pitch:16,distance:290}),all()),
 S('Look inside','day',.9,'We take off the upper floors. Now you can see the rooms with their beds, the corridors and the lifts in the middle.',14,cam([0,-6,166.5],0,72,120,{target:[0,-14,166.5],yaw:30,pitch:56,distance:78}),[...tower(k=>/section 1$|cut$/.test(k)),...halls(),...around()]),
 S('One terrace after another','sunset',.95,'Wherever a wing ends there is a terrace, with plants and a small pool.',13,cam([0,-20,446.5],-25,45,130,{target:[0,-22,446.5],yaw:28,pitch:38,distance:75}),all()),
 S('The very top','sunset',.8,'The steel spire alone is more than 200 metres high. Red lights warn the planes.',12,cam([0,0,1124],20,6,430,{yaw:-25,distance:380}),all()),
 S('Night in Dubai','night',.12,'At night thousands of windows are glowing. Good night, giant!',14,cam([0,0,630.25],-24,6,1230,{target:[0,0,524],yaw:20,distance:950}),all()),
];
finish('burj-khalifa','Burj Khalifa','The tallest building in the world with 156 floors, rooms and lifts. The tower alone has 955,000 bricks.',scenes,.8);
