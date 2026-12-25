import assert from 'node:assert/strict';
import test from 'node:test';
import {FILM,filmGLSL,metered} from './camera-look.js';

test('the light meter opens in shade, closes on a bright lot, and only so far',()=>{
  assert.equal(metered(.18),1);
  assert.ok(metered(.07)>1.5 && metered(.27)<.85);
  assert.equal(metered(.001),1.75);
  assert.equal(metered(3),.8);
});
test('the film curve is written with plain numbers and leaves white a way to be reached',()=>{
  assert.doesNotMatch(filmGLSL(),/NaN|undefined|e-\d+[,)]\s*\*/);
  const w=FILM.white**FILM.power,f=x=>x**FILM.power*(1+FILM.middle**FILM.power/w)/(x**FILM.power+FILM.middle**FILM.power);
  assert.ok(f(FILM.white)>.99 && f(.18*FILM.gain)>.1 && f(.18*FILM.gain)<.25);
});
