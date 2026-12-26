import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {Scene,PerspectiveCamera,Vector3} from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {createPeople} from '../people.js';
import {CLIPS,clipRow,createCrowd} from './crowd.js';
import {bake} from './motion.js';
import {readPerson} from './character.js';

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
test('whoever stands has both soles on the ground, and they stay where they are',async()=>{
  const gltf=await shipped();
  for (const name of ['man3','woman4','boy1','girl1']) {
    const {meshes,bones}=readPerson(gltf,name),{data}=bake(bones),g=meshes[0].geometry,P=g.attributes.position,I=g.attributes.skinIndex,W=g.attributes.skinWeight,wide=bones.length*12;
    // The corners of the shoes that are on the ground as the body was modelled.
    const under=[[],[]];
    for (let i=0;i<P.count;i++) if (P.getY(i)<.006) under[P.getX(i)>0?0:1].push(i);
    assert.ok(under.every(u=>u.length>2),name);
    const at=(i,row,k)=>{let v=0;for (let c=0;c<3;c++) {const o=row*wide+I.getComponent(i,c)*12+k*4;v+=W.getComponent(i,c)*(data[o]*P.getX(i)+data[o+1]*P.getY(i)+data[o+2]*P.getZ(i)+data[o+3]);}return v;};
    for (const clip of ['idle','rest','chat','talk','flinch','turn']) {
      const first=clipRow(clip,0)[0];
      for (let f=0;f<CLIPS[clip][0];f+=5) {
        const down=under.map(u=>Math.max(...u.map(i=>Math.abs(at(i,first+f,1)))));
        assert.ok(Math.min(...down)<.007,`${name} ${clip} ${f}: ${down}`);
        if (clip==='turn') continue; // one foot is lifted
        assert.ok(Math.max(...down)<.007,`${name} ${clip} ${f}: ${down}`);
        for (const u of under) for (const k of [0,2]) assert.ok(Math.abs(at(u[0],first+f,k)-at(u[0],first,k))<.004,`${name} ${clip} slides`);
      }
    }
  }
});
