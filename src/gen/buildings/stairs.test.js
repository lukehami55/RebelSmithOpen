import test from 'node:test';
import assert from 'node:assert/strict';
import {layFlight,MAX_RISE} from './stairs.js';
import {claddingShares,MATERIALS} from './cladding.js';
import {streetGrade} from './plan.js';
import {frame} from './poly.js';

test('a flight lands on the ground with equal rises no steeper than the code allows', () => {
  for (const [from,slope] of [[.6,0],[1.6,0],[2.4,.05],[1.2,-.08],[3.3,.02]]) {
    const f=layFlight(from,o=>o*slope,1);
    assert.ok(f.rise<=MAX_RISE+1e-9,`rise ${f.rise}`);
    assert.ok(Math.abs(from-(f.n+1)*f.rise-f.foot)<1e-9);
    assert.ok(Math.abs(f.foot-f.end*slope)<1e-9,'foot is the grade where the flight ends');
  }
  assert.equal(layFlight(.1,()=>0,1).n,0);
});

test('survey shares are a distribution of the six materials', () => {
  const s=claddingShares(27,1975);
  assert.equal(s.length,MATERIALS.length);
  assert.ok(Math.abs(s.reduce((a,b)=>a+b,0)-1)<1e-9);
  assert.ok(s[0]>s[2],'Minnesota of the seventies: more siding than brick');
  assert.ok(claddingShares(48,1985)[2]>.5,'Texas of the eighties is mostly brick');
  assert.equal(claddingShares(99,1985),null);
});

test('a house on a slope counts its storeys from the street side', () => {
  const reg={box:[-6,-5,6,5],frame:frame(0,0,0)},obs={good:true,flat:false,ground:100,eave:7.9,ridge:10,p95:9.8,planes:[{a:0,b:0,c:8}]};
  const tile={rawHeight:(x,z)=>100-z*.25};               // falls toward +z
  const front=streetGrade(obs,reg,3,tile,'house');         // side 3 faces -v: uphill
  assert.ok(front.eave<6.6 && front.ground>101,'measured from the uphill street');
  assert.equal(streetGrade(obs,reg,1,tile,'house'),obs,'downhill street keeps the measure');
  assert.equal(streetGrade({...obs,flat:true},reg,3,tile,'house').eave,7.9);
});
