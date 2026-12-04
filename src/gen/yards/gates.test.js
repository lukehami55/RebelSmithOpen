import test from 'node:test';
import assert from 'node:assert/strict';
import {leafOf} from './gates.js';
import {meetWall} from './fences.js';
import {nearestGroup} from '../../data/housing.js';

test('a gate leaf hangs on its first post and swings toward the yard', () => {
  const l=leafOf({a:[0,0],b:[1,0],swing:[0,-1]});
  assert.ok(Math.abs(l.x)<.1 && l.length>.8 && l.length<1);
  assert.ok(l.uz<-.8,'opened toward -z');
  assert.ok(leafOf({a:[0,0],b:[1,0],swing:[0,1]}).uz>.8);
});

test('a return fence stops at the real wall, not at the box round the house', () => {
  const ring=[[0,0],[10,0],[10,4],[6,4],[6,8],[0,8]];       // an L: the box would reach z=8 everywhere
  const p=meetWall([8,12],[8,8],ring);
  assert.ok(Math.abs(p[0]-8)<1e-9 && Math.abs(p[1]-4)<1e-9);
  assert.equal(meetWall([20,12],[20,8],ring),null);
});

test('the nearest census group answers', () => {
  const g=nearestGroup([{x:0,z:0,year:1950},{x:100,z:0,year:1990}],70,5);
  assert.equal(g.year,1990);
});
