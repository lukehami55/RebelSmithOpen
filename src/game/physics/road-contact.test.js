import {test,afterEach} from 'node:test';
import assert from 'node:assert/strict';
import {createCar} from './car.js';
import {gripOf,surfaceOf,weather} from './surfaces.js';

const clear=()=>Object.assign(weather,{snow:0,ice:0,wet:0});
afterEach(clear);
const road=(surface='road',wear=0,onDeck=false)=>()=>({y:0,nx:0,ny:1,nz:0,surface,wear,onDeck});
function approach() {
  clear();
  const car=createCar(),flat=road();
  car.place(0,0,0,flat);
  for (let i=0;i<600 && car.state.forward<17;i++) car.step({throttle:1},flat);
  assert.ok(car.state.forward>=17);
  return car;
}
function braking(surface,conditions) {
  const car=approach(),s=car.state,start=s.z;
  Object.assign(weather,conditions);
  for (let i=0;i<2400 && s.forward>.2;i++) car.step({throttle:-1},surface);
  assert.ok(s.forward<=.2 && Math.abs(s.x)<.3);
  return s.z-start;
}

test('stopping distance increases from clear through wet and snowy asphalt to ice',t=>{
  assert.equal(surfaceOf('ice').grip,.14);
  const dry=braking(road(),{}),wet=braking(road(),{wet:1}),snow=braking(road(),{snow:1}),ice=braking(road('ice'),{ice:1});
  t.diagnostic(JSON.stringify({dry,wet,snow,ice}));
  assert.ok(dry<wet && wet<snow && snow<ice);
  Object.assign(weather,{snow:1,ice:1});
  const plowed=gripOf('road');
  weather.wet=1;
  assert.equal(gripOf('road'),plowed);
});

test('an ice patch affects only wheels on it and steering returns on asphalt',()=>{
  const car=approach(),s=car.state,z0=s.z;
  const patch=(x,z)=>road(z>z0+3 && z<z0+17?'ice':'road')();
  let mixed=false,all=false;
  for (let i=0;i<240;i++) {
    car.step({steer:.16},patch);
    const count=s.wheels.filter(w=>w.surface==='ice').length;
    if (count>0 && count<4) mixed=true;
    if (count===4) all=true;
    assert.ok(s.upY>.97 && Number.isFinite(s.speed));
  }
  assert.ok(mixed && all && s.x<-.5 && s.wheels.every(w=>w.surface==='road'));
});

test('a worn surface excites the suspension without transmitting ground wear through a deck',()=>{
  function vibration(wear,deck) {
    const car=approach(),surface=road('road',wear,deck);
    let peak=0;
    for (let i=0;i<120;i++) {
      car.step({},surface);
      peak=Math.max(peak,Math.abs(car.state.vy));
    }
    assert.ok(car.state.wheels.every(w=>w.wear===(deck?0:wear)));
    return peak;
  }
  const fresh=vibration(0,false),aged=vibration(1,false);
  assert.ok(aged>fresh && aged<.25);
  assert.equal(vibration(1,true),fresh);
  assert.equal(vibration(1,false),aged);
  weather.wet=1;
  assert.ok(gripOf('road',1)<gripOf('road',0));
});
