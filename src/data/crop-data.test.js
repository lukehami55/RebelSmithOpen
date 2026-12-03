import test from 'node:test';
import assert from 'node:assert/strict';
import {computeWorldOrigin} from './geography.js';
import {CropSource,majority} from './crop-data.js';

const field={outer:[[0,0],[640,0],[640,320],[0,320]],holes:[],box:[0,0,640,320]};
test('labels are counted over the whole field, and one unknown label makes the field unknown',()=>{
  assert.deepEqual(majority(field,x=>x<400?1:5),{crop:'corn',share:1});
  const half=majority(field,x=>x<256?5:176);
  assert.equal(half.crop,'soybean');assert.ok(half.share>.35 && half.share<.45);
  assert.equal(majority(field,x=>x>600?-1:1),null);
});
test('a service that does not answer leaves fields unknown and never holds a tile back or throws',async()=>{
  const {fetch}=globalThis;
  globalThis.fetch=async()=>{throw new TypeError('down');};
  try {
    const map={theme:async()=>({tiles:[{land_cover:[{tags:{subtype:'crop'},geo:[-90,-180,90,180]}],land_use:[]}]}),range:async()=>{throw new TypeError('down');}};
    const crops=new CropSource(map,{coarse:async()=>null},{wholeShapes:async()=>new Map()}),origin=computeWorldOrigin(42,-93,'');
    const out=await crops.evidence({bounds:[0,0,256,256],origin,vectors:{farmland:[{id:'a',...field}]}},new AbortController().signal);
    assert.deepEqual(out.boundaries,[]);
    assert.equal(out.cdl.of(field),null);
  } finally {globalThis.fetch=fetch;}
});
