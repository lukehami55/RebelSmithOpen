import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {createBoarding,createCrossing} from './boarding.js';
import {SITS,createTour,turnTo} from './flight.js';
import {WATCH} from './helicopter.js';

/** A town of towers on a grid of streets 20 m wide, with one great flat roof in the middle of it; or low houses far apart. */
const downtown=(x,z)=>{if (Math.abs(x)<32 && Math.abs(z)<26) return 34;const i=Math.floor((x+45)/90),j=Math.floor((z+45)/90),h=((i*73856093 ^ j*19349663)>>>0)%100,u=x+45-i*90,v=z+45-j*90;return (i || j) && u>10 && u<80 && v>10 && v<80?10+h*.9:0;};
const suburb=(x,z)=>{if (Math.abs(x)<7 && Math.abs(z)<5) return 6;const i=Math.round(x/38),j=Math.round(z/38);return (i || j) && Math.hypot(x-i*38,z-j*38)<7?6:0;};
function setting(top) {
  const camera=new THREE.PerspectiveCamera(46,16/9,.1,4000),scene=new THREE.Scene(),puffs=[];
  const arena={topAt:(x,z)=>({y:top(x,z),roof:top(x,z)>1.5,water:false}),view:{colliders:()=>[],groundAt:()=>({y:0}),solids:{crowns:(x,z,r,out)=>out}}};
  return {camera,puffs,boarding:createBoarding({scene,camera,arena,canopy:{near:()=>false},effects:{smoke:p=>puffs.push(p)},world:{}})};
}
const whole=g=>{let r;do r=g.next(); while (!r.done);return r.value;};
const places=[['downtown',downtown,{x:0,z:0,r:41,base:0,height:34,rings:[[[-32,-26],[32,-26],[32,26],[-32,26]]]},{x:315,y:0,z:270},{x:225,y:24,z:225},true],['suburb',suburb,{x:0,z:0,r:8.6,base:0,height:6,rings:[[[-7,-5],[7,-5],[7,5],[-7,5]]]},{x:-300,y:0,z:190},{x:-190,y:16,z:133},false]];

for (const [name,top,building,spot,stand,roof] of places) test(`${name}: a place for the helicopter, and one unbroken picture from the choosing to the stand`,()=>{
  const {camera,boarding}=setting(top);
  whole(boarding.prepare({building,spot,stand}));
  assert.ok(boarding.pad,'a place to wait');assert.equal(boarding.pad.roof,roof);
  boarding.rest();
  const dt=1/60,settle=()=>{camera.position.set(stand.x,stand.y,stand.z);camera.up.set(0,1,0);camera.lookAt(spot.x,29,spot.z);camera.fov=44;};
  let last=null,lastV=null,worst={v:0,a:0,turn:0,fov:0},done=false,seconds=0;
  const step=()=>{
    const p=camera.position.clone(),d=camera.getWorldDirection(new THREE.Vector3()),yaw=Math.atan2(d.x,d.z),fov=camera.fov;
    if (last) {
      const v=p.clone().sub(last.p).divideScalar(dt);
      worst.v=Math.max(worst.v,v.length());worst.turn=Math.max(worst.turn,Math.abs(turnTo(last.yaw,yaw))/dt);worst.fov=Math.max(worst.fov,Math.abs(fov-last.fov)/dt);
      if (lastV && v.distanceTo(lastV)/dt>worst.a) {worst.a=v.distanceTo(lastV)/dt;worst.when=`${boarding.phase} ${seconds.toFixed(1)}`;}
      lastV=v;
    }
    last={p,yaw,fov};
    if (boarding.phase!=='cross') assert.ok(p.y>top(p.x,p.z)+.9,`${boarding.phase} ${seconds.toFixed(1)}: ${p.y.toFixed(1)} over ${top(p.x,p.z)}`);
  };
  for (let k=0;k<60*7;k++) {boarding.update(dt,{});step();}
  boarding.start();
  for (;!done && seconds<60;seconds+=dt) {done=boarding.update(dt,{settle});step();}
  assert.ok(done);assert.ok(seconds<42,`${seconds.toFixed(1)} s`);
  assert.ok(camera.position.distanceTo(new THREE.Vector3(stand.x,stand.y,stand.z))<.05);
  assert.ok(worst.v<80,`speed ${worst.v}`);assert.ok(worst.a<75,`jerk ${worst.a} ${worst.when} ${JSON.stringify(boarding.facts)}`);assert.ok(worst.turn<2.1,`turn ${worst.turn}`);assert.ok(worst.fov<30,`zoom ${worst.fov}`);
  // The player stays in it: it is about them to the end.
  assert.equal(boarding.heli.shown,true);
});
for (const [when,after] of [['still in the air',.4],['before it',6.5],['aboard',12],['in flight',17]]) test(`in a hurry, ${when}: the same way faster, in one line, never in a house`,()=>{
  const [,top,building,spot,stand]=places[0],{camera,boarding}=setting(top);whole(boarding.prepare({building,spot,stand}));boarding.rest();
  const dt=1/60,goal=boarding.flight.at(boarding.flight.seconds),settle=()=>{boarding.heli.place(goal);boarding.heli.at(WATCH,camera.position);camera.up.set(0,1,0);camera.lookAt(spot.x,29,spot.z);camera.fov=44;};
  for (let k=0;k<60*4;k++) boarding.update(dt,{});
  boarding.start();
  let last=null,v=null,hard=0,seconds=0,done=false,was=null;
  const step=()=>{const p=camera.position.clone(),d=camera.getWorldDirection(new THREE.Vector3());if (last) {const n=p.clone().sub(last.p).divideScalar(dt);if (v) hard=Math.max(hard,n.distanceTo(v)/dt);v=n;assert.ok(d.angleTo(last.d)<.09,`the look jumps ${d.angleTo(last.d)} ${boarding.phase}`);}last={p,d};assert.ok(p.y>top(p.x,p.z)+.9,`${boarding.phase} ${p.y} over ${top(p.x,p.z)}`);
    const o=boarding.heli.object.position;if (was) assert.ok(o.distanceTo(was)<9,`the machine jumps ${o.distanceTo(was)}`);was=o.clone();};
  for (let s=0;s<after;s+=dt) {boarding.update(dt,{settle});step();}
  boarding.hurry(v);
  for (;!done && seconds<30;seconds+=dt) {done=boarding.update(dt,{settle});step();}
  assert.ok(done && seconds<9.5,`${seconds.toFixed(1)} s`);assert.ok(hard<900,`pull ${hard}`);
});
test('crossing: it walks up, ducks in under the frame of the door, and ends seated looking out of it',()=>{
  const c=createCrossing(),a=c.at(0),b=c.at(c.seconds);
  assert.ok(Math.abs(a.yaw+Math.PI/2)<1e-6 && Math.abs(b.yaw-SITS)<1e-6);
  for (let t=0;t<c.seconds;t+=.02) {const p=c.at(t);if (p.x<1.15) assert.ok(p.y<2.05 && p.y>1.4 && Math.abs(p.z+.1)<.4,JSON.stringify(p));}
});

test('while the player chooses the picture keeps over every roof on its way, also where it turns between towers',()=>{
  const towers=[];for (let i=-6;i<=6;i++) for (let j=-4;j<=12;j++) towers.push([i*62+11*(j%3),j*62,14+((i*7+j*13)%5+5)%5*24]);
  const need=(x,z)=>towers.reduce((y,[a,b,h])=>Math.abs(x-a)<34 && Math.abs(z-b)<34?Math.max(y,h):y,0)+9;
  const tour=createTour({building:{x:0,z:0,r:32,base:0,height:50},spot:{x:60,y:0,z:620},need});
  for (let t=0;t<tour.seconds;t+=.05) {const p=tour.at(t);assert.ok(p.y>=need(p.x,p.z)-1.5,`${t.toFixed(1)} s: ${p.y.toFixed(1)} of ${need(p.x,p.z)}`);}
});
