import test from 'node:test';
import assert from 'node:assert/strict';
import {kindOf,score} from './place-match.js';

const topgolf={n:'Topgolf',b:'Topgolf',c:'golf_course sports_and_recreation_venue golf_course'},bp={n:'BP',b:'bp',c:'gas_station automotive gas_station'};
test('names and brands match by the beginnings of their words',()=>{
  assert.ok(score('topgolf',topgolf)>.9);
  assert.ok(score('topg',topgolf)>.7);
  assert.ok(score('top golf',topgolf)>.6,'words run together');
  assert.equal(score('topgolf',bp),0);
  assert.equal(score('golfer',topgolf),0);
});
test('a kind of place matches what it is',()=>{
  assert.deepEqual(kindOf('Gas'),kindOf('gas station'));
  assert.ok(score('gas',bp)>0);
  assert.equal(score('gas',topgolf),0);
  assert.equal(kindOf('topgolf'),null);
  assert.ok(kindOf('coffee'));
});
