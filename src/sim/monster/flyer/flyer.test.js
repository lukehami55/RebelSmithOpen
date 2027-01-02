import test from 'node:test';
import assert from 'node:assert/strict';
import {bench} from './bench.js';
import {createRound} from '../round.js';
import {falling} from './mover.js';
import {lowest,over,profile,round,choice,sighted,stretch} from './path.js';
import {FLIGHT} from './figure.js';
import {roomTo} from '../lying.js';

const far=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);

test('a stretch begins and ends as it is asked, and a lift changes neither end',()=>{
  const from={p:{x:1,y:50,z:-4},v:{x:9,y:-3,z:14},a:{x:2,y:0,z:-5}},to={p:{x:40,y:30,z:22},v:{x:-3,y:6,z:1}};
  for (const lift of [0,30]) {
    const s=stretch(from,to,2.3,lift),a=s.at(0),b=s.at(2.3);
    assert.ok(far(a.p,from.p)<1e-9 && far(a.v,from.v)<1e-9 && far(a.a,from.a)<1e-9);
    assert.ok(far(b.p,to.p)<1e-6 && far(b.v,to.v)<1e-6 && far(b.a,{x:0,y:0,z:0})<1e-6);
    assert.ok(Math.abs(s.at(1.15).p.y-stretch(from,to,2.3).at(1.15).p.y-lift)<1e-9);
  }
});

test('it flies over a tower between two places',()=>{
  const need=(x,z)=>Math.abs(x-30)<10?70:12,s=over({p:{x:0,y:40,z:0},v:{x:0,y:0,z:0}},{p:{x:60,y:40,z:0},v:{x:0,y:0,z:0}},3,need);
  for (let t=0;t<=3;t+=.05) {const {p}=s.at(t);assert.ok(p.y>=need(p.x,p.z)-1.5,`${p.y.toFixed(1)} at ${p.x.toFixed(1)}`);}
});

test('and round one that is too high for that',()=>{
  const need=(x,z)=>Math.hypot(x-30,z)<14?290:12,s=over({p:{x:0,y:40,z:0},v:{x:0,y:0,z:0}},{p:{x:60,y:40,z:0},v:{x:0,y:0,z:0}},3,need);
  assert.ok(s.aside && s.lift<30 && s.toll<60,JSON.stringify([s.aside,s.lift]));
  for (let t=0;t<=3;t+=.05) {const {p}=s.at(t);assert.ok(p.y>=need(p.x,p.z)-1.5,`${p.y.toFixed(1)} at ${p.x.toFixed(1)},${p.z.toFixed(1)}`);}
});
test('where nothing waits for it, it takes its time round a block of towers, and does not go through',()=>{
  const need=(x,z)=>Math.abs(x-70)<42 && Math.abs(z)<38?160:30,from={p:{x:0,y:44,z:0},v:{x:9,y:0,z:0}},to={p:{x:140,y:44,z:0}},s=round(from,to,4,need,{up:.12});
  assert.ok(s.T>4 && s.toll<over(from,to,4,need,{up:.12}).toll,JSON.stringify([s.T,s.toll,s.lift,s.aside]));
  let fast=0;for (let t=0;t<=s.T;t+=.05) {const {p,v}=s.at(t);fast=Math.max(fast,Math.hypot(v.x,v.y,v.z));assert.ok(Math.abs(p.x-70)>35 || Math.abs(p.z)>31 || p.y>157,`${p.y.toFixed(1)} at ${p.x.toFixed(1)},${p.z.toFixed(1)}`);} // its margin (mover.js need) is wider than that
  assert.ok(fast<75,`${fast}`);
  const open=round(from,to,4,()=>30);assert.equal(open.T,4); // in the open it does not dawdle
});
test('between towers it flies where they are lowest, beside its road, and goes there gently',()=>{
  const towers=(x,z)=>z>120 && z<330?x>-9?260:x<-9?30:0:18,g=profile(460,s=>({x:0,z:s,dx:0,dz:1}),()=>0,towers);
  let r;do r=g.next(); while (!r.done);
  const {high,ring,aside}=r.value;
  // aside is to -dz: to the left of its way here, where x is less than nought.
  assert.ok(aside(225)>=42 && high(225)<140,`${aside(225)} beside it, ${high(225)} up`);
  for (let s=0;s<450;s+=5) assert.ok(Math.abs(aside(s+5)-aside(s))<=7.6 && ring(s)>=18);
});

test('its height along the road clears the roofs it circles over, and changes gently',()=>{
  const towers=(x,z)=>z>190 && z<230 && x>10 && x<40?88:Math.abs(x)>11?14:0,g=profile(400,s=>({x:0,z:s}),()=>0,towers);
  let r;do r=g.next(); while (!r.done);
  const {high,ring,low,aside}=r.value;
  for (let s=0;s<=400;s+=5) {
    assert.ok(high(s)>=34 && Math.abs(high(s+5)-high(s))<=1.5);
    for (let a=0;a<12;a++) {const x=-aside(s)+Math.cos(a/12*6.283)*ring(s),z=s+Math.sin(a/12*6.283)*ring(s);assert.ok(high(s)>towers(x,z)+7,`${s}: ${high(s)} over ${towers(x,z)}`);}
    assert.ok(low(s)<=high(s)+8);
  }
});

test('it goes up before it comes down, without a jump, and strikes the ground where its figure says',()=>{
  let was=falling(0),top=0;
  for (let t=1/60;t<6;t+=1/60) {const q=falling(t);assert.ok(Math.hypot(q.on-was.on,q.up-was.up)<1.1,`at ${t.toFixed(2)}: ${(q.on-was.on).toFixed(2)} ${(q.up-was.up).toFixed(2)}`);assert.ok(q.on>=was.on-1e-9);top=Math.max(top,q.up);was=q;}
  assert.ok(top>28 && was.on>40 && was.on<44);
  const f=FLIGHT(null);
  assert.ok(Math.abs(f.shows.reduce((n,p)=>n+p[2],0)-1)<1e-9 && f.falls({x:0,y:0,z:0},0).length>4 && f.lies({x:0,y:0,z:0,yaw:0},1).some(p=>p.face));
});

test('its fall goes backwards without a jump: out of where it lies, over its leap, and onto its feet; and then it falls again as it did',()=>{
  for (const at of [9,2.4]) { // after it has lain there for long, and broken off in the air
    const b=bench({houses:false}),r=createRound({length:b.length,minutes:3,random:b.random,emit() {}});
    b.giant.begin(b.way,r);r.start();r.state='reel';b.giant.reel();
    b.run(6,()=>{});
    const stood={...b.giant.at},yaw=b.giant.foot.yaw+1.2;let fast=0,top=0;
    b.giant.topple(yaw);let most=0;b.run(at,()=>{},q=>{most=Math.max(most,q.bone);});
    const lay={...b.giant.at};
    b.giant.rewind();assert.ok(b.giant.winding>0);
    let last=Infinity,low=Infinity;
    b.run(4.2,()=>{},q=>{fast=Math.max(fast,q.bone);top=Math.max(top,b.giant.at.y);if (b.giant.winding!==null) {assert.ok(b.giant.winding<=last);last=b.giant.winding;}low=Math.min(low,...b.creature.volumes().map(v=>Math.min(v.ay,v.by)));});
    assert.equal(b.giant.winding,null);
    assert.ok(far(b.giant.at,stood)<.5,`it stands ${far(b.giant.at,stood).toFixed(1)} m from where it stood`);
    assert.ok(far(lay,stood)>10 && top>stood.y+15,'it went over its leap');
    assert.ok(fast<Math.max(260,most),`a bone at ${fast.toFixed(0)} m/s, ${most.toFixed(0)} as it fell`);
    assert.ok(low>-5,`${low.toFixed(1)} m under the ground`);
    b.run(1.2,()=>{});assert.ok(Math.abs(Math.atan2(Math.sin(b.giant.at.yaw-b.giant.foot.yaw),Math.cos(b.giant.at.yaw-b.giant.foot.yaw)))<.6);
    b.giant.topple(yaw);b.run(9,()=>{});
    if (at>6) assert.ok(far(b.giant.at,lay)<2,`it lies ${far(b.giant.at,lay).toFixed(1)} m from where it lay`);
    assert.ok(b.giant.landing);
  }
});

/** A whole round, everything it can be asked for, and nothing of it may leap, twist or go through a roof. */
test('through a whole round nothing of it jumps, and it stays over the roofs',()=>{
  const b=bench();let worst={step:0,turn:0,bone:0,sunk:0},names=new Set(),acts={};
  const r=createRound({length:b.length,minutes:3,first:b.giant.opener,random:b.random,fit:n=>b.giant.fit(n,()=>true),emit(type,e) {
    if (type==='act') {b.giant.act(e);names.add(e.name);acts[e.name]=(acts[e.name] ?? 0)+1;}
    if (type==='done') b.giant.leave();
    if (type==='temper') b.giant.act({name:'roar',seconds:3.4});
    if (type==='stagger') {b.giant.stagger(e);names.add('stagger');}
  }});
  b.giant.begin(b.way,r);r.start();
  let hit=0;
  b.run(172,(dt,t)=>{
    r.update(dt,1);
    if (r.act && r.act.t>4.6 && t>hit) {hit=t+17;r.hit({part:'chest',weak:{breath:'chest',swipe:'back',lunge:r.act.side<0?'kneeR':'kneeL',hurl:'rock',charge:'throat'}[r.act.name] ?? null,power:.4});}
  },q=>{
    worst.step=Math.max(worst.step,q.step);worst.turn=Math.max(worst.turn,q.turn);worst.bone=Math.max(worst.bone,q.bone);
    if (q.mode!=='perch' && !(b.giant.plan?.name==='hurl' && b.giant.plan.t<3.4) && !(b.giant.plan?.name==='swipe')) worst.sunk=Math.max(worst.sunk,q.under);
  });
  assert.deepEqual([...names].sort(),['breath','charge','hurl','lunge','stagger','swipe'].sort(),JSON.stringify(acts));
  assert.ok(worst.step<58,`${worst.step.toFixed(0)} m/s`);
  assert.ok(worst.turn<2.6,`turns ${worst.turn.toFixed(2)} rad/s`);
  assert.ok(worst.bone<300,`a bone at ${worst.bone.toFixed(0)} m/s`);
  assert.ok(worst.sunk<1,`its body ${worst.sunk.toFixed(1)} m in a roof`);
});

test('the piece is in its feet when they close, and let go in time',()=>{
  const b=bench();let r;
  r=createRound({length:b.length,minutes:3,fit:()=>true,emit() {}});
  b.giant.begin(b.way,r);r.start();b.run(4,dt=>r.update(0));
  b.giant.act({name:'hurl',seconds:8});const {target}=b.giant.plan;
  b.run(2.12,()=>{});
  const c={...b.giant.claw()};
  assert.ok(far(c,target)<4.5,`its feet are ${far(c,target).toFixed(1)} m off: ${JSON.stringify(c)} for ${target.x},${target.y},${target.z}`);
  assert.equal(b.struck.length,1);
});

test('where there is no roof but open water it skims that: its claws cut it, it loses no pace, and its body stays dry',()=>{
  const b=bench({water:12,houses:false}),r=createRound({length:b.length,minutes:3,fit:()=>true,emit() {}});
  b.giant.begin(b.way,r);r.start();b.run(4,()=>r.update(0));
  assert.ok(b.giant.fit('hurl',()=>true));
  b.giant.act({name:'hurl',seconds:8});const {target}=b.giant.plan;
  assert.equal(target.wet,12);
  let low=Infinity,belly=Infinity,slow=Infinity,fast=0;
  b.run(2.12,()=>{},q=>{fast=Math.max(fast,q.step);if (b.giant.plan.t>1.6) slow=Math.min(slow,q.step);low=Math.min(low,b.giant.claw().y);for (const v of b.giant.body) if (/^(chest|belly|head)/.test(v.part)) belly=Math.min(belly,Math.min(v.ay,v.by)-v.r);});
  const c={...b.giant.claw()};
  assert.ok(far(c,target)<4.5,`its feet are ${far(c,target).toFixed(1)} m off`);
  assert.ok(low<13 && low>6.5 && belly>12.5,`claws at ${low.toFixed(1)}, body at ${belly.toFixed(1)} over water at 12`);
  assert.ok(slow>9 && fast<58,`${slow.toFixed(0)} to ${fast.toFixed(0)} m/s`);
  assert.equal(b.plunged.length,1);assert.equal(b.struck.length,0);
  b.run(3,()=>{});
  for (const p of b.spray) assert.ok([p.x,p.y,p.z,p.vx,p.vy,p.vz].every(Number.isFinite));
});
test('it does not stop in the air between one stretch and the next',()=>{
  const b=bench(),r=createRound({length:b.length,minutes:3,fit:()=>true,emit() {}});
  b.giant.begin(b.way,r);r.start();b.run(4,()=>r.update(0));
  b.giant.fit('hurl',()=>true);b.giant.act({name:'hurl',seconds:8});
  let was=null,jolt=0;b.run(4.5,()=>{},q=>{if (was!==null) jolt=Math.max(jolt,Math.abs(q.step-was));was=q.step;});
  assert.ok(jolt<2.5,`${jolt.toFixed(1)} m/s from one moment to the next`);
});
test('neither roof nor water: it has nothing to throw',()=>{
  const b=bench({houses:false}),r=createRound({length:b.length,minutes:3,fit:()=>true,emit() {}});
  b.giant.begin(b.way,r);r.start();b.run(1,()=>r.update(0));
  assert.equal(b.giant.fit('hurl',()=>true),false);
});

test('it comes out of the sky, and beaten it falls along the way that was chosen',()=>{
  const b=bench(),r={state:'reveal',s:0};
  b.giant.begin(b.way,r,{under:true});
  b.run(6,()=>{},null,'wait');
  assert.ok(b.giant.at.y>120);
  let t=0;b.run(b.giant.ends+1,dt=>{t+=dt;b.giant.come(t,dt);});
  assert.ok(b.giant.at.y<60 && b.giant.pace<6,`${b.giant.at.y} ${b.giant.pace}`);
  r.state='reel';b.giant.reel();const foot={...b.giant.foot};b.run(4,()=>{});
  assert.ok(Math.hypot(b.giant.at.x-foot.x,b.giant.at.z-foot.z)<.5 && Math.abs(b.giant.at.y-foot.y)<1.5,JSON.stringify([b.giant.at,foot]));
  // Every way but those under the towers.
  const ways=b.giant.falls();assert.ok(ways.length>=20 && ways.length<24 && ways.every(w=>w.high<=30),JSON.stringify(ways));
  b.giant.topple(2.1);let worst=0;b.run(7,()=>{},q=>{worst=Math.max(worst,q.step);});
  assert.equal(b.landed.length,1);assert.ok(worst<60,`${worst}`);
  const head=b.giant.body.find(v=>v.part==='head');
  assert.ok(head.ay<8,`its head lies ${head.ay.toFixed(1)} m up`);
  const on=(head.bx-foot.x)*Math.sin(2.1)+(head.bz-foot.z)*Math.cos(2.1);
  assert.ok(on>50 && on<72,`its head lies ${on.toFixed(0)} m on`);
  const wide=b.bridged.map(([x,z])=>(x-foot.x)*Math.cos(2.1)-(z-foot.z)*Math.sin(2.1));
  assert.ok(Math.min(...wide)<-30 && Math.max(...wide)>30,'a bridge under either wing goes too');
});
test('it lies on the ruins it came down on: no part of its trunk hangs over the ground or lies deep in the heap',()=>{
  const deep=(x,z)=>5*Math.max(0,1-Math.hypot(x-17,z-42)/16),b=bench({heap:deep}),r={state:'reel',s:0};
  b.giant.begin(b.way,r);b.giant.reel();b.run(4,()=>{});b.giant.topple(.4);b.run(8,()=>{});
  assert.ok(Math.max(...b.giant.body.map(v=>deep(v.ax,v.az)))>3,'the heap is under it');
  for (const v of b.giant.body) for (const [x,y,z] of [[v.ax,v.ay,v.az],[v.bx,v.by,v.bz]]) {
    const over=y-v.r-deep(x,z);
    assert.ok(over>-4.2 && over<(/^(chest|belly|head)/.test(v.part)?3.4:/^(neck|tail)/.test(v.part)?6:9),`${v.part} ${over.toFixed(1)} over what is under it`);
  }
});
test('at the end of its road it comes down on what it came for, and hangs over that when it goes',()=>{
  const b=bench(),r={state:'walk',s:b.length-10,speed:3};
  b.giant.begin(b.way,r);b.run(1,()=>{});
  const e=b.town.filter(h=>h.height>9 && h.height<40).sort((p,q)=>Math.hypot(p.x,p.z-b.length)-Math.hypot(q.x,q.z-b.length))[0],q=b.giant.post(e,{x:e.x,z:e.z});
  assert.ok(q.sits && Math.abs(q.y-e.height)<1,JSON.stringify(q));
  r.state='ruin';b.giant.ruin(e,{x:e.x,z:e.z});b.run(6,()=>{});
  assert.equal(b.giant.mode,'perch');assert.ok(Math.hypot(b.giant.at.x-q.x,b.giant.at.z-q.z)<1.5);
  e.fall={go:true};b.run(6,()=>{});
  assert.ok(Math.hypot(b.giant.at.x-q.x,b.giant.at.z-q.z)<8 && b.giant.at.y>q.y,`${b.giant.at.x},${b.giant.at.y},${b.giant.at.z} over ${JSON.stringify(q)}`);
});
test('in water it floats: no part of it is lost under it, and the picture goes ahead of the fall',()=>{
  const b=bench({water:12}),r={state:'reel',s:0};
  b.giant.begin(b.way,r);b.giant.reel();b.run(4,()=>{});
  b.giant.topple(.4);
  const to=b.giant.lead(.5);b.run(.5,()=>{});
  assert.ok(Math.hypot(b.giant.at.x-to.x,b.giant.at.y-to.y,b.giant.at.z-to.z)<.5,'it comes to where the picture went');
  b.run(6.5,()=>{});
  for (const v of b.giant.body) if (!/^(tail|thigh|shin)/.test(v.part)) assert.ok(Math.max(v.ay,v.by)+v.r>11.4 && v.ay<24,`${v.part} lies at ${v.ay.toFixed(1)} and ${v.by.toFixed(1)} in water at 12`);
});
test('it falls only where the houses are low enough, as long as that leaves two ways and something to choose between',()=>{
  const ways=[[0,0,0],[1.5,2,24],[3.1,9,130],[4.6,3,40]].map(([yaw,cost,high])=>({yaw,cost,high})),highs=w=>lowest(w).map(q=>q.high);
  assert.deepEqual(highs(ways),[0,24]);
  assert.deepEqual(highs(ways.filter(w=>w.high!==24)),[0,40]);
  // Along a street between towers both ends of it are clear: those two, and never the towers.
  assert.deepEqual(highs([{yaw:0,cost:0,high:0},{yaw:3.1,cost:0,high:0},{yaw:1.5,cost:9,high:180}]),[0,0]);
  // Nothing but towers: then one of them.
  assert.equal(lowest([{yaw:0,cost:5,high:90},{yaw:3,cost:9,high:120}]).length,2);
});
test('it says where it is bound for while it goes there and stays, and nothing while it circles',()=>{
  const b=bench();b.giant.begin(b.way,{state:'walk',s:0});b.run(1,()=>{});b.giant.leave();b.run(1,()=>{});
  assert.equal(b.giant.bound,null);
  b.giant.act({name:'swipe',seconds:6});const {x,y,z}=b.giant.bound;b.run(5,()=>{});
  assert.equal(b.giant.mode,'perch');
  assert.ok(Math.hypot(b.giant.at.x-x,b.giant.at.y-y,b.giant.at.z-z)<4,JSON.stringify([b.giant.at,{x,y,z}]));
});
test('it sits down only where it is seen from where the player is flown to as well',()=>{
  for (const wall of [null,[-60,-4,40,62],[4,60,40,62]]) {
    const b=bench({wall}),e=b.eye;b.giant.begin(b.way,{state:'walk',s:0});b.run(1.5,()=>{});
    if (!b.giant.fit('swipe',()=>true)) continue;
    b.giant.act({name:'swipe',seconds:6});b.run(5,()=>{});
    const {x,z}=b.giant.at;
    if (wall) for (let t=0;t<.9;t+=.01) {const u=e.x+(x-e.x)*t,v=e.z+(z-e.z)*t;assert.ok(!(u>wall[0] && u<wall[1] && v>wall[2] && v<wall[3]),`${wall}: hidden at ${x.toFixed(0)},${z.toFixed(0)}`);}
  }
});
test('it falls where the player sees it lie, and there is still something to choose between',()=>{
  const ways=[[0,0],[1.05,0],[2.6,0],[4.2,0],[5.8,0]].map(([yaw,cost])=>({yaw,cost,high:0})),dark={0:.9,1.05:.1,2.6:.8,4.2:0,5.8:.2},yaws=list=>list.map(w=>w.yaw);
  assert.deepEqual(yaws(sighted(ways,yaw=>dark[yaw])),[0,2.6]);
  // Not told what shows: all of them.
  assert.equal(sighted(ways).length,5);
  // Both in sight cost the same: the best seen of those that cost something comes with them.
  assert.deepEqual(yaws(sighted(ways.map(w=>({...w,cost:w.yaw===4.2 || w.yaw===5.8?7:0})),yaw=>dark[yaw])),[0,2.6,5.8]);
  // Next to nothing shows anywhere: all, the best seen first.
  assert.deepEqual(yaws(sighted(ways,yaw=>dark[yaw]/4)),[0,2.6,5.8,1.05,4.2]);
  // Two in sight that lie close together are no choice.
  assert.equal(sighted([{yaw:0,cost:0,high:0},{yaw:.3,cost:1,high:0},{yaw:3,cost:2,high:0}],yaw=>yaw<1?.9:.1).length,3);
});
test('between towers it falls along the street, where the player sees it lie, and not behind a house for want of room',()=>{
  // Towers 11 m from the middle of a street along z, low houses at either end of every way across.
  const b=bench({houses:false}),box=(x0,x1,z0,z1,height)=>b.town.push({id:b.town.length,x:(x0+x1)/2,z:(z0+z1)/2,r:Math.hypot(x1-x0,z1-z0)/2,ring:[[x0,z0],[x1,z0],[x1,z1],[x0,z1]],base:0,height,area:(x1-x0)*(z1-z0),mark:99});
  const r=createRound({length:b.length,minutes:3,random:b.random,emit() {}});b.giant.begin(b.way,r);r.start();r.state='reel';b.giant.reel();
  const {x,z}=b.giant.foot;
  for (const side of [-1,1]) for (const end of [-1,1]) box(...[x+side*11,x+side*40].sort((a,b)=>a-b),...[z+end*16,z+end*90].sort((a,b)=>a-b),120);
  for (const side of [-1,1]) box(...[x+side*24,x+side*60].sort((a,b)=>a-b),z-15,z+15,20);
  const along=yaw=>Math.abs(Math.cos(yaw)),see=yaw=>along(yaw)>.97?.9:.1,ways=b.giant.falls(see);
  assert.ok(choice(ways),JSON.stringify(ways));assert.ok(ways.some(w=>Math.cos(w.yaw)>.97) && ways.some(w=>Math.cos(w.yaw)<-.97));
  // Where it is seen across as well, it keeps off the towers as ever.
  assert.ok(b.giant.falls(()=>.9).every(w=>w.high<=30));
});
test('beaten down before a tower it lays its tail round to the side that is open, and not into the wall',()=>{
  for (const [x0,x1] of [[-60,60],[-6,60],[-60,6]]) {
    const b=bench({houses:false}),inside=()=>b.creature.volumes().filter(v=>/^tail/.test(v.part) && b.top(v.bx,v.bz)>v.by).length;
    b.town.push({id:0,x:(x0+x1)/2,z:-40,r:50,ring:[[x0,-60],[x1,-60],[x1,-20],[x0,-20]],base:0,height:80,area:2000,mark:99});
    const again=b.giant.survey(b.way);while (!again.next().done);
    b.giant.begin(b.way,{state:'walk',s:0});b.run(4,()=>{});b.giant.reel();b.run(6,()=>{});
    let sum=0;for (let k=0;k<20;k++) {b.run(.2,()=>{});sum+=inside();}
    assert.ok(sum/20<=1,`${sum/20} of the 4 parts of its tail in the wall from ${x0} to ${x1}`);
  }
});
test('on a bridge it comes down on the deck, and the deck never runs through it',()=>{
  const b=bench({houses:false,deck:13});
  b.giant.begin(b.way,{state:'walk',s:0});b.run(4,()=>{});b.giant.reel();b.run(6,()=>{});
  assert.ok(Math.abs(b.giant.foot.y+16-14.6-13)<.01,`its feet are at ${b.giant.foot.y}`);
  for (const v of b.creature.volumes()) if (/^(chest|belly)/.test(v.part)) assert.ok(Math.min(v.ay,v.by)-v.r>13-1,`${v.part} is at ${Math.min(v.ay,v.by).toFixed(1)}`);
});
test('circling, it stays out from behind the tower that hides it from the player',()=>{
  for (const wall of [[14,34,50,62],[-34,-10,50,62],[24,50,40,60]]) {
    const b=bench({houses:false,wall}),e=b.eye;b.giant.begin(b.way,{state:'walk',s:0});b.run(2,()=>{});b.giant.leave();b.run(6,()=>{});
    let hidden=0,run=0,longest=0,fast=0;
    for (let k=0;k<240;k++) {
      b.run(.25,()=>{},q=>{fast=Math.max(fast,q.step);});
      const {x,z}=b.giant.at;let shut=false;for (let t=0;t<1;t+=.01) {const u=e.x+(x-e.x)*t,v=e.z+(z-e.z)*t;if (u>wall[0] && u<wall[1] && v>wall[2] && v<wall[3]) shut=true;}
      hidden+=shut;run=shut?run+.25:0;longest=Math.max(longest,run);
    }
    assert.ok(hidden/240<.06 && longest<=1,`${wall}: hidden ${(hidden/2.4).toFixed(0)} % of the time, ${longest} s on end`);
    assert.ok(fast<34,`${wall}: ${fast.toFixed(0)} m/s`);
  }
});
test('with a tower before the place it hangs at, it hangs where the player sees it',()=>{
  for (const wall of [[-6,14,50,62],[-24,8,50,62]]) {
    const b=bench({houses:false,wall}),e=b.eye;b.giant.begin(b.way,{state:'walk',s:0});b.run(2,()=>{});b.giant.act({name:'breath',seconds:6});b.run(5,()=>{});
    const {x,z}=b.giant.at;
    for (let t=0;t<1;t+=.01) {const u=e.x+(x-e.x)*t,v=e.z+(z-e.z)*t;assert.ok(!(u>wall[0] && u<wall[1] && v>wall[2] && v<wall[3]),`${wall}: hidden at ${x.toFixed(0)},${z.toFixed(0)}`);}
  }
});
/** How long it is hidden on end from now on, and its fastest: {worst,fast}. */
function hiddenFor(b,wall,seconds) {
  const e=b.eye;let on=0,worst=0,fast=0,push=0,was=null;
  b.run(seconds,dt=>{
    const {x,z}=b.giant.at;let shut=false;for (let t=0;t<1;t+=.01) {const u=e.x+(x-e.x)*t,v=e.z+(z-e.z)*t;if (u>wall[0] && u<wall[1] && v>wall[2] && v<wall[3]) shut=true;}
    on=shut?on+dt:0;worst=Math.max(worst,on);
  },q=>{fast=Math.max(fast,q.step);if (was!==null) push=Math.max(push,Math.abs(q.step-was)*60);was=q.step;});
  return {worst,fast,push};
}
test('in its dive it passes the helicopter and never goes through it, where that flies on meanwhile or is thrown aside',()=>{
  // metres it moves, which way, and when that begins: seconds into the dive
  for (const [d,turn,begins] of [[0,0,0],[14,90,3],[14,-90,3],[14,180,4],[45,-90,.3],[45,180,.3],[90,30,.3]]) {
    const b=bench({houses:false}),from={x:b.eye.x,z:b.eye.z};let z=b.eye.z,t=0,near=99,fast=0;Object.defineProperty(b.eye,'z',{get:()=>z,set() {}});
    b.giant.begin(b.way,{state:'walk',s:0});b.run(2,()=>{});b.giant.act({name:'charge',seconds:6});
    const each=dt=>{t+=dt;const k=Math.min(1,Math.max(0,(t-begins)/Math.max(1.6,d/16))),s=k*k*(3-2*k)*d;b.eye.x=from.x+Math.sin(turn/57.3)*s;z=from.z+Math.cos(turn/57.3)*s;near=Math.min(near,roomTo(b.creature.volumes(),b.eye));},look=q=>{fast=Math.max(fast,q.step);};
    b.run(6.1,each,look);b.giant.leave();b.run(2.5,each,look);
    assert.ok(near>6,`${near.toFixed(1)} m from the eye when that moves ${d} m (${turn}) after ${begins} s`);
    assert.ok(fast<90,`${fast.toFixed(0)} m/s`);
  }
});
test('among houses, over them and under their roofs, no wing and no tail of it strikes the helicopter as it dives past',()=>{
  for (const [seed,ex,ey] of [[3,14,26],[3,-20,44],[1,14,26],[6,4,34],[5,0,60]]) {
    const b=bench({seed}),e0={x:ex,y:ey},seconds=4.6+seed*.35;let z=0,base=null,t=0,near=99;
    Object.defineProperty(b.eye,'z',{get:()=>z,set(v) {if (base===null) z=v;}});Object.assign(b.eye,e0);
    b.giant.begin(b.way,{state:'walk',s:120});b.giant.act({name:'roar',seconds:2});b.run(2,()=>{});b.giant.leave();b.run(6+seed*.7,()=>{});base=z;
    b.giant.act({name:'charge',seconds});
    const go=dt=>{t+=dt;b.eye.x=e0.x+1.2*Math.sin(t*.9);b.eye.y=e0.y+Math.sin(t*1.3);near=Math.min(near,roomTo(b.creature.volumes(),b.eye));};
    b.run(seconds+.02,go);b.giant.leave();b.run(2.4,go);
    assert.ok(near>7.5,`seed ${seed}, eye ${ex},${ey}: ${near.toFixed(1)} m`);
  }
});
test('a wing it has spread does not sweep over the helicopter as it turns away from it after its dive',()=>{
  // Dives begun at other parts of a wing beat: with both wings kept out these came within 6 to 7 m here, and within 2 m in Chicago.
  for (const n of [85,95,1,15,108,52]) {
    const r=k=>{const v=Math.sin((n+1)*12.9898*k)*43758.5453;return v-Math.floor(v);},b=bench({seed:1+n%9,houses:n%3!==0}),e0={x:-22+44*r(1),y:28+30*r(2)},seconds=5+3*r(5);let z=0,base=null,t=0,near=99;
    Object.defineProperty(b.eye,'z',{get:()=>z,set(v) {if (base===null) z=v;}});Object.assign(b.eye,e0);
    b.giant.begin(b.way,{state:'walk',s:60+220*r(3)});b.run(1,()=>{});b.run(5+3*r(4),()=>{});base=z;b.giant.act({name:'charge',seconds});
    const go=dt=>{t+=dt;b.eye.x=e0.x+1.2*Math.sin(t*.9);b.eye.y=e0.y+Math.sin(t*1.3);near=Math.min(near,roomTo(b.creature.volumes().filter(v=>/^(wing|arm)/.test(v.part)),b.eye));};
    b.run(seconds+.02,go);b.giant.leave();b.run(1.2,go);
    assert.ok(near>9,`dive ${n}: ${near.toFixed(1)} m`);
  }
});
test('where the map has no ground it neither sinks away as it falls nor climbs as it flies',()=>{
  // In Chicago it came down over such a place, and sank 9.6 m with every picture.
  for (const hole of [(x,z)=>Math.abs(x)>8,(x,z)=>Math.hypot(x,z-120)<70,()=>true]) {
    const b=bench({houses:false,hole}),round={state:'walk',s:100};let low=99,high=0;
    b.giant.begin(b.way,round);b.run(6,()=>{},()=>{high=Math.max(high,b.giant.at.y);});
    round.state='reel';b.giant.reel();b.run(5,()=>{});b.giant.topple(1.2);b.run(7,()=>{},()=>{low=Math.min(low,b.giant.at.y);});
    assert.ok(high<80,`flies ${high.toFixed(0)} m up`);assert.ok(low>-16,`lies ${low.toFixed(0)} m up`);
  }
});
test('whatever it is about, a helicopter on its way to another place does not fly through it',()=>{
  for (const name of ['','hurl','breath','lunge','roar']) for (const meets of [1.2,3,5]) for (const from of [[0,-1],[1,0],[-1,.3]]) {
    const b=bench({houses:false});let z=b.eye.z,t=0,near=99,fast=0,to=null;Object.defineProperty(b.eye,'z',{get:()=>z,set() {}});
    b.giant.begin(b.way,{state:'walk',s:0});b.run(2,()=>{});if (name) b.giant.act({name,seconds:6});
    // Straight at where it is, 22 m/s, from 90 m off, and on beyond that.
    b.run(meets+5.6,dt=>{
      t+=dt;if (t<meets) return;
      if (!to) {const q=b.giant.at,l=Math.hypot(...from);to={x:q.x-from[0]/l*90,y:q.y+14,z:q.z-from[1]/l*90,dx:from[0]/l*22,dz:from[1]/l*22};Object.assign(b.eye,{x:to.x,y:to.y});z=to.z;return;}
      b.eye.x+=to.dx*dt;z+=to.dz*dt;if (t>meets+.1) near=Math.min(near,roomTo(b.creature.volumes(),b.eye));
    },q=>{if (t>meets+.1) fast=Math.max(fast,q.step);});
    assert.ok(near>8,`${name || 'circling'}: ${near.toFixed(1)} m from the eye that came from ${from} after ${meets} s`);assert.ok(fast<34,`${name}: ${fast.toFixed(0)} m/s`);
  }
});
test('past the helicopter after its dive it goes out where the player sees it, and comes back there',()=>{
  for (const wall of [[-70,-16,30,70],[24,78,30,70],[-60,-14,60,80],[20,70,60,80],[-50,-20,55,75],[28,58,55,75]]) {
    const b=bench({houses:false,wall});b.giant.begin(b.way,{state:'walk',s:0});b.run(2,()=>{});
    b.giant.act({name:'charge',seconds:6});b.run(6.1,()=>{});b.giant.leave();
    const {worst}=hiddenFor(b,wall,9);assert.ok(worst<.5,`${wall}: hidden for ${worst.toFixed(1)} s on end`);
  }
});
test('on its way out it turns back when a tower comes to stand before it from where the helicopter is now',()=>{
  for (const then of [[-62,-30,60,92],[-70,-42,55,88]]) {
    const wall=[500,501,500,501],b=bench({houses:false,wall});b.giant.begin(b.way,{state:'walk',s:0});b.run(2,()=>{});
    b.giant.act({name:'charge',seconds:6});b.run(6.1,()=>{});b.giant.leave();
    const side=Math.sign(b.giant.at.x-b.eye.x);then.forEach((v,i)=>{wall[i]=i<2 && side>0?-then[1-i]+8:v;});
    const {worst,fast,push}=hiddenFor(b,wall,9);
    assert.ok(worst<2.2,`${wall}: hidden for ${worst.toFixed(1)} s on end`);assert.ok(fast<50 && push<60,`${fast.toFixed(0)} m/s, ${push.toFixed(0)} m/s²`);
  }
});
