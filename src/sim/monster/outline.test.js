import test from 'node:test';
import assert from 'node:assert/strict';
import {openWalls} from './outline.js';
import {courtPrisms} from '../../gen/buildings/parts-roof.js';

const box=(x0,z0,x1,z1)=>[[x0,z0],[x1,z0],[x1,z1],[x0,z1]],long=walls=>walls.reduce((l,{a,b})=>l+Math.hypot(b[0]-a[0],b[1]-a[1]),0);
const turn=(ring,a)=>ring.map(([x,z])=>[x*Math.cos(a)-z*Math.sin(a),x*Math.sin(a)+z*Math.cos(a)]),solid=rings=>rings.map(ring=>({ring,base:0,height:30}));
/** How far a point lies from the nearest edge of these rings. */
const off=([x,z],rings)=>Math.min(...rings.flatMap(r=>r.map(([ax,az],i)=>{
  const [bx,bz]=r[(i+1)%r.length],l=(bx-ax)**2+(bz-az)**2,t=Math.max(0,Math.min(1,((x-ax)*(bx-ax)+(z-az)*(bz-az))/l));
  return Math.hypot(x-ax-t*(bx-ax),z-az-t*(bz-az));
})));

test('a building round a court is edged on its outside and on its court, never across its roof',()=>{
  // As Minneapolis City Hall stands: aslant to the axes, its court out of the middle and with a corner of its own. And one with two courts.
  const ell=[[-20,-14],[18,-14],[18,10],[-26,10],[-26,2],[-20,2]];
  for (const a of [0,.35,-.8]) for (const courts of [[ell],[box(-40,-20,-15,15),box(5,-10,32,22)]]) {
    const ring=turn(box(-50,-45,50,45),a),holes=courts.map(h=>turn(h,a)),pieces=courtPrisms(ring,holes);
    assert.ok(pieces.length>1);
    const walls=openWalls(solid(pieces)),real=[ring,...holes];
    for (const {a:p,b:q} of walls) for (const t of [.02,.5,.98]) assert.ok(off([p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t],real)<.1,'an edge in the middle of the roof');
    const whole=long(real.flatMap(r=>r.map((p,i)=>({a:p,b:r[(i+1)%r.length]}))));
    assert.ok(Math.abs(long(walls)-whole)<1,`${long(walls).toFixed(1)} m of ${whole.toFixed(1)} m`);
  }
});
test('a court reached by a cut there and back in one ring has no edge on the cut',()=>{
  const ring=[[0,0],[40,0],[40,40],[0,40],[0,20],[10,20],[10,30],[30,30],[30,10],[10,10],[10,20],[0,20]];
  assert.ok(Math.abs(long(openWalls(solid([ring])))-240)<.01);
});
test('a tower over its lower storeys, and a lower wing beside it, keep all their edges; a skin twice over is still a wall',()=>{
  const tower={ring:box(0,0,20,20),base:0,height:60},wing={ring:box(20,0,50,20),base:0,height:12};
  assert.equal(long(openWalls([tower,wing])),180);
  assert.equal(long(openWalls([tower,{...tower,height:20}])),160);
  assert.equal(long(openWalls([tower,{...tower}])),160);
  // A wing of the same height that is only half as deep: what stands free of the long wall stays.
  assert.equal(long(openWalls([tower,{ring:box(20,0,50,10),base:0,height:60}])),140);
});
