// node story.mjs : out.json + final/ of the current folder -> story.json. All z are layers of 0.4 cells
import {readFileSync,writeFileSync,readdirSync} from 'fs';
const e=await import(new URL('../../../dist/engine/index.js',import.meta.url));const o=JSON.parse(readFileSync('out.json')),X=o.extra,G=o.g;
const at=(x,y,z)=>[x-512,y-448,z].map(v=>Math.round(v*100)/100);
const town=Object.entries(o.parts).map(([k,p])=>({id:k.toLowerCase().replaceAll(' ','-'),build:p.id,at:at(p.lo[0]+p.size[0]/2,p.lo[1]+p.size[1]/2,p.lo[2])}));
const ex=(id,k,x,y,z,turn=0,more={})=>({id,build:X[k].id,at:at(x,y,z),...(turn?{turn}:{}),...more});
const cam=(t,yaw,pitch,distance,to)=>({target:at(...t),yaw,pitch,distance,...(to?{to:{...to,...(to.target?{target:at(...to.target)}:{})}}:{})});
const mv=(actor,to,a,dur,arc)=>({actor,at:a,dur,do:'move',to:at(...to),...(arc?{arc}:{})}),spin=(actor,dur,turns)=>({actor,at:0,dur,do:'spin',turns});
const head=(x0,y0,x1,y1)=>Math.round(Math.atan2(y1-y0,x1-x0)*180/Math.PI+90);
const MZ=29,MY=180.5,W=G-1;
const base={karussell:ex('karussell','karussell',330.5,225.5,G),kette:ex('kette','kette',822.5,490.5,G),tassen:ex('tassen','tassen',612.5,232.5,G),bahn:ex('bahn','bahn',300,MY,MZ,90),boot:ex('boot','boot',470,395,W,217),ballon:ex('ballon','ballon',600,520,269),car1:ex('car1','car1',112,102,18.5,90),rad:ex('rad','rad',394.5,608.5,G)};
const S=(title,backdrop,lights,caption,duration,camera,change={},actions=[])=>({title,backdrop,lights,caption,duration,camera,actors:[...town,...Object.values({...base,...change}).filter(Boolean)],actions:[spin('karussell',duration,duration/9),spin('kette',duration,duration/7),spin('tassen',duration,duration/8),...actions].filter(a=>change[a.actor]!==0)});
// a car follows its track in short steps; faster where it is lower, as in reality. from, to: shares of the way
const ride=(id,way,from,to,lift,{dt=.07,z=1,v0=9,g=11,slow=1}={})=>{const q=way.slice(Math.floor(from*way.length),Math.ceil(to*way.length)),top=Math.max(...q.map(p=>p[2])),peak=q.findIndex(p=>p[2]===top),step=(a,b)=>Math.hypot(b[0]-a[0],b[1]-a[1],(b[2]-a[2])/2.5);
 let t=0;const T=q.map((p,i)=>{if(i)t+=step(q[i-1],p)/(i<=peak?lift:slow*Math.sqrt(v0*v0+2*g*(top-p[2])/2.5));return t});const pos=u=>{let i=T.findIndex(x=>x>=u);if(i<0)i=T.length-1;if(!i)return q[0];const k=(u-T[i-1])/(T[i]-T[i-1]||1);return q[i].map((v,a)=>q[i-1][a]+(v-q[i-1][a])*k)};
 const dirs=[],acts=[];let last=null;const dirAt=u=>{const a=pos(Math.max(0,u-.12)),b=pos(Math.min(t,u+.12));return Math.hypot(b[0]-a[0],b[1]-a[1])<.6?null:head(a[0],a[1],b[0],b[1])};const start=dirAt(.2);last=start;
 while(t/dt+t/.25>340)dt*=1.05;const n=Math.floor(t/dt);for(let i=0;i<n;i++){const p=pos((i+1)*dt);acts.push(mv(id,[p[0],p[1],p[2]+z],Math.round(i*dt*1000)/1000,Math.round(dt*1000)/1000))}
 for(let u=.25;u<t;u+=.25){const d=dirAt(u);if(d===null)continue;let by=((d-last)%360+540)%360-180;if(Math.abs(by)<2)continue;acts.push({actor:id,at:Math.round((u-.25)*100)/100,dur:.25,do:'turn',by});last=d}
 const p=q[0];return{at:[p[0],p[1],p[2]+z,start],acts,sec:Math.ceil(t)+1}};
const go=(id,k,r)=>ex(id,k,r.at[0],r.at[1],r.at[2],r.at[3]);
const r1=ride('car1',o.ways.hy,.03,.80,17),r2=ride('car2',o.ways.wo,.02,.62,14),r3=ride('car3',o.ways.wa,.03,.80,16),r4=ride('car1',o.bob,.0,.66,20,{v0:22,g:7,z:1});console.log('rides',[r1,r2,r3,r4].map(r=>[r.sec,r.acts.length]));
const fw=[['f1','feuer1',430,730,.5],['f2','feuer2',512,745,2.5],['f3','feuer3',594,730,4.5]];
const scenes=[
 S('Willkommen in Glowropa','day',1,'Willkommen in Glowropa, dem Freizeitpark, in dem man an einem einzigen Tag durch ganz Europa reisen kann!',16,cam([512,430,25],-22,40,980,{yaw:16,pitch:34,distance:880}),{},[mv('ballon',[420,470,294],0,16),mv('bahn',[760,MY,MZ],0,16)]),
 S('Das große Tor','day',1,'Durch das große Tor geht es hinein. Oben fährt schon die Einschienenbahn vorbei. Hast du deine Eintrittskarte dabei?',13,cam([512,150,32.5],-24,16,230,{target:[512,190,32.5],yaw:6,pitch:22,distance:190}),{},[mv('bahn',[700,MY,MZ],0,13)]),
 S('Frankreich','day',1,'In Frankreich dreht sich das Pferdekarussell neben dem eisernen Turm. Es duftet nach frischen Crêpes.',13,cam([355,245,52.5],-26,24,240,{target:[350,240,42.5],yaw:14,pitch:28,distance:190})),
 S('Windmühlen und Tulpen','day',1,'In Holland blühen die Tulpen in allen Farben. Die Windmühlen warten auf den Wind.',12,cam([150,245,17.5],-22,26,190,{target:[150,250,17.5],yaw:16,pitch:30,distance:165})),
 S('Teezeit in England','day',1,'In England dreht man sich in riesigen Teetassen, bis einem schwindelig wird. Der Uhrturm zeigt, wann Teezeit ist.',13,cam([650,255,37.5],-30,28,220,{target:[640,250,30],yaw:10,pitch:32,distance:180})),
 S('Italien am Kanal','day',1,'In Italien gleitet eine Gondel leise über den Kanal. Auf dem Platz plätschert der Brunnen.',13,cam([870,262,17.5],16,42,170,{target:[870,264,17.5],yaw:-14,pitch:38,distance:140}),{car1:ex('gondel','gondel',838,257,W,90)},[mv('gondel',[918,257,W],0,13)]),
 S('Achterbahn Polarlicht','day',1,'Klack, klack, klack, hinauf auf den höchsten Berg der Achterbahn. Und jetzt: Hände hoch!',r1.sec,{...cam([r1.at[0],r1.at[1],r1.at[2]+10],-28,16,150,{yaw:24,pitch:20,distance:130}),follow:'car1'},{car1:go('car1','car1',r1)},r1.acts),
 S('Der Holzwurm','day',1,'Der Holzwurm ist eine Achterbahn ganz aus Holz. Sie rattert und knarzt, aber sie ist sehr stabil.',r2.sec,{...cam([r2.at[0],r2.at[1],r2.at[2]+5],-24,26,120,{yaw:22,pitch:30,distance:125}),follow:'car2'},{car1:go('car2','car2',r2)},r2.acts),
 S('Am Fjord','day',1,'Im hohen Norden schaukeln runde Boote durch den Fjord. Dahinter steht eine Kirche, die ganz aus Holz gebaut ist.',13,cam([190,455,22.5],-150,30,210,{target:[190,455,22.5],yaw:-190,pitch:34,distance:180})),
 S('Der Schneeberg','day',1,'In den Alpen sausen die Bobs dreimal um den Berg herum, vom Gipfel bis ins Tal.',r4.sec,cam([190,690,75],-32,24,390,{target:[190,690,75],yaw:22,pitch:30,distance:340}),{car1:go('car1','bob',r4)},r4.acts),
 S('Feuer und Eis','sunset',.9,'Auf Island glüht die Lava, und heißes Wasser schießt aus dem Boden. Der Lavablitz fährt mittendurch.',13,cam([500,775,45],-160,30,290,{target:[500,775,45],yaw:-200,pitch:34,distance:250})),
 S('Platsch!','day',1,'In Griechenland stehen weiße Häuser mit blauen Kuppeln. Und wer hier Achterbahn fährt, wird garantiert nass.',r3.sec,{...cam([r3.at[0],r3.at[1],r3.at[2]+5],-30,26,150,{yaw:20,pitch:32,distance:135}),follow:'car3'},{car1:go('car3','car3',r3)},r3.acts),
 S('Sonne, Stiere und Segel','day',1,'Im Süden liegt ein altes Segelschiff im Hafen. Der Kettenflieger dreht seine Runden, und die Füße baumeln in der Luft.',13,cam([840,460,37.5],-24,26,260,{target:[850,462,35],yaw:16,pitch:28,distance:210})),
 S('Das Schloss am See','sunset',.9,'Mitten im Park steht das Schloss. Vom Riesenrad und vom Boot aus sieht man es am besten.',14,cam([490,560,62.5],-20,16,380,{target:[490,580,67.5],yaw:14,pitch:20,distance:330}),{},[mv('boot',[425,455,W],0,14)]),
 S('Gute Nacht, Glowropa','night',.22,'Am Abend leuchten tausend Lichter, und über dem Schloss knallt das Feuerwerk. Gute Nacht, Glowropa, und bis morgen!',18,cam([500,560,87.5],-14,16,560,{target:[500,590,112.5],yaw:12,pitch:14,distance:500}),{car1:0,tassen:0,ballon:0,...Object.fromEntries(fw.map(([id,k,x,y])=>[id,ex(id,k,x,y,25,0,{hidden:true,scale:1.5})]))},fw.flatMap(([id,,,,t])=>[0,6,12].flatMap(d=>[{actor:id,at:t+d,dur:1.2,do:'show'},...(t+d+4.2<18?[{actor:id,at:t+d+3.2,dur:1,do:'hide'}]:[])]))),
];
const story={id:'glowropa',name:'Glowropa',description:`Ein erfundener Europa-Freizeitpark aus ${o.total.toLocaleString('de-DE')} Steinen: neun Länder, fünf Achterbahnen, Riesenrad, Einschienenbahn, Karussells, Märchenschloss, Hotels und fast 12.000 Besucher. Alle Bahnen und Gebäude sind eigene Entwürfe.`,scenes};
const by=new Map(readdirSync('final').map(f=>JSON.parse(readFileSync('final/'+f))).map(b=>[b.id,b]));const lib={brick:i=>e.BUILTIN.brick(i),build:i=>by.get(i)};const bad=e.validateStory(story,lib);console.log('problems',bad);if(bad.length)process.exit(1);
const n=new Map([...Object.values(o.parts),...Object.values(X)].map(v=>[v.id,v.n]));for(const s of scenes)console.log(s.title,s.actors.length,s.actors.reduce((t,a)=>t+n.get(a.build),0),e.sceneSeconds(s));writeFileSync('story.json',JSON.stringify(story));
