import test from 'node:test';
import assert from 'node:assert/strict';
import {PerspectiveCamera} from 'three';
import {createTraffic} from '../traffic.js';
import {driverOf,laneOf} from './shapes.js';

// A block to drive round: two lanes each way of it in one direction, a signal, a stop and short links in the corners.
function block() {
  const lanes=[],at=[[0,0],[240,0],[240,240],[0,240]],control=['signal','stop','none','yield'];
  for (let side=0;side<4;side++) for (const n of [0,1]) {
    const [ax,az]=at[side],[bx,bz]=at[(side+1)%4],l=Math.hypot(bx-ax,bz-az),dx=(bx-ax)/l,dz=(bz-az)/l,o=n*3.6,gap=14;
    lanes.push({id:`${side}${n}`,points:[[ax+dx*gap+dz*o,0,az+dz*gap-dx*o],[bx-dx*gap+dz*o,0,bz-dz*gap-dx*o]],width:3.6,speed:13,control:control[side],cls:'secondary',next:[`${side}${n}t`],
      ...(n?{left:`${side}0`}:{right:`${side}1`,name:'Ring'}),...(side===2?{aadt:9000}:{})});
  }
  for (let side=0;side<4;side++) for (const n of [0,1]) {
    const a=lanes.find(l=>l.id===`${side}${n}`).points[1],b=lanes.find(l=>l.id===`${(side+1)%4}${n}`).points[0];
    lanes.push({id:`${side}${n}t`,points:[a,b],width:3.6,speed:7,control:'none',junction:`j${side}`,turn:'l',next:[`${(side+1)%4}${n}`]});
  }
  return lanes;
}

test('drivers and lanes keep one set of fields in one order, whatever happens to them',()=>{
  const network={lanes:block(),version:1},camera=new PerspectiveCamera(60,16/9,.1,3000);
  const fleet={add:o=>({...o,lights:{head:0,brake:0,turn:0,reverse:0},lamps:[0,0,0,0],wear:new Float32Array(4),door:0,steer:0,wheelAngle:0,spin:0}),remove() {},parkedNear() {},hourly:()=>[],taken:()=>false,parkedAt:()=>null,take:f=>f,changes:0};
  const world={network,groundAt:()=>null,colliders:()=>[],ready:()=>true,waterAt:()=>null,raycast:()=>null,solids:{indexed:()=>false},source:{tiles:new Map()},damage:()=>false};
  const traffic=createTraffic({world,fleet,effects:{crash() {},sparks() {},dust() {},skids:{add() {},lift() {}},tyreSmoke() {}},events:{emit() {}},camera,burner:{state:()=>({lit:0,after:0,soot:0}),tick:()=>false,ignite() {},blow() {}},density:1,hour:()=>17});
  traffic.index.refresh(network);
  camera.position.set(120,1.7,120);camera.lookAt(121,1.7,120);camera.updateMatrixWorld();
  const driver=Object.keys(driverOf({})).join(),lane=Object.keys(laneOf({})).join();
  let met=0;
  for (let k=0;k<1800;k++) {
    traffic.update(1/30,k/30,{own:[],driving:false,walker:null,people:[],hazards:[]});
    if (k%60) continue;
    for (const c of traffic.cars) if (!c.tractor) {met++;assert.equal(Object.keys(c).join(),driver);}
  }
  assert.ok(met>50,`${met} cars looked at`);
  assert.equal(traffic.index.byId.size,16);
  for (const l of traffic.index.byId.values()) assert.equal(Object.keys(l).join(),lane);
});
