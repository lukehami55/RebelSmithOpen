import test from 'node:test';
import assert from 'node:assert/strict';
import {createCar,slipCurve,STEP} from './car.js';

const flat=(y=0,surface='road')=>()=>({y,nx:0,ny:1,nz:0,surface});
export function run(car,seconds,input,ground,each) {
  for (let i=0;i<seconds*120;i++) {car.step(typeof input==='function'?input(i*STEP,car.state):input,ground);each?.(i*STEP,car.state);}
}

test('rests level at ride height',()=>{
  const car=createCar();
  car.place(0,0,.4,flat());
  run(car,3,{},flat());
  const s=car.state;
  assert.ok(Math.abs(s.y-car.spec.cg)<.02,`cg ${s.y}`);
  assert.ok(s.speed<.02 && s.upY>.9999);
  assert.equal(s.grounded,4);
  assert.ok(Math.abs(car.heading()-.4)<.01);
});

test('0-60 mph, top speed and braking are sporty and bounded',()=>{
  const car=createCar();
  car.place(0,0,0,flat());
  let t60=null;
  run(car,14,{throttle:1},flat(),(t,s)=>{if (t60===null && s.forward>26.82) t60=t;});
  assert.ok(t60>3.2 && t60<5.6,`0-60 ${t60}`);
  run(car,25,{throttle:1},flat());
  const top=car.state.forward;
  assert.ok(top>48 && top<64,`top ${top}`);
  // Stop from 60 mph.
  while (car.state.forward>26.82) car.step({brake:.6},flat());
  const z0=car.state.z;
  let ticks=0;
  while (car.state.forward>.2 && ticks++<1200) car.step({throttle:-1},flat());
  const stop=car.state.z-z0;
  assert.ok(stop>28 && stop<48,`stop ${stop}`);
  assert.ok(Math.abs(car.state.x)<.2,'straight');
});

test('holding reverse brakes, stops, then backs up',()=>{
  const car=createCar();
  car.place(0,0,0,flat());
  run(car,2,{throttle:1},flat());
  run(car,6,{throttle:-1},flat());
  assert.ok(car.state.forward<-5 && car.state.forward>-13,`reverse ${car.state.forward}`);
  assert.equal(car.state.gear,-1);
});

test('steering is stable at speed and tight when parking',()=>{
  const car=createCar();
  car.place(0,0,0,flat());
  run(car,9,{throttle:1},flat());
  let maxSlip=0,minUp=1;
  run(car,2.5,{throttle:.6,steer:1},flat(),(t,s)=>{maxSlip=Math.max(maxSlip,Math.abs(Math.atan2(s.lateral,s.forward)));minUp=Math.min(minUp,s.upY);});
  assert.ok(maxSlip<.3,`slip ${maxSlip}`);
  assert.ok(minUp>.97,`roll ${minUp}`);
  const slow=createCar();
  slow.place(0,0,0,flat());
  const h=[];
  let x0=0,x1=0,z0=0,z1=0;
  run(slow,14,(t,s)=>({throttle:s.forward<4?.4:0,steer:1}),flat(),(t,s)=>{x0=Math.min(x0,s.x);x1=Math.max(x1,s.x);z0=Math.min(z0,s.z);z1=Math.max(z1,s.z);});
  assert.ok(x1-x0<14 && z1-z0<16,`turning circle ${x1-x0} ${z1-z0}`);
  assert.ok(slow.state.x<.5,'steer right turns toward -x when facing +z');
});

test('handbrake breaks the rear loose and it can be caught',()=>{
  const car=createCar();
  car.place(0,0,0,flat());
  run(car,4,{throttle:1},flat());
  let slip=0;
  run(car,.9,{throttle:.4,steer:1,handbrake:true},flat(),(t,s)=>{slip=Math.max(slip,Math.abs(Math.atan2(s.lateral,s.forward)));});
  assert.ok(slip>.35,`drift ${slip}`);
  run(car,2.5,{throttle:.5},flat());
  const after=Math.abs(Math.atan2(car.state.lateral,Math.abs(car.state.forward)));
  assert.ok(after<.2,`caught ${after}`);
});

test('climbs a 0.15 m curb with a bump and keeps going',()=>{
  const curb=(x,z)=>({y:z>20?.15:0,nx:0,ny:1,nz:0,surface:z>20?'sidewalk':'road'});
  for (const v of [4,14,28]) {
    const car=createCar();
    car.place(0,0,0,curb);
    car.state.vz=v;
    let maxVy=0,minUp=1,before=0,after=0;
    for (let i=0;i<120*8 && car.state.z<30;i++) {
      if (car.state.z<17) before=car.state.forward;
      car.step({throttle:.35},curb);
      maxVy=Math.max(maxVy,car.state.vy);minUp=Math.min(minUp,car.state.upY);
    }
    after=car.state.forward;
    assert.ok(car.state.z>=30,`passes at ${v} (z ${car.state.z})`);
    assert.ok(maxVy>.1 && maxVy<3,`bump ${maxVy} at ${v}`);
    assert.ok(minUp>.94,`level ${minUp}`);
    assert.ok(after>before*.75,`speed kept ${before}->${after}`);
  }
});

test('jumps, flies and lands on its wheels',()=>{
  // Ramp 12 m long rising 1.6 m, then a drop back to 0.
  const ramp=(x,z)=>z>40 && z<52?{y:(z-40)/12*1.6,nx:0,ny:.991,nz:-.132,surface:'road'}:{y:0,nx:0,ny:1,nz:0,surface:'road'};
  const car=createCar();
  car.place(0,0,0,ramp);
  car.state.vz=24;
  let air=0,peak=0,minUp=1;
  run(car,5,{throttle:.4},ramp,(t,s)=>{air=Math.max(air,s.airTime);if (s.z>52) peak=Math.max(peak,s.y);minUp=Math.min(minUp,s.upY);});
  assert.ok(air>.5,`air ${air}`);
  assert.ok(peak>1.6,`peak ${peak}`);
  assert.ok(minUp>.7,`attitude ${minUp}`);
  assert.equal(car.state.grounded,4);
});

test('holds on a hill with the brake and does not creep',()=>{
  const slope=.2,ny=1/Math.hypot(1,slope),hill=(x,z)=>({y:z*slope,nx:0,ny,nz:-slope*ny,surface:'road'});
  const car=createCar();
  car.place(0,0,0,hill);
  run(car,1,{brake:1},hill);
  const z=car.state.z;
  run(car,5,{brake:1},hill);
  assert.ok(Math.abs(car.state.z-z)<.1,`creep ${car.state.z-z}`);
});

test('rights itself after rolling over',()=>{
  const car=createCar();
  car.place(0,0,0,flat());
  Object.assign(car.state,{qx:0,qy:0,qz:1,qw:0,y:1});
  car.updateAxes();
  run(car,6,{},flat());
  assert.ok(car.state.upY>.98,`up ${car.state.upY}`);
});

test('missing ground holds the car instead of dropping it',()=>{
  const car=createCar();
  car.place(0,0,0,flat());
  run(car,1,{},flat());
  const y=car.state.y;
  run(car,2,{},()=>null);
  assert.equal(car.state.y,y);
  assert.ok(car.state.holding);
});

test('is deterministic',()=>{
  const go=()=>{const car=createCar();car.place(0,0,0,flat());run(car,6,t=>({throttle:1,steer:Math.sin(t*2),handbrake:t>4 && t<4.5}),flat());return JSON.stringify(car.state);};
  assert.equal(go(),go());
});

test('tyre force peaks then falls off',()=>{
  const peak=Math.max(...Array.from({length:60},(_,i)=>slipCurve(i*.01)));
  assert.ok(peak>.98 && slipCurve(.9)<peak && slipCurve(.9)>.7);
  assert.ok(Math.abs(slipCurve(.05)+slipCurve(-.05))<1e-9);
});
