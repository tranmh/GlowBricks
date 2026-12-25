// Which cells of the model have no brick, by module: only what is larger than a few cells matters.
import {readFileSync} from 'fs';
const {dim:[NX,NY,NZ]}=JSON.parse(readFileSync('meta.json')),V=readFileSync('v.raw'),o=JSON.parse(readFileSync('out.json')),B=new Uint8Array(V.length);const get=i=>JSON.parse(readFileSync(`final/${i}.json`));
for(const v of Object.values(o))for(const t of get(v.id).pieces)for(const p of get(t.build).pieces){let[a,b]=p.brick.split('-')[1].split('x').map(Number);if(p.rot)[a,b]=[b,a];const q=[0,1,2].map(k=>v.lo[k]+(k<2?[256,192][k]:0)+t.pos[k]+p.pos[k]);for(let j=0;j<b;j++)for(let i=0;i<a;i++)B[q[0]+i+NX*(q[1]+j+NY*q[2])]++}
let miss=0,extra=0;const H={};for(let i=0;i<V.length;i++){if(V[i]&&!B[i]){miss++;const z=(i/NX/NY)|0,y=((i/NX)|0)%NY,x=i%NX;const k=[x>>3,y>>3,z>>1].join();(H[k]??=[]).push([x-256,y-192,z,V[i]].join())}if(B[i]>1||(B[i]&&!V[i]))extra++}
console.log('cells without brick',miss,'wrong or double',extra);
for(const[k,l]of Object.entries(H).sort((a,b)=>b[1].length-a[1].length).slice(0,14))console.log(l.length,l[0],l.at(-1));
const f=Object.values(H).flat().map(s=>s.split(',').map(Number)).filter(([x,y,z])=>(z-9)%32<3&&z<206&&z>8);console.log('floor cells',f.length,f.slice(0,6).join(' | '));
const g=Object.values(H).flat().map(s=>s.split(',').map(Number)).filter(([x,y,z])=>x>=-72&&x<72&&y>=0&&y<88&&((z>=9&&z<12)||(z>=200&&z<206)));console.log('hall and attic',g.length,g.slice(0,12).join(' | '));
