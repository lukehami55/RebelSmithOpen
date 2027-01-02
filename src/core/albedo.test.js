import assert from 'node:assert/strict';
import test from 'node:test';
import {ASPHALT,LIT_TOP,lampGain,lit,measured} from './albedo.js';
import {setRoadLook} from './roadlook.js';
import {asphaltTone} from '../gen/roads/pavement.js';

test('asphalt gives back what was measured, and each part can be taken back alone',()=>{
  for (const [level,low,high] of [[0,.05,.07],[.48,.1,.12],[.88,.14,.155]]) assert.ok(asphaltTone(level)>low && asphaltTone(level)<high,`${level}`);
  assert.equal(asphaltTone(1),ASPHALT[0]+ASPHALT[1]);
  setRoadLook('islands,wear,oldroad');
  assert.ok(!measured('road') && Math.abs(asphaltTone(1)-.365)<1e-9 && !lampGain() && !lit('1.','2.'));
  setRoadLook('islands,wear,oldnight');
  assert.ok(measured('road') && !lampGain() && !lit('1.','2.'));
  setRoadLook('islands,wear');
  assert.ok(lampGain().includes('#define LAMP_GAIN min(tarLit') && lit('1.','2.')==='tarLit=(1.)/(2.);');
});
test('under lamps every road is as light as it was, and what is pale itself keeps its own',()=>{
  const was=level=>.045+.32*level**1.3,gives=(colour,tarLit)=>colour*Math.min(tarLit,Math.max(1,LIT_TOP/colour));
  for (let level=0;level<=1;level+=.05) {const now=asphaltTone(level);assert.ok(Math.abs(gives(now,was(level)/now)/was(level)-1)<1e-9,`${level}`);}
  for (const slab of [.4,.7]) assert.equal(gives(slab,1.5),slab);
  // A drive, a court: nothing said, nothing gained.
  assert.equal(gives(.06,1),.06);
});
test('streets and car parks say how much paler they were; a coated drive, laid as before, does not',async()=>{
  const {groundProgram}=await import('../render/ground-materials.js'),of=kind=>{const p={uniforms:{},vertexShader:'#include <common>\n#include <worldpos_vertex>',fragmentShader:'#include <common>\n#include <map_fragment>\n#include <normal_fragment_maps>\n#include <lights_fragment_end>\n#include <opaque_fragment>'};groundProgram(p,kind);return p.fragmentShader;};
  for (const kind of ['street','lot']) assert.ok(/float tarLit=1\.;[^]*tarLit=\(/.test(of(kind)),kind);
  assert.ok(!of('driveAsphalt').includes('tarLit=('));
});
