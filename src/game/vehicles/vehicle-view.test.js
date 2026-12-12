import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {createCameraRig,chaseFraction,clearFraction,trafficFraction} from '../camera.js';
import {createCar,CAR} from '../physics/car.js';
import {specOf} from '../physics/classes.js';
import {DRIVEN,SPECS,TYPES,wheelsOf} from './bodies.js';
import {cabinOf} from './cabin.js';
import {contactTexture} from './contact.js';
import {createFleetModel} from './fleet-model.js';
import {createFleet,fleetPaint} from './fleet.js';
import {createPlayerCar} from './player-car.js';

const empty={colliders:()=>[],groundAt:()=>null};
const cameraOf=(aspect=1.6)=>new THREE.PerspectiveCamera(60,aspect,.22,16000);
const vehicleOf=(car,model)=>({view:car.state,spec:car.spec,heading:car.heading,model});

test('player cockpit sees the actual dashboard, live gauges update on change and paint repairs',async t=>{
  // Keep the shipped geometry, materials and node poses. Omit only image
  // decoding so this can exercise the production loader path without WebGL.
  const bytes=await readFile(new URL('../../../public/assets/game/car-concept.glb',import.meta.url));
  const length=bytes.readUInt32LE(12),json=JSON.parse(bytes.subarray(20,20+length));
  delete json.images;delete json.textures;delete json.extensionsRequired;
  for (const m of json.materials) for (const block of [m,m.pbrMetallicRoughness,...Object.values(m.extensions ?? {})]) {
    for (const key of Object.keys(block ?? {})) if (key.endsWith('Texture')) delete block[key];
  }
  bytes.fill(32,20,20+length);bytes.write(JSON.stringify(json),20,length);
  const gltf=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length),'');
  const labels=[],ctx={fillRect(){},fillText(label){labels.push(label);},createRadialGradient:()=>({addColorStop(){}})};
  const prior=globalThis.document;
  globalThis.document={createElement:()=>({getContext:()=>ctx})};
  t.after(()=>{if (prior) globalThis.document=prior;else delete globalThis.document;});
  const model=createPlayerCar(new THREE.Scene(),{load:async()=>gltf}),car=createCar();
  t.after(()=>model.dispose());
  assert.ok(await model.loading);
  model.group.updateMatrixWorld(true);
  const ray=new THREE.Raycaster(model.cockpit,new THREE.Vector3(-.005,.18,1.121).sub(model.cockpit).normalize());
  assert.equal(ray.intersectObject(model.body,true)[0].object.name,'body Dashboard');
  assert.ok(model.body.getObjectByName('Fascia inserts').geometry.index.count<=300);
  const paint=model.body.getObjectByName('body Paint 1 Carmine').material;
  model.setInside(true);
  Object.assign(car.state,{gear:4,rpm:3200,speed:32});
  model.update(car,.016,{wear:[0,0,0,1]});assert.equal(paint.clearcoat,0);
  model.update(car,.016,{wear:[0,0,0,0]});assert.ok(paint.clearcoat>.8);
  assert.deepEqual(labels,['4','RPM','BOOST']);
});

test('a garage jamb grazing the near plane shortens the chase boom',()=>{
  const a=new THREE.Vector3(0,1.6,0),b=new THREE.Vector3(0,2,-6);
  const wall={type:'prism',ring:[[.21,-3],[2,-3],[2,-5],[.21,-5]],y0:0,y1:4};
  const world={...empty,colliders:()=>[wall]};
  assert.equal(clearFraction(world,a,b),1);
  const f=chaseFraction(world,a,b,[],.32);
  assert.ok(f>.4 && f<.5);
  const indexed={solids:{indexed:()=>true},raycast:(x,y,z,dx,dy,dz)=>x>.2?{t:-3/dz}:null};
  assert.ok(Math.abs(chaseFraction(indexed,a,b,[],.32)-f)<1e-6);
  // A fully extended boom may be many metres long. Do not force a minimum
  // percentage when that would put the camera through the nearest surface.
  assert.equal(chaseFraction({...indexed,raycast:()=>({t:.18})},a,b,[],.32),0);
});

test('traffic respects trailer offsets, cross traffic, overhead decks and hidden cars',()=>{
  const a={x:0,y:2,z:0},b={x:0,y:2,z:-8};
  const trailer={x:0,y:0,z:-10,yaw:0,width:2.58,length:13.6,spec:SPECS.trailer};
  assert.ok(Math.abs(trafficFraction(a,b,[trailer],.3)-.2)<1e-6);
  const van={x:0,y:0,z:-5,yaw:Math.PI/2,width:2,length:5,height:2.2};
  assert.ok(Math.abs(trafficFraction(a,b,[van],.3)-3.7/8)<1e-6);
  assert.equal(trafficFraction(a,b,[{...van,y:4},{...van,height:1.4},{...van,fleet:{hidden:true}}],.3),1);
});

test('a reversing vehicle retracts at once, then recovers without jumping',()=>{
  const camera=cameraOf(),rig=createCameraRig(camera,empty),car=createCar(CAR);
  car.state.y=CAR.cg;car.state.forward=-3;car.state.speed=3;car.state.vz=-3;
  const vehicle=vehicleOf(car,{}),tick=()=>rig.update(1/60,{vehicle});
  tick();
  assert.ok(camera.position.z<-5);
  vehicle.cameraBodies=[{x:0,y:0,z:-5,yaw:0,width:2,length:5,height:2.8}];
  tick();const blocked=camera.position.z;
  assert.ok(blocked>-2.5 && blocked<-1.8);
  vehicle.cameraBodies=[];tick();
  assert.ok(camera.position.z<blocked && camera.position.z>blocked-.25);
  for (let i=0;i<150;i++) tick();
  assert.ok(camera.position.z<-5.6);
});

test('changing views at speed follows the vehicle through the blend',()=>{
  const camera=cameraOf(),rig=createCameraRig(camera,empty),car=createCar(CAR);
  const vehicle=vehicleOf(car,{hood:{x:0,y:.5,z:1.1},eye:{x:0,y:.4,z:.38}});
  car.state.speed=40;car.state.vz=40;car.state.forward=40;
  rig.setView('hood');rig.update(.016,{vehicle});rig.toggleView();
  for (let i=0;i<25;i++) {
    car.state.z+=40/60;rig.update(1/60,{vehicle});
    const offset=camera.position.z-car.state.z;
    assert.ok(offset>=.379 && offset<=1.101);
  }
  assert.equal(rig.blending,false);
});

test('all fleet cabs put the eye in the glass and the cluster below the road, in two draws',()=>{
  const scene=new THREE.Scene();
  for (const type of DRIVEN) {
    const spec=specOf(type),car=createCar(spec),body=SPECS[type],seat=cabinOf(body);
    const entry={lights:{},wear:new Float32Array(4)},model=createFleetModel(scene,entry,spec);
    const eye=model.cockpit;
    assert.ok(eye.y+spec.cg>seat.low+.08 && eye.y+spec.cg<seat.high-.04,type);
    assert.ok(eye.z+spec.cgz<seat.head && model.hood.z>eye.z,type);
    model.setInside(true);
    model.update(car,.016,{ground:{y:0,nx:0,ny:1,nz:0}});
    const meshes=[];scene.traverseVisible(o=>{if (o.isMesh) meshes.push(o);});
    assert.equal(meshes.length,2);
    for (const mesh of meshes) for (const a of Object.values(mesh.geometry.attributes)) assert.ok(a.array.every(Number.isFinite),type);
    const position=meshes[0].geometry.attributes.position,before=position.array.slice();
    car.state.speed=22;car.state.rpm=3000;model.update(car,.016,{steer:.2});
    assert.notDeepEqual(position.array,before);
    for (const aspect of [.48,1.6,2.37]) {
      const camera=cameraOf(aspect),rig=createCameraRig(camera,empty),vehicle=vehicleOf(car,model);
      rig.setView('cockpit');rig.update(2,{vehicle});
      const cluster=model.eye.clone().add(new THREE.Vector3(0,-.265,.55)).add(car.state).project(camera);
      assert.ok(cluster.y<-.2 && cluster.y>-.85,type);
      const fov=camera.fov;rig.zoomBy(.85);rig.update(2,{vehicle});
      assert.ok(camera.fov<fov);
      assert.ok(camera.position.distanceTo(eye.clone().add(car.state))<1e-6);
    }
    model.dispose();assert.equal(scene.children.length,0);assert.equal(entry.contactMatrix,null);
  }
});

test('one contact atlas puts shade under each axle and clears the footprint edges',()=>{
  const texture=contactTexture(TYPES.map(t=>SPECS[t])),{data,width,height}=texture.image,h=height/TYPES.length;
  for (const [i,type] of TYPES.entries()) {
    const b=SPECS[type],alpha=(u,v)=>data[4*((i*h+Math.floor(v*h))*width+Math.floor(u*width))+3];
    assert.equal(alpha(.02,.02),0);
    for (const [x,,z] of wheelsOf(b)) for (const side of [-1,1]) {
      const u=.5+side*x/(b.width*1.5),v=.5-(z-(b.front+b.end)/2)/((b.front-b.end)*1.16);
      assert.ok(alpha(u,v)>220,type);
      assert.ok(alpha(u,v)>alpha(.5,v),type);
    }
  }
  texture.dispose();
});

test('freight finishes vary within the same instance list and service paint survives transfer',()=>{
  const f=createFleet(new THREE.Scene()),paint=[.55,.55,.55];
  const queue=Array.from({length:40},()=>f.add({type:'trailer',paint:SPECS.trailer.fixedPaint,route:'motorway'}));
  assert.equal(new Set(queue.map(c=>c.paint.join())).size,7);
  assert.ok(queue.every((c,i)=>!i || c.paint!==queue[i-1].paint));
  assert.equal(fleetPaint('sedan',paint,'motorway',.01),paint);
  assert.notEqual(fleetPaint('sedan',paint,'secondary',.01),paint);
  const parked=f.add({type:'van',paint,x:0,z:0,fixed:true});
  parked.parked=true;assert.equal(f.take(parked).paint,parked.paint);
  const camera=cameraOf();f.update(camera,1/60,0);
  assert.equal(f.tiers.trailer.near.count,queue.length);
  f.dispose();
});

test('drone zoom changes reach progressively and snap resets the spring',()=>{
  const camera=cameraOf(),rig=createCameraRig(camera,empty),drone={state:{x:0,y:3,z:0,vx:0,vz:0}};
  rig.setMode('fly');rig.snap();rig.update(1/60,{drone});
  const start=-camera.position.z;
  rig.zoomBy(2);rig.update(1/60,{drone});
  assert.ok(-camera.position.z>start && -camera.position.z<start*1.2);
  rig.snap();rig.update(1/60,{drone});
  assert.ok(Math.abs(camera.position.z+start*2)<1e-6);
});
