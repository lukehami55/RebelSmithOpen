import test from 'node:test';
import assert from 'node:assert/strict';
import {createPursuit} from './pursuit.js';
import {routeFrom} from './route.js';
import {readShot} from '../shot.js';

const route={length:2000,at:s=>({x:0,z:s,dx:0,dz:1,width:9})};
const chase=options=>createPursuit({route,random:()=>.45,...options});

test('the truck passes slower traffic, takes a hit, regains its heading, and can be stopped',()=>{
  const impacts=[],game=chase({emit:(event,data)=>{if (event==='ram') impacts.push(data);}}),{truck}=game;
  assert.equal(game.focus,null);
  assert.ok(truck.speed>0);
  game.update(1);
  assert.ok(truck.s>10 && game.focus && game.focus.s>=0);
  game.update(3.7);
  const passing=game.cars.find(c=>c.kind==='civilian' && Math.abs(c.s-truck.s)<2);
  assert.ok(passing.yielding && passing.side-truck.side>2.2 && passing.speed<passing.cruise);
  assert.equal(game.cars.filter(c=>c.kind==='police').length,2);
  const speed=truck.speed;
  for (let i=0;i<120 && game.health===100;i++) game.update(.05);
  game.update(.1);
  assert.equal(game.health,100-impacts[0].damage);
  assert.ok(impacts[0].strength>0 && impacts[0].strength<=1);
  assert.ok(Math.abs(truck.yaw)>.3 && truck.speed<speed && truck.recovery>0);
  game.update(2.5);
  assert.ok(truck.recovery===0 && Math.abs(truck.slip)<.01 && truck.speed>=speed-.2);
  game.update(55);
  assert.ok(new Set(impacts.map(e=>e.damage)).size>1);
  assert.equal(game.health,0);
  assert.equal(game.result,'lost');
  const stop=game.progress;
  assert.ok(stop<1);
  assert.equal(game.throwStrip(),false);
  game.update(3);
  assert.equal(game.progress,stop);
});

test('a tracked throw flies, unfolds on the road, disables one officer and sends the wreck into scenery',()=>{
  const wall={kind:'wall'},events=[];
  const game=chase({ground:()=>6,obstacle:x=>Math.abs(x)>5?wall:null,emit:(type,e)=>events.push({type,...e})});
  game.update(2.4);
  const car=game.focus;
  assert.ok(game.throwStrip(readShot('{"type":"shot","x":0.5,"y":0.45,"speed":12}')));
  game.update(.25);
  const [strip]=game.strips;
  assert.ok(!strip.deployed && strip.y>6.5 && strip.z<game.truck.z);
  game.update(.45);
  assert.ok(strip.deployed && strip.width>3 && strip.y<6.1);
  game.update(1.85);
  assert.equal(game.score,1);
  assert.deepEqual(game.stats,{throws:1,hits:1,civilians:0,streak:1});
  assert.ok(car.wreck && car.crashed && game.focus!==car);
  assert.equal(game.strips.length,0);
  const action=events.filter(e=>e.type!=='horn');
  assert.deepEqual(action.map(e=>e.type),['throw','deploy','spike','roll','crash','strike']);
  assert.equal(action[4].hit,wall);
  assert.ok(action[4].speed>12);
  game.update(2);
  assert.equal(events.filter(e=>e.type==='landing').length,1);
  assert.ok(car.settled && car.lift===0 && Math.abs(car.roll)>=2*Math.PI);
});

test('a passing civilian can hit a strip and skid without adding a cruiser to the score',()=>{
  const hits=[],game=chase({emit:(type,e)=>{if (type==='spike') hits.push(e.car);}});
  game.update(5.1);
  const civilian=game.cars.find(c=>c.kind==='civilian' && c.s<game.truck.s);
  assert.ok(civilian && !civilian.wreck);
  game.throwStrip({x:.1});
  game.update(1.5);
  assert.deepEqual(hits,[civilian]);
  assert.ok(civilian.wreck && Math.abs(civilian.yaw)>.5);
  assert.equal(game.score,0);
  assert.deepEqual(game.stats,{throws:1,hits:0,civilians:1,streak:0});
  assert.ok(!game.focus.wreck);
});

test('a wide throw can miss, and every throw is a strip however close together they come',()=>{
  const game=chase();
  game.update(4);
  game.throwStrip({x:0,y:.5,speed:12});
  assert.ok(game.strips[0].end.x<game.focus.x-2);
  game.update(2);
  assert.equal(game.score,0);
  for (let i=0;i<10;i++) {
    const n=game.strips.length;
    assert.ok(game.throwStrip({x:.3}) && game.throwStrip({x:.7}));
    assert.equal(game.strips.length,n+2);
    game.update(i%2?1/60:.4);
  }
  assert.equal(game.stats.throws,21);
  game.update(10);
  assert.equal(game.strips.length,0);
});

test('automatic aiming and driving finish a winding route with bounded traffic and road offsets',()=>{
  const turns=routeFrom([[0,0],[0,180],[220,180],[220,490],[500,490]].map(([x,z])=>({x,z,width:8})));
  const game=chase({route:turns,ground:(x,z)=>.05*z});
  let last=-10;
  for (let i=0;i<1000 && !game.result;i++) {
    game.update(.1);
    if (game.focus && i-last>=30) {game.throwStrip();last=i;}
    const {truck,cars}=game,p=turns.at(truck.s);
    assert.ok(cars.filter(c=>c.kind==='police' && c.variant!=='motorcycle' && !c.wreck).length<=2);
    assert.ok(cars.length<18);
    assert.ok(Math.hypot(truck.x-p.x,truck.z-p.z)<p.width/2-1);
    assert.equal(truck.y,.05*truck.z);
    if (Math.abs(truck.s-180)<2) assert.ok(truck.speed<13);
  }
  assert.ok(game.score>0);
  assert.equal(game.result,'won');
  assert.equal(game.progress,1);
  assert.ok(game.finale && game.intensity===1 && !game.ready);
});

test('a sprint leaves time to react after the rolling intro, but can be lost without throwing',()=>{
  const short={...route,length:200},idle=chase({route:short}),player=chase({route:short});
  idle.update(4);
  assert.equal(idle.health,100);
  idle.update(10);
  assert.equal(idle.result,'lost');
  player.update(2.2);
  for (let i=0;i<900 && !player.result;i++) {
    const gap=player.truck.s-player.focus?.s;
    if (gap>12 && gap<20 && player.ready) player.throwStrip();
    player.update(1/60);
  }
  assert.equal(player.result,'won');
  assert.ok(player.stats.streak>=2 && player.stats.streak<=player.stats.hits);
});

test('the pursuit cycles through distinct vehicle types and builds to maximum intensity',()=>{
  const game=chase(),types=new Set();
  let low=1,high=0;
  for (let i=0,last=0;i<7200 && !game.result;i++) {
    game.update(1/60);
    const units=game.cars.filter(c=>c.kind==='police' && !c.wreck);
    assert.ok(units.filter(c=>c.variant!=='motorcycle').length<=2 && units.length<=4);
    for (const c of units) types.add(c.variant);
    if (!game.finale) {
      low=Math.min(low,game.intensity);
      high=Math.max(high,game.intensity);
    } else assert.equal(game.intensity,1);
    const gap=game.truck.s-game.focus?.s;
    if (gap>13 && gap<20 && i-last>48) {game.throwStrip();last=i;}
  }
  assert.equal(game.result,'won');
  assert.deepEqual(types,new Set(['patrol','suv','interceptor','pickup','unmarked','motorcycle']));
  assert.ok(low>=0 && high-low>.4 && high<1);
});

test('screen placement and velocity affect the landing point independently',()=>{
  function landing(shot) {
    const game=chase();
    game.update(2.4);
    game.throwStrip(shot);
    return game.strips[0];
  }
  const centre=landing({}),left=landing({x:.2}),fast=landing({speed:20}),high=landing({y:.9});
  assert.ok(left.side>centre.side && left.s===centre.s);
  assert.ok(fast.s<centre.s && fast.side===centre.side);
  assert.ok(high.flight>centre.flight);
});
