import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {createTraffic} from '../traffic.js';

function street(steady) {
  const camera=new THREE.PerspectiveCamera(60,1.7,.1,3000);
  camera.position.set(0,3,8);camera.lookAt(60,1,0);camera.updateMatrixWorld();
  const lanes=Array.from({length:4},(_,i)=>({id:'l'+i,points:Array.from({length:61},(_,k)=>[k*18-540,0,i*4]),speed:14,
    width:3.5,count:4,index:i,cls:'primary',aadt:60000,oneway:true,next:[]}));
  const world={network:{lanes,version:1},groundAt:()=>null,colliders:()=>[],ready:()=>true,source:{tiles:new Map()}};
  const fleet={add:o=>({...o,lights:{},wear:new Float32Array(4),door:0,steer:0,wheelAngle:0}),remove(){},hourly:()=>[],parkedNear(){}};
  const traffic=createTraffic({camera,world,fleet,events:{emit(){}},hour:()=>17,burner:{state:()=>({lit:0,after:0})}});
  traffic.steady=steady;
  return {traffic,camera};
}

test('between decisions every car still moves in every frame, by its own speed',()=>{
  const {traffic,camera}=street(true),dt=1/60,was=new Map();
  let frame=0,decided=0,frames=0,seen=0;
  for (;frame<600;frame++) {
    // Turning round now and then: a car that comes into view stands where it would have been had it been watched.
    camera.lookAt(frame%120<60?200:-200,1,0);camera.updateMatrixWorld();
    traffic.update(dt,frame*dt,{});
    for (const c of traffic.cars) if (c.mode==='drive') {
      const w=was.get(c);
      if (w && frame>120 && w.lane===c.lane && !c.done) {
        frames++;if (c.due) decided++;
        assert.ok(Math.abs(c.x-w.x-(c.v+w.v)/2*dt)<.08,`${c.x-w.x} at ${c.v}`);seen++;
      }
      was.set(c,{x:c.x,v:c.v,lane:c.lane});
    }
  }
  assert.ok(seen>1000);
  assert.ok(decided<frames*.62,`${decided} of ${frames}`);
  traffic.dispose();
});

test('someone in the road stops the cars as surely as with a decision in every frame',()=>{
  for (const steady of [false,true]) {
    const {traffic}=street(steady),walker={x:60,y:0,z:0,vx:0,vz:0};
    let nearest=Infinity,stood=0;
    for (let frame=0;frame<1500;frame++) {
      traffic.update(1/60,frame/60,{walker:frame>300?walker:null});
      if (frame>700) for (const c of traffic.cars) if (c.mode==='drive' && c.lane.id==='l0' && c.x<60 && c.x>30) {
        nearest=Math.min(nearest,60-(c.x+c.spec.front));if (c.v<.05) stood++;
      }
    }
    assert.ok(stood>0,'a car waits for the walker');
    assert.ok(nearest>.2,`steady ${steady}: ${nearest} m`);
    traffic.dispose();
  }
});
