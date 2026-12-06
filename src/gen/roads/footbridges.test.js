import test from 'node:test';
import assert from 'node:assert/strict';
import {footbridges} from './footbridges.js';

const path=(id,points)=>({id,cls:'footway',bridge:true,level:1,points,box:[Math.min(...points.map(p=>p[0])),Math.min(...points.map(p=>p[1])),Math.max(...points.map(p=>p[0])),Math.max(...points.map(p=>p[1]))]});

test('a span that ends on the middle of a long ramp joins it there', () => {
  const ramp=path('ramp',[[0,0],[30,0],[60,0]]),span=path('span',[[30,0],[30,25]]);
  const edges=footbridges([ramp,span],[],[-100,-100,100,100]);
  assert.equal(edges.length,3);
  const s=edges.find(e=>e.id==='foot:span');
  assert.equal(s.a.edges.length,3);
});
