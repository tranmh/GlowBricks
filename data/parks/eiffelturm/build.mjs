// The Eiffel Tower at 1:1000: a cell is 8 m, a layer 4 m. `node build.mjs` writes final/ and out.json.
// Only a quarter is described, front left with x and y below 8. Turned four times around the middle it is the whole tower.
import {writeFileSync,mkdirSync,rmSync} from 'fs';
const {toId}=await import('../../../dist/server/store.js');
const N=16,IRON={color:'#6b5140'},DARK={color:'#5a4335'},LIGHT={color:'#8a6b53'},STONE={color:'#a39a8a'};
const LAMP={color:'#8a6b53',glow:.3,glowColor:'#ffb640',effect:'flicker'}; // brown by day, golden in the evening
const BEACON={color:'#6b5140',accent:'#ffcf6a'};
const all=[];
// Three bricks of their own shape. Their parts lie on half cells, so that the shaft can be three cells wide and the antenna stands in the middle.
const NAMED='Eiffelturm: ',frame=(name,cells,h)=>{const at=cells===3?1:0,w=cells*2,far=at+w-1,c='main';return{id:toId('brick',NAMED+name),name:NAMED+name,size:[at?4:cells,at?4:cells,h],color:IRON.color,accent:LIGHT.color,
 parts:[{id:'floor',kind:'box',pos:[at,at,0],size:[w,w,1],color:c},...[[at,at],[far,at],[at,far],[far,far]].map(([x,y],i)=>({id:'post'+(i+1),kind:'box',pos:[x,y,1],size:[1,1,h-2],color:c})),
  {id:'roof',kind:'box',pos:[at,at,h-1],size:[w,w,1],color:'accent'},{id:'lamp',kind:'box',pos:[at+cells-1,at+cells-1,1],size:[2,2,1],color:'#ffb640',glow:.7,studs:false}]}};
const WIDE=frame('Schaft breit',3,6),SLIM=frame('Schaft schmal',2,6);
const SPIRE={id:toId('brick',NAMED+'Antenne'),name:NAMED+'Antenne',size:[2,2,10],color:IRON.color,accent:'#ffcf6a',parts:[{id:'foot',kind:'cylinder',pos:[0,0,0],size:[4,4,1],color:'main',studs:false},{id:'dome',kind:'dome',pos:[0,0,1],size:[4,4,2],color:'main',studs:false},
 {id:'mast',kind:'cylinder',pos:[1,1,2],size:[2,2,5],color:'main',studs:false},{id:'light',kind:'cylinder',pos:[1,1,7],size:[2,2,1],color:'accent',glow:.9,studs:false},{id:'tip',kind:'cone',pos:[1,1,8],size:[2,2,2],color:'main',studs:false}]};
const own=[WIDE,SLIM,SPIRE],whole=(b,x,y,z,look=IRON)=>all.push({brick:b.id,x,y,z,w:b.size[0],d:b.size[1],rot:0,look});
/** `size` is width x depth before turning. A slope falls, and an upside-down slope leans out, to the front (0), right (1), back (2) or left (3). */
const put=(brick,x,y,z,look=IRON,rot=0)=>{const[w,d]=/(\d+)x(\d+)/.exec(brick).slice(1).map(Number);all.push({brick,x,y,z,w:rot&1?d:w,d:rot&1?w:d,rot,look})};
/** Four times, turned around the middle of the tower */
const four=(...a)=>{put(...a);let p=all.at(-1);for(let i=0;i<3;i++){p={...p,x:N-p.y-p.d,y:p.x,w:p.d,d:p.w,rot:(p.rot+1)&3};all.push(p)}};
/** On the edge of a leg there is a slope that falls to the side, so that the outline from the front is smooth on both sides */
const edge=(o,z)=>{for(const[x,r]of[[o,3],[N-1-o,1]])for(const y of[o,N-1-o])put('slope-1x1',x,y,z,IRON,r)};
/** Also mirrored at the diagonal, for what is alike on both outer sides of a leg */
const eight=(brick,x,y,z,look=IRON,rot=0)=>{four(brick,x,y,z,look,rot);four(brick,y,x,z,look,3-rot)};
/** A block or plate of w x d cells, whichever way it lies */
const box=(kind,x,y,z,w,d,look=IRON)=>four(`${kind}-${Math.min(w,d)}x${Math.max(w,d)}`,x,y,z,look,w>d?1:0);
/** Open part of a leg: posts at the corners of w x w cells, h layers high; `lamp` lights the outer one */
const posts=(o,w,z,h,lamp)=>{const e=o+w-1;for(const[x,y]of w===1?[[o,o]]:[[o,o],[e,o],[o,e],[e,e]]){let k=z;const on=lamp&&x===o&&y===o;for(;k+2<=z+h-(on&&h%2===0?2:0);k+=2)four('block-1x1',x,y,k);for(;k<z+h;k++)four(on?'round-plate-1x1':'plate-1x1',x,y,k,on&&k===z+h-1?LAMP:IRON)}};
/** The leg moves in by one cell within two layers; to = its width after that */
function lean(o,w,z,to=w){
 edge(o,z);if(w===3&&o<2)eight('slope-2x1',o+1,o,z);else eight('slope-1x1',o+1,o,z);
 const a=o+1;
 if(to===3){box('plate',a,a,z,2,3,DARK);box('plate',a,a,z+1,3,1,LIGHT);box('plate',a,a+1,z+1,3,2,LIGHT)}
 else if(to===2){box('plate',a,a,z,w===3?2:1,2,DARK);box('plate',a,a,z+1,2,1,LIGHT);box('plate',a,a+1,z+1,2,1,LIGHT)}
 else four('block-1x1',a,a,z);
}
// the ground to the first platform: leaning legs of 3x3 cells, with the arches between them
box('plate',0,0,0,2,3,STONE);box('plate',2,0,0,1,3,STONE);
lean(0,3,1);posts(1,3,3,1,true);lean(1,3,4);
four('block-1x1',2,2,6);four('block-1x1',4,4,6);eight('slope-down-1x2',3,2,6,LIGHT,1);
lean(2,3,8,2);eight('slope-down-1x3',4,2,8,LIGHT,1);
eight('plate-2x4',4,2,10,LIGHT,1);four('plate-1x1',3,3,10);four('plate-1x1',4,4,10);
posts(3,2,11,2);eight('block-1x1',6,3,11);
box('plate',3,3,13,4,1,LIGHT);box('plate',7,3,13,3,1,LIGHT);four('plate-1x1',4,4,13);
for(const x of[3,5,7])box('plate',x,3,14,2,3,LIGHT);box('plate',9,3,14,1,3,LIGHT);
for(let x=3;x<12;x+=2)four('round-plate-1x1',x,3,15,LAMP);
// first to second platform
posts(4,2,15,2);lean(4,2,17);posts(5,2,19,2);box('plate',5,5,21,2,1,LIGHT);box('plate',7,5,21,3,1,LIGHT);four('plate-1x1',6,6,21);posts(5,2,22,1,true);lean(5,2,23,1);
posts(6,1,25,2);
four('slope-down-2x2',6,5,27,LIGHT);four('slope-down-1x2',8,5,27,LIGHT);
for(const x of[5,7,9])put('plate-2x6',x,5,29,LIGHT);
for(let x=5;x<10;x+=2)four('round-plate-1x1',x,5,30,LAMP);
// the shaft: open with four posts, then 2x2 cells
for(let z=30;z<42;z+=4){posts(6,1,z,3,true);if(z<38)box('plate',6,6,z+3,3,1,LIGHT);else put('plate-4x4',6,6,z+3,LIGHT)}
whole(WIDE,6,6,42);whole(WIDE,6,6,48);whole(SLIM,7,7,54);whole(SLIM,7,7,60);put('block-2x2',7,7,66);
// third platform and top
put('plate-2x4',7,6,68,LIGHT);put('round-plate-4x4',6,6,69,LIGHT);
put('round-2x2',7,7,70,LAMP);whole(SPIRE,7,7,72,BEACON);
const NAME='Eiffelturm 1:1000',id=toId('build',NAME);
const pieces=all.sort((a,b)=>a.z-b.z||a.y-b.y||a.x-b.x).map((p,i)=>({id:'p'+(i+1),brick:p.brick,pos:[p.x,p.y,p.z],...(p.rot?{rot:p.rot}:{}),...p.look}));
rmSync('final',{recursive:true,force:true});mkdirSync('final');
writeFileSync(`final/${id}.json`,JSON.stringify({id,name:NAME,description:'Der Pariser Eiffelturm im Maßstab 1:1000: 330 Meter werden 33 Zentimeter. Vier schräge Beine mit Bögen, drei Plattformen und eine Antenne. Tagsüber ist er aus braunem Eisen, am Abend gehen die goldenen Lichter an.',pieces}));
for(const b of own)writeFileSync(`final/brick-${b.id}.json`,JSON.stringify(b));
writeFileSync('out.json',JSON.stringify({id,n:pieces.length,bricks:own.map(b=>b.id)}));console.log(id,pieces.length,'bricks');
