import test from 'node:test';
import assert from 'node:assert/strict';
import {canopyPoints} from './horizon.js';
import {computeWorldOrigin} from '../data/geography.js';

test('far crowns are read from a patch that has its picture (it threw for every one)',()=>{
  // A green, rough picture: grass with darker crowns on a 6 m checker.
  const imagery={color:(x,z,out=[0,0,0])=>{const dark=(Math.floor(x/6)+Math.floor(z/6))%2;out[0]=dark?40:90;out[1]=dark?80:140;out[2]=dark?35:70;return out;},ndvi:()=>.45,nir:()=>null};
  const tile={imagery,origin:computeWorldOrigin(40.43,-80)},no=()=>0;
  const crowns=canopyPoints(tile,[0,0,256,256],no,no,()=>200,()=>true,no);
  assert.ok(crowns.length>100,`${crowns.length}`);
  for (const c of crowns) assert.ok(c.x>=0 && c.x<256 && c.z>=0 && c.z<256 && c.y===200 && c.wooded);
  assert.deepEqual(canopyPoints({imagery:null,origin:tile.origin},[0,0,256,256],no,no,()=>0,no,no),[],'without a picture, none');
});
