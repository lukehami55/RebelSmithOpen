import test from 'node:test';
import assert from 'node:assert/strict';
import {byName,marked,nearby} from './nearby.js';

const origin={centerLat:40,centerLon:-90,mPerDegLat:111000,mPerDegLon:85000};
const at=(id,x,z,r=1)=>({id,tags:{id},geo:[40-(z+r)/111000,-90+(x-r)/85000,40-(z-r)/111000,-90+(x+r)/85000]});
const ids=list=>list.map(f=>f.id);

test('what may reach the bounds, in the order of the layer',()=>{
  const list=[at('far',900,0),at('in',10,10),at('edge',104,50),at('across',-500,50,700),at('beyond',120,50),at('north',50,-4)];
  assert.deepEqual(ids(nearby(list,[0,0,100,100],origin,5)),['in','edge','across','north']);
  assert.deepEqual(ids(nearby(list,[0,0,100,100],origin,30)),['in','edge','across','beyond','north']);
  assert.deepEqual(nearby(undefined,[0,0,1,1],origin),[]);
});
test('a feature that cannot say where it lies, and one that is marked, are always among them',()=>{
  const list=[at('far',9000,0),{id:'mute',tags:{}},at('tower',5000,0)];let asked=0;
  const towers=()=>marked(list,'tower',f=>{asked++;return f.id==='tower';});
  assert.deepEqual(ids(nearby(list,[0,0,100,100],origin,0,towers())),['mute','tower']);
  towers();
  assert.equal(asked,3,'asked once of each');
});
test('by name',()=>{
  const list=[at('a',0,0),at('b',0,0),at('a',9,9),{id:7,tags:{}}];
  assert.equal(byName(list).get('a').length,2);
  assert.equal(byName(list).get('7')[0],list[3]);
});
