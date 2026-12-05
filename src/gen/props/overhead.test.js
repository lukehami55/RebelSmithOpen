import test from 'node:test';
import assert from 'node:assert/strict';
import {overheadShare,tallOf} from './overhead.js';

const street={cls:'residential',rural:false};
test('cores and freeways carry no overhead line', () => {
  assert.equal(overheadShare(street,{biome:'south',cover:.6}),0);
  assert.equal(overheadShare({...street,cls:'primary'},{biome:'northeast',tall:3}),0);
  assert.equal(overheadShare({...street,freeway:true},{biome:'south'}),0);
  assert.equal(overheadShare({...street,cls:'service',service:'driveway'},{biome:'south'}),0);
});
test('new subdivisions bury it, old streets and rural roads keep it', () => {
  const old=overheadShare(street,{biome:'midwest',year:1938}),fresh=overheadShare(street,{biome:'midwest',year:1994});
  assert.ok(old>.7 && fresh<.06);
  assert.ok(overheadShare({...street,rural:true},{biome:'midwest',year:1994})>=.6);
});
test('the alley takes the line from the street before it', () => {
  const alley={cls:'service',service:'alley',rural:false};
  assert.ok(overheadShare(alley,{biome:'midwest',year:1925})>.8);
  assert.ok(overheadShare(street,{biome:'midwest',year:1925,alley:true})<.1);
});
test('a building is as tall as its tallest part', () => {
  assert.equal(tallOf({height:0,parts:[{height:236},{height:20}]}),236);
  assert.equal(tallOf({levels:3}),9.899999999999999);
  assert.equal(tallOf({}),null);
});
test('a county road with farmsteads keeps its line, a sparse subdivision street does not', () => {
  assert.ok(overheadShare({cls:'unclassified',rural:false,density:.83},{biome:'midwest',year:1996,farm:true})>=.6);
  assert.ok(overheadShare({cls:'unclassified',rural:false,density:.83},{biome:'midwest',year:1996})<.06,'no fields: a suburb');
  assert.ok(overheadShare({cls:'residential',rural:false,density:.83},{biome:'midwest',year:1996,farm:true})<.06);
  assert.ok(overheadShare({cls:'tertiary',rural:false,density:3},{biome:'midwest',year:1996})<.06);
});
