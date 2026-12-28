import test from 'node:test';
import assert from 'node:assert/strict';
import {artOf} from './index.js';
import {discoverLandmarks} from '../../data/landmarks.js';

test('people are figures, stones are stones, the rest is bent metal',()=>{
  const kind=o=>artOf({id:'1',...o}).kind;
  assert.equal(kind({form:'statue'}),'art.figure');
  assert.equal(kind({form:'statue animal'}),'art.plates');
  assert.equal(kind({form:'stone',surface:'basalt'}),'art.stone');
  assert.equal(kind({form:'sculpture'}),'art.plates');
});

test('a sculpture outdoors and a hedge are known; murals and what stands in a museum are not',()=>{
  const origin={centerLat:0,centerLon:0,mPerDegLon:1,mPerDegLat:1},art=(id,z,raw)=>({id,type:1,geom:[[0,z]],tags:{class:'artwork',subtype:'pedestrian'},raw:{tourism:'artwork',...raw}});
  const list=[art('a',2,{artwork_type:'statue'}),art('b',12,{artwork_type:'mural'}),art('c',22,{indoor:'yes'}),art('d',32,{level:'2'}),art('e',42,{material:'bronze'}),
    {id:'h',type:2,geom:[[[0,50],[0,60]]],tags:{class:'hedge',subtype:'barrier'},raw:{barrier:'hedge',height:'1.4'}}];
  const seen=discoverLandmarks([{infrastructure:list}],[],[-128,-128,128,128],origin).features;
  assert.deepEqual(seen.map(f=>f.id).sort(),['a','e','h']);
  assert.equal(seen.find(f=>f.id==='a').form,'statue');
  assert.equal(seen.find(f=>f.id==='h').height,1.4);
});
