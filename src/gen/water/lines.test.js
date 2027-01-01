import test from 'node:test';
import assert from 'node:assert/strict';
import {channelRuns,stepsOnLine} from './lines.js';

// A channel 1 m deep along z=3, its bed `bed(x)` high.
const ground=(bed,half=2)=>(x,z)=>bed(x)+Math.min(1.5,Math.max(0,Math.abs(z-3)-half)*.8);
const line=[[0,0],[70,0],[200,0]];

test('a mapped line falls where the survey under it drops, and once',()=>{
  const height=ground(x=>x<100?60:52),steps=stepsOnLine(line,height);
  assert.equal(steps.length,1);
  assert.ok(Math.abs(steps[0].x-100)<2.5 && steps[0].dx>.99 && Math.abs(steps[0].drop-8)<.2);
  // Drawn against the water it is the same fall, and points the same way.
  const back=stepsOnLine(line.slice().reverse(),height);
  assert.ok(back.length===1 && Math.abs(back[0].x-steps[0].x)<2.1 && back[0].dx>.99);
});

test('a steep even brook and a bank over a culvert are no falls',()=>{
  assert.equal(stepsOnLine(line,ground(x=>60-x*.12)).length,0);
  // 5 m of road bank, and the brook comes out 3 m lower behind it.
  assert.equal(stepsOnLine(line,ground(x=>x<90?60:x<104?65:57)).length,0);
});

test('a fall lies at the same place whatever part of its line a tile sees',()=>{
  const height=ground(x=>x<100.7?60:55),whole=stepsOnLine(line,height)[0],part=stepsOnLine([[13,0],[70,0],[200,0]],height,13)[0];
  assert.ok(Math.hypot(whole.x-part.x,whole.z-part.z)<1e-6);
});

test('the brook runs on over the step where rock hides its channel',()=>{
  const height=(x,z)=>x>84 && x<116?(x<100?60:52):ground(x=>x<100?60:52)(x,z),steps=stepsOnLine(line,height);
  assert.ok(channelRuns(line,2.4,height).length!==1);
  const runs=channelRuns(line,2.4,height,undefined,{steps});
  assert.equal(runs.length,1);
  assert.ok(runs[0].every(p=>p[2]===1.2));
});

test('a river mapped as a line is as wide as its flat water, a brook in a meadow is not',()=>{
  const wide=channelRuns(line,8,ground(()=>50,15),undefined,{broad:true});
  assert.equal(wide.length,1);
  assert.ok(wide[0].every(([,z,half])=>Math.abs(z-3)<1 && Math.abs(half-15)<1));
  // Level ground with no banks says nothing.
  const meadow=channelRuns(line,8,(x,z)=>50-Math.max(0,1-Math.abs(z-3)/3)*.2,undefined,{broad:true});
  assert.ok(meadow.every(run=>run.every(p=>p[2]===4)));
});

test('a river keeps its width over a fall',()=>{
  const height=(x,z)=>{const y=x<97?60:x>103?52:60-(x-97)*1.333;return y+Math.max(0,Math.abs(z-3)-9)*.8;},steps=stepsOnLine(line,height);
  assert.equal(steps.length,1);
  const [run,...more]=channelRuns(line,8,height,undefined,{steps,broad:true});
  assert.ok(!more.length && run.every(p=>Math.abs(p[2]-9)<1.2),JSON.stringify(run.map(p=>p[2])));
});

test('a line river is as wide as the survey shows it, not as the last row of the survey runs on past the window',()=>{
  // Water 24 m wide between banks, as far as x=0; past that the survey is not there, and what is read is flat.
  const height=(x,z)=>x<0?100:Math.abs(z)<12?100:103,line=[[-60,0],[120,0]],width=seen=>Math.max(0,...channelRuns(line,8,height,()=>false,{broad:true,seen}).flat().filter(q=>q[0]<-30).map(q=>q[2]));
  const inner=channelRuns(line,8,height,()=>false,{broad:true,seen:x=>x>=0}).flat().filter(q=>q[0]>40);
  assert.ok(width((x)=>x>=0)<5,`${width(x=>x>=0)}`);
  assert.ok(inner.length>5 && inner.every(q=>Math.abs(q[2]-12)<1.5),`${inner.map(q=>q[2])}`);
});
