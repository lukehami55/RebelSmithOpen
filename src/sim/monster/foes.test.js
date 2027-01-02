import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
import {FOES,foeOf} from './foes.js';
import {VOICES} from './voice.js';

// choose.js brings its style sheet with it, which only the build understands: its list is read out of it.
const MONSTERS=[...readFileSync(new URL('./choose.js',import.meta.url),'utf8').matchAll(/\{id:'(\w+)',name:'([^']+)',picture:'(\w+)'\}/g)].map(([,id,name,picture])=>({id,name,picture}));
const asset=path=>existsSync(new URL('../../../public/assets/'+path,import.meta.url));

test('every monster that can be chosen is there: its body, its card and its voices',()=>{
  for (const {id,name,picture} of MONSTERS) {
    const foe=FOES[id];
    assert.ok(foe,id);assert.ok(name.length<9,name);
    assert.ok(asset('game/'+foe.kind.file),foe.kind.file);assert.ok(asset(`monster/${picture}.webp`),picture);
    for (const [voice,pitch] of Object.values(foe.cries)) {assert.ok(VOICES.includes(voice),voice);assert.ok(pitch>.5 && pitch<2,voice);}
  }
  assert.ok(MONSTERS.length>1);assert.deepEqual(Object.keys(FOES).sort(),MONSTERS.map(m=>m.id).sort());
});
test('each has the open places the rules know, and all that covers them',()=>{
  for (const [id,{kind,done}] of Object.entries(FOES)) {
    assert.deepEqual(kind.weak.map(w=>w.id).sort(),['back','chest','kneeL','kneeR','throat'],id);
    for (const w of kind.weak) {
      assert.ok(Math.abs(Math.hypot(...w.way)-1)<.2,`${id} ${w.id}`);
      for (const c of kind.cover[w.id]) assert.ok(kind.swing[c] ?? kind.swing[c.replace(/R$/,'L')],c);
    }
    for (const [place,said] of Object.entries(done)) {assert.ok(place==='rock' || kind.weak.some(w=>w.id===place),place);assert.ok(!/[!?]|\b(hit|shoot|throw)\b/i.test(said),said);} // what happened, never what to do
  }
});
test('one that is not known any more is the first',()=>assert.equal(foeOf('gone'),FOES.titan));
