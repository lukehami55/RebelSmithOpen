import test from 'node:test';
import assert from 'node:assert/strict';
import {townOf} from './towns.js';

const square=(name,subtype,a,b,holes=[])=>({type:3,tags:{'@name':name,subtype,class:'land'},geom:[{outer:[[a,a],[a,b],[b,b],[b,a]],holes}]});
test('the locality is named before its township, and nothing outside both',()=>{
  const list=[square('Wide Township','localadmin',0,10),square('Somewhere','locality',2,4),square('A Neighborhood','neighborhood',2,3)];
  assert.equal(townOf(list,3,3),'Somewhere');
  assert.equal(townOf(list,8,8),'Wide Township');
  assert.equal(townOf(list,20,8),'');
});
test('a city that has grown into a township is the one named',()=>{
  const town=square('Franklin','locality',0,10),city={type:3,tags:{'@name':'Ames','subtype':'locality',class:'land'},geom:[{outer:[[0,0],[0,6],[2,6],[2,5],[3,5],[3,6],[6,6],[6,0]],holes:[]}]};
  assert.equal(townOf([town,city],4,4),'Ames');
  assert.equal(townOf([city,town],8,8),'Franklin');
});
test('a hole in a town is not the town',()=>{
  assert.equal(townOf([square('Ring','locality',0,10,[[[4,4],[4,6],[6,6],[6,4]]])],5,5),'');
});
