import test from 'node:test';
import assert from 'node:assert/strict';
import {createHints} from './hints.js';

const run=(h,mode,seconds,o)=>{let line='';for (let t=0;t<seconds;t+=.1) line=h.line(mode,.1,o);return line;};
test('a line stands until its control is used, however long or fast the player drives',()=>{
  const h=createHints();
  assert.match(run(h,'drive',10),/Accelerate/);
  h.used({throttle:1},'drive');
  assert.equal(h.line('drive',.1),'','a short rest, then the next');
  assert.match(run(h,'drive',2),/view/);
});
test('what is left alone gives way and comes round again; enter, map and pause are all taught',()=>{
  const h=createHints(),said=[];
  for (let t=0;t<200;t+=.5) {const line=h.line('drive',.5);if (line!==said.at(-1)) said.push(line);}
  for (const key of ['{enter}','{map}','{pause}','{cycle}']) assert.ok(said.some(l=>l.includes(key)),key);
  assert.ok(said.filter(l=>l.includes('Accelerate')).length>1);
  assert.ok(!run(createHints(),'walk',200,{match:true}).includes('{cycle}'));
});
test('a line off screen keeps its turn',()=>{
  const h=createHints();
  assert.match(run(h,'drive',60,{seen:false}),/Accelerate/);
});
test('drone and walking say how to look, and a loose mouse on foot counts for nothing',()=>{
  const h=createHints();
  h.used({moveX:1,moveY:0},'walk');h.used({moveX:1},'fly');
  assert.match(run(h,'walk',2),/Click/);
  assert.match(run(h,'walk',2,{locked:true}),/^\{look\}/);
  h.used({lookX:40,lookY:0},'walk',false);assert.ok(!h.known.has('look-walk'));
  h.used({lookX:40,lookY:0},'walk',true);assert.ok(h.known.has('look-walk'));
  assert.match(run(h,'fly',2),/Drag/);
});
