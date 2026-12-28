// On foot and behind the drone the lens stays out of vehicles: from inside, a body shows only the edges of its pillars and trim.
import test from 'node:test';
import assert from 'node:assert/strict';
import {PerspectiveCamera} from 'three';
import {besideFraction,createCameraRig} from './camera.js';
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
  const car=parked('boxy',SPECS.boxy.width/2+.12,0,0),from={x:0,y:1.5,z:0},wall=to=>besideFraction(from,to,[car],.27).wall;
  assert.equal(wall({x:-3,y:1.5,z:0}),1);
  assert.equal(wall({x:0,y:1.5,z:-3}),1);
  assert.ok(wall({x:3,y:1.5,z:0})<.01);
  // Inside its box but on it (the bed of a pickup, a bonnet): no reason to pull the lens in.
  assert.equal(besideFraction({x:car.x,y:1.2,z:0},{x:car.x,y:1.2,z:-3},[car],.27).wall,1);
});

/** Back to a road where cars come by: the biggest change of the boom in a frame, the frames with the lens in a car, how far the boom moves once it has settled. */
function kerb(kind,type,{speed,every=2.5,seconds=20,own=0,first=0}) {
  const spec=SPECS[type],camera=new PerspectiveCamera(60,1.6,.22,900),rig=createCameraRig(camera,open);
  const s={x:0,y:kind==='walk'?0:1.2,z:0,vx:own,vy:0,vz:0,phase:0,grounded:true},subject={state:s};
  rig.setMode(kind,{yaw:0,time:.01});rig.snap();
  let step=0,inside=0,last=null,least=Infinity,most=0;
  for (let k=0;k<seconds*60;k++) {
    const t=k/60,bodies=[];
    s.x=own*t;
    for (let n=0;n<12;n++) {const x=speed*(t-first-n*every);if (Math.abs(x-s.x)<45) bodies.push({x,y:0,z:-1.1-spec.width/2,yaw:Math.PI/2,vx:speed,vz:0,spec,width:spec.width,length:spec.length});}
    rig.look.yaw=0;rig.look.pitch=.08;
    rig.update(1/60,{walker:subject,drone:subject,bodies,input:{}});
    const boom=Math.hypot(camera.position.x-s.x,camera.position.z);
    if (last!==null) step=Math.max(step,Math.abs(boom-last));
    last=boom;
    if (bodies.some(b=>outside(b,camera.position)<0)) inside++;
    if (t>first+4 && t<first+every*10) {least=Math.min(least,boom);most=Math.max(most,boom);}
  }
  return {step,inside,sway:most-least,least};
}
test('traffic passing behind someone at the kerb, or under a low drone, does not yank or pump the lens',()=>{
  // Half a turn a second moves the lens .15 m a frame at the end of the boom: nothing that passes may move it faster.
  for (const kind of ['walk','fly']) for (const type of ['sedan','boxy','van','bus']) for (const speed of [3,6,13,26]) {
    const name=`${kind} ${type} ${speed} m/s`,steady=kerb(kind,type,{speed,first:3,every:Math.max(2.5,(SPECS[type].length+2)/speed)}),one=kerb(kind,type,{speed,first:4,every:1e3,seconds:12});
    for (const r of [steady,one]) assert.ok(r.step<.15 && r.inside===0,`${name}: step ${r.step.toFixed(3)}, ${r.inside} frames in a car`);
    assert.ok(steady.sway<.5,`${name}: steady traffic moves the boom ${steady.sway.toFixed(2)} m`);
    assert.ok(steady.least>.55,`${name}: ${steady.least}`); // never into the head
  }
});

test('running along a row of parked cars does not make the lens jump from one to the next',()=>{
  const camera=new PerspectiveCamera(60,1.6,.22,900),rig=createCameraRig(camera,open),s={x:0,y:0,z:0,vx:4,vz:0,phase:0,grounded:true};
  const bodies=Array.from({length:12},(_,i)=>parked(i%3?'boxy':'sedan',6+i*3.4,-3.5,Math.PI));
  rig.setMode('walk',{yaw:0,time:.01});rig.snap();
  let last=null,step=0;
  for (let k=0;k<720;k++) {
    s.x=k/15;rig.look.yaw=0;rig.look.pitch=.05;
    rig.update(1/60,{walker:{state:s},bodies,input:{}});
    const boom=Math.hypot(camera.position.x-s.x,camera.position.z);
    if (last!==null) step=Math.max(step,Math.abs(boom-last));
    last=boom;
    for (const b of bodies) assert.ok(outside(b,camera.position)>.1);
  }
  assert.ok(step<.15,`${step}`);
});
