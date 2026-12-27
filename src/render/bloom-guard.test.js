import test from 'node:test';
import assert from 'node:assert/strict';
import {BloomEffect} from 'postprocessing';
import {guardBloom} from './bloom-guard.js';

test('the first pass of the bloom drops what is not a number before it weighs the light, and does so once',()=>{
  const glow=guardBloom(new BloomEffect({mipmapBlur:true})),text=glow.luminancePass.fullscreenMaterial.fragmentShader;
  const guard=text.indexOf('lessThan(abs(texel)');
  assert.ok(guard>text.indexOf('vec4 texel=') && guard<text.indexOf('luminance(texel.rgb)'));
  assert.equal(text.split('lessThan(abs(texel)').length,2);
});
test('a bloom whose first pass has changed is reported and not left unguarded',()=>{
  assert.throws(()=>guardBloom({luminancePass:{fullscreenMaterial:{fragmentShader:'void main(){}'}}}),/bloom guard/);
});
