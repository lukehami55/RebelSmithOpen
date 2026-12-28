import test from 'node:test';
import assert from 'node:assert/strict';
import {Claims,RULES,beside,hang} from './claims.js';
import {Sink} from './mesh.js';
import {pane,OPEN} from './openings.js';

// A wall along x that faces +z, and the same wall in another kit's frame: turned to run from its other origin, three metres on, floor at 10.
const F=(s,y,o=0)=>[s,10+y,o],G=(s,y,o=0)=>[s+3,y,o+.02],side=(s,y,o=0)=>[o,10+y,-s];

test('a door and a garage door never share a wall without room between them, on any length of wall',()=>{
  const gap=RULES.garage.side+RULES.door.side;
  let both=0;
  for (let len=2.4;len<16;len+=.2) for (const w of [2.74,4.88]) for (let g=w/2;g<=len-w/2+.01;g+=.4) for (let s=.6;s<=len-.6;s+=.3) {
    const e=beside(0,len,{s:g,w},s);
    assert.ok(e.s-.48>0 && e.s+.48<len,`door on the wall ${len} ${s}`);
    if (!e.garage) {assert.ok(len<2.74+gap+.96+.5,`room for both on ${len} m`);continue;}
    both++;
    assert.ok(Math.abs(e.s-e.garage.s)>=e.garage.w/2+.48+gap,`${len} ${w} ${g} ${s}`);
    assert.ok(e.garage.s-e.garage.w/2>-.01 && e.garage.s+e.garage.w/2<len+.01 && e.garage.w<=w);
  }
  assert.ok(both>1000);
  assert.deepEqual(beside(0,12,{s:3,w:4.88},8),{s:8,garage:{s:3,w:4.88}},'what has room stays');
});

test('claims hold between kits that measure the same wall from other corners, and not round the corner',()=>{
  const c=new Claims();
  c.take('garage',F,5,0,4.88,2.1);
  assert.equal(c.clash('door',G,3,10,.96,2.08)?.kind,'garage');
  assert.equal(c.clash('door',G,-2,10,.96,2.08),null);
  assert.equal(c.clash('door',side,5,0,.96,2.08),null);
  assert.equal(c.clash('window',F,5,2.4,1,1.2),null,'over the lintel there is wall');
  const s=c.free('patio',F,5,0,2.4,2.04,0,12);
  assert.ok(s>=5+2.44+1.2,'moved off the garage');
  assert.equal(c.free('patio',F,5,0,2.4,2.04,1,9),null,'no room, no door');
  assert.equal(c.fit(F,5,0,1,2),0);assert.equal(c.fit(F,10,0,1,2),1);
});

test('a lamp hangs beside its door, on the other side where a window is, and nowhere where there is no wall',()=>{
  const spots=[[5.78,1.75],[4.22,1.75]],make=()=>{const sink=new Sink();sink.own('b:1');pane(sink,F,5,0,.96,2.08,OPEN.door,[1,1,1],1,.1);return sink;};
  let sink=make();
  assert.deepEqual(hang(sink,'lamp',F,spots),spots[0]);
  assert.equal(hang(sink,'letters',F,[[5.8,1.7]]),null,'the lamp has that place now');
  sink=make();pane(sink,F,6.3,.8,1,1.3,OPEN.hung,[1,1,1],1,.1);
  assert.deepEqual(hang(sink,'lamp',F,spots),spots[1]);
  sink=make();assert.equal(hang(sink,'lamp',F,spots,s=>s>4.4 && s<5.6),null);
  sink.own('b:2');assert.equal(sink.claims.wall.length,0,'the next building starts with bare walls');
});

test('a landing is no wider than the garage beside it leaves',()=>{
  const c=new Claims();
  c.take('door',F,2,.6,.96,2.08);c.take('garage',F,5.4,0,4.88,2.1);
  assert.ok(c.way(F,1,3.2,1.3,.55,2));
  const half=c.narrow(F,2,1.5,1.3,.55);
  assert.ok(half>.5 && 2+half<=5.4-2.44+.03,`${half}`);
  assert.equal(c.narrow(F,2,.85,1.3,-.2),.85,'paving level with the drive is in nobody\'s way');
});
