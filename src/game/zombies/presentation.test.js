import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {GUNS} from './arsenal.js';
import {ammoStatus,drawRounds} from './counter.js';
import {energyCells,cellGeometry} from './energy.js';
import {spentCells,createPatina} from './patina.js';
import {squeezeDepth} from '../combat/first-person.js';

test('every load shows the chambered round and distinct low, reloading and exhausted states',()=>{
  for(const [i,g] of GUNS.entries()) {
    const w={ammo:g.magazine+1,reserve:g.reserve};
    const status=ammoStatus(w,i);
    assert.deepEqual(status,{capacity:w.ammo,low:false,empty:false,reload:false});
    w.ammo=1;
    assert.ok(ammoStatus(w,i).reload);
    w.reloading=true;
    assert.ok(!ammoStatus(w,i).reload);
    w.reloading=false;w.reserve=0;
    assert.ok(!ammoStatus(w,i).empty);
    w.ammo=0;
    assert.ok(ammoStatus(w,i).empty);
    for(const loaded of [0,1,g.magazine+1]) {
      let live=0,spent=0;
      const ctx={createLinearGradient:()=>({addColorStop(){}}),clearRect(){},save(){},translate(){},transform(){},
        beginPath(){},moveTo(){},lineTo(){},quadraticCurveTo(){},closePath(){},fillRect(){},restore(){},
        fill(){if(typeof this.fillStyle==='string')spent++;else live++;}};
      drawRounds({getContext:()=>ctx,width:536,height:70},status.capacity,loaded,loaded<2);
      assert.equal(live,loaded*2);assert.equal(spent,(status.capacity-loaded)*2);
    }
  }
});

test('power cell details share a draw, keep first person depth, track the last charge and release on swap',()=>{
  const group=new T.Group(),cells=energyCells(group,squeezeDepth);
  let freed=0;
  for(const [energy,g] of GUNS.entries()) {
    const geo=cellGeometry(energy);
    assert.ok(geo.attributes.position.array.every(Number.isFinite));
    assert.equal(geo.attributes.position.count,geo.attributes.segment.count);
    geo.dispose();
    const w={energy,glow:g.color,ammo:1,recoil:0};
    cells.update(w);
    assert.equal(group.children.length,1);
    const mesh=group.children[0],s={...T.ShaderLib.standard,uniforms:{}};
    mesh.geometry.addEventListener('dispose',()=>freed++);
    mesh.material.onBeforeCompile(s);
    assert.match(s.vertexShader,/near01/);
    assert.equal(s.uniforms.uCharge.value,1/6);
    cells.update({...w,ammo:0});
    assert.equal(s.uniforms.uCharge.value,0);
  }
  cells.dispose();
  assert.equal(freed,3);assert.equal(group.children.length,0);
});

test('spent effects are bounded and the finish turns off in free roam',()=>{
  const group=new T.Group(),pivot=new T.Group(),spent=spentCells(group,squeezeDepth);
  for(let shots=1;shots<=12;shots++)spent.update(.04,{shots,energy:0,kickImpulse:1,drawn:true},pivot);
  assert.equal(group.children[0].count,4);
  assert.ok(group.children[0].instanceMatrix.array.every(Number.isFinite));
  spent.update(.05,{drawn:true},pivot);
  assert.equal(group.children[0].count,0);
  spent.dispose();
  const patina=createPatina(),m=squeezeDepth(new T.MeshStandardMaterial());
  patina.attach(m);
  const s={...T.ShaderLib.standard,uniforms:{}};
  m.onBeforeCompile(s);
  assert.match(s.vertexShader,/near01/);
  patina.update({energy:2,glow:GUNS[2].color,recoil:0});
  assert.equal(s.uniforms.uFinish.value,true);
  patina.update({});
  assert.equal(s.uniforms.uFinish.value,false);
});
