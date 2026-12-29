import test from 'node:test';
import assert from 'node:assert/strict';
import {createMeter} from './meter.js';

const run=(m,seconds,each=()=>{})=>{const out=[];for (let t=0;t<seconds;t+=1/60) {each(t);out.push(m.step(1/60));}return out;};
const make=()=>createMeter([['ground',60],['shaders',20],['send',15],['draw',5]]);

test('it moves in every frame and never back, however long a stage says nothing',()=>{
  const m=make();m.tell({ground:.4});
  const l=run(m,30);
  for (let i=1;i<l.length;i++) assert.ok(l[i]>l[i-1],`frame ${i}`);
  assert.ok(l.at(-1)<.6,'a stage that is not done stays within its share');
});
test('it is full only once all is ended, and then within half a second',()=>{
  const m=make();m.tell({ground:1,shaders:1,send:1,draw:1});
  assert.ok(Math.max(...run(m,20))<.99);assert.equal(m.full,false);
  m.end();
  const l=run(m,.5);
  assert.ok(m.full);assert.ok(l.every((v,i)=>!i || v>=l[i-1]) && l.at(-1)<=1);
});
test('a start can deal out the bar otherwise; the next has the usual shares again',()=>{
  const m=make(),at=()=>{m.tell({ground:1});run(m,3);return m.shown;},usual=at();
  m.reset([['ground',30],['shaders',20],['send',45],['draw',5]]);assert.ok(at()<usual-.2);
  m.reset();assert.ok(Math.abs(at()-usual)<.001);
});
test('a stage that takes its word back does not move it back; a leap is run through, not jumped',()=>{
  const m=make();m.tell({ground:.9});run(m,3);const a=m.shown;
  m.tell({ground:.2});assert.ok(m.step(1/60)>=a);
  const b=m.shown;m.tell({ground:1,shaders:1});assert.ok(m.step(1/60)-b<.05);
});
