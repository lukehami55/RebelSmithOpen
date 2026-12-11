import test from 'node:test';
import assert from 'node:assert/strict';
import {insideShape} from '../recreation/geometry.js';
import {medianShoulders} from './median-shoulders.js';

const photo=bright=>({color:(x,z)=>Array(3).fill(bright(x,z)?193:166)});
function approach(gap=4,reverse=false) {
  const edge={name:'Main',length:84,lanes:[3,0],turns:{forward:[['left'],[],[]]},points:[[0,-5],[84,-5]],a:{}};
  const twin={name:'Main',lanes:[2,0]};
  const run=Array.from({length:43},(_,i)=>({s:2*i,gap,mx:reverse?84-2*i:2*i,mz:gap/2,
    nx:0,nz:reverse?-1:1,twin:reverse?edge:twin}));
  return {edge:reverse?twin:edge,run,open:[reverse,!reverse]};
}

test('a narrow concrete band can leave pavement on either side regardless of which carriageway supplied the samples',()=>{
  for (const reversed of [true,false]) for (const near of [true,false]) {
    const a=approach(4,reversed);
    const [shoulder]=medianShoulders([a],photo((x,z)=>near?z>=0 && z<3.1:z>1 && z<=4));
    assert.ok(insideShape(40,near?3.6:.4,shoulder));
    assert.ok(!insideShape(40,near?.4:3.6,shoulder));
    assert.ok(!insideShape(40,2,shoulder));
  }
});

test('no cut on uniform, missing or sporadically pale pavement, or across a break in the approach',()=>{
  const a=approach();
  for (const imagery of [null,photo(()=>true),photo((x,z)=>x<24 && z>=0 && z<=3)]) {
    assert.deepEqual(medianShoulders([a],imagery),[]);
  }
  a.run.splice(19,3);
  assert.deepEqual(medianShoulders([a],photo((x,z)=>z>=0 && z<=3)),[]);
});

test('an extended turn bay tapers on the adjoining short feeder only across a matching concrete joint',()=>{
  const a=approach(6),before={edge:{name:'Main',length:24,lanes:[2,0],b:a.edge.a},open:[false,false],
    run:a.run.slice(0,13).map(q=>({...q,mx:q.mx-24}))};
  const imagery=photo((x,z)=>z>3 && z<=6);
  const [bay]=medianShoulders([before,a],imagery);
  assert.ok(insideShape(-12,1,bay) && !insideShape(-12,2,bay));
  assert.ok(insideShape(1,3,bay) && !insideShape(1,4,bay));
  before.open[1]=true;
  assert.ok(!insideShape(-12,1,medianShoulders([before,a],imagery)[0]));
  a.open[1]=false;
  assert.deepEqual(medianShoulders([before,a],imagery),[]);
});
