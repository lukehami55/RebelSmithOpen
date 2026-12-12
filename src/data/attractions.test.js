import test from 'node:test';
import assert from 'node:assert/strict';
import {readSites} from './sites.js';

test('retain mapped coaster lines once, without interpreting a generic track as a ride',()=>{
  const f={type:2,geom:[[[0,0],[0,.1]]],tags:{id:'curve',class:'roller_coaster',source_tags:'{"roller_coaster":"track"}'}};
  const tile={infrastructure:[f,{...f,tags:{class:'track'}},{...f,tags:{class:'roller_coaster',source_tags:{location:'indoor'}}}]};
  const out=readSites([tile,tile],[-20,-20,20,20],{centerLat:0,centerLon:0,mPerDegLat:100,mPerDegLon:100});
  assert.equal(out.length,1);
  assert.equal(out[0].kind,'attraction');
  assert.deepEqual(out[0].points,[[0,0],[10,0]]);
});
