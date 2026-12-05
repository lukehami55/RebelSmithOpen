import test from 'node:test';
import assert from 'node:assert/strict';
import {chargedShot,clicking} from './charge.js';
import {readShot} from './shot.js';

const SAMPLE={type:'shot',x:.5,y:.45,speed:16,motion:[0,1.1,15.9],depth:3.35,height:1.2,contactX:0};

test('a charged shot is read as a tracker shot at every power and lean', () => {
  for (const power of [0,.25,.5,.75,1]) for (const tilt of [-1,0,1]) {
    const shot=readShot(chargedShot(SAMPLE,power,tilt));
    assert.ok(shot && shot.motion,`power ${power} tilt ${tilt}`);
  }
});

test('more charge goes faster; a tap barely lets go; about nine tenths is the ordinary throw; dragging up climbs more', () => {
  const pace=p=>Math.hypot(...chargedShot(SAMPLE,p).motion);
  assert.ok(pace(.2)<pace(.6) && pace(.6)<pace(1));
  assert.ok(Math.abs(pace(.88)/Math.hypot(...SAMPLE.motion)-1)<.02);
  assert.ok(pace(.15)<.12*Math.hypot(...SAMPLE.motion)); // a tap of a fifth of a second
  assert.ok(chargedShot(SAMPLE,.5,1).motion[1]>chargedShot(SAMPLE,.5,0).motion[1]);
  assert.ok(chargedShot(SAMPLE,.5,-1).motion[1]<chargedShot(SAMPLE,.5,0).motion[1]);
});

test('only ?click asks for it', () => {
  assert.equal(clicking(new URLSearchParams('mode=destruction')),false);
  assert.equal(clicking(new URLSearchParams('mode=destruction&click')),true);
  assert.equal(clicking(new URLSearchParams('click=1')),true);
});
