import test from 'node:test';
import assert from 'node:assert/strict';
import {PerspectiveCamera,Scene,Vector3} from 'three';
import {SPECS} from '../../game/vehicles/specs.js';
import {createVisuals} from './visuals.js';
import {ignition} from './impacts.js';

test('a skid alone never burns and a hard collision can ignite only after impact',()=>{
  const car=()=>({kind:'police',speed:18,wreck:true,wreckTime:.1,spin:1});
  const skid=car();
  assert.equal(ignition(skid,0,()=>.5),false);
  skid.wreckTime=.75;
  assert.equal(ignition(skid,0,assert.fail),false);
  const hit=car();
  assert.equal(ignition(hit,0,()=>.95),false);
  assert.equal(ignition(hit,14,()=>0),false);
  hit.wreckTime+=.25;
  assert.equal(ignition(hit,0,()=>0),true);
  assert.ok(hit.exploded && hit.parts);
  assert.equal(ignition(hit,0,()=>0),false);
  const traffic={...car(),kind:'civilian',wreckTime:1};
  assert.equal(ignition(traffic,0,()=>0),false);
  assert.equal(ignition(traffic,24,()=>0),false);
  traffic.wreckTime++;
  assert.equal(ignition(traffic,0,()=>0),false);
});

test('police body styles, missing panels, truck damage and the independent replay camera reset cleanly',()=>{
  const entries=new Set(),fleet={
    add({type}) {
      const e={type,spec:SPECS[type],wear:new Float32Array(4),wheelAngle:0,lights:{}};
      entries.add(e);
      return e;
    },
    remove:e=>entries.delete(e),
    wreck:e=>{e.wrecked=true;},
  };
  const scene=new Scene(),camera=new PerspectiveCamera(60,16/9,.22,16000);
  const stage={camera,scene,fleet,sky:{night:0},time:{value:1}};
  const visuals=createVisuals({stage,arena:{view:{}}});
  const truck={kind:'truck',x:0,y:0,z:0,yaw:0,speed:18};
  const cars=['patrol','interceptor','suv','pickup','unmarked'].map((variant,i)=>
    ({...truck,kind:'police',variant,z:-15-i*10}));
  const game={truck,cars,focus:cars[0],strips:[],health:100};
  visuals.update(1/60,game);
  assert.deepEqual([...entries].map(e=>e.type),['pickup','police','coupe','cuvl','pickup','sedann']);
  const bed=scene.getObjectByName('Ribbed bed liner'),attr=bed.geometry.attributes;
  const before=attr.position.array.slice(),clean=attr.color.array.slice();
  game.health=18;
  Object.assign(cars[0],{wreck:true,exploded:true,parts:5,spin:-1,tumbling:true,roll:Math.PI,lift:2});
  camera.position.set(5,7,9);
  visuals.update(1/60,game,null,1,false);
  assert.deepEqual(camera.position.toArray(),[5,7,9]);
  assert.notDeepEqual(attr.position.array,before);
  assert.notDeepEqual(attr.color.array,clean);
  const patrol=[...entries][1];
  const base=scene.getObjectByName('Patrol undercarriage');
  assert.ok(base.visible && base.position.y>3 && base.geometry.attributes.position.count>500);
  assert.ok(patrol.wrecked && patrol.lost && patrol.wear[3]>10);
  visuals.reset();
  assert.deepEqual(attr.position.array,before);
  assert.deepEqual(attr.color.array,clean);
  assert.equal(entries.size,0);
  assert.equal(scene.children.length,0);
});

test('the arrival clears the cab, the view follows a flanking cruiser and reset clears the scene',()=>{
  const entries=new Set(),fleet={
    add({type}) {
      const e={type,spec:SPECS[type],wheelAngle:0,lights:{}};
      entries.add(e);
      return e;
    },
    remove:e=>entries.delete(e),
  };
  const scene=new Scene(),camera=new PerspectiveCamera(60,16/9,.22,16000);
  const stage={camera,scene,fleet,sky:{night:0},time:{value:1}};
  const visuals=createVisuals({stage,arena:{view:{groundAt:()=>null}}});
  const truck={kind:'truck',x:0,y:5,z:0,yaw:Math.PI/2,speed:0};
  const game={truck,cars:[],strips:[],focus:null},dir=new Vector3();
  const from={x:14,y:13,z:0,yaw:Math.PI*1.5,pitch:-.105};
  visuals.update(.016,game,from,0);
  assert.ok(camera.position.distanceTo(new Vector3(14,13,0))<1e-8);
  for (let i=1;i<=60;i++) {
    truck.x+=.64;
    visuals.update(1/30,game,from,i/60);
    assert.ok(camera.position.x>truck.x+SPECS.pickup.bed[0]);
    assert.ok(camera.position.y>truck.y+SPECS.pickup.height);
    assert.ok(camera.getWorldDirection(dir).x<-.9);
  }
  assert.ok(camera.position.x-truck.x>SPECS.pickup.bed[0] && camera.position.x-truck.x<SPECS.pickup.bed[1]);
  game.focus={...truck,kind:'police',x:truck.x-9,z:-7,speed:18};
  game.cars.push(game.focus);
  game.strips.push({x:-6,y:5.045,z:0,yaw:Math.PI/2,width:3.1,deployed:true});
  for (let i=0;i<60;i++) visuals.update(1/60,game);
  const projected=new Vector3(game.focus.x,6,-7).project(camera);
  assert.ok(Math.abs(projected.x)<.025 && Math.abs(projected.y)<.4);
  const unit=[...entries].find(e=>e.type==='police');
  assert.ok(unit.wheelAngle && unit.lights.turn===3);
  assert.ok(scene.getObjectByName('Folding road strip'));
  // An abrupt change of target across the tailgate should not snap the view.
  game.focus.z=7;
  for (let i=0;i<60;i++) {
    const before=camera.quaternion.clone();
    visuals.update(1/60,game);
    assert.ok(before.angleTo(camera.quaternion)<.04);
  }
  assert.ok(Math.abs(new Vector3(game.focus.x,6,7).project(camera).x)<.025);
  game.strips.length=game.cars.length=0;game.focus=null;
  visuals.update(.016,game);
  assert.equal(entries.size,1);
  assert.equal(scene.children.length,1);
  visuals.reset();
  assert.equal(entries.size,0);
  assert.equal(scene.children.length,0);
});
