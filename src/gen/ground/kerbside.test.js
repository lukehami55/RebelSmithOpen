import {test} from 'node:test';
import assert from 'node:assert/strict';
import {kerbsideClass} from './parking.js';

const bld=(kind,x,z,area,height)=>({kind,b:{box:[x-10,z-10,x+10,z+10]},f:{area,height}});
test('kerb stalls by shops and offices fill by day, by homes they empty',()=>{
  const tile={buildingPlan:{buildings:[bld('office',0,15,1800,30),bld('house',200,15,140,6)]},vectors:{zones:[]}};
  const [shop,home,lot]=kerbsideClass([{x:0,z:0,curb:true},{x:200,z:0,curb:true},{x:0,z:0}],tile);
  assert.equal(shop.park,6);assert.equal(home.park,3);assert.equal(lot.park,undefined);
});
