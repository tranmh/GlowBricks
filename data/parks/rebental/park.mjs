// Builds "Freizeitpark Rebental", an original park, as exactly 1,000,000 bricks. Writes out/builds/*.json and out/order.json into the current folder; finish.mjs makes final/ of them.
// Heights are layers of 0.4 cells, as real bricks have them (5 layers = 2 cells; a brick is 3, a plate 1). Colours are LDraw codes; what shines keeps a free colour as its light.
import {writeFileSync,mkdirSync,rmSync} from 'fs';
import {createHash} from 'crypto';
const e=await import(new URL('../../../dist/engine/index.js',import.meta.url));
const TARGET=1_000_000,N=128,H=320;
// half cells -> layers. For levels only: a thickness is the difference of two levels. O: the half cell that the middle of a layer lies in, for patterns
const U=h=>Math.floor(h*1.25+.5),O=z=>Math.floor((z+.5)/1.25),G=U(58),CELL=.4;
/** Something that shines: code, strength, light. */
const L=(color,glow,glowColor)=>({color,glow,glowColor});
const cache=new Map();
function shape(id,rot){const k=id+'/'+rot;let s=cache.get(k);if(!s){const d=e.BUILTIN.brick(id);if(!d)throw Error('no brick '+id);const c=e.turnBrick(e.compileBrick(d),rot);
 const cells=e.occupiedCells(c);s={size:c.size,cells,studs:c.studs,sockets:c.sockets};cache.set(k,s)}return s}
let seed=7;const rnd=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/2**32};
const pick=a=>a[Math.floor(rnd()*a.length)];
const hash=(x,y,z)=>{let h=Math.imul(x*73856093^y*19349663^z*83492791,0x5bd1e995);h^=h>>>15;h=Math.imul(h,0x27d4eb2d);return((h^h>>>13)>>>0)/2**32};
// ---------- a space of bricks (world or model)
class Space{
 constructor(w,d,h){this.w=w;this.d=d;this.h=h;this.occ=new Int32Array(w*d*h);this.stud=new Uint8Array(w*d*h);this.p=[null];this.group='';this.miss=0}
 i(x,y,z){return x+this.w*(y+this.d*z)}
 in(x,y,z){return x>=0&&y>=0&&z>=0&&x<this.w&&y<this.d&&z<this.h}
 at(x,y,z){return this.in(x,y,z)?this.occ[this.i(x,y,z)]:-1}
 fits(b,x,y,z,r=0){for(const[a,c,d]of shape(b,r).cells)if(this.at(x+a,y+c,z+d)!==0)return false;return true}
 put(b,x,y,z,r=0,look={}){if(typeof look==='number')look={color:look};if(!this.fits(b,x,y,z,r)){this.miss++;return 0}
  const s=shape(b,r),n=this.p.length;this.p.push({b,x,y,z,r,look,g:this.group});
  for(const[a,c,d]of s.cells)this.occ[this.i(x+a,y+c,z+d)]=n;for(const[a,c,d]of s.studs)this.stud[this.i(x+a,y+c,z+d)]=1;return n}
 del(n){const q=this.p[n];if(!q)return;const s=shape(q.b,q.r);for(const[a,c,d]of s.cells){const i=this.i(q.x+a,q.y+c,q.z+d);this.occ[i]=0;this.stud[i]=0}this.p[n]=null}
 // a post or a wall of one cell: bricks where three layers look alike, else plates. f: a look, or (layer) => look or nothing; what is taken stays free
 col(x,y,z0,z1,f,fam='brick'){const p=fam==='round-brick'?'round-plate-1x1':'plate-1x1',g=z=>z<z1&&this.at(x,y,z)===0?(typeof f==='function'?f(z):f)??null:null;
  for(let z=z0;z<z1;z+=3){const l=[g(z),g(z+1),g(z+2)],k=l.map(q=>JSON.stringify(q));if(l[0]!==null&&k[0]===k[1]&&k[1]===k[2])this.put(fam+'-1x1',x,y,z,0,l[0]);else l.forEach((q,i)=>q!==null&&this.put(p,x,y,z+i,0,q))}}
 // cells: Map "x,y" -> look, tiled with plates or bricks, staggered from layer to layer
 sheet(z,cells,fam='plate',phase=z){
  const sizes=(fam==='plate'?[[8,8],[6,8],[6,6],[4,8],[4,6],[4,4]]:[]).concat([[2,8],[2,6],[2,4],[2,3],[2,2],[1,8],[1,6],[1,4],[1,3],[1,2],[1,1]]).filter(([w,d])=>fam!=='tile'||(w===1&&d<=4)||(w===2&&(d===2||d===4)));
  const left=new Map(cells);const keys=[...cells.keys()].map(k=>k.split(',').map(Number));const f=phase&1?-1:1;
  keys.sort((a,b)=>phase&1?f*(a[0]-b[0])||f*(a[1]-b[1]):(a[1]-b[1])||(a[0]-b[0]));
  const key=l=>JSON.stringify(l);
  for(const[x,y]of keys){const l=left.get(x+','+y);if(l===undefined)continue;const c=key(l);
   search:for(const[a,b]of sizes)for(const r of phase&1?[1,0]:[0,1]){const w=r?b:a,d=r?a:b;const x0=f>0?x:x-w+1,y0=f>0?y:y-d+1;let ok=true;
    for(let i=0;i<w&&ok;i++)for(let j=0;j<d;j++){const q=left.get((x0+i)+','+(y0+j));if(q===undefined||key(q)!==c){ok=false;break}}
    if(!ok||!this.fits(`${fam}-${a}x${b}`,x0,y0,z,r))continue;
    this.put(`${fam}-${a}x${b}`,x0,y0,z,r,l);for(let i=0;i<w;i++)for(let j=0;j<d;j++)left.delete((x0+i)+','+(y0+j));break search}}}
 disc(cx,cy,r,z,look,fam='plate',hole=0){const m=new Map();for(let x=Math.floor(cx-r);x<=cx+r+1;x++)for(let y=Math.floor(cy-r);y<=cy+r+1;y++){const q=Math.hypot(x+.5-cx,y+.5-cy);if(q<=r&&q>=hole)m.set(x+','+y,typeof look==='function'?look(x+.5-cx,y+.5-cy,q):look)}this.sheet(z,m,fam)}
 // a round pillar: courses of bricks, then plates; look(course)
 stack(cx,cy,r,z0,z1,look){let k=0,z=z0;for(;z+3<=z1;z+=3)this.disc(cx,cy,r,z,look(k++),'brick');for(;z<z1;z++)this.disc(cx,cy,r,z,look(k))}
 rect(x,y,w,d,z,look,fam='plate'){const m=new Map();for(let i=0;i<w;i++)for(let j=0;j<d;j++)m.set((x+i)+','+(y+j),typeof look==='function'?look(i,j):look);this.sheet(z,m,fam)}
 // picture in the plane y, h layers high: f(u,v) gives a look or nothing for the cell u and the height v in cells. Plates in a bond: bricks between them would leave seams that nothing bridges
 mural(x0,y,z0,w,h,f){for(let v=0;v<h;v++){const look=Array.from({length:w},(_,u)=>this.at(x0+u,y,z0+v)===0?f(u,(v+.5)*CELL)??null:null),key=look.map(l=>JSON.stringify(l));let u=0,first=v&1,was='';
  while(u<w){if(look[u]===null){u++;first=v&1;continue}if(key[u]!==was){was=key[u];first=v&1}let n=1;while(u+n<w&&key[u+n]===was)n++;
   let len=[8,6,4,3,2,1].find(k=>k<=n);if(first&&len>2)len=len===8?4:2;first=0;this.put(`plate-1x${len}`,x0+u,y,z0+v,1,look[u]);u+=len}}}
 // which bricks nothing holds
 loose(){const n=this.p.length,up=new Int32Array(n);for(let i=0;i<n;i++)up[i]=i;const f=i=>{while(up[i]!==i)i=up[i]=up[up[i]];return i};
  for(let i=1;i<n;i++){const q=this.p[i];if(!q)continue;for(const[a,c,d]of shape(q.b,q.r).sockets){const x=q.x+a,y=q.y+c,z=q.z+d;if(z===0)up[f(i)]=f(0);else{const j=this.i(x,y,z-1);if(this.stud[j]&&this.occ[j])up[f(i)]=f(this.occ[j])}}}
  const out=new Map();const g=f(0);for(let i=1;i<n;i++)if(this.p[i]&&f(i)!==g){const r=f(i);if(!out.has(r))out.set(r,[]);out.get(r).push(i)}return out}
 // props up loose groups with posts, removes what cannot be held
 prop(color=422,by={}){let posts=0,gone=0;const lost={},at=[];for(let k=0;k<8;k++){const l=this.loose();if(!l.size)break;
   for(const ids of l.values()){let best=null;for(const i of ids){const q=this.p[i];for(const[a,c,d]of shape(q.b,q.r).sockets){const x=q.x+a,y=q.y+c;let z=q.z+d-1;while(z>=0&&this.at(x,y,z)===0)z--;
      if(z>=0&&!(this.stud[this.i(x,y,z)]))continue;const len=q.z+d-1-z;if(len>0&&(!best||len<best.len))best={x,y,z:z+1,len,g:q.g}}}
    if(best&&k<7){this.group=best.g;this.col(best.x,best.y,best.z,best.z+best.len,by[best.g]??color,'round-brick');posts++}else{for(const i of ids){const q=this.p[i];lost[q.g+':'+q.b]=(lost[q.g+':'+q.b]??0)+1;at.push([q.x,q.y,q.z]+'');this.del(i);gone++}}}}
  return{posts,gone,lost,...(gone?{at:at.join(' ')}:{})}}
}
// ---------- models: small builds used many times
const models=new Map();
function model(id,name,w,d,h,make){const s=new Space(w,d,h);make(s);const pr=s.prop();if(pr.gone||pr.posts)console.log('model',id,JSON.stringify(pr));
 let ps=s.p.filter(Boolean);const lo=[1e9,1e9,1e9],hi=[0,0,0];for(const q of ps){const z=shape(q.b,q.r).size;[q.x,q.y,q.z].forEach((v,a)=>{lo[a]=Math.min(lo[a],v);hi[a]=Math.max(hi[a],v+z[a])})}
 ps=ps.map(q=>({...q,x:q.x-lo[0],y:q.y-lo[1],z:q.z-lo[2]}));
 const m={id,name,ps,size:hi.map((v,a)=>v-lo[a])};if(ps.length>2000)throw Error(id+' has '+ps.length);models.set(id,m);return m}
const W=new Space(N,N,H);const refs=[];
function place(m,x,y,z,rot=0){ // at the lowest corner after turning
 const list=m.ps.map(q=>{const s=shape(q.b,q.r).size;const[a,b,c]=e.turnBox([q.x,q.y,q.z],s,m.size,rot);return{b:q.b,x:x+a,y:y+b,z:z+c,r:(q.r+rot)%4,look:q.look}});
 if(!list.every(q=>W.fits(q.b,q.x,q.y,q.z,q.r)))return false;
 const ids=list.map(q=>W.put(q.b,q.x,q.y,q.z,q.r,q.look));ids.forEach(i=>W.p[i].ref=refs.length);refs.push({m,x,y,z,rot,ids,g:W.group});return true}
// ---------- land
const HX=34,HY=93,HR=29,HT=60;
const hill=(x,y)=>{const a=Math.atan2(y-HY,x-HX),r=Math.hypot(x+.5-HX,y+.5-HY)/(HR*(1+.05*Math.sin(3*a+1)));if(r>=1||x>=42&&y<78)return 0;return Math.min(HT,Math.ceil((1-r)*18)*5)};
const lake=(x,y)=>Math.hypot((x-25)/17,(y-30)/14)+.05*Math.sin(Math.atan2(y-30,x-25)*5)<1;
const pond=(x,y)=>Math.hypot((x-98)/8,(y-96)/6)<1;
const rail=(x,y)=>{const m=Math.min(x,y,N-1-x,N-1-y);return m>=2&&m<=4};
const top=new Int16Array(N*N);const surf=[];
const inR=(x,y,a,b,c,d)=>x>=a&&x<c&&y>=b&&y<d;
const path=(x,y)=>{
 if(inR(x,y,60,0,68,26)||inR(x,y,44,26,84,30)||inR(x,y,44,46,84,50)||inR(x,y,44,26,48,64)||inR(x,y,80,26,84,64)||inR(x,y,6,60,122,64)||inR(x,y,66,60,70,122)||inR(x,y,84,34,88,38))return true;
 if(Math.hypot(x+.5-64,y+.5-38)<13)return true;return inR(x,y,48,26,80,50)&&false};
const GR=[10,10,10,74];
for(let y=0;y<N;y++)for(let x=0;x<N;x++){let h=G+hill(x,y),c;const n=hash(x,y,1);
 if(lake(x,y)||pond(x,y)){h=G-4;c=321}
 else if(rail(x,y))c=n<.5?28:7;
 else if(path(x,y)&&!hill(x,y))c=(x+y)%2?78:19;
 else c=hill(x,y)?(n<.3?10:n<.6?86:74):GR[Math.floor(n*4)];
 top[x+N*y]=h;surf.push(c)}
// layers of rock; repeats every 16 cells, so that the blocks of ground repeat, too
const ROCK=[8,72,373,335,216,128,92,7,503,19,78,371,84,422];
const rock=(x,y,z)=>{const w=Math.round(1.6*Math.sin((x%16)*Math.PI/8)+1.6*Math.cos((y%16)*Math.PI/8));const k=Math.floor((z+w)/G*ROCK.length);const c=ROCK[Math.max(0,Math.min(ROCK.length-1,k))];return c};
const gem=(x,y,z)=>hash(x%16,y%16,z+900)<.0096;
// halls in the cut faces: wine cellar in front, crystal cave on the right
const cellar=(x,y,z)=>y<11&&x>=42&&x<86&&z>=U(12)&&z<U(32);
const cave=(x,y,z)=>x>=N-12&&y>=40&&y<84&&z>=U(10)&&z<U(31);
const isVoid=(x,y,z)=>cellar(x,y,z)||cave(x,y,z);
// ammonites on the cut faces
const spiral=(u,v,R)=>{const r=Math.hypot(u,v);if(r>R)return 0;const a=Math.atan2(v,u)/(2*Math.PI);const t=(r/R*3.2-a+4)%1;return t<.3?1:2};
const FOS=[[0,20,22,9],[0,107,20,10],[1,20,24,9],[1,106,26,8]];
const fossil=(x,y,z)=>{for(const[s,c,zc,R]of FOS){const on=s===0?y===0:x===N-1;if(!on)continue;const u=(s===0?x:y)+.5-c,v=(z+.5)*CELL-zc/2;const k=spiral(u,v,R);if(k)return k===1?{color:70}:L(18,.12,'#f3cf86')}return null};
for(let y=0;y<N;y++)for(let x=0;x<N;x++){const t=top[x+N*y];for(let z=0;z<t;z++){if(isVoid(x,y,z))continue;const i=W.i(x,y,z);W.occ[i]=-9;W.stud[i]=1}}
const groundLook=(x,y,z)=>{const t=top[x+N*y];if(z===t-1){const c=surf[x+N*y];return lake(x,y)||pond(x,y)?L(c,.25,'#2a9fe0'):{color:c}}
 const f=fossil(x,y,z);if(f)return f;if(z>=t-4)return{color:86};if(z>=G)return{color:z%5<3?84:86};
 if(gem(x,y,z))return[L(322,.8,'#40e0ff'),L(351,.8,'#ff60c0'),L(30,.8,'#a070ff')][Math.floor(z/9)%3];return{color:rock(x,y,z)}};
// make terrain bricks known to loose(): it always stands, except above the halls, which get two slabs as a ceiling
const base=(x,y)=>top[x+N*y];
const slab=(test,z)=>{const m=new Map();for(let y=0;y<N;y++)for(let x=0;x<N;x++)if(test(x,y))m.set(x+','+y,86);for(const k of[0,1]){for(const s of m.keys()){const[x,y]=s.split(',').map(Number);W.occ[W.i(x,y,z+k)]=0;W.stud[W.i(x,y,z+k)]=0}W.sheet(z+k,m,'plate',k)}};
W.group='Keller';
slab((x,y)=>x>=38&&x<90&&y<14,U(32));
slab((x,y)=>x>=N-15&&y>=36&&y<88,U(31));
const C={wood:422,dark:6,white:15,gold:14},GOLD='#ffc83c';
// wine cellar: pillars, barrels, lamps
for(let x=42;x<=85;x+=43/4|0){for(const y of[1,9]){W.col(x,y,U(12),U(32),19)}}
const barrel=model('rebental-fass','Rebental: Weinfass',6,6,15,s=>{for(let z=0;z<10;z++)s.disc(3,3,z===0||z===9?2.3:3,z,z===3||z===6?0:z%2?422:484);s.put('round-plate-2x2',2,2,10,0,L(26,.7,'#8b1e4b'))});
for(const x of[45,55,65,75])place(barrel,x,2,U(12));for(const x of[48,58,68,77])place(barrel,x,4,U(12));
// a lantern is 5 layers high: a foot under it makes it as high as people
const lamp=(x,y,z,c)=>{if(W.fits('lantern',x,y,z)&&W.at(x,y,z+5)===0){W.put('round-plate-1x1',x,y,z,0,0);W.put('lantern',x,y,z+1,0,{color:c,accent:0})}};
for(let x=44;x<84;x+=5)lamp(x,1,U(12),191);
// crystal cave
for(let y=42;y<84;y+=7)W.col(N-2,y,U(10),U(31),373);
for(let y=41;y<83;y++)for(let x=N-11;x<N;x++)if(hash(x,y,5)<.16&&W.at(x,y,U(10))===0){const h=1+Math.floor(hash(x,y,6)*5);const c=pick([[322,'#40e0ff'],[30,'#a070ff'],[351,'#ff60c0'],[74,'#60ffb0']]),t=U(10)+Math.round(2.5*h);W.col(x,y,U(10),t,L(c[0],.6,c[1]),'round-brick');W.put('cone-brick-1x1',x,y,t,0,L(c[0],.9,c[1]))}
// ---------- plants, people, houses
const tree=(n,c1,c2,h0,r,share=.5)=>model('rebental-baum-'+n,'Rebental: Baum '+n,9,9,50,s=>{const t0=U(6),h=U(6+h0)-t0;s.col(4,4,0,t0,C.dark,'round-brick');for(let k=0;k<h;k++){const t=(k+.5)/h;const q=n<4?r*Math.sin(Math.PI*Math.min(.93,.18+t*.8)):r*(1-t)*(k%5<3?1:.72)+.6;s.disc(4.5,4.5,Math.max(.5,q),t0+k,(x,y)=>hash(x+9.5|0,y+9.5|0,k)<share?c1:c2)}});
const TREES=[tree(1,2,10,9,2.7,.4),tree(2,10,74,11,3.3,.7),tree(3,25,366,9,2.7),tree(4,288,2,16,3,.25),tree(5,288,2,22,3.6,.6)];
const COL=[4,1,14,69,3,12,15,5],SKIN=[78,92,422,78];
const person=(x,y,z)=>{if(W.at(x,y,z)||W.at(x,y,z+5)||!W.stud[W.i(x,y,z-1)])return;const leg=pick([272,423,0]);W.put('plate-1x1',x,y,z,0,leg);W.put('plate-1x1',x,y,z+1,0,leg);W.put('brick-1x1',x,y,z+2,0,pick(COL));W.put('round-plate-1x1',x,y,z+5,0,pick(SKIN))};
// half-timbered house, front at y = 1 (the roof hangs over); d even
const house=(n,w,d,fl,wall,roof)=>model('rebental-haus-'+n,'Rebental: Fachwerkhaus '+n,w,d+2,60,s=>{const beam=C.dark,top=fl*10,glass={color:beam,accent:18,glow:.5};
 // a storey is 10 layers: two courses of bricks, two plates, a beam of two plates. Windows are 4 high and stand on the first course, with a lintel above
 for(let f=0;f<fl;f++){const z=f*10;if(f===0)s.put('door',(w>>1)-1,1,0,0,{color:216,accent:C.white});
  for(let x=2;x+1<w-1;x+=4)for(const y of[1,d])if(s.fits('window',x,y,z+3))s.put('window',x,y,z+3,y===1?0:2,glass);
  for(let y=3;y+1<d;y+=4)for(const x of[0,w-1])if(s.fits('window',x,y,z+3,1))s.put('window',x,y,z+3,1,glass);}
 for(let x=0;x<w;x++)for(let y=1;y<=d;y++){if(x&&x<w-1&&y>1&&y<d)continue;const edge=(x===0||x===w-1)&&(y===1||y===d),u=(x===0||x===w-1?y:x)%4;
  for(let f=0;f<fl;f++)[[0,3],[3,3],[6,2],[8,2]].forEach(([z0,h],row)=>{const z=f*10+z0,free=[...Array(h).keys()].filter(i=>s.at(x,y,z+i)===0),lintel=free.length<h||f===0&&y===1&&row===2&&(x===(w>>1)-1||x===w>>1);
   const c=f===0&&row===0?503:edge||row===3||u===1||row===0&&u===0||row===2&&u===2||lintel?beam:wall;if(h===3&&free.length===3)s.put('brick-1x1',x,y,z,0,c);else for(const i of free)s.put('plate-1x1',x,y,z+i,0,c)})}
 // slopes rise 1.2 cells per cell; tiles on the ridge instead of a last course bring the roof to its height
 for(let k=0;k<d/2+1;k++){const z=top+3*k,last=k===d/2;for(let x=0;x<w;){const n2=x+4<=w?4:x+2<=w?2:1,b=`slope-brick-${n2}x2`,c=roof[k%roof.length];if(last)s.put(['tile-1x2','tile-2x2',,'tile-2x4'][n2-1],x,k,z,n2===4?1:0,c);else{s.put(b,x,k,z,0,c);s.put(b,x,d-k,z,2,c)}x+=n2}
  if(!last)for(const x of[0,w-1])for(let y=k+2;y<d-k;y++)s.put('brick-1x1',x,y,z,0,y%3===0?beam:wall);}
 });
const WALL=[15,18,78,323,151],ROOF=[[4],[216],[128,216],[128]]; // roofs: colours of the courses in turn
const HOUSES=[];let hn=0;for(const[w,d,f]of[[9,8,2],[10,8,3],[12,8,2],[8,8,3],[13,10,3]])for(let k=0;k<2;k++){HOUSES.push(house(++hn,w,d,f,WALL[(hn)%5],ROOF[hn%4]))}
// ---------- village
W.group='Dorf';const houses=[];
const put=(m,x,y,rot)=>{const ok=place(m,x,y,G,rot);if(!ok)houses.push([m.id,x,y])};
put(HOUSES[0],48,13,2);put(HOUSES[2],70,13,2);put(HOUSES[4],48,51,0);put(HOUSES[7],71,51,0);
// town hall with a clock tower
const hall=model('rebental-uhrturm','Rebental: Uhrturm',9,9,110,s=>{for(let x=0;x<9;x++)for(let y=0;y<9;y++){if(x&&y&&x<8&&y<8)continue;const u=x%8===0?y:x,corner=x%8===0&&y%8===0;s.col(x,y,0,U(56),z=>{const o=O(z),v=(z-58)*CELL,r=Math.hypot(u-4,v);
   if(o>=40&&o<54&&r<3.4)return r<.6||(u===4&&v>0&&v<2.8)||(Math.abs(v)<.6&&u>3&&u<6.5)?0:L(15,.8,'#fff8d8');
   if(o%14>=4&&o%14<10&&(u===3||u===5))return L(18,.7,'#ffcf6a');return corner||o%14>=12?84:hash(x,y,z/3|0)<.12?151:15})}
 for(let z=U(56);z<U(58);z++)s.rect(0,0,9,9,z,422);for(let j=0;j<23;j++){const m=Math.min(4,j/5|0);s.rect(m,m,9-2*m,9-2*m,U(58)+j,(j/2.5|0)%2?378:3)}s.put('flame',4,4,U(58)+23,0,{color:C.gold,accent:14})});
put(hall,61,51,0);
// carousel
const carousel=model('rebental-karussell','Rebental: Karussell',21,21,60,s=>{const c=10.5,t=U(20);s.disc(c,c,9.5,0,4);s.disc(c,c,9.5,1,4);s.disc(c,c,9.5,2,(x,y,r)=>r>8.6?L(C.gold,.4,GOLD):(Math.floor(r)%2?78:68));
 s.stack(c,c,2,3,t,k=>k%2?15:L(351,.4,'#ff6fa8'));
 for(let k=0;k<12;k++){const a=k*Math.PI/6,x=Math.floor(c+8*Math.cos(a)),y=Math.floor(c+8*Math.sin(a));s.col(x,y,3,t,C.gold,'round-brick');const u=Math.floor(c+5.6*Math.cos(a+.26)),v=Math.floor(c+5.6*Math.sin(a+.26));s.col(u,v,3,7,C.gold,'round-brick');s.put('brick-1x2',u,v,7,k%2,COL[k%8]);s.put('round-brick-1x1',u,v,10,0,pick(SKIN))}
 for(let j=0;j<18;j++)s.disc(c,c,j<3?10:10-j/1.25*.72,t+j,(x,y,r)=>{const q=Math.floor((Math.atan2(y,x)/Math.PI+1)*6);return j===0?L(C.gold,.7,GOLD):q%2?4:15});s.put('flame',10,10,t+18,0,{color:C.gold,accent:14})});
put(carousel,54,28,0);
// a pointed roof on 4x4 cells, 10 layers (4 cells) high: the cone alone is only 6
const spire=(s,x,y,z,c)=>{s.put('round-plate-4x4',x,y,z,0,c);s.put('round-brick-4x4',x,y,z+1,0,c);s.put('cone-brick-4x4',x,y,z+4,0,c)};
// gate
const gate=model('rebental-tor','Rebental: Parktor',26,6,70,s=>{const bz=U(28),t=U(34);for(let z=bz;z<U(30);z++)s.rect(3,2,20,2,z,26);for(const cx of[3,23]){for(let k=0;k*3<t;k++)for(let i=0;i<(k*3+3<=t?1:t-k*3);i++)s.disc(cx,3,3,k*3+i,(x,y)=>k%3===2?84:hash(x+9|0,y+9|0,k)<.25?78:19,k*3+3<=t?'brick':'plate');s.disc(cx,3,3,t,L(C.gold,.5,GOLD));spire(s,cx-2,1,t+1,26)}
 for(let x=6;x<20;x++){const h=Math.sqrt(Math.max(0,1-((x-12.5)/7)**2))*8;for(const y of[2,3])s.col(x,y,U(20),bz,z=>(z+.5)/1.25-20>=h?19:null)}
 for(let k=0,z=bz;k<5;k++){const h=k%2?2:3;z-=h;for(let u=0;u<5-k;u++)s.col(11+u+(k>>1),2,z,z+h,L(69,.7,'#8e2fd0'),'round-brick')}});
W.group='Eingang';put(gate,51,7,0);
// visitors on all paths, lamps
W.group='Besucher';
for(let y=6;y<122;y++)for(let x=6;x<122;x++)if(path(x,y)&&!hill(x,y)&&!lake(x,y)){const r=hash(x,y,77);if(r<.012)lamp(x,y,G,14);}
// ---------- railway round the park
W.group='Parkbahn';
for(let y=2;y<N-2;y++)for(let x=2;x<N-2;x++){const m=Math.min(x,y,N-1-x,N-1-y);if(m===2||m===4)W.put('tile-1x1',x,y,G,0,72);else if(m===3&&(x+y)%2===0)W.put('tile-1x1',x,y,G,0,C.dark)}
const wagon=(n,c,loco)=>model('rebental-'+(loco?'lok':'wagen-'+n),'Rebental: '+(loco?'Dampflok':'Bahnwagen '+n),10,3,20,s=>{s.rect(0,0,10,3,1,0);s.rect(0,0,10,3,2,c);s.rect(0,0,10,3,3,c);for(const x of[1,4,7])for(const y of[0,2])s.put('round-plate-1x1',x,y,0,0,0);const t=U(11);
 if(loco){s.rect(0,0,6,3,4,c,'brick');s.rect(0,0,6,3,7,c);s.rect(0,0,6,3,8,c);s.col(1,1,9,14,0,'round-brick');s.put('round-brick-1x1',1,1,14,0,L(15,.3,'#ffffff'));s.put('round-brick-1x1',4,1,9,0,C.gold);for(const x of[7,9])for(const y of[0,2])s.col(x,y,4,t,z=>z>=9&&z<12?L(18,.6,'#ffd070'):c);s.rect(6,0,4,3,t,0);s.rect(6,0,4,3,t+1,0)}
 else{for(let x=0;x<10;x+=3)for(const y of[0,2])s.col(x,y,4,t,C.gold,'round-brick');for(const x of[1,4,7]){s.put('brick-1x1',x,1,4,0,pick(COL));s.put('round-plate-1x1',x,1,7,0,pick(SKIN))}s.rect(0,0,10,3,t,c);s.rect(0,0,10,3,t+1,15)}});
const LOK=wagon(0,2,true),WAG=[wagon(1,4),wagon(2,1),wagon(3,191)];
const onRail=(m,x,y,rot)=>{if(!place(m,x,y,G+1,rot))houses.push([m.id,x,y])};
onRail(LOK,72,2,0);[0,1,2,0,1].forEach((k,i)=>onRail(WAG[k],83+i*11>116?200:83+i*11,2,0));
onRail(LOK,N-5,60,1);[2,1,0].forEach((k,i)=>onRail(WAG[k],N-5,71+i*11,1));
// ---------- tracks; the heights of the points are half cells
function track(name,pts,{wide=1,side,mid,post,gap=5,brace,postBrick='round-brick',walls}){W.group=name;pts=pts.map(([x,y,z])=>[x,y,z*1.25]);const n=pts.length,S=[];const P=i=>pts[(i+n)%n];
 for(let i=0;i<n;i++)for(let k=0;k<200;k++){const t=k/200,f=a=>{const[p0,p1,p2,p3]=[P(i-1)[a],P(i)[a],P(i+1)[a],P(i+2)[a]];return .5*(2*p1+(p2-p0)*t+(2*p0-5*p1+4*p2-p3)*t*t+(3*p1-p0-3*p2+p3)*t*t*t)};S.push([f(0),f(1),f(2)])}
 const cells=new Map();let len=0;const recent=[];const all=[];
 for(let i=0;i<S.length;i++){const a=S[i],b=S[(i+1)%S.length];const dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy)||1;len+=l;
  for(let o=-wide;o<=wide;o+=.5){const x=Math.floor(a[0]-dy/l*o),y=Math.floor(a[1]+dx/l*o);const k=x+','+y;const c=cells.get(k);const q=Math.abs(o)<=wide-.75||wide===0;if(c&&len-c.len<12||c&&i>S.length-400&&c.len<12){if(q)c.mid=true;continue}const v={x,y,z:G+Math.max(3,Math.round(a[2])),mid:q,len};cells.set(k,v);all.push(v)}}
 // three layers high at least, down to the lowest neighbour, so that the pieces hold each other
 const at=new Map();for(const c of all)at.set(c.x+','+c.y+','+(c.len/12|0),c);const by=new Map();
 const near=(c,dx,dy)=>{for(const d of[0,-1,1]){const q=at.get((c.x+dx)+','+(c.y+dy)+','+((c.len/12|0)+d));if(q&&Math.abs(q.z-c.z)<12)return q}};
 for(const c of all){let lo=c.z-2;for(const[a,b]of[[1,0],[-1,0],[0,1],[0,-1]]){const q=near(c,a,b);if(q&&q.z<c.z)lo=Math.min(lo,q.z)}for(let z=lo;z<=c.z;z++){if(!by.has(z))by.set(z,new Map());if(W.at(c.x,c.y,z)===0)by.get(z).set(c.x+','+c.y,c.mid?mid:side)}}
 for(const z of[...by.keys()].sort((a,b)=>a-b))W.sheet(z,by.get(z));
 if(walls)for(const c of all)if(!c.mid)W.put('plate-1x1',c.x,c.y,c.z+1,0,walls);
 // posts
 for(const c of all){const on=brace?(!c.mid&&(Math.floor(c.len)%gap===0)):(c.mid&&Math.floor(c.len)%gap===0);if(!on)continue;let z=c.z-1;while(W.at(c.x,c.y,z)!==0&&z>c.z-13)z--;const hi=z;while(z>=0&&W.at(c.x,c.y,z)===0)z--;if(z>=0&&W.stud[W.i(c.x,c.y,z)]&&hi>z)W.col(c.x,c.y,z+1,hi+1,post,postBrick)}
 if(brace){// planks between the posts, every 4 cells
  const lv=new Map();for(const c of all){for(let z=G+9;z<c.z-4;z+=10){if(!lv.has(z))lv.set(z,[]);lv.get(z).push(c)}}
  for(const[z,cs]of lv){const m=new Map();for(const c of cs)if(!c.mid){if(W.at(c.x,c.y,z)===0)m.set(c.x+','+c.y,brace)}W.sheet(z,m)}}
 return{S,len}}
function train(t,from,cars,colors,every=3.2){let len=0,i=0,k=0;const S=t.S;for(;i<S.length*2&&k<cars;i++){const a=S[i%S.length],b=S[(i+1)%S.length];len+=Math.hypot(b[0]-a[0],b[1]-a[1]);if(len<from+k*every)continue;const x=Math.floor(a[0]),y=Math.floor(a[1]);let z=G+Math.round(a[2])+10;while(z>G&&W.at(x,y,z)===0)z--;if(W.at(x,y,z)>0&&W.stud[W.i(x,y,z)]){W.put('brick-1x1',x,y,z+1,0,colors[k%colors.length]);W.col(x,y,z+4,z+6,pick(COL));W.put('round-plate-1x1',x,y,z+6,0,pick(SKIN))}k++}}
// wooden coaster "Holzwurm" at the back right
const wood=track('Holzachterbahn',[[76,70,6],[90,69,6],[104,70,14],[116,76,44],[118,90,66],[116,106,72],[108,117,40],[94,118,10],[80,117,30],[74,106,46],[78,94,30],[88,86,10],[100,84,30],[109,92,44],[106,106,26],[95,108,8],[86,106,22],[84,96,16+4],[90,78,22],[82,77,10]].map(([x,y,z])=>[84+(x-74)*.8,y,z]),{side:509,mid:19,post:84,brace:422,gap:3,postBrick:'brick'});
train(wood,60,7,[4]);train(wood,190,7,[1]);
// steel coaster "Rebensturm" at the front right, glowing track
const steel=track('Stahlachterbahn',[[92,8,8],[104,8,10],[117,12,40],[118,24,84],[117,38,88],[110,48,50],[103,40,14],[104,28,30],[110,20,50],[104,14,40],[99,22,22],[100,36,34],[106,52,24],[116,55,34],[112,42,14],[108,32,10],[100,16,8],[94,18,6]],{side:L(5,.5,'#ff2f7a'),mid:15,post:151,gap:7});
train(steel,45,6,[322]);train(steel,150,6,[14]);
// log flume from the hill into the lake
const flume=track('Wildwasserbahn',[[30,30,2],[31,42,4],[33,54,22],[35,66,40],[30,72,46],[20,70,42],[12,62,34],[9,50,24],[10,40,14],[16,33,4],[23,29,2]],{side:422,mid:L(322,.4,'#38bdf8'),post:C.wood,gap:4,walls:84});
train(flume,14,2,[70]);train(flume,70,2,[70]);
// ---------- giant wheel "Traubenrad"
W.group='Traubenrad';
const wheel=(()=>{const R=17,w=2*R+3,mid=61,cz=(mid+.5)*CELL;const s=new Space(w,10,130);const cx=w/2,m=Math.floor(cx); // mid: the layer of the axle
 for(let x=m-1;x<=m+1;x++)s.put('brick-1x8',x,1,mid-1,0,L(C.gold,.5,GOLD));
 const f=(u,v)=>{const a=u+.5-cx,b=v-cz,r=Math.hypot(a,b);if(r<2.6&&(Math.abs(b)>.2||r<1.6))return L(C.gold,.6,GOLD);if(r<=R&&r>R-2)return L(69,.4,'#8a35d6');if(r<R-1&&(Math.abs(a)<.6||Math.abs(b)<.6||Math.abs(Math.abs(a)-Math.abs(b))<1.4))return 15;return null};
 const top=Math.ceil((cz+R)/CELL)+1;for(const y of[3,6])s.mural(0,y,0,w,top,f);
 const leg=(u,v)=>{const a=Math.abs(u+.5-cx),b=cz-v;return b>0&&(Math.abs(a-b*.42)<1.3||b<=2.6&&a<2)?22:null};
 for(const y of[1,8])s.mural(0,y,0,w,mid,leg);
 for(let k=0;k<12;k++){const a=(k+.5)*Math.PI/6,x=Math.floor(cx+(R-1)*Math.cos(a));let z=Math.floor((cz+(R-1)*Math.sin(a))/CELL);while(z>0&&s.at(x,3,z)>0)z--;if(!s.put('brick-1x4',x,3,z-2,0,C.gold))continue; // no room at the two sides, where one hangs already
  const col=[L(69,.6,'#9b3fe0'),L(10,.6,'#58c23a'),L(5,.6,'#e0407a'),L(14,.6,'#ffd23a')][k%4];for(const y of[4,5])s.col(x,y,z-9,z-2,col,'round-brick')}
 const pr=s.prop(22);console.log('wheel',s.p.filter(Boolean).length,JSON.stringify(pr));return s})();
for(const q of wheel.p.filter(Boolean))W.put(q.b,q.x+44,q.y+66,q.z+G,q.r,q.look);
// ---------- windmill
const mill=(()=>{const s=new Space(46,24,190);const cx=23,cy=13,t=U(56);for(const x of[22,23])for(const z of[62,65])s.put('brick-1x8',x,2,z,0,C.dark);
 for(let x=0;x<46;x++)for(let y=0;y<24;y++){const q=Math.hypot(x+.5-cx,y+.5-cy);if(q>7.6||q<=4.2)continue;const w=Math.atan2(y+.5-cy,x+.5-cx)*4/Math.PI,a=Math.round(w),pane=Math.abs(w-a)<.18&&a%2===0;
  s.col(x,y,0,t,z=>{const k=z/3|0,o=O(z);if(q>7.5-(k*3+1.5)/1.25*.05)return null;return o<8?(hash(x,y,k)<.4?71:503):pane&&o%16>=6&&o%16<12?L(18,.7,'#ffd070'):hash(x,y,k)<.06?151:15})}
 for(let j=0;j<20;j++)s.disc(cx,cy,7-j/1.25*.42,t+j,O(j)%4<2?4:216);
 const v0=26,arm=21; // the axle, in cells
 s.mural(0,2,0,46,150,(u,v)=>{const a=u+.5-23,b=v-v0;const A=Math.abs(a),B=Math.abs(b);if(A<5&&B>1&&B<2)return C.dark;if(A<1&&B<arm)return C.dark;if(B<1&&A<arm)return C.dark;const sail=(p,q)=>q>4&&q<arm&&p>0&&p<6;
  if((b>0?sail(a,B):sail(-a,B))&&A<6)return Math.floor(B)%4===0?C.dark:15;if((a>0?sail(-b,A):sail(b,A))&&B<6)return Math.floor(A)%4===0?C.dark:15;return null});
 const pr=s.prop(C.dark);console.log('mill',s.p.filter(Boolean).length,JSON.stringify(pr));return s})();
W.group='Windmühle';const HTOP=G+HT;
for(const q of mill.p.filter(Boolean))W.put(q.b,q.x+HX-23,q.y+HY-13,q.z+HTOP,q.r,q.look);
// ---------- swing tower, free-fall tower, balloons
W.group='Kettenkarussell';
const swing=model('rebental-kettenkarussell','Rebental: Kettenkarussell',23,23,90,s=>{const c=11.5,t=U(44);s.put('plate-2x2',4,17,t+1,0,15);s.disc(c,c,5,0,4);s.disc(c,c,5,1,4);s.disc(c,c,5,2,15);s.stack(c,c,1.9,3,t,k=>k%4===0?L(226,.7,'#ffe066'):3);
 for(let k=0;k<5;k++)s.disc(c,c,k<4?10.5:6.5,t+k,k>0&&k<4?15:(x,y,r)=>r>9.4?L(226,.7,'#ffe066'):Math.floor((Math.atan2(y,x)/Math.PI+1)*8)%2?3:15);s.disc(c,c,2,t+5,C.gold);s.put('beacon',10,10,t+6,0,{color:351,accent:71});
 for(let k=0;k<16;k++){const a=k*Math.PI/8,x=Math.floor(c+9.4*Math.cos(a)),y=Math.floor(c+9.4*Math.sin(a));s.col(x,y,U(24),t,151,'round-brick');s.put('brick-1x1',x,y,U(24)-3,0,COL[k%8]);s.put('round-plate-1x1',x,y,U(24)-4,0,272)}});
put(swing,9,6,0);
W.group='Fallturm';const drop=model('rebental-fallturm','Rebental: Fallturm',10,10,190,s=>{const z0=U(82),t=U(130);for(const[a,b]of[[4,8],[4,0],[0,4],[8,4]])s.put('plate-2x2',a,b,z0,0,272);for(const k of[0,1])s.disc(5,5,5,z0+k,272);for(const k of[2,3])s.disc(5,5,5,z0+k,(x,y,r)=>r>4?L(462,.6,'#ff8a1f'):462);s.disc(5,5,5,z0+4,462);
 for(let x=3;x<7;x++)for(let y=3;y<7;y++){if(x>3&&x<6&&y>3&&y<6)continue;const e1=(x===3||x===6)&&(y===3||y===6);s.col(x,y,0,t,z=>O(z)%16>=14?L(322,.9,'#22d3ee'):e1?272:(z/3|0)%2?15:151)}
 for(let x=0;x<10;x++)for(let y=0;y<10;y++){const r=Math.hypot(x-4.5,y-4.5);if(r>3.6&&r<4.9&&(x+y)%2){s.put('brick-1x1',x,y,z0+5,0,pick(COL));s.put('round-plate-1x1',x,y,z0+8,0,pick(SKIN))}}
 s.disc(5,5,4.6,t,272);s.disc(5,5,4.6,t+1,L(322,.8,'#22d3ee'));spire(s,3,3,t+2,462)});
W.group='Ballons';const balloon=(n,a,b,la,lb)=>model('rebental-ballon-'+n,'Rebental: Heißluftballon '+n,20,20,120,s=>{const c=10,t=U(52);s.col(9,9,0,U(40),19,'round-brick');for(let z=U(40);z<U(42);z++)s.disc(c,c,2.6,z,C.wood);for(const[x,y]of[[8,8],[11,8],[8,11],[11,11]])s.col(x,y,U(42),t,C.wood,'round-brick');s.put('brick-1x1',9,9,U(42),0,1);s.put('round-plate-1x1',9,9,U(42)+3,0,SKIN[0]);
 for(let k=0;k<43;k++){const q0=k/42,r=k<20?2.4+7*Math.sin(q0*Math.PI*1.02):9.4*Math.sqrt(Math.max(.05,1-((q0-.52)/.5)**2));s.disc(c,c,Math.max(2.4,Math.min(9.4,r)),t+k,(x,y,q)=>q<Math.min(r-1.6,6.5)||(k%3===1&&k<21)||k%6===5&&q<r-.9?a:Math.floor((Math.atan2(y,x)/Math.PI+1)*6)%2?L(a,.3,la):L(b,.3,lb))}});
const BAL=[balloon(1,4,14,'#e53935','#ffd23a'),balloon(2,1,15,'#1e88e5','#ffffff'),balloon(3,69,510,'#8e44ff','#7ed957')];
const tryAt=(m,list,z)=>{for(const[x,y]of list){const h=z??base(x+(m.size[0]>>1),y+(m.size[1]>>1));if(place(m,x,y,h,0))return[x,y];}console.log('no place for',m.id);return null};
const grid=(x0,y0,x1,y1,s=1)=>{const o=[];for(let y=y0;y<=y1;y+=s)for(let x=x0;x<=x1;x+=s)o.push([x,y]);return o};
console.log('balloons',tryAt(BAL[0],grid(6,40,30,60)),tryAt(BAL[1],grid(48,98,62,108).concat(grid(84,64,105,110))),tryAt(BAL[2],grid(6,104,14,118).concat(grid(64,66,64,110),grid(6,6,40,20))));
W.group='Fallturm';console.log('drop',tryAt(drop,[...grid(70,80,74,112),...grid(52,84,60,112),...grid(84,28,92,56)],G));
W.group='Dorf';for(const[k,r,l]of[[1,1,grid(30,40,36,50)],[3,3,grid(71,50,92,56)],[5,2,grid(34,6,42,14)],[6,3,grid(76,6,84,24)],[8,0,grid(20,48,36,58)],[9,2,grid(6,6,20,14)],[0,1,grid(34,30,42,50)],[2,0,grid(48,100,56,116)],[3,1,grid(71,98,80,118)]]){const q=l.find(([x,y])=>place(HOUSES[k],x,y,G,r));console.log('house',k,q)}
// barrels as boats on the lake
W.group='See';for(const[x,y]of[[14,24],[36,26],[24,20],[33,38],[18,38]])if(lake(x,y)&&W.fits('round-plate-4x4',x,y,G-4)){W.put('round-brick-4x4',x,y,G-4,0,84);W.put('round-plate-4x4',x,y,G-1,0,0);for(const[a,b]of[[1,1],[2,2]]){W.put('brick-1x1',x+a,y+b,G,0,pick(COL));W.put('round-plate-1x1',x+a,y+b,G+3,0,pick(SKIN))}}
// ---------- vines on the terraces
W.group='Weinberg';
for(let y=60;y<N;y++)for(let x=0;x<70;x++){const h=hill(x,y);if(!h||h>=HT)continue;const z=G+h;const r=Math.hypot(x+.5-HX,y+.5-HY);if(Math.floor(r*1.0)%2===0){const c=hash(x,y,3)<.5?2:10,more=hash(x,y,4)<.55,grape=hash(x,y,8)<.55;if(!W.fits('round-brick-1x1',x,y,z))continue;
 if(more&&!grape){W.col(x,y,z,z+2,c,'round-brick');W.put('cone-brick-1x1',x,y,z+2,0,10)}else{W.put('round-brick-1x1',x,y,z,0,c);if(more)W.put('round-plate-1x1',x,y,z+3,0,hash(x,y,9)<.6?L(69,.45,'#8e2fd0'):L(115,.45,'#c6e84a'))}}}
// ---------- forest, flowers and visitors where there is still room
W.group='Wald';let tn=0;const free=(x,y)=>!path(x,y)&&!lake(x,y)&&!pond(x,y)&&!hill(x,y)&&Math.min(x,y,N-1-x,N-1-y)>4;
// kind:x,y of each tree, where the first version of the park found room for it: a crown one layer higher or lower must not move all others
const NEAR=[];for(let a=-4;a<=4;a++)for(let b=-4;b<=4;b++)NEAR.push([a,b]);NEAR.sort((p,q)=>Math.hypot(...p)-Math.hypot(...q));
for(const t of '5:6,6 1:18,6 1:26,6 3:114,6 1:46,7 1:83,7 1:107,7 3:35,8 2:94,8 2:110,11 1:80,14 1:8,15 1:37,15 1:43,15 2:86,15 3:49,16 1:104,16 4:110,17 3:80,19 4:84,21 2:90,22 3:116,22 3:107,23 1:99,25 1:112,26 3:87,28 3:93,29 1:115,30 1:89,33 3:98,33 1:103,35 5:91,36 1:116,36 1:85,38 1:110,41 1:117,41 3:36,43 4:84,43 5:15,44 3:24,44 1:97,44 2:90,45 1:103,46 3:116,46 1:109,48 4:24,49 1:34,49 4:95,49 1:10,50 1:39,51 4:88,51 1:104,52 3:14,53 1:53,53 3:63,54 1:115,54 3:36,55 1:7,64 1:43,64 4:56,64 4:74,64 1:113,64 1:47,68 1:42,69 1:95,70 1:61,71 5:74,71 3:101,72 3:106,72 3:111,75 4:82,77 3:103,77 1:71,78 1:61,79 1:89,79 2:110,80 3:77,83 3:83,84 1:70,87 5:75,87 1:106,92 3:74,102 1:86,103 1:70,108 3:75,108 2:89,109 1:106,109 3:97,110 3:117,111 1:6,112 3:57,112 2:70,113 4:78,114 3:50,116 3:114,116 3:10,117'.split(' ')){const[k,x,y]=t.split(/[:,]/).map(Number);const m=TREES[k-1],ok=(a,b)=>{for(let i=0;i<m.size[0];i++)for(let j=0;j<m.size[1];j++)if(!free(x+a+i,y+b+j)||W.at(x+a+i,y+b+j,G))return false;return place(m,x+a,y+b,G,0)};
 const q=NEAR.find(([a,b])=>ok(a,b));if(q)tn++;if(!q||q[0]||q[1])console.log('tree',t,q?'moved by '+q:'has no room')}
W.group='Besucher';let vis=0;
for(let y=5;y<123;y++)for(let x=5;x<123;x++){if(!path(x,y)||hill(x,y))continue;if(hash(x,y,31)<.24){person(x,y,G);vis++}}
W.group='Blumen';
for(let y=5;y<123;y++)for(let x=5;x<123;x++)if(free(x,y)&&hash(x,y,41)<.3&&W.at(x,y,G)===0)W.put(hash(x,y,43)<.5?'round-plate-1x1':'cone-brick-1x1',x,y,G,0,hash(x,y,43)<.5?pick([L(353,.15,'#ff5a7a'),L(14,.15,'#ffd23a'),L(15,.15,'#ffffff'),L(30,.15,'#c77dff'),L(462,.15,'#ff9a3c')]):pick([2,74]));
if(process.env.PLAN)writeFileSync('plan.json',JSON.stringify({seed,refs:refs.map(r=>[r.m.id,r.x,r.y,r.rot]),trees:tn,visitors:vis}));
console.log('no room for',JSON.stringify(houses),'trees',tn,'visitors',vis);
// ---------- terrain bricks, then what still floats
W.group='Boden';for(let z=0;z<G+HT;z++)for(let y=0;y<N;y++)for(let x=0;x<N;x++){const i=W.i(x,y,z);if(W.occ[i]!==-9)continue;W.occ[i]=0;W.stud[i]=0;W.put('plate-1x1',x,y,z,0,groundLook(x,y,z))}
const pr=W.prop(422,{Stahlachterbahn:151,Holzachterbahn:84});console.log('props',JSON.stringify(pr));
// a model that has lost a brick is no longer the model: its bricks become plain bricks of the group
let broken=0;for(const[k,r]of refs.entries())if(r.ids.some(i=>!W.p[i])){broken++;for(const i of r.ids)if(W.p[i])delete W.p[i].ref;refs[k]=null}
let total=W.p.filter(Boolean).length;console.log('bricks before trimming',total,'broken models',broken);
const per={};for(const q of W.p)if(q)per[q.g]=(per[q.g]??0)+1;console.log(JSON.stringify(per));
// trim: three plates on top of each other, hidden in the ground, become one brick; one course of each block of ground first. An odd rest: two plates next to each other become one
let extra=total-TARGET;if(extra<0){console.log('TOO FEW',extra);process.exit(1)}
const TALL=9,chunkOf=q=>`${q.x>>4},${q.y>>4},${Math.floor(q.z/TALL)}`; // blocks of ground: 16 x 16 cells, 9 layers
const plain=(x,y,z)=>{const q=W.p[Math.max(0,W.at(x,y,z))];return q&&q.g==='Boden'&&q.b==='plate-1x1'},hidden=(x,y,z)=>plain(x,y,z)&&[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1]].every(([a,b,c])=>W.at(x+a,y+b,z+c)>0);
W.group='Boden';if(extra%2){const[x,y,z]=[40,40,1],look=W.p[W.at(x,y,z)].look;if(!plain(x,y,z)||!plain(x+1,y,z))throw Error('no pair');W.del(W.at(x,y,z));W.del(W.at(x+1,y,z));W.put('plate-1x2',x,y,z,1,look);extra--}
const order=[];for(let cz=0;cz*TALL<G+HT;cz++)for(let cy=0;cy<8;cy++)for(let cx=0;cx<8;cx++)order.push([cx,cy,cz]);
outer:for(const zz of[3,6,0])for(const[cx,cy,cz]of order)for(let y=cy*16;y<cy*16+16;y++)for(let x=cx*16;x<cx*16+16;x++){if(!extra)break outer;const z=cz*TALL+zz;if(![0,1,2].every(k=>hidden(x,y,z+k)))continue;
 const look=W.p[W.at(x,y,z+1)].look;for(const k of[0,1,2])W.del(W.at(x,y,z+k));W.put('brick-1x1',x,y,z,0,look);extra-=2}
total=W.p.filter(Boolean).length;console.log('bricks',total);if(total!==TARGET)process.exit(1);
if(W.loose().size){console.log('still loose');process.exit(1)}
// ---------- write builds
const OUT='out/builds';rmSync('out',{recursive:true,force:true});mkdirSync(OUT,{recursive:true});const files=[];
const save=b=>{files.push(b.id);writeFileSync(`${OUT}/${b.id}.json`,JSON.stringify(b))};
const slug=s=>s.toLowerCase().replaceAll('ä','ae').replaceAll('ö','oe').replaceAll('ü','ue').replaceAll('ß','ss').replace(/[^a-z0-9]+/g,'-');
const norm=q=>({brick:q.b,...(q.r?{rot:q.r}:{}),...q.look});
const used=new Set(refs.filter(Boolean).map(r=>r.m));for(const m of used)save({id:m.id,name:m.name,pieces:m.ps.map((q,i)=>({id:'p'+(i+1),pos:[q.x,q.y,q.z],...norm(q)}))});
const root=[],steps=[];let rn=0;const byHash=new Map();
function emit(kind,name,items){ // items: {pos,...}; saved with the lowest corner at 0, equal ones only once
 const lo=[0,1,2].map(a=>items.reduce((m,i)=>Math.min(m,i.pos[a]),1e9));const ps=items.map((i,k)=>({id:'p'+(k+1),...i,pos:i.pos.map((v,a)=>v-lo[a])}));
 const h=createHash('sha1').update(JSON.stringify(ps)).digest('hex');let id=byHash.get(h);if(!id){id=kind;byHash.set(h,id);save({id,name,pieces:ps})}const p={id:'p'+(++rn),build:id,pos:lo};root.push(p);return p.id}
const chunks=new Map(),groups=new Map();
for(const q of W.p){if(!q||q.ref!==undefined&&refs[q.ref])continue;const it={pos:[q.x,q.y,q.z],...norm(q)};if(q.g==='Boden'){const k=chunkOf(q);if(!chunks.has(k))chunks.set(k,[]);chunks.get(k).push(it)}else{if(!groups.has(q.g))groups.set(q.g,[]);groups.get(q.g).push(it)}}
for(const r of refs)if(r){if(!groups.has(r.g))groups.set(r.g,[]);groups.get(r.g).push({pos:[r.x,r.y,r.z],build:r.m.id,...(r.rot?{rot:r.rot}:{})})}
const lev=new Map();let cn=0;for(const[k,items]of[...chunks].sort((a,b)=>a[0].split(',')[2]-b[0].split(',')[2])){const z=+k.split(',')[2];if(items.length>2000)throw Error('block of ground '+k+' has '+items.length);const before=byHash.size;const id=emit('rebental-boden-'+(cn+1),'Rebental: Boden '+(cn+1),items);if(byHash.size>before)cn++;if(!lev.has(z))lev.set(z,[]);lev.get(z).push(id)}
const ORDER=['Keller','Eingang','Dorf','See','Parkbahn','Wildwasserbahn','Windmühle','Weinberg','Traubenrad','Kettenkarussell','Holzachterbahn','Stahlachterbahn','Fallturm','Ballons','Wald','Blumen','Besucher'];
for(const g of groups.keys())if(!ORDER.includes(g))throw Error('group '+g);
const gsteps=[];for(const g of ORDER){const items=groups.get(g);if(!items)continue;items.sort((a,b)=>a.pos[2]-b.pos[2]);const n=Math.ceil(items.length/2000),ids=[];for(let i=0;i<n;i++)ids.push(emit(`rebental-${slug(g)}${models.has('rebental-'+slug(g))?'-platz':''}${n>1?'-'+(i+1):''}`,`Rebental: ${g}${n>1?' '+(i+1):''}`,items.slice(i*2000,i*2000+2000)));gsteps.push([g,ids])}
for(const[z,ids]of[...lev].sort((a,b)=>a[0]-b[0]))steps.push({title:z*TALL<G?`Boden, Schicht ${z+1}`:`Weinberg, Stufe ${z-Math.floor(G/TALL)}`,pieces:ids});
// the ground above the halls rests on their ceiling
steps.splice(4,0,{title:gsteps[0][0],pieces:gsteps[0][1]});for(const[g,ids]of gsteps.slice(1))steps.push({title:g,pieces:ids});
save({id:'freizeitpark-rebental',name:'Freizeitpark Rebental',description:'Ein erfundener schwäbischer Freizeitpark aus genau 1.000.000 Steinen: Weinberg mit Windmühle, Holz- und Stahlachterbahn, Wildwasserbahn, Traubenrad, Fachwerkdorf und Parkbahn. Im Sockel sind ein Weinkeller und eine Kristallhöhle.',pieces:root,steps});
writeFileSync('out/order.json',JSON.stringify(files));console.log('builds',files.length,'root pieces',root.length,'ground kinds',cn);
