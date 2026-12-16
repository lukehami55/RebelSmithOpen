import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {Horizon} from './horizon.js';
import {CELLS,ownerCode,tileShare,fadeBuildings} from './horizon-fade.js';
import {farMaterial} from '../gen/buildings/shaders/far.js';
import {facadeMaterial} from '../gen/buildings/shaders/facade.js';

test('finished tiles and their shells address the same moving texel in negative quadrants',()=>{
  for (const ox of [-10000,-1,0,137]) for (const oz of [-77,0,400]) {
    const codes=new Set();
    for (let x=0;x<CELLS;x++) for (let z=0;z<CELLS;z++) {
      const code=ownerCode(ox+x,oz+z);
      assert.equal(((code-1)%CELLS-ox)%CELLS+CELLS & (CELLS-1),x);
      assert.equal((Math.floor((code-1)/CELLS)-oz)%CELLS+CELLS & (CELLS-1),z);
      codes.add(code);
    }
    assert.equal(codes.size,CELLS*CELLS);
    assert.ok(!codes.has(0));
  }
});

test('overlap tracks the selected tier and uses complementary screen-door masks',()=>{
  for (const radius of [512,640,768]) {
    assert.equal(tileShare(radius+71,radius),0);
    assert.equal(tileShare(radius-5,radius),.5);
    assert.equal(tileShare(radius-80,radius),1);
  }
  for (const m of [farMaterial({}),facadeMaterial({})]) {
    const p={...THREE.ShaderLib.standard,uniforms:{}};
    fadeBuildings(m,{});
    m.onBeforeCompile(p);
    assert.match(p.vertexShader,/texture2D\(finished,uv\)/);
    assert.match(p.fragmentShader,/noise<vHandover.x/);
    assert.match(p.fragmentShader,/>=vHandover.x/);
    assert.match(p.fragmentShader,/suiteLight/);
    m.dispose();
  }
});

test('a partly revealed tile keeps its shell and coarse terrain until their last pixel',()=>{
  const cell={key:'-1,0',count:3,start:0},t={shown:true,share:127,tx:-1,tz:0};
  const part={ranges:[cell],source:new Uint16Array([2,0,1]),mesh:new THREE.Mesh()};
  part.mesh.geometry.setIndex([0,0,0]);
  const land={cells:[cell],land:true,mesh:new THREE.Mesh()};
  const p={px:-1,pz:0,level:0,share:255,parts:[part,land]};
  const h=Object.assign(Object.create(Horizon.prototype),{
    world:{tiles:new Map([[cell.key,t]])},patches:new Map([['0:-1,0',p],['1:-1,0',{level:1,parts:[]}]]),
    cover:new Uint8Array(CELLS*CELLS*4),uniforms:{coverOrigin:{value:new THREE.Vector2()}},coverTexture:{}
  });
  h.paintCover(-1,0);
  assert.deepEqual([...h.cover.slice(0,4)],[255,255,127,255]);
  assert.deepEqual([...part.mesh.geometry.index.array],[2,0,1]);
  assert.equal(part.mesh.visible,true);
  assert.ok(land.mesh.visible);
  t.share=255;
  h.paintCover(-1,0);
  assert.equal(part.mesh.visible,false);
  assert.ok(!land.mesh.visible);
  t.shown=false;t.share=0;
  h.paintCover(-1,0);
  assert.equal(part.mesh.visible,true);
  part.mesh.geometry.dispose();
  part.mesh.material.dispose();
  land.mesh.geometry.dispose();
  land.mesh.material.dispose();
});
