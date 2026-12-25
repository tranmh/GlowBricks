import {existsSync,readFileSync,writeFileSync,mkdirSync,rmSync} from 'fs';import {Worker,isMainThread,parentPort,workerData} from 'worker_threads';
const S=128,T0=Date.now();
const SZ={plate:[[4,8],[4,4],[2,8],[2,6],[2,4],[2,3],[2,2],[1,8],[1,6],[1,4],[1,3],[1,2],[1,1]],tile:[[2,4],[2,2],[1,4],[1,3],[1,2],[1,1]]};
if(!isMainThread){
 const {sab,pal,dim:[GX,GY,NZ]}=workerData,big=new Uint8Array(sab),store=new Map();
 function natural(sx,sy){
  const NX=S,NY=S,A=NX*NY,SIZE=A*NZ,V=new Uint8Array(SIZE);for(let z=0;z<NZ;z++)for(let y=0;y<S;y++)V.set(big.subarray(sx*S+GX*(sy*S+y+GY*z),sx*S+GX*(sy*S+y+GY*z)+S),NX*(y+NY*z));
  const own=new Int32Array(SIZE),stud=new Uint8Array(SIZE),P=[null];
  const paint=(n,p)=>{for(let h=0;h<(p.h??1);h++)for(let j=0;j<p.d;j++)for(let i=0;i<p.w;i++){const q=p.x+i+NX*(p.y+j+NY*(p.z+h));own[q]=n;stud[q]=n&&!p.t?1:0}};
  const f=new Int32Array(A);
  for(let z=0;z<NZ;z++){const odd=z&1,shift=(z>>1)&1,raw=(x,y)=>V[x+NX*(y+NY*z)];let any=0;for(let q=0;q<A;q++){const c=V[q+A*z];any|=c;f[q]=c?c*2+(pal[c].stud||z+1<NZ&&V[q+A*(z+1)]?1:0):0}if(!any)continue;
   for(let a=0;a<S;a++)for(let b=0;b<S;b++){const x=odd?a:b,y=odd?b:a,c=f[x+S*y];if(!c)continue;const t=!(c&1),first=b===0||(odd?raw(x,y-1):raw(x-1,y))!==c>>1,g=(i,j)=>x+i<S&&y+j<S&&f[x+i+S*(y+j)]===c,thin=!(g(1,0)&&g(0,1));
    search:for(const[s,l]of SZ[t?'tile':'plate']){if(first&&(shift&&l>=6||thin&&odd&&l>2))continue;for(const r of odd?[0,1]:[1,0]){const ww=r?l:s,dd=r?s:l;if(x+ww>S||y+dd>S)continue;let ok=true;for(let j=0;j<dd&&ok;j++)for(let i=0;i<ww;i++)if(f[x+i+S*(y+j)]!==c){ok=false;break}if(!ok)continue;
      const p={x,y,z,w:ww,d:dd,t,c:c>>1};P.push(p);paint(P.length-1,p);for(let j=0;j<dd;j++)for(let i=0;i<ww;i++)f[x+i+S*(y+j)]=0;break search}}}}
  const LEN=[8,6,4,3,2],DIR=[[1,0],[-1,0],[0,1],[0,-1]],at=(x,y,z)=>x<0||y<0||z<0||x>=NX||y>=NY||z>=NZ?-1:x+NX*(y+NY*z);let bridges=0,lost=[],same=0,prev=-1,passes=0;
  const cut1=(p,x,y,w,d)=>{while(w>0&&d>0){const wide=w>=d,s=Math.min(w,d,2),fit=n=>[8,6,4,3,2,1].find(l=>l<=n&&SZ[p.t?'tile':'plate'].some(([a,b])=>a===Math.min(s,l)&&b===Math.max(s,l)));for(let k=0;k<(wide?w:d);){const m=fit((wide?w:d)-k);P.push(wide?{...p,x:x+k,y,w:m,d:s}:{...p,x,y:y+k,w:s,d:m});paint(P.length-1,P.at(-1));k+=m}if(wide){y+=s;d-=s}else{x+=s;w-=s}}};
  function rest(p,c){const x1=p.x+p.w,y1=p.y+p.d;cut1(p,p.x,p.y,p.w,c.y-p.y);cut1(p,p.x,c.y+c.d,p.w,y1-c.y-c.d);cut1(p,p.x,c.y,c.x-p.x,c.d);cut1(p,c.x+c.w,c.y,x1-c.x-c.w,c.d)}
  for(;;){const up=Int32Array.from(P,(_,i)=>i),F=i=>{while(up[i]!==i)i=up[i]=up[up[i]];return i};
   for(let i=1;i<P.length;i++){const p=P[i];if(!p)continue;if(p.z===0){up[F(i)]=F(0);continue}for(let j=0;j<p.d;j++)for(let k=0;k<p.w;k++){const q=p.x+k+NX*(p.y+j+NY*(p.z-1));if(stud[q])up[F(i)]=F(own[q])}}
   const g=F(0),old=P.length,held=o=>o>0&&o<old&&P[o]&&F(o)===g,map=new Map();for(let i=1;i<old;i++)if(P[i]&&F(i)!==g){const r=F(i);if(!map.has(r))map.set(r,[]);map.get(r).push(i)}
   let made=0;if(same<3&&++passes<25)for(const l of map.values()){let k=0;const most=Math.min(4,1+(l.length>>8));
    search:for(const i of l){const p=P[i];if(!p)continue;for(const[dx,dy]of DIR)for(let s=0;s<(dx?p.d:p.w);s++){const ax=dx?(dx>0?p.x+p.w-1:p.x):p.x+s,ay=dy?(dy>0?p.y+p.d-1:p.y):p.y+s,bx=ax+dx,by=ay+dy,b=at(bx,by,p.z);if(b<0||!held(own[b]))continue;
      const lo=at(bx,by,p.z-1),hi=at(bx,by,p.z+1),oB=own[b],q=P[oB];if(q.t!==p.t)continue;if(!(hi>=0&&held(own[hi])&&!q.t||lo>=0&&held(own[lo])&&stud[lo]))continue;
      const reach=dx?p.w:p.d,len=LEN.find(l=>l-1<=reach&&!(l>4&&p.t)),c={x:dx>0?bx-len+1:bx,y:dy>0?by-len+1:by,w:dx?len:1,d:dy?len:1};if(!dx)c.x=ax;if(!dy)c.y=ay;
      let ok=p.w*p.d===len-1;for(let u=0;u<len&&!ok;u++){const x=c.x+(dx?u:0),y=c.y+(dy?u:0);if(x===bx&&y===by)continue;const m=at(x,y,p.z-1),h=at(x,y,p.z+1);if(m>=0&&stud[m]||!p.t&&h>=0&&own[h])ok=true}if(!ok)continue;
      P[i]=null;P[oB]=null;paint(0,p);paint(0,q);rest(p,dx?{x:dx>0?c.x:c.x+1,y:c.y,w:len-1,d:1}:{x:c.x,y:dy>0?c.y:c.y+1,w:1,d:len-1});rest(q,{x:bx,y:by,w:1,d:1});P.push({...p,...c});paint(P.length-1,P.at(-1));made++;if(++k>=most)break search;continue search}}}
   bridges+=made;same=made===prev?same+1:0;prev=made;if(!made){for(const l of map.values())for(const i of l)if(P[i]){lost.push([pal[P[i].c].color,P[i].x+sx*S,P[i].y+sy*S,P[i].z]);paint(0,P[i]);P[i]=null}break}}
  // two equal plates on each other become one block
  let merged=0;for(let i=1;i<P.length;i++){const p=P[i];if(!p||p.t||p.h||p.z===0&&0||p.z+1>=NZ||Math.min(p.w,p.d)>2)continue;const j=own[p.x+NX*(p.y+NY*(p.z+1))],q=P[j];if(!q||q.t||q.h||q.c!==p.c||q.x!==p.x||q.y!==p.y||q.w!==p.w||q.d!==p.d)continue;P[j]=null;p.h=2;paint(i,p);merged++}
  store.set(sx+','+sy,{P,own,stud,paint,NX,NY});let n=0;for(const p of P)if(p)n++;return{n,bridges,lost,merged}}
 function split(sx,sy,target){const{P,own,stud,paint,NX,NY}=store.get(sx+','+sy);let seed=11+sx*97+sy*1009;const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/2**32};let n=0;for(const p of P)if(p)n++;
  const dg=[],below=p=>{if(p.z===0)return true;for(let j=0;j<p.d;j++)for(let i=0;i<p.w;i++){const q=p.x+i+NX*(p.y+j+NY*(p.z-1));if(stud[q]&&dg[own[q]])return true}return false};
  const o=[];P.forEach((p,i)=>p&&o.push(i));o.sort((a,b)=>P[a].z-P[b].z);for(const i of o)if(below(P[i]))dg[i]=1;const cand=o.filter(i=>dg[i]&&P[i].w*P[i].d>1);
  while(n<target&&cand.length){const k=(rnd()*cand.length)|0,i=cand[k];cand[k]=cand.at(-1);cand.pop();const p=P[i],wide=p.w>=p.d,l=wide?p.w:p.d,h=l===3?1:l>>1,p1=wide?{...p,w:h}:{...p,d:h},p2=wide?{...p,x:p.x+h,w:p.w-h}:{...p,y:p.y+h,d:p.d-h};if(!below(p1)||!below(p2))continue;P[i]=p1;const m=P.push(p2)-1;dg[m]=1;paint(m,p2);n++;if(p1.w*p1.d>1)cand.push(i);if(p2.w*p2.d>1)cand.push(m)}
  return{n,bricks:P.filter(Boolean)}}
 parentPort.on('message',({k,sx,sy,target})=>parentPort.postMessage({k,sx,sy,...(k==='n'?natural(sx,sy):split(sx,sy,target))}));
}else{
 const {toId}=await import('/home/tranmh/work/GlowBricks/dist/server/store.js');const e=await import('/home/tranmh/work/GlowBricks/dist/engine/index.js');
 const meta=JSON.parse(readFileSync('meta.json')),{pal,dim}=meta,raw=readFileSync('v.raw'),sab=new SharedArrayBuffer(raw.length);new Uint8Array(sab).set(raw);const cols=dim[0]/S,rows=dim[1]/S,TOTAL=1000000;
 const W=Array.from({length:6},()=>new Worker(new URL(import.meta.url),{workerData:{sab,pal,dim}})),secs=[];for(let y=0;y<rows;y++)for(let x=0;x<cols;x++)secs.push({sx:x,sy:y,w:W[(x+y*cols)%W.length]});
 const run=(k,extra=()=>({}))=>new Promise((ok,no)=>{let left=secs.length;for(const w of W){w.removeAllListeners();w.on('error',no);w.on('message',m=>{const s=secs.find(s=>s.sx===m.sx&&s.sy===m.sy);Object.assign(s,m);if(!--left)ok()})}for(const s of secs)s.w.postMessage({k,sx:s.sx,sy:s.sy,...extra(s)})});
 await run('n');const nat=secs.reduce((t,s)=>t+s.n,0),lost=secs.flatMap(s=>s.lost);console.log('natural',nat,'bridges',secs.reduce((t,s)=>t+s.bridges,0),'merged',secs.reduce((t,s)=>t+s.merged,0),'lost',lost.length,JSON.stringify(lost.filter(l=>!['#6a523b','#7a5f45','#8a6d50'].includes(l[0])).slice(0,60)),'max',Math.max(...secs.map(s=>s.n)),(Date.now()-T0)/1e3);
 if(process.argv[2]==='dry')writeFileSync('lost.json',JSON.stringify([...(existsSync('lost.json')?JSON.parse(readFileSync('lost.json')):[]),...lost]));
 // small builds
 const all=[],N='Washington: ',add=(name,pieces,description)=>{const b={id:toId('build',name),name,...(description?{description}:{}),pieces:pieces.map((p,i)=>({id:'p'+(i+1),...p}))};if(!pieces.length||pieces.length>2000)throw Error(name+pieces.length);all.push(b);return b.id};
 const q=(brick,x,y,z,color,more={})=>({brick,pos:[x,y,z],color,...more}),K={};
 [['#3f8a3c','#5aa84a'],['#357a38','#4c9a40'],['#5a9640','#7ab552']].forEach(([a,b],i)=>{K['baum'+(i+1)]=add(N+'Ulme '+(i+1),[q('round-2x2',1,1,0,'#7a5236'),q('round-2x2',1,1,2,'#7a5236'),q('round-plate-4x4',0,0,4,a),q('dome-4x4',0,0,5,b)]);K['busch'+(i+1)]=add(N+'Straßenbaum '+(i+1),[q('round-1x1',0,0,0,'#7a5236'),q('round-plate-2x2',0,0,2,a),q('dome-2x2',0,0,3,b)])});
 [['#f08fb8','#ffc4dc'],['#f5a8c8','#ffe0ec']].forEach(([a,b],i)=>K['kirsche'+(i+1)]=add(N+'Kirschbaum '+(i+1),[q('round-1x1',0,0,0,'#6b4638'),q('round-plate-2x2',0,0,2,a),q('dome-2x2',0,0,3,b)]));
 K.tanne1=add(N+'Tanne',[q('round-1x1',0,0,0,'#7a5236'),q('cone-2x2',0,0,2,'#2f7a48')]);
 ['#d23b3b','#f2f2f2','#2f62b8','#30343a','#f0b429','#a9b0b6'].forEach((c,i)=>K['auto'+(i+1)]=add(N+'Auto '+(i+1),[q('plate-1x2',0,0,0,c),q('tile-1x1',0,0,1,i===3?'#7fb0cc':'#2c3138')]));
 ['#e8413c','#2f7be0','#ffd23c','#ffffff','#3fae5a','#e86fb0'].forEach((c,i)=>K['mensch'+(i+1)]=add(N+'Besucher '+(i+1),[q('round-plate-1x1',0,0,0,c),q('round-plate-1x1',0,0,1,['#e8b48c','#8a5a3c','#f0c8a4'][i%3])]));
 const cnt=new Map(all.map(b=>[b.id,b.pieces.length])),X={};
 // things that move
 const heli=[];for(let y=0;y<8;y+=4){heli.push(q('plate-2x4',0,y,0,'#2f4a3c'),q('plate-2x4',2,y,0,'#2f4a3c'))}for(const z of[1,2,3])for(let y=0;y<8;y+=2)heli.push(q('plate-2x4',0,y,z,z===2&&y<2?'#7fb0cc':z===3?'#f4f4f0':'#2f4a3c',{rot:1}));for(let y=0;y<8;y+=4)heli.push(q('plate-4x4',0,y,4,'#f4f4f0'));for(const y of[7,13])heli.push(q('plate-2x8',1,y,y===7?5:6,'#2f4a3c'));heli.push(q('block-2x2',1,18,7,'#2f4a3c'),q('block-1x4',1,18,9,'#f4f4f0'),q('round-2x2',1,3,5,'#8c939b'),q('plate-2x2',1,3,7,'#2c3138'),q('plate-2x8',1,-4+0,8,'#2c3138'),q('plate-2x8',1,4,8,'#2c3138'),q('plate-1x8',-6,3,9,'#2c3138',{rot:1}),q('plate-1x8',2,3,9,'#2c3138',{rot:1}));
 const norm=l=>{const lo=[0,1,2].map(a=>Math.min(...l.map(p=>p.pos[a])));return l.map(p=>({...p,pos:p.pos.map((v,a)=>v-lo[a])}))};X.heli=add(N+'Hubschrauber',norm(heli),'Ein Hubschrauber auf dem Weg zum Weißen Haus');
 const boat=[];for(let y=0;y<24;y+=8)for(const x of[0,2])for(const z of[0,1])boat.push(q('plate-2x8',x,y,z,z?'#ffffff':'#b8323a'));for(let y=0;y<24;y+=4)boat.push(q('plate-4x4',0,y,2,'#d9b98a'));for(const z of[3,5,7])for(let y=4;y<20;y+=4)boat.push(q('block-2x4',1,y,z,z===5?'#ffe0a0':'#ffffff',z===5?{glow:.5}:{}));for(let y=4;y<20;y+=4)boat.push(q('plate-4x4',0,y,9,'#2f5fc0'));boat.push(q('round-2x2',1,14,10,'#b8323a'),q('round-2x2',1,14,12,'#2c3138'));X.boat=add(N+'Ausflugsschiff',boat,'Fährt auf dem Potomac');
 const bus=[q('plate-2x8',0,0,0,'#2b3038'),q('block-2x8',0,0,1,'#d23b3b'),...[0,2,4,6].map(y=>q('plate-2x2',0,y,3,'#ffe0a0',{glow:.4})),q('plate-2x8',0,0,4,'#d23b3b'),...[1,3,5].map(y=>q('tile-1x2',0,y,5,'#f2f2f2',{rot:1}))];X.bus=add(N+'Stadtrundfahrt',bus,'Der rote Bus fährt an allen Denkmälern vorbei');
 const duck=[q('plate-2x4',0,0,0,'#f2c23a'),q('plate-2x2',0,1,1,'#ffffff'),q('round-1x1',0,3,1,'#f2c23a'),q('tile-1x1',0,0,1,'#e02c3a'),q('tile-1x1',1,0,1,'#e02c3a')];X.pedal=add(N+'Tretboot',duck,'Im Tidal Basin');
 for(const[k,id]of Object.entries(X))cnt.set(id,all.find(b=>b.id===id).pieces.length);
 const its=secs.map(()=>[]);for(const[k,i,j,z,r]of meta.items){const sx=i>>7,sy=j>>7;its[sx+sy*cols].push({build:K[k],pos:[i-sx*S,j-sy*S,z],...(r?{rot:1}:{})})}
 const itemN=its.flat().reduce((t,p)=>t+cnt.get(p.build),0),moveN=cnt.get(X.heli)+cnt.get(X.boat)+cnt.get(X.bus)+cnt.get(X.pedal),goal=TOTAL-itemN-moveN;console.log('items',itemN,'moving',moveN,'goal for the city',goal);
 if(process.argv[2]==='dry'||nat>goal){const by={};await run('s',s=>({target:0}));for(const s of secs)for(const p of s.bricks){const c=pal[p.c].color,b=by[c]??=[0,0,0];b[0]++;b[1]+=p.w*p.d;b[2]+=p.w*p.d===1}console.log(Object.entries(by).sort((a,b)=>b[1][0]-a[1][0]).slice(0,40).map(([c,[n,a,o]])=>`${c} ${n} (${(a/n).toFixed(1)}, 1x1 ${o})`).join('  '));process.exit(nat>goal?1:0)}
 let acc=0,sum=0;for(const s of secs){acc+=s.n;const t=Math.round((goal)*acc/nat);s.target=t-sum;sum=t}
 await run('s',s=>({target:s.target}));let tot=secs.reduce((t,s)=>t+s.n,0);console.log('after splitting',tot,'of',goal,(Date.now()-T0)/1e3);
 const out={xy:meta.xy,L:meta.L,xt:meta.xt,sec:[],X,cnt:Object.fromEntries(cnt)};
 secs.forEach((s,i)=>{const n='Washington '+'ABCDEF'[s.sy]+(s.sx+1),l=s.bricks.sort((a,b)=>a.z-b.z||a.y-b.y||a.x-b.x),root=[];
  for(let k=0;k*2000<l.length;k++){const c=l.slice(k*2000,k*2000+2000),o=[Math.min(...c.map(p=>p.x)),Math.min(...c.map(p=>p.y)),c[0].z];root.push({build:add(`${n}: Teil ${k+1}`,c.map(p=>{const a=Math.min(p.w,p.d),b=Math.max(p.w,p.d),{stud,...look}=pal[p.c];return{brick:`${p.t?'tile':p.h?'block':'plate'}-${a}x${b}`,pos:[p.x-o[0],p.y-o[1],p.z-o[2]],...(p.w>p.d?{rot:1}:{}),...look}})),pos:o})}
  root.push(...its[i]);out.sec.push({id:add(n,root,'Ein Feld der Stadt Washington. Kartendaten: © OpenStreetMap-Mitwirkende (ODbL).'),at:[s.sx*S+64-dim[0]/2,s.sy*S+64-dim[1]/2,0],n:l.length+its[i].reduce((t,p)=>t+cnt.get(p.build),0)})});
 console.log('SCENE',out.sec.reduce((t,s)=>t+s.n,0)+moveN,'builds',all.length,'most in one root',Math.max(...all.map(b=>b.pieces.length)));if(new Set(all.map(b=>b.id)).size!==all.length)throw Error('ids');
 rmSync('final',{recursive:true,force:true});mkdirSync('final');let mb=0;for(const b of all){const s=JSON.stringify(b);mb=Math.max(mb,s.length);writeFileSync(`final/${b.id}.json`,s)}writeFileSync('out.json',JSON.stringify(out));console.log('largest file kB',mb/1e3|0,(Date.now()-T0)/1e3);process.exit()
}
