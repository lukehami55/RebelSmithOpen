import test from 'node:test';
import assert from 'node:assert/strict';
import {facades,reflections} from './reflections.js';

test('open ground stays dry, a face is measured once and the same return serves a deck and a canyon',()=>{
  const eye={x:0,y:2,z:0,fx:0,fz:-1};
  const wall=x=>({kind:'building',y0:0,y1:30,ring:[[x,-10],[x,10],[x+2,10],[x+2,-10]]});
  const open=facades([{...wall(3),y1:1}],eye);
  const one=facades([wall(6)],eye);
  assert.equal(one.first,6);assert.equal(one.second,28);assert.equal(one.bearing,1);
  const both=facades([wall(6),wall(-6)],eye);
  assert.equal(both.first,4);assert.equal(both.second,6);
  const delays=[],node=()=>({gain:{},pan:{},frequency:{},Q:{},connect:n=>n});
  const ctx={createDelay(){const d={...node(),delayTime:{}};delays.push(d);return d;},
    createGain:node,createBiquadFilter:node,createStereoPanner:node};
  const room=reflections(ctx,node(),(p,x)=>p.value=x);
  room.update(open,0);assert.equal(room.send,undefined);
  room.update(both,0);assert.equal(delays[0].delayTime.value,8/343);
  room.update(open,2);assert.equal(delays[0].delayTime.value,4/343);
  assert.equal(delays.length,2);assert.ok(room.send.gain.value>0);
  room.update(open,0);assert.equal(room.send.gain.value,0);
});
