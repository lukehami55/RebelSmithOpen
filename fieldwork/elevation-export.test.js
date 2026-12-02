import {test} from 'node:test';
import assert from 'node:assert/strict';
import {fillExportWindow,readElevationExport} from './elevation-export.js';

const bbox=[-4,2,-2,4];
const raster={width:2,height:2,pixels:[Float32Array.of(100,130,140,170)],mask:Uint8Array.of(1,1,0,1)};

test('the 3DEP raster export fills geographic samples without replacing existing heights',()=>{
  const coords=Float64Array.of(-3.5,3.5,-2.5,3.5,-3,3,-3.5,2.5,-1,3,-2.5,2.5);
  const heights=Float32Array.of(NaN,219,NaN,NaN,NaN,NaN);
  assert.equal(fillExportWindow(raster,bbox,coords,heights),3);
  assert.deepEqual([...heights],[100,219,133.3333282470703,NaN,NaN,170]);
});

test('an error response served as HTTP 200 does not become elevation data',async t=>{
  t.mock.method(globalThis,'fetch',async()=>new Response('{"error":{"message":"Unavailable"}}'));
  const heights=Float32Array.of(NaN);
  const context={signal:new AbortController().signal,count(){}};
  const result=await readElevationExport([bbox],Float64Array.of(-3,3),heights,129,context);
  assert.deepEqual(result,{filled:0,errors:['3DEP export: The elevation service did not return a LERC raster']});
  assert.ok(Number.isNaN(heights[0]));
});
