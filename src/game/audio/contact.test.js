import test from 'node:test';
import assert from 'node:assert/strict';
import {footstepKind,passingTraffic,tyreMix} from './contact.js';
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
