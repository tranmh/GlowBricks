// node build.mjs <work folder>   ->  <work folder>/final/*.json (builds of at most 2000 pieces) and story.json
// A night of fireworks: a wall of sky with HAPPY NEW YEAR in lights, a town with a clock tower at midnight, rockets that burst
// in the air and 2027 in large glowing digits. Everything is painted into one grid of cells (x, y, layers), laid in plates
// of 1 x n that cross from layer to layer, and cut into builds. LEN=3 lays longer plates: fewer bricks (default 2).
import {writeFileSync,mkdirSync,rmSync} from 'fs';
const {toId}=await import(new URL('../../../dist/server/store.js',import.meta.url));
const OUT=process.argv[2]??'.',LEN=+(process.env.LEN??2),X=128,Y=128,Z=256,A=X*Y;
const V=new Uint16Array(A*Z),T=new Uint8Array(A*Z),pal=[null],keys=new Map(),tags=[null];
let seed=2027;const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/2**32},pick=l=>l[rnd()*l.length|0];
/** A look: colour, glow, effect, and the longest plate that it is laid in. */
const look=(color,glow=0,effect,max=LEN)=>{const k=[color,glow,effect,max].join();if(!keys.has(k)){keys.set(k,pal.length);pal.push({color,glow,effect,max})}return keys.get(k)};
let tag=0;const part=name=>{tag=tags.push(name)-1};
const at=(x,y,z)=>x+X*(y+Y*z),inside=(x,y,z)=>x>=0&&y>=0&&z>=0&&x<X&&y<Y&&z<Z;
const set=(x,y,z,c)=>{if(!inside(x,y,z))return;const i=at(x,y,z);V[i]=c;T[i]=tag};
const box=(x0,y0,z0,x1,y1,z1,c)=>{for(let z=z0;z<=z1;z++)for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++)set(x,y,z,typeof c==='function'?c(x,y,z):c)};
const extras=[]; // special bricks: {part, brick, pos, ...look}
const H=.4; // a layer is 0.4 of a cell high

// ---- the ground: a square of snow with rings around the digits, and confetti
part('ground');
{const snow=look(15,0,undefined,4),ice=look(323,0,undefined,4),grey=look(151,0,undefined,4),conf=[4,25,14,27,322,26,5].map(c=>look(c,.5,undefined,1));
 box(0,0,0,X-1,Y-1,0,(x,y)=>{const r=Math.hypot(x-63.5,(y-40)*1.4);if(y<100&&rnd()<.03)return pick(conf);return r%14<2?ice:(x>>2)+(y>>2)&1?snow:grey})}

// ---- the sky: a wall at the back with stars, a moon, fireworks and the words
part('sky');
const WY=Y-1;
{const night=[look(85),look(272),look(0)],mix=z=>{const t=z/Z+(rnd()-.5)*.16;return night[t<.3?0:t<.62?1:2]};
 box(0,WY,1,X-1,WY,Z-1,(x,y,z)=>mix(z));
 const star=[look(15,.9,'pulse',1),look(226,.8,undefined,1),look(212,.8,'flicker',1)];
 for(let i=0;i<420;i++)set(rnd()*X|0,WY,100+rnd()*155|0,pick(star));
 // the moon, a sickle
 const moon=look(226,.9,undefined,3);for(let z=1;z<Z;z++)for(let x=0;x<X;x++){const dx=x-112,dz=z*H-94;if(Math.hypot(dx,dz)<6&&Math.hypot(dx+3,dz-1.5)>5.4)set(x,WY,z,moon)}
 // fireworks in the sky: rays that sink a little, white in the middle
 const burst=(cx,cz,R,color,effect,n=22)=>{const c=look(color,1,effect,1),w=look(15,1,'flicker',1),tip=look(14,1,'blink',1);
  for(let k=0;k<n;k++){const a=k/n*2*Math.PI+rnd()*.15,len=R*(.75+rnd()*.25);for(let r=R*.12;r<=len;r+=.3){const x=Math.round(cx+Math.cos(a)*r),z=Math.round((cz+Math.sin(a)*r-r*r/R*.18)/H);
    if(r>R*.45&&(r*2|0)%3===0)continue;if(z>0)set(x,WY,z,r<R*.3?w:r>len-.7?tip:c)}}
  for(let z=Math.round(cz/H)-2;z>140;z-=4)set(Math.round(cx+Math.sin(z/9)*.7),WY,z,look(25,.6,'flicker',1))}; // the trail of the rocket
 burst(14,70,11,4,'pulse');burst(40,86,9,322,'flicker');burst(64,62,8,26,'pulse',18);burst(90,88,9,27,'flicker');burst(116,66,10,25,'pulse');
 burst(27,52,7,30,'rainbow',16);burst(101,54,7,5,'rainbow',16);burst(6,92,6,14,'flicker',14);burst(122,84,5,10,'flicker',12);burst(64,96,5,14,'rainbow',12);
 // the words stand out of the wall by two cells, with a dark rim behind them
 const F={H:'#...#,#...#,#...#,#####,#...#,#...#,#...#',A:'.###.,#...#,#...#,#####,#...#,#...#,#...#',P:'####.,#...#,#...#,####.,#....,#....,#....',Y:'#...#,#...#,.#.#.,..#..,..#..,..#..,..#..',
  N:'#...#,##..#,#.#.#,#..##,#...#,#...#,#...#',E:'#####,#....,#....,####.,#....,#....,#####',W:'#...#,#...#,#...#,#.#.#,#.#.#,##.##,#...#',R:'####.,#...#,#...#,####.,#.#..,#..#.,#...#',' ':',,,,,,'};
 const word=(text,z0,c,rim)=>{const w=text.length*12-2,x0=(X-w)>>1,on=[];[...text].forEach((ch,i)=>F[ch].split(',').forEach((row,r)=>[...row].forEach((q,j)=>{if(q==='#')on.push([x0+i*12+j*2,z0+(6-r)*5])})));
  for(const[x,z]of on)box(x-1,WY,z-2,x+2,WY,z+6,rim);for(const[x,z]of on)box(x,WY-2,z,x+1,WY,z+4,c)};
 const dark=look(0,0,undefined,4);word('HAPPY',214,look(14,1,'pulse',3),dark);word('NEW YEAR',170,look(15,1,undefined,3),dark)}

// ---- the town: houses with lit windows, hollow, each with a roof of two crossed layers
const houses=[[2,12,14,70,72],[15,10,12,104,0],[26,14,16,84,272],[41,14,12,122,85],[73,12,14,112,72],[86,12,16,76,0],[99,12,12,128,272],[112,14,14,92,85]];
const shell=(x0,y0,w,d,z0,z1,c)=>box(x0,y0,z0,x0+w-1,y0+d-1,z1,(x,y,z)=>x===x0||y===y0||x===x0+w-1||y===y0+d-1?typeof c==='function'?c(x,y,z):c:0);
houses.forEach(([x0,w,d,h,color],n)=>{part('house '+(n+1));const y0=124-d,wall=look(color),lit=[look(14,.9),look(191,.9),look(226,.8,'flicker')],off=look(color===0?72:0),roof=look(color,0,undefined,8);
 const on=new Map(),win=(u,floor)=>{const k=u+','+floor;if(!on.has(k))on.set(k,rnd()<.58?pick(lit):off);return on.get(k)};
 shell(x0,y0,w,d,1,h,(x,y,z)=>{const front=y===y0||y===y0+d-1,u=front?x-x0:y-y0+100,f=(z-1)/8|0,m=(z-1)%8;return(front?x>x0&&x<x0+w-1:y>y0&&y<y0+d-1)&&(u%3===1)&&m>=3&&m<=6&&z<h-3?win(u+(y===y0||x===x0?0:500),f):wall});
 box(x0,y0,h+1,x0+w-1,y0+d-1,h+2,roof);
 if(n%2)extras.push({part:'lights',brick:'beacon',pos:[x0+(w>>1)-1,y0+(d>>1)-1,h+3],color:4,glow:1,effect:'blink'});
 else extras.push({part:'lights',brick:'antenna',pos:[x0+(w>>1)-1,y0+(d>>1),h+3],color:71,glow:.6})});
// the clock tower: it is midnight
part('tower');
{const x0=56,y0=106,w=16,h=150,stone=look(19),dark=look(28),face=look(15,.8,undefined,1),hand=look(0,0,undefined,1),rim=look(320,0,undefined,1),gold=look(14,1,'pulse',1);
 shell(x0,y0,w,w,1,h,(x,y,z)=>(z/10|0)%2?stone:dark);
 for(const y of[y0,y0+w-1])for(let z=80;z<h;z++)for(let x=x0;x<x0+w;x++){const dx=x-x0-7.5,dz=(z-120)*H,r=Math.hypot(dx,dz);if(r>7.4)continue;
  const a=Math.atan2(dx,dz),tick=r>5.2&&r<6.4&&Math.abs(((a/(Math.PI/6)%1)+1.5)%1-.5)<.12;set(x,y,z,r>6.5?rim:Math.abs(dx)<1&&dz>-.6&&dz<5?hand:tick?hand:face)}
 box(x0,y0,h+1,x0+w-1,y0+w-1,h+2,look(28,0,undefined,8));
 for(let k=0;k<7;k++)box(x0+k+1,y0+k+1,h+3+k*4,x0+w-2-k,y0+w-2-k,h+6+k*4,look(k%2?320:4,0,undefined,4)); // the roof, a pyramid of steps
 box(x0+7,y0+7,h+31,x0+8,y0+8,h+40,gold);extras.push({part:'lights',brick:'beacon',pos:[x0+7,y0+7,h+41],color:14,glow:1,effect:'pulse'})}

// ---- 2027, each digit five cells to a dot and eight cells deep, with white rims above and below and lamps on the faces
{const D={2:'#####,....#,....#,#####,#....,#....,#####',0:'#####,#...#,#...#,#...#,#...#,#...#,#####',7:'#####,....#,....#,....#,....#,....#,....#'};
 const gold=look(14,.85,'pulse'),rim=look(15,1),lamp=look(25,1,'blink',1),core=look(191,.5,undefined,4),y0=36,y1=43;
 [...'2027'].forEach((ch,n)=>{part('digit '+(n+1));const x0=5+n*31,rows=D[ch].split(','),has=(x,z)=>{const i=Math.floor((x-x0)/5),r=6-Math.floor((z-1)/12);return x>=x0&&z>=1&&i<5&&r>=0&&r<7&&rows[r][i]==='#'};
  for(let z=1;z<=84;z++)for(let x=x0;x<x0+25;x++){if(!has(x,z))continue;const edge=!has(x,z-1)||!has(x,z+1); // a rim at the sides would be a sheet that nothing crosses
   for(let y=y0;y<=y1;y++){const f=y===y0||y===y1;set(x,y,z,edge?rim:f?((x-x0)%5===2&&(z-1)%12>=5&&(z-1)%12<=7?lamp:gold):y===y0+1||y===y1-1?gold:core)}}
  extras.push({part:'lights',brick:'star',pos:[x0+21,y0+4,85],color:14,glow:1,effect:'pulse'})})}

// ---- rockets that have burst: a trail of sparks from the ground and rays to all sides
[[20,72,156,10,4,'pulse'],[46,88,132,9,322,'flicker'],[82,64,160,11,26,'rainbow'],[108,82,144,10,27,'pulse'],[64,60,118,8,25,'flicker']].forEach(([cx,cy,cz,R,color,effect],n)=>{part('rocket '+(n+1));
 const c=look(color,1,effect,4),w=look(15,1,'flicker',4),tip=look(14,1,'blink',4),trail=[look(484,.5,'flicker'),look(25,.7,'flicker'),look(14,.8,'flicker')];
 box(cx,cy,1,cx+1,cy+1,cz,(x,y,z)=>trail[Math.min(2,z*3/cz|0)]);
 const blob=(x,y,z,c)=>box(Math.round(x),Math.round(y),Math.round(z),Math.round(x)+1,Math.round(y)+1,Math.round(z)+2,c);
 const N=30;for(let k=0;k<N;k++){const u=1-2*(k+.5)/N,s=Math.sqrt(1-u*u),a=k*2.39996,d=[Math.cos(a)*s,Math.sin(a)*s,u];
  for(let r=0,j=0;r<=R;r+=.4,j++)blob(cx+d[0]*r,cy+d[1]*r,cz+(d[2]*r-r*r/R*.15)/H+(j&1),r<R*.3?w:r>R-1.2?tip:c)}});

// ---- lay the plates: along x on even layers, along y on odd ones, so that they cross and hold each other
const SIZES=[8,6,4,3,2,1],P=[],own=new Int32Array(A*Z).fill(-1);
for(let z=0;z<Z;z++){const pref=z&1,step=[1,X],B=z*A;
 for(let y=0;y<Y;y++)for(let x=0;x<X;x++){const i=B+x+X*y,c=V[i];if(!c||own[i]>=0)continue;
  const run=d=>{let n=1;const lim=d?Y-y:X-x;while(n<lim&&n<8&&V[i+n*step[d]]===c&&own[i+n*step[d]]<0)n++;return n},r=[run(0),run(1)],d=r[pref]>=2||r[1-pref]<2?pref:1-pref;
  const first=(d?y===0:x===0)||V[i-step[d]]!==c,cap=first&&(z>>1)&1?Math.ceil(pal[c].max/2):pal[c].max,len=SIZES.find(l=>l<=r[d]&&l<=cap);
  for(let k=0;k<len;k++)own[i+k*step[d]]=P.length;P.push({x,y,z,len,d,c,t:T[i]})}}
// what holds: everything that reaches the ground over studs, up or down
{const up=Int32Array.from(P,(_,i)=>i),G=P.length,U=[...up,G],F=i=>{while(U[i]!==i)i=U[i]=U[U[i]];return i};
 for(let i=A;i<A*Z;i++)if(own[i]>=0&&own[i-A]>=0)U[F(own[i])]=F(own[i-A]);P.forEach((p,i)=>{if(!p.z)U[F(i)]=F(G)});
 const loose=P.filter((p,i)=>F(i)!==F(G));console.log('plates',P.length,'loose, left out',loose.length,loose.slice(0,5).map(p=>tags[p.t]+' '+[p.x,p.y,p.z]).join(' | '));
 for(let i=P.length-1;i>=0;i--)if(F(i)!==F(G))P.splice(i,1)}

// ---- cut into builds: each part in slabs of whole layers, at most 2000 pieces
const NAME='Happy New Year 2027',all=[],add=(name,pieces)=>{const n=name?NAME+': '+name:NAME,b={id:toId('build',n),name:n,pieces};if(!pieces.length||pieces.length>2000)throw Error(name+' '+pieces.length);all.push(b);return b.id};
const corner=l=>[0,1,2].map(a=>Math.min(...l.map(p=>p.pos[a])));
const put=(name,l)=>{const o=corner(l);return{build:add(name,l.map((p,j)=>({...p,id:'p'+(j+1),pos:p.pos.map((q,a)=>q-o[a])}))),pos:o}};
const group=(name,l)=>{const o=corner(l);return{build:add(name,l.map((p,j)=>({id:'t'+(j+1),build:p.build,pos:p.pos.map((q,a)=>q-o[a])}))),pos:o}};
const piece=p=>{const q=pal[p.c];return{brick:'plate-1x'+p.len,pos:[p.x,p.y,p.z],...(p.d===0&&p.len>1?{rot:1}:{}),color:q.color,...(q.glow?{glow:q.glow}:{}),...(q.effect?{effect:q.effect}:{})}};
const slabs=(name,l)=>{l.sort((a,b)=>a.z-b.z||a.y-b.y||a.x-b.x);const out=[];let cur=[];for(let i=0;i<l.length;){let j=i;while(j<l.length&&l[j].z===l[i].z)j++;if(cur.length&&cur.length+j-i>2000){out.push(cur);cur=[]}
  for(let k=i;k<j;k+=2000){if(cur.length+Math.min(j,k+2000)-k>2000){out.push(cur);cur=[]}cur.push(...l.slice(k,Math.min(j,k+2000)))}i=j}if(cur.length)out.push(cur);
 return out.length===1?put(name,out[0].map(piece)):group(name,out.map((s,i)=>put(name+' '+(i+1),s.map(piece))))};
const of=n=>P.filter(p=>tags[p.t].startsWith(n)),many=(name,prefix)=>group(name,tags.filter(t=>t?.startsWith(prefix)).map(t=>slabs(t,of(t))));
const root=[slabs('ground',of('ground')),slabs('sky',of('sky')),group('town',[...tags.filter(t=>t?.startsWith('house')).map(t=>slabs(t,of(t))),slabs('tower',of('tower'))]),many('2027','digit'),many('rockets','rocket')];
// lanterns along the front and fir trees in the snow
for(let x=4;x<X;x+=8)extras.push({part:'lights',brick:'lantern',pos:[x,2,1],color:0,accent:14,glow:1,effect:x%16>8?'flicker':'steady'});
for(const[x,y]of[[8,14],[20,24],[10,58],[30,12],[96,12],[118,16],[108,26],[120,56],[4,90],[124,94],[36,98],[92,100]]){extras.push({part:'trees',brick:'round-brick-1x1',pos:[x,y,1],color:70},{part:'trees',brick:'tree-top',pos:[x-1,y-1,4],color:288,accent:15})}
for(const n of['lights','trees'])root.push(put(n,extras.filter(e=>e.part===n).map(({part,...e})=>e)));
all.push({id:toId('build',NAME),name:NAME,description:'Fireworks over the town at midnight, HAPPY NEW YEAR in the sky and 2027 in glowing digits.',pieces:root.map((p,j)=>({id:'g'+(j+1),...p}))});
const bricks=P.length+extras.length;console.log('bricks',bricks,'builds',all.length,Object.entries(Object.groupBy(P,p=>tags[p.t].split(' ')[0])).map(([k,l])=>k+' '+l.length).join(', '));
rmSync(OUT+'/final',{recursive:true,force:true});mkdirSync(OUT+'/final',{recursive:true});all.forEach((b,i)=>writeFileSync(`${OUT}/final/${String(i).padStart(3,'0')}-${b.id}.json`,JSON.stringify(b)));
const actor={id:'year',build:toId('build',NAME),at:[0,0,0]},cam=(yaw,pitch,distance,target=[0,10,105])=>({target,yaw,pitch,distance});
writeFileSync(OUT+'/story.json',JSON.stringify({name:NAME,description:'The last seconds of the old year, and the first of the new one.',scenes:[
 {title:'Midnight',backdrop:'night',lights:.1,caption:'The clock strikes twelve. Look at the sky!',duration:10,camera:{...cam(-25,12,400),to:cam(0,8,330)},actors:[actor],actions:[]},
 {title:'Happy New Year',backdrop:'night',lights:.08,caption:'Happy New Year 2027!',duration:12,camera:{...cam(0,8,330),to:cam(26,16,350)},actors:[actor],actions:[{do:'say',actor:'year',at:1,dur:5,text:'Happy New Year!'}]}]}));
