import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {HDRLoader} from 'three/addons/loaders/HDRLoader.js';
import {readFileSync} from 'node:fs';
import {removeSolarDisc,createSky,sunAt} from './sky.js';
import {env} from './environment.js';
import {placeSeason,setSeason} from './season.js';

test('solar roll-off spans the panorama seam without tinting the cloud or its neighbours',()=>{
  const {toHalfFloat:h,fromHalfFloat:f}=THREE.DataUtils;
  const width=256,height=128,data=new Uint16Array(width*height*4).fill(h(.65));
  const at=x=>(32*width+x)*4;
  for (const x of [0,255,90]) data.set([h(48000),h(32000),h(16000),h(1)],at(x));
  const sun={peak:96000,elevation:(.5-32.5/height)*Math.PI,columnAzimuth:Math.PI/width};
  removeSolarDisc({image:{width,height,data}},sun);
  for (const x of [0,255]) {
    const [r,g,b,a]=Array.from(data.slice(at(x),at(x)+4),f);
    assert.ok(r>1 && r<2 && Math.abs(g/b-2)<.005 && Math.abs(r/b-3)<.005);
    assert.equal(a,1);
  }
  assert.equal(data[at(90)],h(48000));
  assert.equal(data[at(1)],h(.65));
});

test('source panorama has no secondary sun and follows the clock through a storm and sunset',async t=>{
  t.mock.method(HDRLoader.prototype,'loadAsync',async function(){
    const bytes=readFileSync(new URL('../../public/assets/sky/daylight.hdr',import.meta.url));
    const {data,width,height}=this.parse(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength));
    return new THREE.DataTexture(data,width,height);
  });
  t.mock.method(THREE.PMREMGenerator.prototype,'fromScene',()=>new THREE.WebGLRenderTarget(1,1));
  placeSeason(45,-93,250);setSeason(.54);
  const sky=await createSky({},new THREE.Scene(),{hour:14,lat:45});
  const {data,width,height}=sky.texture.image;
  assert.ok(sky.info.peak>1000);
  let brightest=0;
  for (let i=0;i<width*height*2;i+=4) brightest=Math.max(brightest,data[i],data[i+1],data[i+2]);
  assert.ok(THREE.DataUtils.fromHalfFloat(brightest)<8);
  const u=sky.dome.material.uniforms;
  const walk=[7,10.2,14,18.9,19.6,20.8,22];
  t.after(()=>{env.weather.cloud=0;});
  for (const h of walk) {
    env.weather.cloud=0;sky.setHour(h);
    const {elevation}=sunAt(h,45);
    assert.ok(Math.abs(u.sun.value.y-Math.sin(elevation*Math.PI/180))<1e-6);
    if (elevation>5) assert.ok(u.sun.value.distanceTo(sky.light.direction)<1e-6);
    assert.ok(sky.probe.sh.coefficients.every(v=>v.toArray().every(Number.isFinite)));
    const strength=sky.light.intensity;
    env.weather.cloud=1;sky.setHour(h);
    assert.equal(u.cover.value,1);
    assert.ok(sky.light.intensity<=strength*.13);
  }
});
