import test from 'node:test';
import assert from 'node:assert/strict';
import {CLEAR,heldBack,heldFlight,paceTowards} from './leash.js';

const box=(x,z)=>[x,z,x+256,z+256];
test('as fast as leaves what is not made yet well ahead',()=>{
  assert.equal(paceTowards(0,0,1,0,[]),Infinity);
  assert.ok(paceTowards(0,0,1,0,[box(600,-100)])>100,'far off: as fast as anything goes');
  const near=paceTowards(0,0,1,0,[box(230,-100)]);
  assert.ok(near>10 && near<35,`${near}`);
  assert.equal(paceTowards(0,0,1,0,[box(CLEAR-20,-100)],{want:14}),7,'eased, never stopped');
  assert.equal(paceTowards(0,0,1,0,[box(CLEAR-20,-100)],{want:40}),20,'to no less than half of what is asked for');
  const onto=paceTowards(0,0,1,0,[box(30,-100)],{want:14});
  assert.ok(onto>0 && onto<3,'but not on to ground that is not there');
});
test('what lies beside or behind holds nobody back',()=>{
  assert.equal(paceTowards(0,0,1,0,[box(-300,-100),box(-128,60)]),Infinity);
});
test('eased in good time, by how long each still takes',()=>{
  const ahead=[box(400,-100),box(656,-100)],soon=paceTowards(0,0,1,0,ahead,{every:5,want:30}),late=paceTowards(0,0,1,0,ahead,{every:14,want:30});
  assert.ok(soon>30 && late<20 && late>=15,`${soon} ${late}`);
  assert.ok(paceTowards(0,0,1,0,[[...box(400,-100),2]],{every:14,want:30})>30,'one that is nearly made holds nobody up');
});
test('nobody who goes on at a pace is outrun by the world',()=>{
  // A tile every 256 m of a straight road, one made every 25 seconds: never nearer than CLEAR less what creeping takes.
  let x=0,v=0,made=2,least=Infinity;
  for (let t=0;t<200;t+=.05) {
    made=2+Math.floor(t/25);
    const most=paceTowards(x,0,1,0,[box(made*256,-128)],{every:25});
    v+=(Math.min(30,most)-v)*.1;x+=v*.05;
    least=Math.min(least,made*256-x);
  }
  assert.ok(least>150,`${least}`);
});
test('the pedals',()=>{
  const full={throttle:1,boost:true,steer:.2};
  assert.equal(heldBack(full,10,Infinity),full);
  const over=heldBack(full,20,12);
  assert.ok(over.throttle===0 && over.brake>.2 && !over.boost && over.steer===.2);
  assert.equal(heldBack({throttle:-1},20,12).throttle,-1,'whoever brakes, brakes');
  assert.ok(heldBack({throttle:1},11,12).throttle>.4);
});
test('the stick',()=>{
  const full={moveX:0,moveY:1,boost:true};
  assert.equal(heldFlight(full,Infinity,24,58),full);
  assert.deepEqual(heldFlight(full,29,24,58),{moveX:0,moveY:.5,boost:true});
  assert.deepEqual(heldFlight(full,12,24,58),{moveX:0,moveY:.5,boost:false});
});
