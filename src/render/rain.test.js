import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {env} from './environment.js';
import {carried,shelterMap} from './light-field.js';
import {createWeather,hazeOf} from './weather.js';
import {glowAt,strokesOf} from './lightning.js';
import {rng} from '../core/rng.js';
import {placeSeason,setSeason,SUMMER} from './season.js';

test('a passing front reaches the roof first, dries slowly, and leaves spring meltwater alone',()=>{
  const camera=new THREE.PerspectiveCamera(),scene=new THREE.Scene(),changes=[];
  const tile={bounds:[0,0,256,256],meta:{buildings:{covers:[{outer:[[-4,0],[6,0],[6,10],[-4,10]],y:4}]}}};
  let queries=0;
  const world={tiles:[tile],groundAt(x,z,hint){if (hint!==undefined) queries++;return {y:0};}};
  const weather=createWeather({scene,world,camera,relight:mirrored=>mirrored && changes.push(env.weather.cloud)});
  const advance=seconds=>{for (let i=0;i<seconds*60;i++) weather.update(1/60);};
  placeSeason(45,-93.4,280);setSeason(SUMMER);
  camera.position.set(-1,1.7,5);
  advance(1);
  assert.deepEqual([queries,changes.length,scene.children.map(m=>m.visible),env.uWet.value],[0,0,[false,false,false,false,false],0],'its drops are there to be linked, and hidden');
  weather.set('storm');
  advance(.5);
  assert.ok(env.weather.cloud>0 && !env.uRain.value);
  advance(2);
  const sheet=scene.getObjectByName('rain');
  assert.ok(sheet.visible && sheet.geometry.instanceCount>0);
  assert.equal(sheet.material.uniforms.atlas,shelterMap);
  assert.ok(env.uRain.value>env.uWet.value && env.uWet.value>0);
  assert.equal(env.weather.shelter,1,'a roof spanning the tile seam covers the listener');
  assert.equal(env.weather.localRain,0);
  camera.position.y=5;
  advance(6);
  assert.equal(env.weather.localRain,1);
  assert.equal(env.uWet.value,1);
  camera.position.set(12,1,5);
  weather.update(.01);
  assert.equal(env.weather.shelter,0);
  world.waterAt=()=>({y:2});
  weather.update(.01);
  assert.ok(!sheet.visible && env.weather.localRain===0 && env.uRain.value===1);
  world.waterAt=()=>null;
  assert.equal(queries,1,'roof footprints are cached');
  assert.ok(changes.length<=14 && changes.at(-1)===1);
  const thaw=setSeason(.2).wet;
  assert.ok(thaw>0 && env.uWet.value===1);
  weather.set('clear');
  advance(8);
  assert.equal(env.uRain.value,0);
  assert.equal(sheet.visible,false);
  assert.ok(env.uWet.value>thaw && env.uWet.value<1);
  assert.equal(env.uWet.value,carried[5].r);
  assert.equal(changes.at(-1),0);
  advance(35);
  assert.equal(env.uWet.value,thaw);
  setSeason(SUMMER);
  weather.set('storm',true);
  assert.equal(env.uRain.value,1);
  assert.equal(scene.children.length,5);
  weather.set('clear',true);
  assert.equal(env.uWet.value,0);
  weather.dispose();
  assert.equal(scene.children.length,0);
});

const place=()=>{
  const camera=new THREE.PerspectiveCamera(),scene=new THREE.Scene();camera.position.set(0,1.7,0);
  const weather=createWeather({scene,world:{tiles:[],groundAt:()=>({y:0})},camera,relight(){}});
  return {scene,weather,advance:(s,each)=>{for (let i=0;i<s*30;i++) {weather.update(1/30);each?.();}}};
};
/** A day of this many degrees, whatever the place: the weather must read the degrees and no season's name. */
const day=t=>{env.season={...env.season,tempC:t};};

test('what falls follows the warmth of the day and turns without a jump; the ground follows and thaws',()=>{
  placeSeason(44.9,-93.2,260);setSeason(.02);
  const {weather,advance}=place(),w=env.weather;
  day(-6);weather.set('precipitation');
  advance(8);
  assert.ok(env.uFlakes.value>.5 && env.uRain.value===0,'cold: flakes only');
  let last=[env.uRain.value,env.uFlakes.value,w.lying,env.uWet.value],jump=0;
  const watch=()=>{const now=[env.uRain.value,env.uFlakes.value,w.lying,env.uWet.value];jump=Math.max(jump,...now.map((x,i)=>Math.abs(x-last[i])));last=now;};
  advance(60,watch);
  const white=w.lying;
  assert.ok(white>.6,`it lies after a minute (${white})`);
  assert.ok(env.air[1].b>.4,'on the road too, while it comes down');
  day(12);weather.stir();
  advance(8,watch);
  assert.ok(env.uFlakes.value===0 && env.uRain.value>.5,'warm: rain only');
  assert.ok(env.uWet.value>.5);
  advance(30,watch);
  assert.deepEqual([w.lying,env.air[1].b],[0,0],'the thaw takes it all');
  assert.ok(jump<.02,`no step of more than two hundredths a frame (${jump})`);
  weather.set('',true);weather.dispose();setSeason(SUMMER);
});

test('settled dry weather does no work, whichever it is but the moving ones',()=>{
  placeSeason(35,-90,60);setSeason(SUMMER);
  const camera=new THREE.PerspectiveCamera(),scene=new THREE.Scene();let relights=0,asked=0;
  const weather=createWeather({scene,world:{tiles:[],groundAt(){asked++;return {y:0};}},camera,relight(){relights++;}});
  for (const mode of ['clear','overcast','']) {
    weather.set(mode);for (let i=0;i<400;i++) weather.update(1/30);
    const before=[relights,asked];for (let i=0;i<100;i++) weather.update(1/30);
    assert.deepEqual([relights,asked],before,mode);
    assert.ok(scene.children.every(m=>!m.visible));
    assert.deepEqual([env.air[0].r,env.air[0].g],[0,0]);
  }
  weather.dispose();
});

test('fog lies about its foot, comes and goes by degrees; a snowstorm hides more than a shower',()=>{
  placeSeason(35,-90,60);setSeason(SUMMER);
  const {weather,advance}=place();
  weather.set('fog');let last=0,step=0;
  advance(12,()=>{step=Math.max(step,Math.abs(env.air[0].g-last));last=env.air[0].g;});
  assert.ok(last>.01 && last<.03 && step<last/60);
  assert.equal(env.uRain.value+env.uFlakes.value,0);
  weather.set('clear');advance(12);
  assert.equal(env.air[0].g,0);
  assert.ok(hazeOf(0,1)>4*hazeOf(0,.5) && hazeOf(0,.6)>2*hazeOf(1,0));
  weather.dispose();
});

test('lightning never flickers faster than three times a second, and calm asks for one slow glow',()=>{
  const random=rng(5);
  for (let i=0;i<400;i++) {
    const strokes=strokesOf(random);
    assert.ok(strokes.length<=3 && strokes.every(([at],k)=>!k || at-strokes[k-1][0]>=.1));
    assert.equal(glowAt(strokes,6),0);
  }
  const calm=strokesOf(random,true);
  let step=0;for (let t=0;t<4;t+=1/60) step=Math.max(step,Math.abs(glowAt(calm,t+1/60,true)-glowAt(calm,t,true)));
  assert.ok(calm.length===1 && step<.05);
});

test('puddles gather over minutes of rain, stand after it, and are gone when the road is dry',()=>{
  placeSeason(35,-90,60);setSeason(SUMMER);
  const {weather,advance}=place();
  assert.equal(env.uPools.value,0);
  weather.set('storm');advance(15);
  const early=env.uPools.value;advance(60);
  const late=env.uPools.value;
  assert.ok(early>.01 && early<.25 && late>.6,`${early} ${late}`);
  weather.set('clear');advance(20);
  assert.ok(env.uPools.value>.5*late,'they stand when it has stopped');
  advance(240);
  assert.equal(env.uPools.value,0);
  assert.equal(weather.awake,false);
  weather.dispose();
});
