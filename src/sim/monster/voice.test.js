import test from 'node:test';
import assert from 'node:assert/strict';
import {VOICES,voice} from './voice.js';

test('every voice is whole: no gaps in the numbers, no clipping, silent at its end',()=>{
  for (const kind of VOICES) {
    const d=voice(kind,12000);
    let top=0,sum=0;
    for (const v of d) {assert.ok(Number.isFinite(v),kind);top=Math.max(top,Math.abs(v));sum+=v*v;}
    assert.ok(top<=.901 && top>.5,kind);
    assert.ok(Math.sqrt(sum/d.length)>.03,`${kind} is heard`);
    assert.ok(Math.abs(d.at(-1))<.01,kind);
  }
});
