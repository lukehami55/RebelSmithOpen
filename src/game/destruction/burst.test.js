import test from 'node:test';
import assert from 'node:assert/strict';
import {provingGround} from '../../../tools/look/what-breaks.mjs';

const ground=await provingGround();
const what=(kind,o)=>ground.shoot(kind,o);

test('a rocket beside a wooden shed leaves no shed, and no large part of one',()=>{
  const s=what('yard.shed');
  assert.equal(s.what,'apart');
  assert.ok(s.pieces>40);
  assert.equal(s.bodies,'0/1');
});
test('further off it stands, or loses only its near side',()=>{
  assert.match(what('yard.shed',{gap:7}).what,/stands|broken near/);
});
test('steel posts bend over at the foot, in one length',()=>{
  for (const kind of ['lamp.street','sport.lightPole','pole.utility']) assert.equal(what(kind).what,'over',kind);
});
test('what is large and heavy breaks where it was struck and stands elsewhere, solid, and a second blow takes more',()=>{
  for (const kind of ['industry.container','grandstand.rows10','rural.mausoleum']) {
    const one=what(kind),three=what(kind,{shots:3});
    assert.ok(one.left>.3 && one.left<.95,kind+' '+one.left);
    assert.ok(!one.bodies.startsWith('0/'),kind);
    assert.ok(three.left<one.left,kind+' again');
  }
});
test('nothing as tall as a table is left untouched beside a rocket, but heaps of earth and beds on a roof',()=>{
  for (const kind of ['utility.cabinet','lot.accessible','shade.pavilion','industry.busBay','pylon','industry.rtg','site.canopy','play.dome']) assert.notEqual(what(kind).what,'stands',kind);
});
test('nothing hangs in the air after it',()=>{
  for (const kind of ['shelter','site.shelter','play.swingBay','aquatic.tube','rural.grainBin','shade.pergola']) assert.equal(what(kind).hanging,0,kind);
});
test('a game that goes back in time gets the thing whole, or as broken as it then was',()=>{
  const whole=what('industry.container',{back:true});
  assert.deepEqual([whole.what,whole.bodies],['stands','1/1']);
  const torn=what('industry.container',{shots:2,back:true});
  assert.ok(torn.left>.3 && torn.again && torn.seen,JSON.stringify(torn));
});
