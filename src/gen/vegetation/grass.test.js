import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {createGrass,RINGS} from './grass.js';

// The height lattice is read at texel centres (i+.5, j+.5); the eye's own ground at whole-and-a-bit metres.
const field=()=>{
  const read=[];
  const grass=createGrass({quality:'balanced',world:{heightAt:(x,z)=>{if (Math.abs(x%1)===.5 && Math.abs(z%1)===.5) read.push(`${x},${z}`);return 0;},tintAt:()=>[.1,.15,.05,1],clearanceAt:()=>1}});
  const camera=new THREE.PerspectiveCamera(60,1.6,.1,1000);
  const look=(x,z,y=1.7,seen)=>{camera.position.set(x,y,z);camera.updateMatrixWorld();grass.update(camera,0,seen);};
  return {grass,read,look};
};
const reach=RINGS.balanced.at(-1).radius;

test('both grass rings shade the resting lean and interpolate the blade tint before fragment lighting',()=>{
  const {grass}=field();
  for (const {material} of grass.object.children) {
    const shader={...THREE.ShaderLib.lambert,uniforms:{}};
    material.onBeforeCompile(shader);
    assert.match(shader.vertexShader,/grassTilt=grassLean\*grassDetail[^;]*;\s*vec3 objectNormal=[^;]*;\s*#include <morphnormal_vertex>/);
    assert.match(shader.vertexShader,/vGrass=[^;]*grassTip\)/);
    assert.match(shader.fragmentShader,/diffuseColor.rgb=vGrass;/);
    assert.doesNotMatch(shader.fragmentShader,/vTip|grassHash|grassNoise/);
    assert.equal(material.transparent,false);
  }
  grass.dispose();
});
const near=(x,z,r)=>{const out=[];for (let j=Math.floor(z-r);j<=z+r;j++) for (let i=Math.floor(x-r);i<=x+r;i++) if (Math.hypot(i+.5-x,j+.5-z)<r) out.push(`${i+.5},${j+.5}`);return out;};

test('the first look reads at once all a blade can stand on, the rest of the field over the next frames, each texel once',()=>{
  const {grass,read,look}=field();
  look(.3,.3);
  const first=new Set(read);
  for (const k of near(.3,.3,reach+2)) assert.ok(first.has(k),`read ${k} at once`);
  for (let f=0;f<400 && read.length<128*128;f++) look(.3,.3);
  assert.equal(read.length,128*128,'the whole field');
  assert.equal(new Set(read).size,read.length,'each once');
  read.length=0;
  look(.3,.3);
  assert.equal(read.length,0,'standing still reads nothing');
  grass.dispose();
});

test('an eye walking steadily reads only what comes into the field, never a row twice, and what is in reach is read before it is',()=>{
  const {grass,read,look}=field();
  look(.3,.3);
  for (let f=0;f<400 && read.length<128*128;f++) look(.3,.3);
  read.length=0;
  const seen=new Set();
  let x=.3,z=.3;
  for (let f=0;f<60;f++) {
    x+=3.1;z+=1.3;
    look(x,z);
    for (const k of read) {assert.ok(!seen.has(k),`${k} read twice`);seen.add(k);}
    read.length=0;
    for (const k of near(x,z,reach+2)) {
      const [i,j]=k.split(',').map(Number);
      // Texels that were in the first field were read before the walk began.
      if (Math.abs(i-.3)<64 && Math.abs(j-.3)<64) continue;
      assert.ok(seen.has(k),`frame ${f}: ${k} in reach and not read`);
    }
  }
  grass.dispose();
});

test('a tile arriving is read again inside its bounds and the field, nearest first, never restarted by the next one',()=>{
  const {grass,read,look}=field();
  look(.3,.3);
  for (let f=0;f<400 && read.length<128*128;f++) look(.3,.3);
  read.length=0;
  grass.invalidate([10,-20,40,5]);
  const frames=[];
  for (let k=0;k<3;k++) {look(.3,.3);frames.push(read.splice(0));}
  grass.invalidate([-300,-300,-200,-200]); // outside the field: nothing
  grass.invalidate([-40,30,-10,50]);
  for (let k=0;k<60;k++) {look(.3,.3);frames.push(read.splice(0));}
  const all=frames.flat(),keys=new Set(all);
  assert.equal(keys.size,all.length,'each read once');
  for (let z=-20;z<5;z++) for (let x=10;x<40;x++) assert.ok(keys.has(`${x+.5},${z+.5}`),`read ${x},${z}`);
  for (let z=30;z<50;z++) for (let x=-40;x<-10;x++) assert.ok(keys.has(`${x+.5},${z+.5}`),`read ${x},${z}`);
  assert.ok(all.every(k=>{const [x,z]=k.split(',').map(Number);return x>=9 && x<=41 && z>=-21 && z<=6 || x>=-41 && x<=-9 && z>=29 && z<=51;}),'nothing outside the bounds');
  grass.dispose();
});

test('an eye that is not drawn owes no reads at once; high above, nothing is read',()=>{
  const {grass,read,look}=field();
  look(.3,.3,1.7,false);
  assert.equal(grass.stats.forced,0);
  assert.equal(grass.object.visible,false);
  for (let f=0;f<400 && read.length<128*128;f++) look(.3,.3,1.7,false);
  read.length=0;
  look(500,500,reach*4);
  assert.equal(read.length,0);
  grass.dispose();
});

test('fine reads use the numeric grass class, keeping tint reads on their own lattice',()=>{
  let fine=0,tints=0;
  const grass=createGrass({world:{
    heightAt:()=>0,
    grassClass:(x,z)=>{fine++;assert.equal(Math.abs(x*2%1),.5);assert.equal(Math.abs(z*2%1),.5);return 1;},
    tintAt:(x,z)=>{tints++;assert.equal(Math.abs(x%2),1);assert.equal(Math.abs(z%2),1);return [.1,.2,.3,0];},
  }});
  const camera=new THREE.PerspectiveCamera(60,1.6,.1,1000);
  camera.position.set(.3,1.7,.3);
  camera.updateMatrixWorld();
  grass.update(camera);
  assert.ok(fine>0 && tints>0);
  for (const {mesh} of grass.rings) assert.ok(mesh.geometry.instanceCount>0);
  grass.dispose();
});

test('from high up only the ground a blade can be seen on is owed at once, a hillside beside the eye included',()=>{
  // A valley floor with a hillside rising to the east, and rolling ground.
  const grounds=[()=>0,x=>Math.max(0,(x-12)*.9),(x,z)=>9*Math.sin(x*.07)*Math.cos(z*.05)];
  for (const height of grounds) for (const up of [2,10,16,24,30,36,39]) {
    const read=new Set();
    let count=0;
    const grass=createGrass({quality:'balanced',world:{heightAt:height,tintAt:()=>[.1,.15,.05],grassClass:(x,z)=>{read.add(`${x},${z}`);count++;return 1;},clearanceAt:()=>1}});
    const camera=new THREE.PerspectiveCamera(60,1.6,.1,1000),eye=[.3,height(.3,.4)+up,.4];
    camera.position.set(...eye);
    camera.updateMatrixWorld();
    // From half the reach up it may take a few frames.
    do grass.update(camera,0,true,0); while (grass.stats.forced);
    for (let z=-45;z<45;z++) for (let x=-45;x<45;x++) {
      const px=x+.25,pz=z+.25;
      if (Math.hypot(px-eye[0],height(px,pz)-eye[1],pz-eye[2])<reach) assert.ok(read.has(`${px},${pz}`),`${up} m up: ${px},${pz} can hold a blade and was not read`);
    }
    if (height===grounds[0] && up===39) assert.ok(count<.25*4*Math.PI*reach**2,`read ${count} texels for the last metre below the reach`);
    grass.dispose();
  }
});

test('on a machine so busy that the time is always gone the ground is still read, and none forced means none is owed',()=>{
  const real=performance.now;
  let clock=0;
  performance.now=()=>clock+=50;
  try {
    const read=new Set(),grass=createGrass({quality:'balanced',world:{heightAt:()=>0,tintAt:()=>[.1,.15,.05],grassClass:(x,z)=>{read.add(`${x},${z}`);return 1;},clearanceAt:()=>1}});
    const camera=new THREE.PerspectiveCamera(60,1.6,.1,1000);
    camera.position.set(.3,30,.4);camera.updateMatrixWorld();
    let frames=0;
    do grass.update(camera,0,true,0); while (grass.stats.forced && ++frames<5000);
    assert.ok(frames>1 && frames<5000,`${frames}`);
    for (let z=-45;z<45;z++) for (let x=-45;x<45;x++) if (Math.hypot(x+.05,30,z-.15)<reach) assert.ok(read.has(`${x+.25},${z+.25}`),`${x},${z}`);
    grass.dispose();
  } finally {performance.now=real;}
});

test('ground that comes within reach far below is read over a few frames, near the ground in one',()=>{
  const real=performance.now;
  let clock=0;
  performance.now=()=>clock;
  try {
    for (const [up,most] of [[reach*.7,5],[reach*.3,Infinity]]) {
      const grass=createGrass({quality:'balanced',world:{heightAt:()=>{clock+=.002;return 0;},tintAt:()=>[.1,.15,.05],grassClass:()=>{clock+=.002;return 1;},clearanceAt:()=>1}});
      const camera=new THREE.PerspectiveCamera(60,1.6,.1,1000);
      const look=y=>{camera.position.set(.3,y,.4);camera.updateMatrixWorld();const t=clock;grass.update(camera);return clock-t;};
      const first=look(up);
      if (most===Infinity) {assert.ok(first>6,`${first} ms: all that is owed at once`);look(up);assert.equal(grass.stats.forced,0);}
      else {
        assert.ok(first<most,`${first} ms in one frame`);
        let frames=1;
        for (;frames<60;frames++) {const ms=look(up);assert.ok(ms<most);if (!grass.stats.forced) break;}
        assert.ok(frames>1 && frames<25,`${frames} frames`);
      }
      grass.dispose();
    }
  } finally {performance.now=real;}
});
