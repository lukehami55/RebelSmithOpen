import test from 'node:test';
import assert from 'node:assert/strict';
import {createFlight} from './flight.js';

const flat=()=>({y:2,nx:0,ny:1,nz:0}),world=()=>({groundAt:flat,colliders:()=>[]});
const run=(f,seconds,input,each)=>{for (let i=0;i<seconds*60;i++) {f.update(1/60,input,0);each?.(f.state);}};

test('brought down it stands still and its motors stop in about a second; a stick takes it up again',()=>{
  const f=createFlight(world()),s=f.state;
  f.place(0,6,0,0);
  let landed=0,stopped=0,t=0;
  run(f,6,{rise:-1},q=>{t+=1/60;if (q.landed) landed||=t;if (q.motor===0) stopped||=t;});
  assert.ok(landed>0 && stopped-landed>.7 && stopped-landed<1.3,`${landed} ${stopped}`);
  const y=s.y;
  run(f,3,{});
  assert.ok(s.y===y && s.vx===0 && s.y-s.floor<.45 && s.floor===2);
  run(f,1.5,{rise:1});
  assert.ok(!s.landed && s.motor>.95 && s.y>y+4,`${s.y}`);
});
test('a slow pass over the ground is no landing',()=>{
  const f=createFlight(world());
  f.place(0,2.4,0,0);
  run(f,3,{moveY:.6,rise:-.3},q=>assert.ok(!q.landed));
});
test('held in the air it wanders with the wind, a little, and leans',()=>{
  const f=createFlight(world()),s=f.state;
  let far=0,lean=0;
  f.place(0,20,0,0);
  run(f,40,{},q=>{far=Math.max(far,Math.hypot(q.x,q.z));lean=Math.max(lean,Math.abs(q.pitch),Math.abs(q.roll));});
  assert.ok(far>.08 && far<1.5,`${far}`);assert.ok(lean>.004 && lean<.08,`${lean}`);
  assert.ok(!s.landed && s.motor===1);
});
test('one that was left standing takes off when it is taken up again',()=>{
  const f=createFlight(world()),s=f.state;
  f.place(0,3,0,0);
  run(f,5,{rise:-.3});
  assert.ok(s.landed && s.motor===0);
  f.launch();
  run(f,3,{});
  assert.ok(!s.landed && s.y>3 && s.y<12,`${s.y}`);
});
