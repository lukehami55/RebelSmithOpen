import test from 'node:test';
import assert from 'node:assert/strict';
import {unmappedWalks,walksOf} from './unmapped-walks.js';

const none={share:0,off:null,tag:null,band:{score:-2,at:6,share:0}},seen={...none,band:{score:20,at:7.5,share:.6}},mapped={...none,share:1,off:7};
const street=(walks,extra={})=>({id:'e',cls:'residential',half:4.5,length:90,curbed:true,oneway:0,facts:{},points:[[0,0],[90,0]],edging:{walks},...extra});

test('a walk the aerial shows is laid where it lies, and one across a kerbed street from it',()=>{
  assert.deepEqual(walksOf(street([none,seen])),[7.5,7.5]);
  assert.deepEqual(walksOf(street([none,seen],{curbed:false})),[null,7.5]);
  assert.deepEqual(walksOf(street([none,none])),[null,null]);
});

test('the survey\'s word goes before the picture; a mapped walk is not laid twice',()=>{
  assert.deepEqual(walksOf(street([seen,none],{facts:{walks:['no','yes']}})),[null,6.9]);
  assert.deepEqual(walksOf(street([mapped,none],{facts:{walks:['separate','separate']}})),[null,null]);
  assert.deepEqual(walksOf(street([mapped,none])),[null,null]);
});

test('no walk beside a median, on a freeway, a bridge or a gravel road',()=>{
  assert.deepEqual(walksOf(street([seen,none],{oneway:1,gap:9,cls:'primary',rank:7})),[null,null]);
  for (const extra of [{freeway:true},{bridge:true},{link:true},{facts:{surface:'gravel'}},{cls:'service'}]) assert.deepEqual(walksOf(street([seen,seen],extra)),[null,null]);
});

test('a street drawn against its traffic has its sides the other way round',()=>{
  assert.deepEqual(walksOf(street([seen,none],{oneway:true,streetReverse:true})),[null,7.5]);
  assert.deepEqual(walksOf(street([none,none],{oneway:true,streetReverse:true,facts:{walks:['no','yes']}})),[6.9,null]);
});

test('its line runs along the whole street on its own side',()=>{
  const [w]=unmappedWalks([street([none,seen],{curbed:false})]);
  assert.equal(w.sidewalk,true);
  assert.deepEqual([w.points[0],w.points.at(-1)],[[0,7.5],[90,7.5]]);
  assert.deepEqual(w.box,[0,7.5,90,7.5]);
});
