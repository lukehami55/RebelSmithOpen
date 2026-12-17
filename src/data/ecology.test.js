import test from 'node:test';
import assert from 'node:assert/strict';
import {cdlCrop,cropTag} from './crop-tags.js';
import {majority} from './crop-data.js';
import {cropForms} from '../gen/vegetation/crop-forms.js';
import {planField} from '../gen/rural/plan-field.js';
import {fieldFinish,CLASS,MOWN_ROW} from '../gen/ground/cover.js';
import {SPACING} from '../gen/rural/read-field.js';
import {imagerySampler} from './imagery.js';
import {pixelReader} from '../gen/ground/pixels.js';
import {sampleImagery} from '../gen/vegetation/canopy.js';

test('woody rows expose soil or straw without annual crop stripes',()=>{
  for (const crop of ['orchard','vineyard']) {
    assert.equal(fieldFinish({crop},{arid:true}).cls,CLASS.soil);
    assert.equal(fieldFinish({crop},{biome:'california'}).cls,CLASS.soil);
    assert.equal(fieldFinish({crop,dormant:true}).cls,CLASS.soil);
    const humid=fieldFinish({crop},{arid:false});
    assert.equal(humid.cls,CLASS.dry);
    assert.equal(humid.lie,MOWN_ROW);
    assert.ok(humid.lie>250); // outside the encoded annual row bearings
    const green=fieldFinish({crop,block:{alley:'grass'}},{arid:true});
    assert.equal(green.cls,CLASS.lawn);
    assert.equal(green.lie,MOWN_ROW);
  }
  assert.equal(fieldFinish({crop:'corn'}).cls,CLASS.crop);
});

test('the fuller vine canopy stays within its row and the original card budget',()=>{
  const {near,far}=cropForms().vineyardEnd.build();
  for (const mesh of [near,far]) {
    const x=mesh.position.filter((_,i)=>i%3===0);
    assert.ok(Math.max(...x)-Math.min(...x)>1);
    assert.ok(Math.max(...x.map(Math.abs))<1.5);
  }
  assert.equal(near.index.length/3,64);
  assert.equal(far.index.length/3,8);
});

const field={outer:[[0,0],[96,0],[96,96],[0,96]],box:[0,0,96,96],holes:[]};
test('CDL and named crops choose specific field kits and keep non-crops out',()=>{
  for (const [code,name] of [[2,'cotton'],[3,'rice'],[45,'sugarcane'],[36,'hay'],[37,'hay'],[176,'pasture'],[61,'bare'],
    [69,'vineyard'],[72,'orchard'],[212,'orchard'],[204,'orchard'],[26,'soybean'],[238,'cotton'],[111,null],[0,null],[81,null]]) {
    assert.equal(cdlCrop(code),name);
    assert.equal(majority(field,()=>code).crop,name);
  }
  assert.equal(cropTag({crop:'sugar_cane'}),'sugarcane');
  assert.equal(cropTag({crop:'rice'}),'rice');
  assert.equal(cropTag({crop:'oranges'}),'orchard');
});

test('rice and sugarcane emit scaled bundles and pasture remains row-free',()=>{
  for (const [crop,form] of [['rice','grain'],['sugarcane','sorghum'],['pasture',null]]) {
    const obs={crop,shape:field,box:field.box,across:SPACING[crop],yaw:0,growth:1,phase:[0,0]};
    const {pieces}=planField(obs,{vectors:{}});
    if (!form) {
      assert.equal(pieces.length,0);assert.equal(fieldFinish(obs).cls,CLASS.rough);
    } else {
      assert.ok(pieces.some(p=>p.kind==='veg:'+form));
      assert.ok(pieces.every(p=>p.sx>0 && p.sz>0 && p.sy>0 && (crop==='rice'?p.h<1:p.h>3)));
    }
  }
});

test('NAIP black, white and mixed taps are missing for individual, bulk and canopy readers',()=>{
  const rgb=new Uint8ClampedArray(64),cir=new Uint8ClampedArray(64);
  for (let i=0;i<64;i+=4) {rgb.set([65,87,45,255],i);cir.set([0,52,46,255],i);}
  rgb.set([0,0,0,255],4);rgb.set([253,254,255,255],8);
  const im=imagerySampler([{source:'naip',key:'0,0',bounds:[0,0,4,4],size:4,rgb,cir}]),px=pixelReader(im);
  for (const x of [1,1.5,2.5]) {
    assert.equal(im.color(x,.5),null);assert.equal(im.ndvi(x,.5),null);assert.equal(im.nir(x,.5),null);
    assert.equal(px.at(x,.5),false);assert.ok(Number.isNaN(px.v));assert.equal(px.colour(x,.5),false);
  }
  assert.deepEqual(im.color(.5,.5),[65,87,45]);assert.equal(im.nir(.5,.5),0);
  assert.deepEqual([...sampleImagery(im,[0,0,3,1],1).valid],[1,0,0]);
});
