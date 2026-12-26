// The North Atlantic is 272 with blades of 23 and, on the crests of the swell, of 1; single blades of 321 looked like floating wood, 1 as the base like a lagoon.
// The sea, the iceberg, smoke, foam and the aerial between the masts: they stand beside the ship in the scenes and do not count as its bricks. Colours are LDraw codes.
import {readFileSync} from 'fs';
const h=(a,b,c=0)=>{let v=(Math.imul(a+500,73856093)^Math.imul(b+500,19349663)^Math.imul(c+7,83492791))>>>0;v=Math.imul(v^(v>>>15),0x5bd1e995)>>>0;v=Math.imul(v^(v>>>13),0x27d4eb2d)>>>0;return((v^(v>>>15))&0xffff)/65536};
const id=l=>{const o=[0,1,2].map(a=>Math.min(...l.map(p=>p.pos[a])));return l.map((p,i)=>({id:'p'+(i+1),...p,pos:p.pos.map((q,a)=>q-o[a])}))}; // from the corner on, as the server saves it
// One layer of n x n cells. Deep water is [base], and blades one cell wide, `long` cells long, get another code: [code, share where the water is dark, share on the crests]
export function sea(base,blades,n=128){const T=2*Math.PI/n,grid=new Int16Array(n*n).fill(base);
 for(let y=0;y<n;y++)for(let x=-((h(y,1)*8)|0);x<n;x+=8){const l=3+(h(x,y,2)*6|0),w=.5+.25*Math.sin(3*T*x+2*T*y+1.3*Math.sin(2*T*y))+.25*Math.sin(5*T*y-2*T*x+1.7*Math.sin(T*x)); // swell that fits on to itself at the edges
  let r=h(x,y,5);for(const[c,a,b]of blades){const s=a+(b-a)*w*w;if(r<s){for(let k=0;k<l;k++)if(x+k>=0&&x+k<n)grid[x+k+n*y]=c;break}r-=s}}
 const p=[],F=[[2,4],[2,2],[1,4],[1,3],[1,2],[1,1]],B=64;
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){const c=grid[x+n*y];if(c<0)continue;for(const[s,l]of F){if(x%B+l>B||y%B+s>B)continue;let ok=true;for(let j=0;j<s&&ok;j++)for(let i=0;i<l;i++)if(grid[x+i+n*(y+j)]!==c){ok=false;break}if(!ok)continue;for(let j=0;j<s;j++)for(let i=0;i<l;i++)grid[x+i+n*(y+j)]=-1;p.push({x,y,l,s,c});break}}
 return p.map(({x,y,l,s,c})=>({brick:`tile-${s}x${l}`,...(l>s?{rot:1}:{}),pos:[x,y,0],color:c}))}
export const SEA=[272,[[23,.35,.25],[1,.05,.45]]];
export default async function({add,out}){
 {const l=sea(...SEA),root=[];for(let i=0;i*2000<l.length;i++){const q=l.slice(i*2000,i*2000+2000),o=[0,1].map(a=>Math.min(...q.map(p=>p.pos[a])));root.push({id:'t'+(i+1),build:add('Sea '+(i+1),id(q.map(p=>({...p,pos:[p.pos[0]-o[0],p.pos[1]-o[1],0]})))),pos:[...o,0]})}out.sea={id:add('Sea',root)}}
 // 2 x 2 plates: a berg with a tall and a low peak, 43 layers high
 {const top=(x,y)=>{const a=30*Math.max(0,1-Math.hypot((x-15)/15,(y-15)/13)**1.3),b=17*Math.max(0,1-Math.hypot((x-31)/12,(y-17)/11)**1.4);const t=Math.max(a,b);return t<=0?0:Math.max(1,Math.round((t+3*(h(x>>1,y>>1,1)-.4))*1.25))},l=[];
  const c=[15,15,15,15,15,15,15,313];for(let z=0;z<43;z++){const o=z&1;for(let x=o;x<44;x+=2)for(let y=o;y<32;y+=2){const t=top(x,y);if(z<t&&(z>=t-6||x<2||z<3||[[2,0],[-2,0],[0,2],[0,-2]].some(([a,b])=>top(x+a,y+b)<=z+3)))l.push({brick:'plate-2x2',pos:[x,y,z],color:z<3?9:c[(h(x,y,z)*8)|0]})}}
  // only what is held
  const at=new Map(),ok=new Set();const cells=p=>[0,1].flatMap(a=>[0,1].map(b=>[p.pos[0]+a,p.pos[1]+b,p.pos[2]]));l.forEach((p,i)=>cells(p).forEach(q=>at.set(q.join(),i)));const st=l.flatMap((p,i)=>p.pos[2]===0?[i]:[]);st.forEach(i=>ok.add(i));while(st.length){const i=st.pop();for(const[x,y,z]of cells(l[i]))for(const d of[1,-1]){const n=at.get([x,y,z+d].join());if(n!==undefined&&!ok.has(n)){ok.add(n);st.push(n)}}}
  out.iceberg={id:add('Iceberg',id(l.filter((_,i)=>ok.has(i))))}}
 // smoke: a plume that leans back, drawn large; 33 layers high
 {const l=[];for(let z=0;z<33;z++){const u=z*.8,cx=26-u*.75,cy=8,r=2.2+u*.17+.8*Math.sin(u*.9);const o=z&1;for(let x=o;x<34;x+=2)for(let y=o;y<16;y+=2)if(Math.hypot(x+1-cx,y+1-cy)<r)l.push({brick:'plate-2x2',pos:[x,y,z],color:[8,72,72,71][Math.min(3,(u/9+h(x,y,z)*1.4)|0)]})}out.smoke={id:add('Smoke',id(l))}}
 {const l=[];for(let i=0;i<14;i++)l.push({brick:'plate-1x8',rot:1,pos:[i*8,0,0],color:8});out.aerial={id:add('Aerial',id(l))}}
 // foam where the hull cuts the water, from the plan at the waterline
 {const {dim:[NX,NY]}=JSON.parse(readFileSync('meta.json')),V=readFileSync('v.raw'),z=80,W=(x,y)=>x>=0&&y>=0&&x<NX&&y<NY&&V[x+NX*(y+NY*z)]>0;
  const lo=[],hi=[];for(let x=0;x<NX;x++){let a=1e9,b=-1;for(let y=0;y<NY;y++)if(W(x,y)){a=Math.min(a,y);b=y}lo[x]=a;hi[x]=b}
  const bow=lo.findLastIndex(v=>v<1e9),ax=lo.findIndex(v=>v<1e9);
  for(const[k,x0]of[['bow foam',bow-110],['stern foam',ax-100]]){const p=[];for(let x=0;x<126;x+=2)for(let y=-14;y<NY+14;y+=2){const X=x0+x;let m=0;const c=Math.abs(y+1-NY/2);
    if(k==='bow foam'){const e=X<=bow?hi[X]-NY/2+1:0,d=c-e,s=bow-X;if(X>bow+4)continue;if(X<=bow&&c<e-1)continue;m=d<3?1:(d<3+s*.16&&d>s*.16-5?.75:0);m*=1-Math.max(0,s-60)/60}
    else{const s=X-ax;if(X>=ax){const e=hi[X]-NY/2;if(c<e-1||c>e+3)continue;m=.6*(1-s/26)}else m=.85*(1-(-s)/110)*(c<9-s*.12?1:0)}
    if(h(x,y,3)<m)p.push({brick:'tile-2x2',pos:[x,y+14,0],color:h(x,y,4)<.6?15:9})}
   const minx=Math.min(...p.map(q=>q.pos[0])),miny=Math.min(...p.map(q=>q.pos[1])),mx=Math.max(...p.map(q=>q.pos[0]))+2,my=Math.max(...p.map(q=>q.pos[1]))+2;p.forEach(q=>{q.pos[0]-=minx;q.pos[1]-=miny});out[k]={id:add(k[0].toUpperCase()+k.slice(1),id(p)),mid:[x0+(minx+mx)/2-NX/2,(miny+my)/2-14-NY/2]}}}
}
