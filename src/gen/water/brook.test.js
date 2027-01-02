import test from 'node:test';
import assert from 'node:assert/strict';
import {bedOf,brookLevel,crossings,settle} from './brook.js';

const run=Array.from({length:25},(_,i)=>[i*5,0,1.2]);

test('a brook stands on its own bed down a hill, and runs through under a road',()=>{
  const hill=x=>100-x*.3,at=brookLevel([bedOf(run,[],hill).bed]);
  for (let x=10;x<110;x+=3) assert.ok(Math.abs(at.level(x,3)-hill(x))<.1,`${x}: ${at.level(x,3)}`);
  const flat=x=>100-x*.02,under=brookLevel([bedOf(run,[],x=>flat(x)+(x>47 && x<58?4:0)).bed]);
  for (let x=10;x<110;x+=3) assert.ok(Math.abs(under.level(x,0)-flat(x))<.2,`${x}: ${under.level(x,0)}`);
  assert.ok(Math.abs(at.steep(20,0)[0]+.3)<.01 && Math.abs(at.steep(20,0)[1])<.01);
  assert.ok(Number.isNaN(at.level(60,40)) && at.steep(60,40)===null);
});

test('where it falls it stands at two heights, each right up to the edge',()=>{
  const ground=x=>x<58?80:x<64?80-(x-58)*2:68,at=brookLevel([bedOf(run,[{i:13,x:61,z:0}],ground).bed]);
  for (const z of [-4,0,4]) {assert.ok(Math.abs(at.level(60.7,z)-80)<1e-6);assert.ok(Math.abs(at.level(61.3,z)-68)<1e-6);}
});

test('at a lake it meets the water, unless that lies far above or below',()=>{
  const bed=()=>run.map(([x,z,half])=>[x,z,50,half]);
  const met=settle(bed(),x=>x>120?50.6:NaN);
  assert.ok(Math.abs(met.at(-1)[2]-50.6)<1e-6 && met[10][2]===50 && met.at(-2)[2]>50.3);
  assert.ok(settle(bed(),()=>54).every(p=>p[2]===50));
});

test('a mapped weir is met where the brook goes over it',()=>{
  const [f,...more]=crossings(run,[[[33,-5],[33,5]],[[40,9],[40,3]]]);
  assert.ok(!more.length && f.i===7 && Math.abs(f.x-33)<1e-9);
});

test('the far side of a road bank is no fall',()=>{
  const over=bedOf(run,[{i:13,x:61,z:0}],x=>x<48?80:x<61?84:79.5);
  assert.equal(over.falls.length,0);
  assert.equal(bedOf(run,[{i:13,x:61,z:0}],x=>x<61?84:79.5).falls.length,1);
});
