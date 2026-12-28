// One sky turning into another over some seconds, as a weather is picked: no step in its light, and the same end as if chosen at once.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {createSky} from './sky.js';
import {env} from './environment.js';
import {placeSeason,setSeason} from './season.js';

const read=sky=>[...sky.probe.sh.coefficients.slice(0,4).flatMap(c=>c.toArray()),sky.light.intensity,sky.exposure];

test('a sky turns into another without a step, mirrors it only when told, and ends where choosing it would',async t=>{
  let mirrored=0;
  t.mock.method(THREE.PMREMGenerator.prototype,'fromScene',()=>{mirrored++;return new THREE.WebGLRenderTarget(1,1);});
  placeSeason(40,-90,200);setSeason(.54);
  const lay=async(names,how)=>{
    const sky=await createSky({},new THREE.Scene(),{hour:13,lat:40});
    sky.choose({name:names[0],mirror:1});sky.setHour(13,40);
    return how(sky);
  };
  for (const pair of [['clear','grey'],['grey','fair'],['fair','white']]) {
    const ends=await lay([pair[1]],sky=>read(sky));
    await lay(pair,async sky=>{
      const begin=read(sky),before=mirrored;
      await sky.turn({name:pair[1],mirror:1},6);
      assert.ok(sky.turning);
      let last=begin,most=0;
      for (let i=0;i<365 && sky.turning;i++) {
        sky.step(1/60);sky.setHour(13,40,false);
        const now=read(sky);
        now.forEach((v,k)=>{most=Math.max(most,Math.abs(v-last[k])/(Math.abs(ends[k]-begin[k])+.05));});
        last=now;
      }
      assert.ok(!sky.turning && mirrored===before);
      assert.ok(most<.05,`${pair}: a frame takes at most a twentieth of the way (${most})`);
      last.forEach((v,k)=>assert.ok(Math.abs(v-ends[k])<1e-6,`${pair} ${k}: ${v} ${ends[k]}`));
      assert.equal(sky.name,pair[1]);
    });
  }
  // Another asked for on the way: the first hurries, the last one asked wins.
  await lay(['clear'],async sky=>{
    await sky.turn({name:'grey',mirror:1},6);sky.step(.5);
    const late=[sky.turn({name:'white',mirror:1},6),sky.turn({name:'fair',mirror:1},6)],tick=setInterval(()=>sky.step(.2),5);
    await Promise.all(late);
    while (sky.turning) await new Promise(r=>setTimeout(r,5));
    clearInterval(tick);
    assert.equal(sky.name,'fair');
  });
  env.weather.damp=0;
});
