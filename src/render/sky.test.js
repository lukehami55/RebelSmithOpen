import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {HDRLoader} from 'three/addons/loaders/HDRLoader.js';
import {atmosphereAt,createSky} from './sky.js';
import {env} from './environment.js';
import {placeSeason,setSeason} from './season.js';

test('climate, thaw and low sun soften the view while elevation sharpens it',()=>{
  const plain={height:0,rain:1,tempC:16},noon=atmosphereAt(50,plain,0,0);
  for (const hazy of [atmosphereAt(0,plain,0,0),atmosphereAt(50,{...plain,rain:3},0,0),atmosphereAt(50,plain,1,.5)]) {
    assert.ok(hazy.density>noon.density && hazy.contrast<noon.contrast);
  }
  const peak=atmosphereAt(50,{...plain,height:3000},0,0);
  assert.ok(peak.density<noon.density && peak.contrast>noon.contrast);
  for (const cover of [0,.5,1]) {
    let last=atmosphereAt(-90,plain,0,cover);
    for (let i=-899;i<=900;i++) {
      const state=atmosphereAt(i/10,plain,0,cover);
      assert.ok(state.exposure>=.87 && state.exposure<=1.9);
      assert.ok(Math.abs(last.exposure-state.exposure)<.01 && Math.abs(last.ambient-state.ambient)<.07);
      last=state;
    }
  }
});

test('time changes keep the local clock, sky and diffuse probe together without accumulating haze',async t=>{
  const scene=new THREE.Scene(),width=192,height=96;
  const data=new Uint16Array(width*height*4).fill(THREE.DataUtils.toHalfFloat(.5));
  t.mock.method(HDRLoader.prototype,'loadAsync',async()=>new THREE.DataTexture(data,width,height));
  t.mock.method(THREE.PMREMGenerator.prototype,'fromScene',()=>new THREE.WebGLRenderTarget(1,1));
  scene.fog=new THREE.FogExp2(0xffffff,.0001);
  placeSeason(45,-93,280);setSeason(.54);
  const sky=await createSky({},scene,{hour:12,lat:45});
  const up=new THREE.Vector3(0,1,0),light=()=>sky.probe.sh.getIrradianceAt(up,new THREE.Vector3()).length()*sky.ambient;
  const noon=light(),density=scene.fog.density;
  sky.setHour(-.5);
  assert.equal(env.uHour.value,23.5);
  assert.equal(env.uNight.value,1);
  assert.ok(light()>0 && light()<noon && scene.fog.density>density);
  sky.setHour(36);
  assert.equal(env.uHour.value,12);
  assert.equal(scene.fog.density,density);
  assert.equal(light(),noon);
  scene.fog.density=.00005;
  sky.setHour(12);
  assert.equal(scene.fog.density,density/2);
  placeSeason(39,-106,3100);setSeason(.055);
  sky.setHour(12,39);
  assert.ok(sky.dome.material.uniforms.contrast.value>1 && sky.exposure<1);
});
