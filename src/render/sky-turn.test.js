// One sky turning into another over some seconds, as a weather is picked: no step in its light, and the same end as if chosen at once.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {createSky,goneAt} from './sky.js';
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

test('clouds travel without a seam: what is seen never leaps, not even when a round ends',()=>{
  // The place a cloud is seen at, as the two rounds are mixed.
  let last=goneAt(0),most=0;
  assert.deepEqual(last.slice(0,1),[0],'a picture that has just come stands where it was taken');
  for (let t=1/60;t<700;t+=1/60) {
    const now=goneAt(t),wraps=now[0]<last[0];
    // At the end of a round only the second is seen, and it is where the first goes on.
    if (wraps) assert.ok(last[2]>.999 && Math.abs(last[1]-now[0])<1e-3 && now[2]===0);
    else most=Math.max(most,Math.abs(now[0]-last[0]),Math.abs(now[2]-last[2]));
    last=now;
  }
  assert.ok(most<.002);
});

test('a sky that has just been made has no lightning and no fog in it (the fourth number of a new Vector4 is one)',async t=>{
  t.mock.method(THREE.PMREMGenerator.prototype,'fromScene',()=>new THREE.WebGLRenderTarget(1,1));
  const scene=new THREE.Scene();
  await createSky({},scene,{hour:13,lat:40});
  let dome=null;scene.traverse(o=>{if (o.material?.uniforms?.flash) dome=o;});
  assert.deepEqual([dome.material.uniforms.flash.value.toArray(),dome.material.uniforms.mist.value.toArray()],[[0,0,0,0],[0,0,0,0]]);
});
