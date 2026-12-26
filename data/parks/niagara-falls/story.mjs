// The story: out.json and final/ of the current folder -> story.json. z of actors and cameras: layers, 2.5 to a cell
import {readFileSync,writeFileSync,readdirSync} from 'fs';
const e=await import(new URL('../../../dist/engine/index.js',import.meta.url));const o=JSON.parse(readFileSync('out.json'));const CY=540,X=o.extra,W=o.pool;
const id=s=>s.toLowerCase().replaceAll(' ','-').replaceAll('ö','oe');
const land=Object.entries(o.parts).map(([k,p])=>({id:id(k),build:p.id,at:[p.lo[0]+p.size[0]/2,p.lo[1]+p.size[1]/2-CY,p.lo[2]]}));
const bow=(x,y)=>['links','rechts'].map(s=>{const r=X['rainbow '+s];return{id:'regenbogen-'+s,build:r.id,at:[x+r.lo[0]+r.size[0]/2,y,W]}});
const boat=(k,n,x,y,turn,s=.5)=>({id:n,build:X[k].id,at:[x,y,W-1],turn,scale:s});
const gulls=(x,y,z)=>[[0,0,0,20],[34,18,20,60],[-30,26,10,340],[14,-32,30,10]].map(([a,b,c,t],i)=>({id:'moewe-'+(i+1),build:X.gull.id,at:[x+a,y+b,z+c],scale:.4,turn:t}));
const cam=(target,yaw,pitch,distance,to)=>({target,yaw,pitch,distance,...(to?{to}:{})});
const S=(title,backdrop,lights,caption,duration,camera,more=[],moves=[])=>({title,backdrop,lights,caption,duration,camera,actors:[...land,...more],actions:moves.map(([actor,to,dur=duration])=>({actor,at:0,dur,do:'move',to}))});
const boats=()=>[boat('boatCA','boot-kanada',10,-215,0),boat('boatUS','boot-usa',30,40,0)];
const go=[['boot-kanada',[14,-262,W-1]],['boot-usa',[32,-20,W-1]]];
const scenes=[
 S('Die Niagarafälle','day',.9,'Willkommen an den Niagarafällen! Links liegen die USA, rechts Kanada, dazwischen der Fluss. Alles zusammen sind 1.150.000 Steine.',14,cam([10,-60,75],-150,30,1000,{yaw:-128,pitch:26,distance:960}),[...boats(),...bow(-5,-150)],go),
 S('Die Hufeisenfälle','day',.85,'Die Hufeisenfälle sind die größten. An ihre Kante passen sechs Fußballfelder hintereinander. Das Wasser stürzt mehr als 50 Meter tief.',14,cam([45,-330,75],182,12,400,{yaw:196,pitch:16,distance:340}),[...boats(),...gulls(30,-190,150)],go),
 S('Mitten in der Gischt','day',.7,'Mit roten Regenmänteln fahren die Leute im Boot ganz nah heran. Trocken bleibt hier niemand!',12,cam([10,-218,30],150,15,58,{target:[14,-262,35],yaw:192,pitch:13,distance:70}),[...boats(),...gulls(20,-250,75)],go),
 S('American Falls','day',1,'Auf der anderen Seite liegen die American Falls und daneben, ganz schmal, der Brautschleier-Fall. Unten türmen sich die Felsen.',13,cam([120,125,69],-82,13,330,{target:[128,95,69],yaw:-105,pitch:15,distance:260}),[...boats(),...gulls(40,110,138)],go),
 S('Regenbogen','sunset',1,'Scheint die Sonne in die Gischt, steht ein Regenbogen über der Schlucht.',12,cam([5,-200,75],176,9,470,{yaw:190,pitch:12,distance:430}),[...boats(),...bow(-5,-150)],go),
 S('Die Rainbow Bridge','day',1,'Über die Rainbow Bridge kann man zu Fuß von einem Land ins andere gehen.',12,cam([80,478,88],-28,12,360,{yaw:8,pitch:9,distance:330}),[...boats(),...gulls(60,380,162)],[['boot-usa',[32,0,W-1]]]),
 S('Der Skylon Tower','sunset',1,'160 Meter hoch ist der Skylon Tower. Von oben sieht man beide Wasserfälle auf einmal.',13,cam([-270,-17,300],-140,8,470,{target:[-200,-60,238],yaw:-118,pitch:20,distance:480}),boats()),
 S('Clifton Hill','night',.3,'Am Abend dreht sich in Clifton Hill das bunte Riesenrad, und in den Hotels gehen die Lichter an.',13,cam([-262,390,212],62,12,230,{target:[-250,340,206],yaw:98,pitch:18,distance:330}),boats()),
 S('Gute Nacht, Niagara','night',.25,'Nachts werden die Fälle angestrahlt. Das Wasser rauscht weiter, Tag und Nacht. Gute Nacht!',14,cam([30,-200,75],-168,16,620,{target:[20,-90,75],yaw:-150,pitch:24,distance:900}),boats(),go),
];
const story={id:'niagarafaelle',name:'Niagarafälle',description:'Die Niagarafälle aus 1.150.000 Steinen, nach echten Karten; Höhen 1,3-fach. Kartendaten: © OpenStreetMap-Mitwirkende (ODbL). Höhen: Terrain Tiles (Mapzen/AWS).',scenes};
const by=new Map(readdirSync('final').map(f=>JSON.parse(readFileSync('final/'+f))).map(b=>[b.id,b]));const lib={brick:i=>e.BUILTIN.brick(i),build:i=>by.get(i)};const bad=e.validateStory(story,lib);console.log('problems',bad);if(bad.length)process.exitCode=1;
const n=new Map([...Object.values(o.parts),...Object.values(X)].map(v=>[v.id,v.n]));for(const s of scenes)console.log(s.title,s.actors.length,s.actors.reduce((t,a)=>t+n.get(a.build),0),e.sceneSeconds(s));writeFileSync('story.json',JSON.stringify(story));
