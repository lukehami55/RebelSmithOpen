import test from 'node:test';
import assert from 'node:assert/strict';
import {addParking,lanesNeeded,specKerb} from './kerbside.js';
import {centreOf} from '../streetscape/roundabouts.js';

// A one-way piece as the engine plans it: shoulders outside its lanes, metres right of the line.
const edge=(kinds,extra={})=>{
  let at=0;
  const spec=kinds.map(([kind,w,more])=>{const q={kind,dir:1,from:at,to:at+w,...more};at+=w;return q;});
  for (const q of spec) {q.from-=at/2;q.to-=at/2;}
  spec.half=at/2;
  return {laneSpec:spec,half:at/2,lanes:[spec.filter(l=>l.kind==='lane').length,0],oneway:true,survey:{parking:[undefined,undefined]},...extra};
};

test('through lanes needed at the peak follow the daily count', () => {
  assert.equal(lanesNeeded({oneway:true,aadt:8600}),2);
  assert.equal(lanesNeeded({oneway:false,aadt:8600}),1);
  assert.equal(lanesNeeded({oneway:true}),null);
});

test('a walled block with no room parks in its kerb lanes when the rest carry its traffic', () => {
  const e=edge([['shoulder',1.5],['lane',3.4],['lane',3.4],['lane',3.4],['lane',3.4],['shoulder',1.5]],{counted:'hpms',aadt:8600});
  assert.ok(addParking(e,e.half));
  assert.deepEqual(e.laneSpec.map(l=>l.kind),['parking','lane','lane','parking']);
  assert.equal(e.lanes.join(),'2,0');
  // Bays stand at the kerbs, nothing outside them.
  const k=specKerb(e,true);
  assert.equal(k.right,'along');assert.equal(k.left,'along');
  assert.ok(Math.abs(e.laneSpec[0].from+e.half)<1e-9 && Math.abs(e.laneSpec.at(-1).to-e.half)<1e-9);
});

test('a busy street keeps its lanes; a surveyed count parks only in a turn lane, clear of its last stretch', () => {
  const busy=edge([['lane',3.4],['lane',3.4],['lane',3.4]],{counted:'hpms',aadt:30000});
  assert.equal(addParking(busy,busy.half),false);
  const told=edge([['lane',3.4],['lane',3.4],['lane',3.4]],{counted:'osm',aadt:5000});
  assert.equal(addParking(told,told.half),false);
  const turning=edge([['lane',3.4],['lane',3.4],['lane',3.4]],{counted:'osm',aadt:5000,turns:{forward:[['left'],['through'],['right']]}});
  assert.ok(addParking(turning,turning.half));
  assert.equal(turning.laneSpec.at(-1).kind,'parking');
  // A one-way street's left-only kerb lane is a turn lane too.
  assert.deepEqual(specKerb(turning,true).approach,['b','b']);
  assert.deepEqual(turning.laneSpec.map(l=>l.kind),['parking','lane','parking']);
});

test('parking is added beside a bus lane only on the other kerb', () => {
  const e=edge([['shoulder',.3],['lane',3.4],['lane',3.4],['bus',3.4],['shoulder',.9]],{counted:'osm'});
  assert.ok(addParking(e,e.half+3));
  assert.equal(e.laneSpec[0].kind,'parking');
  assert.equal(e.laneSpec.at(-2).kind,'bus');
});

test('a roundabout centre is planted unless clearly paved', () => {
  assert.equal(centreOf({fill:'infield-tan',confidence:.8}).fill,'semi');
  assert.equal(centreOf({fill:'concrete',confidence:1}).fill,'semi');
  assert.equal(centreOf({fill:'concrete',confidence:.73}).fill,'concrete');
  assert.equal(centreOf(null).fill,'semi');
});

test('a slow walled street with room for cars nose-in angles them on its more walled side', async () => {
  const {slantParking}=await import('./kerbside.js');
  const two=(r,l)=>{const e=edge([['parking',l],['lane',3.3],['lane',3.3],['parking',r]],{rank:5});e.laneSpec[1].dir=-1;e.lanes=[1,1];return e;};
  const one=two(3.6,3.6);
  assert.ok(slantParking(one,[.4,.9]));
  assert.deepEqual(one.laneSpec.map(l=>l.stand ?? ''),['diagonal','','','']);
  assert.ok(Math.abs(one.laneSpec[0].to-one.laneSpec[0].from-4.8)<1e-9 && Math.abs(one.laneSpec.at(-1).to-one.laneSpec.at(-1).from-2.4)<1e-9);
  const narrow=two(2.4,2.4);
  assert.equal(slantParking(narrow,[1,1]),false);
  const arterial=two(5,5);arterial.rank=6;
  assert.equal(slantParking(arterial,[1,1]),false);
});
