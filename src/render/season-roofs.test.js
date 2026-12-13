import test from 'node:test';
import assert from 'node:assert/strict';
import {inset,roofsOf} from './season-roofs.js';
import {shelteredAt} from './season-shelter.js';

const square=(x,z,w,d)=>[[x,z],[x+w,z],[x+w,z+d],[x,z+d]];
const ground=()=>({y:0});

test('abutting deck strips admit no rain at internal joints or tile borders',()=>{
  const strip=x=>({kind:'deck',material:'concrete',type:'prism',ring:square(x,-7,6,14),y0:5+x*.04,y1:6+x*.04});
  const tiles=[-12,0].map(x=>({bounds:[x,-10,x+12,10],colliders:[strip(x),strip(x+6)]}));
  const world={tiles,groundAt:ground};
  for (const z of [-6.9,0,6.9]) for (const x of [-6,0,6]) for (const d of [-.4,0,.4]) {
    assert.ok(shelteredAt(world,{x:x+d,y:1,z}));
    assert.ok(!shelteredAt(world,{x:x+d,y:7,z}));
  }
  for (const z of [-7.1,7.1]) assert.ok(!shelteredAt(world,{x:0,y:1,z}));
});

test('a ring moves in evenly, either winding', () => {
  for (const ring of [square(0,0,10,6),square(0,0,10,6).reverse()]) {
    const r=inset(ring,1),xs=r.map(p=>p[0]),zs=r.map(p=>p[1]);
    assert.deepEqual([Math.min(...xs),Math.max(...xs),Math.min(...zs),Math.max(...zs)],[1,9,1,5]);
  }
  assert.equal(inset(square(0,0,1,1),.6),null);
});

test('raised roofs shelter, what stands on the ground or on a roof does not', () => {
  const tile={meta:{buildings:{covers:[{outer:square(0,0,20,12),y:4.6}]}},colliders:[
    {type:'prism',ring:square(30,0,4,3),y0:2.6,y1:2.9,kind:'porch'},
    {type:'prism',ring:square(40,0,6,6),y0:0,y1:3,kind:'building'},
    {type:'prism',ring:square(50,0,4,4),y0:6,y1:7,kind:'roof.hvac'},
    {type:'prism',ring:square(60,0,.3,8),y0:5,y1:5.3,kind:'signal.mast'},
  ]};
  const t=roofsOf(tile,ground),ys=new Set();
  for (let i=1;i<t.length;i+=3) ys.add(Math.round(t[i]*10)/10);
  assert.deepEqual([...ys].sort(),[2.6,4.6]);
  // Snow blows in under the edge: the cover is drawn a little inside its outline.
  let x0=Infinity;
  for (let i=0;i<t.length;i+=3) if (Math.abs(t[i+1]-4.6)<.01) x0=Math.min(x0,t[i]);
  assert.ok(x0>.5 && x0<1.2);
});
