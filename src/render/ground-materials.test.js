import assert from 'node:assert/strict';
import {test} from 'node:test';
import {createGroundMaterials,paletteFor} from './ground-materials.js';

test('dry cover uses its surface tint and grows sparse grass only where vegetation is present',()=>{
  const materials=createGroundMaterials({});
  materials.setRegion('mountain');
  const cover={bounds:[0,0,1,1],size:1,hasRock:false,rockLayer:0,
    data:new Uint8Array([0,70,0,0,185,0,0,0,98,120,255,255])};
  const read=()=>materials.coverAt(cover,.5,.5);
  assert.deepEqual(read(),{tint:paletteFor('mountain').soil,class:0,grassClass:4});
  cover.data[1]=0;
  assert.equal(read().grassClass,0);
  cover.data[10]=0;
  assert.equal(read(),null);
});
