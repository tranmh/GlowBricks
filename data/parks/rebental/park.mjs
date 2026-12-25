// Builds "Freizeitpark Rebental", an original park, as exactly 1,000,000 bricks. Writes out/builds/*.json and out/order.json
import {writeFileSync,mkdirSync,rmSync} from 'fs';
import {createHash} from 'crypto';
const e=await import('/home/tranmh/work/GlowBricks/dist/engine/index.js');
const TARGET=1_000_000,N=128,H=256,G=+(process.env.G??58);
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
 put(b,x,y,z,r=0,look={}){if(typeof look==='string')look={color:look};if(!this.fits(b,x,y,z,r)){this.miss++;return 0}
  const s=shape(b,r),n=this.p.length;this.p.push({b,x,y,z,r,look,g:this.group});
  for(const[a,c,d]of s.cells)this.occ[this.i(x+a,y+c,z+d)]=n;for(const[a,c,d]of s.studs)this.stud[this.i(x+a,y+c,z+d)]=1;return n}
 del(n){const q=this.p[n];if(!q)return;const s=shape(q.b,q.r);for(const[a,c,d]of s.cells){const i=this.i(q.x+a,q.y+c,q.z+d);this.occ[i]=0;this.stud[i]=0}this.p[n]=null}
 col(x,y,z0,z1,color,b='block-1x1'){const h=shape(b,0).size[2];let z=z0;for(;z+h<=z1;z+=h)this.put(b,x,y,z,0,typeof color==='function'?color(x,y,z):color);if(z<z1)this.put('plate-1x1',x,y,z,0,typeof color==='function'?color(x,y,z):color)}
 // cells: Map "x,y" -> look, tiled with plates or blocks, staggered from layer to layer
 sheet(z,cells,fam='plate',phase=z){
  const sizes=(fam==='plate'?[[8,8],[6,8],[6,6],[4,8],[4,6],[4,4]]:[]).concat([[2,8],[2,6],[2,4],[2,3],[2,2],[1,8],[1,6],[1,4],[1,3],[1,2],[1,1]]).filter(([w,d])=>fam!=='tile'||(w===1&&d<=4)||(w===2&&(d===2||d===4)));
  const left=new Map(cells);const keys=[...cells.keys()].map(k=>k.split(',').map(Number));const f=phase&1?-1:1;
  keys.sort((a,b)=>phase&1?f*(a[0]-b[0])||f*(a[1]-b[1]):(a[1]-b[1])||(a[0]-b[0]));
  const key=l=>typeof l==='string'?l:JSON.stringify(l);
  for(const[x,y]of keys){const l=left.get(x+','+y);if(l===undefined)continue;const c=key(l);
   search:for(const[a,b]of sizes)for(const r of phase&1?[1,0]:[0,1]){const w=r?b:a,d=r?a:b;const x0=f>0?x:x-w+1,y0=f>0?y:y-d+1;let ok=true;
    for(let i=0;i<w&&ok;i++)for(let j=0;j<d;j++){const q=left.get((x0+i)+','+(y0+j));if(q===undefined||key(q)!==c){ok=false;break}}
    if(!ok||!this.fits(`${fam}-${a}x${b}`,x0,y0,z,r))continue;
    this.put(`${fam}-${a}x${b}`,x0,y0,z,r,l);for(let i=0;i<w;i++)for(let j=0;j<d;j++)left.delete((x0+i)+','+(y0+j));break search}}}
 disc(cx,cy,r,z,look,fam='plate',hole=0){const m=new Map();for(let x=Math.floor(cx-r);x<=cx+r+1;x++)for(let y=Math.floor(cy-r);y<=cy+r+1;y++){const q=Math.hypot(x+.5-cx,y+.5-cy);if(q<=r&&q>=hole)m.set(x+','+y,typeof look==='function'?look(x+.5-cx,y+.5-cy,q):look)}this.sheet(z,m,fam)}
 rect(x,y,w,d,z,look,fam='plate'){const m=new Map();for(let i=0;i<w;i++)for(let j=0;j<d;j++)m.set((x+i)+','+(y+j),typeof look==='function'?look(i,j):look);this.sheet(z,m,fam)}
 // picture in the plane y: rows are 2 layers high, f(u,v) gives a look or nothing
 mural(x0,y,z0,w,rows,f0){const f=(u,v)=>this.at(x0+u,y,z0+2*v)===0&&this.at(x0+u,y,z0+2*v+1)===0?f0(u,v):null;for(let v=0;v<rows;v++){let u=0,first=v&1,was='';while(u<w){const l=f(u,v);if(!l){u++;first=v&1;continue}if(JSON.stringify(l)!==was){was=JSON.stringify(l);first=v&1}let n=1;while(u+n<w&&JSON.stringify(f(u+n,v))===JSON.stringify(l))n++;
   let len=[8,6,4,3,2,1].find(k=>k<=n);if(first&&len>2)len=len===8?4:2;first=0;this.put(`block-1x${len}`,x0+u,y,z0+2*v,1,l);u+=len}}}
 // which bricks nothing holds
 loose(){const n=this.p.length,up=new Int32Array(n);for(let i=0;i<n;i++)up[i]=i;const f=i=>{while(up[i]!==i)i=up[i]=up[up[i]];return i};
  for(let i=1;i<n;i++){const q=this.p[i];if(!q)continue;for(const[a,c,d]of shape(q.b,q.r).sockets){const x=q.x+a,y=q.y+c,z=q.z+d;if(z===0)up[f(i)]=f(0);else{const j=this.i(x,y,z-1);if(this.stud[j]&&this.occ[j])up[f(i)]=f(this.occ[j])}}}
  const out=new Map();const g=f(0);for(let i=1;i<n;i++)if(this.p[i]&&f(i)!==g){const r=f(i);if(!out.has(r))out.set(r,[]);out.get(r).push(i)}return out}
 // props up loose groups with posts, removes what cannot be held
 prop(color='#8a5a34',by={}){let posts=0,gone=0;const lost={};for(let k=0;k<8;k++){const l=this.loose();if(!l.size)break;
   for(const ids of l.values()){let best=null;for(const i of ids){const q=this.p[i];for(const[a,c,d]of shape(q.b,q.r).sockets){const x=q.x+a,y=q.y+c;let z=q.z+d-1;while(z>=0&&this.at(x,y,z)===0)z--;
      if(z>=0&&!(this.stud[this.i(x,y,z)]))continue;const len=q.z+d-1-z;if(len>0&&(!best||len<best.len))best={x,y,z:z+1,len,g:q.g}}}
    if(best&&k<7){this.col(best.x,best.y,best.z,best.z+best.len,by[best.g]??color,'round-1x1');posts++}else{for(const i of ids){const q=this.p[i];lost[q.g+':'+q.b]=(lost[q.g+':'+q.b]??0)+1;this.del(i);gone++}}}}
  return{posts,gone,lost}}
}
// ---------- models: small builds used many times
const models=new Map();
function model(id,name,w,d,h,make){const s=new Space(w,d,h);make(s);if(process.env.DBG&&/ballon-1|tor|kettenk|fallt/.test(id))for(const g of s.loose().values())console.log(id,'loose',g.length,g.slice(0,3).map(i=>{const q=s.p[i];return q.b+'@'+[q.x,q.y,q.z]}).join(' '));const pr=s.prop();if(pr.gone||pr.posts)console.log('model',id,JSON.stringify(pr));
 let ps=s.p.filter(Boolean);const lo=[1e9,1e9,1e9],hi=[0,0,0];for(const q of ps){const z=shape(q.b,q.r).size;[q.x,q.y,q.z].forEach((v,a)=>{lo[a]=Math.min(lo[a],v);hi[a]=Math.max(hi[a],v+z[a])})}
 ps=ps.map(q=>({...q,x:q.x-lo[0],y:q.y-lo[1],z:q.z-lo[2]}));
 const m={id,name,ps,size:hi.map((v,a)=>v-lo[a])};if(ps.length>2000)throw Error(id+' has '+ps.length);models.set(id,m);return m}
const W=new Space(N,N,H);const refs=[];
function place(m,x,y,z,rot=0){ // at the lowest corner after turning
 const list=m.ps.map(q=>{const s=shape(q.b,q.r).size;const[a,b,c]=e.turnBox([q.x,q.y,q.z],s,m.size,rot);return{b:q.b,x:x+a,y:y+b,z:z+c,r:(q.r+rot)%4,look:q.look}});
 if(!list.every(q=>W.fits(q.b,q.x,q.y,q.z,q.r)))return false;
 const ids=list.map(q=>W.put(q.b,q.x,q.y,q.z,q.r,q.look));ids.forEach(i=>W.p[i].ref=refs.length);refs.push({m,x,y,z,rot,ids,g:W.group});return true}
// ---------- land
const HX=34,HY=93,HR=29,HT=48;
const hill=(x,y)=>{const a=Math.atan2(y-HY,x-HX),r=Math.hypot(x+.5-HX,y+.5-HY)/(HR*(1+.05*Math.sin(3*a+1)));if(r>=1||x>=42&&y<78)return 0;return Math.min(HT,Math.ceil((1-r)*HT*1.5/4)*4)};
const lake=(x,y)=>Math.hypot((x-25)/17,(y-30)/14)+.05*Math.sin(Math.atan2(y-30,x-25)*5)<1;
const pond=(x,y)=>Math.hypot((x-98)/8,(y-96)/6)<1;
const rail=(x,y)=>{const m=Math.min(x,y,N-1-x,N-1-y);return m>=2&&m<=4};
const top=new Int16Array(N*N);const surf=[];
const inR=(x,y,a,b,c,d)=>x>=a&&x<c&&y>=b&&y<d;
const path=(x,y)=>{
 if(inR(x,y,60,0,68,26)||inR(x,y,44,26,84,30)||inR(x,y,44,46,84,50)||inR(x,y,44,26,48,64)||inR(x,y,80,26,84,64)||inR(x,y,6,60,122,64)||inR(x,y,66,60,70,122)||inR(x,y,84,34,88,38))return true;
 if(Math.hypot(x+.5-64,y+.5-38)<13)return true;return inR(x,y,48,26,80,50)&&false};
const GR=['#4fae4a','#57b551','#48a344','#5fbb55'];
for(let y=0;y<N;y++)for(let x=0;x<N;x++){let h=G+hill(x,y),c;const n=hash(x,y,1);
 if(lake(x,y)||pond(x,y)){h=G-3;c='#2a9fe0'}
 else if(rail(x,y))c=n<.5?'#8c8378':'#7b7268';
 else if(path(x,y)&&!hill(x,y))c=(x+y)%2?'#e6cf9e':'#d9bd86';
 else c=hill(x,y)?(n<.3?'#6fae46':n<.6?'#8a6a3e':'#7cba4c'):GR[Math.floor(n*4)];
 top[x+N*y]=h;surf.push(c)}
// layers of rock; repeats every 16 cells, so that the blocks of ground repeat, too
const ROCK=['#4a4450','#544d5c','#6b5a63','#84616a','#a5554a','#b8644c','#c87a55','#8f9a86','#a9ad92','#d8c08a','#e3cf9c','#c9a66b','#a87a48','#80573a'];
const rock=(x,y,z)=>{const w=Math.round(1.3*Math.sin((x%16)*Math.PI/8)+1.3*Math.cos((y%16)*Math.PI/8));const k=Math.floor((z+w)/G*ROCK.length);const c=ROCK[Math.max(0,Math.min(ROCK.length-1,k))];return c};
const gem=(x,y,z)=>hash(x%16,y%16,z+900)<.012;
// halls in the cut faces: wine cellar in front, crystal cave on the right
const cellar=(x,y,z)=>y<11&&x>=42&&x<86&&z>=12&&z<32&&!(y>=9&&false);
const cave=(x,y,z)=>x>=N-12&&y>=40&&y<84&&z>=10&&z<10+Math.round(20-((y-62)/22)**2*8);
const isVoid=(x,y,z)=>cellar(x,y,z)||cave(x,y,z);
// ammonites on the cut faces
const spiral=(u,v,R)=>{const r=Math.hypot(u,v);if(r>R)return 0;const a=Math.atan2(v,u)/(2*Math.PI);const t=(r/R*3.2-a+4)%1;return t<.3?1:2};
const FOS=[[0,20,22,9],[0,107,20,10],[1,20,24,9],[1,106,26,8]];
const fossil=(x,y,z)=>{for(const[s,c,zc,R]of FOS){const on=s===0?y===0:x===N-1;if(!on)continue;const u=(s===0?x:y)+.5-c,v=(z+.5-zc)/2;const k=spiral(u,v,R);if(k)return k===1?{color:'#6b4a2c'}:{color:'#f3cf86',glow:.12}}return null};
for(let y=0;y<N;y++)for(let x=0;x<N;x++){const t=top[x+N*y];for(let z=0;z<t;z++){if(isVoid(x,y,z))continue;const i=W.i(x,y,z);W.occ[i]=-9;W.stud[i]=1}}
const groundLook=(x,y,z)=>{const t=top[x+N*y];if(z===t-1){const c=surf[x+N*y];return lake(x,y)||pond(x,y)?{color:c,glow:.25}:{color:c}}
 const f=fossil(x,y,z);if(f)return f;if(z>=t-3)return{color:'#7a5230'};if(z>=G)return{color:z%4<2?'#9c7b52':'#8c6b45'};
 if(gem(x,y,z))return{color:['#40e0ff','#ff60c0','#a070ff'][Math.floor(z/7)%3],glow:.8};return{color:rock(x,y,z)}};
// make terrain bricks known to loose(): it always stands, except above the halls, which get two slabs as a ceiling
const base=(x,y)=>top[x+N*y];
const slab=(test,z)=>{const m=new Map();for(let y=0;y<N;y++)for(let x=0;x<N;x++)if(test(x,y))m.set(x+','+y,'#8a6b4a');for(const k of[0,1]){for(const s of m.keys()){const[x,y]=s.split(',').map(Number);W.occ[W.i(x,y,z+k)]=0;W.stud[W.i(x,y,z+k)]=0}W.sheet(z+k,m,'plate',k)}};
W.group='Keller';
slab((x,y)=>x>=38&&x<90&&y<14,32);
slab((x,y)=>x>=N-15&&y>=36&&y<88,31);
// between the arched cave roof and its slab there is rock that hangs: leave it out
for(let y=40;y<84;y++)for(let x=N-12;x<N;x++)for(let z=10;z<31;z++){const i=W.i(x,y,z);W.occ[i]=0;W.stud[i]=0}
const C={wood:'#8a5a34',dark:'#5b3a22',white:'#fff4dc',red:'#c8372d',gold:'#ffc83c',steel:'#9aa3b5'};
// wine cellar: pillars, barrels, lamps
for(let x=42;x<=85;x+=43/4|0){for(const y of[1,9]){W.col(x,y,12,32,'#c9b089')}}
const barrel=model('rebental-fass','Rebental: Weinfass',6,6,12,s=>{for(let z=0;z<8;z++)s.disc(3,3,z===0||z===7?2.3:3,z,z===2||z===5?'#3a3a44':z%2?'#a5693a':'#95592e');s.put('round-plate-2x2',2,2,8,0,{color:'#8b1e4b',glow:.7})});
for(const x of[45,55,65,75])place(barrel,x,2,12);for(const x of[48,58,68,77])place(barrel,x,8>5?4:0,12);
for(let x=44;x<84;x+=5)W.put('lantern',x,1,12,0,'#ffb840');
// crystal cave
for(let y=42;y<84;y+=7)W.col(N-2,y,10,31,'#7a6a72');
for(let y=41;y<83;y++)for(let x=N-11;x<N;x++)if(hash(x,y,5)<.16&&W.at(x,y,10)===0){const h=1+Math.floor(hash(x,y,6)*5);const c=pick(['#40e0ff','#a070ff','#ff60c0','#60ffb0']);for(let k=0;k<h;k++)W.put('round-1x1',x,y,10+2*k,0,{color:c,glow:.6});W.put('cone-1x1',x,y,10+2*h,0,{color:c,glow:.9})}
// ---------- plants, people, houses
const tree=(n,c1,c2,h,r)=>model('rebental-baum-'+n,'Rebental: Baum '+n,9,9,50,s=>{for(let z=0;z<6;z+=2)s.put('round-1x1',4,4,z,0,C.dark);for(let k=0;k<h;k++){const t=(k+.5)/h;const q=n<4?r*Math.sin(Math.PI*Math.min(.93,.18+t*.8)):r*(1-t)*(k%4<2?1:.72)+.6;s.disc(4.5,4.5,Math.max(.5,q),6+k,(x,y)=>hash(x+9.5|0,y+9.5|0,k)<.5?c1:c2,'plate')}});
const TREES=[tree(1,'#3f9a3c','#4cab45',9,2.7),tree(2,'#5aa83a','#6ab944',11,3.3),tree(3,'#d9862e','#c9702a',9,2.7),tree(4,'#1f6f45','#2a7f4f',16,3),tree(5,'#23653f','#2f7a4a',22,3.6)];
const COL=['#e53935','#1e88e5','#fdd835','#8e44ff','#00a896','#ff7f50','#ffffff','#e91e80'],SKIN=['#f2c9a0','#c98d5f','#8d5a3a','#ffdcb8'];
const person=(x,y,z)=>{if(W.at(x,y,z)||W.at(x,y,z+4)||!W.stud[W.i(x,y,z-1)])return;W.put('block-1x1',x,y,z,0,pick(['#33415c','#5b4636','#2f2f3a']));W.put('block-1x1',x,y,z+2,0,pick(COL));W.put('round-plate-1x1',x,y,z+4,0,pick(SKIN))};
// half-timbered house, front at y = 1 (the roof hangs over); d even
const house=(n,w,d,fl,wall,roof)=>model('rebental-haus-'+n,'Rebental: Fachwerkhaus '+n,w,d+2,60,s=>{const beam=C.dark,top=fl*8;
 for(let f=0;f<fl;f++){const z=f*8;if(f===0)s.put('door',(w>>1)-1,1,0,0,{color:'#7a3b1e',accent:C.white});
  for(let x=2;x+1<w-1;x+=4)for(const y of[1,d])if(s.fits('window',x,y,z+2))s.put('window',x,y,z+2,y===1?0:2,{color:beam,accent:'#ffd070',glow:.5});
  for(let y=3;y+1<d;y+=4)for(const x of[0,w-1])if(s.fits('window',x,y,z+2,1))s.put('window',x,y,z+2,1,{color:beam,accent:'#ffd070',glow:.5});}
 for(let x=0;x<w;x++)for(let y=1;y<=d;y++){if(x&&x<w-1&&y>1&&y<d)continue;for(let z=0;z<top;z++){if(s.at(x,y,z))continue;const v=z%8;const edge=(x===0||x===w-1)&&(y===1||y===d);const u=x===0||x===w-1?y:x;
   const c=z<2?'#a89a88':edge||v>=6||(u%4===1)||(v===(u%4)*2)?beam:wall;if(z%2===0&&s.at(x,y,z+1)===0)s.put('block-1x1',x,y,z,0,c);else s.put('plate-1x1',x,y,z,0,c)}}
 for(let k=0;k<d/2+1;k++){const z=top+2*k;const last=k===d/2;for(let x=0;x<w;){const n2=x+4<=w?4:x+2<=w?2:1;const b=`slope-${n2}x${n2===4?2:2}`;s.put(b,x,k,z,0,roof);s.put(b,x,d-k,z,2,roof);x+=n2}
  if(!last)for(const x of[0,w-1])for(let y=k+2;y<d-k;y++)s.put('block-1x1',x,y,z,0,y%3===0?beam:wall);}
 });
const WALL=['#fff4dc','#ffe2ad','#f7d3c0','#dbe8d0','#f3e9ff'],ROOF=['#b5402c','#a33a2a','#8f3b2b','#c4553a'];
const HOUSES=[];let hn=0;for(const[w,d,f]of[[9,8,2],[10,8,3],[12,8,2],[8,8,3],[13,10,3]])for(let k=0;k<2;k++){HOUSES.push(house(++hn,w,d,f,WALL[(hn)%5],ROOF[hn%4]))}
// ---------- village
W.group='Dorf';const houses=[];
const put=(m,x,y,rot)=>{const ok=place(m,x,y,G,rot);if(!ok)houses.push([m.id,x,y])};
put(HOUSES[0],48,13,2);put(HOUSES[2],70,13,2);put(HOUSES[4],48,51,0);put(HOUSES[7],71,51,0);
// town hall with a clock tower
const hall=model('rebental-uhrturm','Rebental: Uhrturm',9,9,110,s=>{for(let z=0;z<56;z+=2)for(let x=0;x<9;x++)for(let y=0;y<9;y++){if(x&&y&&x<8&&y<8)continue;const c=(x%8===0&&y%8===0)||z%14===12?'#b98a58':hash(x,y,z)<.2?'#ead9b8':'#f6e8c8';const u=x%8===0?y:x;const lit=z%14>=4&&z%14<9&&(u===3||u===5);const v=(z+1-47)/2,r=Math.hypot(u-4,v);
   if(z>=40&&z<54&&r<3.4)s.put('block-1x1',x,y,z,0,r<.6||(u===4&&v>0&&v<2.8)||(v>=-.6&&v<.6&&u>3&&u<6.5)?'#22222c':{color:'#fff8d8',glow:.8});else s.put('block-1x1',x,y,z,0,lit?{color:'#ffcf6a',glow:.7}:c)}
 s.rect(0,0,9,9,56,'#8a5a34');s.rect(0,0,9,9,57,'#8a5a34');for(let k=0;k<9;k++){const m=Math.min(4,k>>1);if(9-2*m>0)for(const q of[0,1])s.rect(m,m,9-2*m,9-2*m,58+2*k+q,k%2?'#3f7f77':'#4a8f86')}s.put('flame',4,4,76,0,{color:C.gold})});
put(hall,61,51,0);
// carousel
const carousel=model('rebental-karussell','Rebental: Karussell',21,21,60,s=>{const c=10.5;s.disc(c,c,9.5,0,'#a33a2a');s.disc(c,c,9.5,1,(x,y,r)=>r>8.6?{color:C.gold,glow:.4}:(Math.floor(r)%2?'#ffe9c0':'#f5c98a'));
 for(let z=2;z<20;z+=2)s.disc(c,c,2,z,z%4?'#fff':{color:'#ff6fa8',glow:.4},'block');
 for(let k=0;k<12;k++){const a=k*Math.PI/6,x=Math.floor(c+8*Math.cos(a)),y=Math.floor(c+8*Math.sin(a));s.col(x,y,2,20,C.gold,'round-1x1');const u=Math.floor(c+5.6*Math.cos(a+.26)),v=Math.floor(c+5.6*Math.sin(a+.26));s.put('round-1x1',u,v,2,0,C.gold);s.put('round-1x1',u,v,4,0,C.gold);s.put('block-1x2',u,v,6,k%2,COL[k%8]);s.put('round-1x1',u,v,8,0,pick(SKIN))}
 for(let k=0;k<14;k++)s.disc(c,c,k<2?10:10-k*.72,20+k,(x,y,r)=>{const t=Math.floor((Math.atan2(y,x)/Math.PI+1)*6);return k===0?{color:C.gold,glow:.7}:t%2?'#d8302f':'#fff6e4'});s.put('flame',10,10,34,0,C.gold)});
put(carousel,54,28,0);
// gate
const gate=model('rebental-tor','Rebental: Parktor',26,6,70,s=>{s.rect(3,2,20,2,28,'#7b2d5b');s.rect(3,2,20,2,29,'#7b2d5b');for(const cx of[3,23]){for(let z=0;z<34;z+=2)s.disc(cx,3,3,z,(x,y,r)=>z%8===6?'#b98a58':hash(x+9|0,y+9|0,z)<.25?'#d8c39a':'#ecd9b0','block');s.disc(cx,3,3,34,{color:C.gold,glow:.5});s.put('cone-4x4',cx-2,1,35,0,'#7b2d5b')}
 for(let z=20;z<28;z+=2)for(let x=6;x<20;x++){const h=Math.sqrt(Math.max(0,1-((x-12.5)/7)**2))*8;if(z-20>=h)for(const y of[2,3])s.put('block-1x1',x,y,z,0,'#ecd9b0')}
 for(let k=0;k<5;k++)for(let u=0;u<5-k;u++)s.put('round-1x1',11+u+(k>>1),2,26-2*k,0,{color:'#8e2fd0',glow:.7});});
W.group='Eingang';put(gate,51,7,0);
// visitors on all paths, lamps
W.group='Besucher';
for(let y=6;y<122;y++)for(let x=6;x<122;x++)if(path(x,y)&&!hill(x,y)&&!lake(x,y)){const r=hash(x,y,77);if(r<.012)W.put('lantern',x,y,G,0,'#ffc850');}
// ---------- railway round the park
W.group='Parkbahn';
for(let y=2;y<N-2;y++)for(let x=2;x<N-2;x++){const m=Math.min(x,y,N-1-x,N-1-y);if(m===2||m===4)W.put('tile-1x1',x,y,G,0,'#5d6470');else if(m===3&&(x+y)%2===0)W.put('tile-1x1',x,y,G,0,C.dark)}
const wagon=(n,c,loco)=>model('rebental-'+(loco?'lok':'wagen-'+n),'Rebental: '+(loco?'Dampflok':'Bahnwagen '+n),10,3,20,s=>{s.rect(0,0,10,3,1,'#2c2c36');s.rect(0,0,10,3,2,c);for(const x of[1,4,7])for(const y of[0,2])s.put('round-plate-1x1',x,y,0,0,'#15151c');
 if(loco){s.rect(0,0,6,3,3,c,'block');s.rect(0,0,6,3,5,c,'block');s.put('round-1x1',1,1,7,0,'#22222c');s.put('round-1x1',1,1,9,0,'#22222c');s.put('round-1x1',1,1,11,0,{color:'#ffffff',glow:.3});s.put('round-1x1',4,1,7,0,C.gold);for(let z=3;z<11;z+=2)for(const x of[7,9])for(const y of[0,2])s.put('block-1x1',x,y,z,0,z===7?{color:'#ffd070',glow:.6}:c);s.rect(6,0,4,3,11,'#22222c');s.rect(6,0,4,3,12,'#22222c')}
 else{for(let x=0;x<10;x+=3)for(const y of[0,2])s.col(x,y,3,11,C.gold,'round-1x1');for(const x of[1,4,7]){s.put('block-1x1',x,1,3,0,pick(COL));s.put('round-plate-1x1',x,1,5,0,pick(SKIN))}s.rect(0,0,10,3,11,c);s.rect(0,0,10,3,12,'#fff4dc')}});
const LOK=wagon(0,'#1f7a4a',true),WAG=[wagon(1,'#c8372d'),wagon(2,'#1e6fc0'),wagon(3,'#e0a020')];
const onRail=(m,x,y,rot)=>{if(!place(m,x,y,G+1,rot))houses.push([m.id,x,y])};
onRail(LOK,72,2,0);[0,1,2,0,1].forEach((k,i)=>onRail(WAG[k],83+i*11>116?200:83+i*11,2,0));
onRail(LOK,N-5,60,1);[2,1,0].forEach((k,i)=>onRail(WAG[k],N-5,71+i*11,1));
// ---------- tracks
function track(name,pts,{wide=1,side,mid,post,gap=5,brace,postBrick='round-1x1',walls}){W.group=name;const n=pts.length,S=[];const P=i=>pts[(i+n)%n];
 for(let i=0;i<n;i++)for(let k=0;k<200;k++){const t=k/200,f=a=>{const[p0,p1,p2,p3]=[P(i-1)[a],P(i)[a],P(i+1)[a],P(i+2)[a]];return .5*(2*p1+(p2-p0)*t+(2*p0-5*p1+4*p2-p3)*t*t+(3*p1-p0-3*p2+p3)*t*t*t)};S.push([f(0),f(1),f(2)])}
 const cells=new Map();let len=0;const recent=[];const all=[];
 for(let i=0;i<S.length;i++){const a=S[i],b=S[(i+1)%S.length];const dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy)||1;len+=l;
  for(let o=-wide;o<=wide;o+=.5){const x=Math.floor(a[0]-dy/l*o),y=Math.floor(a[1]+dx/l*o);const k=x+','+y;const c=cells.get(k);const q=Math.abs(o)<=wide-.75||wide===0;if(c&&len-c.len<12||c&&i>S.length-400&&c.len<12){if(q)c.mid=true;continue}const v={x,y,z:G+Math.max(2,Math.round(a[2])),mid:q,len};cells.set(k,v);all.push(v)}}
 // one brick high at least two layers, down to the lowest neighbour, so that the pieces hold each other
 const at=new Map();for(const c of all)at.set(c.x+','+c.y+','+(c.len/12|0),c);const by=new Map();
 const near=(c,dx,dy)=>{for(const d of[0,-1,1]){const q=at.get((c.x+dx)+','+(c.y+dy)+','+((c.len/12|0)+d));if(q&&Math.abs(q.z-c.z)<9)return q}};
 for(const c of all){let lo=c.z-1;for(const[a,b]of[[1,0],[-1,0],[0,1],[0,-1]]){const q=near(c,a,b);if(q&&q.z<c.z)lo=Math.min(lo,q.z)}for(let z=lo;z<=c.z;z++){if(!by.has(z))by.set(z,new Map());if(W.at(c.x,c.y,z)===0)by.get(z).set(c.x+','+c.y,c.mid?mid:side)}}
 for(const z of[...by.keys()].sort((a,b)=>a-b))W.sheet(z,by.get(z));
 if(walls)for(const c of all)if(!c.mid)W.put('plate-1x1',c.x,c.y,c.z+1,0,walls);
 // posts
 for(const c of all){const on=brace?(!c.mid&&(Math.floor(c.len)%gap===0)):(c.mid&&Math.floor(c.len)%gap===0);if(!on)continue;let z=c.z-1;while(W.at(c.x,c.y,z)!==0&&z>c.z-10)z--;const hi=z;while(z>=0&&W.at(c.x,c.y,z)===0)z--;if(z>=0&&W.stud[W.i(c.x,c.y,z)]&&hi>z)W.col(c.x,c.y,z+1,hi+1,post,postBrick)}
 if(brace){// planks between the posts, every 8 layers
  const lv=new Map();for(const c of all){for(let z=G+7;z<c.z-3;z+=8){if(!lv.has(z))lv.set(z,[]);lv.get(z).push(c)}}
  for(const[z,cs]of lv){const m=new Map();for(const c of cs)if(!c.mid){const i=W.i(c.x,c.y,z),q=W.p[W.occ[i]>0?W.occ[i]:0];if(W.occ[i]===0||(q&&q.b===postBrick&&q.g===name&&false))m.set(c.x+','+c.y,brace)}W.sheet(z,m)}}
 return{S,len}}
function train(t,from,cars,colors,every=3.2){let len=0,i=0,k=0;const S=t.S;for(;i<S.length*2&&k<cars;i++){const a=S[i%S.length],b=S[(i+1)%S.length];len+=Math.hypot(b[0]-a[0],b[1]-a[1]);if(len<from+k*every)continue;const x=Math.floor(a[0]),y=Math.floor(a[1]);let z=G+Math.round(a[2])+8;while(z>G&&W.at(x,y,z)===0)z--;if(W.at(x,y,z)>0&&W.stud[W.i(x,y,z)]){W.put('block-1x1',x,y,z+1,0,colors[k%colors.length]);W.put('block-1x1',x,y,z+3,0,pick(COL));W.put('round-plate-1x1',x,y,z+5,0,pick(SKIN))}k++}}
// wooden coaster "Holzwurm" at the back right
const wood=track('Holzachterbahn',[[76,70,6],[90,69,6],[104,70,14],[116,76,44],[118,90,66],[116,106,72],[108,117,40],[94,118,10],[80,117,30],[74,106,46],[78,94,30],[88,86,10],[100,84,30],[109,92,44],[106,106,26],[95,108,8],[86,106,22],[84,96,16+4],[90,78,22],[82,77,10]].map(([x,y,z])=>[84+(x-74)*.8,y,z]),{side:'#b87a44',mid:'#e2b270',post:'#a56a3a',brace:'#8a5a34',gap:3,postBrick:'block-1x1'});
train(wood,60,7,['#c8372d']);train(wood,190,7,['#1e6fc0']);
// steel coaster "Rebensturm" at the front right, glowing track
const steel=track('Stahlachterbahn',[[92,8,8],[104,8,10],[117,12,40],[118,24,84],[117,38,88],[110,48,50],[103,40,14],[104,28,30],[110,20,50],[104,14,40],[99,22,22],[100,36,34],[106,52,24],[116,55,34],[112,42,14],[108,32,10],[100,16,8],[94,18,6]],{side:{color:'#ff2f7a',glow:.5},mid:'#e9ecf5',post:'#c9cfdd',gap:7});
train(steel,45,6,['#22d3ee']);train(steel,150,6,['#ffd21f']);
// log flume from the hill into the lake
const flume=track('Wildwasserbahn',[[30,30,2],[31,42,4],[33,54,22],[35,66,40],[30,72,46],[20,70,42],[12,62,34],[9,50,24],[10,40,14],[16,33,4],[23,29,2]],{side:'#8a5a34',mid:{color:'#38bdf8',glow:.4},post:C.wood,gap:4,walls:'#a56a3a'});
train(flume,14,2,['#7a4a28']);train(flume,70,2,['#7a4a28']);
// ---------- giant wheel "Traubenrad"
W.group='Traubenrad';{const R=19,x0=100-R-3,y0=66>0?56:0,z0=G;}
const wheel=(()=>{const R=17,w=2*R+3,cz=R+7;const s=new Space(w,10,130);const cx=w/2,m=Math.floor(cx);
 for(let x=m-1;x<=m+1;x++)s.put('block-1x8',x,1,2*cz,0,{color:C.gold,glow:.5});
 const f=(u,v)=>{const a=u+.5-cx,b=v-cz,r=Math.hypot(a,b);if(r<2.6)return{color:C.gold,glow:.6};if(r<=R&&r>R-2)return{color:'#8a35d6',glow:.4};if(r<R-1&&(Math.abs(a)<1||Math.abs(b)<1||Math.abs(Math.abs(a)-Math.abs(b))<1.1))return'#f2ecff';return null};
 for(const y of[3,6])s.mural(0,y,0,w,cz+R+1,f);
 const leg=(u,v)=>{const a=Math.abs(u+.5-cx),b=cz-v;return v<cz&&(Math.abs(a-b*.42)<1.3||b<=2&&a<2)?'#5b2a86':null};
 for(const y of[1,8])s.mural(0,y,0,w,cz,leg);
 for(let k=0;k<12;k++){const a=(k+.5)*Math.PI/6,x=Math.floor(cx+(R-1)*Math.cos(a));let z=2*Math.floor(cz+(R-1)*Math.sin(a));while(z>0&&s.at(x,3,z)>0)z--;if(!s.put('block-1x4',x,3,z-1,0,C.gold))continue;
  const col={color:['#9b3fe0','#58c23a','#e0407a','#ffd23a'][k%4],glow:.6};for(const y of[4,5])for(let q=1;q<=3;q++)s.put('round-1x1',x,y,z-1-2*q,0,col)}
 const pr=s.prop('#5b2a86');console.log('wheel',s.p.filter(Boolean).length,pr);return s})();
for(const q of wheel.p.filter(Boolean))W.put(q.b,q.x+44,q.y+66,q.z+G,q.r,q.look);
// ---------- windmill
const mill=(()=>{const s=new Space(46,24,150);const cx=23,cy=13;for(const x of[22,23])for(const z of[50,52])s.put('block-1x8',x,2,z,0,C.dark);for(let z=0;z<56;z+=2){const r=7.5-z*.05;for(let x=0;x<46;x++)for(let y=0;y<24;y++){const q=Math.hypot(x+.5-cx,y+.5-cy);if(q<=r&&q>4.2){const a=Math.round(Math.atan2(y+.5-cy,x+.5-cx)*4/Math.PI);const lit=z%16>=6&&z%16<12&&Math.abs(Math.atan2(y+.5-cy,x+.5-cx)*4/Math.PI-a)<.18&&a%2===0;s.put('block-1x1',x,y,z,0,z<8?(hash(x,y,z)<.4?'#9a8f82':'#b0a596'):lit?{color:'#ffd070',glow:.7}:hash(x,y,z)<.12?'#efe3c8':'#fff8ea')}}}
 for(let k=0;k<16;k++)s.disc(cx,cy,7-k*.42,56+k,k%4<2?'#a8432e':'#93392a');
 const v0=26,arm=21;
 s.mural(0,2,0,46,60,(u,v)=>{const a=u+.5-23,b=v+.5-v0;const A=Math.abs(a),B=Math.abs(b);if(A<1&&B<1)return null;if(A<5&&B>1&&B<2)return C.dark;if(A<1&&B<arm)return C.dark;if(B<1&&A<arm)return C.dark;const sail=(p,q)=>q>4&&q<arm&&p>0&&p<6;
  if((b>0?sail(a,B):sail(-a,B))&&A<6)return Math.floor(B)%4===0?C.dark:'#fff1cf';if((a>0?sail(-b,A):sail(b,A))&&B<6)return Math.floor(A)%4===0?C.dark:'#fff1cf';return null});
 if(process.env.DBG)for(const g of s.loose().values())console.log('loose',g.length,g.slice(0,3).map(i=>{const q=s.p[i];return q.b+'@'+[q.x,q.y,q.z]}).join(' '));const pr=s.prop('#5b3a22');console.log('mill',s.p.filter(Boolean).length,pr);return s})();
W.group='Windmühle';const HTOP=G+HT;
// the mill stands on its own flat hump of the hill top
for(let x=0;x<N;x++)for(let y=0;y<N;y++);
{let lo=1e9;for(const q of mill.p.filter(Boolean)){const X=q.x+HX-23,Y=q.y+HY-13;W.put(q.b,X,Y,q.z+HTOP,q.r,q.look)}}
// ---------- swing tower, free-fall tower, balloons
W.group='Kettenkarussell';{const x=104,y=66;}
const swing=model('rebental-kettenkarussell','Rebental: Kettenkarussell',23,23,90,s=>{const c=11.5;s.put('plate-2x2',4,17,45,0,'#fff4dc');s.disc(c,c,5,0,'#c8372d');s.disc(c,c,5,1,'#fff4dc');for(let z=2;z<44;z+=2)s.disc(c,c,1.9,z,z%8===2?{color:'#ffe066',glow:.7}:'#1fa39a','block');
 for(let k=0;k<4;k++)s.disc(c,c,k<3?10.5:6.5,44+k,k===1||k===2?'#fff4dc':(x,y,r)=>r>9.4?{color:k%2?'#ff5fa2':'#ffe066',glow:.7}:Math.floor((Math.atan2(y,x)/Math.PI+1)*8)%2?'#1fa39a':'#fff4dc');s.disc(c,c,2,48,C.gold);s.put('beacon',10,10,49,0,'#ff5fa2');
 for(let k=0;k<16;k++){const a=k*Math.PI/8,x=Math.floor(c+9.4*Math.cos(a)),y=Math.floor(c+9.4*Math.sin(a));for(let z=42;z>22;z-=2)s.put('round-1x1',x,y,z,0,'#d5d9e4');s.put('block-1x1',x,y,22,0,COL[k%8]);s.put('round-plate-1x1',x,y,21,0,'#33415c')}});
put(swing,9,100-94+0>5?37+6>0?6:6:6,0);
W.group='Fallturm';const drop=model('rebental-fallturm','Rebental: Fallturm',10,10,190,s=>{for(const[a,b]of[[4,8],[4,0],[0,4],[8,4]])s.put('plate-2x2',a,b,82,0,'#33415c');s.disc(5,5,5,82,'#33415c');s.disc(5,5,5,83,'#33415c');s.disc(5,5,5,84,(x,y,r)=>r>4?{color:'#ff8a1f',glow:.6}:'#ff8a1f');s.disc(5,5,5,85,'#ff8a1f');for(let z=0;z<130;z+=2)for(let x=3;x<7;x++)for(let y=3;y<7;y++){if(x>3&&x<6&&y>3&&y<6)continue;const e1=(x===3||x===6)&&(y===3||y===6);s.put('block-1x1',x,y,z,0,z%16===14?{color:'#22d3ee',glow:.9}:e1?'#33415c':(z>>1)%2?'#dfe4ef':'#c3cbdb')}
 for(let x=0;x<10;x++)for(let y=0;y<10;y++){const r=Math.hypot(x-4.5,y-4.5);if(r>3.6&&r<4.9&&(x+y)%2){s.put('block-1x1',x,y,86,0,pick(COL));s.put('round-plate-1x1',x,y,88,0,pick(SKIN))}}
 s.disc(5,5,4.6,130,'#33415c');s.disc(5,5,4.6,131,{color:'#22d3ee',glow:.8});s.put('cone-4x4',3,3,132,0,'#ff8a1f')});
W.group='Ballons';const balloon=(n,a,b)=>model('rebental-ballon-'+n,'Rebental: Heißluftballon '+n,20,20,120,s=>{const c=10;s.col(9,9,0,40,'#e9dcc0','round-1x1');s.disc(c,c,2.6,40,C.wood);s.disc(c,c,2.6,41,C.wood);for(const[x,y]of[[8,8],[11,8],[8,11],[11,11]])s.col(x,y,42,52,C.wood,'round-1x1');s.put('block-1x1',9,9,42,0,'#1e88e5');s.put('round-plate-1x1',9,9,44,0,SKIN[0]);
 for(let k=0;k<34;k++){const t=k/33,r=k<16?2.4+7*Math.sin(t*Math.PI*1.02):9.4*Math.sqrt(Math.max(.05,1-((t-.52)/.5)**2));s.disc(c,c,Math.max(2.4,Math.min(9.4,r)),52+k,(x,y,q)=>q<Math.min(r-1.6,6.5)||(k%3===1&&k<17)||k%6===5&&q<r-.9?a:({color:Math.floor((Math.atan2(y,x)/Math.PI+1)*6)%2?a:b,glow:.3}),'plate')}});
const BAL=[balloon(1,'#e53935','#ffd23a'),balloon(2,'#1e88e5','#ffffff'),balloon(3,'#8e44ff','#7ed957')];
const tryAt=(m,list,z)=>{for(const[x,y]of list){const h=z??base(x+(m.size[0]>>1),y+(m.size[1]>>1));if(place(m,x,y,h,0))return[x,y];}console.log('no place for',m.id);return null};
const grid=(x0,y0,x1,y1,s=1)=>{const o=[];for(let y=y0;y<=y1;y+=s)for(let x=x0;x<=x1;x+=s)o.push([x,y]);return o};
console.log('balloons',tryAt(BAL[0],grid(6,40,30,60)),tryAt(BAL[1],grid(48,98,62,108).concat(grid(84,64,105,110))),tryAt(BAL[2],grid(6,104,14,118).concat(grid(64,66,64,110),grid(6,6,40,20))));
W.group='Fallturm';console.log('drop',tryAt(drop,[...grid(70,80,74,112),...grid(52,84,60,112),...grid(84,28,92,56)],G));
W.group='Dorf';for(const[k,r,l]of[[1,1,grid(30,40,36,50)],[3,3,grid(71,50,92,56)],[5,2,grid(34,6,42,14)],[6,3,grid(76,6,84,24)],[8,0,grid(20,48,36,58)],[9,2,grid(6,6,20,14)],[0,1,grid(34,30,42,50)],[2,0,grid(48,100,56,116)],[3,1,grid(71,98,80,118)]]){const q=l.find(([x,y])=>place(HOUSES[k],x,y,G,r));console.log('house',k,q)}
// barrels as boats on the lake
W.group='See';for(const[x,y]of[[14,24],[36,26],[24,20],[33,38],[18,38]])if(lake(x,y)&&W.fits('round-plate-4x4',x,y,G-3)){W.put('round-4x4',x,y,G-3,0,'#a5693a');W.put('round-plate-4x4',x,y,G-1,0,'#3a3a44');for(const[a,b]of[[1,1],[2,2]]){W.put('block-1x1',x+a,y+b,G,0,pick(COL));W.put('round-plate-1x1',x+a,y+b,G+2,0,pick(SKIN))}}
// ---------- vines on the terraces
W.group='Weinberg';
for(let y=60;y<N;y++)for(let x=0;x<70;x++){const h=hill(x,y);if(!h||h>=HT)continue;const z=G+h;const r=Math.hypot(x+.5-HX,y+.5-HY);if(Math.floor(r*1.0)%2===0){if(W.put('round-1x1',x,y,z,0,hash(x,y,3)<.5?'#2f8f3a':'#3da547')&&hash(x,y,4)<.55){if(hash(x,y,8)<.55)W.put('round-plate-1x1',x,y,z+2,0,{color:hash(x,y,9)<.6?'#8e2fd0':'#c6e84a',glow:.45});else W.put('cone-1x1',x,y,z+2,0,'#57b84a')}}}
// ---------- forest, flowers and visitors where there is still room
W.group='Wald';let tn=0;const free=(x,y)=>!path(x,y)&&!lake(x,y)&&!pond(x,y)&&!hill(x,y)&&Math.min(x,y,N-1-x,N-1-y)>4;
for(let y=6;y<118;y++)for(let x=6;x<118;x++){if(hash(x,y,21)>.6)continue;const m=TREES[Math.floor(hash(x,y,22)*5)];let ok=true;for(let i=0;i<m.size[0]&&ok;i+=1)for(let j=0;j<m.size[1];j+=1)if(!free(x+i,y+j)||W.at(x+i,y+j,G)){ok=false;break}if(ok&&place(m,x,y,G,0))tn++}
W.group='Besucher';let vis=0;
for(let y=5;y<123;y++)for(let x=5;x<123;x++){if(!path(x,y)||hill(x,y))continue;if(hash(x,y,31)<.24){person(x,y,G);vis++}}
W.group='Blumen';
for(let y=5;y<123;y++)for(let x=5;x<123;x++)if(free(x,y)&&hash(x,y,41)<.3&&W.at(x,y,G)===0)W.put(hash(x,y,43)<.5?'round-plate-1x1':'cone-1x1',x,y,G,0,hash(x,y,43)<.5?{color:pick(['#ff5a7a','#ffd23a','#ffffff','#c77dff','#ff9a3c']),glow:.15}:pick(['#3f9a3c','#6fbf4a']));
console.log('no room for',JSON.stringify(houses),'trees',tn,'visitors',vis);
// ---------- terrain bricks, then what still floats
W.group='Boden';for(let z=0;z<G+HT;z++)for(let y=0;y<N;y++)for(let x=0;x<N;x++){const i=W.i(x,y,z);if(W.occ[i]!==-9)continue;W.occ[i]=0;W.stud[i]=0;W.put('plate-1x1',x,y,z,0,groundLook(x,y,z))}
const pr=W.prop('#8a5a34',{Stahlachterbahn:'#c9cfdd',Holzachterbahn:'#a56a3a'});console.log('props',JSON.stringify(pr));
// a model that has lost a brick is no longer the model: its bricks become plain bricks of the group
let broken=0;for(const[k,r]of refs.entries())if(r.ids.some(i=>!W.p[i])){broken++;for(const i of r.ids)if(W.p[i])delete W.p[i].ref;refs[k]=null}
let total=W.p.filter(Boolean).length;console.log('bricks before trimming',total,'broken models',broken);
const per={};for(const q of W.p)if(q)per[q.g]=(per[q.g]??0)+1;console.log(JSON.stringify(per));
// trim: two plates of one colour deep in the ground become one block, whole blocks of ground first
let extra=total-TARGET;if(extra<0){console.log('TOO FEW',extra,'- raise G');process.exit(1)}
const chunkOf=q=>`${q.x>>4},${q.y>>4},${Math.floor(q.z/7)}`;
const order=[];for(const cz of[1,0,2,3,4,5])for(let cy=1;cy<7;cy++)for(let cx=1;cx<7;cx++)order.push([cx,cy,cz]);
outer:for(const zz of[2,4,0])for(const[cx,cy,cz]of order){if(extra<=0)break outer;
 const cells=[];let whole=true;for(let y=0;y<16&&whole;y++)for(let x=0;x<16;x++){const X=cx*16+x,Y=cy*16+y,Z=cz*7+zz;const a=W.p[W.at(X,Y,Z)],b=W.p[W.at(X,Y,Z+1)];if(!a||!b||a.g!=='Boden'||b.g!=='Boden'||a.b!=='plate-1x1'||b.b!=='plate-1x1'){whole=false;break}cells.push([X,Y,Z])}
 if(!whole)continue;for(const[X,Y,Z]of cells){if(!extra)break;const i=W.at(X,Y,Z),look=W.p[i].look;W.del(W.at(X,Y,Z+1));W.del(i);W.group='Boden';W.put('block-1x1',X,Y,Z,0,look);extra--}}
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
const lev=new Map();let cn=0;for(const[k,items]of[...chunks].sort((a,b)=>a[0].split(',')[2]-b[0].split(',')[2])){const z=+k.split(',')[2];const before=byHash.size;const id=emit('rebental-boden-'+(cn+1),'Rebental: Boden '+(cn+1),items);if(byHash.size>before)cn++;if(!lev.has(z))lev.set(z,[]);lev.get(z).push(id)}
const ORDER=['Keller','Eingang','Dorf','See','Parkbahn','Wildwasserbahn','Windmühle','Weinberg','Traubenrad','Kettenkarussell','Holzachterbahn','Stahlachterbahn','Fallturm','Ballons','Wald','Blumen','Besucher'];
for(const g of groups.keys())if(!ORDER.includes(g))throw Error('group '+g);
const gsteps=[];for(const g of ORDER){const items=groups.get(g);if(!items)continue;items.sort((a,b)=>a.pos[2]-b.pos[2]);const n=Math.ceil(items.length/2000),ids=[];for(let i=0;i<n;i++)ids.push(emit(`rebental-${slug(g)}${models.has('rebental-'+slug(g))?'-platz':''}${n>1?'-'+(i+1):''}`,`Rebental: ${g}${n>1?' '+(i+1):''}`,items.slice(i*2000,i*2000+2000)));gsteps.push([g,ids])}
for(const[z,ids]of[...lev].sort((a,b)=>a[0]-b[0]))steps.push({title:z*7<G?`Boden, Schicht ${z+1}`:`Weinberg, Stufe ${z-Math.floor(G/7)+1}`,pieces:ids});
// the ground above the halls rests on their ceiling
steps.splice(4,0,{title:gsteps[0][0],pieces:gsteps[0][1]});for(const[g,ids]of gsteps.slice(1))steps.push({title:g,pieces:ids});
save({id:'freizeitpark-rebental',name:'Freizeitpark Rebental',description:'Ein erfundener schwäbischer Freizeitpark aus genau 1.000.000 Steinen: Weinberg mit Windmühle, Holz- und Stahlachterbahn, Wildwasserbahn, Traubenrad, Fachwerkdorf und Parkbahn. Im Sockel sind ein Weinkeller und eine Kristallhöhle.',pieces:root,steps});
writeFileSync('out/order.json',JSON.stringify(files));console.log('builds',files.length,'root pieces',root.length,'ground kinds',cn);
