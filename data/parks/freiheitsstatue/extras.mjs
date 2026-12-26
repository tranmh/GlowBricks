// the harbour, the island and its trees
const h=(a,b,c=0)=>{let v=(Math.imul(a+500,73856093)^Math.imul(b+500,19349663)^Math.imul(c+7,83492791))>>>0;v=Math.imul(v^(v>>>15),0x5bd1e995)>>>0;v=Math.imul(v^(v>>>13),0x27d4eb2d)>>>0;return((v^(v>>>15))&0xffff)/65536};
const id=l=>l.map((p,i)=>({id:'p'+(i+1),...p}));
// The harbour: four quarters of SEA.n cells, drawn SEA.scale times as large, that meet in SEA.mid. LAND: the island in story.mjs, half width and half depth.
// Manhattan does not count as land: the scenes of the statue cut open leave it out, and there a gap in the water or a pale rim around nothing would show.
export const SEA={n:[112,101],scale:11,mid:[0,245]};const LAND=[350,280];
// STOPS: at that distance from land the shares of the codes; between two stops they pass into each other, and every stroke draws its own code, so there is no edge anywhere.
// 321 at the shore, 1 as the water, and further out 272 and 23 in equal parts: 272 alone turns slate grey in daylight and at sunset, 23 alone violet; long strokes of 321 look like sticks.
const STOPS=[[0,{321:.7,1:.3}],[25,{321:.35,1:.65}],[75,{321:.03,1:.92,272:.05}],[180,{1:.66,272:.17,23:.17}],[400,{1:.45,272:.28,23:.27}],[800,{1:.32,272:.34,23:.34}]];
export function harbour(stops=STOPS,{long=[5,16],shore=[3,7],swell=.5}={}){const {n:[n,m],scale:S,mid}=SEA,N=2*n,M=2*m,g=new Int16Array(N*M),codes=[...new Set(stops.flatMap(s=>Object.keys(s[1])))].map(Number);
 const far=(x,y)=>{const q=(Math.abs(x/LAND[0])**2.6+Math.abs(y/LAND[1])**2.6)**(1/2.6);return Math.hypot(x,y)*(1-1/Math.max(q,1e-6))}; // below 0 under the island
 for(let j=0;j<M;j++)for(let i=-((h(j,1)*long[1])|0),k=0;i<N;k++){const y=(j+.5-m)*S+mid[1],[lo,hi]=far((i+3-n)*S+mid[0],y)<70?shore:long,l=lo+((h(k,j,2)*(hi-lo+1))|0),x=(i+l/2-n)*S+mid[0]; // strokes are shorter at the shore
   const w=.5+.25*Math.sin(x/90+y/47+1.3*Math.sin(y/61))+.25*Math.sin(y/29-x/130+1.7*Math.sin(x/150)),d=Math.max(0,far(x,y)); // w: the swell, long flat tongues of more and of less 272
   let q=stops.findIndex(s=>s[0]>d);if(q<0)q=stops.length;const a=stops[q-1],b=stops[Math.min(q,stops.length-1)],t=a===b?0:(d-a[0])/(b[0]-a[0]),C=codes.map(c=>((a[1][c]??0)*(1-t)+(b[1][c]??0)*t)*(c===272?1+swell*(1-2*w):c===1?1-swell*(1-2*w):1));
   let r=h(k,j,5)*C.reduce((s,v)=>s+v,0),c=0;while(c<C.length-1&&r>=C[c])r-=C[c++];for(let u=Math.max(0,i);u<Math.min(N,i+l);u++)g[u+N*j]=codes[c];i+=l}
 for(let j=0;j<M;j++)for(let i=0;i<N;i++)if(far((i+.5-n)*S+mid[0],(j+.5-m)*S+mid[1])<-45)g[i+N*j]=-1; // none under the middle of the island, where nobody sees it
 return[[0,0],[0,1],[1,0],[1,1]].map(([a,b])=>{const p=[],at=(x,y)=>x<n&&y<m?g[a*n+x+N*(b*m+y)]:-2;for(let y=0;y<m;y++)for(let x=0;x<n;x++){const c=at(x,y);if(c<0)continue;s:for(const[s,l]of[[2,4],[2,2],[1,4],[1,3],[1,2],[1,1]]){for(let v=0;v<s;v++)for(let u=0;u<l;u++)if(at(x+u,y+v)!==c)continue s;for(let v=0;v<s;v++)for(let u=0;u<l;u++)g[a*n+x+u+N*(b*m+y+v)]=-1;p.push({brick:`tile-${s}x${l}`,...(l>s?{rot:1}:{}),pos:[x,y,0],color:c});break}}return p})}
export default async function({add,out}){
 for(const[i,l]of harbour().entries()){const root=[];for(let k=0;k*2000<l.length;k++){const q=l.slice(k*2000,k*2000+2000),o=[0,1].map(a=>Math.min(...q.map(p=>p.pos[a])));root.push({id:'t'+(k+1),build:add(`Hafen ${i+1} ${k+1}`,id(q.map(p=>({...p,pos:[p.pos[0]-o[0],p.pos[1]-o[1],0]})))),pos:[...o,0]})}
  out['sea'+(i+1)]={id:add(i?'Hafen '+(i+1):'Hafen',root)}} // the first quarter keeps the id of the one build that the harbour used to be: nothing is left over on a server
 {const l=[],W=50,H=40;for(let i=0;i<W;i++)for(let j=0;j<H;j++){const x=(i+.5-W/2)/(W/2),y=(j+.5-H/2)/(H/2),q=Math.abs(x)**2.6+Math.abs(y)**2.6;if(q>1)continue;const X=(i+.5-W/2)*14,Y=(j+.5-H/2)*14,r=Math.hypot(X,Y);
   let c=h(i,j)<.12?2:10;if(q>.86)c=503;else if(q>.76||r<262||Math.abs(X)<16||(Math.abs(Y)<12&&X>0))c=(i+j)%2?151:503;l.push({brick:'tile-2x2',pos:[i*2,j*2,0],color:c})}
  const mx=Math.min(...l.map(p=>p.pos[0])),my=Math.min(...l.map(p=>p.pos[1]));l.forEach(p=>{p.pos[0]-=mx;p.pos[1]-=my});out.island={id:add('Insel',id(l))}}
 {const cs=[2,10,2],l=[];for(let z=0;z<15;z+=3)l.push({brick:'round-brick-1x1',pos:[5,5,z],color:70});for(let z=0;z<20;z++){const r=5*Math.sqrt(1-((z-9.5)/11.25)**2),o=z&1;for(let y=o;y<11;y+=2)for(let x=o;x<11;x+=2)if(Math.hypot(x+1-5.5,y+1-5.5)<Math.max(r,1.5))l.push({brick:'plate-2x2',pos:[x,y,15+z],color:cs[(h(x,y,z)*3)|0]})}const mx=Math.min(...l.map(p=>p.pos[0])),my=Math.min(...l.map(p=>p.pos[1]));l.forEach(p=>{p.pos=[p.pos[0]-mx,p.pos[1]-my,p.pos[2]]});out.tree={id:add('Baum',id(l))}}
}
