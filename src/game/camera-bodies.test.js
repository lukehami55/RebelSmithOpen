// On foot and behind the drone the lens stays out of vehicles: from inside, a body shows only the edges of its pillars and trim.
import test from 'node:test';
import assert from 'node:assert/strict';
import {PerspectiveCamera} from 'three';
import {createCameraRig,trafficFraction} from './camera.js';
import {SPECS} from './vehicles/bodies.js';

const open={groundAt:()=>null,colliders:()=>[]};
const parked=(type,x,z,yaw)=>({x,y:0,z,yaw,spec:SPECS[type],width:SPECS[type].width,length:SPECS[type].length});
/** How far the lens is outside the box of a body (below zero: inside). */
function outside(b,p) {
  const c=Math.cos(b.yaw),s=Math.sin(b.yaw),dx=p.x-b.x,dz=p.z-b.z,x=c*dx-s*dz,z=s*dx+c*dz;
  return Math.max(Math.abs(x)-b.width/2,b.spec.end-z,z-b.spec.front,b.y-p.y,p.y-b.y-b.spec.tall);
}
const TALL=['boxy','suv','minivan','van','truck','bus'];

test('on foot between tall parked cars the lens never gets into one, wherever the player looks',()=>{
  let squeezed=0,far=0;
  for (const type of TALL) for (const gap of [.31,.6,1.2]) for (const pitch of [-.3,.05,.18,.5]) {
    const bodies=[parked(type,SPECS[type].width/2+gap,0,0),parked(type,-SPECS[type].width/2-gap,.4,Math.PI)];
    const camera=new PerspectiveCamera(60,1.6,.22,900),rig=createCameraRig(camera,open);
    const walker={state:{x:0,y:0,z:0,vx:0,vz:0,phase:0,grounded:true}};
    rig.setMode('walk',{yaw:0,time:.01});rig.look.pitch=pitch;rig.snap();
    for (let k=0;k<180;k++) {
      rig.look.yaw=k*Math.PI/90;rig.look.pitch=pitch;
      rig.update(1/60,{walker,bodies,input:{}});
      for (const b of bodies) assert.ok(outside(b,camera.position)>.15,`${type} gap ${gap} pitch ${pitch} yaw ${k*2}: ${outside(b,camera.position).toFixed(2)}`);
      const d=Math.hypot(camera.position.x,camera.position.z);
      if (d<1) squeezed++;
      if (d>2.5) far++;
    }
  }
  assert.ok(squeezed>100 && far>100,`${squeezed} ${far}`); // it is pulled in against a side and let out along the lane
});

test('behind the drone too, and a car it flies over does not hold the lens',()=>{
  const bodies=[parked('boxy',0,-3.5,Math.PI/2)],camera=new PerspectiveCamera(60,1.6,.22,900),rig=createCameraRig(camera,open);
  const at=y=>{
    const drone={state:{x:0,y,z:0,vx:0,vy:0,vz:0,yaw:0,pitch:0,roll:0,tiltX:0,tiltZ:0}};
    rig.setMode('fly',{yaw:0,time:.01});rig.look.yaw=0;rig.look.pitch=0;rig.snap();
    for (let k=0;k<240;k++) {rig.update(1/60,{drone,bodies,input:{}});assert.ok(outside(bodies[0],camera.position)>.2);}
    return -camera.position.z;
  };
  assert.ok(at(1)<2.4);
  assert.ok(at(5)>3.8);
});

test('someone leaning on a car keeps the view along it and away from it',()=>{
  const car=parked('boxy',SPECS.boxy.width/2+.12,0,0),from={x:0,y:1.5,z:0};
  assert.equal(trafficFraction(from,{x:-3,y:1.5,z:0},[car],.27,true),1);
  assert.equal(trafficFraction(from,{x:0,y:1.5,z:-3},[car],.27,true),1);
  assert.ok(trafficFraction(from,{x:3,y:1.5,z:0},[car],.27,true)<.01);
  // Inside its box but on it (the bed of a pickup, a bonnet): no reason to pull the lens in.
  assert.equal(trafficFraction({x:car.x,y:1.2,z:0},{x:car.x,y:1.2,z:-3},[car],.27,true),1);
});
