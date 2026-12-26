// The story: out.json and final/ of the current folder -> story.json. z of actors and cameras: layers, 2.5 to a cell
import {readFileSync,writeFileSync,readdirSync} from 'fs';
const e=await import(new URL('../../../dist/engine/index.js',import.meta.url));const o=JSON.parse(readFileSync('out.json'));
const city=o.sec.map(s=>({id:s.id,build:s.id,at:s.at})),X=o.X,W=([x,y])=>[x-639.5,y-383.5];
const WATER=4,ROAD=6; // on the river, on Constitution Avenue
const mv=()=>[{id:'hubschrauber',build:X.heli,at:[-330,70,150],turn:135,scale:.5},{id:'schiff',build:X.boat,at:[-560,-216,WATER],turn:45},{id:'bus',build:X.bus,at:[-280,41.5,ROAD],turn:90,scale:.6},{id:'tretboot',build:X.pedal,at:[-300,-225,WATER],turn:60,scale:.7}];
const go={hubschrauber:[-222,192,42.5],schiff:[-470,-306,WATER],bus:[-192,41.5,ROAD],tretboot:[-262,-205,WATER]};
const S=(title,backdrop,lights,caption,duration,camera,extra=[])=>({title,backdrop,lights,caption,duration,camera,actors:[...city,...mv()],actions:[...Object.entries(go).map(([actor,to])=>({actor,at:0,dur:duration,do:'move',to})),...extra]});
const up=([x,y,z])=>[x,y,z*1.25]; // the cameras were set in half cells
const c=(target,yaw,pitch,distance,to)=>({target:up(target),yaw,pitch,distance,...(to?{to:{...to,...(to.target?{target:up(to.target)}:{})}}:{})});
const mo=W(o.xy.monument),li=W(o.xy.lincoln),je=W(o.xy.jefferson),wh=W(o.xy.white),ca=W(o.xy.capitol),xt=W(o.xt);
const scenes=[
 S('Washington DC','meadow',.85,'Willkommen in Washington, der Hauptstadt der USA! Die ganze Innenstadt besteht aus einer Million Steinen.',14,c([-10,-70,0],-16,38,960,{yaw:6,pitch:32,distance:860})),
 S('Das Washington Monument','meadow',.85,'Das Washington Monument ist 169 Meter hoch. Kein Haus in der Stadt ist höher.',12,c([mo[0],mo[1],52],-38,14,240,{yaw:4,pitch:20})),
 S('Lincoln Memorial','meadow',.85,'Im Lincoln Memorial sitzt der Präsident Abraham Lincoln aus Marmor und schaut über das lange Wasserbecken.',12,c([li[0]+8,li[1],16],62,17,120,{yaw:98,pitch:12,distance:95})),
 S('Kirschblüte am Tidal Basin','meadow',.9,'Im Frühling blühen rund um das Tidal Basin die Kirschbäume. Hinter ihnen steht das Jefferson Memorial.',13,c([je[0],je[1]+12,14],-68,15,150,{yaw:-34,pitch:20,distance:125})),
 S('Das Weiße Haus','meadow',.85,'Im Weißen Haus wohnt und arbeitet der Präsident. Ein Hubschrauber ist schon im Anflug.',12,c([wh[0],wh[1]-8,22],-24,20,125,{yaw:14,pitch:17,distance:95})),
 S('Die Museen an der Mall','meadow',.85,'An der National Mall reiht sich Museum an Museum: Dinosaurier, Raketen und eine rote Burg. Der Eintritt ist frei.',13,c([20,-30,12],-32,34,330,{target:[130,-30,12],yaw:-8,pitch:30,distance:300})),
 S('Das Kapitol','meadow',.85,'Unter der großen weißen Kuppel des Kapitols werden die Gesetze gemacht.',12,c([ca[0]-6,ca[1],36],-116,11,200,{yaw:-70,pitch:14,distance:165})),
 S('Der Weihnachtsbaum','night',.35,'Jedes Jahr im Dezember leuchtet vor dem Weißen Haus der große Weihnachtsbaum der Nation.',12,c([xt[0],xt[1]+4,24],-16,13,80,{yaw:12,pitch:10,distance:62})),
 S('Gute Nacht, Washington','night',.28,'Am Abend gehen überall die Lichter an. Gute Nacht, Washington!',14,c([-140,-45,30],-72,17,620,{target:[60,-45,30],yaw:-92,pitch:24,distance:760})),
];
const story={id:'washington-dc',name:'Washington DC',description:'Die Innenstadt von Washington DC aus 1.000.000 Steinen, nach dem echten Stadtplan. Kartendaten: © OpenStreetMap-Mitwirkende (ODbL). Höhen: Terrain Tiles (Mapzen/AWS).',scenes};
const by=new Map(readdirSync('final').map(f=>JSON.parse(readFileSync('final/'+f))).map(b=>[b.id,b])),lib={brick:i=>e.BUILTIN.brick(i),build:i=>by.get(i)};const bad=e.validateStory(story,lib);console.log('problems',bad);if(bad.length)process.exitCode=1;
const n=id=>o.cnt[id]??o.sec.find(s=>s.id===id).n;for(const s of scenes)console.log(s.title,s.actors.length,s.actors.reduce((t,a)=>t+n(a.build),0),e.sceneSeconds(s));writeFileSync('story.json',JSON.stringify(story));
