import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {createWaterFx,wakeShape} from './fx.js';
import {env} from '../../render/environment.js';
import {createWaterLife} from './life.js';

function trail({depth=4,dock=null,shore=-10,ice=0}={}) {
  const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(),sheet={depth,ice,y:4};
  const tile={bounds:[-4,-4,4,4],meta:{waterBodies:{size:2,step:8,level:[4,4,4,4],shore:[shore+4,shore-4,shore+4,shore-4].map(v=>v*10),
    flow:new Int8Array(8),kind:new Uint8Array(4),names:['lake']}}};
  let checks=0;
  const fx=createWaterFx({scene,world:{waterAt:()=>{checks++;return sheet;},tileAt:()=>tile,colliders:()=>dock?[dock]:[]}});
  const flat=scene.getObjectByName('Water rings'),step=()=>fx.update(.1,camera);
  for (let z=0;z<=12;z+=.25) fx.wake('boat',0,z,0,9,1,4,'runabout');
  step();
  return {fx,flat,sheet,step,scene,checks:()=>checks};
}

test('fast hulls maintain a longer wash, a pontoon spreads and a kayak churns less',()=>{
  const fast=wakeShape(12,1,'runabout'),slow=wakeShape(3,1,'runabout');
  assert.ok(fast.life>slow.life && fast.churn>slow.churn);
  assert.ok(wakeShape(8,1,'pontoon').spread>wakeShape(8,1,'runabout').spread);
  assert.ok(wakeShape(2,.4,'kayak').alpha<wakeShape(2,.4,'jetski').alpha);
});

test('foam fades in shallows, stays off ice and clears on a winter switch',()=>{
  const deep=trail(),shallow=trail({depth:.18}),frozen=trail({ice:.03}),old=env.season.ice;
  try {
    assert.ok(deep.flat.count>0 && shallow.flat.count>0);
    assert.ok(shallow.flat.geometry.attributes.aLook.getZ(0)<deep.flat.geometry.attributes.aLook.getZ(0)*.3);
    assert.equal(frozen.flat.count,0);
    assert.equal(frozen.scene.getObjectByName('Water drops').count,0);
    deep.sheet.ice=env.season.ice=.25;
    deep.step();
    assert.ok(deep.scene.children.every(m=>m.count===0));
  } finally {env.season.ice=old;for (const t of [deep,shallow,frozen]) t.fx.dispose();}
});

test('a spreading wake stays clear of dock decks and the bank without further terrain queries',()=>{
  const dock={type:'prism',kind:'dock',y0:4.2,y1:4.5,ring:[[2,-20],[5,-20],[5,30],[2,30]]};
  const t=trail({dock,shore:-3}),m=new THREE.Matrix4(),checks=t.checks();
  assert.ok(t.flat.count>0 && checks<40);
  for (let j=0;j<25;j++) {
    for (let i=0;i<t.flat.count;i++) {
      t.flat.getMatrixAt(i,m);
      const x=m.elements[12],radius=m.getMaxScaleOnAxis()*.5;
      // Vertical scale stays one even when a patch shrinks to a point.
      const extent=Math.min(radius,Math.hypot(m.elements[8],m.elements[10])*.5);
      assert.ok(x+extent<=2.001 && x-extent>=-3.001,`frame ${j}, kind ${t.flat.geometry.attributes.aLook.getX(i)}, x ${x}, r ${extent}`);
    }
    t.step();
  }
  assert.equal(t.checks(),checks);
  t.fx.dispose();
});

test('a frozen lake retires ambient boats and prevents new launches',()=>{
  const tile={meta:{water:{spots:[{type:'open',x:30,y:1,z:20,room:18,kind:2,fetch:120}]}}};
  const world={tiles:new Map([[1,tile]]),tileAt:()=>tile,waterAt:()=>({y:1,depth:4,ice:env.season.ice}),colliders:()=>[]};
  const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(),old=env.season.ice;
  const life=createWaterLife({scene,camera,world,time:{value:0}});
  try {
    env.season.ice=0;
    life.update(1/60);
    assert.equal(life.boats.length,1);
    env.season.ice=.22;
    life.update(1/60);
    assert.equal(life.boats.length,0);
    life.reset();
    for (let k=0;k<21;k++) life.update(1/60);
    assert.equal(life.boats.length,0);
  } finally {env.season.ice=old;life.dispose();}
});
