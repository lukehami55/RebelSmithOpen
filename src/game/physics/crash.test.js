import test from 'node:test';
import assert from 'node:assert/strict';
import {createCar,STEP} from './car.js';
import {carries,collideWorld,collideVehicle} from './crash.js';
import {segmentHit,discOverlap,groundHit} from './shapes.js';

const flat=()=>({y:0,nx:0,ny:1,nz:0,surface:'road'});
const wall={type:'prism',ring:[[-20,30],[20,30],[20,42],[-20,42]],y0:0,y1:6,kind:'building'};
const drive=(v,colliders,yaw=0,seconds=2.5)=>{
  const car=createCar(),hits=[];
  car.place(0,0,yaw,flat);
  car.state.vx=Math.sin(yaw)*v;car.state.vz=Math.cos(yaw)*v;
  for (let i=0;i<seconds*120;i++) {car.step({throttle:.3},flat);collideWorld(car,colliders,h=>{hits.push(h);});}
  return {car,hits};
};

test('a wall stops the car at every speed without tunnelling',()=>{
  for (const v of [3,15,30,65]) {
    const {car,hits}=drive(v,[wall],0,v<10?9:2.5);
    assert.ok(car.state.z<30-1.9,`v ${v} z ${car.state.z}`);
    assert.ok(hits.length>0 && car.state.upY>.9);
  }
});

test('a glancing wall contact slides instead of sticking',()=>{
  const {car}=drive(20,[{...wall,ring:[[-3.5,-10],[-2,-10],[-2,400],[-3.5,400]]}],-.12,2);
  assert.ok(car.state.forward>14,`speed ${car.state.forward}`);
  assert.ok(car.state.x>-1.6);
});

test('a tree catches one side and turns the car',()=>{
  const {car}=drive(14,[{type:'cylinder',x:.75,z:14,r:.25,y0:0,y1:8,kind:'tree'}]);
  assert.ok(Math.abs(car.heading())>.15,`yaw ${car.heading()}`);
});

test('an overhead volume does not block',()=>{
  const {car}=drive(14,[{...wall,y0:3.5}]);
  assert.ok(car.state.z>25);
});

test('breakable colliders let the car through slower',()=>{
  const car=createCar(),broken=new Set(),post={type:'cylinder',x:0,z:12,r:.06,y0:0,y1:1,kind:'post'};
  car.place(0,0,0,flat);car.state.vz=15;
  for (let i=0;i<180;i++) {car.step({},flat);collideWorld(car,[post],()=>true,broken);}
  assert.ok(broken.has(post) && car.state.z>15);
});

test('hitting a parked vehicle conserves momentum',()=>{
  const car=createCar(),other={x:0,y:0,z:14,yaw:Math.PI/2,vx:0,vz:0,wy:0,length:4.6,width:1.85,mass:1500};
  car.place(0,0,0,flat);car.state.vz=15;
  let before=0;
  for (let i=0;i<240;i++) {
    car.step({},flat);
    const p=car.state.vz*car.spec.mass+other.vz*other.mass;
    if (collideVehicle(car,other)>0 && !before) before=Math.abs(p-(car.state.vz*car.spec.mass+other.vz*other.mass))/p;
    other.x+=other.vx*STEP;other.z+=other.vz*STEP;
  }
  assert.ok(other.vz>3,`other ${other.vz}`);
  assert.ok(before<.02,`momentum error ${before}`);
});

test('segment queries find walls, roofs and trunks',()=>{
  const n={};
  assert.ok(Math.abs(segmentHit(wall,0,1,0,0,1,60,1,n)-.5)<1e-6);
  assert.ok(n.nz<-.99);
  assert.ok(segmentHit(wall,0,20,36,0,0,36,1,n)>0 && n.ny===1);
  assert.equal(segmentHit(wall,0,8,0,0,8,60,1,n),-1);
  const tree={type:'cylinder',x:0,z:10,r:.5,y0:0,y1:4};
  assert.ok(Math.abs(segmentHit(tree,0,1,0,0,1,20,1,n)-.475)<1e-6);
  assert.ok(Math.abs(groundHit(flat,0,10,0,0,-10,0)-.5)<.01);
  const o={};
  assert.ok(discOverlap(wall,0,29.5,1,o) && Math.abs(o.depth-.5)<1e-6 && o.nz===-1);
  assert.ok(discOverlap(wall,0,31,.4,o) && o.nz<0 && Math.abs(o.depth-1.4)<1e-6);
});

test('wheels stand on a low roof and on rubble, never on the top of a fence',()=>{
  const c=kind=>({type:'prism',kind,y0:0,y1:1.3,ring:[[0,0],[4,0],[4,.1],[0,.1]]});
  assert.ok(carries(c('building'),2,0) && carries({...c('rubble'),y1:.4},2,0));
  assert.ok(!carries(c('fence'),2,0) && !carries(c('building'),1,0) && !carries({...c('building'),gone:true},2,0));
});
