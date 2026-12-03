import test from 'node:test';
import assert from 'node:assert/strict';
import {Space,gapTo,meets,RANK,RULES} from './clearance.js';

// A street along z=0 (half 5), a walk at z 6..7.5, a drive at x 40..44 north of the street.
const tile=()=>({bounds:[0,-128,256,128],height:()=>0,surfaceAt(x,z) {
  if (Math.abs(z)<5) return 'road';
  if (z>6 && z<7.5) return 'sidewalk';
  return x>40 && x<44 && z>0?'driveway':'ground';
}});
const slab=(x,z,yaw=0)=>({x,z,ux:Math.cos(yaw),uz:Math.sin(yaw),hu:2,hv:.35});

test('shapes know when they meet',()=>{
  assert.equal(gapTo({x:0,z:0,r:1},3,0),2);
  assert.equal(gapTo(slab(0,0),0,1.35),1);
  assert.ok(meets(slab(0,0),slab(0,0,Math.PI/2)),'a cross: no corner of one lies in the other');
  assert.ok(!meets(slab(0,0),slab(0,2)));
  assert.ok(meets({ring:[[0,0],[4,0],[4,4],[0,4]]},{x:2,z:2,r:.1}));
});

test('a sign keeps its whole slab off curb and walk',()=>{
  const s=new Space(tile());
  // Its middle is on grass either way; only turned along the street does all of it fit the strip.
  assert.equal(s.blocker('siteSign',slab(20,9.4,Math.PI/2)).kind,'surface:sidewalk');
  assert.equal(s.blocker('siteSign',slab(20,9.4)),null);
  assert.ok(s.blocker('siteSign',slab(42,12)).kind.startsWith('surface:driveway'));
});

test('who comes first stays unless the other ranks higher',()=>{
  const s=new Space(tile());
  s.claim('tree',{x:100,z:20,r:.3});
  assert.equal(s.blocker('fence',{x:100,z:20,ux:1,uz:0,hu:2,hv:.06}),null,'a fence outranks a tree');
  s.claim('fence',{x:100,z:20,ux:1,uz:0,hu:2,hv:.06});
  assert.equal(s.blocker('tree',{x:101,z:20.2,r:.3}).kind,'fence');
  assert.equal(s.blocker('fence',{x:101,z:20,ux:0,uz:1,hu:2,hv:.06},{owner:'me'}).kind,'fence');
  s.claim('door',{x:100,z:40,r:1},{owner:'b:1'});
  assert.equal(s.blocker('furniture',{x:100,z:40,r:.3},{owner:'b:1'}),null);
});

test('what hangs overhead stops only what reaches it',()=>{
  const s=new Space(tile());
  s.claim('deck',{x:120,z:40,ux:1,uz:0,hu:20,hv:6},{y0:5,y1:12});
  assert.equal(s.blocker('hydrant',{x:120,z:40,r:.2}),null);
  assert.equal(s.blocker('lamp',{x:120,z:40,r:.2}).kind,'deck');
});

test('a fence opens for a drive and goes on beyond it',()=>{
  const runs=new Space(tile()).runs('fence',[[20,20],[70,20]],{step:.25});
  assert.equal(runs.length,2);
  assert.ok(runs[0][1]<19.9 && runs[0][1]>19.2 && runs[1][0]>24.2 && runs[1][0]<25);
});

test('both sides of a seam answer alike',()=>{
  const a=new Space(tile()),b=new Space({...tile(),bounds:[256,-128,512,128]});
  for (const s of [a,b]) s.claim('furniture',{x:259,z:20,r:.5});
  for (const x of [250,256,258,262]) {
    assert.ok(a.known(x,20) && b.known(x,20));
    assert.equal(Boolean(a.blocker('sign',{x,z:20,r:.3})),Boolean(b.blocker('sign',{x,z:20,r:.3})));
  }
});

test('every kind with rules has a rank',()=>{for (const k of Object.keys(RULES)) assert.ok(RANK[k]>0,k);});
test('asking is cheap',()=>{
  const s=new Space(tile());
  for (let i=0;i<3000;i++) s.claim('plant',{x:(i*37)%256,z:(i*91)%256-128,r:.3});
  // Counted, not timed: a question looks at what lies in the cells round it and nothing else.
  let seen=0;
  const near=s.near;
  s.near=(box,visit)=>near.call(s,box,c=>{seen++;return visit(c);});
  for (let i=0;i<20000;i++) s.blocker('tree',{x:(i*13)%256,z:20+(i*7)%90,r:.3},{gap:.4});
  assert.ok(seen<20000,`${seen} claims looked at`);
  seen=0;
  for (let i=0;i<3000;i++) s.claim('plant',{x:1000+(i*37)%256,z:(i*91)%256-128,r:.3});
  for (let i=0;i<2000;i++) s.blocker('tree',{x:(i*13)%256,z:20+(i*7)%90,r:.3},{gap:.4});
  assert.ok(seen<2000,`${seen} claims looked at: what stands far off costs nothing`);
});
