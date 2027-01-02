import test from 'node:test';
import assert from 'node:assert/strict';
import {lushField,lushKnots} from './cover.js';

test('without a picture there is one level, the one its ground is given',()=>{
  const t={bounds:[256,0,512,256],imagery:null,region:{arid:false}};
  assert.deepEqual(lushKnots(t,t.bounds),Array(9).fill(150/255));
});

test('far off the usual is the mean of the turf round a place, and what is no turf does not count',()=>{
  const size=64,a=new Uint8Array(size*size*4),condition=new Uint8Array(size*size);
  for (let i=0;i<size*size;i++) {const wood=i%size>50;a[i*4+(wood?3:0)]=255;condition[i]=wood?250:(i+(i/size|0))%2?120:160;}
  const usual=lushField({a,condition,size},16);
  for (const k of [20*size+20,20*size+48]) assert.ok(Math.abs(usual[k]-140)<4,`${usual[k]}`);
});
