import test from 'node:test';
import assert from 'node:assert/strict';
import {mappedPavement} from './airfield.js';
import {areaOf,intersect} from './clip.js';

test('a taxiway across a concrete apron leaves no gap in it',()=>{
  const apron={id:'a',kind:'apron',surface:'concrete',outer:[[0,0],[200,0],[200,100],[0,100]],holes:[],box:[0,0,200,100]};
  const taxi={id:'t',kind:'taxiway',surface:'asphalt',points:[[-40,50],[240,50]],box:[-40,50,240,50],width:20};
  const out=mappedPavement({padded:[-64,-64,320,320],vectors:{paved:[apron],airways:[taxi]},imagery:null,region:{}});
  assert.ok(Math.abs(areaOf(out.concrete)-20000)<1);
  assert.ok(areaOf(out.asphalt)>1000);
  assert.ok(areaOf(intersect(out.asphalt,out.concrete))<1);
});
