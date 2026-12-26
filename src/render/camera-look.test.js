import assert from 'node:assert/strict';
import test from 'node:test';
import {asked,FILM,filmGLSL,METER,metered,weigh} from './camera-look.js';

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
test('the street camera is a trial: only a tool that asks for it gets it, whole or in parts',()=>{
  const off=asked('?camera=street'),all=asked('?qa=1&camera=street'),one=asked('?qa=1&camera=lens,white:2,power:x');
  assert.ok(!off.lens && !off.film && all.lens && all.meter && all.film && all.chroma && one.lens && !one.film);
  assert.deepEqual(one.set({white:8,power:1}),{white:2,power:1});
  assert.equal(METER.street,0);
});
test('a street camera weighs the street, not the sky',()=>{
  const sum=(a,b,street)=>{let s=0;for (let y=a;y<b;y+=.01) s+=weigh(y,street);return s;};
  assert.ok(sum(.56,1,1)/sum(0,1,1)<.25 && sum(.56,1,0)/sum(0,1,0)>.25);
  assert.equal(weigh(.1,0),1);assert.equal(weigh(.9,0),.5);
});
