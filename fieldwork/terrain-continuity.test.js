import assert from 'node:assert/strict';
import {test} from 'node:test';
import {advanceTerrainHandoff,estimateTerrainContinuation,fullyMeasured,startTerrainHandoff} from './terrain-continuity.js';
import {surfaceHeight} from './geography.js';

const survey={bounds:[-256,-256,256,256],side:129,missing:0,
  heights:Float32Array.from({length:129**2},(_,i)=>290+Math.cos(i%129/14)*3+Math.floor(i/129)*.11)};
const east=[256,-256,768,256];
const corner=[256,256,768,768];

test('a continuation preserves the surveyed boundary and shares edges with other continuations',()=>{
  const saved=survey.heights.slice(), measured=[survey];
  const a=estimateTerrainContinuation(east,measured);
  const b=estimateTerrainContinuation(corner,measured);
  for (let i=0;i<129;i++) {
    const z=-256+i*4, x=256+i*4;
    assert.equal(surfaceHeight(a,256,z),surfaceHeight(survey,256,z));
    assert.equal(surfaceHeight(a,x,256),surfaceHeight(b,x,256));
  }
  assert.equal(a.missing,a.heights.length);
  assert.deepEqual(survey.heights,saved);
});

test('geometry is estimated only beside surveyed terrain and remains within its support heights',()=>{
  const right={bounds:[768,-256,1280,256],side:129,missing:0,heights:new Float32Array(129**2).fill(342)};
  const a=estimateTerrainContinuation(east,[survey,right]);
  assert.equal(surfaceHeight(a,768,0),342);
  assert.ok(surfaceHeight(a,512,0)>300);
  assert.ok(a.heights.every(y=>y>=287 && y<=342));
  assert.equal(estimateTerrainContinuation([768,768,1280,1280],[survey]),null);
  assert.equal(estimateTerrainContinuation(east,[]),null);
  assert.equal(fullyMeasured({...survey,missing:1}),false);
});

test('the visual terrain and sampled ground blend together to the exact incoming survey',()=>{
  const bounds=[0,0,2,2];
  const estimate={bounds,side:2,heights:new Float32Array([27,30,32,38])};
  const survey={bounds,side:3,heights:new Float32Array([27,31,35,29,38,42,32,44,52])};
  const positions=Float32Array.from({length:27},(_,i)=>{
    const vertex=Math.floor(i/3);
    return i%3===0 ? vertex%3 : i%3===2 ? Math.floor(vertex/3) : survey.heights[vertex];
  });
  const saved=survey.heights.slice();
  const transition=startTerrainHandoff(estimate,survey,positions,1000);
  assert.equal(surfaceHeight(transition.display,1,1),surfaceHeight(estimate,1,1));
  assert.equal(positions[13],surfaceHeight(estimate,1,1));
  assert.equal(advanceTerrainHandoff(transition,1325),false);
  assert.equal(positions[13],(surfaceHeight(estimate,1,1)+surfaceHeight(survey,1,1))/2);
  assert.equal(positions[13],surfaceHeight(transition.display,1,1));
  assert.equal(advanceTerrainHandoff(transition,1650),true);
  assert.deepEqual(transition.display.heights,saved);
  assert.deepEqual(survey.heights,saved);
});
