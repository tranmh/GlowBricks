import {readFileSync,writeFileSync,readdirSync} from 'fs';
const e=await import(new URL('../../../dist/engine/index.js',import.meta.url));const o=JSON.parse(readFileSync('out.json')),X=o.extra,[NX,NY]=o.dim;
const at=(x,y,z)=>[x-NX/2,y-NY/2,z];
const land=()=>Object.entries(o.parts).map(([k,p])=>({id:k.toLowerCase().replaceAll(' ','-'),build:p.id,at:at(p.lo[0]+p.size[0]/2,p.lo[1]+p.size[1]/2,p.lo[2])}));
const ships=l=>l.map(([x,y,t],i)=>({id:'dschunke-'+(i+1),build:X.ship.id,at:at(x,y,7.5),turn:t}));
const cam=(target,yaw,pitch,distance,to)=>({target:at(...target),yaw,pitch,distance,...(to?{to:{...to,...(to.target?{target:at(...to.target)}:{})}}:{})});
const S=(title,backdrop,lights,caption,duration,camera,actors,actions=[])=>({title,backdrop,lights,caption,duration,camera,actors,actions});
const mv=(actor,to,a,dur)=>({actor,at:a,dur,do:'move',to:at(...to)});
const fires=o.beacons.map(([x,y,z],i)=>({id:'feuer-'+(i+1),brick:'flame',at:at(x,y,z),scale:5,glow:1,effect:'flicker',hidden:true}));
const drache=(x,y,z,turn=0)=>({id:'drache',build:X.dragon.id,at:at(x,y,z),turn});
const HARBOUR=[[738,150,80],[750,370,100],[752,60,95],[745,415,70]];
const scenes=[
 S('Die Chinesische Mauer','day',1,'Das ist die Chinesische Mauer. Sie läuft von der Wüste über die Berge bis ins Meer. Hier ist sie aus genau 1.000.000 Steinen gebaut.',15,cam([392,210,37.5],-15,28,950,{yaw:13,pitch:25,distance:900}),[...land(),...ships(HARBOUR)]),
 S('Die Festung in der Wüste','sunset',1,'Ganz im Westen steht eine Festung in der Wüste. Kamele brachten von hier Seide und Tee in ferne Länder.',13,cam([90,225,37.5],-42,18,250,{target:[95,240,42.5],yaw:-8,pitch:24,distance:280}),land()),
 S('Über die Berge','day',1,'Dann klettert die Mauer über die Berge, rauf und runter, wie eine lange Schlange. Oben stehen Wachtürme.',14,cam([545,185,162.5],-52,17,330,{target:[575,190,168.75],yaw:-14,pitch:24,distance:290}),land()),
 S('Die Baustelle','day',1,'Viele, viele Menschen haben hier gebaut. Sie schleppten jeden Stein den Berg hinauf. Das war sehr schwere Arbeit.',13,cam([652,226,130],62,20,170,{target:[652,226,130],yaw:28,pitch:27,distance:150}),land()),
 S('Das große Tor','day',1,'Im Tal zwischen den Bergen steht ein großes Tor. Hier mussten alle durch, die nach China wollten. Unter der Mauer fließt der Fluss.',14,cam([428,245,82.5],-34,15,230,{target:[432,250,87.5],yaw:16,pitch:20,distance:200}),land()),
 S('Wache auf der Mauer','sunset',1,'Oben auf der Mauer gingen die Soldaten hin und her. Sie schauten nach Norden, wo die Reiter aus der Steppe wohnten.',13,cam([296,346,175],196,16,190,{target:[285,346,170],yaw:158,pitch:22,distance:240}),land()),
 S('Die Leuchtfeuer','night',.24,'Kam Gefahr, zündeten die Wachen ein Feuer an. Der nächste Turm sah es und machte auch eins. So lief die Nachricht schneller als jedes Pferd.',18,cam([400,235,137.5],-16,20,640,{yaw:10,pitch:17,distance:600}),[...land(),...fires],fires.map((f,i)=>({actor:f.id,at:2+i*1.5,dur:.6,do:'show'}))),
 S('Der Drachenkopf am Meer','day',1,'Im Osten läuft die Mauer ins Meer. Es sieht aus, als ob ein Drache Wasser trinkt. Darum heißt die Stelle Alter Drachenkopf.',14,cam([742,262,55],52,14,230,{target:[735,265,60],yaw:22,pitch:19,distance:260}),[...land(),...ships(HARBOUR)],[mv('dschunke-1',[742,190,7.5],0,14),mv('dschunke-2',[748,335,7.5],0,14)]),
 S('Die Sage vom Drachen','sunset',.7,'Eine alte Sage erzählt: Ein Drache flog voraus und zeigte den Menschen den Weg. Wo er flog, bauten sie die Mauer.',16,cam([500,215,212.5],-18,12,430,{target:[330,250,187.5],yaw:12,pitch:15,distance:430}),[...land(),drache(610,170,256.25)],[mv('drache',[480,215,243.75],0,5),mv('drache',[370,290,225],5,5),mv('drache',[230,285,206.25],10,6)]),
 S('Die Mauer heute','sunset',1,'Alle Stücke zusammen sind über 21.000 Kilometer lang. Vom Mond aus sieht man sie aber nicht. Dafür kannst du auf ihr spazieren gehen!',15,cam([400,240,100],160,26,760,{target:[400,230,100],yaw:200,pitch:32,distance:840}),[...land(),...ships(HARBOUR)]),
];
const story={id:'chinesische-mauer',name:'Chinesische Mauer',description:'Die Chinesische Mauer aus 1.000.000 Steinen: Wüstenfestung, Wachtürme in den Bergen, das große Tor, Baustelle, Leuchtfeuer und der Drachenkopf am Meer. Frei nachgebaut, nicht maßstäblich.',scenes};
const by=new Map(readdirSync('final').map(f=>JSON.parse(readFileSync('final/'+f))).map(b=>[b.id,b]));const lib={brick:i=>e.BUILTIN.brick(i),build:i=>by.get(i)};const bad=e.validateStory(story,lib);console.log('problems',bad);if(bad.length)process.exitCode=1;
const n=new Map([...Object.values(o.parts),...Object.values(X)].map(v=>[v.id,v.n]));for(const s of scenes)console.log(s.title,s.actors.length,s.actors.reduce((t,a)=>t+(a.build?n.get(a.build):1),0),e.sceneSeconds(s));writeFileSync('story.json',JSON.stringify(story));
