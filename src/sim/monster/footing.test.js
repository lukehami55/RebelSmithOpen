import test from 'node:test';
import assert from 'node:assert/strict';
import {footing} from './footing.js';

test('it stands on what is under the bridges, however many there are',()=>{
  const levels=[2,9,16],view={groundAt:(x,z,y=Infinity)=>{const l=levels.filter(v=>v<=y+.6).at(-1);return l===undefined?null:{y:x<0?2:l};}},at=footing(view);
  assert.equal(at(5,0).y,2);
  assert.equal(at(-5,0).y,2);
  assert.equal(at(5,0,9).y,2);
});
