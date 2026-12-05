import test from 'node:test';
import assert from 'node:assert/strict';
import {bays,fitKerbs,kerbPlan,kerbStalls,paintKerbs,wallShares} from './kerbs.js';

const block=(x0,z0,x1,z1)=>({box:[x0,z0,x1,z1],area:(x1-x0)*(z1-z0),outer:[[x0,z0],[x1,z0],[x1,z1],[x0,z1]],solid:true});
const edge=o=>({cls:'tertiary',rank:4,half:6,points:[[0,0],[100,0]],length:100,box:[0,0,100,0],curbed:true,lanes:[2,2],centre:0,laneWidth:3.4,trimA:6,trimB:6,...o});
const rows=[block(8,8,92,26),block(8,-26,92,-8)];

test('a street between walls keeps its curbs for cars and gives up lanes for them',()=>{
  const e=edge(),shares=wallShares(e,rows);
  assert.ok(shares.every(v=>v>.9));
  const p=kerbPlan(e,shares);
  assert.equal(p.right,'along');assert.deepEqual(p.lanes,[1,1]);
});
test('houses set back, freeways and narrow lanes hold none',()=>{
  assert.equal(kerbPlan(edge(),wallShares(edge(),[block(8,22,92,30)])),null);
  assert.equal(kerbPlan(edge({half:3}),[1,1]),null);
  assert.equal(kerbPlan(edge({freeway:true}),[1,1]),null);
});
test('wide slow streets slant; one-way streets park on both sides where they fit',()=>{
  assert.equal(kerbPlan(edge({half:8.8,survey:{parking:['diagonal','diagonal']}}),[.8,.6]).right,'slant');
  assert.equal(kerbPlan(edge({half:8.8}),[.8,.6]).right,'along');
  const one=kerbPlan(edge({cls:'residential',rank:3,oneway:true,half:4,lanes:[2,0]}),[1,1]);
  assert.ok(one.right && one.left);assert.deepEqual(one.lanes,[1,0]);
});
test('cars stand inside the curb, clear of both corners',()=>{
  const e=edge();fitKerbs({edges:[e]},{padded:[-50,-50,150,50],vectors:{built:rows}});
  const cars=kerbStalls([e],[-50,-50,150,50],()=>false);
  assert.ok(cars.length>6);
  for (const c of cars) {assert.ok(Math.abs(c.z)<6-.8 && Math.abs(c.z)>4);assert.ok(c.x>13 && c.x<87);}
  assert.ok(bays(e).length>=cars.length);
});

test('a walled side walks from the kerb to the building line, cut where the walls stop', async () => {
  const {frontageWalks}=await import('./kerbs.js');
  // A street along x, kerb 7 m left of its line (z<0 is its right? right of travel along +x is +z), walls at 11 m on its right from x=10..58 and 82..120.
  const hit=s=>({s,x:s,z:11,ox:0,oz:1});
  const edge={points:[[0,0],[130,0]],length:130,half:7,box:[0,0,130,0],frontage:[[10,16,22,28,34,40,46,52,58,82,88,94,100,106,112,118].map(hit),[]]};
  const rings=frontageWalks([edge],[-50,-50,200,200]);
  assert.equal(rings.length,2,'two runs of wall, split at the opening');
  for (const {outer} of rings) {
    const zs=outer.map(p=>p[1]);
    assert.ok(Math.min(...zs)>6.9 && Math.min(...zs)<7 && Math.max(...zs)>11.7,`${Math.min(...zs)}..${Math.max(...zs)}`);
  }
});

test('a car in an angled stall stands in the middle of its painted stall, square to its lines',()=>{
  const e=edge({half:8.8,survey:{parking:['diagonal','diagonal']}});
  e.kerb=kerbPlan(e,[.8,.6]);
  assert.equal(e.kerb.right,'slant');
  const lines=[];
  paintKerbs({polygon:(o,dx,dz,ring)=>lines.push({o,dx,dz,l:ring[1][0]})},[e],[-50,-50,150,50],()=>false,null);
  const cars=kerbStalls([e],[-50,-50,150,50],()=>false).filter(c=>c.slant);
  assert.ok(cars.length>10);
  for (const c of cars) {
    // The two lines either side: signed distances across the stall, and where along them the car's middle falls.
    const near=lines.filter(q=>Math.abs(q.dx*c.fx+q.dz*c.fz-1)<1e-6).map(q=>({q,across:q.dx*(c.z-q.o[1])-q.dz*(c.x-q.o[0]),along:q.dx*(c.x-q.o[0])+q.dz*(c.z-q.o[1])}));
    const left=near.filter(n=>n.across>0).sort((a,b)=>a.across-b.across)[0],right=near.filter(n=>n.across<0).sort((a,b)=>b.across-a.across)[0];
    assert.ok(left && right,'between two lines');
    assert.ok(Math.abs(left.across+right.across)<.02,`centred across: ${left.across.toFixed(2)} / ${right.across.toFixed(2)}`);
    // A 2 m wide car with the jitter parkCars gives it (0.08 m) still clears both lines.
    assert.ok(left.across-1-.08>.05);
    // The stall is a parallelogram (mouth and kerb end along the street): its middle is the mean of the two lines' middles.
    assert.ok(Math.abs((left.along+right.along)/2-left.q.l/2)<.1,`centred along: ${((left.along+right.along)/2).toFixed(2)} of ${left.q.l.toFixed(2)}`);
  }
});
