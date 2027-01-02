import test from 'node:test';
import assert from 'node:assert/strict';
import {facing} from './course.js';
import {shaded,createShade} from './shade.js';
import {layOut} from '../shot-plan.js';
import {split} from '../bar.js';

test('the view follows a bent hole, and never turns so far that the basket is off the picture',()=>{
  const s={x:0,z:0},straight={x:0,z:80,route:[[0,0],[0,80]]};
  assert.equal(facing(s,straight),0);
  const bent={x:40,z:80,route:[[0,0],[0,50],[40,80]]};
  assert.ok(Math.abs(facing(s,bent))<.001,'along the first stretch');
  assert.ok(Math.abs(facing({x:0,z:45},bent)-Math.atan2(40,35))<.001,'at the bend: the basket');
  const sharp={x:80,z:5,route:[[0,0],[0,60],[80,5]]};
  assert.ok(Math.abs(facing(s,sharp)-Math.atan2(80,5))<=.5001);
});
test('the map holds the whole way, the target above the lie, and turns back what it shows',()=>{
  for (const t of [{x:60,z:10,route:[[0,0],[10,40],[60,10]]},{x:-3,z:4},{x:0,z:-150}]) {
    const m=layOut({x:0,z:0},t),a=m.point(0,0),b=m.point(t.x,t.z);
    assert.ok(Math.abs(a[0]-b[0])<.01 && b[1]<a[1]);
    for (const p of m.way) {
      const [u,v]=m.point(...p),[x,z]=m.back(u,v);
      assert.ok(u>=20 && u<=258 && v>=20 && v<=240,`${u} ${v}`);
      assert.ok(Math.hypot(x-p[0],z-p[1])<.001);
    }
  }
});
test('what is passed of a bent way is left out, and the map keeps its place while the ball moves',()=>{
  const t={x:40,z:80,route:[[0,0],[0,50],[40,80]]},s={x:-6,z:70},m=layOut(s,t),was=m.point(-6,70);
  assert.equal(m.way.length,2,'no way back to the bend');
  assert.equal(layOut({x:0,z:5},t).way.length,3);
  s.x=20;s.z=75;
  assert.deepEqual(m.point(-6,70),was);
  assert.ok(Math.hypot(m.point(s.x,s.z)[0]-was[0],m.point(s.x,s.z)[1]-was[1])>20);
});
test('the bar splits a measure into its number and its unit',()=>{
  assert.deepEqual(split('158 ft','carry'),['158','ft carry']);
  assert.deepEqual(split('53 mph',''),['53','mph']);
});
test('under crowns the light of the sky rises slowly, in the open it stays what it is',()=>{
  const sun={x:.4,y:.8,z:.45},wood=[];
  for (let x=-40;x<=40;x+=6) for (let z=-40;z<=40;z+=6) wood.push({x,z,r:5,h:14});
  assert.equal(shaded({x:0,z:0},0,[],sun),0);
  assert.ok(shaded({x:0,z:0},0,wood,sun)>.9);
  let trees=[];
  const sky={light:{direction:sun},night:0,probe:{intensity:1.2}},scene={environmentIntensity:.8};
  const shade=createShade({sky,scene},{solids:{crowns:(x,z,r,out)=>{out.length=0;out.push(...trees);}}}),hole={};
  for (let i=0;i<30;i++) shade.update(1/30,{x:0,z:0},0,hole);
  assert.equal(sky.probe.intensity,1.2);assert.equal(scene.environmentIntensity,.8);
  trees=wood;
  let was=sky.probe.intensity;
  for (let i=0;i<240;i++) {
    shade.update(1/30,{x:0,z:0},0,hole);
    assert.ok(sky.probe.intensity>=was && sky.probe.intensity-was<.11,'no leap');was=sky.probe.intensity;
  }
  assert.ok(was>2.5);
  // A place lit anew keeps its own base; back in the open all is as it was.
  sky.probe.intensity=1;shade.update(1/30,{x:0,z:0},0,hole);assert.ok(Math.abs(sky.probe.intensity-was/1.2)<.02);
  trees=[];
  for (let i=0;i<400;i++) shade.update(1/30,{x:0,z:0},0,hole);
  assert.ok(Math.abs(sky.probe.intensity-1)<1e-9 && Math.abs(scene.environmentIntensity-.8)<1e-9);
  // Another hole begins in its own light.
  trees=wood;shade.update(1/30,{x:0,z:0},0,{});assert.ok(sky.probe.intensity>2);
});
