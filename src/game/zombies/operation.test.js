import test from 'node:test';
import assert from 'node:assert/strict';
import {locateSites,createOperation,advanceOperation,available,validOperation,linked,distance} from './operation.js';
import {survivor} from './arsenal.js';
import {createSurvival} from './survival.js';
import {createSession} from './session.js';

const origin={x:0,y:0,z:0,yaw:0};
const ground={groundAt:()=>({y:0,ny:1}),colliders:()=>[],raycast:()=>null};
const sites=locateSites(ground,origin);
const [a,b,x]=sites.map(p=>({...p,x:p.x+2,help:true}));
const terrain={visible:()=>true,spawn:()=>null,move(){},sites:()=>sites};
const fresh=()=>({operation:createOperation(sites),players:[survivor(),survivor()],over:false});

test('placement follows roads and rejects water, covered pickups and blocked paths',()=>{
  const network={lanes:[{points:[[4,0,0],[4,0,170]]}]};
  const route=locateSites({...ground,network},origin);
  assert.equal(route[0].x,4);
  for(let i=1;i<route.length;i++) assert.ok(distance(route[i],route[i-1])>17);
  for (const invalid of [{surface:'water'},{provisional:true},{ny:.2},{y:2}])
    assert.equal(locateSites({...ground,groundAt:()=>({...ground.groundAt(),...invalid})},origin),null);
  assert.equal(locateSites({...ground,raycast:()=>({})},origin),null);
  const wall={type:'cylinder',x:0,z:0,r:5,y0:0,y1:2};
  assert.equal(locateSites({...ground,colliders:()=>[wall]},origin),null);
});

test('interrupted holds reset, split squads can work in parallel and rewards pay once',()=>{
  const s=fresh(),op=s.operation;
  const step=(dt,p,q,visible=()=>true)=>advanceOperation(s,dt,[p,q],visible);
  step(1,a,b);
  step(1,a,b,()=>false);
  assert.deepEqual(op.hold,[0,0,0]);
  step(3,{...a,air:true},b);
  assert.ok(op.depot);
  assert.equal(op.hold[0],0);
  assert.equal(available(op,2),false);
  step(1.2,a,b);
  const partial=op.relay;
  step(12,b,b);
  assert.equal(op.relay,partial);
  step(12,a,b);
  step(12,a,b);
  assert.ok(linked(op) && available(op,2));
  for(const p of s.players) assert.deepEqual([p.points,p.armor,p.refills],[850,75,1]);
  assert.ok(validOperation(op));
  assert.ok(!validOperation({...op,sites:[a,b,{...x,z:NaN}]}));
});

test('both living players have to regroup on the ground, and a restart clears the operation',()=>{
  const host={host:true,send(){}},session=createSession(host,terrain,()=>{});
  session.ready();
  function step(dt,local,remote) {
    host.receive({type:'frame',pose:remote,attempt:1});
    session.update(dt,local);
  }
  step(2,a,b);
  session.pause(true);
  step(12,a,b);
  assert.equal(session.state.operation.depot,false);
  session.pause(false);
  step(12,a,b);
  step(2,x,b);
  step(17,x,b);
  assert.equal(session.state.over,false);
  step(.1,x,{...x,air:true});
  assert.equal(session.state.over,false);
  session.state.players[1].hp=0;
  step(.1,x,x);
  assert.equal(session.state.over,false);
  step(2.6,x,x);
  assert.ok(session.state.operation.won && session.state.over);
  session.retry();
  assert.equal(session.state.operation,null);
  assert.equal(session.player.armor,0);
});

test('depot armor absorbs successive hits before health and solo extraction works',()=>{
  const run=createSurvival(1,{...terrain,spawn:()=>({...origin,z:1})});
  run.tick(.1,[origin]);
  run.state.players[0].armor=40;
  for(let i=0;i<152;i++) run.tick(.05,[origin]);
  const p=run.state.players[0];
  assert.equal(p.armor,0);
  assert.equal(p.hp,88);
  const solo=createSurvival(1,terrain);
  solo.tick(13,[a]);solo.tick(3,[b]);solo.tick(18,[x]);
  assert.ok(solo.state.operation.won);
});
test('both clients stay in the fight after a down at pickup, then extract together',()=>{
  const h={host:true,send:m=>g.receive(structuredClone(m))},g={host:false,send:m=>h.receive(structuredClone(m))};
  const host=createSession(h,terrain,()=>{}),guest=createSession(g,terrain,()=>{});
  host.ready();guest.ready();
  const frames=(n,local,remote)=>{
    for(let i=0;i<n;i++) {guest.update(.05,remote);host.update(.05,local);}
    assert.deepEqual(guest.state,host.state);
  };
  frames(275,a,b);
  const flank={...x,x:x.x-6};
  frames(330,x,flank);
  assert.ok(host.state.operation.called);
  host.state.players[1].hp=0;
  frames(100,x,flank);
  assert.equal(host.state.operation.flight,16);
  assert.equal(host.state.over,false);
  frames(60,flank,flank);
  assert.ok(guest.state.operation.won);
  host.retry();
  frames(3,origin,origin);
  assert.equal(guest.state.operation.called,false);
  assert.equal(host.player.points,0);
});
