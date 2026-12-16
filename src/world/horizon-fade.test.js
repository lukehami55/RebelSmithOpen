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
  const part={ranges:[cell],shell:true,mesh:new THREE.Mesh()};
  part.mesh.geometry.setIndex([0,0,0]);
  const land={cells:[cell],land:true,mesh:new THREE.Mesh()};
  const p={px:-1,pz:0,level:0,share:255,parts:[part,land]};
  const h=Object.assign(Object.create(Horizon.prototype),{
    world:{tiles:new Map([[cell.key,t]])},patches:new Map([['0:-1,0',p],['1:-1,0',{level:1,parts:[]}]]),
    cover:new Uint8Array(CELLS*CELLS*4),uniforms:{coverOrigin:{value:new THREE.Vector2()}},coverTexture:{}
  });
  h.paintCover(-1,0);
  assert.deepEqual([...h.cover.slice(0,4)],[255,255,127,255]);
  assert.deepEqual([...part.mesh.geometry.index.array],[0,1,2]);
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

test('outer scenery waits for play and the near ring and has a separate concurrency bound',()=>{
  const sent=[],world={quick:true,distance:[{postMessage:m=>sent.push(m)}],tiles:new Map()};
  const h=Object.assign(Object.create(Horizon.prototype),{
    world,patches:new Map(),pending:new Map(),failed:new Map(),failedAt:new Map(),queue:[],origin:[0,0],paintCover(){}
  });
  const x=128,z=128;
  for (const key of h.needed(x,z,3000)) {
    const [px,pz]=key.slice(2).split(',').map(Number);
    h.patches.set(key,{level:0,px,pz});
  }
  const ground={heights:new Float32Array(65*65)};
  h.patches.set('1:0,0',{level:1,px:0,pz:0,bounds:[0,0,4096,4096],ground});
  h.update(x,z);
  assert.ok(sent.length && sent.every(m=>!m.layer));
  world.quick=false;
  h.pending.clear();sent.length=0;
  h.pending.set('0:0,0',0);
  h.update(x,z);
  assert.ok(sent.every(m=>!m.layer));
  h.pending.clear();sent.length=0;
  h.update(x,z);
  const extra=sent.filter(m=>m.layer);
  assert.equal(extra.length,1);
  assert.equal(extra[0].ground,ground.heights);
  assert.equal(extra[0].layer,'city');
  h.install({key:extra[0].key,patch:{layer:'city',blocks:[]}});
  assert.ok(h.patches.get('1:0,0').city);
  assert.equal(h.patches.get('1:0,0').city.arrival.value,0);
});

test('light shells share the finished building threshold and skip only fully covered owners',()=>{
  const h=Object.assign(Object.create(Horizon.prototype),{uniforms:{}});
  const block=h.plain(0,'color');
  h.shared=[{block}];
  const p={...THREE.ShaderLib.lambert,uniforms:{}};
  block.onBeforeCompile(p);
  assert.match(p.fragmentShader,/noise<vHandover.x/);
  assert.match(p.fragmentShader,/distance\(horizonEye,vFar.xz\)/);
  assert.match(p.fragmentShader,/suiteLight/);
  const shape={tx:2,tz:-1,position:new Float32Array(9),normal:new Int8Array(12),color:new Uint8Array(12)};
  const [part]=h.blockParts(new THREE.Group(),0,[[block,[shape]]]);
  assert.ok(part.shell);
  assert.deepEqual([...part.mesh.geometry.attributes.aOwner.array],Array(3).fill(-ownerCode(2,-1)));
  part.mesh.geometry.dispose();
  block.dispose();
});

test('instanced roofs return when their near patch leaves and stay culled past the outer fade',()=>{
  const parent={level:1,px:0,pz:0,parts:[],group:new THREE.Group()};
  const h=Object.assign(Object.create(Horizon.prototype),{
    world:{tiles:new Map()},patches:new Map([['1:0,0',parent]]),
    cover:new Uint8Array(CELLS*CELLS*4),uniforms:{coverOrigin:{value:new THREE.Vector2()}},coverTexture:{}
  });
  h.addScenery(parent,{layer:'houses',houses:new Float32Array([50,200,50,1,0,8,5,6, 3100,200,0,1,0,8,5,6])});
  const {mesh}=parent.houses;
  const at=tx=>h.paintCover(tx-CELLS/2,-CELLS/2);
  at(0);
  assert.equal(mesh.count,2);
  h.patches.set('0:0,0',{level:0,px:0,pz:0,share:255,parts:[]});
  at(0);
  assert.equal(mesh.count,1);
  assert.equal(mesh.instanceMatrix.array[12],3100);
  at(-28);
  assert.ok(!mesh.visible);
  h.patches.delete('0:0,0');
  at(0);
  assert.equal(mesh.count,2);
  assert.equal(mesh.instanceMatrix.array[12],50);
  assert.equal(mesh.instanceMatrix.array[28],3100);
  mesh.geometry.dispose();
  mesh.material.dispose();
  mesh.dispose();
});
