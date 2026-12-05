import test from 'node:test';
import assert from 'node:assert/strict';
import {sightShut} from './fleet.js';

// A car 30 m inside a garage side, on its second deck (eye heights relative to that deck).
test('a car deep in a covered deck is shut from a drone above and from the street below at a short reach',()=>{
  assert.equal(sightShut(30,95,250),true,'drone 95 m up, 250 m off');
  assert.equal(sightShut(30,-15,80),true,'street 15 m below a fifth deck, 80 m off');
});
test('a car is never shut where the eye looks level into its deck, or where it stands at the side',()=>{
  for (const h of [120,200,400,600]) {
    assert.equal(sightShut(30,1.2,h),false,`eye at deck level ${h} m off`);
    assert.equal(sightShut(0,95,h),false,'at the side');
  }
  assert.equal(sightShut(30,-3,400),false,'street, far: the line runs nearly level');
});
test('the margin: shut only past the clear height, half a storey and the ramp; from below, past the spandrel',()=>{
  // Exactly where the line to the sill meets 3.2 m + half a storey + the ramp at the side: not shut a little before, shut a little after.
  const e=20,top=3.2+1.75+.07*e,h=e*(95-.15)/(top-.15);
  assert.equal(sightShut(e,95,h*1.02,1.45,1,.07*e),false);
  assert.equal(sightShut(e,95,h*.98,1.45,1,.07*e),true);
  // From the street 6 m below, a sedan's roof (1.45) over a 1 m spandrel on a level deck: shut once the line has fallen .45 m at the side.
  const hb=e*(1.45+6)/.45;
  assert.equal(sightShut(e,-6,hb*1.02,1.45,1,0),false);
  assert.equal(sightShut(e,-6,hb*.98,1.45,1,0),true);
  // No spandrel (the ground deck): the roof line must fall past the deck itself.
  assert.equal(sightShut(e,-6,hb*.98,1.45,0,0),false);
});
