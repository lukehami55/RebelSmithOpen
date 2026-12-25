import test from 'node:test';
import assert from 'node:assert/strict';
import {asStore,blockAt,blocksOf,gateOn,mallPlan,skylit} from './mall.js';
import {gardenEnd} from './garden.js';
import {frame} from './poly.js';
import {Sink} from './mesh.js';

// A hall 200 by 50 m with a big store at each end and one in the middle of the north side.
const ring=[[-100,-25],[-100,-45],[-160,-45],[-160,45],[-100,45],[-100,25],[100,25],[100,45],[160,45],[160,-45],[100,-45],[100,-25],[30,-25],[30,-75],[-30,-75],[-30,-25]];
const recipe=(name='Oak Ridge Mall')=>({kind:'bigbox',brand:'',id:'m',b:{id:'m',name,area:28000,box:[-160,-75,160,45],holes:[]},lots:[],reg:{ring,frame:frame(0,0,0),box:[-160,-75,160,45]}});
const places=[{name:'Oak Ridge Mall',category:'shopping_mall',confidence:.95,x:0,z:0},{name:"Harlow's",category:'department_store',confidence:.9,x:-130,z:0},{name:'JCPenney',category:'department_store',confidence:.95,x:128,z:3},{name:'A Shoe Shop',category:'shoe_store',confidence:.9,x:0,z:-50}];

test('big stores are the blocks that stand out of the hall, whichever way the outline runs',()=>{
  assert.equal(blocksOf(ring).length,3);
  assert.equal(blocksOf(ring.slice().reverse()).length,3);
  assert.equal(blocksOf([[0,0],[90,0],[90,60],[0,60]]).length,0,'a plain box has none');
});

test('stores get the names recorded in their block, and the hall keeps the mall\'s',()=>{
  const p=recipe();p.mall=mallPlan(p,places);
  assert.equal(p.mall.name,'Oak Ridge Mall');
  assert.equal(blockAt(p,-150,0).text,"Harlow's");
  assert.equal(blockAt(p,150,0).brand,'jcpenney');
  assert.equal(blockAt(p,0,-60).text,'','a shoe shop names no big store');
  assert.equal(blockAt(p,0,20),null);
  assert.equal(asStore(p,blockAt(p,150,0)).brand,'jcpenney');
  assert.deepEqual(mallPlan(recipe(),places),mallPlan(recipe(),places),'the same from every tile');
  assert.equal(mallPlan(recipe('Warehouse 4'),[]),null,'a big hall with no sign of shops is no mall');
});

test('glass runs over the hall only, on a level deck, and gates keep their distance',()=>{
  const p=recipe();p.mall=mallPlan(p,places);
  const glass=skylit(new Sink(),p,(x,z)=>Math.abs(z)<25?10:null);
  assert.ok(glass.length>3);
  for (const g of glass) assert.ok(Math.abs(g.z)<12 && Math.abs(g.x)<104,JSON.stringify(g));
  assert.equal(skylit(new Sink(),p,()=>null).length,0);
  const gates=[],e=(x,len)=>({len,role:'front',side:0,at:()=>[x,0]});
  assert.ok(gateOn(p,e(0,70),gates));assert.equal(gateOn(p,e(30,70),gates),null);assert.ok(gateOn(p,e(90,70),gates));
});

test('a home centre has its garden end away from its doors; other big stores have none',()=>{
  const p={kind:'bigbox',brand:'lowes',b:{area:11000}};
  assert.ok(gardenEnd(p,{len:120},30).s0>80);assert.ok(gardenEnd(p,{len:120},90).s1<40);
  assert.equal(gardenEnd({...p,brand:'target'},{len:120},30),null);assert.equal(gardenEnd(p,{len:40},10),null);
});
