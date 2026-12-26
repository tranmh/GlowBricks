// out.json, final/ -> story.json (checked by the engine) and needs.json: the builds of the New York story (ny-*) that stand in the background; they belong to that story and must be on the server
// GLOWBRICKS_DATA_DIR: the data folder of the server, if it is not that of this repository. z in layers of 0.4 of a cell
import {readFileSync,writeFileSync,readdirSync,existsSync} from 'fs';import {fileURLToPath} from 'url';import {SEA} from './extras.mjs';
const e=await import(new URL('../../../dist/engine/index.js',import.meta.url));const D=(process.env.GLOWBRICKS_DATA_DIR??fileURLToPath(new URL('../..',import.meta.url)))+'/builds/';const o=JSON.parse(readFileSync('out.json'));
// F: every scene is shown at 0.9 of its size (places, scales and cameras alike, so the pictures stay the same), because no actor and no camera may be higher than 1000: the torch is at 1109.
// Tops of the ground: water 14 (as it lies on z = 0), and above it the same steps as before: ships 1.25, Manhattan's shore 5, the island 6.25
const F=.9,Z=20.25,statue=(f=()=>true)=>Object.entries(o).filter(([k,v])=>v.lo&&f(k)).map(([k,v])=>({id:k.toLowerCase().replaceAll(' ','-'),build:v.id,at:[v.lo[0]+v.size[0]/2,v.lo[1]+v.size[1]/2,v.lo[2]+Z]}));
const sea=()=>[0,1].flatMap(a=>[0,1].map(b=>({id:`hafen-${a?'o':'w'}${b+1}`,build:o['sea'+(2*a+b+1)].id,at:[SEA.mid[0]+(a-.5)*SEA.n[0]*SEA.scale,SEA.mid[1]+(b-.5)*SEA.n[1]*SEA.scale,14-SEA.scale],scale:SEA.scale})));
const T=[[-290,-60],[-300,20],[-285,95],[-255,160],[-200,205],[-130,222],[285,-90],[300,60],[280,130],[235,185],[165,220],[-255,-150],[-190,-205],[-120,-222],[120,-222],[190,-205],[250,-160]];
const island=()=>[{id:'insel',build:o.island.id,at:[0,0,Z-7],scale:7},...T.map(([x,y],i)=>({id:'baum-'+(i+1),build:o.tree.id,at:[x,y,Z],scale:[3,3.8,3.3][i%3],turn:i*47%360}))];
// Manhattan from the New York story, turned so that its long side shows, north to the right
const K=3.6,city=()=>[['downtown',0,24],['village',0,64],['midtown-sued',0,96],['midtown-nord',0,120]].map(([n,x,y])=>({id:n,build:'ny-'+n,at:[-(-1)*(y-75)*K+60,760+x*K,19],scale:K,turn:-90}));
const ground=()=>[{id:'manhattan-ufer',build:o.island.id,at:[60,760,11],scale:8}];
const ships=()=>[{id:'faehre',build:'ny-faehre',at:[-360,-230,15.25],scale:4.5,turn:-60},{id:'boot-1',build:'ny-boot',at:[330,-330,15.25],scale:4.5,turn:40},{id:'boot-2',build:'ny-boot',at:[-420,330,15.25],scale:4,turn:200}];
const all=()=>[...statue(),...sea(),...island(),...city(),...ground(),...ships()];
// heights of the cameras are written in half cells above the ground of old and turned into layers here
const up=([x,y,z])=>[x,y,Math.round((z*1.25-3.5)*100)/100];const cam=(target,yaw,pitch,distance,to)=>({target:up(target),yaw,pitch,distance,...(to?{to:{...to,...(to.target?{target:up(to.target)}:{})}}:{})});const S=(title,backdrop,lights,caption,duration,camera,actors=all(),actions=[])=>({title,backdrop,lights,caption,duration,camera,actors,actions});
const cut=()=>[...statue(k=>!k.includes('front')),...sea(),...island().filter(a=>a.at[1]>0||a.id==='insel'),...ships().slice(0,0)];
const sail=()=>[{do:'move',actor:'faehre',at:0,dur:13,to:[-200,-330,15.25]}];
const scenes=[
 S('Die Freiheitsstatue','day',1,'Das ist die Freiheitsstatue in New York, aus 960.000 Steinen. Vom Boden bis zur Fackel ist sie 93 Meter hoch!',14,cam([0,0,500],-24,6,1000,{target:[0,0,490],yaw:14,pitch:8,distance:1000}),all(),sail()),
 S('Ihr Gesicht','day',1,'Ihre Krone hat sieben Strahlen und viele Fenster. Von dort oben kann man über den ganzen Hafen schauen.',14,cam([0,0,800],-32,3,130,{target:[0,0,800],yaw:24,distance:115})),
 S('Die Fackel','sunset',.9,'Hoch oben leuchtet die Fackel. Ihre Flamme ist mit echtem Gold überzogen.',13,cam([-20,0,860],-40,10,150,{target:[-22,0,890],yaw:10,distance:110})),
 S('Die Tafel','day',1,'Auf der Tafel steht ein Datum: der 4. Juli 1776. An diesem Tag wurden die USA unabhängig.',13,cam([20,0,712],36,2,135,{yaw:14,distance:125})),
 S('Der Sockel','day',1,'Sie steht auf einem hohen Sockel aus Granit. Darunter liegt eine alte Festung, die wie ein Stern aussieht.',14,cam([0,0,190],-30,26,560,{target:[0,0,230],yaw:20,pitch:20,distance:480})),
 S('Aufgeschnitten','day',1,'Jetzt fehlt die vordere Hälfte. Die Haut ist aus dünnem Kupfer, und innen hält sie ein Gerüst aus Eisen.',15,cam([0,0,500],0,5,1000,{target:[0,0,560],yaw:14,distance:560}),cut()),
 S('Die Wendeltreppe','day',.9,'Eine enge Wendeltreppe führt bis hinauf in die Krone. Das Gerüst hat Gustave Eiffel gebaut, der auch den Eiffelturm baute.',15,cam([0,0,560],10,3,170,{target:[0,0,770],yaw:-10,distance:150}),cut()),
 S('Lichter aus','night',.12,'Nachts leuchten die Fackel und die Krone über dem Hafen, und dahinter glitzert Manhattan.',14,cam([0,0,500],22,5,1000,{yaw:-14}),all(),sail()),
 S('Willkommen!','sunset',.95,'Sie war ein Geschenk aus Frankreich. Seit 1886 begrüßt sie alle, die mit dem Schiff nach New York kommen.',14,cam([0,0,480],-34,12,1000,{target:[0,0,500],yaw:-6,pitch:7,distance:1000}),all(),sail()),
];
const g=q=>Math.round(q*F*1e4)/1e4,v=l=>l.map(g),sc=k=>{if(k.target)k.target=v(k.target);if(k.distance)k.distance=g(k.distance)};
for(const s of scenes){sc(s.camera);if(s.camera.to)sc(s.camera.to);for(const a of s.actors){a.at=v(a.at);a.scale=g(a.scale??1)}for(const a of s.actions)if(a.do==='move')a.to=v(a.to)}
const story={id:'freiheitsstatue',name:'Freiheitsstatue',description:'Die Freiheitsstatue in New York aus 960.000 Steinen, mit Sockel und Festung, von außen und innen.',scenes};
const by=new Map();const get=i=>{if(!by.has(i)){let t;for(const p of['final/',D])try{t=JSON.parse(readFileSync(p+i+'.json'));break}catch{}by.set(i,t)}return by.get(i)};const bricks=new Map((existsSync(D+'../bricks')?readdirSync(D+'../bricks'):[]).map(f=>JSON.parse(readFileSync(D+'../bricks/'+f))).map(b=>[b.id,b]));const lib={brick:i=>e.BUILTIN.brick(i)??bricks.get(i),build:get};const bad=e.validateStory(story,lib);console.log('problems',JSON.stringify(bad));if(bad.length)process.exitCode=1;
const n=new Map();const c=i=>{if(!n.has(i))n.set(i,e.countPieces(get(i),lib));return n.get(i)};for(const s of scenes)console.log(s.title,s.actors.length,s.actors.reduce((t,a)=>t+c(a.build),0),e.sceneSeconds(s));writeFileSync('story.json',JSON.stringify(story));writeFileSync('needs.json',JSON.stringify([...by.keys()].filter(i=>!i.startsWith('freiheits'))));
