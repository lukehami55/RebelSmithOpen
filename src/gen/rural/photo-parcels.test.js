import {test} from 'node:test';
import assert from 'node:assert/strict';
import {photoFields,fieldOutline} from './photo-parcels.js';

test('one oblique vegetable field survives the label grid and a bare avenue divides its neighbour',()=>{
  const size=96,box=[0,0,768,768],image=new Uint8Array(size*size*4),labels=new Uint8Array(24*24).fill(1);
  for(let j=0;j<size;j++)for(let i=0;i<size;i++){
    const along=i*.45+j*.89-61,across=i*.89-j*.45-18;
    const planted=Math.abs(along)<36 && Math.abs(across)<9 && Math.abs(along)>3;
    image.set(planted?[85,101,76,255]:[155,129,98,255],4*(j*size+i));
  }
  const read=cls=>photoFields(image,size,box,labels,()=>cls);
  assert.equal(read('vegetable').length,2);
  assert.equal(read(null).length,0);
  for(const p of read('vegetable'))assert.ok(Number.isFinite(p.yaw)&&p.surveyChroma>.05);
});

test('a crop label boundary alone cannot partition an oblique field',()=>{
  const n=96,rgba=new Uint8Array(n*n*4),labels=new Uint8Array(24*24);
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    const u=i*.8+j*.6-66,v=i*.6-j*.8+8;
    rgba.set(Math.abs(u)<28 && Math.abs(v)<15?[73,91,60,255]:[164,130,94,255],4*(j*n+i));
  }
  labels.fill(1);for(let k=0;k<labels.length;k++)if(k%24<11)labels[k]=2;
  const plots=photoFields(rgba,n,[0,0,576,576],labels,c=>c===1?'hay':'vineyard');
  assert.equal(plots.length,1);assert.equal(plots[0].cls,'hay');assert.ok(plots[0].outer.length<=8);
  assert.equal(photoFields(rgba,n,[0,0,192,192],labels,()=> 'hay').length,0);
});

test('long narrow strips, tiny parcels and deeply indented parcels stay plain',()=>{
  const shape=outer=>({outer,holes:[]});
  assert.equal(fieldOutline(shape([[0,0],[1000,0],[1000,20],[0,20]]),4),null);
  assert.equal(fieldOutline(shape([[0,0],[99,0],[99,110],[0,110]]),4),null);
  assert.equal(fieldOutline(shape([[0,0],[300,0],[300,50],[50,50],[50,300],[0,300]]),4),null);
});
