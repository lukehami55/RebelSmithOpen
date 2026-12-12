import test from 'node:test';
import assert from 'node:assert/strict';
import {prepareTumble,trip,tumble,support} from './tumble.js';
import {ignition} from './impacts.js';
import {createHighlight,createPlayback} from './highlight.js';
import {createPursuit} from './pursuit.js';

const wreck=(speed=30)=>({kind:'police',variant:'patrol',speed,x:0,y:0,z:0,vx:3,vz:speed,
  yaw:0,pitch:.03,roll:.12,spin:3,side:1,wreck:true,wreckTime:.3});

test('civilian and low-speed wrecks stay down, while a hard collision can trip an ordinary skid',()=>{
  for (const car of [{...wreck(),kind:'civilian'},wreck(11)]) {
    prepareTumble(car,.2,true);
    trip(car,assert.fail,28);
    assert.ok(!car.tumbling);
  }
  const car=wreck();
  prepareTumble(car,.85,false);
  trip(car,assert.fail);
  let count=0;
  for (let i=0;i<3;i++) trip(car,()=>count++,27);
  assert.equal(count,1);
  assert.ok(car.tumbling);
});

test('single, inverted and double rolls clear the road and lose energy after one landing',()=>{
  for (const [variation,turns] of [[.5,2],[.9,3],[.1,4]]) for (const hz of [60,120]) {
    const car=wreck(34),events=[];
    const emit=type=>events.push(type);
    prepareTumble(car,variation,true);
    trip(car,emit);
    let peak=0,rebound=0;
    for (let i=0;i<3*hz;i++) {
      tumble(car,1/hz,0,emit);
      assert.ok(car.lift+.0001>=support(car));
      if (car.landed) rebound=Math.max(rebound,car.lift);
      else peak=Math.max(peak,car.lift);
    }
    assert.deepEqual(events,['roll','landing']);
    assert.ok(peak>2 && rebound>0 && rebound<peak);
    assert.ok(car.settled && !car.lift && car.speed<34);
    assert.equal(car.roll,turns*Math.PI);
  }
});

test('the fireball follows the rotation and a replay reproduces the airborne burst and landing once',()=>{
  const car=wreck(),rec=createHighlight(),game={truck:{...wreck(),kind:'truck'},cars:[car],strips:[],health:100};
  for (let i=0;i<30;i++) rec.record(1/60,game);
  prepareTumble(car,.5,true);
  trip(car,rec.mark);
  assert.equal(ignition(car,25,()=>0),false);
  let bursts=0;
  for (let i=0;i<180;i++) {
    car.wreckTime+=1/60;
    tumble(car,1/60,0,rec.mark);
    if (ignition(car)) {
      assert.ok(car.lift>1 && car.roll>Math.PI);
      bursts++;rec.mark('explosion',{car,speed:car.speed});
    }
    rec.record(1/60,game);
  }
  assert.equal(bursts,1);
  const playback=createPlayback(rec.clip),events=[];
  let frame;
  do {
    frame=playback.step(1/60,({car})=>{assert.ok(car.lift>1);events.push('boom');},()=>events.push('landing'));
  } while (!frame.done);
  assert.deepEqual(events,['boom','landing']);
  assert.equal(frame.focus.roll,2*Math.PI);
});

test('a finish-line roll completes without changing the result, score, or other drivers',()=>{
  const route={length:200,at:s=>({x:0,z:s,width:9,dx:0,dz:1})};
  const game=createPursuit({route,random:()=>.5});
  game.truck.s=199.95;
  const car={...wreck(),z:173,s:173};
  prepareTumble(car,.5,true);
  game.cars.push(car);
  game.update(1/60);
  assert.equal(game.result,'won');
  assert.equal(game.airborne,car);
  const other={...car,kind:'civilian',wreck:false};
  game.cars.push(other);
  const end=JSON.stringify([game.truck,game.stats,game.score,game.health,other]);
  game.settleWrecks(2.5);
  assert.ok(car.landed && !game.airborne);
  assert.equal(game.result,'won');
  assert.equal(JSON.stringify([game.truck,game.stats,game.score,game.health,other]),end);
});

test('long rolls resist early ignition even when struck again, then burn on descent or landing',()=>{
  for (const variation of [.21,.34]) {
    const car=wreck(34);
    prepareTumble(car,variation,true);
    trip(car,()=>{});
    let at;
    for (let i=0;i<160;i++) {
      car.wreckTime+=1/60;
      tumble(car,1/60,0,()=>{});
      if (ignition(car,35,()=>0)) {
        assert.equal(at,undefined);
        at={roll:car.roll,landed:Boolean(car.landed)};
      }
    }
    assert.ok(at.roll>Math.PI*3.5);
    assert.equal(at.landed,variation===.34);
    assert.ok(car.landed);
  }
});
