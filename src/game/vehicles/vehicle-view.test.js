import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {createCameraRig,chaseFraction,clearFraction,trafficFraction} from '../camera.js';
import {createCar,CAR} from '../physics/car.js';
import {specOf} from '../physics/classes.js';
import {buildBody,DRIVEN,SPECS,TYPES,wheelsOf} from './bodies.js';
import {cabinOf} from './cabin.js';
import {contactTexture} from './contact.js';
import {createFleetModel} from './fleet-model.js';
import {createFleet,fleetPaint,finishOf} from './fleet.js';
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
  const ray=new THREE.Raycaster(model.cockpit.clone(),new THREE.Vector3(-.005,.18,1.121).sub(model.cockpit).normalize());
  assert.equal(ray.intersectObject(model.body,true)[0].object.name,'body Dashboard');
  for (const [kind,name] of [['head','Headlight'],['tail','Brakelight']]) {
    const lens=model.body.getObjectByName('body '+name).geometry;
    lens.computeBoundingBox();
    const [left,right]=model.lenses[kind];
    assert.ok(left.x<0 && right.x>0 && [left,right].every(p=>lens.boundingBox.containsPoint(p)));
  }
  assert.ok(model.body.getObjectByName('Fascia inserts').geometry.index.count<=300);
  const shell=model.body.getObjectByName('body Paint 1 Carmine'),paint=shell.material;
  const {uv,uv1}=shell.geometry.attributes;
  assert.equal(uv1.count,uv.count);
  assert.notDeepEqual(uv1.array,uv.array);
  assert.ok(paint.clearcoatRoughness<paint.roughness && paint.aoMapIntensity>0);
  const glass=model.body.getObjectByName('body Glass').material;
  assert.equal(glass.side,THREE.FrontSide);
  const outside=glass.opacity;
  const tail=model.body.getObjectByName('body Brakelight');
  assert.equal(model.body.children.filter(o=>o.material===tail.material).length,1);
  // The new guides must sit in front of the insert on both curved corners.
  // Keep bloom centred on the original high-mounted pair.
  assert.ok(model.lenses.tail.every(p=>p.y>.37));
  const stop={uniforms:{},vertexShader:THREE.ShaderLib.standard.vertexShader,fragmentShader:THREE.ShaderLib.standard.fragmentShader};
  tail.material.onBeforeCompile(stop);
  assert.match(stop.fragmentShader,/totalEmissiveRadiance\*=uHighStop/);
  assert.equal(stop.uniforms.uHighStop.value,0);
  for (const side of [-1,1]) for (const [x,y] of [[.36,.146],[.69,.17]]) {
    ray.set(new THREE.Vector3(side*x,y,-3),new THREE.Vector3(0,0,1));
    const [guide,insert,body]=ray.intersectObject(model.body,true);
    assert.equal(guide.object,tail);
    assert.equal(insert.object.name,'Fascia inserts');
    assert.equal(body.object,shell);
    assert.ok(body.distance-guide.distance<.03);
  }
  assert.deepEqual(labels,['624 TKR']);labels.length=0;
  const gloves=model.body.getObjectByName('Driving gloves');
  assert.equal(gloves.visible,false);
  assert.ok(gloves.geometry.index.count<=3000);
  model.setInside(true);
  assert.equal(glass.side,THREE.BackSide);assert.ok(glass.opacity<outside);
  assert.equal(gloves.visible,true);
  model.setHands(false);assert.equal(gloves.visible,false);
  model.setHands(true);
  Object.assign(car.state,{gear:4,rpm:3200,speed:32});
  model.update(car,.016,{wear:[0,0,0,1]});assert.equal(paint.clearcoat,0);
  model.update(car,.016,{wear:[0,0,0,0]});assert.ok(paint.clearcoat>.8);
  assert.deepEqual(labels,['4','RPM','BOOST']);
  car.state.brake=1;
  model.update(car,.25,{night:1,lights:true});
  const braking=tail.material.emissiveIntensity;
  assert.ok(stop.uniforms.uHighStop.value>.95);
  car.state.brake=0;
  model.update(car,.25,{night:1,lights:true});
  assert.ok(stop.uniforms.uHighStop.value<.05);
  assert.ok(tail.material.emissiveIntensity>0 && tail.material.emissiveIntensity<braking*.35);
  const eye=model.cockpit.clone().add(car.state);
  for (const steer of [-.6,0,.6]) {
    model.update(car,.016,{steer});model.group.updateMatrixWorld(true);
    assert.ok(gloves.parent.quaternion.angleTo(new THREE.Quaternion())<=.53);
    for (const x of [-.10,0,.10]) {
      const aim=new THREE.Vector3(x,.18,1.121).add(car.state);
      ray.set(eye,aim.sub(eye).normalize());
      assert.equal(ray.intersectObject(model.body,true)[0].object.name,'body Dashboard');
    }
  }
  checkGlances(car,model);
  model.setInside(false);assert.equal(gloves.visible,false);
  assert.equal(glass.opacity,outside);
  const {data,width,height}=model.contact.material.map.image;
  const shade=(x,z)=>data[4*(Math.floor((.5-z/(CAR.length*1.16))*height)*width+Math.floor((.5+x/(CAR.width*1.5))*width))+3];
  assert.ok(shade(0,-2.1)<shade(0,2.1));
  let tyres=0;
  model.group.traverse(o=>{
    if (o.name!=='wheel Tiretread') return;
    tyres++;
    const p=o.geometry.attributes.position;
    let r=0;
    for (let k=0;k<p.count;k++) r=Math.max(r,Math.hypot(p.getY(k),p.getZ(k)));
    assert.ok(Math.abs(r*o.parent.parent.scale.y-CAR.radius)<1e-5);
    const hub=o.parent.parent.position;
    assert.ok(shade(hub.x,hub.z)>245);
  });
  assert.equal(tyres,4);
});

function checkGlances(car,model) {
  const vehicle=vehicleOf(car,model);
  // Fleet bodies are instanced separately from the dashboard. Include
  // their real near-tier triangles, especially box trucks and sleepers.
  let outer=null;
  if (model.entry) {
    const shell=buildBody(car.spec.type),g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(shell.p,3));g.setIndex(shell.i);
    outer=new THREE.Mesh(g,new THREE.MeshBasicMaterial());
    outer.position.copy(model.entry);outer.updateMatrixWorld();
  }
  for (const view of ['hood','cockpit']) for (const aspect of [.48,1.6]) {
    const camera=cameraOf(aspect),rig=createCameraRig(camera,empty);
    rig.setView(view);rig.turn(.09,.04);
    rig.update(2,{vehicle});
    const before=camera.matrixWorld.clone();
    for (const glance of [-1,1]) {
      rig.update(1/60,{vehicle,input:{glance}});
      assert.ok(camera.position.x*glance>car.spec.width/2);
      for (const z of [-4,-11]) {
        const target=new THREE.Vector3(glance*3.5,1-car.spec.cg,z).add(car.state);
        const projected=target.clone().project(camera);
        assert.ok(Math.abs(projected.x)<1 && Math.abs(projected.y)<1 && projected.z<1,car.spec.type);
        const ray=new THREE.Raycaster(camera.position,target.sub(camera.position).normalize(),.22,4);
        assert.equal(ray.intersectObject(model.group,true).length,0);
        if (outer) assert.equal(ray.intersectObject(outer).length,0,car.spec.type);
      }
    }
    rig.update(1/60,{vehicle,input:{}});
    assert.ok(before.equals(camera.matrixWorld));
  }
  if (outer) {outer.geometry.dispose();outer.material.dispose();}
}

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
    const wheel=meshes[1],eyeWorld=eye.clone().add(car.state);
    model.setHands(false);
    const bare=wheel.geometry.drawRange.count;
    model.setHands(true);assert.ok(wheel.geometry.drawRange.count>bare);
    for (const steer of [-spec.maxSteer,0,spec.maxSteer]) {
      model.update(car,.016,{steer});model.group.updateMatrixWorld(true);
      for (const x of [-.102,.102]) {
        const aim=model.eye.clone().add(new THREE.Vector3(x,-.265,.55)).add(car.state);
        const ray=new THREE.Raycaster(eyeWorld,aim.sub(eyeWorld).normalize(),.22,.75);
        assert.equal(ray.intersectObject(wheel).length,0,type);
      }
    }
    checkGlances(car,model);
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
  parked.parked=true;
  const taken=f.take(parked);
  assert.equal(taken.paint,parked.paint);assert.equal(taken.finish,parked.finish);
  taken.who=.46;
  const camera=cameraOf();f.update(camera,1/60,0);
  assert.equal(f.tiers.trailer.near.count,queue.length);
  const tag=f.tiers.van.near.mesh.geometry.attributes.aPaint.getW(0);
  assert.equal(Math.floor(tag),parked.finish);
  assert.ok(Math.abs((tag-Math.floor(tag))*2-taken.who)<.0001);
  const mean=type=>Array.from({length:128},(_,i)=>finishOf(type,i/128)).reduce((a,b)=>a+b)/128;
  assert.ok(mean('police')<mean('sedan') && mean('sedan')<mean('pickup'));
  assert.ok(new Set(queue.map(c=>c.finish)).size>32);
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
