import test from 'node:test';
import assert from 'node:assert/strict';
import {aimAt,cameraFor} from './replay.js';

const hit={x:0,y:4,z:0,nx:0,ny:0,nz:1},v={vx:0,vy:4,vz:-20},view={raycast:()=>null};
const at=(b,d=b.free)=>({x:b.from.x+b.dx*d,y:b.from.y+b.dy*d,z:b.from.z+b.dz*d});

test('the fire stays in the picture while the water comes in from anywhere',()=>{
  const c={x:8,y:8,z:10},h=aimAt(c,hit);
  for (const water of [{x:0,y:30,z:30},{x:40,y:9,z:12},{x:-30,y:2,z:20},{x:8,y:20,z:10},{x:16,y:12,z:20}]) {
    const w=aimAt(c,hit,water);
    assert.ok(Math.abs(Math.hypot(w.x,w.y,w.z)-1)<1e-6);
    assert.ok(Math.acos(Math.min(1,w.x*h.x+w.y*h.y+w.z*h.z))<.25);
  }
});
test('a replay is not filmed through a tree or over the player’s own bucket',()=>{
  const open=at(cameraFor(hit,v,{view,leaves:()=>false}));
  assert.ok(Math.hypot(open.x,open.z)>9);
  // A tree as wide as a house just where it stood.
  const tree={x:open.x*.6,z:open.z*.6},leaves=(x,y,z)=>Math.hypot(x-tree.x,z-tree.z)<2.5 && y<14;
  const c=at(cameraFor(hit,v,{view,leaves}));
  for (let r=0;r<1;r+=.05) assert.ok(!leaves(c.x+(hit.x-c.x)*r,c.y+(hit.y-c.y)*r,c.z+(hit.z-c.z)*r));
  const bucket={x:open.x*.7,y:open.y*.7+2,z:open.z*.7},d=at(cameraFor(hit,v,{view,leaves:()=>false,bucket}));
  assert.ok(Math.hypot(d.x-open.x,d.y-open.y,d.z-open.z)>3);
});

test('a roof close before the lens is no way to film it',()=>{
  // A slab that fills the near half of the picture from one side only.
  const slab={raycast:(x,y,z,dx,dy,dz,max)=>{if (dy>=0) return null;const t=(y-5)/-dy;return t>0 && t<max && x+dx*t>1.5?{t}:null;}};
  const c=at(cameraFor(hit,v,{view:slab,leaves:()=>false}));
  assert.ok(c.x<1.5 || c.y<5,`${c.x.toFixed(1)} ${c.y.toFixed(1)}`);
});
