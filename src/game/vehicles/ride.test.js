import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {chaseFraction,createCameraRig} from '../camera.js';
import {createCar,CAR} from '../physics/car.js';
import {specOf} from '../physics/classes.js';
import {createVehicle} from '../vehicle.js';
import {createFleetModel} from './fleet-model.js';

test('the swept lens catches posts between corner rays on indexed and fallback roads',()=>{
  const a=new THREE.Vector3(0,1.6,0),b=new THREE.Vector3(0,2,-6);
  const post={type:'cylinder',kind:'pole',x:.14,z:-3,r:.03,y0:0,y1:2.4};
  for (const indexed of [false,true]) {
    const world={colliders:()=>[post],groundAt:()=>null,solids:{indexed:()=>indexed},raycast:()=>null};
    post.gone=false;post.y1=2.4;
    const f=chaseFraction(world,a,b,[],.3);
    assert.ok(f>.44 && f<.46);
    post.y1=.7;assert.equal(chaseFraction(world,a,b,[],.3),1);
    post.y1=3;post.gone=true;assert.equal(chaseFraction(world,a,b,[],.3),1);
  }
});

test('bus backing past a truck returns to 95% reach at 30 and 120 Hz',t=>{
  for (const hz of [30,120]) {
    const camera=new THREE.PerspectiveCamera(60,1.6,.22,16000);
    const rig=createCameraRig(camera,{colliders:()=>[],groundAt:()=>null});
    const car=createCar(specOf('bus')),vehicle={spec:car.spec,view:car.state,heading:car.heading};
    Object.assign(car.state,{y:car.spec.cg,speed:4,forward:-4,vz:-4});
    const tick=()=>{rig.update(1/hz,{vehicle});return -camera.position.z;};
    for (let i=0;i<3*hz;i++) tick();
    const reach=tick();
    vehicle.cameraBodies=[{x:0,y:0,z:-9,yaw:Math.PI/2,length:12,width:2.6,height:4.6}];
    const blocked=tick();assert.ok(blocked<7.6 && blocked>6);
    vehicle.cameraBodies=[];
    let last=blocked,maxStep=0,recovered=0;
    for (let i=1;i<=2*hz;i++) {
      const current=tick();maxStep=Math.max(maxStep,current-last);
      assert.ok(current>=last-1e-5);
      if (!recovered && current>=reach*.95) recovered=i/hz;
      last=current;
    }
    assert.ok(maxStep<10/hz+.001 && recovered>0 && recovered<1.6);
    t.diagnostic(JSON.stringify({hz,reach,blocked,maxStep,recovered}));
  }
});

const noop=()=>{},effects={skids:{lift:noop,add:noop},exhaust:noop,sparks:noop,tyreSmoke:noop,rollingDust:noop};
const burner={state:()=>({soot:0}),tick:noop};

test('interpolated wheel heights track tilted pavement, roll and a one-sided curb',t=>{
  for (const [spec,speed,step] of [[CAR,4,.075],[specOf('hatch'),21,0],[specOf('rig'),12,0]]) {
    const grade=.085,bank=.035,ny=1/Math.hypot(1,grade,bank);
    const road=(x,z)=>({y:grade*z+bank*x+(z>3 && x>0?step:0),nx:-bank*ny,ny,nz:-grade*ny,surface:'road'});
    const world={colliders:()=>[],groundAt:road};
    const entry={lights:{},wear:new Float32Array(4)};
    const model=spec===CAR?{update:noop}:createFleetModel(new THREE.Scene(),entry,spec);
    const v=createVehicle({spec,model,world,burner,events:{emit:noop},effects});
    v.place(0,0,0);
    v.state.vz=speed;v.state.vy=grade*speed;
    const point=new THREE.Vector3(),q=new THREE.Quaternion();
    let worst=0,roll=0,steer=0,travel=0;
    const counts=[0,0,0,0];
    for (let k=0;k<100;k++) {
      v.update(1/75,{steer:k>50?.12:0,throttle:.12},true);
      const s=v.view;
      q.set(s.qx,s.qy,s.qz,s.qw);
      roll=Math.max(roll,Math.abs(2*(q.x*q.y+q.z*q.w)));
      for (let i=0;i<4;i++) {
        const w=s.wheels[i],c=spec.wheels[i];
        if (!w.contact) continue;
        counts[i]++;
        const h=entry.hubs?entry.hubs[i]-spec.cg:v.car.attach-w.len;
        point.set(c.x,h,c.z).applyQuaternion(q).add(s);
        travel=Math.max(travel,Math.abs(w.len-v.car.staticLen));
        steer=Math.max(steer,Math.abs(w.steer));
        assert.ok(w.len<=v.car.free+1e-6 && w.len>=v.car.staticLen-spec.travel-.121);
        if (step && Math.abs(point.z-3)<spec.radius+.1) continue; // tyre rolls over the edge
        worst=Math.max(worst,Math.abs(point.y-spec.radius-road(point.x,point.z).y));
      }
    }
    t.diagnostic(JSON.stringify({type:spec.type ?? 'player',speed,worst,roll,steer,travel,counts}));
    assert.ok(worst<.015 && counts.every(n=>n>75));
    assert.ok(steer>.001 && roll>.01 && travel>.005);
    v.dispose();
  }
});
