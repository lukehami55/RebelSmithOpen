import test from 'node:test';
import assert from 'node:assert/strict';
import {photosOwed} from './tile-source.js';
import {better} from '../world/map-outage.js';

test('a tile names each kind of photograph it stands on in place of the right one, by the block',()=>{
  const right={source:'naip'},next={source:'naip',standin:true},grey={source:'naip without infrared',standin:true},blur={source:'basemap',standin:true},late={late:true};
  assert.deepEqual(photosOwed([right,right,null]),[],'where there is none to be had nothing is owed');
  assert.deepEqual(photosOwed([next,blur,right,next]),['photographs: stand-in 2, mosaic 1']);
  assert.deepEqual(photosOwed([grey,late],1),['photographs: none 1, no infrared 1, in a hurry 1']);
  // What was lost before: read from the mosaic, then from a true photograph, both were a “stand-in”, and the better tile was thrown away.
  assert.ok(better(photosOwed([next,blur]),photosOwed([next,next])));
  assert.ok(better(photosOwed([next,next]),photosOwed([next,right])));
  assert.ok(!better(photosOwed([next,next]),photosOwed([next,blur])));
});
