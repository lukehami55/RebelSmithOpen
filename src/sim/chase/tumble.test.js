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

test('single, inverted and double rolls keep turning across the pavement after the first hit',()=>{
  for (const [variation,turns] of [[.5,2],[.9,3],[.1,4]]) for (const hz of [60,120]) {
    const car=wreck(34),events=[];
    let strike,landing;
    const emit=type=>{
      events.push(type);
      if (type==='strike') strike={speed:car.speed,roll:car.roll};
      if (type==='landing') landing={speed:car.speed,roll:car.roll};
    };
    prepareTumble(car,variation,true);
    trip(car,emit);
    let peak=0,rebound=0;
    for (let i=0;i<4*hz;i++) {
      tumble(car,1/hz,0,emit);
      assert.ok(car.lift+.0001>=support(car));
      if (car.landed) rebound=Math.max(rebound,car.lift);
      else peak=Math.max(peak,car.lift);
    }
    assert.deepEqual(events,['roll','strike','landing']);
    assert.ok(strike.speed<34 && landing.speed<strike.speed);
    assert.ok(landing.roll-strike.roll>1.2);
    assert.ok(peak>1.3 && rebound>0 && rebound<peak);
    assert.ok(car.settled && !car.lift && car.speed<34);
    assert.equal(car.roll,turns*Math.PI);
  }
});

test('extended airtime can add another turn without freezing or reversing the wreck',()=>{
  for (const sign of [-1,1]) {
    const car=wreck(34);
    car.spin*=sign;
    prepareTumble(car,.1,true);
    trip(car,()=>{});
    const planned=car.restAngle;
    for (let i=0;i<300;i++) {
      const before=car.roll;
      tumble(car,1/60,i===25?-5:0,()=>{});
      if (!car.landed) assert.ok((car.roll-before)*sign>=0);
    }
    assert.ok(car.settled && car.landed && (car.roll-planned)*sign>3);
  }
});

test('replay reproduces the first strike, final landing and grounded burst in order, once each',()=>{
  const car=wreck(),rec=createHighlight(),game={truck:{...wreck(),kind:'truck'},cars:[car],strips:[],health:100};
  for (let i=0;i<30;i++) rec.record(1/60,game);
  prepareTumble(car,.5,true);
  trip(car,rec.mark);
  assert.equal(ignition(car,25,()=>0),false);
  let bursts=0;
  for (let i=0;i<180;i++) {
    car.wreckTime+=1/60;
    tumble(car,1/60,0,rec.mark);
    if (ignition(car,0,()=>0)) {
      assert.ok(car.landed && car.lift<=.08 && car.roll>Math.PI);
      bursts++;rec.mark('explosion',{car,speed:car.speed});
    }
    rec.record(1/60,game);
  }
  assert.equal(bursts,1);
  const playback=createPlayback(rec.clip),events=[];
  let frame;
  do {
    frame=playback.step(1/60,({car})=>{assert.ok(car.lift<=.08);events.push('boom');},
      ({strike})=>events.push(strike?'strike':'landing'));
  } while (!frame.done);
  assert.deepEqual(events,['strike','landing','boom']);
  assert.equal(frame.focus.roll,2*Math.PI);
});

test('a long roll finishes even when the truck leaves the initial crash site behind',()=>{
  const route={length:1000,at:s=>({x:0,z:s,width:9,dx:0,dz:1})};
  const game=createPursuit({route,random:()=>.5});
  game.truck.s=200;
  const car={...wreck(),z:54,s:54};
  prepareTumble(car,.21,true);
  trip(car,()=>{});
  game.cars.push(car);
  game.update(3);
  assert.ok(car.landed);
  game.update(5);
  assert.ok(!game.cars.includes(car));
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

test('repeated impacts cannot force a midair blast or reroll a dry wreck',()=>{
  for (const vault of [false,true]) for (const burn of [false,true]) {
    const car=wreck(34);
    prepareTumble(car,.21,true);
    trip(car,()=>{},25,vault);
    let draws=0,bursts=0;
    for (let i=0;i<300;i++) {
      car.wreckTime+=1/60;
      tumble(car,1/60,0,()=>{});
      if (ignition(car,35,()=>{draws++;return burn?0:.99;})) {
        assert.ok(car.landed && car.wreckTime-car.landedAt>=.18 && car.lift<=.08 && car.vy<=0);
        assert.ok(car.roll>Math.PI*4.5);
        bursts++;
      }
    }
    assert.equal(draws,1);
    assert.equal(bursts,Number(burn));
    assert.ok(car.settled);
  }
});
