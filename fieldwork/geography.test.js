import {test} from 'node:test';
import assert from 'node:assert/strict';
import {canonicalBoxes,computeWorldOrigin,searchAddress,toGeo,toWorld,wrapLongitude} from './geography.js';
import {MapSource} from './sources.js';

test('coordinate launch and local metres work on the western Aleutian side of the date line',async()=>{
  const origin=computeWorldOrigin(51.95,179.999);
  const [result]=await searchAddress('51.95, 179.999',new AbortController().signal);
  assert.equal(result.lon,179.999);
  const [x,z]=toWorld(51.95,-179.999,origin);
  assert.ok(x>130 && x<150);
  assert.equal(z,0);
  assert.ok(Math.abs(wrapLongitude(toGeo(x,z,origin)[1])+179.999)<1e-8);
  assert.deepEqual(canonicalBoxes([179.99,51.93,180.01,51.97]).map(b=>b.map(v=>+v.toFixed(3))),
    [[179.99,51.93,180,51.97],[-180,51.93,-179.99,51.97]]);
});

test('vector reads wrap rather than clamping the last date line tile',async()=>{
  const source=new MapSource(()=>{});
  const tiles=[];
  source.tile=async (theme,z,x,y)=>{tiles.push([z,x]);return {};};
  await source.readTheme('open',[179.99,51.95,180.01,51.95],{signal:new AbortController().signal});
  assert.deepEqual(tiles,[[14,16383],[14,0]]);
});
