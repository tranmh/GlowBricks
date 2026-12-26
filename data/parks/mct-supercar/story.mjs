// story.json from out.json and final/ of the current folder. Heights in this file are written in half cells above the road and become layers here: 2.5 layers are a cell.
import {readFileSync,writeFileSync,readdirSync} from 'fs';
const e=await import(new URL('../../../dist/engine/index.js',import.meta.url));const Q=1.25;
const o=JSON.parse(readFileSync('out.json'));const F=6,CY=162; // F: the top of the road in layers (tiles of one layer at scale 6)
const at=(n,dx=0,dy=0,dz=0)=>{const{lo,size}=o[n];return[lo[0]+size[0]/2+dx,lo[1]+size[1]/2-CY+dy,lo[2]+F+dz*Q]};
const car=()=>{const a=[];for(const j of['Front','Cabin','Rear'])for(const s of['right','left'])a.push({id:`body-${j}-${s}`.toLowerCase(),build:o[`Body ${j} ${s}`].id,at:at(`Body ${j} ${s}`)});
 for(const[id,n]of[['roof','Roof'],['wing','Wing'],['headlights','Headlights'],['brake-lights','Brake lights']])a.push({id,build:o[n].id,at:at(n)});
 for(const[f,y]of[['front',62],['rear',248]]){a.push({id:`wheel-${f}-left`,build:o.Wheel.id,at:[57.5,y-CY,F]},{id:`wheel-${f}-right`,build:o.Wheel.id,at:[-57.5,y-CY,F],turn:180});
  for(const s of[1,-1]){const n=s>0?'Brake right':'Brake left';a.push({id:`brake-${f}-${s>0?'left':'right'}`,build:o[n].id,at:[s*54.5,y-24+o[n].lo[1]+o[n].size[1]/2-CY,F+o[n].lo[2]]})}}
 return a};
const road=()=>[-384,0,384].map((y,i)=>({id:'road-'+(i+1),build:o.road.id,at:[0,y,0],scale:6}));
const gates=(ys)=>ys.map((y,i)=>({id:'gate-'+(i+1),build:o[i%2?'gateB':'gateA'].id,at:[0,y,F],scale:2.8}));
const dashes=(ys)=>ys.map((y,i)=>({id:'marks-'+(i+1),build:o.dash.id,at:[0,y,F],scale:2}));
const D=[-448,-320,-192,-64,64,192,320,448];
const fire=(hidden)=>({id:'fire',build:o['Exhaust fire'].id,at:at('Exhaust fire',0,309,25),...(hidden?{hidden:true}:{})});
const still=(g=[200,380])=>[...car(),...road(),...gates(g),...dashes(D)];
const brakes=['front-left','front-right','rear-left','rear-right'].map(q=>'brake-'+q);
const low=(t,d)=>[t[0],t[1],F+(t[2]-F-Math.round(d*.085))*Q];const cam=(target0,yaw,pitch,distance,to0)=>{const target=low(target0,distance),to=to0&&{...to0,target:low(to0.target??target0,to0.distance??distance)};return{target,yaw,pitch,distance,...(to?{to}:{})}};
const wing=at('Wing'),roof=at('Roof');
// everything beside the car rushes past, again and again
const rush=(seconds)=>{const actors=[],actions=[];const pass=(a,phase,T)=>{const[x,,z]=a.at;a.at=[x,-1000,z];a.hidden=true;actors.push(a);let first=true;for(let t=phase*T;t<seconds-.05;t+=T){t=Math.round(t*1000)/1000;if(first)actions.push({actor:a.id,do:'show',at:t});else actions.push({actor:a.id,do:'move',at:t,dur:0,to:[x,-1000,z]});first=false;actions.push({actor:a.id,do:'move',at:t,dur:T-.02,to:[x,1000,z]})}};
 dashes(D).forEach((a,i)=>pass(a,i/8,1.4));gates([0,0,0,0]).forEach((a,i)=>pass(a,i/4,2));
 [[-150,60],[150,100],[-165,170],[165,30],[-140,230],[140,200]].forEach(([x,z],i)=>pass({id:'streak-'+(i+1),build:o.streak.id,at:[x,0,F+(z-F)*Q],scale:3},i/6,.9));return{actors,actions}};
const r=rush(10);
const scenes=[
 {title:'The MCT supercar',backdrop:'night',lights:.6,caption:'This is the MCT supercar: half Porsche, half Ferrari, all red, and made of 970,000 bricks!',duration:12,camera:cam([0,0,62],40,17,500,{yaw:22,distance:440}),actors:still(),actions:[{actor:'headlights',do:'glow',at:1.5,dur:.4,to:1},{actor:'headlights',do:'glow',at:2.2,dur:.2,to:0},{actor:'headlights',do:'glow',at:2.6,dur:.4,to:1}]},
 {title:'Whose car is it?',backdrop:'sunset',lights:.9,caption:'MCT! It is written on the doors, on the wing and on the number plates.',duration:12,camera:cam([0,0,60],85,9,440,{yaw:165,pitch:22,distance:420}),actors:still([-320,-470]),actions:[]},
 {title:'Two seats',backdrop:'day',lights:1,caption:'The roof flies up. Inside there are two red racing seats: one for MCT and one for a friend.',duration:12,camera:cam([0,5,85],16,38,330,{yaw:-12,pitch:44,distance:235}),actors:still(),actions:[{actor:'roof',do:'move',at:1,dur:3,to:[roof[0],roof[1]+60,roof[2]+420*Q]}]},
 {title:'Lights out',backdrop:'night',lights:.08,caption:'In the dark everything shines: the headlights, the blue light under the doors and the hot engine.',duration:12,camera:cam([0,0,60],-42,16,450,{yaw:-150,pitch:20}),actors:still([]),actions:[{actor:'headlights',do:'glow',at:.5,dur:1,to:1},{actor:'brake-lights',do:'glow',at:5,dur:1,to:1}]},
 {title:'Super fast',backdrop:'night',lights:.45,caption:'Full speed! Fire shoots out of the exhaust and the lights fly past.',duration:10,camera:cam([0,10,60],142,14,470,{yaw:215,pitch:19}),actors:[...car(),...road(),fire(true),...r.actors],actions:[{actor:'headlights',do:'glow',at:0,dur:.3,to:1},{actor:'fire',do:'show',at:.6,dur:.4},...r.actions]},
 {title:'Super brakes',backdrop:'night',lights:.4,caption:'And stop! The brake discs glow red-hot, the wing jumps up and the brake lights shine.',duration:12,camera:cam([48,92,50],112,8,170,{target:[20,60,70],yaw:142,pitch:14,distance:330}),actors:still([-320]),actions:[...brakes.map(actor=>({actor,do:'glow',at:1,dur:2,to:1})),{actor:'brake-lights',do:'glow',at:1,dur:.2,to:1},{actor:'wing',do:'move',at:1.2,dur:.8,to:[wing[0],wing[1],wing[2]+18*Q]}]},
 {title:'Your turn',backdrop:'sunset',lights:.85,caption:'Ready for the next drive, MCT? Climb in!',duration:12,camera:cam([0,0,62],-35,20,470,{yaw:35}),actors:still(),actions:[{actor:'headlights',do:'glow',at:4,dur:.3,to:1}]},
];
const story={id:'mct-supercar',name:'MCT Supercar',description:'A red two-seater, half Porsche and half Ferrari, made of 970,000 bricks.',scenes};
const by=new Map(readdirSync('final').map(f=>JSON.parse(readFileSync('final/'+f))).map(b=>[b.id,b]));const lib={brick:i=>e.BUILTIN.brick(i),build:i=>by.get(i)};
const bad=e.validateStory(story,lib);console.log('problems',bad);if(bad.length||o.total!==970000)process.exitCode=1;const cnt=i=>e.countPieces(by.get(i),lib);
for(const s of scenes)console.log(s.title,'actors',s.actors.length,'actions',s.actions.length,'bricks',s.actors.reduce((t,a)=>t+cnt(a.build),0),e.sceneSeconds(s));
writeFileSync('story.json',JSON.stringify(story));
