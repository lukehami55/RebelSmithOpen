import {test} from 'node:test';
import assert from 'node:assert/strict';
import {vegetableParcels} from './photo-parcels.js';

test('one oblique vegetable field survives the label grid and a bare avenue divides its neighbour',()=>{
  const size=96,box=[0,0,384,384],image=new Uint8Array(size*size*4),labels=new Uint8Array(24*24).fill(1);
  for(let j=0;j<size;j++)for(let i=0;i<size;i++){
    const along=i*.45+j*.89-61,across=i*.89-j*.45-18;
    const planted=Math.abs(along)<36 && Math.abs(across)<9 && Math.abs(along)>3;
    image.set(planted?[85,101,76,255]:[155,129,98,255],4*(j*size+i));
  }
  const read=cls=>vegetableParcels(image,size,box,labels,()=>cls);
  assert.equal(read('vegetable').length,2);
  assert.equal(read('orchard').length,0);
  for(const p of read('vegetable'))assert.ok(Number.isFinite(p.yaw)&&p.surveyChroma>.05);
});

