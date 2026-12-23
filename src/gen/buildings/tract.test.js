import test from 'node:test';
import assert from 'node:assert/strict';
import {wallShares,leadOf,groupMaterials,cohesion,LEADS,wallOdds} from './tract.js';
import {districtStyle} from './style.js';

const group=(key,more={})=>({key,state:39,year:1965,spread:10,brick:.35,stucco:.02,low:.6,split:.1,...more});

test('a group has one leading wall material, the same however often it is asked',()=>{
  for (let key=1;key<40;key++) assert.equal(leadOf(group(key)),leadOf(group(key)));
  const w=groupMaterials(group(7)),sum=w.reduce((s,q)=>s+q[1],0);
  assert.ok(Math.abs(sum-1)<.03,String(sum));
});

test('over many groups the leads follow the shares, the likelier material more than its share',()=>{
  const n=Object.fromEntries(LEADS.map(k=>[k,0]));
  for (let key=1;key<=3000;key++) n[leadOf(group(key*7919,{brick:.35,stucco:.02}))]++;
  const share=wallShares(group(1));
  assert.ok(n.siding/3000>share.siding && n.brick/3000>.05 && n.brick/3000<share.brick,JSON.stringify(n));
});

test('a house apart from its neighbourhood in age does not wear its lead',()=>{
  const g={...group(3),brick:.97,stucco:.01};
  const brick=w=>w.filter(q=>q[0]==='brick' || q[0]==='stone').reduce((s,q)=>s+q[1],0);
  assert.ok(brick(groupMaterials(g))>.9);
  assert.ok(brick(groupMaterials({...g,year:2015,apart:true}))<.8);
});

test('old and mixed neighbourhoods are less of a piece than tracts',()=>{
  assert.ok(cohesion({year:1925,spread:8})<cohesion({year:1965,spread:30}) && cohesion({year:1965,spread:30})<cohesion({year:1965,spread:8}));
});

test('where the table does not know, a neighbourhood is mixed and not all of one doubtful kind',()=>{
  const most=brick=>{let sum=0;for (let key=1;key<=200;key++) {const w=groupMaterials(group(key*7919,{brick})),of=q=>q[0]==='brick' || q[0]==='stone',b=w.filter(of).reduce((s,q)=>s+q[1],0);sum+=Math.max(b,1-b)/200;}return sum;};
  assert.ok(most(.47)<.8 && most(.47)>.65,String(most(.47)));
  assert.ok(most(.15)>.93,String(most(.15)));
});

test('a neighbourhood looks the same from any spot of it, whichever tile asks',()=>{
  const region={biome:'midwest'},a=districtStyle(100,80,region,'mid',1,group(11)),b=districtStyle(900,-340,region,'mid',1,group(11));
  assert.deepEqual(a.models,b.models);
  assert.deepEqual(a.siding,b.siding);
  assert.notDeepEqual(a.models,districtStyle(100,80,region,'mid',1,group(12)).models);
});

test('a wall is as sure as the share of its family in the neighbourhood',()=>{
  const built={key:1,year:1965,spread:9,brick:.7,stucco:.1};
  assert.equal(wallOdds(built,'brick'),.7);
  assert.ok(Math.abs(wallOdds(built,'shake')-.2)<1e-9 && Math.abs(wallOdds(built,'lap')-.2)<1e-9);
  assert.equal(wallOdds(null,'lap'),null);
});
