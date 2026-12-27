import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {LAID_PARS} from './laid.js';

// These words go into the ground shader, which says what each uniform is. A card refuses a colour mixed with four numbers, and then walks,
// kerbs and drives are not drawn at all.
test('worn paving takes three numbers of every uniform that has four',()=>{
  const ground=readFileSync(new URL('./ground-materials.js',import.meta.url),'utf8'),fours=[...ground.matchAll(/uniform vec4 ([\w,]+);/g)].flatMap(m=>m[1].split(','));
  assert.ok(fours.includes('uRest'));
  for (const kind of ['concrete','driveConcrete','driveAsphalt']) for (const name of fours) assert.doesNotMatch(LAID_PARS(kind),new RegExp(`\\b${name}\\b(?!\\.)`),name);
});
