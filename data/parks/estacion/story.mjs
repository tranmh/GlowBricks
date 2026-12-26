// out.json, final/ -> story.json, checked by the engine. x, y in cells (24 a metre) from the corner of the pavilion (x to the right, y to the back), z in layers of 0.4 of a cell. The ground ends at G
import {readFileSync,writeFileSync,readdirSync} from 'fs';
const e=await import(new URL('../../../dist/engine/index.js',import.meta.url));const o=JSON.parse(readFileSync('out.json')),G=8,U=24,RAD=Math.PI/180;
const r2=v=>Math.round(v*100)/100||0,low=k=>k.toLowerCase().replaceAll(' ','-'),at=(x,y,h)=>[r2(x*U),r2(y*U),r2(G+h*U*2.5)],rot=([x,y],d)=>[x*Math.cos(d*RAD)-y*Math.sin(d*RAD),x*Math.sin(d*RAD)+y*Math.cos(d*RAD)];
// a build whose volume has its origin at p (metres), turned by d degrees and drawn s times as large
const put=(id,k,p=[0,0],d=0,s=1)=>{const v=o[k],[x,y]=rot(v.at,d);return{id,build:v.id,at:[r2(p[0]*U+x*s),r2(p[1]*U+y*s),r2(G+(v.at[2]-G)*s)],...(d%360?{turn:r2(d%360)}:{}),...(v.scale*s===1?{}:{scale:r2(v.scale*s*1e3)/1e3})}};
const some=r=>Object.keys(o).filter(k=>r.test(k)).map(k=>put(low(k),k));
const station=()=>[...some(/^(Pavillon|Halle|Dach|Schild)/),put('fahne','Fahne',[-.03,.1],194)];
const FIRS=[['Tanne gross',-1.15,.8,0,.9],['Tanne klein',-1.12,7.15,60,1.06],['Tanne klein',2.65,-1.25,200,.95],['Tanne klein',3.4,-3.45,100,1.02],['Tanne klein',2.1,-6.0,310,.96]];
const land=()=>[...some(/^(Boden|Ferne|Haus|Fels|Eimer)/),put('pinie','Pinie',[-2.4,14.2],0),put('palme-1','Palme',[3.0,-6.95],0),put('palme-2','Palme',[-2.6,11.8],140,.86),...FIRS.map(([k,x,y,d,s],i)=>put('tanne-'+(i+1),k,[x,y],d,s))];
const people=(l=['weg','platz','tuer','halle','fluegel'])=>l.map(k=>put('leute-'+k,'Leute '+k));
// the train: x: metres of the rear end of the engine; the coaches follow
const STOP=9.45,OFF=[['lok','Lok',0],['wagen-1','Wagen 1',-5.38],['wagen-2','Wagen 2',-10.76]],train=x=>OFF.map(([id,k,d])=>put(id,k,[x+d,0]));
const go=(x,t,dur)=>train(x).map(a=>({do:'move',actor:a.id,at:t,dur,to:a.at}));
const walk=(l,id,dx,dy,t,dur)=>{const a=l.find(q=>q.id===id);return{do:'move',actor:id,at:t,dur,to:[r2(a.at[0]+dx*U),r2(a.at[1]+dy*U),a.at[2]]}};
// the roofs rise one after the other and are gone, the tall hall also loses its upper wall
const UP=/^halle-\d-oben$/,lift=()=>[1,2,3].flatMap(g=>Object.entries(o).filter(([k,v])=>v.of==='bahnhof'&&(v.part===g||g===2&&UP.test(low(k)))).flatMap(([k])=>{const a=put(low(k),k),t=[1.2,2.0,1.6][g-1];return[{do:'move',actor:a.id,at:t,dur:4.2,to:[a.at[0],a.at[1],r2(a.at[2]+440)]},{do:'hide',actor:a.id,at:t+4.2}]}));
const all=(...a)=>[...station(),...land(),...people(...a)],open=(...a)=>all(...a).filter(q=>!q.id.startsWith('dach-')&&!UP.test(q.id));
const cam=(target,yaw,pitch,distance,to)=>({target,yaw,pitch,distance,...(to?{to}:{})});const S=(title,backdrop,lights,caption,duration,camera,actors,actions=[])=>({title,backdrop,lights,caption,duration,camera,actors,actions});
const A=all();
export const scenes=[
 S('Der spanische Bahnhof','snow',1,'Das ist der spanische Bahnhof in einem Freizeitpark in Deutschland. Er ist aus genau 1.000.000 Steinen gebaut.',14,cam(at(3.8,.6,2.7),-52,17,600,{target:at(3.8,.6,2.7),yaw:-28,pitch:14,distance:560}),A,[walk(A,'leute-weg',.1,1.6,0,14)]),
 S('Davor stehen und schauen','snow',1,'So sieht man den Bahnhof, wenn man davorsteht. Die Tannen sind ganz weiß, als hätte es geschneit. Und wohin gehört der gelbe Kasten? Da kommt der Müll hinein!',15,cam(at(1.7,0,2.75),-40,-6,352,{target:at(1.9,0,2.8),yaw:-39,pitch:-6,distance:335}),all(['weg','tuer','halle','fluegel']),[walk(A,'leute-weg',.1,1.6,0,15)]),
 S('Was steht auf dem Schild?','day',1,'Auf dem Schild steht ESTACIÓN. Das ist Spanisch und heißt Bahnhof. Daneben hängt die Fahne von Spanien: rot, gelb, rot.',14,cam(at(-1.1,1.5,4.2),-40,-3,160,{target:at(-1.1,1.6,4.2),yaw:-32,pitch:0,distance:130}),A),
 S('Blumen aus Kacheln','day',1,'An den Wänden blühen Blumen aus Kacheln, weiß und gelb auf grün. Bunte Kacheln heißen auf Spanisch Azulejos.',14,cam(at(.55,-.05,2.2),-24,2,66,{target:at(.55,-.05,3.3),yaw:-10,pitch:0,distance:62}),A),
 S('Gitter wie halbe Sonnen','day',1,'Die Gitter sind aus dünnem Eisen. Sie sehen aus wie halbe Sonnen mit vielen Strahlen, und dazwischen kann man hindurchschauen.',14,cam(at(2.05,0,3.45),-14,-6,110,{target:at(6.6,0,5.3),yaw:-20,pitch:-8,distance:180}),A.filter(a=>a.id!=='palme-1')),
 S('Schleifen und Kugeln','day',1,'Am Geländer hängen grüne Zweige mit goldenen Schleifen und roten Kugeln. Dahinter sitzen Leute auf den Bänken und ruhen sich aus.',14,cam(at(5.4,-3.4,1.2),-62,15,165,{target:at(5.4,-4.9,1.15),yaw:-72,pitch:18,distance:135}),all().filter(a=>!/^(tanne-[345]|palme-1)$/.test(a.id))),
 S('Der Zug kommt!','day',1,'Tschu-tschu! Hier hält die Panoramabahn. Sie fährt schon seit 1975 durch den Park und hält an vier Bahnhöfen.',15,cam(at(-3.5,9.2,1.7),-128,12,330,{target:at(1.,9.2,2.0),yaw:-142,pitch:13,distance:330}),[...all(['tuer','halle','fluegel']).filter(a=>!/^palme-2|pinie/.test(a.id)),...train(-11)],go(STOP,0,15)),
 S('Dächer hoch!','day',1,'Schwupp, die Dächer fliegen davon! Jetzt siehst du die Bänke, die Koffer und die Leute, die auf den Zug warten.',15,cam(at(4.4,2.4,2.4),-34,24,600,{target:at(4.6,3.2,1.5),yaw:-20,pitch:42,distance:470}),A,lift()),
 S('Alle einsteigen','day',1,'Da rollt der Zug in die Halle und bleibt stehen. Der Lokführer hat eine rote Jacke an. An der Wand steht, wo der Zug überall hält.',15,cam(at(5.6,7.2,1.8),-14,34,360,{target:at(6.7,8.2,1.7),yaw:2,pitch:30,distance:250}),[...open(),...train(-7)],go(STOP,0,11)),
 S('Gute Reise!','day',1,'Der Zug fährt weiter nach Russland, Deutschland und England. So heißen die anderen Bahnhöfe im Park. Eine Runde dauert 15 Minuten.',15,cam(at(11.,9.5,1.6),142,11,250,{target:at(17.,9.5,1.6),yaw:160,pitch:10,distance:250}),[...all(['tuer','halle','fluegel']),...train(STOP)],go(STOP+13,2,13)),
 S('Die Lampen gehen an','sunset',.5,'Es wird Abend. Unter den Dächern leuchten rote und gelbe Lampen, immer abwechselnd. In den weißen Tannen glitzern kleine Lichter.',15,cam(at(2.4,-.6,2.9),-48,4,380,{target:at(2.4,-.6,2.9),yaw:-36,pitch:2,distance:330}),all(['weg','tuer','halle','fluegel']),[walk(A,'leute-weg',.1,1.6,0,15)]),
 S('Gute Nacht, Bahnhof!','night',.22,'Der letzte Zug ist weg, und alle sind nach Hause gegangen. Nur die Lampen sind noch wach. Gute Nacht, Bahnhof!',14,cam(at(2.6,-.6,2.8),-40,5,340,{target:at(3.4,.4,3.0),yaw:-46,pitch:13,distance:560}),[...station(),...land()]),
];
const story={id:'der-spanische-bahnhof',name:'Der spanische Bahnhof',description:'Ein Bahnhof mit grünen Balken, Kacheln voller Blumen und Gittern wie halbe Sonnen, mit einem kleinen Zug: nach einem Foto aus dem spanischen Teil eines Freizeitparks in Deutschland.',scenes};
const by=new Map(readdirSync('final').map(f=>JSON.parse(readFileSync('final/'+f))).map(b=>[b.id,b]));const lib={brick:i=>e.BUILTIN.brick(i),build:i=>by.get(i)};const bad=e.validateStory(story,lib);console.log('problems',JSON.stringify(bad).slice(0,900));if(bad.length)process.exitCode=1;
const n=new Map(Object.values(o).map(v=>[v.id,v.n]));for(const s of scenes)console.log(s.title,'actors',s.actors.length,'actions',s.actions.length,'bricks',s.actors.reduce((t,a)=>t+(n.get(a.build)??1),0),'seconds',e.sceneSeconds(s));writeFileSync('story.json',JSON.stringify(story));
