import test from 'node:test';
import assert from 'node:assert/strict';
import {edgeBreaks,layEdgeBreaks} from './edge-breaks.js';
import {Paint} from './markings.js';

const street=extra=>({osm:7,length:400,half:3.4,points:[[0,0],[400,0]],surface:'asphalt',worn:.8,cracked:2,...extra});
test('only an old street without a kerb crumbles at its edge, and always at the same places',()=>{
  const old=edgeBreaks(street());
  assert.ok(old.length>12 && old.length<90);
  assert.deepEqual(old,edgeBreaks(street()));
  assert.ok(old.every(b=>b.deep<.3 && b.long<3 && b.s-b.long/2>=0 && b.s+b.long/2<=400));
  for (const extra of [{curbed:true},{kerb:{}},{bridge:true},{surface:'concrete'},{worn:.3,cracked:0}]) assert.equal(edgeBreaks(street(extra)).length,0);
});

test('two tiles share them out between themselves, and none lies across a drive or a side street',()=>{
  const lay=(bounds,verge='ground')=>{const paint=new Paint(bounds,{base:()=>0,normal:()=>{}});layEdgeBreaks(paint,street(),0,400,(x,z)=>Math.abs(z)<3.4?'road':verge);return paint.index.length;};
  const all=lay([-10,-20,410,20]);
  assert.equal(lay([-10,-20,200,20])+lay([200,-20,410,20]),all);
  assert.ok(all>0 && lay([-10,-20,410,20],'driveway')===0);
});
