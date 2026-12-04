import test from 'node:test';
import assert from 'node:assert/strict';
import {aadtOf,binLines,conflate,metres,osmFacts} from './road-facts.js';

test('surveyors\' words become numbers, and nonsense becomes nothing',()=>{
  assert.deepEqual(osmFacts({lanes:'3',lanes_forward:'2',lanes_backward:null,width:'12 m',sidewalk:'both',cycleway:null}),{lanes:3,fwd:2,width:12,sidewalk:'both'});
  assert.equal(metres("40'").toFixed(2),'12.19');
  assert.equal(metres('wide'),undefined);
  assert.deepEqual(osmFacts({lanes:'2;3'}),{lanes:2});
  assert.deepEqual(osmFacts({lanes:'0'}),{});
});

const section=(x0,x1,z,extra)=>({lines:[[[x0,z],[x1,z]]],ft:2,fsys:3,lanes:4,aadt:20000,dir:.5,...extra});
test('a street takes the inventory section most of its points lie on',()=>{
  const road={cls:'primary',points:[[0,0],[400,0]],oneway:0};
  const lines=[section(0,90,2),section(90,180,2),section(180,270,2),section(270,400,2),section(0,400,30,{lanes:2,aadt:900,fsys:7})];
  for (const near of [null,binLines(lines)]) assert.equal(conflate(road,lines,near)?.aadt,20000);
  // A carriageway of a divided road reads the line between the two and carries its direction's share.
  const half={cls:'primary',points:[[0,14],[400,14]],oneway:1};
  assert.equal(aadtOf(half,conflate(half,lines)),10000);
  // Ramps read ramps only; a crossing street reads nothing.
  assert.equal(conflate({...road,link:true},lines),null);
  assert.equal(conflate({cls:'primary',points:[[200,-200],[200,200]],oneway:0},lines),null);
});
