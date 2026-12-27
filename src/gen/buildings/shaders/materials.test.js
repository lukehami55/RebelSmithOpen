import test from 'node:test';
import assert from 'node:assert/strict';
import {ShaderLib} from 'three';
import {openingMaterial,GLASS_OUTSIDE} from './opening.js';
import {facadeMaterial} from './facade.js';
import {wallMaterial} from './wall.js';
import {roofMaterial} from './roof.js';
import {REVEAL,WEATHERING,WINDOW_LIGHT,SHOP_LIGHT} from './common.js';
import {porchLit,trimMaterial,detailMaterial} from './trim.js';

test('the photograph in the panes belongs to the look on trial: without it no window reads or fetches it',()=>{
  for (const make of [openingMaterial,trimMaterial,wallMaterial,roofMaterial,facadeMaterial]) {
    const shader=assemble(make({}));
    assert.doesNotMatch(shader.fragmentShader,/uPanes|paneStreet|\bpen\b|brickFace|floor\(pk\/256\.\)\*256\.\)\/255\.,e=/);assert.equal(shader.uniforms.uPanes,undefined);
  }
});

function assemble(material) {
  const {vertexShader,fragmentShader}=ShaderLib.standard;
  const shader={vertexShader,fragmentShader,uniforms:{}};
  material.onBeforeCompile(shader);
  material.dispose();
  return shader;
}

test('wall, facade and opening shaders share the weather and reveal helpers before main',()=>{
  const wall=assemble(porchLit(wallMaterial({}))),facade=assemble(facadeMaterial({}));
  const opening=assemble(porchLit(openingMaterial({}))),roof=assemble(roofMaterial({}));
  for (const shader of [wall,facade]) assert.match(shader.fragmentShader,/float bounce=shade/);
  for (const shader of [opening,roof]) assert.doesNotMatch(shader.fragmentShader,/float bounce=shade/);
  for (const shader of [wall,facade,opening,roof]) {
    assert.equal(shader.uniforms.uBldgNoise.value,wall.uniforms.uBldgNoise.value);
    assert.doesNotMatch(shader.fragmentShader,/#include <color_fragment>|undefined/);
    assert.match(shader.fragmentShader,/#include <lights_physical_fragment>/);
  }
  for (const [shader,helper] of [[wall,WEATHERING],[facade,WEATHERING],[facade,REVEAL],[opening,REVEAL]]) {
    const pars=shader.fragmentShader.split('void main()')[0];
    assert.equal(pars.split(helper).length,2);
  }
});

test('shop glazing, sash and trim retain a common sky and tenant clock through porch lighting',()=>{
  const uniforms={uHour:{value:19},uNight:{value:.7}};
  for (const make of [openingMaterial,trimMaterial,detailMaterial]) {
    const shader=assemble(porchLit(make(uniforms)));
    assert.equal(shader.uniforms.uHour,uniforms.uHour);
    assert.equal(shader.uniforms.uNight,uniforms.uNight);
    for (const helper of [GLASS_OUTSIDE,WINDOW_LIGHT,SHOP_LIGHT]) assert.ok(shader.fragmentShader.includes(helper));
    const main=shader.fragmentShader.split('void main()')[1];
    assert.equal(main.match(/glassOutside\(/g)?.length,1);
    assert.match(main,/vPorchBulb/);
    if (make===openingMaterial) {
      for (const light of ['directDiffuse','directSpecular','indirectDiffuse','indirectSpecular']) {
        assert.ok(main.includes('reflectedLight.'+light+'*=sashCoverage'));
      }
    }
  }
});
