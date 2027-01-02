import assert from 'node:assert/strict';
import test from 'node:test';
import {GAIN,HIGH,RISE,turfLight,turfSunlight} from './turf-light.js';
import {groundProgram} from '../render/ground-materials.js';
import {surfaceMaterial} from '../gen/recreation/materials.js';

// view and sun: degrees from upright; round: 0 with the sun behind the eye, 180 toward it.
const at=(view,sun,round)=>{const r=Math.PI/180;return turfLight(Math.cos(view*r),Math.sin(view*r)*Math.sin(sun*r)*Math.cos(round*r)+Math.cos(view*r)*Math.cos(sun*r),Math.cos(sun*r));};
test('a lawn is lightest along the ground with a low sun behind the eye, and never darker than from above',()=>{
  for (const sun of [0,15,35,55,75,85]) {
    assert.equal(at(0,sun,0),1);
    for (const view of [45,60,75,88]) for (const round of [0,90,180]) assert.ok(at(view,sun,round)>=1 && at(view,sun,0)>=at(view,sun,round),`${view} ${sun} ${round}`);
    for (let view=10;view<85;view+=5) assert.ok(at(view+5,sun,90)>=at(view,sun,90)-.03);
  }
  assert.ok(at(75,55,0)>at(75,35,0) && at(75,35,0)>at(75,15,0));
});
test('from above it changes next to nothing, and at 75 degrees it stands between what was measured on thin grass and half as much again, if ours gives a tenth',()=>{
  for (const sun of [15,35,55]) for (const round of [0,90,180]) assert.ok(at(45,sun,round)<1.01);
  for (const [sun,round,read] of [[55,0,.156],[35,0,.102],[15,0,.09],[55,90,.101],[15,90,.066],[55,180,.121],[35,180,.076]]) {const gives=.1*at(75,sun,round);assert.ok(gives>read*.9 && gives<Math.max(.11,read*1.55),`${sun} ${round} ${gives}`);}
});
test('past the last reading it is held: nowhere more than half as light again, and no step on the way there',()=>{
  for (const sun of [15,35,55,80]) for (const round of [0,90,180]) {
    assert.ok(at(89,sun,round)<=1.52,`${sun} ${round} ${at(89,sun,round)}`);
    for (let view=60;view<89;view++) assert.ok(Math.abs(at(view+1,sun,round)-at(view,sun,round))<.045);
    const bend=v=>at(v+1,sun,round)-2*at(v,sun,round)+at(v-1,sun,round);for (let view=60;view<88;view++) assert.ok(Math.abs(bend(view))<.012,`${view} ${bend(view)}`);
  }
});
test('straw in a lawn gains less than the green beside it and never ends up darker than it was',()=>{
  const lit=g=>g*turfLight(.1,.7,.7,g);
  assert.ok(lit(.21)>.21 && lit(.21)/lit(.14)<1.25 && lit(.21)/lit(.14)>.7);
});
test('turf and far ground have it, paving has not, and it stands before the lights are closed',()=>{
  const program=kind=>{const p={uniforms:{},vertexShader:'#include <common>\n#include <worldpos_vertex>',fragmentShader:'#include <common>\n#include <map_fragment>\n#include <normal_fragment_maps>\n#include <lights_fragment_end>\n#include <opaque_fragment>'};groundProgram(p,kind);return p.fragmentShader;};
  const text=turfSunlight('turfShare','nonPerturbedNormal','turfPale');
  assert.ok(text.includes((GAIN*RISE).toFixed(2)) && text.includes((GAIN*HIGH).toFixed(2)));
  assert.ok(program('ground').includes(text) && program('ground').indexOf(text)<program('ground').indexOf('#include <lights_fragment_end>'));
  for (const kind of ['street','concrete','lot']) assert.ok(!program(kind).includes('float grassy'),kind);
});
test('a playing field has it, its courts have not',()=>{
  const p={uniforms:{},vertexShader:'#include <common>\n#include <begin_vertex>',fragmentShader:'#include <common>\n#include <color_fragment>\n#include <lights_fragment_end>'},m=surfaceMaterial();
  m.onBeforeCompile(p,null);
  assert.ok(p.fragmentShader.includes('float grassy=(vKind.x>10.5'));
});
