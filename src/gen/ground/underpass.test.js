import test from 'node:test';
import assert from 'node:assert/strict';
import {planUnderpasses,digUnderpasses} from './underpass.js';

const side=81,step=2,bounds=[-80,-80];
/** A railway bank six metres high along x=0, a street along z that climbs a little, the survey without the bridge. */
function town({high=6,wide=4}={}) {
  const heights=new Float32Array(side*side);
  for (let j=0;j<side;j++) for (let i=0;i<side;i++) {const x=-80+i*step,z=-80+j*step;heights[j*side+i]=Math.max(.03*z,high-Math.max(0,Math.abs(z)-wide)/1.5+x*0);}
  const height=(x,z)=>heights[Math.round((z+80)/step)*side+Math.round((x+80)/step)];
  const piece=(a,b)=>({points:[[0,a],[0,b]],box:[0,Math.min(a,b),0,Math.max(a,b)],half:4,curbed:true});
  return {heights,height,edges:[piece(-60,-3),piece(-3,60)],over:[[[-11,0],[11,0]]]};
}
test('a street the survey buries under a short bridge is dug through on an even grade',()=>{
  const t=town(),cuts=planUnderpasses(t.edges,t.over,t.height);
  assert.equal(cuts.length,1);
  digUnderpasses(cuts,{bounds,side,step,heights:t.heights});
  let last=t.height(0,-30);
  for (let z=-28;z<=30;z+=2) {const y=t.height(0,z);assert.ok(Math.abs(y-last)<.4,`${z}: ${last} to ${y}`);last=y;}
  assert.equal(t.height(20,0),6);
});
test('a crossing on the level and a hill the street climbs are left alone',()=>{
  const low=town({high:2});
  assert.equal(planUnderpasses(low.edges,low.over,low.height).length,0);
  const hill=town();
  assert.equal(planUnderpasses(hill.edges,hill.over,(x,z)=>Math.max(0,6-Math.abs(z)*.12)).length,0);
});
