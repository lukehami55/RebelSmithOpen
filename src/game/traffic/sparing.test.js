// What drivers are spared looking at: the answer has to be the one they would have got by looking.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createLaneIndex} from './lanes.js';
import {heal} from './heal.js';
import {indexCars,sideZip} from './driver.js';
import {createGuard} from './guard.js';
import {SPECS} from '../vehicles/specs.js';
import {rng} from '../../core/rng.js';

const line=(a,b,n=12)=>Array.from({length:n+1},(_,k)=>[a[0]+(b[0]-a[0])*k/n,0,a[1]+(b[1]-a[1])*k/n]);
/** Streets of a few pieces, some with a lane beside them that stops short of the end. */
function streets(R,at,n=8) {
  const lanes=[];
  for (let k=0;k<n;k++) {
    const z=k*40,cuts=[0,60+R()*60,190+R()*60,330+R()*60,460];
    for (let i=0;i<4;i++) lanes.push({id:`${at}s${k}.${i}`,edge:`e${k}.${i}`,cls:'secondary',points:line([cuts[i],z],[cuts[i+1],z]),speed:14,width:3.4,next:i<3?[`${at}s${k}.${i+1}`]:[]});
    if (R()<.6) {const i=1+Math.floor(R()*2);lanes.push({id:`${at}d${k}`,edge:`x${k}`,cls:'secondary',points:line([cuts[i]-80,z+3.4],[cuts[i]+15+R()*30,z+3.4]),speed:14,width:3.4,next:[]});}
  }
  return lanes;
}

test('a driver who does not look for a lane joining from the side is one who would have found none',()=>{
  const R=rng(11),index=createLaneIndex(),network={lanes:streets(R,''),version:1};
  let id=0,found=0,spared=0,looked=0;
  for (let round=0;round<12;round++) {
    // Some lanes go and come back between the looks.
    const all=network.all ??=network.lanes;
    network.lanes=round%3?all.filter(()=>R()<.9):all;network.version++;
    index.refresh(network);heal(index);
    const cars=[],lanes=[...index.list,...index.gaps.map(g=>g[1]).filter(Boolean)];
    for (const lane of lanes) for (let s=R()*20;s<lane.length;s+=9+R()*22) cars.push({id:++id,lane,next:lane.nextLanes[0] ?? null,s,v:R()*12,len:4.6,a:0,mode:'drive',stuck:0});
    indexCars(cars);
    for (const car of cars) {
      const full=sideZip(car),quick=sideZip(car,index);
      assert.deepEqual(quick && [quick.gap,quick.v,quick.who.id],full && [full.gap,full.v,full.who.id]);
      if (full) found++;
      if (car.lane.alone && car.lane.aloneAt===index.rebuilt) spared++;
      looked++;
    }
  }
  assert.ok(found>40,`${found} close up beside one another`);
  assert.ok(spared>looked*.3,`${spared} of ${looked} spared`);
});

test('whom the box round a path rules out the path does not meet',()=>{
  const R=rng(4),index=createLaneIndex();
  index.refresh({lanes:[{id:'a',points:line([0,0],[40,8]),speed:12,width:3.4,next:['b']},{id:'b',points:line([40,8],[70,60]),speed:12,width:3.4,next:[]}]});
  const guard=createGuard(index,{}),types=Object.keys(SPECS),make=()=>{const spec=SPECS[types[Math.floor(R()*types.length)]];return {spec,width:spec.width,len:spec.front-spec.end};};
  let meets=0,out=0;
  for (let k=0;k<12000;k++) {
    const a={...make(),lane:index.byId.get('a'),next:index.byId.get('b'),s:R()*40,v:R()*13,y:0,latT:0,pass:R()<.2?R()*6-3:0};
    guard.routeOf(a);
    const b={...make(),x:R()*110-20,z:R()*90-15,y:0,yaw:R()*7},ease=R()<.4?.55:0,quick=guard.meets(a,b,ease),box=a.routeOf;
    a.routeOf=null;
    assert.equal(quick,guard.meets(a,b,ease));
    if (quick<Infinity) meets++;
    if (b.x<box.x0-9 || b.x>box.x1+9 || b.z<box.z0-9 || b.z>box.z1+9) out++;
  }
  assert.ok(meets>150 && out>1000,`${meets} met, ${out} far off`);
});

test('who is looked for only in the squares near the path is found as before',()=>{
  const R=rng(8),index=createLaneIndex();
  index.refresh({lanes:[{id:'a',points:line([-40,-30],[30,20]),speed:12,width:3.4,next:['b']},{id:'b',points:line([30,20],[50,90]),speed:12,width:3.4,next:[]},{id:'c',points:line([60,0],[-60,14]),speed:12,width:3.4,next:[]}]});
  const guard=createGuard(index,{}),types=Object.keys(SPECS),lanes=index.list;
  let met=0,none=0;
  for (let k=0;k<700;k++) {
    const crowd=Array.from({length:14},(_,id)=>{
      const spec=SPECS[types[Math.floor(R()*types.length)]],lane=lanes[Math.floor(R()*3)],s=R()*lane.length,p=index.at(lane,s,{});
      return {id,spec,width:spec.width,len:spec.front-spec.end,lane,next:lane.nextLanes[0] ?? null,s,v:R()*11,mode:'drive',x:p.x+R()*4-2,y:0,z:p.z+R()*4-2,yaw:Math.atan2(p.dx,p.dz)+R()*.3,latT:0,yields:0};
    });
    for (const c of crowd) guard.routeOf(c);
    guard.sort(crowd);
    const quick=crowd.map(c=>{c.yields=0;const f=guard.crowdFor(c,null);return [f?.gap,f?.v,f?.what.id,c.yields];});
    // Boxes without end: every square about it, everybody in them.
    for (const c of crowd) Object.assign(c.routeOf,{x0:-1e9,x1:1e9,z0:-1e9,z1:1e9});
    const all=crowd.map(c=>{c.yields=0;const f=guard.crowdFor(c,null);return [f?.gap,f?.v,f?.what.id,c.yields];});
    assert.deepEqual(quick,all);
    for (const f of quick) if (f[2]===undefined) none++;else met++;
  }
  assert.ok(met>300 && none>300,`${met} met, ${none} not`);
});
