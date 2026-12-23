import test from 'node:test';
import assert from 'node:assert/strict';
import {bestDays,yearOf} from './season-climate.js';
import {env} from './environment.js';
import {carried} from './light-field.js';
import {placeSeason,setSeason} from './season.js';

test('leaf drop overlaps the colour change in cold uplands and lowlands',()=>{
  for (const site of [[45,-93.4,280],[39.25,-106.3,3100]]) {
    const year=yearOf(...site);
    let overlap=0;
    for (let day=250;day<=330;day++) {
      const s=year.at(day/365);
      if (s.leaf<.99 && s.autumn<.99) overlap++;
    }
    assert.ok(overlap>=3);
  }
});

test('runoff outlasts thin spring snow and stays aligned across the two shader paths',()=>{
  placeSeason(45,-93.4,280);
  const thaw=setSeason(.29);
  assert.ok(thaw.snow<.2 && thaw.wet>.2 && thaw.wet>thaw.snow);
  assert.equal(env.uWet.value,thaw.wet);
  assert.equal(carried[5].r,thaw.wet);
  assert.equal(env.season.height,280);
  assert.equal(setSeason(.54).wet,0);
  for (const place of [[45,-93.4,280],[39.25,-106.3,3100],[47.6,-122.3,50],[33.45,-112.07,340]]) {
    const year=yearOf(...place);
    let last=year.at(0);
    for (let day=0;day<=365;day+=.5) {
      const s=year.at(day/365);
      assert.ok(s.wet>=0 && s.wet<=1 && Math.abs(s.wet-last.wet)<.08);
      last=s;
    }
  }
});

test('the best autumn and spring days follow the place, and are none where nothing turns or flowers',()=>{
  const best=(...site)=>{const year=yearOf(...site),b=bestDays(year);return {...b,then:b.autumn===null?null:year.at(b.autumn),flower:b.spring===null?null:year.at(b.spring)};};
  const vermont=best(43.6,-72.5,215),georgia=best(33.75,-84.4,320),rockies=best(39.25,-106.3,3100);
  for (const b of [vermont,georgia,rockies]) assert.ok(b.then.autumn>.85 && b.then.leaf>.6 && b.then.snow<.2 && b.flower.bloom>.85);
  assert.ok(rockies.autumn<vermont.autumn && vermont.autumn<georgia.autumn);
  assert.ok(georgia.spring<vermont.spring && vermont.spring<rockies.spring);
  assert.deepEqual([best(25.8,-80.2,2).autumn,best(33.45,-112,340).autumn],[null,null]);
});
