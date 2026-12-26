// out.json, final/ -> story.json, checked by the engine. x, y in cells (17 a metre) from the middle of the ride (x to the right, y to the back), z in layers of 0.4 of a cell. The ground ends at G
import {readFileSync,writeFileSync,readdirSync} from 'fs';
const e=await import(new URL('../../../dist/engine/index.js',import.meta.url));const o=JSON.parse(readFileSync('out.json')),{R0,RC,PV,L0,A0,A1,HUBZ,LIFT}=JSON.parse(readFileSync('masse.json')),G=4,U=17,RAD=Math.PI/180;
const r2=v=>Math.round(v*100)/100||0,low=k=>k.toLowerCase().replaceAll(' ','-'),at=(x,y,h)=>[r2(x*U),r2(y*U),r2(G+h*U*2.5)],rot=([x,y],d)=>[x*Math.cos(d*RAD)-y*Math.sin(d*RAD),x*Math.sin(d*RAD)+y*Math.cos(d*RAD)],smooth=k=>k*k*(3-2*k);
// a build whose volume has its origin (the axis of a plane, the middle of the ride) at p, in cells, turned by d degrees
const put=(id,k,p=[0,0],d=0,more={})=>{const v=o[k],[x,y]=rot(v.at,d);return{id,build:v.id,at:[r2(p[0]+x),r2(p[1]+y),r2(v.at[2]+(more.up??0))],...(d%360?{turn:r2(d%360)}:{}),...(v.scale*(more.scale??1)===1?{}:{scale:v.scale*(more.scale??1)}),...(more.hidden?{hidden:true}:{})}};
const COL=['gold','rot','gruen','blau'];
// how the ride stands: phi: angle of the first arm, psi: angle of the first beam of a cross. All planes look the way in which the ride goes, as in the photo. seats: the rider in each plane, null: nobody
const PHI=-42,PSI=-72,SEATS=[0,1,2,null, 4,5,null,6, 1,null,7,4, null,2,5,1],polar=(r,d)=>[r*U*Math.cos(d*RAD),r*U*Math.sin(d*RAD)];
const planes=(seats=SEATS,phi=PHI,psi=PSI)=>[0,1,2,3].flatMap(a=>COL.map((c,q)=>{const f=phi+90*a,h=polar(R0,f),b=polar(RC,psi+90*a+90*q),s=seats[a*4+q];return put(`flieger-${a+1}-${c}`,`Flieger ${c} ${s===null||s===undefined?'ganz':'mit Gast '+s}`,[h[0]+b[0],h[1]+b[1]],f)}));
const steel=(phi=PHI,psi=PSI)=>[0,1,2,3].flatMap(a=>[put('kreuz-'+(a+1),'Kreuz',polar(R0,phi+90*a),psi+90*a),put('arm-'+(a+1),'Arm',[0,0],phi+90*a)]);
const still=()=>[put('mitte','Mitte',[0,0],PHI),...rest()],rest=()=>[put('sockel','Sockel'),put('ballon-1','Ballon 1',[0,0],88),put('ballon-2','Ballon 2',[0,0],88),...land()];
const TREES=[['Baum',10.6,14,20,1],['Baum',12.9,8.6,200,1],['Baum',-14,3.6,120,.78],['Weide',-4.6,14.9,40,.85],['Weide',7,16.8,170,1]];
const land=()=>[...Object.keys(o).filter(k=>/^(Feld|Turm|Ferne|Kugel|Haus|Palais|Huette)/.test(k)).map(k=>put(low(k),k)),...TREES.map(([k,x,y,d,s],i)=>put('baum-'+(i+1),k,[x*U,y*U],d,{scale:s}))];
const people=()=>['Leute 1','Leute 2','Leute 3'].map(k=>put(low(k),k));
const model=(s)=>[...planes(s),...steel(),...still()],all=(s)=>[...model(s),...people()];
// The ride in motion: a cross with its four planes is one build (Gruppe). It goes round the middle in many short straight moves and turns about itself; the arms are one build that turns. main, spin: degrees that the arms turn, that the crosses turn against the arms
// up(t): how far the arms are lifted, 0 to 1, for a share t of the scene; the lifted arms are pictures of a film. The planes look the way in which they go about their cross
const state=(l)=>{const a=A0+(A1-A0)*l;return{r:PV[0]+L0*Math.cos(a),h:PV[1]+L0*Math.sin(a)-HUBZ}};
export const motion=({T,main,spin,phi=PHI,psi=PHI,up,rider,budget=396})=>{const lift=k=>up?up(k):0,frames=up?[...Array(LIFT).keys()]:[0],actors=[],actions=[];const f=k=>Math.min(LIFT-1,Math.max(0,Math.round(lift(k)*(LIFT-1))));
 for(const i of frames){actors.push(put('arme-'+i,'Arme '+i,[0,0],phi,{hidden:i!==f(0)}));if(main)actions.push({do:'turn',actor:'arme-'+i,at:0,dur:T,by:main})}
 if(up){let was=f(0);for(let t=.05;t<T;t+=.05){const n=f(t/T);if(n!==was){actions.push({do:'show',actor:'arme-'+n,at:r2(t)},{do:'hide',actor:'arme-'+was,at:r2(t)});was=n}}}
 actors.push(put('mitte','Mitte',[0,0],phi));if(main)actions.push({do:'turn',actor:'mitte',at:0,dur:T,by:main});
 const where=(a,k)=>{const s=state(lift(k)),d=phi+90*a+main*smooth(k);return[...polar(s.r,d),s.h*U*2.5]},movers=[0,1,2,3].map(a=>({id:'gruppe-'+(a+1),k:'Gruppe '+(a%2+1),p:k=>where(a,k),d:psi+90*a}));
 for(const m of movers){const s=m.p(0);actors.push(put(m.id,m.k,s,m.d,{up:s[2]}));actions.push({do:'turn',actor:m.id,at:0,dur:T,by:main+spin})}
 if(rider){const{a,q,ahead,h,side}=rider,p=k=>{const c=where(a,k),d=psi+90*a+90*q+(main+spin)*smooth(k),b=polar(RC,d),v=polar(ahead,d-90),w=polar(side,d);return[c[0]+b[0]+v[0]+w[0],c[1]+b[1]+v[1]+w[1],c[2]+G+h*U*2.5]};movers.push({id:'auge',p,eye:true});const s=p(0);actors.push({id:'auge',brick:'plate-1x1',at:s.map(r2),scale:.01,hidden:true})}
 if(main||up||rider){const go=movers.filter(m=>main||up||m.eye),n=Math.floor((budget-actions.length)/go.length);for(let i=0;i<n;i++)for(const m of go){const[x,y,z]=m.p((i+1)/n),t=T*i/n;actions.push({do:'move',actor:m.id,at:Math.round(t*1000)/1000,dur:Math.round(T/n*1000)/1000,to:[r2(x),r2(y),r2(m.eye?z:o[m.k].at[2]+z)]})}}
 return{actors:[...actors,...rest()],actions}};
const cam=(target,yaw,pitch,distance,to,follow)=>({target,yaw,pitch,distance,...(to?{to}:{}),...(follow?{follow}:{})});const S=(title,backdrop,lights,caption,duration,camera,actors,actions=[])=>({title,backdrop,lights,caption,duration,camera,actors,actions});
const M=(title,backdrop,lights,caption,opt,camera,above)=>{const m=motion(opt);if(above)m.actors=m.actors.filter(a=>!a.id.startsWith('ballon')); // from above the balloon would hide the arms
 if(camera.follow)camera.target=m.actors.find(a=>a.id===camera.follow).at;return S(title,backdrop,lights,caption,opt.T,camera,m.actors,m.actions)};
// one golden plane alone, near the camera of the photo: the first one
const gold=()=>planes()[0],GP=gold().at,near=(dx,dy,h)=>[r2(GP[0]+dx*U),r2(GP[1]+dy*U),r2(G+h*U*2.5)];
const nose=()=>{const l=all([null,...SEATS.slice(1)]),i=l.findIndex(a=>a.id==='flieger-1-gold'),h=polar(R0,PHI),b=polar(RC,PSI),p=[h[0]+b[0],h[1]+b[1]];l.splice(i,1,put('rumpf','Flieger gold Rumpf',p,PHI),put('nase','Flieger gold Nase',p,PHI));const keep=l.filter(a=>a.id!=='leute-1'),n=keep.find(a=>a.id==='nase'),d=polar(1.5,PHI-90);return[keep,[{do:'move',actor:'nase',at:2,dur:3,to:[r2(n.at[0]+d[0]*.15),r2(n.at[1]+d[1]*.15),r2(n.at[2]+62)]}]]};
const updown=k=>k<.12?0:k<.42?smooth((k-.12)/.3):k<.66?1:k<.96?1-smooth((k-.66)/.3):0;
const rise=k=>k<.1?0:k<.5?smooth((k-.1)/.4):1;
const [open,opening]=nose(),ALONG={T:15,main:-240,spin:-270,rider:{a:0,q:0,ahead:1.99,side:0,h:1.38}};
export const scenes=[
 S('Das Flugzeug-Karussell','snow',1,'16 kleine Flugzeuge parken unter einem Heißluftballon. Das Karussell und der hohe Fachwerkturm sind aus genau 1.000.000 Steinen gebaut.',14,cam(at(1.5,0,5.6),-16,13,760,{target:at(2.5,0,5.4),yaw:10,pitch:10,distance:700}),all()),
 S('Gleich geht es los','snow',1,'In jedem Flugzeug ist Platz für zwei. Die Frau mit der rosa Mütze sitzt schon im goldenen Flugzeug und freut sich.',14,cam(at(5.3,-4.6,2.05),-7,2,200,{target:at(5.4,-4.6,2.1),yaw:-3,pitch:2.5,distance:184}),all()),
 S('Ein goldenes Flugzeug','day',1,'Vorn sitzt ein dicker weißer Ring mit einem Propeller. Auf dem schwarzen Propeller glitzern goldene Sterne. Zähl mal: Es sind sechs!',14,cam(near(0,.1,.62),-62,8,76,{target:near(.05,.05,.66),yaw:-30,pitch:10,distance:72}),all().filter(a=>a.id!=='leute-1')),
 S('Was ist in der Nase?','day',1,'Schwupp, die Nase geht hoch! Darin ist gar kein Motor. Da ist nur Platz für die Beine.',14,cam(near(0,.1,.7),-30,14,140,{target:near(0,.1,1.0),yaw:-2,pitch:22,distance:140}),open,opening),
 S('Die Maschine mit den Wolken','day',1,'Die Maschine ist hellblau wie der Himmel, und auf ihre Arme sind Wolken gemalt. Oben auf jedem Kreuz steht ein grauer Motor.',14,cam(at(3.4,-3.6,3.0),-58,10,205,{target:at(3.2,-3.2,3.3),yaw:-18,pitch:19,distance:235}),all()),
 M('Kleine Kreise','day',1,'An jedem Kreuz hängen vier Flugzeuge: ein goldenes, ein rotes, ein grünes und ein blaues. Das Kreuz dreht sich, und alle vier fliegen im Kreis.',{T:15,main:0,spin:-540},cam(at(3.2,-3.4,1.9),-20,20,300,{target:at(3.2,-3.4,1.9),yaw:4,pitch:27,distance:280})),
 M('Kleine und große Kreise','day',1,'Jetzt dreht sich auch die große Maschine. Von oben sieht man es gut: Die Kreuze drehen kleine Kreise, und alle zusammen fahren einen großen.',{T:16,main:-330,spin:-390},cam(at(0,.6,1.5),-12,54,640,{target:at(0,.6,1.8),yaw:8,pitch:46,distance:620}),true),
 M('Wir heben ab!','day',1,'Die langen Arme gehen hoch, und die Flugzeuge heben ab. Jetzt kommt kein Rad mehr an den Boden.',{T:16,main:-300,spin:-300,up:rise},cam(at(.8,0,5.6),-24,7,660,{target:at(.8,0,5.9),yaw:-4,pitch:5,distance:620})),
 M('Mitfliegen','day',1,'Jetzt sitzt du selbst im goldenen Flugzeug und schaust über die Nase nach vorn. Der Zaun, die Bäume und die anderen Flugzeuge sausen vorbei.',ALONG,(d=>cam([0,0,0],d,16,33,{yaw:d+ALONG.main+ALONG.spin},'auge'))(PHI+180)),
 S('Der Turm und die Kugel','snow',1,'Der Turm hat schwarze Balken und weiße Wände. Das nennt man Fachwerk. Weiter hinten steht eine große Kugel aus lauter silbernen Dreiecken.',14,cam(at(8,14,8.3),2,3,800,{target:at(3,16,9),yaw:14,pitch:4,distance:860}),all()),
 M('Die Lampen gehen an','sunset',.55,'Es wird Abend. Unter den Kreuzen leuchten kleine Lampen, und die Laternen gehen an. Noch eine Runde!',{T:15,main:-300,spin:-360},cam(at(1,0,5.8),-30,9,680,{target:at(1,0,5.8),yaw:-8,pitch:7,distance:640})),
 S('Gute Nacht, kleine Flugzeuge!','night',.3,'Das Karussell steht still, und alle Sitze sind leer. Die Flugzeuge schlafen unter dem Ballon. Gute Nacht!',14,cam(at(2,-.5,5.6),-26,9,640,{target:at(2,0,6),yaw:-14,pitch:8,distance:700}),model(SEATS.map(()=>null))),
];
const story={id:'das-flugzeug-karussell',name:'Das Flugzeug-Karussell',description:'Ein himmelblaues Karussell mit Wolken und 16 kleinen Flugzeugen unter einem Heißluftballon, daneben ein hoher Fachwerkturm: nach einem Foto aus einem Freizeitpark in Deutschland.',scenes};
export{all,planes,steel,still,people,rest,cam,at,S};
const by=new Map(readdirSync('final').map(f=>JSON.parse(readFileSync('final/'+f))).map(b=>[b.id,b]));const lib={brick:i=>e.BUILTIN.brick(i),build:i=>by.get(i)};const bad=e.validateStory(story,lib);console.log('problems',JSON.stringify(bad).slice(0,900));if(bad.length)process.exitCode=1;
const n=new Map(Object.values(o).map(v=>[v.id,v.n]));for(const s of scenes)console.log(s.title,'actors',s.actors.length,'actions',s.actions.length,'bricks',s.actors.reduce((t,a)=>t+(n.get(a.build)??1),0),'seconds',e.sceneSeconds(s));writeFileSync('story.json',JSON.stringify(story));
