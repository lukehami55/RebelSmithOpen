import test from 'node:test';
import assert from 'node:assert/strict';
import {createSurvival,MAX_ACTIVE} from './survival.js';
import {createSession} from './session.js';
import {zombieTerrain} from './terrain.js';
import {buy,survivor} from './arsenal.js';
import {validCode,makeCode} from '../room.js';

const a={x:0,y:0,z:0,yaw:0},b={...a,x:2};
const terrain={spawn:()=>({...a,x:20}),move(e,others,dt){e.x+=Math.sin(e.yaw)*dt*.1;},visible:()=>true};
function step(run,seconds,poses=[a]) {
  for (let i=0;i<seconds*20;i++) run.tick(.05,poses);
}

test('round quota, points and restock are applied once, even for duplicate hits',()=>{
  const run=createSurvival(1,terrain),s=run.state;
  step(run,13);
  assert.equal(s.enemies.length,6);
  for (const e of s.enemies) for(let i=0;i<3;i++) run.hit(0,e.id);
  assert.equal(s.round,2);
  assert.equal(s.players[0].kills,6);
  assert.equal(s.players[0].points,660);
  assert.equal(s.players[0].refills,1);
  assert.equal(run.buy(0,1),true);
  assert.equal(s.players[0].points,10);
  step(run,9);
  assert.equal(s.left,9);
  assert.ok(s.enemies.every(e=>e.id>6));
  s.round=100;s.left=500;
  step(run,30);
  assert.equal(s.enemies.length,MAX_ACTIVE);
});

test('Arc chains, Nova has an area effect, and upgrades stay with the equipped gun',()=>{
  for (const [item,kills] of [[1,3],[2,6]]) {
    const run=createSurvival(1,terrain),p=run.state.players[0];
    step(run,13);
    assert.equal(run.buy(0,item),false);
    p.points=5000;
    assert.ok(run.buy(0,item));
    assert.ok(run.buy(0,3));
    assert.ok(run.buy(0,0));
    assert.ok(run.buy(0,item));
    assert.equal(p.levels[item],2);
    assert.equal(p.levels[0],1);
    run.hit(0,1);
    assert.equal(p.kills,kills);
  }
  const p=survivor();p.points=2000;
  assert.ok(buy(p,4));assert.equal(p.hp,150);
  assert.ok(!buy(p,4));assert.ok(!buy(p,-1));
  assert.ok(buy(p,5));assert.equal(p.refills,1);
  assert.equal(p.points,900);
});

test('nearest survivor goes down, interrupted revives reset, a wipe ends the run',()=>{
  const run=createSurvival(2,{...terrain,spawn:()=>a,move(){}}),s=run.state;
  step(run,10,[a,b]);
  assert.equal(s.players[0].hp,0);assert.equal(s.over,false);
  step(run,1,[a,{...b,help:true}]);
  assert.ok(s.players[0].revive>0);
  step(run,1,[a,{...b,help:true,x:5}]);
  assert.equal(s.players[0].revive,0);
  step(run,2.6,[a,{...b,help:true}]);
  assert.ok(s.players[0].hp>0);
  assert.equal(s.players[1].points,150);
  step(run,6,[a,a]);
  assert.equal(s.over,true);
  const final=structuredClone(s);
  run.hit(1,1);step(run,10,[a,b]);assert.deepEqual(s,final);
});

test('world collision prevents spawning in water and moving through a wall',()=>{
  const wall={ring:[[-3,.38],[3,.38],[3,.5],[-3,.5]],y0:0,y1:5};
  const world={groundAt:()=>({y:0,surface:'water'}),colliders:()=>[wall],raycast:()=>true};
  const t=zombieTerrain(world),e={...a,id:3,speed:3,phase:0};
  assert.equal(t.spawn(a,[a],Math.random),null);
  world.groundAt=()=>({y:0});
  t.move(e,[e],.1);assert.ok(e.z<.08);
  assert.equal(t.visible(a,b),false);
});

test('two peers wait for readiness, mirror rounds, hits and purchases, pause and restart together',()=>{
  for(let i=0;i<100;i++) assert.ok(validCode(makeCode()));
  assert.ok(!validCode('000000'));
  const h={host:true,send:m=>g.receive(structuredClone(m))},g={host:false,send:m=>h.receive(structuredClone(m))};
  let resets=0;
  const host=createSession(h,terrain,()=>resets++),guest=createSession(g,terrain,()=>resets++);
  const frames=n=>{for(let i=0;i<n;i++){guest.update(.05,b);host.update(.05,a);}};
  host.ready();frames(160);assert.equal(host.state.delay,6);
  guest.ready();frames(160);assert.deepEqual(host.state,guest.state);
  const {id}=guest.state.enemies[0];
  guest.hit(id);guest.hit(id);frames(1);
  assert.equal(host.state.players[1].kills,1);
  assert.equal(guest.player.kills,1);
  host.state.players[1].points=700;
  guest.buy(1);frames(1);assert.equal(guest.player.gun,1);
  assert.deepEqual(host.state,guest.state);
  guest.pause(true);const old=structuredClone(host.state);frames(50);
  assert.deepEqual(old,host.state);
  guest.pause(false);
  host.state.over=true;frames(1);guest.retry();assert.equal(resets,0);
  host.retry();frames(3);assert.equal(resets,2);
  assert.equal(guest.player.gun,0);assert.deepEqual(host.state,guest.state);
});
