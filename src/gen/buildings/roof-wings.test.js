import test from 'node:test';
import assert from 'node:assert/strict';
import {cutTones,grain,laid} from './roof-wings.js';
import {area} from './poly.js';

test('a roof is cut where its covering changes, and only there',()=>{
  const two=cutTones(30,20,i=>i<12?.9:.4,4);
  assert.deepEqual(two.map(b=>b.join()).sort(),['0,0,12,20','12,0,30,20']);
  assert.equal(cutTones(30,20,()=>.8,4).length,1);
  // Units, stains and noise do not make a wing.
  assert.equal(cutTones(30,20,(i,j)=>(i*7+j*13)%11?.8:.5,4).length,1);
  // A dark strip narrower than a wing is a walk or a shadow.
  assert.ok(cutTones(30,20,i=>i===15?.1:.8,4).length<=1);
});
test('wings cover the whole deck once, with holes left open',()=>{
  const outer=[[0,0],[60,0],[60,40],[0,40]],hole=[[10,10],[10,20],[20,20],[20,10]],wings=[{ring:[[-1,-1],[25,-1],[25,41],[-1,41]],colour:[.7,.7,.7]},{ring:[[25,-1],[61,-1],[61,41],[25,41]],colour:null}];
  const parts=laid(wings,outer,[hole],[.2,.2,.2]),sum=parts.reduce((s,q)=>s+Math.abs(area(q.outer))-q.holes.reduce((t,h)=>t+Math.abs(area(h)),0),0);
  assert.ok(Math.abs(sum-2300)<5,`${sum}`);
  assert.deepEqual(parts.map(q=>q.colour[0]).sort(),[.2,.7]);
  // Wings that miss a corner of the deck are not used at all.
  assert.equal(laid(wings.slice(0,1),outer,[],[.2,.2,.2]).length,1);
});
test('the cuts run the way most of the walls run',()=>{
  const turn=(ring,a)=>ring.map(([x,z])=>[x*Math.cos(a)-z*Math.sin(a),x*Math.sin(a)+z*Math.cos(a)]),L=[[0,0],[80,0],[80,30],[40,30],[40,70],[0,70]];
  for (const deg of [0,1,20,44,89]) {const g=grain(turn(L,deg*Math.PI/180))*180/Math.PI,off=Math.abs((g-deg+135)%90-45);assert.ok(off<.5,`${deg} -> ${g}`);}
});
