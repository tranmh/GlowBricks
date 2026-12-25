// the sea, the iceberg, smoke, foam and the aerial between the masts
import {readFileSync,writeFileSync} from 'fs';
const h=(a,b,c=0)=>{let v=(Math.imul(a+500,73856093)^Math.imul(b+500,19349663)^Math.imul(c+7,83492791))>>>0;v=Math.imul(v^(v>>>15),0x5bd1e995)>>>0;v=Math.imul(v^(v>>>13),0x27d4eb2d)>>>0;return((v^(v>>>15))&0xffff)/65536};
const id=l=>l.map((p,i)=>({id:'p'+(i+1),...p}));
export default async function({add,out}){
 {const c=['#1d5f8f','#1a5785','#216a9b','#184f7a','#2674a6'],l=[];for(let i=0;i<44;i++)for(let j=0;j<44;j++){const w=.5+.5*Math.sin(i*.55+j*.23+2*h(i>>1,j>>1));l.push({brick:'tile-2x2',pos:[i*2,j*2,0],color:c[Math.min(4,(w*3.2+h(i,j)*1.9)|0)]})}out.sea={id:add('Sea',id(l))}}
 // 2 x 2 plates and slopes: a berg with a tall and a low peak
 {const top=(x,y)=>{const a=30*Math.max(0,1-Math.hypot((x-15)/15,(y-15)/13)**1.3),b=17*Math.max(0,1-Math.hypot((x-31)/12,(y-17)/11)**1.4);const t=Math.max(a,b);return t<=0?0:Math.max(1,Math.round(t+3*(h(x>>1,y>>1,1)-.4)))},l=[];
  const c=['#eaf6fb','#d6ecf6','#f7fcff','#c2e2f0'];for(let z=0;z<34;z++){const o=z&1;for(let x=o;x<44;x+=2)for(let y=o;y<32;y+=2){const t=top(x,y);if(z<t&&(z>=t-6||x<2||z<3||[[2,0],[-2,0],[0,2],[0,-2]].some(([a,b])=>top(x+a,y+b)<=z+2)))l.push({brick:'plate-2x2',pos:[x,y,z],color:z<2?'#8fd0e4':c[(h(x,y,z)*4)|0]})}}
  // only what is held
  const at=new Map(),ok=new Set();const cells=p=>[0,1].flatMap(a=>[0,1].map(b=>[p.pos[0]+a,p.pos[1]+b,p.pos[2]]));l.forEach((p,i)=>cells(p).forEach(q=>at.set(q.join(),i)));const st=l.flatMap((p,i)=>p.pos[2]===0?[i]:[]);st.forEach(i=>ok.add(i));while(st.length){const i=st.pop();for(const[x,y,z]of cells(l[i]))for(const d of[1,-1]){const n=at.get([x,y,z+d].join());if(n!==undefined&&!ok.has(n)){ok.add(n);st.push(n)}}}
  out.iceberg={id:add('Iceberg',id(l.filter((_,i)=>ok.has(i))))}}
 // smoke: a plume that leans back, drawn large
 {const l=[],seen=new Set();for(let z=0;z<26;z++){const cx=26-z*.75,cy=8,r=2.2+z*.17+.8*Math.sin(z*.9);const o=z&1;for(let x=o;x<34;x+=2)for(let y=o;y<16;y+=2)if(Math.hypot(x+1-cx,y+1-cy)<r)l.push({brick:'plate-2x2',pos:[x,y,z],color:['#5c5a5c','#6b696b','#7b797b','#8d8b8d'][Math.min(3,(z/9+h(x,y,z)*1.4)|0)]})}out.smoke={id:add('Smoke',id(l))}}
 {const l=[];for(let i=0;i<14;i++)l.push({brick:'plate-1x8',rot:1,pos:[i*8,0,0],color:'#5d5a54'});out.aerial={id:add('Aerial',id(l))}}
 // foam where the hull cuts the water, from the plan at the waterline
 {const {dim:[NX,NY]}=JSON.parse(readFileSync('meta.json')),V=readFileSync('v.raw'),z=64,W=(x,y)=>x>=0&&y>=0&&x<NX&&y<NY&&V[x+NX*(y+NY*z)]>0;const l=[];
  const lo=[],hi=[];for(let x=0;x<NX;x++){let a=1e9,b=-1;for(let y=0;y<NY;y++)if(W(x,y)){a=Math.min(a,y);b=y}lo[x]=a;hi[x]=b}
  const bow=lo.findLastIndex(v=>v<1e9),ax=lo.findIndex(v=>v<1e9);writeFileSync('wl.json',JSON.stringify({bow,stern:ax}));
  for(const[k,x0]of[['bow foam',bow-110],['stern foam',ax-100]]){const p=[];for(let x=0;x<126;x+=2)for(let y=-14;y<NY+14;y+=2){const X=x0+x;let m=0;const c=Math.abs(y+1-NY/2);
    if(k==='bow foam'){const e=X<=bow?hi[X]-NY/2+1:0,d=c-e,s=bow-X;if(X>bow+4)continue;if(X<=bow&&c<e-1)continue;m=d<3?1:(d<3+s*.16&&d>s*.16-5?.75:0);m*=1-Math.max(0,s-60)/60}
    else{const s=X-ax;if(X>=ax){const e=hi[X]-NY/2;if(c<e-1||c>e+3)continue;m=.6*(1-s/26)}else m=.85*(1-(-s)/110)*(c<9-s*.12?1:0)}
    if(h(x,y,3)<m)p.push({brick:'tile-2x2',pos:[x,y+14,0],color:h(x,y,4)<.6?'#f2f9fc':'#bfe0ee'})}
   const minx=Math.min(...p.map(q=>q.pos[0])),miny=Math.min(...p.map(q=>q.pos[1])),mx=Math.max(...p.map(q=>q.pos[0]))+2,my=Math.max(...p.map(q=>q.pos[1]))+2;p.forEach(q=>{q.pos[0]-=minx;q.pos[1]-=miny});out[k]={id:add(k[0].toUpperCase()+k.slice(1),id(p)),mid:[x0+(minx+mx)/2-NX/2,(miny+my)/2-14-NY/2]}}}
}
