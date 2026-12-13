import test from 'node:test';
import assert from 'node:assert/strict';
import {frame} from './poly.js';
import {heightAt,ridgeOf,solid,mappedProfile} from './roof.js';
import {designHouse,designTownhouse} from './houseplan.js';
import {apartmentSolids} from './apartment.js';
import {measuredPitch} from './massroof.js';

function house(b,extra={}) {
  const f=frame(32,-12,0),local=[[-8,-5],[8,-5],[8,5],[-8,5]];
  return {b,f,reg:{frame:f,local,ring:local.map(pt=>f.world(...pt)),orthogonal:true,box:[-8,-5,8,5]},
    area:160,noGarage:true,old:false,style:{roofCode:0},front:1,massing:{storeys:2,mapped:0},
    random:()=>.25,district:{pitch:.4,hip:.9,over:.4,group:'northeast'},model:{front:'gable',porch:'stoop'},
    tile:{},lift:.2,finish:{flatChance:0,hip:true},...extra};
}

test('mapped gables keep the stated ridge height, compass and orientation over district habits',()=>{
  const b={roofShape:'gabled',roofHeight:2.4,height:8.4,roofOrientation:'across'};
  const d=designHouse(house(b)),s=d.solids[0];
  assert.equal(d.solids.length,1);
  assert.equal(s.axis,'v');
  assert.equal(s.planes.length,2);
  assert.ok(Math.abs(ridgeOf(s)-s.eave-2.4)<1e-6);
  assert.ok(Math.abs(ridgeOf(s)+.2-b.height)<1e-6);
  const n=designHouse(house({...b,roofDirection:0}));
  assert.equal(n.axis,'u');
  const flat=designTownhouse(house({roofShape:'flat'}));
  assert.ok(flat.solids.every(o=>o.type==='flat'));
  assert.ok(flat.doors.length>0);
});

test('a mapped single slope descends in world space, including a rotated wing',()=>{
  const b={roofShape:'skillion',roofDirection:90,roofHeight:1.5},wing={rect:[-5,-3,5,3],rot:Math.PI/6};
  const f=frame(0,0,Math.PI/3);
  const profile=mappedProfile(b,'shed',f,wing,.4,3.1);
  const s=solid({...wing,eave:3,...profile});
  assert.ok(heightAt(s,...f.local(-2,0))>heightAt(s,...f.local(2,0)));
  assert.ok(Math.abs(ridgeOf(s)-4.5)<1e-6);
});

test('apartments and civic walls share mapped roofs without overriding reliable survey planes or spanning courtyards',()=>{
  const p=house({roofShape:'hipped',roofHeight:2.1,height:9,levels:2});
  assert.equal(apartmentSolids(p).solids[0].planes.length,4);
  const q=measuredPitch(p,0);
  assert.ok(Math.abs(q.eave-6.9)<1e-6);
  assert.ok(Math.abs(ridgeOf(q.solids[0])-9)<1e-6);
  p.obs={good:true,flat:true,eave:6.5};
  assert.equal(measuredPitch(p,0),null);
  assert.equal(apartmentSolids(p).solids,null);
  p.obs=null;p.b.holes=[[[0,0],[1,0],[1,1],[0,1]]];
  assert.equal(measuredPitch(p,0),null);
  assert.equal(apartmentSolids(p).solids,null);
  p.b={roofShape:'flat'};p.finish.flatChance=1;
  assert.equal(apartmentSolids(p).solids,null);
});
