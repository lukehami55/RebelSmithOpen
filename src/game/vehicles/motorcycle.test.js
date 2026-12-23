import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {motorcycle,buildMotorcycle} from './motorcycle.js';
import {createFleet,TYPES} from './fleet.js';
import {contactTexture} from './contact.js';
import {pickType} from '../traffic/demand.js';
import {createGuard} from '../traffic/guard.js';
import {rng} from '../../core/rng.js';
import {createTraffic} from '../traffic.js';

test('a rider replaces a light vehicle only on suitable roads without consuming another draw',()=>{
  const lane={cls:'primary',width:3.3,speed:16,length:150};
  const on=rng(19),off=rng(19);
  let count=0;
  for (let i=0;i<12000;i++) {
    const a=pickType(lane,12,on),b=pickType(lane,12,off,false,false);
    if (a==='motorcycle') {
      assert.match(b,/^(sedann?|suv|cuv[sml]|boxy|pickupn?|hatch|minivan|coupe|van)$/);
      count++;
    } else assert.equal(a,b);
  }
  assert.ok(count>65 && count<220);
  assert.equal(on(),off());
  for (const extra of [{width:2.65},{length:11},{minor:true},{isLink:true},{freeway:true},{speed:28},{cls:'service'}]) {
    const random=rng(19);
    for (let j=0;j<1000;j++) assert.notEqual(pickType({...lane,...extra},13,random),'motorcycle');
  }
  assert.ok(!TYPES.includes('motorcycle'));
});

test('both wheels touch down in all four tiers, with winding, normals and one-shell budgets intact',()=>{
  for (const [tier,max] of Object.entries({near:5050,mid:1284,low:320,far:170})) {
    const m=buildMotorcycle(tier);
    assert.ok(m.triangles<max);
    for (const wheel of [1,2]) {
      let y=Infinity;
      for (let i=0;i<m.count;i++) if (m.u[i*2]===wheel) y=Math.min(y,m.p[i*3+1]);
      assert.ok(Math.abs(y)<1e-6);
    }
    assert.ok(m.p.every(Number.isFinite));
    for (let i=0;i<m.count;i++) assert.ok(Math.abs(Math.hypot(...m.n.slice(i*3,i*3+3))-1)<1e-6);
    for (let k=0;k<m.i.length;k+=3) {
      const [a,b,c]=m.i.slice(k,k+3).map(i=>3*i);
      const u=[0,1,2].map(i=>m.p[b+i]-m.p[a+i]),v=[0,1,2].map(i=>m.p[c+i]-m.p[a+i]);
      const normal=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
      assert.ok(normal.reduce((t,q,j)=>t+q*(m.n[a+j]+m.n[b+j]+m.n[c+j]),0)>0,tier+' triangle '+k/3);
    }
  }
});

test('the two centre tread prints and flat contact do not roll with the bike',()=>{
  const texture=contactTexture([motorcycle]),{data,width,height}=texture.image;
  for (const z of motorcycle.axles) {
    const row=Math.floor(height*(.5-z/(motorcycle.length*1.16)));
    const at=x=>data[(row*width+x)*4+3];
    assert.ok(at(32)>220 && at(16)<70);
  }
  texture.dispose();
  const f=createFleet(new THREE.Scene()),camera=new THREE.PerspectiveCamera(65,1,.1,800);
  const bike=f.add({type:'motorcycle',z:-5,roll:.14});
  f.update(camera,1/30);
  assert.deepEqual(f.counts().motorcycle,[1,0,0,0]);
  assert.equal(bike.riderPose[2],1);
  assert.ok(bike.matrix[1]>.1 && Math.abs(bike.contactMatrix[1])<1e-5);
  const mesh=f.tiers.motorcycle.near.mesh;
  const shader={...THREE.ShaderLib.standard,uniforms:{}};
  mesh.material.onBeforeCompile(shader);
  assert.match(shader.vertexShader,/transformed=bikePoint/);
  assert.ok(shader.vertexShader.indexOf('vec3 bikePoint=position')<shader.vertexShader.indexOf('transformed=bikePoint'));
  bike.spin=42;bike.steer=.25;bike.wheelAngle=.75;
  f.update(camera,1/30);
  assert.deepEqual([...mesh.geometry.attributes.aWear.array.slice(0,4)],[.75,.25,0,0]);
  bike.vacant=true;
  f.update(camera,1/30);
  assert.equal(mesh.geometry.attributes.aWear.array[2],-1);
  for (const [x,tier] of [[65,1],[150,2],[235,3]]) {
    bike.x=x;f.update(camera,1/30);
    assert.equal(f.counts().motorcycle[tier],1);
  }
  f.dispose();
});

test('a motorcycle between route samples still holds crossing traffic, without blocking a parallel lane',()=>{
  const guard=createGuard({},{}),driver={routeN:2,route:[0,0,0,3],y:0,width:1.8};
  const bike={x:0,y:0,z:1.5,yaw:0,spec:motorcycle,len:motorcycle.length,width:motorcycle.width};
  assert.equal(guard.meets(driver,bike),1.5);
  bike.x=3;
  assert.equal(guard.meets(driver,bike),Infinity);
});

test('traffic bikes bank toward a bend and recover on a straight, inside the normal population cap',()=>{
  const camera=new THREE.PerspectiveCamera(60,1.7,.1,3000);
  camera.position.set(0,3,0);camera.lookAt(80,1,0);camera.updateMatrixWorld();
  const lanes=Array.from({length:30},(_,i)=>({id:'street'+i,points:Array.from({length:101},(_,k)=>[k*9-450,0,i*5]),
    speed:16,width:3.4,count:1,index:0,cls:'primary',aadt:32000,oneway:true,next:[]}));
  const world={network:{lanes,version:1},groundAt:()=>null,colliders:()=>[],ready:()=>true,source:{tiles:new Map()}};
  const fleet={add:o=>({...o,lights:{},door:0,steer:0,wheelAngle:0}),remove(){},hourly:()=>[],parkedNear(){}};
  const traffic=createTraffic({camera,world,fleet,events:{emit(){}},hour:()=>13,burner:{state:()=>({lit:0,after:0})}});
  traffic.weekend=true;
  traffic.update(1/30,0,{});
  const rider=traffic.cars.find(c=>c.spec.motorcycle);
  assert.ok(rider);
  assert.ok(traffic.cars.length<=280);
  rider.yaw-=.3;
  for (let i=1;i<=4;i++) traffic.update(1/30,i/30,{});
  assert.ok(rider.roll<0 && rider.roll>=-.15 && rider.fleet.steer>0);
  for (let i=5;i<=45;i++) traffic.update(1/30,i/30,{});
  assert.ok(Math.abs(rider.roll)<.01 && Math.abs(rider.fleet.steer)<.01);
  assert.ok(rider.fleet.spin>0 && rider.fleet.lights.head===1);
  traffic.flee(rider);
  assert.ok(rider.fleet.vacant);
  traffic.dispose();
});
