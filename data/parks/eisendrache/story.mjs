// out.json, masse.json, final/ -> story.json, checked by the engine. x, y in metres from the middle of the neck (x to the right, y to the back), h metres above the ground; the scene has 40 cells and 100 layers a metre. The ground ends at G
import {readFileSync,writeFileSync,readdirSync} from 'fs';
const e=await import(new URL('../../../dist/engine/index.js',import.meta.url));const o=JSON.parse(readFileSync('out.json')),{up,low,ribs}=JSON.parse(readFileSync('masse.json')),G=10,U=40,RAD=Math.PI/180;
const r2=v=>Math.round(v*100)/100||0,slug=k=>k.toLowerCase().replaceAll(' ','-'),at=(x,y,h)=>[r2(x*U),r2(y*U),r2(G+h*U*2.5)],rot=([x,y],d)=>[x*Math.cos(d*RAD)-y*Math.sin(d*RAD),x*Math.sin(d*RAD)+y*Math.cos(d*RAD)];
// a build whose volume has its origin at p (metres), turned by d degrees, drawn s times as large, lifted by up metres
const put=(id,k,p=[0,0],d=0,s=1,lift=0,more={})=>{const v=o[k],[x,y]=rot(v.at,d);return{id,build:v.id,at:[r2(p[0]*U+x*s),r2(p[1]*U+y*s),r2(G+(v.at[2]-G)*s+lift*100)],...(d%360?{turn:r2((d%360+360)%360)}:{}),...(v.scale*s===1?{}:{scale:r2(v.scale*s*1e4)/1e4}),...more}};
const all=(of,...a)=>Object.entries(o).filter(([,v])=>v.of===of).map(([k])=>put(slug(k),k,...a));
const dragon=()=>all('drache'),WHEEL=[[-4.8,22],74],FRAMES=6;
const TREES=[['weide-1','Weide',[4.5,1.4],0,1],['tanne-1','Tanne',[-2.6,-.9],0,.8],['tanne-2','Tanne',[3.5,-1.5],70,.62],['tanne-3','Tanne',[-6.3,1.9],140,1.35],['kiefer-1','Kiefer',[-3.6,-2.7],20,.85],['foehre','Foehre',[-2.2,8.7],0,1.0]];
const land=()=>[...all('boden'),...all('ferne'),...all('fels'),...all('gleis',[2.25,-5.05],25),put('rad-0','Rad 0',...WHEEL),put('radstuetze','Radstuetze',...WHEEL),...TREES.map(([i,k,p,d,s])=>put(i,k,p,d,s))];
const people=()=>['links','rechts','hinten'].map(k=>put('leute-'+k,'Leute '+k));
// the big wheel turns as in a film: six positions 2.5 degrees apart, then a gondola stands where the one before it stood
const spare=()=>[1,2,3,4,5].map(i=>put('rad-'+i,'Rad '+i,...WHEEL,1,0,{hidden:true})),turning=(sec,step=.2)=>{const l=[];for(let i=0;(i+1)*step<sec-.01;i++){const t=r2((i+1)*step);l.push({actor:'rad-'+(i+1)%FRAMES,at:t,do:'show'},{actor:'rad-'+i%FRAMES,at:t,do:'hide'})}return l};
// the train on the straight track behind the dragon; x: its rear end. It starts inside of the rock
const SLOPE=.04,train=x=>all('zug',[x,0],0,1,SLOPE*(x+12)+.012),X0=-18.95,X1=-1.4,ride=(a,b,t,dur)=>train(a).map((q,i)=>({do:'move',actor:q.id,at:t,dur,to:train(b)[i].at}));
// the front of the cage is lifted a little, comes forwards below the tongue, then goes aside to the right and is gone
const front=q=>q.id.startsWith('gitter'),open=t=>dragon().filter(front).flatMap(a=>{const p=(x,y,h)=>[a.at[0]+x*U,a.at[1]+y*U,a.at[2]+h*100].map(r2),mv=(s,dur,to)=>({do:'move',actor:a.id,at:t+s,dur,to});return[mv(0,.5,p(0,0,.015)),mv(.5,1.7,p(0,-.25,.015)),mv(2.2,1.6,p(1.7,-.35,.015)),mv(3.8,1.4,p(3.3,-1.1,.015)),{do:'hide',actor:a.id,at:t+5.2}]});
const cam=(target,yaw,pitch,distance,to,follow)=>({target,yaw,pitch,distance:distance*U,...(to?{to:{...to,...(to.distance?{distance:to.distance*U}:{})}}:{}),...(follow?{follow}:{})}),S=(title,backdrop,lights,caption,duration,camera,actors,actions=[])=>({title,backdrop,lights,caption,duration,camera,actors,actions});
const A=()=>[...dragon(),...land()],no=(l,r)=>l.filter(a=>!r.test(a.id)),B=()=>[...A(),...people()];
// a place of the head (forwards from the hinge, to the left side of the dragon, up), as in plan.py
const H=(p,s,q)=>{const t=12*RAD,f=p+.24;return at(-Math.sin(t)*f+Math.cos(t)*s,.30-Math.cos(t)*f-Math.sin(t)*s,2.55+q)};
export const scenes=[
 S('Der eiserne Drache','snow',1,'Schau mal, ein Drache! Sein Vorbild steht in einem Freizeitpark in Deutschland. Dieser hier ist aus genau 1.000.000 Steinen gebaut.',14,cam(at(-.3,0,2.5),-6,11,13.5,{target:at(0,0,2.2),yaw:22,pitch:8,distance:11}),B()),
 S('Ganz nah am Gleis','snow',1,'So sieht man ihn, wenn man am Gleis der Achterbahn steht. Er reckt den Hals hoch und reißt das Maul weit auf.',14,cam(at(.2,0,2.72),25,-5.7,11,{target:at(.15,0,2.7),yaw:26.5,pitch:-5.7,distance:10.6}),A()),
 S('Das grüne Auge','day',1,'Sein Auge leuchtet grün. Darüber sitzt eine goldene Braue, die sich am Ende einrollt wie eine Schnecke.',13,cam(H(.45,.3,.40),50,3,3.3,{target:H(.42,.3,.42),yaw:64,pitch:6,distance:2.7}),A()),
 S('Mund auf!','day',1,`Sag mal Ah! Oben hat der Drache ${up} spitze Zähne und unten ${low}. Seine lange rote Zunge hängt in Wellen heraus.`,15,cam(H(1.05,0,-.35),6,1,4.2,{target:H(.8,0,-.28),yaw:14,pitch:-1,distance:2.5}),A()),
 S('Zahnräder und Nieten','day',1,'Der Drache sieht aus wie eine große Maschine. An jeder Seite sitzen zwei Zahnräder, und überall siehst du runde Nieten.',14,cam(at(1.1,.1,1.0),62,8,4.6,{target:at(1.1,.25,1.05),yaw:84,pitch:6,distance:3.8}),no(A(),/^weide|tanne-2/)),
 S('Die Flügel','day',1,'Seine Flügel sehen aus wie die von einer Fledermaus. Man könnte meinen, sie sind aus vielen Stücken Blech zusammengenäht.',13,cam(at(1.45,.6,2.1),14,4,4.4,{target:at(.2,.6,2.3),yaw:3,pitch:3,distance:7.2}),no(A(),/^weide/)),
 S('Was leuchtet da?','day',.6,'Der Hals ist hohl wie ein Käfig. Schwupp, das Gitter geht auf! Drinnen steht ein Korb aus Eisen mit einem Feuer aus Steinen.',15,cam(at(0,-.2,1.6),14,5,7.4,{target:at(0,-.1,1.15),yaw:6,pitch:7,distance:4.8}),no(A(),/^(tanne-2|weide)/),open(2)),
 S('Da kommt der Zug!','day',1,'Aus dem Tunnel im Felsen kommt ein Zug. Er rollt genau hinter dem Drachen vorbei. Festhalten!',15,cam(at(-2.6,2,2.7),12,8,14,{target:at(-.6,1,2.5),yaw:28,pitch:7,distance:12}),[...no(B(),/^tanne-2/),...train(X0)],ride(X0,X1,0,15)),
 S('Von hinten','day',1,'Und so sieht der Drache von hinten aus. Sein Rücken hat rote Schuppen, die übereinander liegen wie Dachziegel. Da rollt auch wieder der Zug!',14,cam(at(0,1.2,2.5),186,29,9.5,{target:at(0,.8,2.5),yaw:200,pitch:27,distance:8.6}),[...no(A(),/^foehre/),...train(-15)],ride(-15,X1,0,14)),
 S('Das Riesenrad','day',1,'Hinter dem Drachen dreht sich langsam ein großes Riesenrad. Seine Gondeln sind grün. Von dort oben sieht der Drache bestimmt ganz klein aus.',15,cam(at(-3.6,10,6.0),17,-1,24.8,{target:at(-3.9,12,6.4),yaw:14,pitch:-2,distance:23}),[...no(A(),/^(tanne-2|foehre)/),...spare()],turning(15)),
 S('Es wird Abend','sunset',.45,'Die Sonne geht unter. Jetzt glüht es rot zwischen den Rippen, und das grüne Auge passt auf.',14,cam(at(.1,0,2.4),34,4,11,{target:at(.1,0,2.4),yaw:20,pitch:2,distance:9.5}),B()),
 S('Der Drache leuchtet','night',.1,'In der Nacht leuchtet das Feuer durch alle Ritzen. Aber keine Angst: Er ist ja nur aus Steinen gebaut.',15,cam(at(0,-.2,2.2),12,3,8.2,{target:at(0,-.2,2.35),yaw:36,pitch:0,distance:7.2}),A()),
 S('Gute Nacht, Drache!','night',.24,'Alle Leute sind nach Hause gegangen. Nur das Riesenrad dreht noch eine Runde. Gute Nacht, eiserner Drache!',15,cam(at(-.6,0,3.0),20,5,13,{target:at(-1.2,2,3.7),yaw:22,pitch:7,distance:19}),[...no(A(),/^tanne-2/),...spare()],turning(15)),
];
const story={id:'der-eiserne-drache',name:'Der eiserne Drache',description:'Ein großer Drache aus Eisen mit grünen Augen und einem Hals aus Rippen, in dem ein Feuer glüht, neben einer Achterbahn: nach einem Foto aus einem Freizeitpark in Deutschland.',scenes};
const by=new Map(readdirSync('final').map(f=>JSON.parse(readFileSync('final/'+f))).map(b=>[b.id,b]));const lib={brick:i=>e.BUILTIN.brick(i),build:i=>by.get(i)};const bad=e.validateStory(story,lib);console.log('problems',JSON.stringify(bad).slice(0,900));if(bad.length)process.exitCode=1;
const n=new Map(Object.values(o).map(v=>[v.id,v.n]));for(const s of scenes)console.log(s.title,'actors',s.actors.length,'actions',s.actions.length,'bricks',s.actors.reduce((t,a)=>t+(n.get(a.build)??1),0),'seconds',e.sceneSeconds(s));writeFileSync('story.json',JSON.stringify(story));
