import test from 'node:test';
import assert from 'node:assert/strict';
import {createSurvival,MAX_ACTIVE,POWERS} from './survival.js';
import {createSession} from './session.js';
import {zombieTerrain} from './terrain.js';
import {buy,survivor} from './arsenal.js';
import {validCode,makeCode} from '../room.js';
import {cue} from './soundscape.js';

const a={x:0,y:0,z:0,yaw:0},b={...a,x:2};
const terrain={spawn:()=>({...a,x:20}),move(e,others,dt){e.x+=Math.sin(e.yaw)*dt*.1;},visible:()=>true};
function step(run,seconds,poses=[a]) {
  for (let i=0;i<seconds*20;i++) run.tick(.05,poses);
}

test('an incoming swipe commits to one player and can be dodged, blocked or interrupted',()=>{
  for (const action of ['stay','dodge','cover','interrupt']) {
    let clear=true;
    const run=createSurvival(2,{spawn:()=>({...a,z:1}),move(){},visible:()=>clear});
    const {players,enemies}=run.state;
    run.state.delay=.01;
    step(run,.15,[a,b]);
    assert.equal(enemies[0].victim,0);
    assert.equal(players[0].hp,100);
    if (action==='interrupt') run.hit(1,enemies[0].id);
    if (action==='cover') clear=false;
    step(run,.45,[action==='dodge'?{...a,z:-2}:a,a]);
    assert.equal(players[0].hp,action==='stay'?74:100,action);
    assert.equal(players[1].hp,100);
  }
});

test('the host preserves the 20 Hz budget across uneven render frames and skips catch-up bursts',()=>{
  for (const fps of [30,47,60,144]) {
    const sent=[];
    const host=createSession({host:true,send:m=>sent.push(m)},terrain);
    host.ready();
    for(let i=0;i<fps*5;i++) host.update(1/fps,a);
    assert.ok(Math.abs(sent.length-100)<=1);
    const before=sent.length;
    host.update(.6,a);
    assert.equal(sent.length,before+1);
  }
});

test('the spawn search prefers a clear approach outside both players’ view',()=>{
  const t=zombieTerrain({groundAt:()=>({y:0}),colliders:()=>[],raycast:()=>null});
  const at=t.spawn(a,[a,b],()=>0);
  assert.ok(at.z<0);
});

test('survival sound cues have finite, bounded samples and decay to silence',()=>{
  for (const kind of ['pulse','alarm','groan','snarl','strings','drum','bonus','clear','static','station','impact','fire']) {
    const data=cue(kind,24000);
    assert.ok(data.some(n=>Math.abs(n)>.1));
    assert.ok(data.every(n=>Math.abs(n)<=1));
    assert.ok(Math.abs(data.at(-1))<.01);
  }
});

test('squad bonuses require a living player and an unobstructed approach and expire on the host',()=>{
  let clear=false;
  const run=createSurvival(2,{...terrain,visible:()=>clear}),s=run.state;
  step(run,11,[a,b]);
  for(const e of s.enemies.slice(0,3)) {run.hit(0,e.id);run.hit(0,e.id);}
  assert.equal(s.drops.length,1);
  const item=s.drops[0],p=s.players[1];
  assert.equal(item.kind,0);
  step(run,.15,[a,item]);
  assert.equal(s.powers[0],0);
  clear=true;p.hp=0;
  step(run,.1,[a,item]);
  assert.equal(s.powers[0],0);
  p.hp=74;
  run.tick(.01,[a,item]);
  assert.equal(s.drops.length,0);
  assert.equal(s.powers[0],POWERS[0].seconds);
  run.hit(1,4);run.hit(1,4);
  assert.equal(p.points,220);
  s.delay=35;
  step(run,26,[a,b]);
  assert.equal(s.powers[0],0);
});

test('overdrive multiplies damage and second wind restores both players exactly once',()=>{
  const run=createSurvival(2,terrain),s=run.state;
  step(run,9,[a,b]);
  for(const p of s.players) p.hp=20;
  for (const kind of [1,2]) s.drops.push({...a,id:kind,kind,ttl:5});
  s.drops.push({...a,id:3,kind:0,ttl:.01});
  run.tick(.05,[a,a]);run.tick(.05,[a,a]);
  assert.equal(s.powers[0],0);
  assert.equal(s.drops.length,0);
  for(const p of s.players) {
    assert.equal(p.hp,p.max);
    assert.equal(p.refills,1);
  }
  run.hit(0,1);run.hit(1,2);
  assert.deepEqual(s.players.map(p=>p.kills),[1,1]);
});

test('round three brutes resist stagger and leave a recovery case',()=>{
  const run=createSurvival(1,terrain),s=run.state;
  s.round=3;
  step(run,15);
  const brute=s.enemies.find(e=>e.brute);
  assert.equal(brute.hp,12);
  run.hit(0,brute.id);
  assert.equal(brute.flinch,0);
  for(let i=0;i<11;i++) run.hit(0,brute.id);
  assert.equal(s.players[0].points,410);
  assert.equal(s.drops[0].kind,2);
});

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

test('Red Shift spawns short runner packs and awards both survivors exactly once',()=>{
  const run=createSurvival(2,terrain),s=run.state;
  s.round=5;s.delay=.01;
  step(run,1.8,[a,b]);
  assert.equal(s.enemies.length,6);
  step(run,2,[a,b]);
  assert.ok(s.enemies.length>8);
  assert.ok(s.enemies.every(e=>!e.brute && e.speed>3));
  s.left=1;
  const last=s.enemies[0];
  last.hp=1;
  run.hit(0,last.id);run.hit(0,last.id);
  assert.equal(s.round,6);
  assert.deepEqual(s.players.map(p=>[p.points,p.armor]),[[600,75],[500,75]]);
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
    assert.deepEqual(run.state.enemies[0].burst,{id:1,gun:item,links:item===1?[2,3]:[],ttl:.3});
  }
  const p=survivor();p.points=2000;
  assert.ok(buy(p,4));assert.equal(p.hp,150);
  assert.ok(!buy(p,4));assert.ok(!buy(p,-1));
  assert.ok(buy(p,5));assert.equal(p.refills,1);
  assert.equal(p.points,900);
});

test('a room mirrors the partner pose, selected discharge targets and attack state',()=>{
  const h={host:true,send:m=>g.receive(structuredClone(m))},g={host:false,send:m=>h.receive(structuredClone(m))};
  const host=createSession(h,terrain),guest=createSession(g,terrain);
  const pose={...b,help:false,pitch:.35,reload:.2,aim:true,phase:.47,air:false};
  host.ready();guest.ready();
  for(let i=0;i<200;i++){guest.update(.05,pose);host.update(.05,a);}
  assert.deepEqual(host.remote,pose);
  host.state.players[1].points=700;
  guest.buy(1);guest.hit(1);host.update(.05,a);
  assert.deepEqual(guest.state.enemies[0].burst,{id:1,gun:1,links:[2,3],ttl:.25});
  assert.deepEqual(guest.state,host.state);
  assert.equal(guest.state.drops.length,1);
  guest.update(.05,{...pose,x:20});host.update(.05,a);
  assert.equal(guest.state.drops.length,0);
  assert.equal(guest.state.powers[0],POWERS[0].seconds);
  assert.deepEqual(guest.state,host.state);
  guest.pause(true);
  host.update(.1,a);
  assert.equal(host.state.powers[0],POWERS[0].seconds);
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
