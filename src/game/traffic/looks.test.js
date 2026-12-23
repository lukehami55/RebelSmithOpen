import test from 'node:test';
import assert from 'node:assert/strict';
import {cabsOf,headOf,sway} from '../traffic.js';
import {SPECS} from '../vehicles/fleet.js';

test('a body dives under the brakes, leans out of a turn and settles, at any frame rate',()=>{
  for (const dt of [1/30,1/120]) {
    const car={spec:SPECS.suv,v:9,a:0,roll:0,tilt:0};
    let lean=0;
    for (let t=0;t<2;t+=dt) {sway(car,dt,.32*dt);lean=car.roll;}
    assert.ok(lean>.02 && lean<.053,`lean ${lean}`); // a left turn: the left side rises, one to three degrees
    car.a=-3;
    for (let t=0;t<1.5;t+=dt) sway(car,dt,0);
    assert.ok(car.tilt>.01 && Math.abs(car.roll)<.004);
    car.v=0;car.a=0;
    let least=1;
    for (let t=0;t<3;t+=dt) {sway(car,dt,0);least=Math.min(least,car.tilt);}
    assert.ok(least<-.002 && Math.abs(car.tilt)<.001,`rocks back ${least}, rests ${car.tilt}`);
  }
});

test('day lamps are for the newer cars, low beams for dusk and rain, and a few forget',()=>{
  const cars=Array.from({length:400},(_,i)=>({who:.05+.95*((i*.618034)%1),finish:Math.floor(255*((i*.4142)%1)**2)})),share=(night,rain,level,type='van')=>cars.filter(f=>headOf(SPECS[type],f,night,rain)===level).length/400;
  assert.ok(share(0,0,.35)>.4 && share(0,0,.35)<.75 && share(0,0,1)===0);
  assert.ok(share(0,0,.35,'cuvm')===1 && share(0,0,.35,'sedan')<.5,'a strip on today\'s shapes, few on those of the 2000s');
  assert.ok(share(.5,0,1)>.9 && share(.5,0,1)<1);
  assert.ok(share(0,.7,1)>.9 && share(0,.7,1)<1);
  assert.equal(share(1,0,1),1);
  assert.ok(cars.every(f=>headOf(SPECS.trailer,f,0,0)===0));
});

test('yellow cabs only where most streets are a big city\'s',()=>{
  assert.equal(cabsOf(.1),0);assert.equal(cabsOf(.45),0);assert.ok(cabsOf(.95)>.05);
});
