import test from 'node:test';
import assert from 'node:assert/strict';
import {PerspectiveCamera,Scene} from 'three';
import {loadSettings,saveSetting} from '../settings.js';
import {controls,kidsControls,mapInput,readPad,suppressCombat} from './input.js';
import {createCombat} from './combat/combat.js';
import {createVehicle} from './vehicle.js';
import {createGarage} from './garage.js';
import {createBurner} from './vehicles/burn.js';
import {createPeople} from './people.js';
import {createBoatPhysics} from './water/boats.js';

const groundAt=()=>({y:0,nx:0,ny:1,nz:0,surface:'road'});
const empty={groundAt,colliders:()=>[]};

test('Kids Mode is opt-in, persists locally and cannot be changed by a place link',t=>{
  let data='{"quality":"low"}';
  const previous=Object.getOwnPropertyDescriptor(globalThis,'localStorage');
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{getItem:()=>data,setItem:(_,value)=>{data=value;}}});
  t.after(()=>{if (previous) Object.defineProperty(globalThis,'localStorage',previous);else delete globalThis.localStorage;});
  assert.equal(loadSettings(new URLSearchParams()).kidsMode,'off');
  saveSetting('kidsMode','on');
  const saved=loadSettings(new URLSearchParams('kidsMode=off'));
  assert.equal(saved.kidsMode,'on');
  assert.equal(saved.quality,'low');
  saveSetting('kidsMode','off');
  assert.equal(loadSettings(new URLSearchParams()).kidsMode,'off');
});

test('combat actions and help disappear while shared driving and flight inputs still work',()=>{
  const pad=readPad({buttons:Array.from({length:17},(_,i)=>({value:[0,2,4,7].includes(i)?1:0})),axes:[0,0,0,0]},[]);
  const raw={keys:new Set(['KeyW']),pressed:new Set(['KeyF','KeyR','Enter','Space']),fire:true,firePressed:true,aim:true,pad};
  const drive=mapInput(raw,'drive'),walk=mapInput(raw,'walk'),fly=mapInput(raw,'fly');
  assert.ok(walk.attack && walk.fire && walk.aim && walk.reload);
  for (const input of [drive,walk,fly]) {
    suppressCombat(input);
    for (const key of ['attack','fire','firePressed','aim','reload','confirm','cancel']) assert.equal(input[key],false);
  }
  assert.ok(drive.throttle && drive.handbrake && drive.right && fly.rise && walk.jump && walk.moveY);
  assert.deepEqual(controls.filter(row=>!kidsControls.includes(row)).map(row=>row[2]),
    ['attack','attack','fire','aim','reload','attack','confirm','cancel']);
  assert.equal(mapInput(raw,'drive').attack,true);
});

test('reset clears an equipped weapon, airborne projectiles, incoming strikes and their markers',()=>{
  const scene=new Scene(),camera=new PerspectiveCamera(),events={emit() {}};
  const combat=createCombat({scene,camera,world:empty,events});
  combat.carbine.toggle();
  combat.toggleTargeting({state:{x:0,y:30,z:0}});
  assert.ok(combat.confirm());
  combat.shoot('rocket',0,10,0,0,0,10);
  assert.ok(combat.state().drawn && combat.state().incoming);
  combat.reset();
  combat.update(1,1);
  const state=combat.state();
  assert.ok(!state.drawn && !state.incoming && !state.targeting && !state.target);
  assert.equal(state.strike,1);
  assert.equal(scene.getObjectByName('rockets').count,0);
  assert.equal(scene.getObjectByName('Strike beacon').visible,false);
  combat.dispose();
});

test('a fast collision stops the car without damaging scenery or pushing traffic',()=>{
  const effects={skids:{lift(){},add(){}},tyreSmoke(){},exhaust(){},crash(){}},events={emit(){}};
  const world={...empty,kidsMode:true};
  const car=createVehicle({world,effects,events,burner:createBurner({effects,events}),model:{update(){}}});
  const other={x:0,y:0,z:5,vx:0,vz:0,yaw:0,wy:0,length:4,width:2,mass:1400,onBump:()=>assert.fail('traffic was hit')};
  car.place(0,0,0);
  car.state.vz=30;
  car.update(.08,{},true,[other]);
  assert.ok(car.state.vz<10);
  assert.equal(other.vz,0);
  assert.equal(other.z,5);
  const tree={kind:'tree',type:'cylinder',x:0,z:3,r:.4,y0:0,y1:6};
  world.colliders=()=>[tree];
  world.damage=()=>assert.fail('scenery took damage');
  car.place(0,0,0);
  car.state.vz=30;
  car.update(.08,{},true);
  assert.ok(car.state.vz<10);
  assert.equal(car.health,100);
  assert.ok(!car.wrecked && !car.fire.lit && car.wear.every(v=>v===0));
  world.kidsMode=false;
  car.damage(20);
  assert.equal(car.health,80);
});

test('parked cars remain available but a stopped driver keeps their seat',()=>{
  const world={...empty,kidsMode:true};
  const car={type:'sedan',mode:'drive',x:20,y:0,z:0,yaw:0,width:2,length:4,vx:0,vz:0};
  const garage=createGarage({world,scene:new Scene(),assets:{load:async()=>null},traffic:{near:()=>[car]},burner:createBurner({})});
  assert.equal(garage.near(21,0,0),null);
  car.mode='parked';
  assert.equal(garage.near(21,0,0).car,car);
  car.mode='drive';
  world.kidsMode=false;
  assert.equal(garage.near(21,0,0).car,car);
  garage.dispose();
});

test('people step aside unharmed when a car or drone reaches them',()=>{
  const world={...empty,kidsMode:true},camera=new PerspectiveCamera(),traffic={index:{list:[],nearby:()=>[]}};
  const crowd=createPeople({world,camera,traffic,scene:new Scene(),assets:{load:async()=>null},events:{emit(){}}});
  crowd.parkWalk({x:0,y:0,z:0,tx:0,tz:3});
  const [p]=crowd.people;
  crowd.update(.016,{vehicles:[{x:0,y:0,z:0,yaw:0,vx:0,vz:30,width:2,length:4,isPlayer:true}]});
  assert.ok(Math.abs(p.x)>1);
  crowd.nudge(p,.02,0,5,0,true);
  assert.ok(!p.down && p.hp===2);
  world.kidsMode=false;
  crowd.nudge(p,.02,0,5,0,true);
  assert.ok(p.down);
  crowd.dispose();
});

test('a powered boat slows at a swimmer without throwing them',()=>{
  const world={...empty,kidsMode:true,waterAt:()=>({y:10,depth:10,kind:'lake',flowX:0,flowZ:0})};
  const boat=createBoatPhysics(world),swimmer={kind:'swimmer',x:0,y:10,z:2,yaw:0,vx:0,vz:0,length:1.2,width:.55,mass:78};
  boat.place(0,0);
  boat.state.vz=10;
  boat.update(.016,{},[swimmer]);
  assert.ok(boat.state.hit>0);
  assert.equal(swimmer.z,2);
  assert.equal(swimmer.vz,0);
});
