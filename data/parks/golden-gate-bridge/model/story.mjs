import {o,put,cam as view,S,finish} from '../scenes.mjs';
// z in layers of 0.4 of a cell. The top of the water stays where it was, at 28 (2 layers at scale 7, four quarters of 128 cells, see sea.py); H turns a height above it, given in the old layers of half a cell, into the new ones. The bridge stands at Z.
const H=z=>28+(z-28)*1.25,cam=([x,y,z],yaw,pitch,distance,to)=>view([x,y,H(z)],yaw,pitch,distance,to&&{...to,...(to.target?{target:[to.target[0],to.target[1],H(to.target[2])]}:{})});
const Z=28,both=k=>[put(k,0,Z,k.toLowerCase().replaceAll(' ','-')+'-north'),put(k,180,Z,k.toLowerCase().replaceAll(' ','-')+'-south')];
const twice=Object.keys(o).filter(k=>/^(Span|High|Tower|Pylon north)/.test(k)),south=['Pylon at the fort','Fort arch 1','Fort arch 2','Fort span'];
const land=()=>[{id:'headland-north',build:o.Headland.id,at:[0,772,H(18)],scale:2.0},{id:'headland-south',build:o.Headland.id,at:[0,-866,H(18)],scale:2.0,turn:180}];
const sea=()=>[[-1,-1,''],[1,-1,' B'],[-1,1,' C'],[1,1,' D']].map(([x,y,k],i)=>({id:'sea-'+(i+1),build:o['Sea tile'+k].id,at:[448*x,448*y,14],scale:7}));
const ship=(x,y=60)=>({id:'ship',build:o['Container ship'].id,at:[x,y,Z],scale:1.4,turn:90});
const all=(x=170,y)=>[...twice.flatMap(both),...south.map(k=>put(k,180,Z)),...land(),...sea(),ship(x,y)];
const sail=(x,dur)=>[{actor:'ship',at:0,dur,do:'move',to:[x,60,Z]}];
const scenes=[
 S('Golden Gate Bridge','day',1,'This is the Golden Gate Bridge in San Francisco. Its colour has a name of its own: International Orange.',14,cam([0,0,120],62,9,1500,{yaw:42,distance:1420}),all(260),sail(120,14)),
 S('A ship below','sunset',1,'The road hangs so high above the water that big ships can pass below it.',14,cam([0,60,110],70,5,520,{yaw:50,pitch:7,distance:460}),all(190),sail(-70,14)),
 S('The tower','day',1,'Each tower is 227 metres high. The two big cables run over the top.',13,cam([0,-480,200],25,6,620,{target:[0,-480,280],yaw:58,pitch:8,distance:460}),all()),
 S('On the road','day',1,'Six lanes lead across the bridge, with a path on each side for walking and cycling.',14,cam([0,-300,150],0,13,120,{target:[0,-40,150]}),all()),
 S('Under the road','sunset',1,'Look from below: thousands of steel beams keep the road stiff in the wind.',13,cam([0,-330,110],52,-11,200,{target:[0,-250,118],yaw:30,pitch:-10,distance:170}),all()),
 S('The arch over the old fort','day',1,'In the south the bridge makes a big arch, so that an old fort could stay where it is.',13,cam([0,-790,90],78,6,340,{yaw:55,pitch:9,distance:310}),all()),
 S('Lights over the bay','night',.15,'At night the lamps shine all the way across. Good night, San Francisco!',14,cam([0,0,130],50,8,1380,{target:[0,-300,150],yaw:32,distance:900}),all()),
];
finish('golden-gate-bridge','Golden Gate Bridge','The orange suspension bridge in San Francisco with cars, cables and both towers. The bridge alone has 960,000 bricks.',scenes,.66);
