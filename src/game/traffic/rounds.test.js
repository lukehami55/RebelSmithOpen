import test from 'node:test';
import assert from 'node:assert/strict';
import {binShare,halted,houseStop,onRound,roundShare,schoolShare} from './rounds.js';

const spec={front:5.8,end:-5.8},bus={x:0,z:0,y:0,yaw:0,spec,stop:{dwell:2,school:true}},at=(x,z,yaw)=>({x,z,y:0,yaw,spec:{front:2.4,end:-2.4}});

test('both ways stop for a school bus with its lamps on, and nobody else does',()=>{
  const gap=halted(at(3.4,40,Math.PI),[bus]);
  assert.ok(gap>20 && gap<32,`${gap}`); // comes the other way: stops well short of its nose
  assert.equal(halted(at(3.4,40,0),[bus]),Infinity); // drives away from it
  assert.equal(halted(at(3.4,3,Math.PI),[bus]),Infinity); // already beside it: goes on
  assert.equal(halted(at(16,40,Math.PI),[bus]),Infinity); // beyond a median
  assert.equal(halted(at(-3.4,40,Math.PI),[bus]),Infinity); // a street on its other side
  assert.equal(halted(at(3.4,40,Math.PI),[{...bus,stop:null}]),Infinity); // drives itself
});

test('school buses keep school hours, vans the working day',()=>{
  assert.ok(schoolShare(7.5)>0 && schoolShare(15)>0);
  for (const h of [3,11,18,22]) assert.equal(schoolShare(h),0);
  assert.equal(schoolShare(7.5,true),0);
  assert.ok(roundShare(11)>roundShare(19) && roundShare(3)===0 && roundShare(11,true)<roundShare(11));
});

test('a round stops, waits, and goes on to the next house, never at a corner',()=>{
  const lane={id:'a',cls:'residential',speed:11,length:300,stopAt:0,cars:[]},car={lane,s:20,v:0,len:6,x:0,z:0};
  assert.ok(onRound(lane) && !onRound({...lane,cls:'primary'}));
  let stops=0,was=null;
  for (let k=0;k<4000 && car.s<299;k++) {
    houseStop(car,null,.1,()=>.5);
    if (car.stop && car.stop!==was) {was=car.stop;stops++;assert.ok(car.stop.s<lane.length-22 && car.stop.s>car.s);}
    if (!car.stop || car.stop.gap>.4) {car.v=6;car.s+=.6;} else car.v=0;
    if (car.stop) {car.stop.gap=car.stop.s-car.s;if (car.stop.gap<.65) car.v=0;}
  }
  assert.ok(stops>=4,`${stops}`);
});

test('a garbage truck works a street carts apart on weekday mornings, and longer than a van',()=>{
  assert.ok(binShare(8)>binShare(14) && binShare(14)>0 && binShare(20)===0 && binShare(8,true)===0);
  const run=bins=>{
    const lane={id:'a',cls:'residential',speed:11,length:600,stopAt:0,cars:[]},car={lane,s:20,v:0,len:bins?9.5:6,x:0,z:0,bins};
    let stops=0,was=null;
    for (let k=0;k<20000 && car.s<570;k++) {
      houseStop(car,null,.1,()=>.5);
      if (car.stop && car.stop!==was) {was=car.stop;stops++;}
      if (!car.stop || car.stop.gap>.4) {car.v=6;car.s+=.6;} else car.v=0;
      if (car.stop) {car.stop.gap=car.stop.s-car.s;if (car.stop.gap<.65) car.v=0;}
    }
    return stops;
  };
  assert.ok(run(true)>run(false)*1.4,`${run(true)} ${run(false)}`);
});
