import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {env} from './environment.js';
import {createLamps} from './lamps.js';
import {beamStops,createLightField,carried,SHELTER} from './light-field.js';
import {createBeams} from '../game/fx/beams.js';

test('diagonal forecourt pools stay under the soffit and moving lights upload only the suffix',()=>{
  const local=[[0,0],[36,0],[36,9],[0,9]],outer=local.map(([x,z])=>[(x-z)*Math.SQRT1_2,(x+z)*Math.SQRT1_2]);
  const cover={id:1,outer,kind:'fuel',y:5},tiles=[0,1].map(()=>({bounds:[-30,-30,40,40],meta:{buildings:{covers:[cover]}}}));
  const world={tiles,onTile(){},groundAt:()=>({y:0})};
  let field;
  const renderer={shadowMap:{autoUpdate:true},getClearColor(){},setClearColor(){},getClearAlpha:()=>1,
    setRenderTarget(){},compile(){},render(scene){field=scene.children[0];}};
  const lamps=createLamps({scene:new THREE.Scene(),instancer:{tiles:[]},world,renderer});
  const camera={position:new THREE.Vector3()},night=env.uNight.value;
  try {
    env.uNight.value=1;
    lamps.update(camera,0);
    assert.equal(field.geometry.instanceCount,4);
    const {place}=field.geometry.attributes,buffer=place.data,version=buffer.version;
    for (let i=0;i<4;i++) assert.ok(Math.abs((place.getZ(i)-place.getX(i))*Math.SQRT1_2-4.5)<.001);
    lamps.update(camera,.016);
    assert.equal(buffer.version,version);
    env.glows.push({x:1,y:2,z:3,r:5,rgb:[1,1,1],k:1});
    lamps.update(camera,.016);
    assert.equal(field.geometry.instanceCount,5);
    assert.deepEqual(buffer.updateRanges,[{start:4*buffer.stride,count:buffer.stride}]);
  } finally {env.uNight.value=night;env.glows.length=0;}
});

test('road cutoffs follow the arm, with one field card per post and a filtered core per live lens',()=>{
  const scene=new THREE.Scene(),world={tiles:[],onTile(){}};
  const packet=(kind,yaw=0,scale=1)=>({kind,count:1,box:[0,0,0,0],data:new Float32Array([0,4,0,yaw,1,scale,1,0,1,1,1,0])});
  const posts=[packet('lamp.street',Math.PI/2),packet('lamp.highway'),packet('lamp.lot'),packet('lamp.flood'),packet('lamp.street',0,0)];
  let field;
  const renderer={domElement:{height:540},shadowMap:{autoUpdate:true},autoClear:false,getClearColor(){},setClearColor(){},
    getClearAlpha:()=>1,setRenderTarget(){},compile(){},clear(){},render(s){field=s.children[0];}};
  const lamps=createLamps({scene,instancer:{tiles:[posts]},world,renderer}),glow=scene.getObjectByName('lamp glow');
  const camera={position:new THREE.Vector3()},night=env.uNight.value;
  try {
    env.uNight.value=1;
    lamps.update(camera,0);
    assert.equal(field.geometry.instanceCount,4);
    const {aim,place}=field.geometry.attributes;
    assert.deepEqual(posts.slice(0,4).map((_,i)=>aim.getZ(i)),[2.25,2.25,0,2]);
    assert.ok(Math.abs(aim.getX(0)-1)<1e-6 && Math.abs(place.getX(0)-2.2)<1e-6);
    assert.ok(aim.getY(1)===1 && place.getZ(1)===3);
    assert.equal(glow.geometry.instanceCount,9);
    const positions=glow.geometry.attributes.place;
    for (const height of [540,1080,1440]) {
      renderer.domElement.height=height;
      lamps.update(camera,.016);
      assert.equal(glow.material.uniforms.pixel.value,2/height);
      assert.equal(glow.geometry.attributes.place,positions);
    }
    let released=0;
    glow.geometry.addEventListener('dispose',()=>released++);
    for (let i=0;i<40;i++) posts.push(packet('lamp.lot'));
    camera.position.x=30;
    lamps.update(camera,.016);
    assert.equal(released,1);
    assert.equal(glow.geometry.instanceCount,89);
    assert.equal(field.geometry.instanceCount,44);
    const larger=glow.geometry.attributes.place;
    assert.ok(larger.count>=89);
    camera.position.x=60;
    lamps.update(camera,.016);
    assert.equal(glow.geometry.attributes.place,larger);
    env.uNight.value=0;
    lamps.update(camera,.016);
    assert.equal(glow.visible,false);
  } finally {env.uNight.value=night;}
});

test('a shared threshold lights once, and fixed and moving lights use the same dusk weight',()=>{
  const frontage=[{kind:'tower',door:{x:0,z:2,dirX:0,dirZ:1,lift:.5}}];
  const tiles=[[-20,-20,0,20],[0,-20,20,20]].map(bounds=>({bounds,meta:{buildings:{frontage}}}));
  const world={tiles,onTile(){},groundAt:()=>({y:4})};
  let draws=0,mesh;
  const renderer={shadowMap:{autoUpdate:true},autoClear:false,getClearColor(){},setClearColor(){},getClearAlpha:()=>1,
    setRenderTarget(){},compile(){},render(scene){draws++;mesh=scene.children[0];}};
  const lamps=createLamps({scene:new THREE.Scene(),instancer:{tiles:[]},world,renderer});
  const camera={position:new THREE.Vector3()};
  carried[5].r=carried[6].r=env.uNight.value=0;
  lamps.update(camera,0);
  assert.equal(draws,0);
  env.uNight.value=.25;
  env.beams.push({x:0,y:5,z:5,ux:0,uz:1,reach:42,rgb:[1,.95,.85],k:1.5});
  lamps.update(camera,0);
  assert.equal(draws,1);
  assert.equal(mesh.geometry.instanceCount,2);
  const {aim,place,tone}=mesh.geometry.attributes;
  assert.equal(aim.getZ(0),3);
  assert.equal(aim.getZ(1),1);
  assert.ok(Math.abs(place.getY(0)-7.3)<1e-5);
  assert.equal(tone.getX(1),1.5);
  assert.equal(mesh.material.uniforms.night,env.uNight);
  assert.equal(renderer.shadowMap.autoUpdate,true);
  assert.equal(renderer.autoClear,false);
  env.beams.length=0;
  env.uNight.value=1;
  lamps.update(camera,0);
  assert.equal(mesh.geometry.instanceCount,1);
});

test('runoff still uses the shelter strip in daylight after snow recedes',()=>{
  const field=createLightField({scene:new THREE.Scene(),renderer:{setRenderTarget(){},compile(){}}});
  let draws=0;
  field.shelter={draw(renderer,target,x,z,y){
    draws++;
    assert.deepEqual([x,z,y],[-SHELTER/2,-SHELTER/2,256]);
    assert.equal(target.scissor.w,SHELTER);
    return true;
  }};
  env.uNight.value=carried[6].r=0;
  const eye={x:1,y:265,z:-1};
  for (const wet of [0,.1,0]) {
    carried[5].r=wet;
    field.update(eye);
    assert.equal(carried[3].r,0);
    assert.equal(carried[3].g,wet?1:0);
  }
  assert.equal(draws,1);
});

test('a beam crossing an opening only loses the lobes intercepted at lens height',()=>{
  const wall=(a,b,z,y0=0)=>({kind:'wall',type:'prism',y0,y1:y0+3,ring:[[a,z],[b,z],[b,z+.25],[a,z+.25]]});
  const b={x:0,y:2.6,z:0,ux:0,uz:1,lensY:.8,reach:42};
  const solids=[wall(-30,-1.5,10),wall(1.5,30,10),wall(-30,30,10,2),wall(-30,30,3,-4),
    {...wall(-30,30,6),gone:true},{...wall(-30,30,8),material:'glass'}];
  const world={colliders:()=>solids};
  assert.deepEqual([...beamStops(world,b)],[10,10,10,42,42,42,10,10,10]);
  for (const x of [-8,-4,4,8]) assert.equal(beamStops(world,{...b,x})[4],10);
  // Other headings, offsets and winding. Count the transmission at every sampled bearing,
  // at a receiver two metres beyond an opaque wall (outside the field's 1 m filter).
  let leaks=0,n=0;
  for (const angle of [.12,1.3,2.67,3.83,5.3,6.2]) for (const depth of [4,11,21]) {
    const ux=Math.sin(angle),uz=Math.cos(angle),x=316,z=-44,c=wall(-20,20,depth);
    c.ring=c.ring.reverse().map(([a,s])=>[x+ux*s+uz*a,z+uz*s-ux*a]);
    for (const limit of beamStops({colliders:()=>[c]},{...b,ux,uz,x,z})) {
      n++;
      if (limit>depth+2) leaks++;
      assert.ok(Math.abs(limit-depth)<1e-4);
    }
  }
  assert.equal(n,162);
  assert.equal(leaks,0);
});

test('opposing cars aim their headlight and brake pools in opposite directions and release the brake',()=>{
  const scene=new THREE.Scene(),beams=createBeams(scene),camera=new THREE.PerspectiveCamera();
  const car={x:1,y:0,z:-8,yaw:0,front:2,rear:-2,width:1.8,head:1,brake:1,lamp:.76};
  env.uNight.value=1;
  beams.update([car,{...car,yaw:Math.PI,x:-1,y:3,z:8,brake:0,lamp:1.1}],camera);
  assert.deepEqual(env.beams.filter(b=>b.reach===42).map(b=>[b.y,b.high,b.lensY]),[[.76,.76,.76],[4.1,1.1,4.1]]);
  assert.deepEqual(env.beams.map(b=>[b.uz,b.z,b.reach]),[[1,-6.5,42],[-1,-10,6],[-1,6.5,42]]);
  assert.ok(env.beams[1].rgb[0]>env.beams[1].rgb[2]*10);
  beams.update([{...car,brake:0}],camera);
  assert.equal(env.beams.length,1);
  env.uNight.value=0;
  beams.update([car],camera);
  assert.equal(env.beams.length,0);
  beams.dispose();
});

test('what is drawn into the lamp map is linked for that map while the place is made',()=>{
  const linked=[];
  let target=null;
  const renderer={shadowMap:{},setRenderTarget(t){target=t;},compile(root){linked.push([target?.textures.length,root.children[0].material.type]);}};
  createLamps({scene:new THREE.Scene(),instancer:{tiles:[]},world:{tiles:[],onTile(){}},renderer});
  assert.deepEqual(linked,[[2,'RawShaderMaterial'],[2,'RawShaderMaterial']],'the lamps and the shelter strip');
  assert.equal(target,null);
});
