// A colour is an LDraw code. z=56 is the first layer above the water.
// The sea is one blue with a few dark waves: the palette has no two blues close enough for more.
// the sea and the foam around the hull; both only stand next to the ship in the scenes and do not count as its bricks
import {readFileSync} from 'fs';
const h=(a,b,c=0)=>{let v=(Math.imul(a+500,73856093)^Math.imul(b+500,19349663)^Math.imul(c+7,83492791))>>>0;v=Math.imul(v^(v>>>15),0x5bd1e995)>>>0;v=Math.imul(v^(v>>>13),0x27d4eb2d)>>>0;return((v^(v>>>15))&0xffff)/65536};
const id=l=>l.map((p,i)=>({id:'p'+(i+1),...p}));
export default async function({add,out}){
 const l=[];for(let i=0;i<44;i++)for(let j=0;j<44;j++){const w=.5+.5*Math.sin(i*.55+j*.23+2*h(i>>1,j>>1));l.push({brick:'tile-2x2',pos:[i*2,j*2,0],color:((w*3.2+h(i,j)*1.9)|0)===3&&h(i,j,9)<.4?1:321})}out.sea={id:add('Sea',id(l))};
 const {dim:[NX,NY]}=JSON.parse(readFileSync('meta.json')),V=readFileSync('v.raw'),z=56,hi=[];for(let x=0;x<NX;x++){hi[x]=-1;for(let y=NY/2;y<NY;y++)if(V[x+NX*(y+NY*z)])hi[x]=y}
 const bow=hi.findLastIndex(v=>v>=0),ax=hi.findIndex(v=>v>=0);
 for(const[k,x0]of[['bow foam',bow-110],['stern foam',ax-100]]){const p=[];for(let x=0;x<126;x+=2)for(let y=-7;y<NY+7;y+=2){const X=x0+x,c=Math.abs(y+1-NY/2);let m=0;
   if(k==='bow foam'){if(X>bow+4)continue;const e=X<=bow?hi[X]-NY/2+1:0,d=c-e,s=bow-X;if(X<=bow&&c<e-1)continue;m=d<3?1:(d<3+s*.16&&d>s*.16-5?.75:0);m*=1-Math.max(0,s-60)/60}
   else if(X>=ax){const e=hi[X]-NY/2;if(c<e-1||c>e+3)continue;m=.6*(1-(X-ax)/26)}else m=.85*(1-(ax-X)/110)*(c<46-(ax-X)*.2?1:0);
   if(h(x,y,3)<m)p.push({brick:'tile-2x2',pos:[x,y+7,0],color:h(x,y,4)<.6?15:9})}
  const a=Math.min(...p.map(q=>q.pos[0])),b=Math.min(...p.map(q=>q.pos[1])),A=Math.max(...p.map(q=>q.pos[0]))+2,B=Math.max(...p.map(q=>q.pos[1]))+2;p.forEach(q=>{q.pos[0]-=a;q.pos[1]-=b});out[k]={id:add(k[0].toUpperCase()+k.slice(1),id(p)),mid:[x0+(a+A)/2-NX/2,(b+B)/2-7-NY/2]}}
}
