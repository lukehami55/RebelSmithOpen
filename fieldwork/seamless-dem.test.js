import test from 'node:test';
import assert from 'node:assert/strict';
import {publishedSeamlessTile,seamlessPrefixes} from './seamless-dem.js';

test('a geographic chunk resolves to the north-west corners of adjacent 3DEP tiles',()=>{
  const single=seamlessPrefixes([-110.742,43.749,-110.738,43.751]);
  assert.deepEqual(single,[{tile:'n2400w1180',prefix:'StagedProducts/Elevation/S1M/n24w11/n2400w1180/'}]);
  const straddles=seamlessPrefixes([-110.79,43.75,-110.76,43.77]);
  assert.ok(straddles.length>=2);
  assert.ok(straddles.some(({tile})=>tile.endsWith('w1190')));
  assert.ok(straddles.some(({tile})=>tile.endsWith('w1180')));
  assert.deepEqual(seamlessPrefixes([-150.001,60,-150,60.002]),[]);
});

test('the latest exact TIFF is selected from a bounded public listing',()=>{
  const [name]=seamlessPrefixes([-110.742,43.749,-110.738,43.751]);
  const key=date=>name.prefix+`S1M_${name.tile}_${date}.tif`;
  const xml=`<ListBucketResult><Contents><Key>${key('20250808')}</Key></Contents>
    <Contents><Key>${key('20250718')}</Key></Contents>
    <Contents><Key>${key('20261202')}.xml</Key></Contents>
    <Contents><Key>unrelated_20261202.tif</Key></Contents></ListBucketResult>`;
  assert.equal(publishedSeamlessTile(xml,name),key('20250808'));
  assert.equal(publishedSeamlessTile('<ListBucketResult/>',name),undefined);
});
