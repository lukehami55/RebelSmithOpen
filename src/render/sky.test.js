import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {HDRLoader} from 'three/addons/loaders/HDRLoader.js';
import {atmosphereAt,createSky,moonAt} from './sky.js';
import {createSun} from './sun.js';
import {cascadeVersion} from './cascades.js';
import {yearOf} from './season-climate.js';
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

test('D3D11 pacing reuses one unchanged sky vertex and never accumulates pending writes',async t=>{
  const data=new Uint16Array(32*16*4);
  t.mock.method(HDRLoader.prototype,'loadAsync',async()=>new THREE.DataTexture(data,32,16));
  t.mock.method(THREE.PMREMGenerator.prototype,'fromScene',()=>new THREE.WebGLRenderTarget(1,1));
  for (const backend of ['ANGLE (AMD, Direct3D11 vs_5_0 ps_5_0, D3D11)','Metal',null]) {
    const gl={getExtension:()=>backend && {UNMASKED_RENDERER_WEBGL:1},getParameter:()=>backend};
    const scene=new THREE.Scene();
    scene.fog=new THREE.FogExp2(0xffffff,.0001);
    const {dome}=await createSky({getContext:()=>gl},scene,{});
    const p=dome.geometry.attributes.position,original=p.array.slice(),version=p.version;
    const active=backend?.includes('Direct3D11');
    dome.onAfterRender();
    dome.onAfterRender();
    assert.deepEqual(p.updateRanges,active?[{start:0,count:3}]:[]);
    assert.equal(p.version,version+(active?1:0));
    p.clearUpdateRanges();
    dome.onAfterRender();
    assert.equal(p.version,version+(active?2:0));
    assert.deepEqual(p.array,original);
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

test('regional skies vary continuously from the Great Basin to the coast, including unsampled sites',()=>{
  const air=(lat,lon,height)=>{
    const year=yearOf(lat,lon,height),s=year.at(.54);
    return atmosphereAt(48,{...year.climate,tempC:s.tempC},s.wet,s.snow);
  };
  for (const [dry,wet] of [[[39.5,-119.8,1350],[46.2,-123.9,8]],[[35.1,-106.6,1610],[30,-90,6]]]) {
    const ridge=air(...dry),sea=air(...wet);
    assert.ok(ridge.thin>sea.thin && ridge.cover<sea.cover && ridge.direct>sea.direct);
    assert.ok(ridge.density<sea.density);
    const adjacent=air(wet[0]+.002,wet[1]-.002,wet[2]+2);
    assert.ok(Math.abs(adjacent.cover-sea.cover)<.005);
  }
});

test('moonrise, phase and a storm propagate to reflection, directional light and shadow state',async t=>{
  const scene=new THREE.Scene(),width=192,height=96,passes=[];
  const data=new Uint16Array(width*height*4).fill(THREE.DataUtils.toHalfFloat(.5));
  t.mock.method(HDRLoader.prototype,'loadAsync',async()=>new THREE.DataTexture(data,width,height));
  t.mock.method(THREE.PMREMGenerator.prototype,'fromScene',studio=>{
    passes.push(studio.children[0].material.uniforms.cover.value);
    return new THREE.WebGLRenderTarget(1,1);
  });
  scene.fog=new THREE.FogExp2(0,.00008);
  placeSeason(45,-93,260);setSeason(.54);
  const sky=await createSky({},scene,{hour:0,lat:45}),u=sky.dome.material.uniforms;
  assert.ok(sky.moon.lit>.96 && sky.light.intensity>.5);
  assert.ok(u.moon.value.distanceTo(sky.light.direction)<1e-6);
  const light=createSun(scene,sky.light.direction),version=cascadeVersion();
  const density=scene.fog.density,power=sky.light.intensity;
  env.weather.cloud=1;sky.setHour(0);
  light.set(sky.light.direction,sky.light.colour,sky.light.intensity);
  assert.equal(cascadeVersion(),version);
  assert.equal(passes.at(-1),1);
  assert.ok(scene.fog.density>density*10 && sky.light.intensity<power*.1);
  env.weather.cloud=0;sky.setHour(0);
  assert.equal(scene.fog.density,density);
  assert.equal(passes.at(-1),passes[0]);
  sky.setHour(2);
  assert.ok(light.direction.angleTo(u.moon.value)>.3);
  light.set(sky.light.direction,sky.light.colour,sky.light.intensity);
  assert.ok(cascadeVersion()>version);
  setSeason(0);sky.setHour(0);
  assert.ok(sky.moon.lit<.03 && sky.moon.elevation<0 && sky.light.intensity===0);
  for (const [lat,lon] of [[27,-82],[47,-122],[40,-74],[36,-105]]) {
    for (let day=0;day<365;day+=7) {
      const m=moonAt(0,lat,day/365,lon),before=moonAt(23.999,lat,day/365,lon);
      assert.ok(Math.abs(before.elevation-m.elevation)<.02 && m.strength>=0 && m.strength<=1);
      if (m.elevation<=0) assert.equal(m.strength,0);
    }
  }
});
