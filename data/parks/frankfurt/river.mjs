// The surface of the Main, laid after the town is finished. The bricks of the town are split by lot until there are exactly 10,000,000; one brick more or less in the river would change that lot and with it
// thousands of builds. So the tiler lays the river plain, and here its two upper layers are laid again with as many bricks as they had: strokes on top, and the hidden layer below makes up for their number.
const TILE=[[2,4],[2,2],[1,4],[1,3],[1,2],[1,1]],PLATE=[[4,8],[4,4],[2,8],[2,6],[2,4],[2,3],[2,2],[1,8],[1,6],[1,4],[1,3],[1,2],[1,1]];
// l: bricks of one field {x,y,z,w,d,t,c}. top: z of the surface. wet(p): is it river? code(x,y): LDraw code of the surface there
export function river(l,top,wet,code){
 const old=[top-1,top].map(z=>l.filter(p=>p.z===z&&wet(p))),n=old[0].length+old[1].length;if(!old[1].length)return l;const gone=new Set(old.flat());
 const lay=(from,sizes,col)=>{const cells=new Map(),out=[];for(const p of from)for(let j=0;j<p.d;j++)for(let i=0;i<p.w;i++)cells.set((p.y+j)*4096+p.x+i,col(p.x+i,p.y+j));
  for(const k of[...cells.keys()].sort((a,b)=>a-b)){const c=cells.get(k);if(c===undefined)continue;s:for(const[s,L]of sizes)for(const[w,d]of[[L,s],[s,L]]){let ok=true;for(let j=0;j<d&&ok;j++)for(let i=0;i<w;i++)if(cells.get(k+i+4096*j)!==c){ok=false;break}if(!ok)continue;
   for(let j=0;j<d;j++)for(let i=0;i<w;i++)cells.delete(k+i+4096*j);out.push({...from[0],x:k%4096,y:k>>12,w,d,c:from[0].c,...(sizes===TILE?{look:{color:c}}:{})});break s}}return out};
 const up=lay(old[1],TILE,code),low=lay(old[0],PLATE,()=>0);let seed=7;const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/2**32};if(up.length+low.length>n)throw Error(`river: ${up.length} + ${low.length} bricks, there is room for ${n}`);
 while(up.length+low.length<n){const i=(rnd()*low.length)|0,p=low[i],x=p.w>=p.d,h=(x?p.w:p.d)>>1;if(!h)continue;low[i]=x?{...p,w:h}:{...p,d:h};low.push(x?{...p,x:p.x+h,w:p.w-h}:{...p,y:p.y+h,d:p.d-h})}
 return[...l.filter(p=>!gone.has(p)),...low,...up]}
