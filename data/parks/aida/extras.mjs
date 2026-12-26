// A colour is an LDraw code. z=56 is the first layer above the water.
// The sea is 1 with long blades of 272, dense in the troughs of the swell and thin on its crests, and some of 23. 272 as the base (the Titanic's Atlantic) turns slate
// grey in this sunshine, single blades of 321 look like floating wood, blades of 3 to 8 cells are restless.
// the sea and the foam around the hull; both only stand next to the ship in the scenes and do not count as its bricks
import {readFileSync} from 'fs';
const h=(a,b,c=0)=>{let v=(Math.imul(a+500,73856093)^Math.imul(b+500,19349663)^Math.imul(c+7,83492791))>>>0;v=Math.imul(v^(v>>>15),0x5bd1e995)>>>0;v=Math.imul(v^(v>>>13),0x27d4eb2d)>>>0;return((v^(v>>>15))&0xffff)/65536};
const id=l=>l.map((p,i)=>({id:'p'+(i+1),...p}));
// One layer of n x n cells of [base] with blades one cell wide and 5 to 14 long: [code, share in the troughs, share on the crests]
export function sea(base,blades,n=128){const T=2*Math.PI/n,grid=new Int16Array(n*n).fill(base);
 for(let y=0;y<n;y++)for(let x=-((h(y,1)*14)|0);x<n;x+=14){const l=5+(h(x,y,2)*10|0),w=.5+.25*Math.sin(3*T*x+2*T*y+1.3*Math.sin(2*T*y))+.25*Math.sin(5*T*y-2*T*x+1.7*Math.sin(T*x)); // swell that fits on to itself at the edges
  let r=h(x,y,5);for(const[c,a,b]of blades){const s=a+(b-a)*w*w;if(r<s){for(let k=0;k<l;k++)if(x+k>=0&&x+k<n)grid[x+k+n*y]=c;break}r-=s}}
 const p=[],F=[[2,4],[2,2],[1,4],[1,3],[1,2],[1,1]],B=64;
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){const c=grid[x+n*y];if(c<0)continue;for(const[s,l]of F){if(x%B+l>B||y%B+s>B)continue;let ok=true;for(let j=0;j<s&&ok;j++)for(let i=0;i<l;i++)if(grid[x+i+n*(y+j)]!==c){ok=false;break}if(!ok)continue;for(let j=0;j<s;j++)for(let i=0;i<l;i++)grid[x+i+n*(y+j)]=-1;p.push({x,y,l,s,c});break}}
 return p.map(({x,y,l,s,c})=>({brick:`tile-${s}x${l}`,...(l>s?{rot:1}:{}),pos:[x,y,0],color:c}))}
export const SEA=[1,[[272,.8,.35],[23,.15,.15]]];
export default async function({add,out}){
 const l=sea(...SEA),root=[];for(let i=0;i*2000<l.length;i++){const q=l.slice(i*2000,i*2000+2000),o=[0,1].map(a=>Math.min(...q.map(p=>p.pos[a])));root.push({id:'t'+(i+1),build:add('Sea '+(i+1),id(q.map(p=>({...p,pos:[p.pos[0]-o[0],p.pos[1]-o[1],0]})))),pos:[...o,0]})}out.sea={id:add('Sea',root)};
 const {dim:[NX,NY]}=JSON.parse(readFileSync('meta.json')),V=readFileSync('v.raw'),z=56,hi=[];for(let x=0;x<NX;x++){hi[x]=-1;for(let y=NY/2;y<NY;y++)if(V[x+NX*(y+NY*z)])hi[x]=y}
 const bow=hi.findLastIndex(v=>v>=0),ax=hi.findIndex(v=>v>=0);
 for(const[k,x0]of[['bow foam',bow-110],['stern foam',ax-100]]){const p=[];for(let x=0;x<126;x+=2)for(let y=-7;y<NY+7;y+=2){const X=x0+x,c=Math.abs(y+1-NY/2);let m=0;
   if(k==='bow foam'){if(X>bow+4)continue;const e=X<=bow?hi[X]-NY/2+1:0,d=c-e,s=bow-X;if(X<=bow&&c<e-1)continue;m=d<3?1:(d<3+s*.16&&d>s*.16-5?.75:0);m*=1-Math.max(0,s-60)/60}
   else if(X>=ax){const e=hi[X]-NY/2;if(c<e-1||c>e+3)continue;m=.6*(1-(X-ax)/26)}else m=.85*(1-(ax-X)/110)*(c<46-(ax-X)*.2?1:0);
   if(h(x,y,3)<m)p.push({brick:'tile-2x2',pos:[x,y+7,0],color:h(x,y,4)<.6?15:9})}
  const a=Math.min(...p.map(q=>q.pos[0])),b=Math.min(...p.map(q=>q.pos[1])),A=Math.max(...p.map(q=>q.pos[0]))+2,B=Math.max(...p.map(q=>q.pos[1]))+2;p.forEach(q=>{q.pos[0]-=a;q.pos[1]-=b});out[k]={id:add(k[0].toUpperCase()+k.slice(1),id(p)),mid:[x0+(a+A)/2-NX/2,(b+B)/2-7-NY/2]}}
}
