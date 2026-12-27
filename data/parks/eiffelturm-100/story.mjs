// node story.mjs : out.json + final/ -> story.json
import {readFileSync,writeFileSync,readdirSync} from 'fs';
const e=await import('../../../dist/engine/index.js');const o=JSON.parse(readFileSync('out.json')),[P1,P2,P3]=o.plat,MID=126;
const actors=Object.entries(o.parts).map(([k,p])=>({id:k.toLowerCase().replaceAll(' ','-'),build:p.id,at:[p.lo[0]+p.size[0]/2-MID,p.lo[1]+p.size[1]/2-MID,p.lo[2]]}));
const cam=(target,yaw,pitch,distance,to)=>({target,yaw,pitch,distance,...(to?{to}:{})});
const glow=(to,dur=.1)=>actors.filter(a=>a.id.startsWith('turm')).map(a=>({actor:a.id,at:0,dur,do:'glow',to}));
const S=(title,backdrop,lights,caption,duration,camera,actions=[])=>({title,backdrop,lights,caption,duration,camera,actors,actions});
const scenes=[
 S('Der Eiffelturm','day',.9,'Das ist der Eiffelturm in Paris! Der echte Turm ist 330 Meter hoch. Unserer ist hundertmal kleiner. Trotzdem wäre er aus echten Steinen höher als dein Zimmer.',14,cam([0,0,380],-24,6,950,{yaw:-38,pitch:7,distance:940})),
 S('Vier starke Beine','day',.9,'Der Turm steht auf vier starken Beinen. Unten stecken sie in dicken Steinblöcken. Zwischen den Beinen wölben sich vier große Bögen.',13,cam([0,-20,74],-20,3,300,{target:[0,-10,78],yaw:-4,pitch:2,distance:270})),
 S('Eisen und ganz viel Luft','day',.9,'Schau mal durch die Beine hindurch! Überall sind Kreuze aus Eisen, und dazwischen ist nur Luft. So kann der Wind einfach durchpusten. Findest du den gelben Aufzug?',13,cam([45,-45,62],38,8,150,{target:[42,-42,82],yaw:22,pitch:4,distance:140})),
 S('Die erste Plattform','day',.9,'Auf der ersten Plattform kann man rundherum spazieren gehen. In den roten Häuschen gibt es etwas zu essen. Und in der Mitte schaut man durch ein großes Loch nach unten!',14,cam([0,-6,P1+4],-14,33,190,{yaw:8,pitch:30,distance:175})),
 S('Die zweite Plattform','day',.9,'Noch höher liegt die zweite Plattform. Hier rücken die vier Beine ganz eng zusammen. Hinter den hellen Fenstern ist es gemütlich warm.',13,cam([0,0,P2+6],-40,20,165,{yaw:-14,pitch:24,distance:155})),
 S('Ganz oben','day',.9,'Ganz oben ist es windig! Über der dritten Plattform sitzt eine kleine Kuppel mit einem Leuchtfeuer. Darauf steht die Antenne, damit alle Radio hören können.',13,cam([0,0,P3+58],-30,8,185,{target:[0,0,P3+60],yaw:-8,pitch:5,distance:175})),
 S('Einmal rundherum','sunset',.8,'Komm, wir fliegen einmal um den Turm herum! Er sieht von allen vier Seiten gleich aus. Die Sonne geht unter, und langsam gehen die Lichter an.',20,cam([0,0,380],-30,8,950,{yaw:330,pitch:8,distance:950}),glow(.22,18)),
 S('Der goldene Turm','night',.06,'Gute Nacht, Paris! Jetzt gehen am Eiffelturm die Lichter an. Er leuchtet ganz golden, und oben blinkt das Leuchtfeuer. Bonne nuit, das heißt gute Nacht!',16,cam([0,0,380],-28,6,950,{yaw:-14,pitch:5,distance:940}),glow(.27)),
];
const story={id:'eiffelturm-1-100',name:'Eiffelturm 1:100',description:`Der Eiffelturm im Maßstab 1:100 aus ${o.total.toLocaleString('de-DE')} Steinen: 1 Zelle = 8 mm, 1 Lage = 4 mm, zusammen 3,30 m hoch. Offenes Gitter aus Eisenbraun mit vier großen Bögen, drei Plattformen, Kuppel und Antenne. Nachts leuchtet er golden.`,scenes};
const by=new Map(readdirSync('final').map(f=>JSON.parse(readFileSync('final/'+f))).map(b=>[b.id,b]));const lib={brick:i=>e.BUILTIN.brick(i),build:i=>by.get(i)};const bad=e.validateStory(story,lib);console.log('problems',bad.length,bad.slice(0,8));if(bad.length)process.exit(1);
console.log('actors',actors.length,'bricks',o.total);for(const s of scenes)console.log(s.title,'| s',e.sceneSeconds(s));writeFileSync('story.json',JSON.stringify(story));
