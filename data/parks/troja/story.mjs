import {readFileSync,writeFileSync,readdirSync} from 'fs';
const e=await import(new URL('../../../dist/engine/index.js',import.meta.url));const o=JSON.parse(readFileSync('out.json')),X=o.extra,[NX,NY,NZ]=o.dim,V=readFileSync('v.raw');
// Heights are written in half cells: U turns the level on which something stands into layers, cameras look at 1.25 times the height
const U=h=>Math.floor(h*1.25+.5),WATER=U(6)-1.25; // the ships lie half a cell deep in the water
const at=(x,y,z)=>[x-300,y-360,z],top=(x,y)=>{let z=NZ-1;while(z&&!V[x+NX*(y+NY*z)])z--;return z+1};
const town=(roof=true,war=true)=>Object.entries(o.parts).filter(([k])=>(roof||!k.startsWith('Dach'))&&(war||!k.startsWith('Heer'))).map(([k,p])=>({id:k.toLowerCase().replaceAll(' ','-'),build:p.id,at:at(p.lo[0]+p.size[0]/2,p.lo[1]+p.size[1]/2,p.lo[2])}));
const CX=305,horse=(y,z,k='horse')=>({id:'pferd',build:X[k].id,at:at(CX,y,U(z)),turn:180,scale:.5});
const ships=(l)=>l.map(([x,y,t],i)=>({id:'schiff-'+(i+1),build:X.ship.id,at:at(x,y,WATER),turn:t}));
const look=([x,y,z])=>at(x,y,z*1.25);
const cam=(target,yaw,pitch,distance,to)=>({target:look(target),yaw,pitch,distance,...(to?{to:{...to,...(to.target?{target:look(to.target)}:{})}}:{})});
const S=(title,backdrop,lights,caption,duration,camera,actors,actions=[])=>({title,backdrop,lights,caption,duration,camera,actors,actions});
const mv=(actor,to,a,dur)=>({actor,at:a,dur,do:'move',to:at(to[0],to[1],to[2]===SEA?WATER:U(to[2]))});
const HZ=16,SEA=-1;
// a flame is four layers high: at 1.2 times the old scale it is as high as before
const fire=[];for(const[x,y]of[[150,420],[190,470],[120,520],[230,400],[245,440],[380,410],[420,450],[470,500],[500,560],[455,400],[360,440],[150,600],[210,640],[420,640],[280,520],[345,515],[195,575],[395,600],[330,600],[250,620],[100,470],[520,450]])fire.push({id:'feuer-'+(fire.length+1),brick:'flame',at:at(x,y,top(x,y)-1),scale:(6+fire.length%3*2)*1.2,glow:1,effect:'flicker'});
const scenes=[
 S('Troja','day',1,'Das ist Troja, die berühmte Stadt mit den starken Mauern. Sie ist aus genau 1.000.000 Steinen gebaut.',14,cam([300,345,20],-28,35,900,{yaw:24,pitch:31,distance:830}),[...town(),horse(232,14),...ships([[300,45,20],[90,30,-15],[590,20,10]])]),
 S('Die Schiffe der Griechen','day',1,'Die alte Sage erzählt: Mit vielen Schiffen kamen die Griechen. Sie wollten die schöne Helena zurückholen.',13,cam([380,110,16],-48,17,230,{target:[330,120,18],yaw:-15,pitch:20,distance:260}),[...town(),...ships([[305,48,150]])]),
 S('Zwei Heere','day',1,'Zehn Jahre lang kämpften die Griechen und die Trojaner vor der Stadt. Keiner konnte gewinnen.',12,cam([330,232,16],72,20,170,{target:[290,235,16],yaw:40,pitch:24,distance:210}),town()),
 S('Mauern und Türme','sunset',1,'Denn die Mauern der Burg waren hoch und dick. Durch das große Tor kam nur, wer hinein durfte.',13,cam([305,440,50],-24,13,190,{target:[305,470,58],yaw:14,pitch:17,distance:240}),town()),
 S('Im Palast','day',.8,'Wir nehmen das Dach ab: In der Halle sitzt König Priamos auf seinem goldenen Thron. In der Mitte brennt das Feuer.',14,cam([305,570,84],-18,46,170,{target:[305,578,80],yaw:12,pitch:42,distance:120}),town(false)),
 S('Das hölzerne Pferd','sunset',1,'Da hatte der kluge Odysseus eine Idee. Die Griechen segelten fort und ließen ein riesiges Pferd aus Holz zurück.',14,cam([305,206,34],140,9,105,{target:[305,185,34],yaw:168,pitch:13,distance:150}),[...town(true,false),horse(212,13.5),...ships([[265,60,0],[305,40,0],[350,62,0]])],[mv('schiff-1',[250,18,SEA],0,14),mv('schiff-2',[305,12,SEA],0,14),mv('schiff-3',[372,20,SEA],0,14)]),
 S('Durch das Tor','day',1,'Ein Geschenk!, riefen die Trojaner. Sie zogen das Pferd durch das Tor bis auf den Marktplatz.',14,cam([305,300,30],-38,20,190,{target:[305,350,32],yaw:-16,pitch:32,distance:210}),[...town(true,false),horse(240,14)],[mv('pferd',[CX,285,HZ],0,4),mv('pferd',[CX,335,18],4,5),mv('pferd',[CX,361,18],9,3)]),
 S('In der Nacht','night',.3,'Doch im Bauch des Pferdes saßen Griechen! Als alle schliefen, kletterten sie leise die Leiter hinunter.',13,cam([305,361,34],-62,14,95,{target:[303,361,34],yaw:-84,pitch:12,distance:70}),[...town(true,false),horse(361,18,'horseOpen')]),
 S('Das Ende von Troja','night',.22,'Sie öffneten das Tor für ihre Freunde, die zurückgekommen waren. So gewannen sie, und Troja ging in Flammen auf.',14,cam([305,440,40],-30,22,520,{target:[305,450,40],yaw:8,pitch:27,distance:620}),[...town(true,false),horse(361,18,'horseOpen'),...fire]),
 S('Troja heute','sunset',1,'Ob es das Pferd wirklich gab, weiß niemand. Aber die Reste der alten Mauern kann man heute in der Türkei besuchen.',14,cam([305,470,50],150,24,600,{target:[305,440,40],yaw:205,pitch:30,distance:780}),[...town(true,false),horse(361,18)]),
];
const story={id:'troja',name:'Troja',description:'Troja aus 1.000.000 Steinen: Burg, Palast, Unterstadt, das Lager der Griechen und das hölzerne Pferd. Frei nachgebaut nach der Sage und den Ausgrabungen.',scenes};
const by=new Map(readdirSync('final').map(f=>JSON.parse(readFileSync('final/'+f))).map(b=>[b.id,b]));const lib={brick:i=>e.BUILTIN.brick(i),build:i=>by.get(i)};const bad=e.validateStory(story,lib);console.log('problems',bad);if(bad.length)process.exitCode=1;
const n=new Map([...Object.values(o.parts),...Object.values(X)].map(v=>[v.id,v.n]));for(const s of scenes)console.log(s.title,s.actors.length,s.actors.reduce((t,a)=>t+(a.build?n.get(a.build):1),0),e.sceneSeconds(s));writeFileSync('story.json',JSON.stringify(story));
