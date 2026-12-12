import test from 'node:test';
import assert from 'node:assert/strict';
import {passingStrip} from '../traffic.js';
import {createLaneIndex} from './lanes.js';

function road() {
  const index=createLaneIndex();
  function lane(id,z,start=0,end=100,extras={}) {
    const l=index.prepare({id,width:3.6,speed:15,points:[[start,0,z],[end,0,z]],...extras});
    index.byId.set(id,l);
    return l;
  }
  const through=lane('through',0);
  const fits=(s,side)=>passingStrip(index,through,index.at(through,s,{}),side,2);
  return {through,lane,fits};
}

test('a stopped vehicle on a two-lane bridge cannot be passed on the opposing strip or the shoulder',()=>{
  const {through,lane,fits}=road();
  lane('opposite',-3.6,100,0);
  assert.equal(fits(30,-3.6),false);
  assert.equal(fits(30,3.6),false);
  through.left='opposite';
  assert.equal(fits(30,-3.6),false);
});

test('passing requires the adjacent through lane to exist alongside the vehicle for the whole maneuver',()=>{
  const {through,lane,fits}=road();
  through.left='inner';
  through.right='outer';
  lane('inner',-3.6,0,100,{turns:['left']});
  const outer=lane('outer',3.6,25,70);
  assert.equal(fits(30,-3.6),false);
  assert.equal(fits(20,3.6),false);
  assert.equal(fits(30,3.6),true);
  assert.equal(fits(30,5),false);
  assert.equal(fits(80,3.6),false);
  outer.isLink=true;
  assert.equal(fits(30,3.6),false);
});

test('unmarked service pavement keeps its obstacle bypass outside intersections',()=>{
  const {through,fits}=road();
  through.minor=true;
  assert.equal(fits(12,2.6),true);
  through.isLink=true;
  assert.equal(fits(12,2.6),false);
});
