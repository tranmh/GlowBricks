import {readFileSync,writeFileSync,readdirSync} from 'fs';
const e=await import(new URL('../../../dist/engine/index.js',import.meta.url));const o=JSON.parse(readFileSync('out.json'));const CY=365,K=10,W=18.75,Z=-85; // heights are layers of 0.4 cells. A tile of the sea is K layers thick and ends at W, where the black line of the ship is (layer o.wl)
const id=s=>s.toLowerCase().replaceAll(' ','-');
const ship=(z,f=()=>true)=>Object.entries(o.parts).filter(([k])=>f(k)).map(([k,p])=>({id:id(k),build:p.id,at:[p.lo[0]+p.size[0]/2,p.lo[1]+p.size[1]/2-CY,p.lo[2]+z]}));
const sea=()=>[[-1,-1],[1,-1],[-1,1],[1,1]].map(([a,b],i)=>({id:'sea-'+(i+1),build:o.extra.sea.id,at:[a*64*K,b*64*K,W-K],scale:K}));
const foam=()=>[0,1,2].map(k=>{const f=o.extra['foam'+k];return{id:'foam-'+(k+1),build:f.id,at:[(f.lo[0]+f.size[0]/2)*3,(f.lo[1]+f.size[1]/2)*3+f.off[1]-CY,W],scale:3}});
const G=[[150,-330,412.5,40],[-190,-250,525,60],[210,60,375,20],[-160,120,475,75],[120,330,325,50],[-230,-60,312.5,30]];
const gulls=()=>G.map(([x,y,z,t],i)=>({id:'gull-'+(i+1),build:o.extra.gull.id,at:[x,y,z],scale:1.3,turn:t}));
const sail=d=>[...sea().map(a=>({actor:a.id,at:0,dur:d,do:'move',to:[a.at[0],Math.min(1000,a.at[1]+40),a.at[2]]})),...gulls().map((a,i)=>({actor:a.id,at:0,dur:d,do:'move',to:[a.at[0]+(i%2?50:-40),a.at[1]-120,a.at[2]+(i%3)*22.5-15]}))];
const cam=(target,yaw,pitch,distance,to)=>({target,yaw,pitch,distance,...(to?{to}:{})});
const S=(title,backdrop,lights,caption,duration,camera)=>({title,backdrop,lights,caption,duration,camera,actors:[...ship(Z),...sea(),...foam(),...gulls()],actions:sail(duration)});
const dock=[-165,-80,5,90,175,255].map((y,i)=>({id:'block-'+(i+1),build:o.extra.block.id,at:[0,y,0],scale:1}));
const scenes=[
 S('Die Gorch Fock','day',1,'Das ist die Gorch Fock, das Segelschulschiff der Deutschen Marine, gebaut aus 975.000 Steinen.',14,cam([0,0,356.25],52,7,1000,{yaw:78,distance:985})),
 S('Der goldene Albatros','day',1,'Vorn am Bug breitet ein goldener Albatros seine Flügel aus. Er führt das Schiff über die Meere.',12,cam([10,-325,106.25],40,5,190,{target:[15,-285,100],yaw:66,distance:210})),
 S('Dreiundzwanzig Segel','sunset',1,'23 Segel fangen den Wind. Zusammen sind sie fast so groß wie acht Tennisplätze.',13,cam([0,-140,412.5],22,2,620,{yaw:-28,pitch:6,distance:660})),
 S('An Deck','day',1,'An Deck ist die Mannschaft angetreten. In den Masten gibt es keinen Motor: Alle Segel werden von Hand gesetzt.',13,cam([0,-20,93.75],118,34,250,{target:[0,60,93.75],yaw:80,pitch:30,distance:240})),
 S('Am Steuer','day',1,'Ganz hinten stehen drei Steuerräder hintereinander. Bei Sturm halten viele Hände das Schiff auf Kurs.',12,cam([0,285,131.25],168,22,150,{target:[0,285,131.25],yaw:140,pitch:30,distance:135})),
 {title:'Der Blick hinein',backdrop:'day',lights:.95,caption:'Im Dock schauen wir hinein: Kojen, Tische, Kombüse, der grüne Motor und ganz unten der schwere Ballast.',duration:15,camera:cam([0,-150,125],90,8,400,{target:[0,140,125],yaw:86,pitch:9,distance:380}),actors:[...ship(20,k=>k.startsWith('Hull')&&k.endsWith('starboard')),...dock],actions:[]},
 S('Hoch hinauf','sunset',.95,'45 Meter ragen die Masten über das Wasser. Von dort oben sieht man bis zum Horizont.',13,cam([0,30,375],-70,14,420,{target:[0,40,650],yaw:-115,pitch:12,distance:360})),
 S('Lichter auf See','night',.2,'In der Nacht leuchten die Bullaugen, und an Backbord brennt die rote Positionslampe.',13,cam([0,-60,187.5],58,6,560,{target:[0,60,187.5],yaw:88,distance:600})),
 S('Mast- und Schotbruch!','sunset',1,'Die Gorch Fock segelt seit 1958 um die Welt. Mast- und Schotbruch, und immer eine Handbreit Wasser unter dem Kiel!',14,cam([0,0,356.25],126,9,985,{yaw:102,pitch:6,distance:1000})),
];
const story={id:'gorch-fock',name:'Gorch Fock',description:'Das Segelschulschiff Gorch Fock mit allen 23 Segeln aus 975.000 Steinen, von außen und von innen.',scenes};
const by=new Map(readdirSync('final').map(f=>JSON.parse(readFileSync('final/'+f))).map(b=>[b.id,b]));const lib={brick:i=>e.BUILTIN.brick(i),build:i=>by.get(i)};console.log('problems',e.validateStory(story,lib));
const n=new Map([...Object.values(o.parts),...Object.values(o.extra)].map(v=>[v.id,v.n]));for(const s of scenes)console.log(s.title,s.actors.length,s.actors.reduce((t,a)=>t+n.get(a.build),0),e.sceneSeconds(s));writeFileSync('story.json',JSON.stringify(story));
