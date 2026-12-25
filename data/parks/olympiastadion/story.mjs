import {o,cam,S,finish} from './scenes.mjs';
// model cells -> story units: half scale, middle of the pitch at 0,0
const K=.5,OX=384,OY=280,r4=v=>Math.round(v*1e4)/1e4;
const tidy=k=>k.toLowerCase().replaceAll(' ','-');
const at=(k,dx=0,dy=0,dz=0)=>{const v=o[k];return[r4(K*(v.lo[0]+v.size[0]/2+dx-OX)),r4(K*(v.lo[1]+v.size[1]/2+dy-OY)),r4(K*(v.lo[2]+dz))]};
const fix=k=>({id:tidy(k),build:o[k].id,at:at(k),scale:K});
const free=(k,id,p,more={})=>({id,build:o[k].id,at:p,scale:K,...more});
const names=Object.keys(o),roofish=k=>/^(Dach|Mast)/.test(k);
const M=(x,y)=>[r4(x*2.5*K),r4(y*2.5*K)];           // metres from the middle of the pitch
const LAUF=[...M(-46,41.6),1];
const ground=()=>names.filter(k=>/^Feld/.test(k)).map(fix),roof=()=>names.filter(roofish).map(fix);
const extra=()=>[free('Anzeigetafel Sued ganz','tafel-sued',[...M(-130,0),K*76]),free('Anzeigetafel Nord ganz','tafel-nord',[...M(130,0),K*76]),
 free('Olympisches Feuer','feuer',[...M(-34,-92),K*84]),free('Deutschland ganz','deutschland',[...M(-24,0),1]),free('Niederlande ganz','niederlande',[...M(24,0),1]),free('Laeufer ganz','laeufer',LAUF)];
const all=()=>[...ground(),...roof(),...extra()];
const run=(at,dur)=>[{actor:'laeufer',at,dur,do:'move',to:[...M(50,41.6),1]}];
const later=all().map(a=>/^(dach|mast)/.test(a.id)?{...a,hidden:true}:a);
const show=[...Array(8)].map((_,i)=>({actor:`mast-${i+1}-oben`,at:1.5+i*.45,do:'show'})).concat(later.filter(a=>a.id.startsWith('dach')).sort((a,b)=>a.at[0]-b.at[0]).map((a,i)=>({actor:a.id,at:5.6+i*.4,do:'show'})));
const scenes=[
 S('Das Olympiastadion','day',.95,'Das ist das Olympiastadion in München, gebaut aus genau einer Million Steinen!',14,cam([0,15,30],-28,32,470,{yaw:14,pitch:27,distance:430}),all(),run(2,11)),
 S('Das Zeltdach','day',.95,'Das berühmte Dach ist wie ein Zelt. Acht hohe Masten halten es an dicken Seilen fest.',15,cam([0,70,70],-20,24,330,{yaw:22,pitch:20,distance:300}),later,show),
 S('Von oben','day',1,'Von oben sieht man den Rasen, die rote Laufbahn und das halbe Dach. Es ist den Bergen, den Alpen, nachempfunden.',12,cam([0,15,10],0,86,450,{yaw:25,pitch:62,distance:420}),all(),run(1,11)),
 S('Auf die Plätze, fertig, los!','day',.95,'1972 waren hier die Olympischen Spiele. Acht Läufer rennen hundert Meter um die Wette!',12,cam([-30,52,6],-20,20,75,{target:[50,52,6],yaw:18,distance:85}),all(),run(1.5,9.5)),
 S('Das große Finale','day',.95,'1974 war hier das Endspiel der Fußball-Weltmeisterschaft. Deutschland gewann 2 zu 1 gegen die Niederlande.',13,cam([0,0,4],-24,24,150,{yaw:20,pitch:16,distance:120}),all()),
 S('Mitten im Publikum','day',.95,'Fast 64.000 Plätze gibt es hier, und jeder Sitz ist ein einzelner kleiner Stein. Findest du einen freien Platz?',13,cam([-10,76,38],-22,26,95,{target:[12,72,32],yaw:16,pitch:20,distance:26}),all()),
 S('Unter dem Dach','sunset',.9,'Das Dach ist aus durchsichtigen Platten. So bleibt man trocken, und trotzdem ist es hell.',12,cam([-20,85,65],-60,2,120,{target:[10,85,65],yaw:-38,pitch:-4,distance:130}),all()),
 S('Das olympische Feuer','sunset',.7,'Hoch über den Rängen brennt das olympische Feuer.',12,cam([-42,-112,62],-40,8,75,{yaw:12,pitch:14,distance:120}),all()),
 S('Gute Nacht, München','night',.3,'Am Abend leuchten die Lampen, und überall blitzen die Kameras. Gute Nacht, Olympiastadion!',15,cam([0,30,45],24,17,330,{yaw:-18,pitch:28,distance:450}),all(),names.filter(k=>/^Dach/.test(k)).map(k=>({actor:tidy(k),at:1.5,dur:3,do:'glow',to:.4}))),
];
finish('olympiastadion-muenchen','Olympiastadion München','Das Olympiastadion in München mit dem Zeltdach, aus 1.000.000 Steinen. Jeder der 63.695 Sitze ist ein eigener Stein.',scenes);
