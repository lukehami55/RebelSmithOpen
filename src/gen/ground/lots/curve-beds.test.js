import test from 'node:test';
import assert from 'node:assert/strict';
import {lotInterfaces} from './row-ends.js';
import {collide,corners,onBend} from './stalls.js';
import {rectangle} from './storefront.js';
import {planCorrals} from './plan.js';

const open=()=>true;
const grass={ndvi:-.02,L:130,sat:.19,warm:true},asphalt={ndvi:-.14,L:130,sat:.09,warm:true};
const strip=(x,z)=>Math.abs(z)<1.35 && Math.abs(x-90)<5.5?grass:asphalt;

// Two concentric runs with matching angular dividers at the shared stripe.
function bend({gap=false,car=false,perimeter=false}={}) {
  const rows=[];
  for (const head of [1,-1,...(perimeter?[1]:[])]) {
    const radius=rows.length && head===1?105:90-head*2.7;
    for (const [lo,hi] of gap?[[-5,-1],[1,5]]:[[-5,5]]) {
      const row={arc:true,aisle:'bend',head,stalls:[]};
      for (let k=lo;k<=hi;k++) {
        const a=k*.03,c=Math.cos(a),s=Math.sin(a);
        row.stalls.push(onBend({x:c*radius,z:s*radius,fx:head*c,fz:head*s,ux:-s,uz:c,
          depth:5.4,pitch:radius*.03,k,row,lot:'bend',byCars:car && k===0 && head===1},head/radius));
      }
      rows.push(row);
    }
  }
  return {rows,stalls:rows.flatMap(r=>r.stalls),islands:[],hatches:[]};
}

test('a planted break crosses the shared stripe even when one tile kept provisional bays',()=>{
  const read={open,photo:strip,tops:[]};
  const a=lotInterfaces({},bend(),read),b=lotInterfaces({},bend({gap:true}),read);
  assert.equal(a.islands.length,1);
  assert.deepEqual(a.islands,b.islands);
  assert.deepEqual(a.rows.map(r=>r.stalls.length),[5,5,5,5]);
  assert.ok(a.islands[0].depth>10);
  assert.ok(a.stalls.every(p=>!collide(corners(p),a.islands[0].ring)));
});

test('a matching perimeter break needs its own planting signal',()=>{
  const run=photo=>lotInterfaces({},bend({perimeter:true}),{open,photo,tops:[]});
  assert.equal(run(strip).islands.length,1);
  const q=run((x,z)=>Math.abs(z)<1.35 && Math.abs(x-105)<2?grass:strip(x,z));
  assert.equal(q.islands.length,2);
  assert.ok(q.islands[1].depth<5.4);
  assert.equal(q.stalls.length,30);
});

test('canopy spanning both heads does not erase a row traced through shade',()=>{
  const plan=bend();
  plan.rows[0].stalls.find(p=>p.k===0).shade=true;
  const result=lotInterfaces({},plan,{open,photo:strip,tops:[]});
  assert.equal(result.islands.length,0);
  assert.equal(result.stalls.length,22);
});

test('a double-width end follows the last divider and stays out of circulation',()=>{
  const photo=(x,z)=>z>14 && z<20 && Math.abs(x-89)<6?grass:asphalt;
  const a=lotInterfaces({},bend(),{open,photo,tops:[]});
  assert.equal(a.islands.length,1);
  assert.ok(a.islands[0].width>4.5);
  assert.equal(a.stalls.length,22);
  const b=lotInterfaces({},bend(),{open,photo,tops:[],clearBed:(x,z)=>z<15});
  assert.equal(b.islands.length,0);
});

test('a staggered nose keeps the opposing stalls and the supported end bays',()=>{
  const photo=(x,z)=>z>14 && z<20 && x<88.5?grass:asphalt;
  const plan=bend();
  for (const p of plan.stalls) p.support=true;
  const q=lotInterfaces({},plan,{open,photo,tops:[]});
  assert.equal(q.islands.length,1);
  assert.ok(q.islands[0].depth<5.4);
  planCorrals(q,open);
  assert.ok(q.stalls.every(p=>!p.kind && !collide(corners(p),q.islands[0].ring)));
});

test('a vehicle, a crossing, a shadow or an isolated crown precludes a raised break',()=>{
  const hatch=bend();
  hatch.hatches.push(rectangle(90,0,1,0,10,2));
  for (const [plan,photo] of [[bend({car:true}),strip],[hatch,strip],
    [bend(),(x,z)=>x>90?strip(x,z):asphalt],[bend(),()=>({...asphalt,dark:true,L:60})]]) {
    const q=lotInterfaces({},plan,{open,photo,tops:[]});
    assert.equal(q.islands.length,0);
    assert.equal(q.stalls.length,22);
  }
});
