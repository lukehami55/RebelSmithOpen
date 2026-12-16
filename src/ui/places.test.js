import test from 'node:test';
import assert from 'node:assert/strict';
import {addressAt,coverageNotice,resultDetail,search,tidy} from './places.js';

const feature=(name,lat,lon,state,countrycode='US')=>({
  properties:{type:'city',name,state,countrycode},geometry:{type:'Point',coordinates:[lon,lat]},
});
const alaska=feature('Anchorage',61.218,-149.9,'Alaska');
const kentucky=feature('Anchorage',38.266,-85.53,'Kentucky');
const foreign=feature('Foreign result',42.33,-83.04,'Ontario','CA');

test('a dropped first hit survives ranking as a warning beside a single alternative',async t=>{
  t.mock.method(globalThis,'fetch',async()=>Response.json({features:[alaska,kentucky]}));
  const {items,outside}=await search('Anchorage');
  assert.equal(items.length,1);
  assert.equal(outside,'Anchorage, Alaska');
  assert.match(coverageNotice(outside),/outside the lower 48/);
  assert.match(resultDetail(items[0],outside),/Alternative.*KY/);
});
test('a later foreign hit does not turn a US first choice into a fallback',()=>{
  const {items,outside}=tidy([kentucky,foreign,alaska]);
  assert.equal(items.length,1);
  assert.equal(outside,'');
});
test('reverse lookup skips foreign results even on the US side of the margin',async t=>{
  t.mock.method(globalThis,'fetch',async()=>Response.json({features:[foreign]}));
  const result=await addressAt(42.33,-83.04);
  assert.equal(result.title,'42.33000, -83.04000');
});
test('a pin uses the first eligible US address',async t=>{
  const detroit=feature('Detroit',42.33,-83.04,'Michigan');
  t.mock.method(globalThis,'fetch',async()=>Response.json({features:[foreign,detroit]}));
  assert.equal((await addressAt(42.33,-83.04)).title,'Detroit');
});
test('typed coordinates use the same lower 48 test as pins',async()=>{
  await assert.rejects(search('45.50, -73.57'),/lower 48/);
  assert.equal((await search('42.33, -83.04')).items[0].lat,42.33);
});
