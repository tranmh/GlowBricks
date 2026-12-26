// out.json, final/ -> story.json, and the child in final/. Heights are in layers of 0.4 cells
import {readFileSync,writeFileSync} from 'fs';
const e=await import(new URL('../../../dist/engine/index.js',import.meta.url));const o=JSON.parse(readFileSync('out.json'));
// a child to compare with, 1.3 m tall next to the dinosaur: 8 cells, 20 layers
const kid={id:'t-rex-kind',name:'T-Rex: Kind',pieces:[]};const k=(brick,pos,color,rot,more={})=>kid.pieces.push({id:'k'+(kid.pieces.length+1),brick,pos,color,...(rot?{rot}:{}),...more});
for(const x of[0,2]){k('plate-1x2',[x,0,0],4);k('brick-1x1',[x,1,1],112);k('brick-1x1',[x,1,4],112)}for(let z=7;z<12;z++)k('plate-1x3',[0,1,z],14,1);
k('brick-1x1',[1,1,12],78);k('plate-1x3',[0,1,15],78,1);for(const x of[0,2])k('eye',[x,0,16],78,0,{accent:0});for(const z of[16,17])k('plate-1x1',[1,1,z],78);k('plate-1x3',[0,1,18],70,1);k('tile-1x3',[0,1,19],70,1);
writeFileSync('final/t-rex-kind.json',JSON.stringify(kid));
const rex=(f=()=>true)=>Object.entries(o).filter(([n,v])=>v.lo&&f(n)).map(([n,v])=>({id:n.toLowerCase().replaceAll(' ','-'),build:v.id,at:[v.lo[0]+v.size[0]/2,v.lo[1]+v.size[1]/2,v.lo[2]]}));
const back=n=>n.includes('hinten'),bones=n=>n.startsWith('Knochen');const cam=(target,yaw,pitch,distance,to)=>({target,yaw,pitch,distance,...(to?{to}:{})});
const S=(title,backdrop,lights,caption,duration,camera,actors=rex(),actions=[])=>({title,backdrop,lights,caption,duration,camera,actors,actions});
const all=f=>rex().map(a=>({actor:a.id,...f}));const child=(at,turn=0)=>({id:'kind',build:kid.id,at,turn,scale:9.5});
const scenes=[
 S('Der T-Rex','meadow',1,'Das ist ein Tyrannosaurus Rex aus genau einer Million Steinen. Vom Maul bis zur Schwanzspitze ist er fast 13 Meter lang!',15,cam([0,0,400],-32,8,980,{yaw:26,pitch:6,distance:1000})),
 S('Roaaar!','day',1,'Mit seinem Maul konnte er stärker zubeißen als jedes andere Tier an Land.',12,cam([-315,0,718.75],-50,4,330,{yaw:-14,pitch:2,distance:290}),rex(),[{do:'say',actor:'koerper-vorn-kopf',at:1.5,text:'Roaaar!'}]),
 S('Die Zähne','sunset',.95,'Seine größten Zähne waren so lang wie eine Banane. Wenn einer ausfiel, wuchs ein neuer nach.',13,cam([-345,0,681.25],-28,-4,170,{yaw:8,pitch:0,distance:150})),
 S('Kleine Arme','day',1,'Seine Arme waren winzig, mit nur zwei Fingern. Trotzdem waren sie sehr stark.',12,cam([-200,-30,375],-46,2,210,{yaw:-16,distance:180})),
 S('Bumm, bumm, bumm!','meadow',1,'Er lief auf zwei kräftigen Beinen. Wenn er losstampft, bebt der Boden!',13,cam([0,0,375],-24,5,1000,{target:[-20,0,250],yaw:-34,distance:760}),rex(),all({do:'hop',at:3,dur:4.5,times:4,height:32.5})),
 S('Von innen','day',1,'Jetzt schauen wir hinein. Du siehst die Wirbelsäule, die rosa Lunge, das rote Herz und den Bauch.',15,cam([0,0,437.5],-12,4,960,{target:[-130,0,462.5],yaw:6,distance:520}),rex(back)),
 S('Was hat er gefressen?','day',.85,'Nanu, was schwimmt denn da in seinem Bauch? Eine Quietscheente!',12,cam([-150,0,418.75],-10,3,330,{target:[-116,0,407.5],yaw:8,distance:110}),rex(back),[]),
 S('Das Skelett','cave',1,'So setzen Forscher sein Skelett zusammen, Knochen für Knochen. Das Kind daneben reicht ihm nicht einmal bis zum Knie.',16,cam([0,0,375],-26,7,1000,{yaw:18,distance:960}),[...rex(bones),child([-190,-90,0],20)],rex(bones).map((a,i)=>({do:'build',actor:a.id,at:.5+(i%6)*.4,dur:6}))),
 S('Lichter aus','night',.12,'Nachts leuchten nur seine Augen. Der T-Rex lebte vor 66 Millionen Jahren. Welche Farbe er hatte, weiß niemand genau. Gute Nacht!',16,cam([-315,0,725],-62,3,330,{target:[-100,0,475],yaw:-28,pitch:6,distance:860})),
];
const story={id:'t-rex',name:'T-Rex',description:'Ein Tyrannosaurus Rex aus genau 1.000.000 Steinen, von außen, von innen und als Skelett.',scenes};
const by=new Map();const get=i=>{if(!by.has(i))by.set(i,JSON.parse(readFileSync('final/'+i+'.json')));return by.get(i)};const lib={brick:i=>e.BUILTIN.brick(i),build:get};
const c=e.checkBuild(kid,lib),bad=e.validateStory(story,lib);console.log('kid',c.problems,c.warnings,c.analysis.size,'problems',JSON.stringify(bad));if(c.problems.length||c.warnings.length||bad.length||scenes.some(s=>s.actors.length>64))throw Error('the story does not play');
for(const s of scenes)console.log(s.title,s.actors.length,s.actors.reduce((t,a)=>t+e.countPieces(get(a.build),lib),0),e.sceneSeconds(s));writeFileSync('story.json',JSON.stringify(story));
