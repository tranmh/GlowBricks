// the harbour, the island and its trees
const h=(a,b,c=0)=>{let v=(Math.imul(a+500,73856093)^Math.imul(b+500,19349663)^Math.imul(c+7,83492791))>>>0;v=Math.imul(v^(v>>>15),0x5bd1e995)>>>0;v=Math.imul(v^(v>>>13),0x27d4eb2d)>>>0;return((v^(v>>>15))&0xffff)/65536};
const id=l=>l.map((p,i)=>({id:'p'+(i+1),...p}));
export default async function({add,out}){
 {const c=['#1f6a94','#1b6089','#2475a1','#185780','#2b80ab'],l=[];for(let i=0;i<44;i++)for(let j=0;j<44;j++){const w=.5+.5*Math.sin(i*.55+j*.23+2*h(i>>1,j>>1));l.push({brick:'tile-2x2',pos:[i*2,j*2,0],color:c[Math.min(4,(w*3.2+h(i,j)*1.9)|0)]})}out.sea={id:add('Hafen',id(l))}}
 {const l=[],W=50,H=40;for(let i=0;i<W;i++)for(let j=0;j<H;j++){const x=(i+.5-W/2)/(W/2),y=(j+.5-H/2)/(H/2),q=Math.abs(x)**2.6+Math.abs(y)**2.6;if(q>1)continue;const X=(i+.5-W/2)*14,Y=(j+.5-H/2)*14,r=Math.hypot(X,Y);
   let c=['#5aa04a','#66ad54','#4f9342'][(h(i,j)*3)|0];if(q>.86)c='#b8ab95';else if(q>.76||r<262||Math.abs(X)<16||(Math.abs(Y)<12&&X>0))c=(i+j)%2?'#d3c7b1':'#c8bba4';l.push({brick:'tile-2x2',pos:[i*2,j*2,0],color:c})}
  const mx=Math.min(...l.map(p=>p.pos[0])),my=Math.min(...l.map(p=>p.pos[1]));l.forEach(p=>{p.pos[0]-=mx;p.pos[1]-=my});out.island={id:add('Insel',id(l))}}
 {const cs=['#3f8f3c','#4f9f48','#357d36'],l=[];for(let z=0;z<12;z+=2)l.push({brick:'round-1x1',pos:[5,5,z],color:'#6b4a2c'});for(let z=0;z<16;z++){const r=5*Math.sqrt(1-((z-7.5)/9)**2),o=z&1;for(let y=o;y<11;y+=2)for(let x=o;x<11;x+=2)if(Math.hypot(x+1-5.5,y+1-5.5)<Math.max(r,1.5))l.push({brick:'plate-2x2',pos:[x,y,12+z],color:cs[(h(x,y,z)*3)|0]})}const mx=Math.min(...l.map(p=>p.pos[0])),my=Math.min(...l.map(p=>p.pos[1]));l.forEach(p=>{p.pos=[p.pos[0]-mx,p.pos[1]-my,p.pos[2]]});out.tree={id:add('Baum',id(l))}}
}
