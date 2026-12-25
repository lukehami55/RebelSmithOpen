import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {Scene,PerspectiveCamera,Vector3} from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {createPeople} from '../people.js';
import {clipRow,createCrowd} from './crowd.js';

/** The shipped skeletons and LODs, without decoding browser textures in Node. */
async function shipped() {
  const bytes=await readFile(new URL('../../../public/assets/game/people-2.glb',import.meta.url));
  const length=bytes.readUInt32LE(12),json=JSON.parse(bytes.subarray(20,20+length));
  for (const m of json.materials) {delete m.pbrMetallicRoughness.baseColorTexture;delete m.emissiveTexture;delete m.normalTexture;}
  json.extensionsRequired=['EXT_meshopt_compression'];
  bytes.fill(32,20,20+length);bytes.write(JSON.stringify(json),20,length);
  await MeshoptDecoder.ready;
  return new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length),'');
}
test('a finished pedestrian blend keeps the body and shadow, only a corpse dissolves',async t=>{
  const gltf=await shipped();
  const scene=new Scene(),camera=new PerspectiveCamera();
  const people=createPeople({scene,camera,assets:{load:async()=>gltf},density:0,
    world:{groundAt:()=>({y:0}),colliders:()=>[]},traffic:{index:{nearby:()=>[],list:[]},visible:()=>true}});
  t.after(()=>people.dispose());
  await Promise.resolve();
  assert.ok(people.ready);
  const meshes=scene.getObjectByName('People').children.filter(m=>m.name==='crowd');
  function check(vanish,shadows) {
    const near=meshes.filter(m=>m.runs.bodies);
    assert.equal(near.length,1);
    assert.equal(near[0].runs.bodies,1);
    // Whose the first run is, and what the ledger says of them.
    const told=near[0].runs.told,who=told[near[0].runs.base*4];
    assert.equal(told[who*4+18],vanish);
    assert.equal(meshes.reduce((sum,m)=>sum+(m.shade?.bodies ?? 0),0),shadows);
  }
  people.parkWalk({x:0,y:0,z:-5,tx:10,tz:-5});
  const [p]=people.people;
  p.delay=.2;p.gait='walk';
  people.update(1/30,{vehicles:[]});
  assert.equal(p.fade,0);
  for (let i=0;i<30;i++) people.update(1/30,{vehicles:[]});
  assert.equal(p.clip,'walk');
  assert.equal(p.fade,1);
  check(0,1);

  const corpse={...p,anim:[...clipRow('fall',1),1],fade:0};
  for (const vanish of [0,.75,1]) {
    people.drawSurvivors([{...corpse,vanish}]);
    check(vanish,vanish>.5?0:1);
  }
});
test('clips of a mode’s own stand in rows after the game’s, one after the other, and loop',async()=>{
  const gltf=await shipped(),raise=frames=>({frames,pose(p,u) {p.locomotion({speed:0,sway:u*6.28,armsFree:0});p.arm('L',new Vector3(.3,1,.1),new Vector3(0,1,0));p.solve();}});
  const crowd=createCrowd(new Scene(),{load:async()=>gltf},{extra:[raise(4),raise(6)]});
  await Promise.resolve();
  assert.ok(crowd.ready);
  const first=crowd.own(0,0),second=crowd.own(1,0);
  assert.ok(first[0]>clipRow('walk',.99)[0]);
  assert.deepEqual(crowd.own(0,.5),[first[0]+2,first[0]+3,0]);
  assert.equal(crowd.own(0,.9)[1],first[0]);
  assert.equal(second[0],first[0]+4);
});
