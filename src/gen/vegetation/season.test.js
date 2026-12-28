import test from 'node:test';
import assert from 'node:assert/strict';
import {ShaderLib,Vector2,Vector4} from 'three';
import {createVegetationUniforms,createFoliageMaterial,createFoliagePrepass} from './materials.js';
import {createImpostorMaterial,createImpostorShadow} from './impostor.js';
import {FORM_SIZE,TREES} from './species.js';
import {LIGHT,SEASON,SHED,TREE_REFERENCE,TURN} from './glsl.js';
import {yearOf} from '../../render/season-climate.js';
import {leafOn} from './season.js';

function compile(material,kind) {
  const {vertexShader,fragmentShader}=ShaderLib[kind];
  const shader={vertexShader,fragmentShader,uniforms:{}};
  material.onBeforeCompile(shader);
  material.dispose();
  return shader;
}

test('foliage, prepass, both impostors and shadow share the same seasonal state through snow and thaw',()=>{
  const uniforms=createVegetationUniforms(),atlas={forms:[new Vector4(14,5,13,0)],fades:[],gain:[]};
  const options={uniforms,atlas,textures:{},size:new Vector2(13,12),range:new Vector4()};
  const near=compile(createFoliageMaterial(options),'lambert'),pre=compile(createFoliagePrepass(options),'basic');
  const mid=compile(createImpostorMaterial(options),'lambert'),far=compile(createImpostorMaterial({...options,far:true}),'lambert');
  const shadow=compile(createImpostorShadow(options),'depth');
  const shaders=[near,pre,mid,far,shadow];
  for (const shader of shaders) {
    assert.ok(shader.vertexShader.includes(SEASON));
    for (const key of ['uLeaf','uAutumn','uBloom']) assert.equal(shader.uniforms[key],uniforms[key]);
  }
  const year=yearOf(45,-93,275),states=[.72,.81,.94,.04,.26,.37,.56].map(phase=>year.at(phase));
  assert.ok(states.some(s=>s.autumn>.2) && states.some(s=>s.snow>.1) && states.some(s=>s.snow===0 && s.leaf===1));
  for (const shader of [mid,far,shadow]) {
    assert.match(shader.vertexShader,/12\.0\*vegForm.x\*iScale.y\/vegForm.z/);
    assert.match(shader.fragmentShader,/vegRetained\(vQuad,/);
  }
  for (const {fragmentShader} of [near,mid,far]) {
    assert.ok(fragmentShader.includes(LIGHT) && fragmentShader.includes(TURN));
    assert.match(fragmentShader,/vegTurn\(diffuseColor.rgb,[^;]*,vegAo\)/);
    assert.match(fragmentShader,/vegSnowRetention\(vSeason.z,vegAo,/);
    assert.match(fragmentShader,/vegThrough\*=1\.-vegSnow/);
  }
  assert.match(pre.fragmentShader,/diffuseColor.a=vegA;[^{}]*if \(uLeaf<1\.\) \{[^{}]*texture\(uSurface,[^{}]*vegShed\(/);
  for (const kind of TREES) {
    const nominal=FORM_SIZE[kind][0],extent=nominal*1.16,ref=TREE_REFERENCE*extent/nominal;
    for (const scale of [.5,1,1.6]) assert.ok(Math.abs(nominal*scale-TREE_REFERENCE*extent*scale/ref)<1e-6);
  }
});

test('a card sheds from its tip inwards, so the last leaves hang by the bough',()=>{
  const [,noise,tip,share]=SHED.match(/float n=mix\((vegShedNoise\([^;]*?\)),(1\.-uv\.y),([.\d]+)\)/);
  assert.ok(noise && tip && +share>.5 && +share<1);
  // Whatever the patches (0..1) say, at a third in leaf nothing is left at the tip (uv.y 0) and something at the foot (1).
  const kept=(patch,v,on)=>on*1.16-.08>patch*(1-share)+(1-v)*share;
  for (const patch of [0,.5,1]) assert.equal(kept(patch,0,.33),false);
  assert.equal(kept(.5,1,.33),true);
});

test('field rows keep their distance fade before the shared leaf lighting',()=>{
  const options={uniforms:createVegetationUniforms(),textures:{},size:new Vector2(2,2),range:new Vector4(8,16,74,145)};
  const field=createFoliageMaterial({...options,field:true}),near=createFoliageMaterial(options);
  assert.notEqual(field.customProgramCacheKey(),near.customProgramCacheKey());
  const {vertexShader,fragmentShader}=compile(field,'lambert');
  assert.match(vertexShader,/vFieldVisibility=1\.-smoothstep\([^;]+rowDistance\)/);
  assert.match(fragmentShader,/if \(vFieldVisibility<=rowNoise\) discard;[\s\S]+vegThrough=diffuseColor.rgb/);
  assert.doesNotMatch(compile(near,'lambert').fragmentShader,/vFieldVisibility/);
});

test('in midwinter only trees with leaves on are drawn with them',()=>{
  const now={autumn:1,leaf:0,bloom:0};
  assert.equal(leafOn(1.5,14,now),0);
  assert.equal(leafOn(0,14,now),1);
  assert.ok(leafOn(4.95,6,now)>.3 && leafOn(4.7,24,now)===0);
  assert.equal(leafOn(1.5,14,{...now,leaf:1}),1);
  assert.ok(leafOn(5.5,8,{...now,bloom:1})>.8);
});

test('early in October a tree in a dozen has lost most of its leaves beside full ones; summer and midwinter are as they were',()=>{
  const row=(leaf,autumn)=>Array.from({length:200},(_,i)=>leafOn(3+(i+.5)/200,14,{autumn,leaf,bloom:0})),october=row(.72,.5),few=october.filter(v=>v<.35).length/200;
  assert.ok(few>.05 && few<.2,`${few}`);
  assert.ok(october.filter(v=>v>.98).length>100 && october.every(v=>v>.15));
  assert.ok(row(1,0).every(v=>v===1) && row(0,1).every(v=>v===0));
  // No part of a crown is ahead of the rest in full leaf or bare: 4s(1-s) is nought there.
  assert.match(SEASON,/s\+4\.\*s\*\(1\.-s\)/);
});
