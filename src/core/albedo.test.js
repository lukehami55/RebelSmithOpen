import assert from 'node:assert/strict';
import test from 'node:test';
import {ASPHALT,LIT,LIT_TOP,lampGain,measured} from './albedo.js';
import {setRoadLook} from './roadlook.js';
import {asphaltTone} from '../gen/roads/pavement.js';

test('asphalt gives back what was measured, and each part can be taken back alone',()=>{
  for (const [level,low,high] of [[0,.05,.07],[.48,.1,.12],[.88,.14,.155]]) assert.ok(asphaltTone(level)>low && asphaltTone(level)<high,`${level}`);
  assert.equal(asphaltTone(1),ASPHALT[0]+ASPHALT[1]);
  setRoadLook('islands,wear,oldroad');
  assert.ok(!measured('road') && Math.abs(asphaltTone(1)-.365)<1e-9 && !lampGain());
  setRoadLook('islands,wear,oldnight');
  assert.ok(measured('road') && !lampGain());
  setRoadLook('islands,wear');
  assert.ok(lampGain().startsWith('#define LAMP_GAIN') && lampGain('x>1.').includes('x>1.?'));
});
test('under lamps a paler road is never darker, and concrete stays as it is',()=>{
  const lit=a=>a*Math.min(LIT,Math.max(1,LIT_TOP/a));
  for (let a=.04;a<.8;a+=.01) assert.ok(lit(a+.01)>=lit(a)-1e-12);
  assert.equal(lit(.4),.4);assert.equal(lit(.7),.7);
  // As bright as before the change, from the newest street to all but the palest.
  for (let level=0;level<=.85;level+=.05) assert.ok(lit(asphaltTone(level))>=.045+.32*level**1.3,`${level}`);
});
