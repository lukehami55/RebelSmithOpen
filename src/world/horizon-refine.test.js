import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {Horizon} from './horizon.js';

// Two plain patches, one before the player (who looks north, to -z) and one behind.
function scene({late=0}={}) {
  const view=new THREE.PerspectiveCamera(60,1.6,1,20000),asked=[],put=[];
  view.position.set(512,30,512);view.updateMatrixWorld();
  const h=Object.assign(Object.create(Horizon.prototype),{patches:new Map(),pending:new Map(),
    world:{view,late:new Set(Array(late).keys()),tiles:new Map(),origin:{},epoch:1,distance:[{postMessage:m=>asked.push(m)}]}});
  for (const [px,pz] of [[0,-2],[0,2]]) h.patches.set(`0:${px},${pz}`,{key:`0:${px},${pz}`,level:0,px,pz,plain:true,low:0,high:10,bounds:[px*1024,pz*1024,px*1024+1024,pz*1024+1024]});
  h.drop=key=>h.patches.delete(key);
  const install=h.install;
  h.install=data=>{if (h.patches.has(data.key)) return install.call(h,data);put.push(data);};
  return {h,view,asked,put,turn:now=>h.refine(512,512,now,{x:512,z:512,vx:0,vz:0,look:null})};
}

test('a plain far patch is made again once the tiles stand, and only where nobody looks',()=>{
  const {h,asked,turn}=scene({late:3});
  turn(1000);assert.equal(asked.length,0,'tiles are still wanting');
  h.world.late.clear();turn(2000);
  assert.deepEqual(asked.map(m=>[m.key,Boolean(m.plain)]),[['0:0,2',false]],'the one behind, finely');
  turn(3000);assert.equal(asked.length,1,'one at a time');
});

test('the fine one waits for a look elsewhere, and a failure leaves the plain one',()=>{
  const {h,view,put,turn}=scene();
  turn(1000);
  view.rotation.y=Math.PI; // the player turns round before it comes
  h.install({epoch:1,key:'0:0,2',patch:{plain:false}});
  turn(2000);assert.equal(put.length,0,'in the picture: it waits');
  assert.ok(h.patches.get('0:0,2').plain);
  view.rotation.y=0;turn(3000);
  assert.deepEqual(put.map(d=>d.key),['0:0,2'],'out of the picture: put in');
  const again=scene();again.turn(1000);
  again.h.install({epoch:1,key:'0:0,2',error:'no answer'});
  assert.ok(again.h.patches.get('0:0,2').plain);assert.equal(again.h.pending.size,0);
  again.turn(2000);assert.equal(again.asked.length,1,'not asked for ever again');
});
