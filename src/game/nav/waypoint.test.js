import test from 'node:test';
import assert from 'node:assert/strict';
import {createWaypoint} from './waypoint.js';
import {computeWorldOrigin} from '../../data/geography.js';

const here={lat:45,lon:-93},there={lat:45.02,lon:-93,name:'A, B'};
test('marks, arrives and clears once',()=>{
  const log=[],w=createWaypoint({onArrive:m=>log.push('there '+m.title),onChange:(m,why)=>log.push(why)});
  w.open(computeWorldOrigin(here.lat,here.lon),here);
  w.set(there);
  assert.ok(Math.abs(w.mark.z+2223)<15 && Math.abs(w.mark.x)<1);
  w.update({x:0,z:0},'drive');
  assert.ok(w.mark.distance>2000);
  w.update({x:0,z:w.mark.z+20},'drive');
  assert.equal(w.mark,null);
  assert.deepEqual(log,['set','arrived','there A']);
});
test('a mark set underfoot waits until one has left',()=>{
  const w=createWaypoint();
  w.open(computeWorldOrigin(here.lat,here.lon),here);
  w.set(here);
  w.update({x:0,z:0},'walk');
  assert.ok(w.mark);
  w.update({x:60,z:0},'walk');w.update({x:0,z:0},'walk');
  assert.equal(w.mark,null);
});
test('tap hides, hold clears, and a hold does not also tap',()=>{
  const w=createWaypoint();
  w.open(computeWorldOrigin(here.lat,here.lon),here);w.set(there);
  w.press(true,.1);w.press(false,.1);
  assert.equal(w.mark.hidden,true);
  for (let i=0;i<9;i++) w.press(true,.1);
  assert.equal(w.mark,null);
  w.set(there);w.press(true,.1);w.press(false,.1);
  assert.equal(w.mark.hidden,false);
});
test('a teleport keeps what is near and drops what is far',()=>{
  const w=createWaypoint();
  w.open(computeWorldOrigin(here.lat,here.lon),here);w.set(there);
  const next={lat:45.1,lon:-93};
  w.open(computeWorldOrigin(next.lat,next.lon),next);
  assert.ok(Math.abs(w.mark.z-8892)<40);
  const far={lat:33,lon:-111};
  w.open(computeWorldOrigin(far.lat,far.lon),far);
  assert.equal(w.mark,null);
});
test('a held key cannot clear or hide a replacement or reprojected waypoint',()=>{
  const w=createWaypoint(),origin=computeWorldOrigin(here.lat,here.lon);
  w.open(origin,here);w.set(there);
  for (const change of [()=>w.set({...there,title:'New mark'}),()=>w.open(origin,here)]) {
    w.press(true,.5);change();w.press(true,.2);w.press(false,.1);
    assert.equal(w.mark.title,'New mark');
    assert.equal(w.mark.hidden,false);
  }
});
