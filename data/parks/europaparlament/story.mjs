// out.json, final/ -> story.json, checked by the engine. x, y in cells from the middle of the building (x east, y north), z in layers of 0.4 of a cell. The water ends at 8, the ground at G
import {readFileSync,writeFileSync,readdirSync} from 'fs';
const e=await import(new URL('../../../dist/engine/index.js',import.meta.url));const o=JSON.parse(readFileSync('out.json')),G=24,W=8;
const M=(x,y)=>[(x-44)*2.5,(y+4.2)*2.5],low=k=>k.toLowerCase().replaceAll(' ','-');   // metres of the plan -> the scene
const at=(x,y,h)=>[...M(x,y).map(v=>Math.round(v*10)/10),Math.round((G+h*6.25)*10)/10];
const house=(f=()=>true)=>Object.entries(o).filter(([k,v])=>v.lo&&f(v,k)).map(([k,v])=>({id:low(k),build:v.id,at:[v.lo[0]+v.size[0]/2,v.lo[1]+v.size[1]/2,v.lo[2]+G]}));
const land=()=>Object.entries(o).filter(([,v])=>v.at).map(([k,v])=>({id:low(k),build:v.id,at:v.at,scale:v.scale}));
// the two halves of the rows of flags, along the line from the entrance to the north-west
const FA=Math.atan2(70,-32),FM=M(-29.5,92);const flags=()=>['Fahnen A1','Fahnen B1'].map(k=>{const v=o[k],u=v.cell[0]+v.size[0]/2-93;return{id:low(k),build:v.id,at:[FM[0]+u*Math.cos(FA),FM[1]+u*Math.sin(FA),G],turn:FA*180/Math.PI}});
const BA=Math.atan2(-68,31),bridge=()=>[{id:'steg',build:o.Steg.id,at:at(70.5,-148.5,4.6),scale:2,turn:BA*180/Math.PI}];
const boat=(x,y,t)=>({id:'schiff',build:o.Schiff.id,at:[...M(x,y),W-2],turn:t}),kanu=(n,x,y,t)=>({id:'kanu-'+n,build:o.Kanu.id,at:[...M(x,y),W-.5],turn:t}),tram=(x,y)=>({id:'tram',build:o.Tram.id,at:[...M(x,y),G],turn:-41.6});
const things=(b=boat(168,-72,75),k=kanu(2,62,-146,30))=>[...flags(),...bridge(),b,kanu(1,150,-72,40),k,tram(70,167)];
const all=(...a)=>[...house(),...land(),...things(...a)];
const cam=(target,yaw,pitch,distance,to)=>({target,yaw,pitch,distance,...(to?{to}:{})});const S=(title,backdrop,lights,caption,duration,camera,actors=all(),actions=[])=>({title,backdrop,lights,caption,duration,camera,actors,actions});
const go=(actor,x,y,z,dur=15)=>({do:'move',actor,at:0,dur,to:[...M(x,y),z]}),sail=()=>[go('schiff',182,-20,W-2),go('kanu-1',168,-58,W-.5),go('kanu-2',90,-130,W-.5),go('tram',130,113.7,G)];
// a part of the building rises and is gone
const lift=(part,at,up=420,dur=6)=>house(v=>v.part===part).flatMap(a=>[{do:'move',actor:a.id,at,dur,to:[a.at[0],a.at[1],a.at[2]+up]},{do:'hide',actor:a.id,at:at+dur}]);
const open=(f=()=>true)=>[...house(f),...land(),...things()];
export const scenes=[
 S('Das Europäische Parlament','day',1,'Das ist das Europäische Parlament in Straßburg, gebaut aus genau 1.000.000 Steinen. Dazu kommen noch der Fluss und die Stadt.',15,cam([30,-20,75],42,24,940,{yaw:76,pitch:21,distance:870}),all(),sail()),
 S('Ein Turm, der nie fertig wird','day',1,'Der Turm ist 60 Meter hoch. Oben sieht er aus, als wären die Bauleute noch nicht fertig. Das ist Absicht, denn auch an Europa wird immer weitergebaut.',16,cam([-95,0,170],-62,14,470,{target:[-95,0,205],yaw:-98,pitch:20,distance:400})),
 S('Der Hof im Turm','day',1,'Im Turm versteckt sich ein ovaler Hof unter freiem Himmel. Dort steht eine Kugel aus Glas. Sie heißt Vereinte Erde.',14,cam(at(3.5,0,4),-8,66,240,{yaw:12,pitch:67,distance:128})),
 S('Die Wand aus Glas','day',1,'Am Wasser steht eine Wand aus Glas, fast 400 Meter lang. Sie bedeutet: Jeder darf sehen, was hier passiert.',14,cam(at(118,-20,14),62,9,330,{target:at(122,6,15),yaw:100,distance:300}),all(boat(168,-58,80)),[go('schiff',178,0,W-2)]),
 S('Was steckt dahinter?','day',1,'Jetzt schwebt das Glas davon! Dahinter wachsen Kletterpflanzen, und auf hohen Säulen liegt eine riesige runde Schale.',15,cam(at(112,-3,15),84,13,330,{yaw:96,pitch:10,distance:270}),all(),lift(1,2)),
 S('Der große Saal','day',1,'Nun hebt sich auch das Dach. In der Schale ist der große Saal mit 720 blauen Stühlen: einer für jeden Abgeordneten.',15,cam(at(106,-3,17),96,30,340,{target:at(100,-3,17),yaw:84,pitch:44,distance:215}),open(v=>v.part!==1),lift(2,1.5,480,5.5)),
 S('Reden und abstimmen','day',.95,'Die Abgeordneten kommen aus 27 Ländern. Die Menschen dort haben sie gewählt. Hier reden sie miteinander und stimmen über Gesetze ab. Oben dürfen Besucher zuhören.',17,cam(at(84,-3,19),76,17,88,{yaw:100,pitch:12,distance:80})),
 S('Die Fahnen','day',1,'Vor dem Parlament wehen die Fahnen aller 27 Länder. Die blaue mit den zwölf goldenen Sternen gehört allen zusammen.',14,cam(at(-31,94,9),-76,13,190,{yaw:-54,pitch:11,distance:170})),
 S('Die Brücke über den Fluss','sunset',1,'Diese Brücke hat ein Dach. So kommt man trocken über den Fluss Ill, zu den Büros auf der anderen Seite.',14,cam(at(66,-150,6),122,12,270,{yaw:104,pitch:14,distance:235}),all(boat(118,-112,-148),kanu(2,76,-159,31)),[go('schiff',40,-159,W-2),go('kanu-2',96,-147,W-.5),go('kanu-1',168,-58,W-.5)]),
 S('Lichter an','night',.13,'Abends gehen die Lichter an. Dann leuchtet das Parlament über dem dunklen Wasser.',14,cam([20,0,110],52,14,860,{yaw:84,pitch:12,distance:800}),all(),sail()),
 S('Gute Nacht, Europa!','night',.3,'Im Hof ist es still geworden. Die Kugel aus Glas leuchtet noch ein wenig. Gute Nacht, Europa!',13,cam(at(1,12,4.5),6,8,88,{target:at(2,6,3),yaw:14,pitch:9,distance:62})),
];
const story={id:'europaeisches-parlament',name:'Europäisches Parlament',description:'Das Louise-Weiss-Gebäude des Europäischen Parlaments in Straßburg aus genau 1.000.000 Steinen, mit Turm, Plenarsaal und Fluss, von außen und innen.',scenes};
const by=new Map(readdirSync('final').map(f=>JSON.parse(readFileSync('final/'+f))).map(b=>[b.id,b]));const lib={brick:i=>e.BUILTIN.brick(i),build:i=>by.get(i)};const bad=e.validateStory(story,lib);console.log('problems',JSON.stringify(bad).slice(0,900));if(bad.length)process.exitCode=1;
const n=new Map(Object.values(o).map(v=>[v.id,v.n]));for(const s of scenes)console.log(s.title,s.actors.length,s.actors.reduce((t,a)=>t+n.get(a.build),0),e.sceneSeconds(s));writeFileSync('story.json',JSON.stringify(story));
