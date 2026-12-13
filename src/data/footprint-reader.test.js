import test from 'node:test';
import assert from 'node:assert/strict';
import {footprintReader,selectBuildings} from './building-footprints.js';

test('ownership and surroundings share projections but select independent building records',()=>{
  const origin={centerLat:0,centerLon:0,mPerDegLat:1,mPerDegLon:1},read=footprintReader(origin);
  const square=(x,d)=>[[-2,x],[-2,x+d],[-2-d,x+d],[-2-d,x]];
  const item=(id,x)=>({type:3,id,tags:{facade_color:'#bA3',roof_color:'#15c'},geom:[{outer:square(x,10),holes:[square(x+2,2)]}]});
  const tiles=[{building:[item(1,2),item(2,19)]}],own=[0,0,20,20],near=[-5,-5,40,40];
  const owned=selectBuildings(tiles,[],own,origin,{read});
  const halo=selectBuildings(tiles,[],near,origin,{read,touching:true});
  assert.deepEqual(owned,selectBuildings(tiles,[],own,origin));
  assert.deepEqual(halo,selectBuildings(tiles,[],near,origin,{touching:true}));
  assert.equal(owned.returned,1);
  assert.equal(halo.returned,2);
  assert.equal(owned.buildings[0].facadeColor,'#bbAA33');
  assert.equal(owned.buildings[0].roofColor,'#1155cc');
  assert.equal(owned.buildings[0].outer,read(tiles[0].building[0].geom[0]).outer);
  assert.equal(owned.buildings[0].holes,halo.buildings[0].holes);
  owned.buildings[0].kind='retail';
  assert.notEqual(halo.buildings[0].kind,'retail');
});
