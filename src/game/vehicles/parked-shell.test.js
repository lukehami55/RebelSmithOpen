import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {SPECS,createFleet} from './fleet.js';
import {parkedShell,parkingAtlas} from './parked-shell.js';

test('one parking atlas covers closed silhouettes in the distant budget',()=>{
  const atlas=parkingAtlas();
  assert.equal(atlas.image.data.length,256*128*4);
  for(const type of ['sedan','hatch','cuvm','suv','pickup','van','truck']){
    const spec=SPECS[type],g=parkedShell(type,spec),n=g.index.count/3;
    assert.ok(n>=24&&n<=40,type+' has '+n+' triangles');
    for(const a of Object.values(g.attributes))assert.ok(a.array.every(Number.isFinite),type);
    g.computeBoundingBox();
    const {min,max}=g.boundingBox;
    assert.ok(Math.abs(min.z-spec.end)<.01&&Math.abs(max.z-spec.front)<.01,type);
    assert.ok(Math.abs(max.y-spec.tall)<.01&&min.y===0,type);
    g.dispose();
  }
  atlas.dispose();
});

test('a parked car and traffic share the close bodies and separate beyond them',()=>{
  const f=createFleet(new THREE.Scene()),cam=new THREE.PerspectiveCamera(55,1,.1,900);
  const [car]=f.addPacket({count:1,data:new Float32Array([0,0,0,0,1,1,1,0,.7,.1,.05,0])});
  const at=d=>{
    cam.position.set(0,0,d);
    f.update(cam,0,0);
    const t=f.tiers[car.type];
    return [t.near,t.mid,t.low,t.far].map(l=>l.count);
  };
  assert.deepEqual(at(18),[1,0,0,0]);
  assert.deepEqual(at(23.9),[1,0,0,0]);
  assert.deepEqual(at(25),[1,1,0,0]);
  assert.deepEqual(at(26.1),[0,1,0,0]);
  assert.deepEqual(at(38),[0,1,0,0]);
  assert.deepEqual(at(100),[0,1,1,0]);
  assert.deepEqual(at(120),[0,0,1,0]);
  assert.deepEqual(at(260),[0,0,0,1]);
  const t=f.tiers[car.type],road=f.traffic[car.type];
  assert.equal(t.near,road.near);
  assert.equal(t.mid,road.mid);
  assert.notEqual(t.low,road.low);
  assert.equal(t.low.mesh.material.map,t.far.mesh.material.map);
  assert.ok(t.shadow.mesh.geometry.index.count<=144); // the plain hull's forty triangles, and up to eight for its roof and dark panes (glass-shadow.js)
  f.remove(car);
  f.add({type:car.type});
  assert.deepEqual(at(31),[1,0,0,0]);
  at(120);
  assert.equal(road.low.count,1);
  assert.equal(t.low.count,0);
  f.dispose();
});

test('a horizontal water reflection retains a car below the eye but excludes a car behind it',()=>{
  const f=createFleet(new THREE.Scene(),{cull:()=>'mirror'}),cam=new THREE.PerspectiveCamera(42,1,.1,900);
  const data=new Float32Array([0,-46,-45,0,1,1,1,0,.7,.1,.05,0,0,0,45,0,1,1,1,0,.7,.1,.05,0]);
  const cars=f.addPacket({count:2,data});
  for(const c of cars)c.hidden=false;
  const shown=()=>{
    f.update(cam,0,0);
    const z=[];
    for(const {mid:l} of Object.values(f.tiers))for(let i=0;i<l.count;i++){
      const a=l.mesh.instanceMatrix.array;
      if(a[i*16+13]>-1e4)z.push(a[i*16+14]);
    }
    return z.sort((a,b)=>a-b);
  };
  assert.deepEqual(shown(),[-45]);
  cam.rotation.y=Math.PI;
  assert.deepEqual(shown(),[45]);
  cam.rotation.x=-Math.PI/2;
  assert.deepEqual(shown(),[-45,45]);
  f.dispose();
});

test('high quality extends traffic visibility without raising parked detail distances',()=>{
  const f=createFleet(new THREE.Scene(),{scale:1.35});
  const [parked]=f.addPacket({count:1,data:new Float32Array([0,0,0,0,1,1,1,0,.7,.1,.05,0])});
  parked.hidden=false;
  const cam=new THREE.PerspectiveCamera(55,1,.1,900);
  cam.position.z=111;
  f.update(cam,0,0);
  const t=f.tiers[parked.type];
  assert.equal(t.mid.count,0);
  assert.equal(t.low.count,1);
  f.add({type:parked.type});
  f.update(cam,0,0);
  assert.equal(t.mid.count,1);
  assert.equal(f.traffic[parked.type].low.count,0);
  f.dispose();
});

test('all four parked wheels fade at the body origin in live and cached draws',()=>{
  const scene=new THREE.Scene(),f=createFleet(scene),cam=new THREE.PerspectiveCamera(55,1,.1,900);
  const [car]=f.addPacket({count:1,data:new Float32Array([12,2,-15,.4,1,1,1,0,.7,.1,.05,0])});
  car.hidden=false;
  for(const d of [25,13,12]){
    cam.position.set(12,2,-15+d);
    f.update(cam,0,0);
    let count=0;
    scene.traverse(m=>{
      if(!m.material?.defines?.WHEEL)return;
      const a=m.geometry.attributes.aWear.array;
      for(let i=0;i<m.count;i++){
        if(m.instanceMatrix.array[i*16+13]<-1e4)continue;
        assert.deepEqual(Array.from(a.subarray(i*4,i*4+3)),Array.from(car.matrix.subarray(12,15)));
        count++;
      }
    });
    assert.equal(count,4);
  }
  f.dispose();
});
