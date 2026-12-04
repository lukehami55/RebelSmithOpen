import test from 'node:test';
import assert from 'node:assert/strict';
import {boxesOf,standIns} from './standins.js';
import {createSolids} from './solids.js';
import {hullOf,rayHull,sphereHull,discHull,topOf} from './hull.js';

// Triangles of an axis box, nine floats each.
function boxTris(x0,y0,z0,x1,y1,z1) {
  const c=[[x0,y0,z0],[x1,y0,z0],[x1,y1,z0],[x0,y1,z0],[x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1]],f=[[0,1,2,3],[4,5,6,7],[0,1,5,4],[3,2,6,7],[0,3,7,4],[1,2,6,5]],out=[];
  for (const [a,b,d,e] of f) out.push(...c[a],...c[b],...c[d],...c[a],...c[d],...c[e]);
  return out;
}
const shapeOf=tris=>{const p=new Float32Array(tris),box=[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity];for (let k=0;k<p.length;k+=3) for (let a=0;a<3;a++) {box[a]=Math.min(box[a],p[k+a]);box[a+3]=Math.max(box[a+3],p[k+a]);}return {p,box,count:p.length/9,stretch:null};};
const row=(x,z,yaw=0,s=1)=>[x,0,z,yaw,s,s,s,0,1,1,1,0];

test('a grill is one box, a table on legs one box, a high lamp none',()=>{
  const grill=shapeOf(boxTris(-.6,0,-.3,.6,1.1,.3));
  assert.equal(boxesOf(grill).length,1);
  const [b]=boxesOf(grill);
  assert.ok(b[0]<=-.55 && b[1]<=-.25 && b[2]>=.55 && b[3]>=.25 && b[5]>=1.05);
  const lamp=shapeOf(boxTris(-.2,2.6,-.2,.2,3,.2));
  assert.equal(boxesOf(lamp).length,0);
  const mat=shapeOf(boxTris(-1,0,-1,1,.05,1));
  assert.equal(boxesOf(mat).length,0);
});

test('an L of two benches is two boxes, not one with its empty corner',()=>{
  const l=shapeOf([...boxTris(0,0,0,3,.9,.5),...boxTris(0,0,0,.5,.9,3)]);
  const boxes=boxesOf(l);
  assert.ok(boxes.length>=2);
  // The empty corner of the L is free.
  assert.ok(!boxes.some(([x0,z0,x1,z1])=>x0<2 && x1>2 && z0<2 && z1>2));
});

test('a piece gets a body unless a kit collider already stands for it',()=>{
  const shape=shapeOf(boxTris(-.6,0,-.3,.6,1.1,.3)),packet={kind:'yard.grill',count:2,data:new Float32Array([...row(10,10,.4),...row(20,10)])};
  const kit=[{type:'cylinder',x:20,z:10,r:.8,y0:-.2,y1:1.2}];
  const near=(x,z,r)=>kit.filter(c=>Math.hypot(c.x-x,c.z-z)<c.r+r);
  const out=standIns(packet,shape,near);
  assert.equal(out.length,1);
  assert.ok(Math.abs(out[0].ring.reduce((s,p)=>s+p[0],0)/4-10)<.1 && out[0].y1>1);
  assert.equal(out[0].gone,false);
  packet.data[4]=packet.data[5]=packet.data[6]=0;
  assert.equal(out[0].gone,true);
});

test('pieces and close detail are solid to rays once indexed',()=>{
  const fence={material:'recFabric',fade:[100,140],position:new Float32Array([5,0,-1,5,0,1,5,2,1,5,2,-1]),index:new Uint16Array([0,1,2,0,2,3]),bounds:[5,0,-1,5,2,1]};
  const tile={key:'0,0',bounds:[0,0,256,256],packets:[fence],instances:[],colliders:[],meta:{}};
  const world={tiles:new Map([[tile.key,tile]]),groundAt:()=>({y:0}),colliders:()=>[]};
  const solids=createSolids(world);
  solids.update(2,0,true);
  const h=solids.raycast(0,1,0,1,0,0,10,{});
  assert.ok(h && Math.abs(h.t-5)<1e-3);
  assert.equal(solids.raycast(0,1,0,1,0,0,10,{sheer:false}),null);
  fence.position=new Float32Array(0);fence.index=new Uint16Array(0);
  solids.update(2,0,true);
  assert.equal(solids.raycast(0,1,0,1,0,0,10,{}),null);
});

test('a truck is met over its whole box, behind the axles and up to its roof',()=>{
  const truck={x:0,y:0,z:0,yaw:0,length:7.5,width:2.1,height:2.32,spec:{width:2.1,height:2.32,clear:.36,front:3.02,rear:-.1,cargo:[-4.45,.5,2.42,3.28],top:[[-.1,2.2],[.8,2.32],[2.2,1.42],[3.02,.9]]}};
  const out={};
  assert.ok(rayHull(truck,-5,3,-3.5,5,3,-3.5,1,out)>=0,'a rocket at the box, high and well behind the axles');
  assert.ok(rayHull(truck,-5,3,2,5,3,2,1,out)<0,'over the cab');
  assert.ok(sphereHull(truck,0,3.4,-2,.42,out) && out.ny>.9,'a drone on the box roof is pushed up');
  assert.ok(discHull({x:0,y:0,z:0,yaw:0,kind:'person',r:.28,length:.56,width:.56,height:1.7},.4,0,1.8,0,.3,out),'two people');
  assert.ok(Math.abs(topOf(truck,0,-3)-3.28)<1e-6);
  assert.equal(hullOf({x:0,y:0,z:0,yaw:0,kind:'boat',length:5,width:2,height:1}).length,1);
});
