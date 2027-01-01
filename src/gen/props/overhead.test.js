import test from 'node:test';
import assert from 'node:assert/strict';
import {overheadShare,streetSettings,tallOf} from './overhead.js';

const street={cls:'residential',rank:4,rural:false,density:20},road={cls:'secondary',rank:6,rural:false,density:6},open={...road,rural:true,density:.1};
test('cores and freeways carry no overhead line', () => {
  assert.equal(overheadShare(street,{biome:'south',cover:.7}),0);
  assert.equal(overheadShare({...road,cls:'primary'},{biome:'northeast',tall:3}),0);
  assert.equal(overheadShare({...street,freeway:true},{biome:'south'}),0);
  assert.equal(overheadShare({...street,cls:'service',rank:1,service:'driveway'},{biome:'south'}),0);
});
test('new subdivisions bury it, old streets keep it, and a main road keeps it whatever the homes behind it', () => {
  assert.ok(overheadShare(street,{biome:'northeast',year:1938})>.7 && overheadShare(street,{biome:'northeast',year:1994})<.3);
  // Behind the lots in the Midwest, on the plains and in California.
  for (const biome of ['plains','california']) assert.ok(overheadShare(street,{biome,year:1965})<.35 && overheadShare(street,{biome:'northeast',year:1965})>.65);
  assert.ok(overheadShare(street,{biome:'midwest',year:1965})>=.7 && overheadShare(street,{biome:'midwest',year:1985})<.1 && overheadShare(street,{biome:'midwest',year:null})<.5);
  for (const year of [1938,1994,null]) assert.ok(overheadShare(road,{biome:'midwest',year})>=.8,`main road, homes of ${year}`);
});
test('the main street of a town and the streets of a campus seldom have a line; a main road through loose blocks does', () => {
  const main={...road,density:16};
  for (const [e,o] of [[{...main,density:34},{}],[main,{cover:.34}]]) assert.ok(overheadShare(e,{biome:'south',year:1938,...o})<.2);
  assert.ok(overheadShare(main,{biome:'south',year:1938,cover:.15})>=.8);
  for (const e of [main,street]) assert.ok(overheadShare(e,{biome:'south',year:1938,campus:1})<.1 && overheadShare(e,{biome:'south',year:1938,campus:.5})<=.25);
  // Never more than the street would have had without it.
  assert.equal(overheadShare({...street,freeway:true},{biome:'south',campus:1}),0);
  const zone=(x0,x1,kind='university')=>({id:'z'+x0,kind,subtype:'education',outer:[[x0,-9],[x1,-9],[x1,109],[x0,109]],holes:[],box:[x0,-9,x1,109]}),edge={...main,id:'e',half:4,length:100,points:[[0,0],[0,100]],box:[0,0,0,100]};
  const of=zones=>streetSettings({vectors:{zones,buildings:[]},network:{edges:[edge]},region:{biome:'south'}})(edge).campus;
  assert.ok(of([zone(-90,90)])>.9 && Math.abs(of([zone(5,90)])-.5)<.01 && of([])===0 && of([zone(-90,90,'school')])===0);
});
test('the alley takes the line from the street before it', () => {
  const alley={cls:'service',rank:1,service:'alley',rural:false};
  assert.ok(overheadShare(alley,{biome:'midwest',year:1925})>.8 && overheadShare(alley,{biome:'midwest',year:1995})<.2);
  for (const e of [street,road]) assert.ok(overheadShare(e,{biome:'midwest',year:1925,alley:true})<=.1);
});
test('a building is as tall as its tallest part', () => {
  assert.equal(tallOf({height:0,parts:[{height:236},{height:20}]}),236);
  assert.equal(tallOf({levels:3}),9.899999999999999);
  assert.equal(tallOf({}),null);
});
test('a country road has its line whether or not anybody lives on it; a bypass has none', () => {
  assert.ok(overheadShare({...open,density:0},{biome:'midwest',year:1996,farm:true})>=.8);
  assert.ok(overheadShare({cls:'unclassified',rank:4,rural:true,density:.4},{biome:'midwest',year:1996})>=.8);
  assert.ok(overheadShare({cls:'residential',rank:4,rural:false,density:.83},{biome:'midwest',year:1996,farm:true})<.1,'a sparse new subdivision');
  assert.ok(overheadShare({...open,density:0,oneway:true,divided:true},{biome:'midwest'})<.3);
  assert.ok(overheadShare({...open,density:0,cls:'primary',rank:7,aadt:18000},{biome:'midwest'})<.3);
});

test('a signal mast may stand on a kerbed street island, not on a painted one or a court elsewhere (Bass Lake/Northwest)',async ()=>{
  const {islandGround}=await import('./index.js');
  const island={outer:[[0,0],[10,0],[10,6],[0,6]],box:[0,0,10,6]};
  assert.ok(islandGround([island],4,3).on?.includes('court'));
  assert.deepEqual(islandGround([{...island,paint:true}],4,3),{});
  assert.deepEqual(islandGround([island],20,3),{});
  assert.deepEqual(islandGround(undefined,4,3),{});
});
