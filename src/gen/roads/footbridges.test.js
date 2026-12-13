import test from 'node:test';
import assert from 'node:assert/strict';
import {footbridges} from './footbridges.js';
import {planStructures} from './structures.js';
import {bridgePaths,planForm} from './spans.js';

const path=(id,points)=>({id,cls:'footway',bridge:true,level:1,points,box:[Math.min(...points.map(p=>p[0])),Math.min(...points.map(p=>p[1])),Math.max(...points.map(p=>p[0])),Math.max(...points.map(p=>p[1]))]});

test('a mapped T on a simplified ramp shares its landing, a different level stays separate',()=>{
  const ramp=path('ramp',[[0,0],[60,0]]),span=path('span',[[30,.15],[30,25]]);
  for (const level of [1,2]) {
    const edges=footbridges([ramp,{...span,level}],[],[-100,-100,100,100]);
    assert.equal(edges.find(e=>e.id==='foot:span').a.edges.length,level===1?3:1);
    assert.equal(ramp.points.length,2);
  }
});

test('a span that ends on the middle of a long ramp joins it there', () => {
  const ramp=path('ramp',[[0,0],[30,0],[60,0]]),span=path('span',[[30,0],[30,25]]);
  const edges=footbridges([ramp,span],[],[-100,-100,100,100]);
  assert.equal(edges.length,3);
  const s=edges.find(e=>e.id==='foot:span');
  assert.equal(s.a.edges.length,3);
});

test('branching walks keep landings open unless structural evidence calls for a truss',()=>{
  const ramp=path('ramp',[[0,0],[30,0],[60,0]]),span=path('span',[[30,0],[30,25]]);
  const plan=paths=>{
    const edges=footbridges(paths,[],[-100,-100,100,100]);
    return bridgePaths(planStructures({edges},()=>0)).find(p=>p.id==='foot:span');
  };
  const branched=plan([ramp,span]),single=plan([span]);
  assert.equal(planForm(branched,{}),null);
  assert.equal(planForm(branched,{structure:'truss'}).form,'pony');
  assert.equal(planForm(single,{}).form,'pony');
  assert.equal(planForm(single,{structure:'beam'}),null);
});
