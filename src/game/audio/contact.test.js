import test from 'node:test';
import assert from 'node:assert/strict';
import {footstepKind,nextStep,passingTraffic,tyreMix,treadSound} from './contact.js';
import {dieselLoop} from './exterior.js';

test('heavy vehicle release follows a stop and trailer noise follows the articulated axle',()=>{
  const eye={x:0,y:1,z:0,fx:0,fz:1},out={};
  const rig={mode:'drive',mass:8900,v:10,a:-2,x:5,y:1,z:0,trailer:{mode:'towed',x:-5,y:1,z:0}};
  const step=()=>passingTraffic([rig],eye,out,1/60).voices.find(v=>v.car===rig);
  const voice=step();
  assert.ok(voice.diesel>0 && voice.trailer>0 && voice.trailerPan*voice.pan<0);
  rig.trailer.mode='loose';
  assert.equal(step().trailer,0);
  rig.v=.5;
  const peak=step().air;
  assert.ok(peak>0 && step().air<peak);
  for (let i=0;i<100;i++) step();
  assert.ok(voice.air<.001 && voice.diesel>0 && !voice.tyre);
  rig.mode='parked';
  assert.equal(step(),undefined);
  assert.equal(voice.air,0);
  assert.equal(voice.diesel,0);
  for (const rate of [24000,44100,48000]) {
    const d=dieselLoop(rate);
    assert.ok(d.every(v=>Math.abs(v)<1));
    assert.ok(Math.abs(d[0]-d.at(-1))<.04);
    assert.ok(Math.abs(d.reduce((a,b)=>a+b)/d.length)<.0001);
  }
});
test('the road and range rate set the tyre sound, independent of engine load',()=>{
  assert.equal(treadSound('road',0),'asphalt');
  assert.equal(treadSound('road',0,true),'joints');
  assert.equal(treadSound('concrete',.8),'spray');
  assert.equal(treadSound('gravel',1),'gravel');
  assert.equal(treadSound('grass',0),null);
  const car={mode:'drive',v:14,x:0,z:16,y:1},eye={x:0,y:1,z:0,fx:0,fz:1},out={};
  const step=()=>passingTraffic([car],eye,out,.1).voices.find(v=>v.car===car).treadRate;
  const base=step();car.z-=1.4;assert.ok(step()>base);
  car.z+=1.4;assert.ok(step()<base);
  eye.z=car.z;car.z+=16;assert.equal(step(),base);
});

test('each surface exhausts its six soles without repeating at the join',()=>{
  const deck={last:-1};
  for (let pass=0;pass<20;pass++) {
    const last=deck.last,takes=Array.from({length:6},()=>nextStep(deck));
    assert.notEqual(takes[0],last);
    assert.deepEqual(takes.sort(),[0,1,2,3,4,5]);
  }
});

import {oneShot} from './synth.js';

test('foot contact uses the floor until wading, with renderable grain and ice sounds',()=>{
  for (const [surface,kind] of Object.entries({road:'hard',deck:'step_wood',grass:'grass',gravel:'gravel',dirt:'step_dirt',sand:'step_sand',ice:'step_ice'})) {
    assert.equal(footstepKind({surface}),kind);
    for (let i=0;i<3;i++) {
      const pcm=oneShot(kind,44100,i);
      assert.ok(pcm.every(v=>Math.abs(v)<=1) && pcm.some(v=>Math.abs(v)>.1));
    }
  }
  assert.equal(footstepKind({surface:'sand',wade:.05}),'water');
});

test('only touching wheels contribute to road noise and slipping on sand makes no rubber squeal',()=>{
  const drive={mode:'drive',speed:18,grounded:true,paved:true,slide:1};
  const road={surface:'road',contact:true,slide:0},sand={surface:'sand',contact:true,slide:1};
  const wet={surface:'water',contact:true,slide:1};
  const mix=(...wheels)=>tyreMix({...drive,wheels},{});
  const a=mix(road),b=mix(sand),m=mix(sand,road,{...wet,contact:false});
  assert.equal(m.roll,(a.roll+b.roll)/2);
  assert.equal(m.grit,b.grit/2);
  assert.equal(m.squeal,0);
  assert.equal(mix(wet).squeal,0);
  assert.ok(mix({...sand,surface:'gravel'}).grit>b.grit);
  assert.equal(mix({...road,contact:false}).roll,0);
  assert.equal(tyreMix({...drive,grounded:false,wheels:[wet]},{}).grit,0);
  assert.equal(tyreMix({...drive,mode:'walk',wheels:[road]},{}).roll,0);
  const legacy=tyreMix(drive,{});
  assert.equal(legacy.squeal,.5);
  assert.equal(legacy.grit,0);
  assert.equal(legacy.roll,a.roll);
});

test('passing traffic follows listener orientation, ignores stopped and distant cars and caps the mix',()=>{
  const car={mode:'drive',x:5,y:0,z:0,v:16},eye={x:0,y:0,z:0,fx:0,fz:1};
  const mix=(...cars)=>passingTraffic(cars,eye,{});
  assert.ok(mix(car).pan<0);
  eye.fz=-1;
  assert.ok(mix(car).pan>0);
  assert.equal(mix(car,{...car,x:-5}).pan,0);
  assert.equal(mix({...car,v:0},{...car,mode:'parked'},{...car,y:40}).gain,0);
  assert.equal(mix(...Array(100).fill(car)).gain,.25);
});

test('a bus and sedan keep separate voices through rank changes, coasting and a pass',()=>{
  const eye={x:0,y:1,z:0,fx:0,fz:1},out={};
  const bus={x:5,y:1,z:0,v:16,a:0,mode:'drive',mass:12500},sedan={...bus,x:-5,mass:1520};
  const mix=(...cars)=>passingTraffic(cars,eye,out,.1).voices;
  const voices=mix(bus,sedan),left=voices.find(v=>v.car===bus),right=voices.find(v=>v.car===sedan);
  assert.equal(out.pan,0);
  assert.ok(left.pan<0 && right.pan>0 && left.pitch<right.pitch);
  const steady=left.pitch,idle=left.engine;
  bus.x=4;
  mix(sedan,bus);
  assert.equal(left.car,bus);
  assert.ok(left.pitch>steady);
  bus.x=5;
  mix(bus,sedan);
  assert.ok(left.pitch<steady);
  bus.a=2.6;
  mix(bus,sedan);
  assert.ok(left.engine>idle);
  bus.a=0;eye.x++;bus.x++;
  mix(bus,sedan);
  assert.equal(left.pitch,steady,'moving together has no pitch shift');
  eye.fz=-1;
  mix(bus,sedan);
  assert.ok(left.pan>0 && right.pan<0);
  mix();
  assert.ok(voices.every(v=>!v.car && !v.engine && !v.tyre));
});

test('dense traffic keeps three close sources and samples only their ground at a low cadence',()=>{
  const eye={x:0,y:0,z:0,fx:0,fz:1},out={};
  const cars=Array.from({length:100},(_,i)=>({mode:'drive',x:100-i,y:0,z:0,v:18}));
  let samples=0;
  const world={groundAt(x){samples++;return {surface:x<2?'gravel':'road'};}};
  const mix=wet=>passingTraffic(cars,eye,out,.016,world,wet).voices;
  const voices=mix(0),[a,b,c]=voices.toSorted((a,b)=>a.distance-b.distance);
  assert.equal(voices.length,3);
  assert.deepEqual([a.distance,b.distance,c.distance],[1,2,3]);
  const gravel=a.tyre,dry=b.tyre;
  mix(1);
  assert.equal(samples,3);
  assert.equal(a.tyre,gravel);
  assert.ok(b.tyre>dry);
  cars.at(-3).x=4.1;
  mix(0);
  assert.equal(c.car,cars.at(-3),'small distance changes do not steal a voice');
  c.car.mode='parked';
  mix(0);
  assert.equal(c.car,cars.at(-4));
  assert.equal(samples,4);
});

test('pavement age and drying affect only loaded paved tyres',()=>{
  const st={mode:'drive',grounded:true,speed:17,slide:.9};
  const road={contact:true,surface:'road'},old={...road,wear:1},dirt={...old,surface:'dirt'};
  const mix=(wet,...wheels)=>tyreMix({...st,wet,wheels},{});
  const fresh=mix(0,road),worn=mix(0,old),rain=mix(1,old),drying=mix(.5,old);
  assert.ok(worn.roll>fresh.roll && worn.hz>fresh.hz && worn.grit>fresh.grit);
  assert.ok(rain.grit>drying.grit && drying.grit>worn.grit && rain.squeal<worn.squeal);
  assert.equal(mix(1,road,dirt).grit,(mix(1,road).grit+mix(0,dirt).grit)/2);
  assert.deepEqual(mix(0,dirt),mix(1,dirt,{...old,contact:false}));
  assert.equal(mix(1,{...road,surface:'ice'}).grit,mix(0,{...road,surface:'ice'}).grit);
  assert.equal(footstepKind({surface:'ballast'}),'gravel');
});
