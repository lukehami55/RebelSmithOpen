import {test} from 'node:test';
import assert from 'node:assert/strict';
import {deckParking,roofDemand} from './occupancy.js';

const pixels=gray=>({colour(x,z){this.r=this.g=this.b=gray(x,z);return true;}});
test('sparse joints leave the upper deck quiet, clustered vehicle contrast increases demand',()=>{
  const joints=pixels((x,z)=>Math.abs(z-3)<.23?65:180);
  const busy=pixels((x,z)=>Math.abs(z)<2 && Math.abs(x%3)<1.8?46:180);
  assert.ok(roofDemand(joints,0,0)<.1);
  const shadow=pixels(x=>x<0?65:180);
  assert.ok(roofDemand(shadow,0,0)<.1);
  assert.ok(roofDemand(busy,0,0)>roofDemand(null,0,0));
  assert.equal(roofDemand({colour:()=>false},0,0),roofDemand(null,0,0));
});
test('the same parked bodies and colours survive an independent split across a deck',()=>{
  function sample(xs,k) {
    const at=deckParking({});
    return xs.map(x=>{const r=at(x,16,k,k===3);return r?[r(),r(),r(),r()]:null;});
  }
  const xs=Array.from({length:80},(_,i)=>i*2.6-80);
  for (const k of [-1,0,1,2,3]) assert.deepEqual(sample(xs,k),[...sample(xs.slice(0,31),k),...sample(xs.slice(31),k)]);
  assert.notDeepEqual(sample(xs,1),sample(xs,2));
});
