import test from 'node:test';
import assert from 'node:assert/strict';
import {createCar} from './car.js';
import {specOf} from './classes.js';
import {DRIVEN as TYPES} from '../vehicles/bodies.js';

const flat=()=>({y:0,nx:0,ny:1,nz:0,surface:'road'});
const run=(car,seconds,input,ground,each)=>{for (let i=0;i<seconds*120;i++) {car.step(typeof input==='function'?input(i/120,car.state):input,ground);each?.(car.state);}};

for (const type of TYPES) test(`${type} drives like its class`,()=>{
  const spec=specOf(type),car=createCar(spec);
  car.place(0,0,0,flat);
  run(car,3,{},flat);
  assert.ok(Math.abs(car.state.y-spec.cg)<.03,`rides at ${car.state.y}`);
  assert.equal(car.state.grounded,4);
  let t13=null;
  for (let i=0;i<40*120;i++) {car.step({throttle:1},flat);if (t13===null && car.state.forward>13.4) t13=i/120;}
  assert.ok(t13>2 && t13<14,`0-30 mph ${t13}`);
  const top=car.state.forward;
  assert.ok(top>25 && top<62,`top ${top}`);
  let up=1;
  run(car,2,{throttle:.3,steer:1},flat,s=>{up=Math.min(up,s.upY);});
  assert.ok(up>.9,`stays upright turning at speed ${up}`);
  run(car,14,{throttle:0,brake:1},flat);
  assert.ok(car.state.speed<.3,`stops ${car.state.speed}`);
  run(car,4,{throttle:-1},flat);
  assert.ok(car.state.forward<-1.5,`reverses ${car.state.forward}`);
});

test('a hard fall lands on the deck, not under it',()=>{
  // A deck at 10 m over ground at 0: what is drawn below the hint wins.
  const deck=(x,z,y=Infinity)=>({y:y+.6>=10?10:0,nx:0,ny:1,nz:0,surface:'road'});
  for (const type of [null,...TYPES]) for (const h of [3,12,40,120]) {
    const car=type?createCar(specOf(type)):createCar(),s=car.state;
    car.place(0,0,.3,deck);
    s.y=10+h;s.vx=20;
    let low=Infinity;
    run(car,9,{},deck,()=>{low=Math.min(low,s.y);});
    assert.ok(low>9.6,`${type} from ${h} m sank to ${low}`);
    assert.ok(s.y<12.5,`${type} settles at ${s.y}`);
  }
});

test('under a deck stays under it',()=>{
  const deck=(x,z,y=Infinity)=>({y:y+.6>=5?5:0,nx:0,ny:1,nz:0,surface:'road'}),car=createCar(specOf('truck'));
  car.place(0,0,0,(x,z)=>deck(x,z,0));
  run(car,8,{throttle:1},deck,s=>assert.ok(s.y<2,`y ${s.y}`));
});
