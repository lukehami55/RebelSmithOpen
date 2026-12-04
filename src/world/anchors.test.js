import test from 'node:test';
import assert from 'node:assert/strict';
import {gapToAnchors,Shelf,STAND,tilesAbout} from './anchors.js';

test('tiles about a place, nearest first, each once for several places',()=>{
  const one=tilesAbout([{x:128,z:128}],STAND);
  assert.equal(one[0].key,'0,0');
  assert.ok(one.every((t,i)=>!i || t.gap>=one[i-1].gap));
  assert.equal(new Set(tilesAbout([{x:128,z:128},{x:200,z:128}],STAND).map(t=>t.key)).size,tilesAbout([{x:128,z:128},{x:200,z:128}],STAND).length);
  assert.equal(gapToAnchors([],0,0),Infinity);
});

test('what was passed never pushes out what belongs to a place left behind',()=>{
  const s=new Shelf({bytes:30,count:99,home:40});
  s.settle([{x:128,z:128}],640);
  for (let k=0;k<3;k++) s.put(`${k},0`,k,0,`home${k}`,10);
  for (let k=0;k<20;k++) s.put(`${50+k},0`,50+k,0,`far${k}`,10);
  for (let k=0;k<3;k++) assert.ok(s.has(`${k},0`));
  assert.equal(s.size,6);
  assert.ok(s.has('69,0') && !s.has('50,0'),'the oldest of what was passed went');
  assert.deepEqual(s.weight,{home:30,passed:30});
});

test('over its budget the country of the place goes farthest first',()=>{
  const s=new Shelf({bytes:0,count:99,home:20});
  s.settle([{x:128,z:128}],640);
  s.put('2,0',2,0,'c',10);s.put('0,0',0,0,'a',10);s.put('1,0',1,0,'b',10);
  assert.ok(s.has('0,0') && s.has('1,0') && !s.has('2,0'));
  assert.equal(s.take('0,0'),'a');
  assert.equal(s.take('0,0'),null);
});

test('a place given up leaves its country to the ordinary shelf',()=>{
  const s=new Shelf({bytes:20,count:99,home:100});
  s.settle([{x:128,z:128}],640);
  for (let k=0;k<4;k++) s.put(`${k},0`,k,0,k,10);
  assert.equal(s.size,4-0);
  s.settle([],640);
  assert.equal(s.size,2);
});
