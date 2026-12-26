import {readFileSync,writeFileSync,readdirSync} from 'fs';
const e=await import(new URL('../../../dist/engine/index.js',import.meta.url));const o=JSON.parse(readFileSync('out.json'));
// Afloat the part below the waterline (Keel) is left out: nobody sees it. A tile of the sea is 128 cells wide and drawn 9.625 times as large; it is then as many layers thick and ends at SEA; the camera heights are layers of 0.4 cells.
const WL=55,SEA=17.5,ship=(dz,f)=>Object.entries(o).filter(([k,v])=>v.lo&&f(k)).map(([k,v])=>({id:k.toLowerCase().replaceAll(' ','-'),build:v.id,at:[v.lo[0]+v.size[0]/2,v.lo[1]+v.size[1]/2,v.lo[2]+dz]}));
const sea=()=>[-1,1].flatMap(a=>[-1,1].map(b=>({id:`sea-${a>0?'e':'w'}${b>0?'n':'s'}`,build:o.sea.id,at:[a*616,b*616,SEA-9.625],scale:9.625})));
const foam=()=>['bow foam','stern foam'].map(k=>({id:k.replace(' ','-'),build:o[k].id,at:[...o[k].mid,SEA+.1]}));
const sailing=()=>[...ship(SEA-WL,k=>!k.startsWith('Keel')),...sea(),...foam()],dock=()=>ship(0,()=>true),half=()=>ship(0,k=>k.endsWith('port'));
const cam=(target,yaw,pitch,distance,to)=>({target,yaw,pitch,distance,...(to?{to}:{})});
const S=(title,backdrop,lights,caption,duration,camera,actors)=>({title,backdrop,lights,caption,duration,camera,actors,actions:[]});
const scenes=[
 S('Leinen los!','day',1,'Das ist die AIDA, gebaut aus genau 1.250.000 Steinen. Alle Mann an Bord, wir fahren los!',14,cam([60,0,137.5],34,11,1000,{target:[10,0,137.5],yaw:14,pitch:9,distance:990}),sailing()),
 S('Der Kussmund','day',1,'Vorne lacht der rote Kussmund, und zwei große Augen schauen übers Meer.',13,cam([370,0,75],62,7,300,{target:[360,0,87.5],yaw:28,distance:290}),sailing()),
 S('Im Trockendock','day',1,'Im Trockendock sieht man alles, auch das, was sonst unter Wasser ist. Hier stehen alle 1.250.000 Steine.',14,cam([-60,0,150],-28,8,1000,{target:[0,0,150],yaw:-8,distance:990}),dock()),
 S('Die Propeller','day',1,'Unter dem Heck hängen zwei Gondeln mit Propellern. Sie können sich drehen und so das Schiff lenken.',12,cam([-350,-10,50],-50,2,230,{target:[-370,0,87.5],yaw:-74,distance:260}),dock()),
 S('Auf dem Pooldeck','day',1,'Oben scheint die Sonne: Liegestühle, ein großer Pool und Palmen unter der Kuppel vom Beach Club.',15,cam([170,0,268.75],-22,26,210,{target:[80,0,268.75],yaw:-8,pitch:30}),sailing()),
 S('Die Wasserrutschen','day',1,'Gelb, rot oder blau? Welche Rutsche nimmst du zuerst?',12,cam([-20,0,306.25],-34,20,150,{yaw:24,pitch:24}),sailing()),
 S('Aufgeschnitten','day',1,'Jetzt ist eine Hälfte weg, und wir schauen hinein. So viele Kabinen, und in jeder steht ein Bett.',15,cam([0,0,175],0,6,880,{target:[30,0,150],yaw:8,distance:560}),half()),
 S('Theater und Theatrium','day',1,'In der Mitte tanzen die Gäste im Theatrium. Weiter vorne beginnt gleich die Show im Theater.',15,cam([-15,0,118.75],-5,5,120,{target:[180,0,118.75],yaw:6,distance:130}),half()),
 S('Tief unten','day',1,'Ganz unten sind die Tanks mit flüssigem Erdgas und die grünen Motoren. Sie machen den Strom für das ganze Schiff.',15,cam([60,0,35],6,5,150,{target:[-190,0,35],yaw:-6}),half()),
 S('Sonnenuntergang','sunset',.95,'Am Abend sitzen alle auf ihren Balkonen und schauen zu, wie die Sonne untergeht.',13,cam([-70,0,150],-30,8,1000,{target:[0,0,150],yaw:-10,distance:990}),sailing()),
 S('Gute Nacht, AIDA','night',.12,'Nachts leuchten die Fenster über dem dunklen Meer. Gute Nacht, AIDA!',15,cam([50,0,143.75],28,9,1000,{target:[0,0,143.75],yaw:-12,distance:990}),sailing()),
];
const story={id:'aida',name:'AIDA',description:'Das Kreuzfahrtschiff mit dem Kussmund, nach dem Vorbild der AIDAnova: 1.250.000 Steine, 845 Felder lang, von außen und von innen.',scenes};
const by=new Map(readdirSync('final').map(f=>JSON.parse(readFileSync('final/'+f))).map(b=>[b.id,b])),lib={brick:i=>e.BUILTIN.brick(i),build:i=>by.get(i)};
console.log('problems',JSON.stringify(e.validateStory(story,lib)));const n=new Map();for(const s of scenes)console.log(s.title,s.actors.length,s.actors.reduce((t,a)=>{if(!n.has(a.build))n.set(a.build,e.countPieces(by.get(a.build),lib));return t+n.get(a.build)},0));
writeFileSync('story.json',JSON.stringify(story));
