import test from 'node:test';
import assert from 'node:assert/strict';
import {settledOdds,streetKerbs} from './street-kerbs.js';

const road=(id,name,a,b,cls='residential')=>({id,name,cls,points:[a,b],names:[a.join(),b.join()]});
const settle=(roads,kerbs,may=()=>true)=>streetKerbs(roads,{read:r=>kerbs[r.id]==null?null:{kerb:kerbs[r.id],band:-6},names:r=>r.names,may});

test('a doubtful piece of a kerbed street among kerbed streets is kerbed, and one among bare lanes is not',()=>{
  const a=road(1,'Oak',[0,0],[100,0]),b=road(2,'Oak',[100,0],[200,0]),c=road(3,'Elm',[100,0],[100,90]);
  assert.ok(settle([a,b,c],{1:.4,2:.95,3:.9})(a).kerb>.6);
  assert.ok(settle([a,b,c],{1:.6,2:.1,3:.1})(a).kerb<.2);
});

test('a piece with no neighbours that speak answers for itself',()=>{
  const a=road(1,'Oak',[0,0],[100,0]),b=road(2,'Oak',[100,0],[200,0]);
  const own=settle([a],{1:.95})(a);
  assert.equal(own.own,undefined);
  assert.ok(own.kerb>.5);
  assert.deepEqual(settle([a,b],{1:.95},r=>r!==b)(a),own,'one that may not speak changes nothing');
});

test('the same pieces settle the same way in whatever order they are held',()=>{
  const list=[road(1,'Oak',[0,0],[100,0]),road(2,'Oak',[100,0],[200,0]),road(3,'Oak',[200,0],[300,0]),road(4,'Elm',[200,0],[200,90],'tertiary')],kerbs={1:.3,2:.7,3:.8,4:.9};
  const one=list.map(settle(list,kerbs)),two=list.map(settle(list.toReversed(),kerbs));
  one.forEach((r,i)=>assert.ok(Math.abs(r.kerb-two[i].kerb)<1e-12));
});

test('a clear band of a walk helps, a lack of one does not settle it',()=>{
  assert.ok(settledOdds({alone:.45,band:16})>.75);
  assert.ok(settledOdds({alone:.97,band:-20})>.5);
});

test('turf standing above the pavement speaks for a kerb, a ditch and lush grass against one',()=>{
  const plain=settledOdds({alone:.5,step:0});
  assert.ok(settledOdds({alone:.5,step:.08,green:.1})>plain+.15);
  assert.ok(settledOdds({alone:.5,step:-.15,green:.1})<.25);
  assert.ok(settledOdds({alone:.5,step:0,green:.35})<plain-.3);
  assert.equal(settledOdds({alone:.5,step:-9}),settledOdds({alone:.5,step:-.25}),'a cliff beside a road counts as a ditch');
});

test('where the ground\'s step is not known a green verge never takes a kerb away',()=>{
  // A town street of 1992 with grass under trees behind its kerb, as it was read.
  const seen={alone:.472,meets:.582,band:5.155};
  assert.ok(Math.abs(settledOdds({...seen,step:null,green:.2})-.66)<.005);
  for (const green of [null,-.1,.1,.35,.6]) assert.equal(settledOdds({...seen,step:null,green}),settledOdds(seen));
});

test('lush lawns take no kerb away where they stand above the street; where they lie level with it or lower they do',()=>{
  // A residential street of a town in the Midwest, concrete gutters on both sides, as it was read; and the same with the ground lower.
  const seen={alone:.508,own:.577,meets:.714,band:-1.796,green:.382};
  assert.ok(settledOdds({...seen,step:.079})>.5);
  for (const step of [.01,0,-.05]) assert.ok(settledOdds({...seen,step})<.2);
  assert.ok(settledOdds({alone:.2,meets:.2,band:-3,step:.079,green:.382})<.1,'what was no kerb without the ground is none for that');
});
