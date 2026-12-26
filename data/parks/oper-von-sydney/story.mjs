import {readFileSync,writeFileSync,readdirSync} from 'fs';
const e=await import(new URL('../../../dist/engine/index.js',import.meta.url));const o=JSON.parse(readFileSync('out.json'));const Z=28;   // the house stands on the shore: at 20, a tile of one layer 8 times as large. The water is one tile of SEA.scale layers and ends at SEA.top, 14.5
const house=(f=()=>true)=>Object.entries(o).filter(([k,v])=>v.lo&&f(k)).map(([k,v])=>({id:'oper-'+k.toLowerCase().replaceAll(' ','-'),build:v.id,at:[v.lo[0]+v.size[0]/2,v.lo[1]+v.size[1]/2,v.lo[2]+Z]}));
const {SEA}=await import('./extras.mjs'),W=SEA.n*SEA.scale;const sea=()=>[0,1].flatMap(a=>[0,1].map(b=>({id:`hafen-${a}${b}`,build:o['Hafen '+(a*2+b+1)].id,at:[(a-.5)*W+SEA.mid[0],(b-.5)*W+SEA.mid[1],SEA.top-SEA.scale],scale:SEA.scale})));
const shore=()=>[{id:'ufer',build:o.Ufer.id,at:[0,295-416,20],scale:8}];
const T=[[-150,-350],[-105,-400],[-160,-440],[100,-345],[155,-370],[120,-425],[160,-470],[-120,-490],[95,-500]];
const trees=()=>T.map(([x,y],i)=>({id:'baum-'+(i+1),build:o.Baum.id,at:[x,y,Z],scale:[3,3.8,3.4][i%3],turn:i*47%360}));
const city=()=>[{id:'stadt-1',build:o.Stadt.id,at:[-95,-560,18],scale:4.2,turn:0},{id:'stadt-2',build:o.Stadt.id,at:[150,-640,18],scale:4.8,turn:180}];
const bridge=()=>[{id:'harbour-bridge',build:o['Harbour Bridge'].id,at:[-560,330,14],scale:5.6,turn:62}];
const boats=()=>[{id:'faehre-1',build:o.Faehre.id,at:[330,160,11.5],scale:3,turn:120},{id:'faehre-2',build:o.Faehre.id,at:[-330,-60,11.5],scale:3,turn:-70},{id:'segel-1',build:o.Segelboot.id,at:[290,-40,12.5],scale:2.6,turn:20},{id:'segel-2',build:o.Segelboot.id,at:[420,60,12.5],scale:2.6,turn:35},{id:'segel-3',build:o.Segelboot.id,at:[-60,440,12.5],scale:2.6,turn:-20},{id:'segel-4',build:o.Segelboot.id,at:[130,480,12.5],scale:2.6,turn:10}];
const around=()=>[...sea(),...shore(),...trees(),...city(),...bridge(),...boats()];const all=()=>[...house(),...around()];
const cam=(target,yaw,pitch,distance,to)=>({target,yaw,pitch,distance,...(to?{to}:{})});const S=(title,backdrop,lights,caption,duration,camera,actors=all(),actions=[])=>({title,backdrop,lights,caption,duration,camera,actors,actions});
const sail=()=>[{do:'move',actor:'faehre-1',at:0,dur:13,to:[270,300,11.5]},{do:'move',actor:'segel-1',at:0,dur:13,to:[330,40,12.5]},{do:'move',actor:'segel-3',at:0,dur:13,to:[-160,420,12.5]}];
const cutC=()=>[...house(k=>k[0]!=='A'),...around()],cutO=()=>[...house(k=>k[0]!=='D'),...around()];
const cx=-364/2+101,ox=-364/2+256;
export const scenes=[
 S('Die Oper von Sydney','day',1,'Das ist die Oper von Sydney in Australien. Mit ihrem Hafen besteht sie aus genau 1.250.000 Steinen!',14,cam([0,0,237.5],118,14,620,{yaw:62,pitch:11,distance:560}),all(),sail()),
 S('Dächer wie Segel','day',1,'Die Dächer sehen aus wie Segel im Wind. Der Architekt Jørn Utzon hat sie alle aus einer einzigen großen Kugel geschnitten.',15,cam([10,40,325],70,14,330,{target:[10,60,325],yaw:125,pitch:18,distance:330})),
 S('Glänzende Fliesen','sunset',1,'Auf den echten Dächern liegen mehr als eine Million Fliesen. Der Regen wäscht sie sauber.',13,cam([60,0,312.5],84,26,210,{target:[60,70,300],yaw:66,distance:180})),
 S('Die große Treppe','day',1,'Über die breite Treppe kommen die Gäste hinauf. Das kleine Dach links gehört zum Restaurant.',13,cam([-10,-230,137.5],-22,16,300,{target:[-10,-170,162.5],yaw:16,distance:260})),
 S('Der Konzertsaal','day',.95,'Wir schneiden das Haus auf. Im Konzertsaal spielt das Orchester, und dahinter steht eine riesige Orgel.',15,cam([cx,-20,212.5],270,8,420,{target:[cx-8,-8,190],yaw:232,pitch:14,distance:120}),cutC()),
 S('Die Zauberflöte','night',.6,'Hier ist der Opernsaal. Heute singt die Königin der Nacht vor Mond und Sternen, und neben ihr steht Papageno.',15,cam([ox,-20,206.25],90,8,340,{target:[ox-9,-14,180],yaw:140,pitch:9,distance:72}),cutO()),
 S('Die Harbour Bridge','sunset',.95,'Gegenüber steht die Harbour Bridge. Die Leute in Sydney nennen sie den Kleiderbügel.',13,cam([-170,60,187.5],68,14,800,{yaw:42,distance:760}),all(),sail()),
 S('Lichter an','night',.12,'Abends leuchten die Foyers wie Laternen über dem Wasser. Gute Nacht, Sydney!',15,cam([0,30,237.5],150,10,600,{yaw:208,pitch:9,distance:520}),all(),sail()),
];
const story={id:'oper-von-sydney',name:'Oper von Sydney',description:'Das Opernhaus von Sydney mit Konzertsaal, Opernsaal, Hafen und Harbour Bridge aus genau 1.250.000 Steinen, von außen und innen.',scenes};
const by=new Map(readdirSync('final').map(f=>JSON.parse(readFileSync('final/'+f))).map(b=>[b.id,b])),n=new Map(Object.values(o).map(v=>[v.id,v.n]));const lib={brick:i=>e.BUILTIN.brick(i),build:i=>by.get(i)};
console.log('problems',JSON.stringify(e.validateStory(story,lib)).slice(0,600));for(const s of scenes)console.log(s.title,s.actors.length,s.actors.reduce((t,a)=>t+n.get(a.build),0),e.sceneSeconds(s));writeFileSync('story.json',JSON.stringify(story));
